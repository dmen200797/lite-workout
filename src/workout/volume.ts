import type { ExerciseType, SetType } from '../db/catalog';

export type VolumeSet = { setType: SetType; weightKg: number | null; reps: number | null; completed: boolean };
export type VolumeExercise = { type: ExerciseType; weightCount: 1 | 2 };

// Khối lượng một set theo quy tắc trong đặc tả.
export function setVolume(set: VolumeSet, exercise: VolumeExercise): number {
  if (!set.completed || set.setType === 'warmup') return 0;
  if (exercise.type === 'duration' || exercise.type === 'cardio') return 0;
  return Math.max(0, set.weightKg ?? 0) * exercise.weightCount * (set.reps ?? 0);
}

// Tổng khối lượng và số set đã xong của buổi, cho tiêu đề và màn tóm tắt.
export function workoutTotals(items: { exercise: VolumeExercise; sets: VolumeSet[] }[]) {
  let volume = 0;
  let doneSets = 0;
  for (const { exercise, sets } of items) {
    for (const set of sets) {
      volume += setVolume(set, exercise);
      if (set.completed) doneSets++;
    }
  }
  return { volume, doneSets };
}
