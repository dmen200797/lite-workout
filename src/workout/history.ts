// Lịch tháng: các ngày (1–31) của tháng có buổi tập, theo giờ bắt đầu và giờ máy. month tính từ 0 như Date.
export function trainedDays(startedAts: number[], year: number, month: number): Set<number> {
  const days = new Set<number>();
  for (const t of startedAts) {
    const d = new Date(t);
    if (d.getFullYear() === year && d.getMonth() === month) days.add(d.getDate());
  }
  return days;
}

const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const pad = (n: number) => String(n).padStart(2, '0');

// Widget tuần: số buổi đã lưu theo ngày (giờ máy), khóa "YYYY-MM-DD".
export function dayCounts(startedAts: number[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const t of startedAts) {
    const d = new Date(t);
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

// "CN, 13/12"
export const shortDate = (ms: number) => {
  const d = new Date(ms);
  return `${weekdays[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`;
};

// "Thứ Năm, 10/12/2026"
const longWeekdays = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const workoutDate = (ms: number) => {
  const d = new Date(ms);
  return `${longWeekdays[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

export const timeOfDay = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// "54 phút", "1 giờ 05"
export const durationLabel = (sec: number) => {
  const min = Math.floor(sec / 60);
  return min < 60 ? `${min} phút` : `${Math.floor(min / 60)} giờ ${pad(min % 60)}`;
};

// "hôm nay", "hôm qua", "4 ngày trước", theo ngày lịch của máy.
export const daysAgo = (ms: number, now = Date.now()) => {
  const day = (t: number) => {
    const d = new Date(t);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
  };
  const n = day(now) - day(ms);
  return n <= 0 ? 'hôm nay' : n === 1 ? 'hôm qua' : `${n} ngày trước`;
};
