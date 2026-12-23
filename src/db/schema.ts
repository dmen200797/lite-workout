import { index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import type { Metric } from '../workout/records';
import type { Equipment, ExerciseType, Muscle, SetType } from './catalog';

// Nạp muộn: drizzle-kit đọc file này bằng Node, không nạp được module native.
const newId = (): string => require('expo-crypto').randomUUID();

// Cột chung của mọi bảng; thời gian là mili giây epoch.
const base = () => ({
  id: text('id').primaryKey().$defaultFn(newId),
  createdAt: integer('created_at').notNull().$defaultFn(() => Date.now()),
  updatedAt: integer('updated_at').notNull().$defaultFn(() => Date.now()).$onUpdateFn(() => Date.now()),
  deletedAt: integer('deleted_at'),
});

export const exercises = sqliteTable('exercises', {
  ...base(),
  name: text('name').notNull(),
  primaryMuscle: text('primary_muscle').$type<Muscle>().notNull(),
  secondaryMuscles: text('secondary_muscles', { mode: 'json' }).$type<Muscle[]>().notNull(),
  equipment: text('equipment').$type<Equipment>().notNull(),
  type: text('type').$type<ExerciseType>().notNull(),
  weightCount: integer('weight_count').$type<1 | 2>().notNull().default(1),
  restSeconds: integer('rest_seconds'), // null = theo mặc định trong settings
  source: text('source').$type<'builtin' | 'user' | 'import'>().notNull(),
  externalId: text('external_id'),
  isHidden: integer('is_hidden', { mode: 'boolean' }).notNull().default(false),
});

export const routines = sqliteTable('routines', {
  ...base(),
  name: text('name').notNull(),
  notes: text('notes'),
  position: integer('position').notNull(),
});

export const routineExercises = sqliteTable('routine_exercises', {
  ...base(),
  routineId: text('routine_id').notNull().references(() => routines.id),
  exerciseId: text('exercise_id').notNull().references(() => exercises.id),
  position: integer('position').notNull(),
  targetSets: integer('target_sets').notNull(),
  restSeconds: integer('rest_seconds'),
});

export const workouts = sqliteTable('workouts', {
  ...base(),
  name: text('name').notNull(),
  startedAt: integer('started_at').notNull(),
  endedAt: integer('ended_at'),
  notes: text('notes'),
  routineId: text('routine_id').references(() => routines.id),
  status: text('status').$type<'active' | 'done'>().notNull(),
  // Đồng hồ nghỉ đang chạy (mỗi lúc một cái); null là không nghỉ.
  restEndsAt: integer('rest_ends_at'),
  restTotalSec: integer('rest_total_sec'),
}, (t) => [index('workouts_started_at').on(t.startedAt)]);

export const workoutExercises = sqliteTable('workout_exercises', {
  ...base(),
  workoutId: text('workout_id').notNull().references(() => workouts.id),
  exerciseId: text('exercise_id').notNull().references(() => exercises.id),
  position: integer('position').notNull(),
  notes: text('notes'),
  restSeconds: integer('rest_seconds'), // null = theo routine, bài tập, rồi Cài đặt
}, (t) => [index('workout_exercises_workout').on(t.workoutId), index('workout_exercises_exercise').on(t.exerciseId)]);

export const sets = sqliteTable('sets', {
  ...base(),
  workoutExerciseId: text('workout_exercise_id').notNull().references(() => workoutExercises.id),
  position: integer('position').notNull(),
  setType: text('set_type').$type<SetType>().notNull().default('normal'),
  weightKg: real('weight_kg'),
  reps: integer('reps'),
  durationSec: integer('duration_sec'),
  distanceM: real('distance_m'),
  rpe: real('rpe'), // RPE 6–10 bước 0,5; null là chưa nhập
  completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
  completedAt: integer('completed_at'), // lúc tích set; nút "Xong set" trên thông báo đi tiếp từ bài có set tích gần nhất
}, (t) => [index('sets_workout_exercise').on(t.workoutExerciseId)]);

// Bảng phụ tính từ sets, không sao lưu: giá trị tốt nhất theo từng chỉ số của mỗi bài trong mỗi buổi đã lưu, để tính kỷ lục
// mà không đọc lại mọi set. Trigger ở migration 0005 xóa dòng của buổi khi set, bài hoặc buổi đổi; store.ts tính lại khi cần.
export const workoutBests = sqliteTable('workout_bests', {
  workoutExerciseId: text('workout_exercise_id').notNull(),
  metric: text('metric').$type<Metric>().notNull(),
  workoutId: text('workout_id').notNull(),
  exerciseId: text('exercise_id').notNull(),
  startedAt: integer('started_at').notNull(),
  value: real('value').notNull(),
}, (t) => [
  primaryKey({ columns: [t.workoutExerciseId, t.metric] }),
  index('workout_bests_workout').on(t.workoutId),
  index('workout_bests_history').on(t.exerciseId, t.metric, t.startedAt, t.value),
]);

export const settings = sqliteTable('settings', {
  ...base(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
});

// Chỉ số cơ thể (v0.12): mọi ô không bắt buộc; kg và cm, % mỡ là phần trăm. Bắp tay, đùi đo một bên.
export const measurements = sqliteTable('measurements', {
  ...base(),
  date: text('date').notNull(), // YYYY-MM-DD theo giờ máy
  weightKg: real('weight_kg'),
  bodyFat: real('body_fat'),
  waist: real('waist'),
  chest: real('chest'),
  arm: real('arm'),
  thigh: real('thigh'),
  hip: real('hip'),
  neck: real('neck'),
});

// Ảnh tiến độ của một lần ghi, mỗi góc một ảnh; file ở photos/<fileName> trong bộ nhớ riêng của app.
export const progressPhotos = sqliteTable('progress_photos', {
  ...base(),
  measurementId: text('measurement_id').notNull().references(() => measurements.id),
  angle: text('angle').$type<'front' | 'side' | 'back'>().notNull(),
  fileName: text('file_name').notNull(),
});
