import { formatKg } from './input.ts';

// Công cụ tính đĩa cho bài barbell: tổng kg (gồm đòn) ra số đĩa mỗi bên, theo bộ đĩa trong Cài đặt.

export const BAR_KG = 20;

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5];

export const MAX_PAIRS = 10;

// Số cặp đĩa mỗi cỡ, khóa là String(kg) ("2.5"); 0 là tắt.
export type PlateSet = Record<string, number>;

export const DEFAULT_PLATE_SET: PlateSet = Object.fromEntries(PLATES.map((p) => [String(p), p === 0.5 ? 0 : 4]));

// Đọc khóa `plates` trong settings; thiếu hoặc hỏng thì dùng mặc định cho cỡ đó.
export function parsePlateSet(json: string | undefined): PlateSet {
  let saved: unknown;
  try {
    saved = json ? JSON.parse(json) : {};
  } catch {
    saved = {};
  }
  const obj = saved && typeof saved === 'object' ? (saved as Record<string, unknown>) : {};
  return Object.fromEntries(
    PLATES.map((p) => {
      const n = obj[String(p)];
      return [String(p), typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= MAX_PAIRS ? n : DEFAULT_PLATE_SET[String(p)]];
    }),
  );
}

// "25–1,25 kg": cỡ nặng nhất và nhẹ nhất đang bật.
export function plateSetSummary(set: PlateSet): string {
  const on = PLATES.filter((p) => set[String(p)] > 0);
  if (!on.length) return 'Chưa có đĩa';
  return on.length === 1 ? `${formatKg(on[0])} kg` : `${formatKg(on[0])}–${formatKg(on[on.length - 1])} kg`;
}

// short: số kg (tổng hai bên) còn thiếu so với mức cần, khi không ghép đúng được bằng đĩa đang có.
export type PlateResult = { status: 'plates'; perSide: number[]; short: number } | { status: 'barOnly' } | { status: 'belowBar' };

export function plates(totalKg: number, barKg: number, set: PlateSet = DEFAULT_PLATE_SET): PlateResult {
  if (totalKg < barKg) return { status: 'belowBar' };
  if (totalKg === barKg) return { status: 'barOnly' };
  // Tính bằng phần trăm kg cho số nguyên, tránh sai số dấu phẩy động.
  let left = Math.round((totalKg - barKg) * 100);
  const perSide: number[] = [];
  // shortcut: tham lam từ đĩa nặng, có thể báo thiếu dù ghép đúng được khi tắt một cỡ giữa chừng (chỉ có 25 và 15: 30 kg mỗi bên ra 25, thiếu 10); tìm hết cách ghép nếu gặp.
  for (const p of PLATES) {
    const pair = Math.round(p * 200);
    for (let n = set[String(p)] ?? 0; n > 0 && left >= pair; n--) {
      perSide.push(p);
      left -= pair;
    }
  }
  return { status: 'plates', perSide, short: left / 100 };
}

// Các dòng chữ cạnh hình đòn đĩa.
export function platesLines(r: PlateResult, barKg: number): string[] {
  if (r.status === 'barOnly') return [`Chỉ đòn ${formatKg(barKg)} kg`];
  if (r.status === 'belowBar') return [`Nhẹ hơn đòn ${formatKg(barKg)} kg`];
  return [`Mỗi bên, đòn ${formatKg(barKg)} kg`, ...(r.short ? [`Thiếu ${formatKg(r.short)} kg`] : [])];
}

// Cho trình đọc màn hình, thay cho hình.
export function platesLabel(r: PlateResult): string {
  if (r.status !== 'plates') return '';
  return r.perSide.length ? `Mỗi bên: ${r.perSide.map(formatKg).join(' + ')} kg` : 'Không đĩa';
}
