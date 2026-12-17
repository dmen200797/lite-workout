// Đồng hồ nghỉ tính từ mốc thời gian lưu trong bảng workouts, không đếm trong bộ nhớ.

// Nguồn theo thứ tự ưu tiên: riêng trong buổi, routine, bài tập; hết thì lấy mặc định Cài đặt.
export function resolveRestSeconds(sources: (number | null)[], defaultSec: number): number {
  return sources.find((s) => s !== null) ?? defaultSec;
}

// Hai cột mới của bảng workouts; null là không có đồng hồ nghỉ.
export type Rest = { restEndsAt: number | null; restTotalSec: number | null };

export function startRest(now: number, sec: number): Rest {
  return { restEndsAt: now + sec * 1000, restTotalSec: sec };
}

// Số giây còn lại, làm tròn lên để đồng hồ chỉ về 0:00 đúng lúc hết giờ.
export function restRemaining(rest: Rest, now: number): number {
  if (rest.restEndsAt === null) return 0;
  return Math.max(0, Math.ceil((rest.restEndsAt - now) / 1000));
}

// Màn đang tập vừa thấy hết giờ đúng lúc (đồng hồ màn hình chạy mỗi 0,5 giây). Thấy trễ hơn tức là app vừa ở nền
// hoặc đang ở màn khác, thông báo hệ thống đã rung rồi nên không rung lần nữa.
export function restJustEnded(prevLeft: number, rest: Rest, now: number): boolean {
  return prevLeft > 0 && rest.restEndsAt !== null && now >= rest.restEndsAt && now - rest.restEndsAt < 2000;
}

export const noRest: Rest ={ restEndsAt: null, restTotalSec: null };

// Nút ±15 giây. Tổng giây dùng cho thanh tiến độ.
export function shiftRest(rest: Rest, deltaSec: number, now: number): Rest {
  if (rest.restEndsAt === null || rest.restTotalSec === null) return rest;
  const restEndsAt = rest.restEndsAt + deltaSec * 1000;
  if (restEndsAt <= now) return noRest;
  return { restEndsAt, restTotalSec: rest.restTotalSec + deltaSec };
}
