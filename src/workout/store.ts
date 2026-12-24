import { and, asc, count, desc, eq, gt, gte, inArray, isNull, lt, max, notExists, notInArray, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { useNavigation } from 'expo-router';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useMemo, useReducer, useRef } from 'react';

import journal from '../../drizzle/meta/_journal.json';
import { db } from '../db';
import { equipment, type ExerciseType } from '../db/catalog';
import { exercises, measurements, progressPhotos, routineExercises, routines, sets, settings, workoutBests, workoutExercises, workouts } from '../db/schema';
import { seed } from '../db/seed';
import { DEVICE_SETTINGS, TABLES, type Tables } from './backup.ts';
import { type Angle, byDate, type MeasureEntry, type MeasureValues } from './measurements.ts';
import { syncWorkoutNotifications } from './notify';
import { initialSetCount, occurrences, type PastWorkout, type PrevSet, previousSets } from './previous.ts';
import { BAR_KG, parsePlateSet, type PlateSet } from './plates.ts';
import { noRest, type Rest, resolveRestSeconds, shiftRest } from './rest.ts';
import { type RoutineItem, routineStartSets, routineUpdate } from './routine.ts';
import type { ProfileWorkout } from './profile.ts';
import { type Metric, metricsFor, metricValue, newRecords } from './records.ts';
import { type Step, tickSteps } from './notifySteps.ts';
import { moved } from './drag.ts';
import { finishPlan, toggleSet } from './sets.ts';
import { workoutTotals } from './volume.ts';

// Mọi thao tác của buổi tập ghi thẳng xuống SQLite (yêu cầu chạy nền trong đặc tả).

export type Workout = typeof workouts.$inferSelect;
export type Exercise = typeof exercises.$inferSelect;
export type SetRow = typeof sets.$inferSelect;
export type WorkoutItem = { id: string; restSeconds: number | null; routineRestSeconds: number | null; exercise: Exercise; sets: SetRow[]; prev: PrevSet[] };
export type Routine = typeof routines.$inferSelect;

const DEFAULT_REST = 90;

// Bỏ qua bảng phụ workout_bests: điền bảng này không đổi kết quả truy vấn nào.
const onDataChange = (run: () => void) => addDatabaseChangeListener((e) => e.tableName !== 'workout_bests' && run());

// Chạy lại truy vấn đồng bộ mỗi khi SQLite có thay đổi. useLiveQuery của Drizzle chỉ theo dõi bảng gốc nên không đủ cho truy vấn nối bảng.
export function useQuery<T>(fn: () => T, deps: unknown[] = []): T {
  const [version, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const sub = onDataChange(bump);
    return () => sub.remove();
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(fn, [version, ...deps]);
}

// Như useQuery, cho truy vấn nặng ở tab: tab vẫn nằm trong bộ nhớ khi đang tập, nên lúc không hiện thì chờ tới khi quay lại mới chạy.
export function useTabQuery<T>(fn: () => T, deps: unknown[] = []): T {
  const navigation = useNavigation();
  const [version, bump] = useReducer((n: number) => n + 1, 0);
  const stale = useRef(false);
  useEffect(() => {
    const sub = onDataChange(() => {
      if (navigation.isFocused()) bump();
      else stale.current = true;
    });
    const offFocus = navigation.addListener('focus', () => {
      if (stale.current) bump();
      stale.current = false;
    });
    return () => {
      sub.remove();
      offFocus();
    };
  }, [navigation]);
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

export function barKg(): number {
  return Number(getSetting('barKg') ?? BAR_KG);
}

export function plateSet(): PlateSet {
  return parsePlateSet(getSetting('plates'));
}

export function activeWorkout(): Workout | undefined {
  return db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'active'), isNull(workouts.deletedAt)))
    .get();
}

// Buổi đã lưu: không tính buổi đang tập và buổi đã xóa.
const savedWorkout = () => and(eq(workouts.status, 'done'), isNull(workouts.deletedAt));

export function getWorkout(id: string): Workout | undefined {
  return db.select().from(workouts).where(and(eq(workouts.id, id), isNull(workouts.deletedAt))).get();
}

// Buổi từ routine: lấy tên routine, tạo sẵn đủ số set dự kiến và điền theo lần tập routine gần nhất.
export function startRoutine(routineId: string, now = Date.now()): string {
  const routine = getRoutine(routineId)!;
  const rows = routineRows(routineId);
  const ids = rows.map((r) => r.exercise.id);
  const history = lastWorkouts(ids, routineId);
  const nth = occurrences(ids);
  return db.transaction((tx) => {
    const id = tx.insert(workouts).values({ name: routine.name, startedAt: now, status: 'active', routineId }).returning({ id: workouts.id }).get().id;
    rows.forEach((r, position) => {
      const weId = tx.insert(workoutExercises).values({ workoutId: id, exerciseId: r.exercise.id, position }).returning({ id: workoutExercises.id }).get().id;
      const planned = routineStartSets(r.targetSets, previousSets(history.get(r.exercise.id) ?? [], routineId, nth[position]));
      tx.insert(sets).values(planned.map((s, i) => ({ ...s, workoutExerciseId: weId, position: i }))).run();
    });
    return id;
  });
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
  // "Lần trước" của buổi đã lưu là buổi trước nó, không phải chính nó.
  const ids = rows.map((r) => r.exercise.id);
  const history = lastWorkouts(ids, workout.routineId, workout.startedAt);
  const nth = occurrences(ids);
  // Bài lặp lại: lần thứ n trong buổi lấy thời gian nghỉ của lần thứ n trong routine.
  const routineRest = new Map<string, (number | null)[]>();
  if (workout.routineId) for (const r of routineRows(workout.routineId)) routineRest.set(r.exercise.id, [...(routineRest.get(r.exercise.id) ?? []), r.restSeconds]);
  return rows.map((r, i) => ({
    ...r,
    routineRestSeconds: routineRest.get(r.exercise.id)?.[nth[i]] ?? null,
    sets: setRows.filter((s) => s.workoutExerciseId === r.id),
    prev: previousSets(history.get(r.exercise.id) ?? [], workout.routineId, nth[i]),
  }));
}

// Set đã xong của những bài này trong các buổi đã lưu. before: chỉ lấy buổi bắt đầu trước mốc này.
const pastSets = (exerciseIds: string[], before?: number) =>
  and(
    inArray(workoutExercises.exerciseId, exerciseIds),
    savedWorkout(),
    eq(sets.completed, true),
    isNull(workoutExercises.deletedAt),
    isNull(sets.deletedAt),
    before === undefined ? undefined : lt(workouts.startedAt, before),
  );

// Dữ liệu cho previousSets: chỉ nạp lần tập gần nhất của mỗi bài (cùng routine nếu có), không nạp cả lịch sử.
function lastWorkouts(exerciseIds: string[], routineId: string | null, before?: number): Map<string, PastWorkout[]> {
  const latest = db
    .select({ id: workouts.id, at: max(workouts.endedAt) }) // SQLite lấy id từ đúng dòng có max
    .from(workoutExercises)
    .innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId))
    .innerJoin(sets, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(and(pastSets(exerciseIds, before), routineId === null ? undefined : eq(workouts.routineId, routineId)))
    .groupBy(workoutExercises.exerciseId)
    .all();
  return pastWorkouts(exerciseIds, inArray(workouts.id, latest.map((w) => w.id)));
}

// Các buổi đã lưu có những bài này, mỗi buổi kèm set đã xong theo thứ tự.
export function pastWorkouts(exerciseIds: string[], only?: SQL): Map<string, PastWorkout[]> {
  const result = new Map<string, PastWorkout[]>();
  if (exerciseIds.length === 0) return result;
  const rows = db
    .select({
      workoutId: workouts.id,
      routineId: workouts.routineId,
      endedAt: workouts.endedAt,
      exerciseId: workoutExercises.exerciseId,
      itemId: workoutExercises.id,
      setType: sets.setType,
      weightKg: sets.weightKg,
      reps: sets.reps,
      durationSec: sets.durationSec,
      distanceM: sets.distanceM,
      rpe: sets.rpe,
    })
    .from(sets)
    .innerJoin(workoutExercises, eq(workoutExercises.id, sets.workoutExerciseId))
    .innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId))
    .where(and(pastSets(exerciseIds), only))
    .orderBy(desc(workouts.endedAt), asc(workoutExercises.position), asc(sets.position))
    .all();
  const byKey = new Map<string, PastWorkout & { parts: PrevSet[][] }>();
  const lastItem = new Map<string, string>();
  for (const r of rows) {
    const key = `${r.workoutId}|${r.exerciseId}`;
    let past = byKey.get(key);
    if (!past) {
      past = { routineId: r.routineId, endedAt: r.endedAt ?? 0, sets: [], parts: [] };
      byKey.set(key, past);
      result.set(r.exerciseId, [...(result.get(r.exerciseId) ?? []), past]);
    }
    // Hàng đã xếp theo vị trí bài nên các lần xuất hiện của bài nối tiếp nhau.
    if (lastItem.get(key) !== r.itemId) {
      past.parts.push([]);
      lastItem.set(key, r.itemId);
    }
    const set = { setType: r.setType, weightKg: r.weightKg, reps: r.reps, durationSec: r.durationSec, distanceM: r.distanceM, rpe: r.rpe };
    past.sets.push(set);
    past.parts[past.parts.length - 1].push(set);
  }
  return result;
}

export function addExercises(workout: Workout, exerciseIds: string[]) {
  const history = lastWorkouts(exerciseIds, workout.routineId, workout.startedAt);
  const existing = db
    .select({ exerciseId: workoutExercises.exerciseId })
    .from(workoutExercises)
    .where(and(eq(workoutExercises.workoutId, workout.id), isNull(workoutExercises.deletedAt)))
    .all();
  const nth = occurrences(exerciseIds, existing.map((e) => e.exerciseId));
  db.transaction((tx) => {
    let position = (tx.select({ p: max(workoutExercises.position) }).from(workoutExercises).where(eq(workoutExercises.workoutId, workout.id)).get()?.p ?? -1) + 1;
    exerciseIds.forEach((exerciseId, k) => {
      const weId = tx.insert(workoutExercises).values({ workoutId: workout.id, exerciseId, position: position++ }).returning({ id: workoutExercises.id }).get().id;
      const prev = previousSets(history.get(exerciseId) ?? [], workout.routineId, nth[k]);
      const count = initialSetCount(prev);
      tx.insert(sets)
        .values(Array.from({ length: count }, (_, i) => ({ workoutExerciseId: weId, position: i, setType: prev[i]?.setType ?? 'normal' })))
        .run();
    });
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

export function updateSet(id: string, patch: Partial<Pick<SetRow, 'setType' | 'weightKg' | 'reps' | 'durationSec' | 'distanceM' | 'rpe'>>) {
  db.update(sets).set(patch).where(eq(sets.id, id)).run();
}

export function deleteSet(id: string) {
  db.update(sets).set({ deletedAt: Date.now() }).where(eq(sets.id, id)).run();
}

// Nút trên thông báo khi app đang chạy: Kotlin chuyển cho JS ghi bằng expo-sqlite, làm như nút trong app.
// setId: set thông báo đang ghi "Tiếp"; đã tích hoặc đã xóa thì bỏ qua.
export function notificationAction(action: 'done' | 'minus' | 'plus' | 'skip', setId: string | null, now = Date.now()) {
  const workout = activeWorkout();
  if (!workout) return;
  if (action === 'done') {
    for (const item of workoutItems(workout)) {
      const index = item.sets.findIndex((s) => s.id === setId);
      if (index >= 0 && !item.sets[index].completed) toggle(workout, item, index, now);
    }
  } else if (action === 'skip') setRest(workout.id, noRest);
  else shiftWorkoutRest(workout, action === 'plus' ? 15 : -15, now);
  // Màn đang tập có thể không mở: tự cập nhật thông báo.
  const after = activeWorkout();
  if (after) syncWorkoutNotifications(after, notificationSteps(workoutItems(after)));
}

// Chuỗi set nút "Xong set" trên thông báo sẽ tích.
export function notificationSteps(items: WorkoutItem[]): Step[] {
  return tickSteps(items.map((i) => ({ title: exerciseTitle(i.exercise), type: i.exercise.type as ExerciseType, restSec: restSecondsFor(i), sets: i.sets, prev: i.prev })));
}

export function restSecondsFor(item: WorkoutItem): number {
  return resolveRestSeconds([item.restSeconds, item.routineRestSeconds, item.exercise.restSeconds], defaultRest());
}

export function setItemRest(item: WorkoutItem, sec: number) {
  db.update(workoutExercises).set({ restSeconds: sec }).where(eq(workoutExercises.id, item.id)).run();
}

// Chạm ô "Xong". Trả về ô còn thiếu nếu chưa đánh dấu được.
export function toggle(workout: Workout, item: WorkoutItem, index: number, now = Date.now()) {
  // Đọc lại set và đồng hồ nghỉ: bấm Xong ngay sau khi gõ thì item trên màn hình chưa có số vừa gõ, ghi theo item sẽ đè mất số đó.
  const set = db.select().from(sets).where(eq(sets.id, item.sets[index].id)).get()!;
  const result = toggleSet({ set, prev: item.prev[index], type: item.exercise.type as ExerciseType, rest: getWorkout(workout.id) ?? workout, now, restSec: restSecondsFor(item) });
  if ('missing' in result) return result;
  db.transaction((tx) => {
    const { weightKg, reps, durationSec, distanceM, completed } = result.set;
    tx.update(sets).set({ weightKg, reps, durationSec, distanceM, completed, completedAt: completed ? now : null }).where(eq(sets.id, set.id)).run();
    // Sửa buổi đã lưu thì không chạy đồng hồ nghỉ.
    if (workout.status === 'active') tx.update(workouts).set(result.rest).where(eq(workouts.id, workout.id)).run();
  });
  return result;
}

export function setRest(workoutId: string, rest: Rest) {
  db.update(workouts).set(rest).where(eq(workouts.id, workoutId)).run();
}

export function shiftWorkoutRest(workout: Workout, deltaSec: number, now = Date.now()): Rest {
  // Đọc lại: bấm nhanh thì workout trên màn hình chưa có lần bấm trước.
  const rest = shiftRest(getWorkout(workout.id) ?? workout, deltaSec, now);
  setRest(workout.id, rest);
  return rest;
}

// Đổi chỗ dòng index với dòng kế bên (không làm gì nếu đã ở đầu hoặc cuối), rồi đánh số lại cả danh sách
// vì vị trí cũ có thể bị hở sau khi bỏ dòng.
function move(table: typeof workoutExercises | typeof routines | typeof routineExercises, ids: string[], from: number, to: number) {
  const order = moved(ids, from, to);
  db.transaction((tx) => {
    order.forEach((id, position) => tx.update(table).set({ position }).where(eq(table.id, id)).run());
  });
}

export const moveItem = (items: WorkoutItem[], from: number, to: number) => move(workoutExercises, items.map((i) => i.id), from, to);

export function removeItem(item: WorkoutItem) {
  const now = Date.now();
  db.transaction((tx) => {
    tx.update(sets).set({ deletedAt: now }).where(eq(sets.workoutExerciseId, item.id)).run();
    tx.update(workoutExercises).set({ deletedAt: now }).where(eq(workoutExercises.id, item.id)).run();
  });
}

// Lưu buổi, hoặc xong sửa buổi đã lưu: bỏ set chưa xong và bài không còn set nào. Trả về false nếu chưa có set nào xong.
export function finishWorkout(workout: Workout, items: WorkoutItem[], now = Date.now()): boolean {
  const plan = finishPlan(items.flatMap((i) => i.sets));
  if (!plan.canSave) return false;
  const emptyItemIds = items.filter((i) => !i.sets.some((s) => s.completed)).map((i) => i.id);
  db.transaction((tx) => {
    if (plan.dropSetIds.length) tx.update(sets).set({ deletedAt: now }).where(inArray(sets.id, plan.dropSetIds)).run();
    if (emptyItemIds.length) tx.update(workoutExercises).set({ deletedAt: now }).where(inArray(workoutExercises.id, emptyItemIds)).run();
    if (workout.status === 'active') tx.update(workouts).set({ status: 'done', endedAt: now, ...noRest }).where(eq(workouts.id, workout.id)).run();
  });
  return true;
}

export function cancelWorkout(workout: Workout) {
  db.update(workouts).set({ deletedAt: Date.now(), ...noRest }).where(eq(workouts.id, workout.id)).run();
}

export function deleteWorkout(id: string) {
  db.update(workouts).set({ deletedAt: Date.now() }).where(eq(workouts.id, id)).run();
}

// Lịch sử

export type HistoryEntry = { workout: Workout; items: { exercise: Exercise; doneSets: number }[]; volume: number; doneSets: number; records: number };

export const HISTORY_PAGE = 30;

// Bài của từng buổi kèm set đã xong, cho Lịch sử và Hồ sơ.
function doneItems(done: Workout[]) {
  const byWorkout = new Map<string, Map<string, { exercise: Exercise; sets: SetRow[] }>>();
  if (done.length === 0) return byWorkout;
  const rows = db
    .select({ workoutId: workoutExercises.workoutId, weId: workoutExercises.id, exercise: exercises, set: sets })
    .from(sets)
    .innerJoin(workoutExercises, eq(workoutExercises.id, sets.workoutExerciseId))
    .innerJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
    .where(
      and(
        inArray(workoutExercises.workoutId, done.map((w) => w.id)),
        eq(sets.completed, true),
        isNull(workoutExercises.deletedAt),
        isNull(sets.deletedAt),
      ),
    )
    .orderBy(asc(workoutExercises.position), asc(sets.position))
    .all();
  for (const r of rows) {
    let items = byWorkout.get(r.workoutId);
    if (!items) byWorkout.set(r.workoutId, (items = new Map()));
    let item = items.get(r.weId);
    if (!item) items.set(r.weId, (item = { exercise: r.exercise, sets: [] }));
    item.sets.push(r.set);
  }
  return byWorkout;
}

const savedWorkouts = (only?: SQL) => db.select().from(workouts).where(and(savedWorkout(), only)).orderBy(desc(workouts.startedAt), desc(workouts.id));

function toEntries(done: Workout[]): HistoryEntry[] {
  const byWorkout = doneItems(done);
  const records = recordCounts(done.map((w) => w.id));
  return done.map((workout) => {
    const items = [...(byWorkout.get(workout.id)?.values() ?? [])];
    return { workout, items: items.map((i) => ({ exercise: i.exercise, doneSets: i.sets.length })), ...workoutTotals(items), records: records.get(workout.id) ?? 0 };
  });
}

// Một trang của danh sách Lịch sử (trang 0 là các buổi mới nhất).
export function historyPage(page: number): HistoryEntry[] {
  return toEntries(savedWorkouts().limit(HISTORY_PAGE).offset(page * HISTORY_PAGE).all());
}

// Các buổi bắt đầu trong tháng (giờ máy), mới trước. month tính từ 0 như Date.
export function historyMonth(year: number, month: number): HistoryEntry[] {
  return toEntries(savedWorkouts(and(gte(workouts.startedAt, new Date(year, month, 1).getTime()), lt(workouts.startedAt, new Date(year, month + 1, 1).getTime()))).all());
}

// Các buổi màn Hồ sơ cần, mới trước: 43 ngày gần nhất (đủ 6 tuần và kỳ 4 tuần), luôn có buổi gần nhất dù đã lâu.
export function profileWorkouts(now = Date.now()): ProfileWorkout<Exercise>[] {
  const last = db.select({ at: max(workouts.startedAt) }).from(workouts).where(savedWorkout()).get()?.at ?? now;
  const done = savedWorkouts(gte(workouts.startedAt, Math.min(last, now - 43 * 86_400_000))).all();
  const byWorkout = doneItems(done);
  return done.map((w) => ({ name: w.name, startedAt: w.startedAt, endedAt: w.endedAt ?? w.startedAt, items: [...(byWorkout.get(w.id)?.values() ?? [])] }));
}

// Kỷ lục

// Tính các buổi đã lưu chưa có trong bảng phụ (buổi mới, buổi vừa sửa, sau khi khôi phục). before: chỉ cần các buổi trước mốc này.
function fillBests(before?: number) {
  const missing = db
    .select({ id: workouts.id })
    .from(workouts)
    .where(
      and(
        savedWorkout(),
        before === undefined ? undefined : lt(workouts.startedAt, before),
        notExists(db.select({ id: workoutBests.workoutId }).from(workoutBests).where(eq(workoutBests.workoutId, workouts.id))),
      ),
    )
    .all();
  if (missing.length === 0) return;
  const rows = db
    .select({
      workoutExerciseId: workoutExercises.id,
      workoutId: workouts.id,
      exerciseId: exercises.id,
      startedAt: workouts.startedAt,
      type: exercises.type,
      weightCount: exercises.weightCount,
      setType: sets.setType,
      weightKg: sets.weightKg,
      reps: sets.reps,
      durationSec: sets.durationSec,
      distanceM: sets.distanceM,
    })
    .from(sets)
    .innerJoin(workoutExercises, eq(workoutExercises.id, sets.workoutExerciseId))
    .innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId))
    .innerJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
    .where(and(inArray(workouts.id, missing.map((w) => w.id)), eq(sets.completed, true), isNull(workoutExercises.deletedAt), isNull(sets.deletedAt)))
    .all();
  const bests = new Map<string, typeof workoutBests.$inferInsert>();
  for (const r of rows) {
    for (const metric of metricsFor[r.type]) {
      const value = metricValue(r, metric, r);
      if (value === null) continue;
      const key = `${r.workoutExerciseId}|${metric}`;
      const old = bests.get(key);
      if (!old) bests.set(key, { workoutExerciseId: r.workoutExerciseId, metric, workoutId: r.workoutId, exerciseId: r.exerciseId, startedAt: r.startedAt, value });
      else if (value > old.value) old.value = value;
    }
  }
  const values = [...bests.values()];
  db.transaction((tx) => {
    for (let i = 0; i < values.length; i += 200) tx.insert(workoutBests).values(values.slice(i, i + 200)).run();
  });
}

// Số kỷ lục của từng buổi: mỗi bài so với các buổi bắt đầu trước buổi đó, như recordBadges.
function recordCounts(workoutIds: string[]): Map<string, number> {
  fillBests();
  const past = alias(workoutBests, 'past');
  const best = db
    .select({ v: max(past.value) })
    .from(past)
    .where(and(eq(past.exerciseId, workoutBests.exerciseId), eq(past.metric, workoutBests.metric), lt(past.startedAt, workoutBests.startedAt)));
  const rows = db
    .select({ id: workoutBests.workoutId, n: count() })
    .from(workoutBests)
    .where(and(inArray(workoutBests.workoutId, workoutIds), gt(workoutBests.value, best)))
    .groupBy(workoutBests.workoutId)
    .all();
  return new Map(rows.map((r) => [r.id, r.n]));
}

// Routine

export type RoutineRow = { id: string; exercise: Exercise; targetSets: number; restSeconds: number | null };
export type RoutineSummary = Routine & { exercises: Exercise[]; lastAt: number | null };

const DEFAULT_TARGET_SETS = 3;

export function getRoutine(id: string): Routine | undefined {
  return db.select().from(routines).where(and(eq(routines.id, id), isNull(routines.deletedAt))).get();
}

export function routineRows(routineId: string): RoutineRow[] {
  return db
    .select({ id: routineExercises.id, exercise: exercises, targetSets: routineExercises.targetSets, restSeconds: routineExercises.restSeconds })
    .from(routineExercises)
    .innerJoin(exercises, eq(exercises.id, routineExercises.exerciseId))
    .where(and(eq(routineExercises.routineId, routineId), isNull(routineExercises.deletedAt)))
    .orderBy(asc(routineExercises.position))
    .all();
}

// Danh sách ở tab Tập, kèm các bài và lần tập gần nhất.
export function routineList(): RoutineSummary[] {
  const list = db.select().from(routines).where(isNull(routines.deletedAt)).orderBy(asc(routines.position)).all();
  const last = new Map(
    db
      .select({ routineId: workouts.routineId, at: max(workouts.startedAt) })
      .from(workouts)
      .where(savedWorkout())
      .groupBy(workouts.routineId)
      .all()
      .map((r) => [r.routineId, r.at]),
  );
  return list.map((r) => ({ ...r, exercises: routineRows(r.id).map((x) => x.exercise), lastAt: last.get(r.id) ?? null }));
}

const toItem = (r: RoutineRow): RoutineItem => ({ exerciseId: r.exercise.id, targetSets: r.targetSets, restSeconds: r.restSeconds });

export function createRoutine(name: string, items: RoutineItem[] = [], notes: string | null = null): string {
  return db.transaction((tx) => {
    const position = (tx.select({ p: max(routines.position) }).from(routines).get()?.p ?? -1) + 1;
    const id = tx.insert(routines).values({ name, notes, position }).returning({ id: routines.id }).get().id;
    if (items.length) tx.insert(routineExercises).values(items.map((i, p) => ({ ...i, routineId: id, position: p }))).run();
    return id;
  });
}

export function updateRoutine(id: string, patch: Partial<Pick<Routine, 'name' | 'notes'>>) {
  db.update(routines).set(patch).where(eq(routines.id, id)).run();
}

export function duplicateRoutine(id: string): string {
  const routine = getRoutine(id)!;
  return createRoutine(`${routine.name} (bản sao)`, routineRows(id).map(toItem), routine.notes);
}

// Xóa mềm; các buổi đã tập theo routine vẫn giữ routineId.
export function deleteRoutine(id: string) {
  const now = Date.now();
  db.transaction((tx) => {
    tx.update(routineExercises).set({ deletedAt: now }).where(eq(routineExercises.routineId, id)).run();
    tx.update(routines).set({ deletedAt: now }).where(eq(routines.id, id)).run();
  });
}

export const moveRoutine = (list: Routine[], from: number, to: number) => move(routines, list.map((r) => r.id), from, to);

export function addRoutineExercises(routineId: string, exerciseIds: string[]) {
  db.transaction((tx) => {
    let position =
      (tx.select({ p: max(routineExercises.position) }).from(routineExercises).where(eq(routineExercises.routineId, routineId)).get()?.p ?? -1) + 1;
    for (const exerciseId of exerciseIds) {
      tx.insert(routineExercises).values({ routineId, exerciseId, position: position++, targetSets: DEFAULT_TARGET_SETS }).run();
    }
  });
}

export function updateRoutineRow(id: string, patch: Partial<Pick<RoutineRow, 'targetSets' | 'restSeconds'>>) {
  db.update(routineExercises).set(patch).where(eq(routineExercises.id, id)).run();
}

export function removeRoutineRow(id: string) {
  db.update(routineExercises).set({ deletedAt: Date.now() }).where(eq(routineExercises.id, id)).run();
}

export const moveRoutineRow = (rows: RoutineRow[], from: number, to: number) => move(routineExercises, rows.map((r) => r.id), from, to);

// Thay toàn bộ bài của routine, khi cập nhật routine theo buổi vừa xong.
export function replaceRoutineItems(routineId: string, items: RoutineItem[]) {
  const now = Date.now();
  db.transaction((tx) => {
    tx.update(routineExercises)
      .set({ deletedAt: now })
      .where(and(eq(routineExercises.routineId, routineId), isNull(routineExercises.deletedAt)))
      .run();
    if (items.length) tx.insert(routineExercises).values(items.map((i, position) => ({ ...i, routineId, position }))).run();
  });
}

// Đếm mọi dòng set, kể cả set chưa tích (bỏ qua bài hay set không tính là lệch), kèm thời gian nghỉ sửa trong buổi.
const sessionItems = (items: WorkoutItem[]) => items.map((i) => ({ exerciseId: i.exercise.id, sets: i.sets.length, restSeconds: i.restSeconds }));

// Routine mới nếu buổi lệch khỏi routine gốc (routine còn tồn tại), không thì null.
export function routineUpdateFor(workout: Workout, items: WorkoutItem[]): RoutineItem[] | null {
  if (!workout.routineId || !getRoutine(workout.routineId)) return null;
  return routineUpdate(routineRows(workout.routineId).map(toItem), sessionItems(items));
}

// Huy hiệu kỷ lục của từng set trong buổi, so với các buổi bắt đầu trước buổi này.
export function recordBadges(workout: Workout, items: WorkoutItem[]): Metric[][][] {
  fillBests(workout.startedAt);
  const rows = db
    .select({ exerciseId: workoutBests.exerciseId, metric: workoutBests.metric, value: max(workoutBests.value) })
    .from(workoutBests)
    .where(and(inArray(workoutBests.exerciseId, items.map((i) => i.exercise.id)), lt(workoutBests.startedAt, workout.startedAt)))
    .groupBy(workoutBests.exerciseId, workoutBests.metric)
    .all();
  return items.map((i) => newRecords(new Map(rows.filter((r) => r.exerciseId === i.exercise.id).map((r) => [r.metric, r.value!])), i.sets, i.exercise));
}

// "Lưu thành routine mới": các bài có set xong, thời gian nghỉ như trong buổi. Buổi trống được gắn vào routine mới
// để lần đầu tập routine có cột "Lần trước".
export function saveAsRoutine(workout: Workout, items: WorkoutItem[]): string {
  const done = items.filter((i) => i.sets.some((s) => s.completed));
  const id = createRoutine(
    workout.name,
    done.map((i) => ({ exerciseId: i.exercise.id, targetSets: i.sets.filter((s) => s.completed).length, restSeconds: i.restSeconds ?? i.routineRestSeconds })),
  );
  if (!workout.routineId) db.update(workouts).set({ routineId: id }).where(eq(workouts.id, workout.id)).run();
  return id;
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

// Chỉ số cơ thể và ảnh tiến độ

export type Photo = typeof progressPhotos.$inferSelect;
export type Measurement = MeasureEntry & { photos: Photo[] };

// Mới nhất trước.
export function measurementList(): Measurement[] {
  const photos = db.select().from(progressPhotos).where(isNull(progressPhotos.deletedAt)).all();
  return db
    .select()
    .from(measurements)
    .where(isNull(measurements.deletedAt))
    .all()
    .map((m) => ({ ...m, photos: photos.filter((p) => p.measurementId === m.id) }))
    .sort(byDate)
    .reverse();
}

export const getMeasurement = (id: string) => measurementList().find((m) => m.id === id);

// Ghi một lần đo khi bấm Lưu: số liệu, ảnh mới (file đã nằm trong thư mục ảnh) và ảnh bỏ đi. Trả id lần ghi.
export function saveMeasurement(m: { id?: string; date: string; values: MeasureValues; addPhotos: { angle: Angle; fileName: string }[]; removePhotoIds: string[] }): string {
  const now = Date.now();
  return db.transaction((tx) => {
    let id = m.id;
    if (id) tx.update(measurements).set({ date: m.date, ...m.values }).where(eq(measurements.id, id)).run();
    else id = tx.insert(measurements).values({ date: m.date, ...m.values }).returning({ id: measurements.id }).get().id;
    if (m.removePhotoIds.length) tx.update(progressPhotos).set({ deletedAt: now }).where(inArray(progressPhotos.id, m.removePhotoIds)).run();
    for (const p of m.addPhotos) tx.insert(progressPhotos).values({ measurementId: id, ...p }).run();
    return id;
  });
}

// Xóa mềm lần ghi và ảnh của nó; trả tên file ảnh để xóa file trên máy.
export function deleteMeasurement(id: string): string[] {
  const now = Date.now();
  return db.transaction((tx) => {
    const photos = tx.select().from(progressPhotos).where(and(eq(progressPhotos.measurementId, id), isNull(progressPhotos.deletedAt))).all();
    tx.update(progressPhotos).set({ deletedAt: now }).where(eq(progressPhotos.measurementId, id)).run();
    tx.update(measurements).set({ deletedAt: now }).where(eq(measurements.id, id)).run();
    return photos.map((p) => p.fileName);
  });
}

// Tên file mọi ảnh còn dòng sống, cho đồng bộ Drive.
export const livePhotoNames = () => db.select({ fileName: progressPhotos.fileName }).from(progressPhotos).where(isNull(progressPhotos.deletedAt)).all().map((p) => p.fileName);

// Sao lưu

const backupTables = { exercises, routines, routineExercises, workouts, workoutExercises, sets, settings, measurements, progressPhotos };
// Số migration đã có: file từ bản app có nhiều migration hơn thì không nhập.
export const SCHEMA_VERSION = journal.entries.length;

export function dumpTables(): Tables {
  const tables = {} as Tables;
  for (const t of TABLES) tables[t] = db.select().from(backupTables[t]).all();
  return tables;
}

// Thay toàn bộ dữ liệu trong một transaction: dòng nào lỗi thì giữ nguyên dữ liệu cũ.
export function restoreTables(tables: Tables) {
  db.transaction((tx) => {
    // Chỗ duy nhất xóa cứng (ngoại lệ của xóa mềm): bản sao chứa mọi dòng kể cả dòng đã xóa mềm, nên không mất gì.
    for (const t of [...TABLES].reverse()) {
      if (t === 'settings') tx.delete(settings).where(notInArray(settings.key, DEVICE_SETTINGS)).run();
      else tx.delete(backupTables[t]).run();
    }
    for (const t of TABLES) {
      // Chèn từng lô để không vượt giới hạn số tham số của một câu lệnh SQLite.
      for (let i = 0; i < tables[t].length; i += 50) {
        // shortcut: `as any` vì TS không ghép được kiểu dòng với bảng khi t là union; dòng đã qua parseBackup (chỉ kiểm khung file).
        // Viết hàm chèn riêng cho từng bảng nếu cần kiểm từng cột.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        tx.insert(backupTables[t]).values(tables[t].slice(i, i + 50) as any).run();
      }
    }
    // Bản sao làm lúc đang tập chứa buổi dở đã cũ: hủy như nút "Hủy buổi tập", để khôi phục không mở lại đồng hồ đã chạy nhiều ngày.
    tx.update(workouts).set({ deletedAt: Date.now(), ...noRest }).where(and(eq(workouts.status, 'active'), isNull(workouts.deletedAt))).run();
  });
  // File cũ có thể thiếu bài có sẵn của bản app mới.
  seed();
}

// Giờ bắt đầu của mọi buổi đã lưu, cho widget tuần.
export function savedStartTimes(): number[] {
  return db.select({ t: workouts.startedAt }).from(workouts).where(savedWorkout()).orderBy(asc(workouts.startedAt)).all().map((r) => r.t);
}

export function doneWorkoutCount(): number {
  return db.select({ n: count() }).from(workouts).where(savedWorkout()).get()?.n ?? 0;
}
