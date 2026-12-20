import source from '../../data/free-exercise-db/exercises.json';
import type { Exercise } from '../workout/store';
import { mapExercise, type Source } from './freeExercise';
import ids from './freeExerciseIds.json';
import { exerciseImages } from './freeExerciseImages';
import { mergedBuiltins } from './freeExerciseMerge';
import vi from './freeExerciseVi.json';

// Dữ liệu free-exercise-db cho app: bài nhập để seed, hình và hướng dẫn theo bài.

const byId = new Map((source as Source[]).map((e) => [e.id, e]));
const translations: Record<string, string[]> = vi;

export function importRows() {
  return Object.entries(ids as Record<string, string>).map(([externalId, id]) => ({
    id,
    ...mapExercise(byId.get(externalId)!),
    source: 'import' as const,
    externalId,
  }));
}

// Mã bài gốc của bài nhập hoặc bài có sẵn đã ghép.
const sourceIdOf = (e: Pick<Exercise, 'id' | 'source' | 'externalId'>) => (e.source === 'import' ? e.externalId : mergedBuiltins[e.id]) ?? undefined;

export const exerciseImagesOf = (e: Pick<Exercise, 'id' | 'source' | 'externalId'>): number[] => {
  const id = sourceIdOf(e);
  return (id && exerciseImages[id]) || [];
};

export function exerciseGuide(e: Pick<Exercise, 'id' | 'source' | 'externalId'>): { en: string[]; vi?: string[] } | undefined {
  const id = sourceIdOf(e);
  const steps = id ? byId.get(id)?.instructions.filter((s) => s.trim()) : undefined;
  return steps?.length ? { en: steps, vi: translations[id!]?.filter((s) => s.trim()) } : undefined;
}
