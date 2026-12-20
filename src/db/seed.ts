import { db } from '.';
import { builtinExercises } from './exercises';
import { importRows } from './freeExerciseData';
import { exercises } from './schema';

// Chỉ chèn bài chưa có id, nên cập nhật app không đè lên chỉnh sửa (vd. ẩn bài, sửa nhóm cơ bài nhập).
// shortcut: sửa tên/nhóm cơ của bài đã chèn sẽ không tới máy cũ; khi cần thì viết migration.
export function seed() {
  const rows = [
    ...builtinExercises.map(([id, name, equipment, primaryMuscle, secondaryMuscles, type, weightCount]) => ({
      id,
      name,
      equipment,
      primaryMuscle,
      secondaryMuscles,
      type,
      weightCount,
      source: 'builtin' as const,
      externalId: null,
    })),
    ...importRows(),
  ];
  db.transaction((tx) => {
    // Chia lô cho dưới giới hạn số tham số của một câu SQL.
    for (let i = 0; i < rows.length; i += 200) tx.insert(exercises).values(rows.slice(i, i + 200)).onConflictDoNothing().run();
  });
}
