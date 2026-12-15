import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';

import type { Rest } from './rest.ts';

// Thông báo thường trực khi đang tập và báo hết giờ nghỉ, kể cả khi tắt màn hình.

const WORKOUT = 'workout';
const REST = 'rest';

export function setupNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      // Đang mở app thì màn đang tập tự rung và đổi thanh nghỉ, chỉ cần âm báo (Q21).
      const isRest = n.request.identifier === REST;
      const foreground = AppState.currentState === 'active';
      return {
        shouldShowBanner: !(isRest && foreground),
        shouldShowList: !(isRest && foreground),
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

const clock = (ms: number) => new Date(ms).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

// Gọi sau mỗi thay đổi đồng hồ nghỉ, khi bắt đầu và khi mở lại buổi tập.
// shortcut: thông báo thường trực ghi giờ bắt đầu và giờ hết nghỉ thay vì đồng hồ chạy từng giây,
// vì expo-notifications chưa có chronometer; muốn đếm giây thì cần module native riêng.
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
  await Notifications.scheduleNotificationAsync({
    identifier: WORKOUT,
    content: {
      title: workout.name,
      body: `Bắt đầu lúc ${clock(workout.startedAt).slice(0, 5)}` + (resting ? `, nghỉ tới ${clock(workout.restEndsAt!)}` : ''),
      sticky: true,
      autoDismiss: false,
      priority: Notifications.AndroidNotificationPriority.LOW,
    },
    trigger: { channelId: WORKOUT },
  });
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
