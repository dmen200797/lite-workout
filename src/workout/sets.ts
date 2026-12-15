import type { ExerciseType, SetType } from '../db/catalog';
import type { Field } from './input.ts';
import type { PrevSet } from './previous.ts';
import { type Rest, startRest } from './rest.ts';

export type SetValues = { weightKg: number | null; reps: number | null; durationSec: number | null; distanceM: number | null; completed: boolean };
type Column = 'weightKg' | 'reps' | 'durationSec' | 'distanceM';

// Ô nhập của từng loại bài: cột lưu, ô trên bàn phím số, có bắt buộc không.
const inputs: Record<ExerciseType, { column: Column; field: Field; required: boolean }[]> = {
  weightReps: [{ column: 'weightKg', field: 'kg', required: true }, { column: 'reps', field: 'reps', required: true }],
  bodyweight: [{ column: 'weightKg', field: 'kg', required: false }, { column: 'reps', field: 'reps', required: true }],
  duration: [{ column: 'durationSec', field: 'sec', required: true }],
  cardio: [{ column: 'distanceM', field: 'km', required: false }, { column: 'durationSec', field: 'clock', required: true }],
};

type ToggleInput = { set: SetValues; prev: PrevSet | undefined; type: ExerciseType; rest: Rest; now: number; restSec: number };

// Chạm ô "Xong" của một set. Đánh dấu xong thì chạy lại đồng hồ nghỉ; bỏ đánh dấu thì để nguyên.
export function toggleSet(input: ToggleInput): { set: SetValues; rest: Rest } | { missing: Field } {
  const { set, prev, now, restSec } = input;
  if (set.completed) return { set: { ...set, completed: false }, rest: input.rest };
  const next = { ...set, completed: true };
  for (const { column, field, required } of inputs[input.type]) {
    if (next[column] === null && prev) next[column] = prev[column];
    if (next[column] === null && required) return { missing: field };
  }
  return { set: next, rest: startRest(now, restSec) };
}

// Bấm "Lưu buổi tập": set chưa xong bị xóa mềm; buổi không có set nào xong chỉ được hủy.
export function finishPlan(sets: { id: string; completed: boolean }[]) {
  return { canSave: sets.some((s) => s.completed), dropSetIds: sets.filter((s) => !s.completed).map((s) => s.id) };
}

const letters: Partial<Record<SetType, string>> = { warmup: 'K', drop: 'G', failure: 'T' };

// Ký hiệu ở cột "Set" như bản thiết kế: set khởi động không chiếm số thứ tự.
export function setMarks(types: SetType[]): string[] {
  let n = 0;
  return types.map((t) => {
    if (t !== 'warmup') n++;
    return letters[t] ?? String(n);
  });
}
