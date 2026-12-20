import { type NativeModule, requireOptionalNativeModule } from 'expo';

// Widget 4×1 "tuần này" trên màn hình chính (Kotlin, RemoteViews). JS gửi số buổi đã lưu theo ngày;
// Kotlin tự tính tuần, chuỗi và vẽ lại khi sang ngày mới, không cần JS.
declare class Native extends NativeModule {
  // days: JSON dạng {"2026-12-14": 2, ...}, ngày theo giờ máy.
  setDays(days: string): void;
}

// null khi bản build không có module; widget không được làm hỏng app.
export default requireOptionalNativeModule<Native>('WeekWidget');
