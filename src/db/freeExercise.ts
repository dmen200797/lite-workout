import type { Equipment, ExerciseType, Muscle } from './catalog';
import { bodyweightOverrides, durationOverrides } from './freeExerciseMerge.ts';

// Quy đổi bài free-exercise-db sang dữ liệu của app (đặc tả v0.13). Thuần, để test bằng node.

export type Source = {
  id: string;
  name: string;
  equipment: string | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  category: string;
  images: string[];
  instructions: string[];
};

export type Imported = {
  name: string;
  equipment: Equipment;
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  type: ExerciseType;
  weightCount: 1 | 2;
};

const muscleMap: Record<string, Muscle> = {
  abdominals: 'abs',
  abductors: 'abductors',
  adductors: 'adductors',
  biceps: 'biceps',
  calves: 'calves',
  chest: 'chest',
  forearms: 'forearms',
  glutes: 'glutes',
  hamstrings: 'hamstrings',
  lats: 'back',
  'lower back': 'lowerBack',
  'middle back': 'back',
  neck: 'traps',
  quadriceps: 'quads',
  shoulders: 'shoulders',
  traps: 'traps',
  triceps: 'triceps',
};

const equipmentMap: Record<string, Equipment> = {
  barbell: 'barbell',
  'body only': 'none',
  cable: 'cable',
  dumbbell: 'dumbbell',
  'e-z curl bar': 'ezBar',
  'exercise ball': 'other',
  kettlebells: 'kettlebell',
  machine: 'machine',
  'medicine ball': 'other',
  bands: 'band',
  other: 'other',
};

function lookup<T>(map: Record<string, T>, key: string | null, what: string, e: Source): T {
  const v = key === null ? undefined : map[key];
  if (v === undefined) throw new Error(`${e.id}: ${what} lạ "${key}"`);
  return v;
}

export function mapEquipment(e: Source): Equipment {
  if (/smith/i.test(e.name)) return 'smith';
  if (/trap bar/i.test(e.name)) return 'trapBar';
  if (/\bez\b|e-z/i.test(e.name)) return 'ezBar';
  if (e.equipment === 'other' && /plate/i.test(e.name)) return 'plate';
  return lookup(equipmentMap, e.equipment, 'dụng cụ', e);
}

export function mapType(e: Source): ExerciseType {
  if (durationOverrides.includes(e.id)) return 'duration';
  if (bodyweightOverrides.includes(e.id)) return 'bodyweight';
  if (e.category === 'cardio') return 'cardio';
  if (e.equipment === 'body only' || (e.category === 'plyometrics' && e.equipment === 'other')) return 'bodyweight';
  return 'weightReps';
}

export function mapWeightCount(name: string, equipment: Equipment): 1 | 2 {
  if (equipment === 'dumbbell') return /one[- ]arm|single|alternat/i.test(name) ? 1 : 2;
  if (equipment === 'kettlebell') return /double|two/i.test(name) ? 2 : 1;
  return 1;
}

export function mapExercise(e: Source): Imported {
  const equipment = mapEquipment(e);
  const type = mapType(e);
  const trained = [...e.primaryMuscles, ...e.secondaryMuscles].map((m) => lookup(muscleMap, m, 'nhóm cơ', e));
  // Bài cardio xếp vào nhóm Tim mạch như bài có sẵn; cơ nguồn thành cơ phụ.
  const primaryMuscle: Muscle = type === 'cardio' ? 'cardio' : trained[0];
  const secondaryMuscles = [...new Set(trained)].filter((m) => m !== primaryMuscle);
  return { name: e.name, equipment, primaryMuscle, secondaryMuscles, type, weightCount: mapWeightCount(e.name, equipment) };
}
