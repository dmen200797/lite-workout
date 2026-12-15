import type { PrevSet } from './previous.ts';

// Routine: mẫu buổi tập gồm các bài, số set dự kiến và thời gian nghỉ riêng.

export type RoutineItem = { exerciseId: string; targetSets: number; restSeconds: number | null };

// Routine mới theo buổi vừa xong, hoặc null nếu buổi không lệch khỏi routine.
// sets là số dòng set của bài trong buổi, kể cả set chưa tích: bỏ qua bài hay set không tính là lệch.
// Lệch khi thêm, bớt bài hoặc số dòng set khác số set dự kiến; đổi thứ tự bài và thời gian nghỉ sửa trong buổi không tính.
// Cập nhật giữ thứ tự routine, bài mới thêm vào cuối với thời gian nghỉ để trống.
export function routineUpdate(routine: RoutineItem[], session: { exerciseId: string; sets: number }[]): RoutineItem[] | null {
  const unused = session.filter((d) => d.sets > 0);
  const kept = routine.flatMap((r) => {
    // Bài lặp lại trong routine thì khớp lần lượt theo thứ tự.
    const i = unused.findIndex((d) => d.exerciseId === r.exerciseId);
    return i >= 0 ? [{ ...r, targetSets: unused.splice(i, 1)[0].sets }] : [];
  });
  const next = [...kept, ...unused.map((d) => ({ exerciseId: d.exerciseId, targetSets: d.sets, restSeconds: null }))];
  const same = !unused.length && kept.length === routine.length && kept.every((k, i) => k.targetSets === routine[i].targetSets);
  return same ? null : next;
}

// Set tạo sẵn cho một bài khi bắt đầu từ routine; prev là set đã xong của lần tập routine gần nhất.
export function routineStartSets(targetSets: number, prev: PrevSet[]): PrevSet[] {
  return Array.from({ length: targetSets }, (_, i) => {
    const p = prev[i];
    return { setType: p?.setType ?? 'normal', weightKg: p?.weightKg ?? null, reps: p?.reps ?? null, durationSec: p?.durationSec ?? null, distanceM: p?.distanceM ?? null };
  });
}
