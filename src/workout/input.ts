// Chuyển chuỗi trên bàn phím số sang giá trị lưu SQLite và ngược lại.

// Chuỗi kg hiển thị ("72,5", "−20") sang số; ô trống là null.
export function parseKg(text: string): number | null {
  return toNumber(text.replace('−', '-'));
}

// Chuỗi dở dang ("", "−", ",") là null.
function toNumber(text: string): number | null {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isNaN(n) ? null : n;
}

export function formatKg(kg: number | null): string {
  if (kg === null) return '';
  return String(kg).replace('.', ',').replace('-', '−');
}

// Thời gian cardio gõ liền các chữ số: hai số cuối là giây, phần trước là phút.
export function parseClock(digits: string): number | null {
  if (digits === '') return null;
  const n = Number(digits);
  return Math.floor(n / 100) * 60 + (n % 100);
}

export function formatClock(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export function parseKm(text: string): number | null {
  const km = toNumber(text);
  return km === null ? null : Math.round(km * 1000);
}

export function formatKm(m: number): string {
  return (m / 1000).toFixed(1).replace('.', ',');
}

export type Field = 'kg' | 'reps' | 'sec' | 'km' | 'clock';
export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '00' | ',' | 'del' | '±' | 'up' | 'down';

// Một phím trên bàn phím số. fresh = ô vừa được chọn, phím số đầu tiên gõ đè giá trị cũ.
export function pressKey(value: string, key: Key, opts: { field: Field; fresh: boolean; allowNegative?: boolean }): string {
  if (key === 'up' || key === 'down') return step(value, opts.field, key === 'up' ? 1 : -1, opts.allowNegative ?? false);
  if (key === 'del') return value.slice(0, -1);
  if (key === '±') return value.startsWith('−') ? value.slice(1) : '−' + value;
  const base = opts.fresh ? '' : value;
  const decimal = opts.field === 'kg' || opts.field === 'km';
  if (key === ',' && (!decimal || base.includes(','))) return value;
  // Lẻ tối đa: kg 2 chữ số (1,25), km 1 chữ số.
  const comma = base.indexOf(',');
  if (comma >= 0 && base.length - comma - 1 >= (opts.field === 'km' ? 1 : 2)) return value;
  const next = base + key;
  return next.replace('−', '').length > 5 ? value : next;
}

// Nút tăng giảm: kg 2,5; lần và giây 1; thời gian cardio 1 phút; km 0,5.
function step(value: string, field: Field, dir: 1 | -1, allowNegative: boolean): string {
  const floor = (n: number) => (allowNegative ? n : Math.max(0, n));
  switch (field) {
    case 'kg':
      return formatKg(floor((parseKg(value) ?? 0) + dir * 2.5));
    case 'km':
      return formatKm(floor((parseKm(value) ?? 0) + dir * 500));
    case 'clock': {
      const sec = floor((parseClock(value) ?? 0) + dir * 60);
      return String(Math.floor(sec / 60) * 100 + (sec % 60));
    }
    default:
      return String(floor(Number(value || 0) + dir));
  }
}

type Stored = { weightKg: number | null; reps: number | null; durationSec: number | null; distanceM: number | null };

// Chuỗi ban đầu khi chọn một ô để sửa.
export function fieldText(field: Field, set: Stored): string {
  switch (field) {
    case 'kg':
      return formatKg(set.weightKg);
    case 'km':
      return set.distanceM === null ? '' : formatKm(set.distanceM);
    case 'clock':
      return set.durationSec === null ? '' : String(Math.floor(set.durationSec / 60) * 100 + (set.durationSec % 60));
    case 'sec':
      return set.durationSec === null ? '' : String(set.durationSec);
    default:
      return set.reps === null ? '' : String(set.reps);
  }
}

// Cột cần ghi xuống SQLite sau mỗi phím.
export function fieldPatch(field: Field, text: string): Partial<Stored> {
  const int = text === '' ? null : Number(text);
  switch (field) {
    case 'kg':
      return { weightKg: parseKg(text) };
    case 'km':
      return { distanceM: parseKm(text) };
    case 'clock':
      return { durationSec: parseClock(text) };
    case 'sec':
      return { durationSec: int };
    default:
      return { reps: int };
  }
}
