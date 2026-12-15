import { formatKg } from './input.ts';

// Công cụ tính đĩa cho bài barbell: tổng kg (gồm đòn) ra số đĩa mỗi bên.

export const BAR_KG = 20;

// shortcut: bộ đĩa cố định, không giới hạn số đĩa; cho chỉnh trong Cài đặt nếu phòng tập thiếu đĩa.
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

export type PlateResult = { status: 'plates'; perSide: number[]; remainder: number } | { status: 'barOnly' } | { status: 'belowBar' };

export function plates(totalKg: number, barKg: number): PlateResult {
  if (totalKg < barKg) return { status: 'belowBar' };
  if (totalKg === barKg) return { status: 'barOnly' };
  let side = (totalKg - barKg) / 2;
  const perSide: number[] = [];
  for (const p of PLATES) {
    while (side >= p) {
      perSide.push(p);
      side -= p;
    }
  }
  // Làm tròn để bỏ sai số dấu phẩy động (0,3 chứ không phải 0,29999…).
  return { status: 'plates', perSide, remainder: Math.round(side * 2 * 100) / 100 };
}

export function platesText(totalKg: number, barKg = BAR_KG): string {
  const r = plates(totalKg, barKg);
  if (r.status === 'barOnly') return `Chỉ đòn ${formatKg(barKg)} kg`;
  if (r.status === 'belowBar') return `Nhẹ hơn đòn ${formatKg(barKg)} kg`;
  const list = r.perSide.length ? r.perSide.map(formatKg).join(' + ') + ' kg' : 'không đĩa';
  return `Mỗi bên, đòn ${formatKg(barKg)} kg: ${list}${r.remainder ? `, lẻ ${formatKg(r.remainder)} kg` : ''}`;
}
