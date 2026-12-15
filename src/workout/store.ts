import { and, asc, desc, eq, inArray, isNull, max } from 'drizzle-orm';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useMemo, useReducer } from 'react';

import { db } from '../db';
import { equipment, type ExerciseType } from '../db/catalog';
import { exercises, sets, settings, workoutExercises, workouts } from '../db/schema';
import { initialSetCount, type PastWorkout, type PrevSet, previousSets } from './previous.ts';
import { noRest, type Rest, resolveRestSeconds, shiftRest } from './rest.ts';
import { finishPlan, toggleSet } from './sets.ts';

// Mọi thao tác của buổi tập ghi thẳng xuống SQLite (yêu cầu chạy nền trong đặc tả).

export type Workout = typeof workouts.$inferSelect;
export type Exercise = typeof exercises.$inferSelect;
export type SetRow = typeof sets.$inferSelect;
export type WorkoutItem = { id: string; restSeconds: number | null; exercise: Exercise; sets: SetRow[]; prev: PrevSet[] };

const DEFAULT_REST = 90;

// Chạy lại truy vấn đồng bộ mỗi khi SQLite có thay đổi. useLiveQuery của Drizzle chỉ theo dõi bảng gốc nên không đủ cho truy vấn nối bảng.
export function useQuery<T>(fn: () => T, deps: unknown[] = []): T {
  const [version, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const sub = addDatabaseChangeListener(() => bump());
    return () => sub.remove();
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(fn, [version, ...deps]);
}

export function getSetting(key: string): string | undefined {
  return db.select().from(settings).where(eq(settings.key, key)).get()?.value;
}

export function setSetting(key: string, value: string) {
  db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: Date.now() } }).run();
}

export function defaultRest(): number {
  return Number(getSetting('restSeconds') ?? DEFAULT_REST);
}

export function activeWorkout(): Workout | undefined {
  return db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'active'), isNull(workouts.deletedAt)))
    .get();
}

export function startWorkout(now = Date.now()): string {
  const d = new Date(now);
  const name = `Buổi tập ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  return db.insert(workouts).values({ name, startedAt: now, status: 'active' }).returning({ id: workouts.id }).get().id;
}

export function updateWorkout(id: string, patch: Partial<Pick<Workout, 'name' | 'notes'>>) {
  db.update(workouts).set(patch).where(eq(workouts.id, id)).run();
}

// Bài trong buổi kèm set và số liệu "Lần trước" của từng bài.
export function workoutItems(workout: Workout): WorkoutItem[] {
  const rows = db
    .select({ id: workoutExercises.id, restSeconds: workoutExercises.restSeconds, exercise: exercises })
    .from(workoutExercises)
    .innerJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
    .where(and(eq(workoutExercises.workoutId, workout.id), isNull(workoutExercises.deletedAt)))
    .orderBy(asc(workoutExercises.position))
    .all();
  if (rows.length === 0) return [];
  const setRows = db
    .select()
    .from(sets)
    .where(and(inArray(sets.workoutExerciseId, rows.map((r) => r.id)), isNull(sets.deletedAt)))
    .orderBy(asc(sets.position))
    .all();
  const history = pastWorkouts(rows.map((r) => r.exercise.id));
  return rows.map((r) => ({
    ...r,
    sets: setRows.filter((s) => s.workoutExerciseId === r.id),
    prev: previousSets(history.get(r.exercise.id) ?? [], workout.routineId),
  }));
}

// Các buổi đã xong có những bài này, mỗi buổi kèm set đã xong theo thứ tự.
export function pastWorkouts(exerciseIds: string[]): Map<string, PastWorkout[]> {
  const result = new Map<string, PastWorkout[]>();
  if (exerciseIds.length === 0) return result;
  const rows = db
    .select({
      workoutId: workouts.id,
      routineId: workouts.routineId,
      endedAt: workouts.endedAt,
      exerciseId: workoutExercises.exerciseId,
      setType: sets.setType,
      weightKg: sets.weightKg,
      reps: sets.reps,
      durationSec: sets.durationSec,
      distanceM: sets.distanceM,
    })
    .from(sets)
    .innerJoin(workoutExercises, eq(workoutExercises.id, sets.workoutExerciseId))
    .innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId))
    .where(
      and(
        inArray(workoutExercises.exerciseId, exerciseIds),
        eq(workouts.status, 'done'),
        eq(sets.completed, true),
        isNull(workouts.deletedAt),
        isNull(workoutExercises.deletedAt),
        isNull(sets.deletedAt),
      ),
    )
    .orderBy(desc(workouts.endedAt), asc(workoutExercises.position), asc(sets.position))
    .all();
  const byKey = new Map<string, PastWorkout>();
  for (const r of rows) {
    const key = r.workoutId + r.exerciseId;
    let past = byKey.get(key);
    if (!past) {
      past = { routineId: r.routineId, endedAt: r.endedAt ?? 0, sets: [] };
      byKey.set(key, past);
      result.set(r.exerciseId, [...(result.get(r.exerciseId) ?? []), past]);
    }
    past.sets.push({ setType: r.setType, weightKg: r.weightKg, reps: r.reps, durationSec: r.durationSec, distanceM: r.distanceM });
  }
  return result;
}

export function addExercises(workout: Workout, exerciseIds: string[]) {
  const history = pastWorkouts(exerciseIds);
  db.transaction((tx) => {
    let position = (tx.select({ p: max(workoutExercises.position) }).from(workoutExercises).where(eq(workoutExercises.workoutId, workout.id)).get()?.p ?? -1) + 1;
    for (const exerciseId of exerciseIds) {
      const weId = tx.insert(workoutExercises).values({ workoutId: workout.id, exerciseId, position: position++ }).returning({ id: workoutExercises.id }).get().id;
      const prev = previousSets(history.get(exerciseId) ?? [], workout.routineId);
      const count = initialSetCount(prev);
      tx.insert(sets)
        .values(Array.from({ length: count }, (_, i) => ({ workoutExerciseId: weId, position: i, setType: prev[i]?.setType ?? 'normal' })))
        .run();
    }
  });
}

// "Thêm set" chép số của set ngay trên (Q19).
export function addSet(item: WorkoutItem) {
  const last = item.sets[item.sets.length - 1];
  db.insert(sets)
    .values({
      workoutExerciseId: item.id,
      position: (last?.position ?? -1) + 1,
      weightKg: last?.weightKg ?? null,
      reps: last?.reps ?? null,
      durationSec: last?.durationSec ?? null,
      distanceM: last?.distanceM ?? null,
    })
    .run();
}

export function updateSet(id: string, patch: Partial<Pick<SetRow, 'setType' | 'weightKg' | 'reps' | 'durationSec' | 'distanceM'>>) {
  db.update(sets).set(patch).where(eq(sets.id, id)).run();
}

export function deleteSet(id: string) {
  db.update(sets).set({ deletedAt: Date.now() }).where(eq(sets.id, id)).run();
}

export function restSecondsFor(item: WorkoutItem): number {
  // shortcut: chưa có routine (giai đoạn 3) nên bỏ qua thời gian nghỉ của routine.
  return resolveRestSeconds([item.restSeconds, item.exercise.restSeconds], defaultRest());
}

export function setItemRest(item: WorkoutItem, sec: number) {
  db.update(workoutExercises).set({ restSeconds: sec }).where(eq(workoutExercises.id, item.id)).run();
}

// Chạm ô "Xong". Trả về ô còn thiếu nếu chưa đánh dấu được.
export function toggle(workout: Workout, item: WorkoutItem, index: number, now = Date.now()) {
  const set = item.sets[index];
  const result = toggleSet({ set, prev: item.prev[index], type: item.exercise.type as ExerciseType, rest: workout, now, restSec: restSecondsFor(item) });
  if ('missing' in result) return result;
  db.transaction((tx) => {
    const { weightKg, reps, durationSec, distanceM, completed } = result.set;
    tx.update(sets).set({ weightKg, reps, durationSec, distanceM, completed }).where(eq(sets.id, set.id)).run();
    tx.update(workouts).set(result.rest).where(eq(workouts.id, workout.id)).run();
  });
  return result;
}

export function setRest(workoutId: string, rest: Rest) {
  db.update(workouts).set(rest).where(eq(workouts.id, workoutId)).run();
}

export function shiftWorkoutRest(workout: Workout, deltaSec: number, now = Date.now()): Rest {
  const rest = shiftRest(workout, deltaSec, now);
  setRest(workout.id, rest);
  return rest;
}

export function moveItem(items: WorkoutItem[], index: number, dir: -1 | 1) {
  if (!items[index + dir]) return;
  const order = items.map((i) => i.id);
  [order[index], order[index + dir]] = [order[index + dir], order[index]];
  // Đánh số lại cả buổi vì vị trí cũ có thể bị hở sau khi bỏ bài.
  db.transaction((tx) => {
    order.forEach((id, position) => tx.update(workoutExercises).set({ position }).where(eq(workoutExercises.id, id)).run());
  });
}

export function removeItem(item: WorkoutItem) {
  const now = Date.now();
  db.transaction((tx) => {
    tx.update(sets).set({ deletedAt: now }).where(eq(sets.workoutExerciseId, item.id)).run();
    tx.update(workoutExercises).set({ deletedAt: now }).where(eq(workoutExercises.id, item.id)).run();
  });
}

// Lưu buổi: bỏ set chưa xong. Trả về false nếu chưa có set nào xong.
export function finishWorkout(workout: Workout, items: WorkoutItem[], now = Date.now()): boolean {
  const plan = finishPlan(items.flatMap((i) => i.sets));
  if (!plan.canSave) return false;
  db.transaction((tx) => {
    if (plan.dropSetIds.length) tx.update(sets).set({ deletedAt: now }).where(inArray(sets.id, plan.dropSetIds)).run();
    tx.update(workouts).set({ status: 'done', endedAt: now, ...noRest }).where(eq(workouts.id, workout.id)).run();
  });
  return true;
}

export function cancelWorkout(workout: Workout) {
  db.update(workouts).set({ deletedAt: Date.now(), ...noRest }).where(eq(workouts.id, workout.id)).run();
}

// Thư viện bài tập

export function allExercises(): Exercise[] {
  return db.select().from(exercises).where(isNull(exercises.deletedAt)).orderBy(asc(exercises.name), asc(exercises.equipment)).all();
}

export function getExercise(id: string): Exercise | undefined {
  return db.select().from(exercises).where(eq(exercises.id, id)).get();
}

export function exerciseHasSets(id: string): boolean {
  return !!db
    .select({ id: sets.id })
    .from(sets)
    .innerJoin(workoutExercises, eq(workoutExercises.id, sets.workoutExerciseId))
    .where(and(eq(workoutExercises.exerciseId, id), isNull(sets.deletedAt), isNull(workoutExercises.deletedAt)))
    .get();
}

export type ExerciseInput = Pick<Exercise, 'name' | 'equipment' | 'type' | 'primaryMuscle' | 'secondaryMuscles' | 'weightCount' | 'restSeconds'>;

export function saveExercise(id: string | undefined, input: ExerciseInput): string {
  if (id) {
    db.update(exercises).set(input).where(eq(exercises.id, id)).run();
    return id;
  }
  return db.insert(exercises).values({ ...input, source: 'user' }).returning({ id: exercises.id }).get().id;
}

export function setExerciseHidden(id: string, isHidden: boolean) {
  db.update(exercises).set({ isHidden }).where(eq(exercises.id, id)).run();
}

export function deleteExercise(id: string) {
  db.update(exercises).set({ deletedAt: Date.now() }).where(eq(exercises.id, id)).run();
}

// Tên hiển thị kèm dụng cụ, vì cùng động tác khác dụng cụ là hai bài riêng.
export const exerciseTitle = (e: Pick<Exercise, 'name' | 'equipment'>) =>
  e.equipment === 'none' ? e.name : `${e.name} (${equipment[e.equipment]})`;
