import { addDatabaseChangeListener } from 'expo-sqlite';

import WeekWidget from '../../modules/week-widget';
import { dayCounts } from './history';
import { savedStartTimes } from './store';

let sent = '';

// Gửi số buổi đã lưu theo ngày cho widget; Kotlin tự tính tuần, chuỗi và vẽ lại khi sang ngày mới.
export function syncWeekWidget() {
  if (!WeekWidget) return;
  const days = JSON.stringify(dayCounts(savedStartTimes()));
  if (days === sent) return;
  sent = days;
  WeekWidget.setDays(days);
}

// Lưu, sửa, xóa buổi và khôi phục bản sao đều ghi bảng workouts. Gom các thay đổi liền nhau (khôi phục ghi nhiều dòng).
export function watchWeekWidget(): () => void {
  syncWeekWidget();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const sub = addDatabaseChangeListener((e) => {
    if (e.tableName !== 'workouts') return;
    clearTimeout(timer);
    timer = setTimeout(syncWeekWidget, 500);
  });
  return () => {
    clearTimeout(timer);
    sub.remove();
  };
}
