import type { Muscle } from '../db/catalog';
import { setVolume, type VolumeExercise, type VolumeSet } from './volume.ts';

// Màn Hồ sơ: tổng theo kỳ, mức tô nhóm cơ, số set theo 6 nhóm, số buổi và khối lượng 6 tuần. Quy tắc ở mục Thống kê của đặc tả.

export type Period = 'last' | '7d' | '28d';
export type ProfileExercise = VolumeExercise & { id: string; primaryMuscle: Muscle; secondaryMuscles: Muscle[] };
export type ProfileWorkout<E extends ProfileExercise = ProfileExercise> = { name: string; startedAt: number; endedAt: number; items: { exercise: E; sets: VolumeSet[] }[] };
export type ExerciseSets<E extends ProfileExercise = ProfileExercise> = { exercise: E; sets: number };
export type Level = 1 | 2 | 3 | 4;

const DAY = 86_400_000;

// ws xếp theo lúc bắt đầu giảm dần, như truy vấn trong store.
export function periodWorkouts<W extends { startedAt: number }>(ws: W[], period: Period, now: number): W[] {
  if (period === 'last') return ws.slice(0, 1);
  const from = now - (period === '7d' ? 7 : 28) * DAY;
  return ws.filter((w) => w.startedAt >= from);
}

const counts = (s: VolumeSet) => s.completed && s.setType !== 'warmup';

export function periodStats<E extends ProfileExercise>(ws: ProfileWorkout<E>[]) {
  let durationSec = 0;
  let volume = 0;
  const byExercise = new Map<string, ExerciseSets<E>>();
  for (const w of ws) {
    durationSec += Math.max(0, Math.floor((w.endedAt - w.startedAt) / 1000));
    for (const { exercise, sets } of w.items) {
      const n = sets.filter(counts).length;
      volume += sets.reduce((t, s) => t + setVolume(s, exercise), 0);
      if (n === 0) continue;
      const e = byExercise.get(exercise.id);
      if (e) e.sets += n;
      else byExercise.set(exercise.id, { exercise, sets: n });
    }
  }
  const exercises = [...byExercise.values()].sort((a, b) => b.sets - a.sets);
  return { durationSec, volume, sets: exercises.reduce((t, e) => t + e.sets, 0), exercises };
}

// Nhóm cơ chưa tập không có trong kết quả. Tim mạch và toàn thân không có hình nên bỏ qua, kẻo làm nhạt các cơ khác.
export function muscleLevels(exercises: ExerciseSets[]): Partial<Record<Muscle, Level>> {
  const score = new Map<Muscle, number>();
  const add = (m: Muscle, n: number) => m !== 'cardio' && m !== 'fullBody' && score.set(m, (score.get(m) ?? 0) + n);
  for (const { exercise, sets } of exercises) {
    add(exercise.primaryMuscle, sets);
    for (const m of exercise.secondaryMuscles) add(m, sets * 0.5);
  }
  const top = Math.max(0, ...score.values());
  const levels: Partial<Record<Muscle, Level>> = {};
  for (const [m, s] of score) if (s > 0) levels[m] = Math.min(4, Math.ceil((s / top) * 4)) as Level;
  return levels;
}

export const groups = {
  back: ['back', 'lowerBack', 'traps'],
  legs: ['quads', 'hamstrings', 'glutes', 'adductors', 'abductors', 'calves'],
  chest: ['chest'],
  arms: ['biceps', 'triceps', 'forearms'],
  core: ['abs'],
  shoulders: ['shoulders'],
} as const satisfies Record<string, Muscle[]>;
export type Group = keyof typeof groups;

export function groupSets(exercises: ExerciseSets[]): Record<Group, number> {
  const total = { back: 0, legs: 0, chest: 0, arms: 0, core: 0, shoulders: 0 };
  for (const { exercise, sets } of exercises) {
    for (const g of Object.keys(groups) as Group[]) {
      const inGroup = (m: Muscle) => (groups[g] as readonly Muscle[]).includes(m);
      total[g] += inGroup(exercise.primaryMuscle) ? sets : exercise.secondaryMuscles.some(inGroup) ? sets * 0.5 : 0;
    }
  }
  return total;
}

// Thứ Hai 0 giờ (giờ máy) của tuần chứa t.
export function weekStart(t: number): number {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
}

// 6 tuần, cũ trước; tuần cuối là tuần đang dở.
export function weeklyStats(ws: ProfileWorkout[], now: number) {
  const last = new Date(weekStart(now));
  const weeks = Array.from({ length: 6 }, (_, i) => ({
    weekStart: new Date(last.getFullYear(), last.getMonth(), last.getDate() - 7 * (5 - i)).getTime(),
    sessions: 0,
    volume: 0,
  }));
  for (const w of ws) {
    const week = weeks.find((x) => x.weekStart === weekStart(w.startedAt));
    if (!week) continue;
    week.sessions++;
    for (const { exercise, sets } of w.items) week.volume += sets.reduce((t, s) => t + setVolume(s, exercise), 0);
  }
  return weeks;
}
