import type { Equipment, Muscle } from '../db/catalog';

// Tìm và lọc thư viện bài tập; null ở bộ lọc là "Tất cả".
export type LibraryFilters = { query: string; muscle: Muscle | null; equipment: Equipment | null };
type Item = { name: string; equipment: string; primaryMuscle: string; isHidden: boolean };

export function filterExercises<T extends Item>(list: readonly T[], { query, muscle, equipment }: LibraryFilters) {
  const q = query.trim().toLowerCase();
  const match = list.filter(
    (e) => e.name.toLowerCase().includes(q) && (muscle === null || e.primaryMuscle === muscle) && (equipment === null || e.equipment === equipment),
  );
  return { visible: match.filter((e) => !e.isHidden), hidden: match.filter((e) => e.isHidden) };
}
