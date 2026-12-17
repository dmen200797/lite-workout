import { requireOptionalNativeModule } from 'expo';

// Thông báo thường trực có đồng hồ chạy từng giây (Android Chronometer):
// đang nghỉ thì đếm ngược tới restEndsAt, hết nghỉ thì đếm lên từ startedAt.
type Native = {
  show(title: string, startedAt: number, restEndsAt: number | null): void;
  hide(): void;
  batteryUnrestricted(): boolean;
};

// null khi bản build không có module (không bao giờ xảy ra với APK, nhưng không được làm hỏng buổi tập).
export default requireOptionalNativeModule<Native>('WorkoutNotification');
