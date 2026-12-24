/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { exerciseRecords, newRecords } from './records.ts';
import { fillWorkouts, openTestDb } from './testDb.ts';

const raw = openTestDb();
const now = Date.now();
fillWorkouts(raw, 200, now);
const store = await import('./store.ts');
const ids = ['e0', 'e1', 'e2', 'e3', 'e4', 'e5'];
store.startWorkout(now);
const active = store.activeWorkout()!;
store.addExercises(active, ids);

// Tính lại từ mọi set, không qua bảng phụ, để đối chiếu.
function countFromSets(workoutId: string): number {
  const workout = store.getWorkout(workoutId)!;
  return store
    .workoutItems(workout)
    .flatMap((i) => {
      const before = store.pastWorkouts([i.exercise.id]).get(i.exercise.id)!.filter((p) => p.endedAt < workout.endedAt!);
      return newRecords(new Map(exerciseRecords(before, i.exercise).map((r) => [r.metric, r.value])), i.sets, i.exercise).flat();
    }).length;
}
const check = (entries: ReturnType<typeof store.historyPage>) => {
  for (const e of entries) assert.equal(e.records, countFromSets(e.workout.id), e.workout.id);
};

test('các trang Lịch sử nối nhau đủ mọi buổi, mới trước; lịch tháng lấy đúng tháng', () => {
  const all = [0, 1, 6].flatMap((p) => store.historyPage(p).map((e) => e.workout.id));
  assert.deepEqual([all.length, all[0], all[30], all.at(-1)], [80, 'w199', 'w169', 'w0']);
  assert.deepEqual(store.historyPage(7), []);
  const d = new Date(now - 400 * 86_400_000);
  const month = store.historyMonth(d.getFullYear(), d.getMonth());
  assert.ok(month.length >= 9);
  for (const e of month) assert.equal(new Date(e.workout.startedAt).getMonth(), d.getMonth());
});

test('số kỷ lục ở Lịch sử khớp cách tính từ mọi set', () => {
  const pages = [store.historyPage(0), store.historyPage(3), store.historyPage(6)];
  pages.forEach(check);
  assert.ok(pages.flat().some((e) => e.records > 0));
  assert.equal(pages[2].at(-1)!.records, 0); // buổi đầu tiên
});

test('sửa, thêm set, xóa bài, xóa buổi cũ thì kỷ lục các buổi sau tự đúng', () => {
  const later = () => store.historyPage(6); // w19..w0
  const before = later().map((e) => e.records);
  const items = () => store.workoutItems(store.getWorkout('w10')!);

  store.updateSet('w10i0s0', { weightKg: 500 });
  check(later());
  assert.notDeepEqual(later().map((e) => e.records), before);

  store.addSet(items()[1]);
  store.updateSet(items()[1].sets.at(-1)!.id, { weightKg: 400, reps: 5 });
  store.toggle(store.getWorkout('w10')!, items()[1], 4);
  check(later());

  store.removeItem(items()[0]);
  check(later());

  store.deleteWorkout('w10');
  assert.ok(!later().some((e) => e.workout.id === 'w10'));
  check(later());
});

test('buổi đang tập chỉ tính vào kỷ lục sau khi lưu; huy hiệu so với các buổi trước', () => {
  store.updateSet(store.workoutItems(active)[0].sets[0].id, { weightKg: 900, reps: 1 });
  store.toggle(active, store.workoutItems(active)[0], 0, now);
  const items = store.workoutItems(active);
  assert.ok(store.recordBadges(active, items)[0][0].includes('heaviest'));
  assert.equal(store.historyPage(0)[0].workout.id, 'w199');
  store.finishWorkout(active, items, now + 1);
  const top = store.historyPage(0)[0];
  assert.equal(top.workout.id, active.id);
  assert.equal(top.records, store.recordBadges(store.getWorkout(active.id)!, items).flat(2).length);
});

test('bấm Xong ngay sau khi gõ thì giữ số vừa gõ dù màn hình chưa vẽ lại', () => {
  const id = store.startWorkout(now + 5);
  const workout = store.getWorkout(id)!;
  store.addExercises(workout, ['e0']);
  const stale = store.workoutItems(workout)[0];
  store.updateSet(stale.sets[0].id, { weightKg: 77.5, reps: 9 });
  store.toggle(workout, stale, 0);
  const set = store.workoutItems(workout)[0].sets[0];
  assert.deepEqual([set.weightKg, set.reps, set.completed], [77.5, 9, true]);
  store.deleteWorkout(id);
});

test('đồng hồ nghỉ tính từ SQLite: bấm nhanh ±15 giây không sót, bỏ tích set không chạy lại giờ nghỉ đã bỏ qua', () => {
  const id = store.startWorkout(now + 5);
  store.addExercises(store.getWorkout(id)!, ['e0']);
  store.updateSet(store.workoutItems(store.getWorkout(id)!)[0].sets[0].id, { weightKg: 50, reps: 5 });
  store.toggle(store.getWorkout(id)!, store.workoutItems(store.getWorkout(id)!)[0], 0, now);
  const stale = store.getWorkout(id)!;
  for (let i = 0; i < 4; i++) store.shiftWorkoutRest(stale, 15, now);
  store.shiftWorkoutRest(stale, -15, now);
  assert.equal(store.getWorkout(id)!.restEndsAt, stale.restEndsAt! + 45_000);
  store.setRest(id, { restEndsAt: null, restTotalSec: null });
  store.toggle(stale, store.workoutItems(stale)[0], 0, now);
  assert.equal(store.getWorkout(id)!.restEndsAt, null);
  store.deleteWorkout(id);
});

test('"Lần trước" lấy lần tập gần nhất, theo routine nếu buổi thuộc routine', () => {
  raw.exec("insert into routines (id, created_at, updated_at, name, position) values ('r1', 0, 0, 'A', 0); update workouts set routine_id = 'r1' where id in ('w5', 'w15')");
  const id = store.startWorkout(now + 10);
  store.addExercises(store.getWorkout(id)!, ['e1']);
  const kg = () => store.workoutItems(store.getWorkout(id)!)[0].prev[0]?.weightKg;
  const of = (w: string) => store.workoutItems(store.getWorkout(w)!).find((i) => i.exercise.id === 'e1')!.sets[0].weightKg;
  assert.equal(kg(), of('w195'));
  raw.exec(`update workouts set routine_id = 'r1' where id = '${id}'`);
  assert.equal(kg(), of('w15'));
});

test('Hồ sơ có buổi gần nhất dù đã quá 6 tuần', () => {
  const later = now + 365 * 86_400_000;
  assert.equal(store.profileWorkouts(later).length, 1);
});

test('bản sao không có bảng phụ; khôi phục xong thì kỷ lục tính lại đúng', () => {
  const dump = store.dumpTables();
  assert.ok(!('workoutBests' in dump));
  const before = store.historyPage(0).map((e) => e.records);
  store.restoreTables(dump);
  assert.equal(raw.prepare('select count(*) n from workout_bests').get()!.n, 0);
  assert.deepEqual(store.historyPage(0).map((e) => e.records), before);
});
