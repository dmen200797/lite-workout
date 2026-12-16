/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { groupSets, muscleLevels, periodStats, periodWorkouts, type ProfileExercise, type ProfileWorkout, weeklyStats } from './profile.ts';
import type { VolumeSet } from './volume.ts';

const bench: ProfileExercise = { id: 'bench', type: 'weightReps', weightCount: 1, primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'] };
const row: ProfileExercise = { id: 'row', type: 'weightReps', weightCount: 2, primaryMuscle: 'back', secondaryMuscles: ['biceps', 'traps'] };
const squat: ProfileExercise = { id: 'squat', type: 'weightReps', weightCount: 1, primaryMuscle: 'quads', secondaryMuscles: ['glutes'] };

const set = (weightKg: number, reps: number, setType: VolumeSet['setType'] = 'normal'): VolumeSet => ({ setType, weightKg, reps, completed: true });
const at = (d: number, h = 18) => new Date(2026, 11, d, h).getTime();
const workout = (d: number, minutes: number, ...items: ProfileWorkout['items']): ProfileWorkout => ({ name: `Buổi ${d}`, startedAt: at(d), endedAt: at(d) + minutes * 60_000, items });

test('kỳ: buổi gần nhất, 7 ngày và 28 ngày tính lùi từ lúc mở', () => {
  const ws = [workout(16, 50), workout(10, 50), workout(9, 50), workout(1, 50), workout(18 - 30, 50)];
  const now = at(16, 20);
  assert.deepEqual(periodWorkouts(ws, 'last', now).map((w) => w.name), ['Buổi 16']);
  assert.deepEqual(periodWorkouts(ws, '7d', now).map((w) => w.name), ['Buổi 16', 'Buổi 10']);
  assert.deepEqual(periodWorkouts(ws, '28d', now).map((w) => w.name), ['Buổi 16', 'Buổi 10', 'Buổi 9', 'Buổi 1']);
  assert.deepEqual(periodWorkouts([], 'last', now), []);
});

test('tổng kỳ: thời lượng, khối lượng, số set không tính khởi động; bài gộp qua các buổi, nhiều set trước', () => {
  const ws = [
    workout(16, 50, { exercise: bench, sets: [set(20, 10, 'warmup'), set(60, 10), set(60, 8)] }, { exercise: row, sets: [set(20, 10), set(20, 10), set(22, 8)] }),
    workout(14, 40, { exercise: bench, sets: [set(60, 10), set(60, 10)] }),
  ];
  const stats = periodStats(ws);
  assert.equal(stats.durationSec, 90 * 60);
  assert.equal(stats.volume, 600 + 480 + 400 + 400 + 352 + 1200);
  assert.equal(stats.sets, 7);
  assert.deepEqual(stats.exercises.map((e) => [e.exercise.id, e.sets]), [['bench', 4], ['row', 3]]);
});

test('mức tô cơ: cơ chính 1 điểm, cơ phụ 0,5 mỗi set, chia 4 mức so với cơ cao nhất, làm tròn lên', () => {
  const levels = muscleLevels([{ exercise: bench, sets: 4 }, { exercise: squat, sets: 1 }]);
  // ngực 4, tay sau 2, vai 2, đùi trước 1, mông 0,5
  assert.deepEqual(levels, { chest: 4, triceps: 2, shoulders: 2, quads: 1, glutes: 1 });
  assert.deepEqual(muscleLevels([{ exercise: row, sets: 1 }]), { back: 4, biceps: 2, traps: 2 });
  assert.deepEqual(muscleLevels([]), {});
  // Tim mạch và toàn thân không có hình nên không tính, kẻo làm nhạt các cơ khác.
  const treadmill: ProfileExercise = { id: 'run', type: 'cardio', weightCount: 1, primaryMuscle: 'cardio', secondaryMuscles: ['quads', 'calves'] };
  assert.deepEqual(muscleLevels([{ exercise: treadmill, sets: 3 }, { exercise: bench, sets: 2 }]), { quads: 3, calves: 3, chest: 4, triceps: 2, shoulders: 2 });
});

test('số set theo 6 nhóm: 1 nếu cơ chính thuộc nhóm, 0,5 nếu chỉ cơ phụ, không cộng hai lần', () => {
  assert.deepEqual(groupSets([{ exercise: row, sets: 3 }, { exercise: bench, sets: 2 }, { exercise: squat, sets: 4 }]), {
    back: 3,
    legs: 4,
    chest: 2,
    arms: 2.5,
    core: 0,
    shoulders: 1,
  });
});

test('6 tuần gần nhất, tuần bắt đầu thứ Hai, cột cuối là tuần đang dở', () => {
  // 16/12/2026 là thứ Tư; tuần này bắt đầu 14/12, tuần đầu tiên bắt đầu 9/11.
  const ws = [
    workout(16, 50, { exercise: bench, sets: [set(60, 10)] }),
    workout(14, 50, { exercise: bench, sets: [set(50, 10)] }),
    workout(13, 50, { exercise: bench, sets: [set(40, 10)] }),
    workout(9 - 30, 50, { exercise: bench, sets: [set(10, 10)] }),
    workout(8 - 30, 50, { exercise: bench, sets: [set(100, 10)] }),
  ];
  const weeks = weeklyStats(ws, at(16, 20));
  assert.deepEqual(
    weeks.map((w) => [new Date(w.weekStart).getDate(), w.sessions, w.volume]),
    [[9, 1, 100], [16, 0, 0], [23, 0, 0], [30, 0, 0], [7, 1, 400], [14, 2, 1100]],
  );
});
