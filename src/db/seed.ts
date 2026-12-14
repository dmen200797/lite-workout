import { db } from '.';
import { builtinExercises } from './exercises';
import { exercises } from './schema';

// Chỉ chèn bài chưa có id, nên cập nhật app không đè lên chỉnh sửa (vd. ẩn bài).
// shortcut: sửa tên/nhóm cơ của bài đã chèn sẽ không tới máy cũ; khi cần thì viết migration.
export function seed() {
  db.insert(exercises)
    .values(
      builtinExercises.map(([id, name, equipment, primaryMuscle, secondaryMuscles, type, weightCount]) => ({
        id,
        name,
        equipment,
        primaryMuscle,
        secondaryMuscles,
        type,
        weightCount,
        source: 'builtin' as const,
      })),
    )
    .onConflictDoNothing()
    .run();
}
