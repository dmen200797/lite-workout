import type { ExerciseType, SetType } from '../db/catalog';
import { formatClock, formatKg, formatKm } from './input.ts';

// Cột "Lần trước": số liệu set tương ứng của lần tập gần nhất.

export type PrevSet = { setType: SetType; weightKg: number | null; reps: number | null; durationSec: number | null; distanceM: number | null; rpe?: number | null };
// Một buổi đã kết thúc có bài này; sets là các set đã xong của bài, theo thứ tự.
// parts: set chia theo từng lần bài xuất hiện trong buổi (bài lặp lại); không có thì coi như một lần.
export type PastWorkout = { routineId: string | null; endedAt: number; sets: PrevSet[]; parts?: PrevSet[][] };

// occurrence: lần xuất hiện thứ mấy của bài trong buổi hiện tại (0 là lần đầu); lần thứ n lấy lần thứ n của buổi trước.
export function previousSets(history: PastWorkout[], routineId: string | null, occurrence = 0): PrevSet[] {
  let latest: PastWorkout | undefined;
  for (const w of history) {
    if (routineId !== null && w.routineId !== routineId) continue;
    if (!latest || w.endedAt > latest.endedAt) latest = w;
  }
  if (!latest) return [];
  return (latest.parts ?? [latest.sets])[occurrence] ?? [];
}

// Lần xuất hiện thứ mấy của từng bài trong danh sách (0 là lần đầu), theo thứ tự.
export function occurrences(exerciseIds: string[], already: string[] = []): number[] {
  const seen = new Map<string, number>();
  for (const id of already) seen.set(id, (seen.get(id) ?? 0) + 1);
  return exerciseIds.map((id) => {
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    return n;
  });
}

export function initialSetCount(prev: PrevSet[]): number {
  return Math.max(1, prev.length);
}

// prev = set đã xong thứ n của lần trước (tính cả khởi động); undefined là không có.
export function previousLabel(prev: PrevSet | undefined, type: ExerciseType): string {
  if (!prev) return '–';
  return prev.rpe == null ? valuesLabel(prev, type) : `${valuesLabel(prev, type)} ${rpeLabel(prev.rpe)}`;
}

// "@8,5" dưới ký hiệu set; chưa nhập RPE thì rỗng.
export function rpeLabel(rpe: number | null | undefined): string {
  return rpe == null ? '' : '@' + formatKg(rpe);
}

function valuesLabel(prev: PrevSet, type: ExerciseType): string {
  switch (type) {
    case 'duration':
      return `${prev.durationSec ?? 0} giây`;
    case 'cardio':
      return `${formatKm(prev.distanceM ?? 0)} km, ${formatClock(prev.durationSec ?? 0)}`;
    case 'bodyweight': {
      const kg = prev.weightKg ?? 0;
      return `${kg === 0 ? 'BW' : kg > 0 ? '+' + formatKg(kg) : formatKg(kg)} × ${prev.reps ?? 0}`;
    }
    default:
      return `${formatKg(prev.weightKg ?? 0)} × ${prev.reps ?? 0}`;
  }
}
