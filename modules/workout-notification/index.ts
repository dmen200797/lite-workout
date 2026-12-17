import { type NativeModule, requireOptionalNativeModule } from 'expo';

// Thông báo thường trực có đồng hồ chạy từng giây (Android Chronometer) và các nút −15 giây, +15 giây, Bỏ qua, Xong set:
// đang nghỉ thì đếm ngược tới restEndsAt, hết nghỉ thì đếm lên từ startedAt. Nút ghi thẳng vào SQLite rồi phát onChange.
declare class Native extends NativeModule<{ onChange: () => void }> {
  // steps: JSON của chuỗi set do tickSteps (src/workout/notifySteps.ts) tính.
  show(workoutId: string, title: string, startedAt: number, restEndsAt: number | null, steps: string): void;
  hide(): void;
  setRestBarShown(shown: boolean): void;
  batteryUnrestricted(): boolean;
}

// null khi bản build không có module (không bao giờ xảy ra với APK, nhưng không được làm hỏng buổi tập).
export default requireOptionalNativeModule<Native>('WorkoutNotification');
