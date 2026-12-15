import type { PrevSet } from './previous.ts';

// Routine: mẫu buổi tập gồm các bài, số set dự kiến và thời gian nghỉ riêng.

export type RoutineItem = { exerciseId: string; targetSets: number; restSeconds: number | null };

// Routine mới theo buổi vừa xong, hoặc null nếu buổi không lệch khỏi routine.
// Số set lấy theo set đã xong; bài không có set nào xong bị bỏ. Thời gian nghỉ sửa trong buổi không tính.
export function routineUpdate(routine: RoutineItem[], done: { exerciseId: string; doneSets: number }[]): RoutineItem[] | null {
  const unused = [...routine];
  const next = done
    .filter((d) => d.doneSets > 0)
    .map((d) => {
      // Bài lặp lại trong routine thì khớp lần lượt theo thứ tự.
      const i = unused.findIndex((r) => r.exerciseId === d.exerciseId);
      const restSeconds = i >= 0 ? unused.splice(i, 1)[0].restSeconds : null;
      return { exerciseId: d.exerciseId, targetSets: d.doneSets, restSeconds };
    });
  const same = next.length === routine.length && next.every((n, i) => n.exerciseId === routine[i].exerciseId && n.targetSets === routine[i].targetSets);
  return same ? null : next;
}

// Set tạo sẵn cho một bài khi bắt đầu từ routine; prev là set đã xong của lần tập routine gần nhất.
export function routineStartSets(targetSets: number, prev: PrevSet[]): PrevSet[] {
  return Array.from({ length: targetSets }, (_, i) => {
    const p = prev[i];
    return { setType: p?.setType ?? 'normal', weightKg: p?.weightKg ?? null, reps: p?.reps ?? null, durationSec: p?.durationSec ?? null, distanceM: p?.distanceM ?? null };
  });
}
