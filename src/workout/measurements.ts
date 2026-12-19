import type { ChartRange } from './records.ts';

// Chỉ số cơ thể và ảnh tiến độ (v0.12): phần tính toán, không chạm SQLite hay file.

export type MeasureKey = 'weightKg' | 'bodyFat' | 'waist' | 'chest' | 'arm' | 'thigh' | 'hip' | 'neck';
export type Angle = 'front' | 'side' | 'back';

export const MEASURES: { key: MeasureKey; label: string; unit: string }[] = [
  { key: 'weightKg', label: 'Cân nặng', unit: 'kg' },
  { key: 'bodyFat', label: '% mỡ', unit: '%' },
  { key: 'waist', label: 'Vòng eo', unit: 'cm' },
  { key: 'chest', label: 'Ngực', unit: 'cm' },
  { key: 'arm', label: 'Bắp tay', unit: 'cm' },
  { key: 'thigh', label: 'Đùi', unit: 'cm' },
  { key: 'hip', label: 'Hông', unit: 'cm' },
  { key: 'neck', label: 'Cổ', unit: 'cm' },
];

export const ANGLES: { angle: Angle; label: string }[] = [
  { angle: 'front', label: 'Trước' },
  { angle: 'side', label: 'Nghiêng' },
  { angle: 'back', label: 'Sau' },
];

export type MeasureValues = Record<MeasureKey, number | null>;
export type MeasureEntry = MeasureValues & { id: string; date: string; createdAt: number };

// Ô nhập: trống là null, sai là 'invalid'; nhận cả dấu phẩy và dấu chấm, làm tròn 1 chữ số thập phân.
export function parseMeasure(text: string, key: MeasureKey): number | null | 'invalid' {
  const t = text.trim().replace(',', '.');
  if (!t) return null;
  if (!/^\d+(\.\d*)?$/.test(t)) return 'invalid';
  const v = Math.round(Number(t) * 10) / 10;
  if (v <= 0 || v >= (key === 'bodyFat' ? 100 : 1000)) return 'invalid';
  return v;
}

export const formatMeasure = (v: number) => String(v).replace('.', ',');

export function measureText(key: MeasureKey, v: number): string {
  const unit = MEASURES.find((m) => m.key === key)!.unit;
  return unit === '%' ? `${formatMeasure(v)}%` : `${formatMeasure(v)} ${unit}`;
}

// Ngày theo giờ máy dạng YYYY-MM-DD, không lệch múi giờ khi so sánh chuỗi.
export function dateKey(at: number | Date): string {
  const d = new Date(at);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function dateLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return `${d}/${m}/${y}`;
}

// Dòng tóm tắt của một lần ghi trong danh sách: các chỉ số có nhập, theo thứ tự cố định.
export function entrySummary(e: MeasureValues): string {
  return MEASURES.filter((m) => e[m.key] !== null)
    .map((m) => `${m.label} ${measureText(m.key, e[m.key]!)}`)
    .join(', ');
}

// Cũ trước, mới sau: theo ngày rồi giờ tạo (một ngày ghi được nhiều lần).
export const byDate = (a: MeasureEntry, b: MeasureEntry) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt;

export type MeasurePoint = { id: string; date: string; value: number };

// Biểu đồ một chỉ số: mỗi lần ghi có số là một điểm; delta là chênh lệch lần cuối so với lần trước đó.
export function measureChart(entries: MeasureEntry[], key: MeasureKey, range: ChartRange, now: number) {
  const from = new Date(now);
  if (range === '3m') from.setMonth(from.getMonth() - 3);
  if (range === '1y') from.setFullYear(from.getFullYear() - 1);
  const start = range === 'all' ? '' : dateKey(from);
  const points: MeasurePoint[] = [...entries]
    .sort(byDate)
    .filter((e) => e[key] !== null && e.date >= start)
    .map((e) => ({ id: e.id, date: e.date, value: e[key]! }));
  const n = points.length;
  return { points, delta: n < 2 ? null : Math.round((points[n - 1].value - points[n - 2].value) * 10) / 10 };
}

// Toạ độ đường biểu đồ trong khung w × h (chừa pad mỗi phía): trục dọc từ nhỏ nhất đến lớn nhất; mọi điểm bằng nhau thì nằm giữa.
export function linePoints(values: number[], w: number, h: number, pad = 6): { x: number; y: number }[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const n = values.length;
  return values.map((v, i) => ({
    x: n === 1 ? w / 2 : pad + ((w - 2 * pad) * i) / (n - 1),
    y: max === min ? h / 2 : pad + ((h - 2 * pad) * (max - v)) / (max - min),
  }));
}

// Đồng bộ ảnh với thư mục "Lite backups/photos": tải lên ảnh có trên máy mà Drive chưa có; xóa trên Drive ảnh không còn dòng sống.
// Không xóa vì máy thiếu file: máy vừa khôi phục chưa tải đủ ảnh về vẫn còn dòng.
export function photoSync(live: { fileName: string; onDevice: boolean }[], drive: { id: string; name: string }[]) {
  const onDrive = new Set(drive.map((f) => f.name));
  const names = new Set(live.map((p) => p.fileName));
  return {
    upload: live.filter((p) => p.onDevice && !onDrive.has(p.fileName)).map((p) => p.fileName),
    remove: drive.filter((f) => !names.has(f.name)).map((f) => f.id),
  };
}

// Cạnh dài của ảnh sau khi nén; ảnh nhỏ hơn thì giữ nguyên.
export const PHOTO_EDGE = 1080;
export function resizeTo(width: number, height: number): { width: number } | { height: number } | null {
  if (Math.max(width, height) <= PHOTO_EDGE) return null;
  return width >= height ? { width: PHOTO_EDGE } : { height: PHOTO_EDGE };
}
