import type { ExerciseType, SetType } from '../db/catalog';
import { formatKg } from './input.ts';
import { type PrevSet, previousLabel } from './previous.ts';
import { noRest } from './rest.ts';
import { setMarks, type SetValues, toggleSet } from './sets.ts';

// Nút "Xong set" trên thông báo thường trực: JS tính sẵn chuỗi set sẽ được tích nếu chỉ bấm từ thông báo,
// module Kotlin ghi lần lượt từng bước vào SQLite (app có thể đã bị đóng).

export type StepSet = SetValues & { id: string; setType: SetType; completedAt: number | null };
export type StepItem = { title: string; type: ExerciseType; restSec: number; sets: StepSet[]; prev: PrevSet[] };
type Values = Pick<SetValues, 'weightKg' | 'reps' | 'durationSec' | 'distanceM'>;
// ready = set đủ số để tích ngay; chưa đủ thì nút ghi "Mở set" và chuỗi dừng ở đây.
export type Step = { setId: string; label: string; ready: boolean; values?: Values; restSec: number };

export function tickSteps(items: StepItem[]): Step[] {
  const done = items.map((i) => i.sets.map((s) => s.completed));
  let current = 0;
  let latest = -Infinity;
  items.forEach((i, k) => i.sets.forEach((s) => s.completed && (s.completedAt ?? 0) > latest && ((latest = s.completedAt ?? 0), (current = k))));
  const steps: Step[] = [];
  for (;;) {
    // Bài đang tập hết set chưa xong thì sang bài kế tiếp theo thứ tự, hết danh sách thì quay về đầu.
    const k = items.findIndex((_, j) => done[(current + j) % items.length].includes(false));
    if (k < 0) return steps;
    current = (current + k) % items.length;
    const item = items[current];
    const index = done[current].indexOf(false);
    const s = item.sets[index];
    const mark = setMarks(item.sets.map((x) => x.setType))[index];
    const result = toggleSet({ set: { ...s, completed: false }, prev: item.prev[index], type: item.type, rest: noRest, now: 0, restSec: item.restSec });
    if ('missing' in result) return [...steps, { setId: s.id, label: `${item.title}, set ${mark}`, ready: false, restSec: item.restSec }];
    const { weightKg, reps, durationSec, distanceM } = result.set;
    const values = { weightKg, reps, durationSec, distanceM };
    steps.push({ setId: s.id, label: `${item.title}, set ${mark}, ${valuesText(values, item.type)}`, ready: true, values, restSec: item.restSec });
    done[current][index] = true;
  }
}

// Như cột "Lần trước" nhưng ghi rõ "kg" cho bài tạ.
function valuesText(v: Values, type: ExerciseType): string {
  return type === 'weightReps' ? `${formatKg(v.weightKg)} kg × ${v.reps}` : previousLabel({ setType: 'normal', ...v }, type);
}

export function nextText(steps: Step[]): string {
  return steps.length ? `Tiếp: ${steps[0].label}` : 'Đã xong mọi set';
}
