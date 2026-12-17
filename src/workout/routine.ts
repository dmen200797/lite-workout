import type { PrevSet } from './previous.ts';

// Routine: mẫu buổi tập gồm các bài, số set dự kiến và thời gian nghỉ riêng.

export type RoutineItem = { exerciseId: string; targetSets: number; restSeconds: number | null };

// Routine mới theo buổi vừa xong, hoặc null nếu buổi không lệch khỏi routine.
// sets là số dòng set của bài trong buổi, kể cả set chưa tích: bỏ qua bài hay set không tính là lệch.
// restSeconds là thời gian nghỉ sửa trong buổi, null nếu không sửa.
// Lệch khi thêm, bớt bài, số dòng set khác số set dự kiến, hoặc sửa thời gian nghỉ khác routine; đổi thứ tự bài không tính.
// Cập nhật giữ thứ tự routine, bài mới thêm vào cuối với thời gian nghỉ đã sửa (không sửa thì để trống).
export function routineUpdate(routine: RoutineItem[], session: { exerciseId: string; sets: number; restSeconds: number | null }[]): RoutineItem[] | null {
  const unused = session.filter((d) => d.sets > 0);
  const kept = routine.flatMap((r) => {
    // Bài lặp lại trong routine thì khớp lần lượt theo thứ tự.
    const i = unused.findIndex((d) => d.exerciseId === r.exerciseId);
    if (i < 0) return [];
    const d = unused.splice(i, 1)[0];
    return [{ ...r, targetSets: d.sets, restSeconds: d.restSeconds ?? r.restSeconds }];
  });
  const next = [...kept, ...unused.map((d) => ({ exerciseId: d.exerciseId, targetSets: d.sets, restSeconds: d.restSeconds }))];
  const same =
    !unused.length &&
    kept.length === routine.length &&
    kept.every((k, i) => k.targetSets === routine[i].targetSets && k.restSeconds === routine[i].restSeconds);
  return same ? null : next;
}

// Set tạo sẵn cho một bài khi bắt đầu từ routine; prev là set đã xong của lần tập routine gần nhất.
export function routineStartSets(targetSets: number, prev: PrevSet[]): PrevSet[] {
  return Array.from({ length: targetSets }, (_, i) => {
    const p = prev[i];
    return { setType: p?.setType ?? 'normal', weightKg: p?.weightKg ?? null, reps: p?.reps ?? null, durationSec: p?.durationSec ?? null, distanceM: p?.distanceM ?? null };
  });
}
