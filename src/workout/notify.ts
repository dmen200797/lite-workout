import * as Notifications from 'expo-notifications';

import WorkoutNotification, { type NotificationAction } from '../../modules/workout-notification';
import type { Step } from './notifySteps.ts';
import type { Rest } from './rest.ts';

// Thông báo thường trực khi đang tập và báo hết giờ nghỉ, kể cả khi tắt màn hình. Cả hai do module Kotlin hiện
// (nút trên thông báo phải chạy khi không còn JS); JS chỉ tạo kênh và xin quyền.

const WORKOUT = 'workout';
const REST = 'rest';

// Màn đang tập có đang hiện không (màn đó tự rung và đổi thanh nghỉ khi hết giờ, Kotlin chỉ kêu).
export function setRestBarShown(shown: boolean) {
  WorkoutNotification?.setRestBarShown(shown);
}

// Quay lại app thì gỡ báo "Hết giờ nghỉ" cũ (lúc đó đồng hồ nghỉ đã hiện trong app).
export function dismissRestAlert() {
  WorkoutNotification?.dismissRestAlert();
}

export function setupNotifications() {
  Notifications.setNotificationChannelAsync(WORKOUT, {
    name: 'Đang tập',
    importance: Notifications.AndroidImportance.LOW,
    showBadge: false,
  });
  Notifications.setNotificationChannelAsync(REST, {
    name: 'Hết giờ nghỉ',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 400, 200, 400],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: false,
  });
  // Báo hết giờ nghỉ hẹn bằng expo-notifications ở bản v0.8 trở về trước, nếu còn (giờ do module Kotlin hẹn).
  Notifications.cancelScheduledNotificationAsync(REST).catch((e) => console.warn(e));
}

// Gọi mỗi khi buổi đang tập đổi (set, đồng hồ nghỉ) và khi mở lại buổi tập.
export function syncWorkoutNotifications(workout: { id: string; name: string; startedAt: number } & Rest, steps: Step[]) {
  try {
    WorkoutNotification?.show(workout.id, workout.name, workout.startedAt, workout.restEndsAt, JSON.stringify(steps));
  } catch (e) {
    // Thông báo lỗi không được làm hỏng buổi tập; dữ liệu đã nằm trong SQLite.
    console.warn('Không đặt được thông báo', e);
  }
}

export async function clearWorkoutNotifications() {
  try {
    WorkoutNotification?.hide();
  } catch (e) {
    console.warn(e);
  }
  await Promise.all([
    Notifications.cancelScheduledNotificationAsync(REST),
    Notifications.dismissNotificationAsync(REST),
    Notifications.dismissNotificationAsync(WORKOUT),
  ]).catch((e) => console.warn(e));
}

// Nút trên thông báo khi app đang chạy (xem notificationAction ở store.ts).
export function addNotificationActionListener(listener: (e: NotificationAction) => void) {
  return WorkoutNotification?.addListener('onAction', listener);
}

export async function notificationsGranted(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

export async function requestNotifications(): Promise<boolean> {
  return (await Notifications.requestPermissionsAsync()).granted;
}

export function batteryUnrestricted(): boolean {
  return WorkoutNotification?.batteryUnrestricted() ?? true;
}

// Nhắc ở màn đang tập khi thiếu quyền (Q20); null là đủ quyền. Quyền báo thức chính xác (USE_EXACT_ALARM) hệ thống cấp sẵn khi cài.
export async function restAlertWarning(): Promise<string | null> {
  if (!(await notificationsGranted())) return 'Báo nghỉ có thể trễ: Lite chưa được phép gửi thông báo.';
  if (!batteryUnrestricted()) return 'Báo nghỉ có thể trễ: pin của Lite đang bị hạn chế.';
  return null;
}
