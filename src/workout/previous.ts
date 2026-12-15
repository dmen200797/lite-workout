import type { ExerciseType, SetType } from '../db/catalog';
import { formatClock, formatKg, formatKm } from './input.ts';

// Cột "Lần trước": số liệu set tương ứng của lần tập gần nhất.

export type PrevSet = { setType: SetType; weightKg: number | null; reps: number | null; durationSec: number | null; distanceM: number | null };
// Một buổi đã kết thúc có bài này; sets là các set đã xong của bài, theo thứ tự.
export type PastWorkout = { routineId: string | null; endedAt: number; sets: PrevSet[] };

export function previousSets(history: PastWorkout[], routineId: string | null): PrevSet[] {
  let latest: PastWorkout | undefined;
  for (const w of history) {
    if (routineId !== null && w.routineId !== routineId) continue;
    if (!latest || w.endedAt > latest.endedAt) latest = w;
  }
  return latest?.sets ?? [];
}

export function initialSetCount(prev: PrevSet[]): number {
  return Math.max(1, prev.length);
}

// prev = set đã xong thứ n của lần trước (tính cả khởi động); undefined là không có.
export function previousLabel(prev: PrevSet | undefined, type: ExerciseType): string {
  if (!prev) return '–';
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
