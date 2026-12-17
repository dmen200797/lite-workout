import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';

import WorkoutNotification from '../../modules/workout-notification';
import type { Rest } from './rest.ts';

// Thông báo thường trực khi đang tập và báo hết giờ nghỉ, kể cả khi tắt màn hình.

const WORKOUT = 'workout';
const REST = 'rest';

// Màn đang tập có đang hiện không (màn đó tự rung và đổi thanh nghỉ khi hết giờ).
let restBarShown = false;
export function setRestBarShown(shown: boolean) {
  restBarShown = shown;
}

export function setupNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      // Đang ở màn đang tập thì chỉ cần âm báo (Q21); app mở ở màn khác thì hiện thông báo như khi ở nền để vẫn rung.
      const isRest = n.request.identifier === REST;
      const onRestBar = isRest && restBarShown && AppState.currentState === 'active';
      return {
        shouldShowBanner: !onRestBar,
        shouldShowList: !onRestBar,
        shouldPlaySound: isRest,
        shouldSetBadge: false,
      };
    },
  });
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
}

// Gọi sau mỗi thay đổi đồng hồ nghỉ, khi bắt đầu và khi mở lại buổi tập.
// Thông báo thường trực do module native hiện (đồng hồ chạy từng giây); báo hết giờ nghỉ vẫn hẹn bằng expo-notifications.
export async function syncWorkoutNotifications(workout: { name: string; startedAt: number } & Rest, now = Date.now()) {
  try {
    await schedule(workout, now);
  } catch (e) {
    // Thông báo lỗi không được làm hỏng buổi tập; dữ liệu đã nằm trong SQLite.
    console.warn('Không đặt được thông báo', e);
  }
}

async function schedule(workout: { name: string; startedAt: number } & Rest, now: number) {
  const resting = workout.restEndsAt !== null && workout.restEndsAt > now;
  await Notifications.cancelScheduledNotificationAsync(REST);
  await Notifications.dismissNotificationAsync(REST);
  // Gỡ thông báo thường trực kiểu cũ (v0.3.0 trở về trước) nếu còn.
  await Notifications.dismissNotificationAsync(WORKOUT);
  WorkoutNotification?.show(workout.name, workout.startedAt, resting ? workout.restEndsAt : null);
  if (resting) {
    await Notifications.scheduleNotificationAsync({
      identifier: REST,
      content: { title: 'Hết giờ nghỉ', body: workout.name, priority: Notifications.AndroidNotificationPriority.HIGH },
      // alarmClock: hệ thống không hoãn để tiết kiệm pin; cần quyền USE_EXACT_ALARM khai báo trong app.json.
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: workout.restEndsAt!, channelId: REST, delivery: 'alarmClock' },
    });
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
