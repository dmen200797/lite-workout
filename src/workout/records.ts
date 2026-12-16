import type { ExerciseType } from '../db/catalog';
import { formatClock, formatKg, formatKm } from './input.ts';
import type { PastWorkout, PrevSet } from './previous.ts';
import { setVolume, type VolumeExercise } from './volume.ts';

// Kỷ lục, biểu đồ và huy hiệu của một bài. Tính khi cần từ các set đã xong, không lưu bảng riêng.

export type Metric = 'heaviest' | 'oneRm' | 'bestVolume' | 'reps' | 'plusKg' | 'duration' | 'distance';
export type RecordEntry = { metric: Metric; value: number; set: PrevSet; endedAt: number };

export const metricsFor: Record<ExerciseType, Metric[]> = {
  weightReps: ['heaviest', 'oneRm', 'bestVolume'],
  bodyweight: ['reps', 'plusKg'],
  duration: ['duration'],
  cardio: ['distance', 'duration'],
};

export const metricLabels: Record<Metric, string> = {
  heaviest: 'Tạ nặng nhất',
  oneRm: '1RM ước tính',
  bestVolume: 'Set lớn nhất',
  reps: 'Số lần nhiều nhất',
  plusKg: 'Tạ đeo nặng nhất',
  duration: 'Thời gian dài nhất',
  distance: 'Quãng đường xa nhất',
};

export function formatMetric(metric: Metric, value: number): string {
  if (metric === 'reps') return `${value} lần`;
  if (metric === 'duration') return formatClock(value);
  if (metric === 'distance') return `${formatKm(value)} km`;
  return `${metric === 'plusKg' ? '+' : ''}${formatKg(value)} kg`;
}

// Giá trị của set theo chỉ số; null là set không tính (khởi động, thiếu số liệu).
export function metricValue(set: PrevSet, metric: Metric, exercise: VolumeExercise): number | null {
  if (set.setType === 'warmup') return null;
  const { weightKg: kg, reps } = set;
  switch (metric) {
    case 'heaviest':
      return kg;
    case 'oneRm':
      // Epley; làm tròn 0,1 kg để so sánh đúng với số hiển thị.
      return kg === null || !reps ? null : reps === 1 ? kg : Math.round(kg * (1 + reps / 30) * 10) / 10;
    case 'bestVolume':
      return kg === null || !reps ? null : setVolume({ ...set, completed: true }, exercise);
    case 'reps':
      return reps || null;
    case 'plusKg':
      return kg !== null && kg > 0 ? kg : null;
    case 'duration':
      return set.durationSec || null;
    case 'distance':
      return set.distanceM || null;
  }
}

// Kỷ lục từng chỉ số của bài; bằng kỷ lục cũ không tính là lập mới, nên giữ set lập sớm nhất.
export function exerciseRecords(history: PastWorkout[], exercise: VolumeExercise): RecordEntry[] {
  const best = new Map<Metric, RecordEntry>();
  for (const w of [...history].sort((a, b) => a.endedAt - b.endedAt)) {
    for (const set of w.sets) {
      for (const metric of metricsFor[exercise.type]) {
        const value = metricValue(set, metric, exercise);
        if (value === null) continue;
        const old = best.get(metric);
        if (!old || value > old.value) best.set(metric, { metric, value, set, endedAt: w.endedAt });
      }
    }
  }
  return metricsFor[exercise.type].flatMap((m) => best.get(m) ?? []);
}

export type ChartRange = '3m' | '1y' | 'all';
export type ChartPoint = { endedAt: number; value: number };

// Biểu đồ: mỗi buổi một điểm là set tốt nhất của buổi; delta là chênh lệch buổi cuối so với buổi trước đó.
export function chartPoints(history: PastWorkout[], exercise: VolumeExercise, metric: Metric, range: ChartRange, now: number) {
  const from = new Date(now);
  if (range === '3m') from.setMonth(from.getMonth() - 3);
  if (range === '1y') from.setFullYear(from.getFullYear() - 1);
  const points: ChartPoint[] = [];
  for (const w of history) {
    if (range !== 'all' && w.endedAt < from.getTime()) continue;
    const values = w.sets.map((s) => metricValue(s, metric, exercise)).filter((v) => v !== null);
    if (values.length) points.push({ endedAt: w.endedAt, value: Math.max(...values) });
  }
  points.sort((a, b) => a.endedAt - b.endedAt);
  const n = points.length;
  return { points, delta: n < 2 ? null : Math.round((points[n - 1].value - points[n - 2].value) * 10) / 10 };
}

// Huy hiệu trong buổi: với mỗi set, các chỉ số mà set đó đang giữ kỷ lục.
// Phải vượt hẳn kỷ lục các buổi trước và các set trước trong buổi; set sau vượt thì huy hiệu chuyển sang set sau.
// Chỉ số chưa có kỷ lục cũ (lần đầu tập bài) thì không có huy hiệu.
export function newRecords(history: PastWorkout[], sets: (PrevSet & { completed: boolean })[], exercise: VolumeExercise): Metric[][] {
  const result: Metric[][] = sets.map(() => []);
  for (const old of exerciseRecords(history, exercise)) {
    let best = old.value;
    let holder = -1;
    sets.forEach((s, i) => {
      const value = s.completed ? metricValue(s, old.metric, exercise) : null;
      if (value !== null && value > best) [best, holder] = [value, i];
    });
    if (holder >= 0) result[holder].push(old.metric);
  }
  return result;
}

// Số huy hiệu của từng buổi một bài (xếp theo lúc bắt đầu, tăng dần), mỗi buổi so với các buổi trước nó.
// shortcut: tính lại kỷ lục từ đầu cho mỗi buổi (bình phương số buổi); làm dồn dần nếu Lịch sử chậm khi có vài nghìn buổi.
export function recordCounts(workouts: PastWorkout[], exercise: VolumeExercise): number[] {
  return workouts.map((w, i) => newRecords(workouts.slice(0, i), w.sets.map((s) => ({ ...s, completed: true })), exercise).flat().length);
}

// Tên và giá trị từng kỷ lục của set, ví dụ ["Tạ nặng nhất", "72,5 kg"].
export function recordParts(metrics: Metric[], set: PrevSet, exercise: VolumeExercise): [string, string][] {
  return metrics.map((m) => [metricLabels[m], formatMetric(m, metricValue(set, m, exercise) ?? 0)]);
}
