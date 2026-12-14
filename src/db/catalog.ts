// Khóa lưu trong DB, nhãn chỉ để hiển thị.
export const muscles = {
  chest: 'Ngực',
  back: 'Lưng xô',
  lowerBack: 'Lưng dưới',
  traps: 'Cầu vai',
  shoulders: 'Vai',
  biceps: 'Tay trước',
  triceps: 'Tay sau',
  forearms: 'Cẳng tay',
  abs: 'Bụng',
  quads: 'Đùi trước',
  hamstrings: 'Đùi sau',
  glutes: 'Mông',
  adductors: 'Đùi trong',
  abductors: 'Đùi ngoài',
  calves: 'Bắp chân',
  cardio: 'Tim mạch',
  fullBody: 'Toàn thân',
} as const;

export const equipment = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  machine: 'Máy',
  cable: 'Cáp',
  kettlebell: 'Kettlebell',
  smith: 'Smith machine',
  band: 'Dây kháng lực',
  ezBar: 'EZ bar',
  trapBar: 'Trap bar',
  plate: 'Đĩa tạ',
  none: 'Không dụng cụ',
  other: 'Khác',
} as const;

export const exerciseTypes = {
  weightReps: 'Tạ và số lần',
  bodyweight: 'Trọng lượng cơ thể',
  duration: 'Thời gian',
  cardio: 'Cardio',
} as const;

export const setTypes = {
  normal: 'Thường',
  warmup: 'Khởi động',
  drop: 'Giảm tạ',
  failure: 'Thất bại',
} as const;

export type Muscle = keyof typeof muscles;
export type Equipment = keyof typeof equipment;
export type ExerciseType = keyof typeof exerciseTypes;
export type SetType = keyof typeof setTypes;
