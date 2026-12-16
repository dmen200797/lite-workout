// Bản sao toàn bộ dữ liệu dạng JSON, dùng chung cho xuất/nhập file và sao lưu Google Drive.

// Thứ tự bảng cha trước bảng con: chèn theo thứ tự này, xóa theo thứ tự ngược lại.
export const TABLES = ['exercises', 'routines', 'routineExercises', 'workouts', 'workoutExercises', 'sets', 'settings'] as const;

export type Row = Record<string, unknown>;
export type Tables = Record<(typeof TABLES)[number], Row[]>;
// schema: số migration của app lúc xuất.
export type Backup = { app: 'lite'; format: 1; schema: number; exportedAt: number; tables: Tables };
export type Summary = { exportedAt: number; workouts: number; routines: number };
export type ParseResult = { backup: Backup; summary: Summary } | { error: 'invalid' | 'newer' };

export function makeBackup(tables: Tables, schema: number, now: number): Backup {
  return { app: 'lite', format: 1, schema, exportedAt: now, tables };
}

const isObject = (v: unknown): v is Row => typeof v === 'object' && v !== null && !Array.isArray(v);

// File đến từ ngoài app: chỉ kiểm tra khung, không kiểm tra kiểu từng trường. Dòng thiếu cột bắt buộc thì SQLite báo lỗi khi chèn và cả transaction quay lại.
function isBackup(v: unknown): v is Backup {
  if (!isObject(v) || v.app !== 'lite' || v.format !== 1 || typeof v.schema !== 'number' || typeof v.exportedAt !== 'number') return false;
  const tables = v.tables;
  return isObject(tables) && TABLES.every((t) => Array.isArray(tables[t]) && tables[t].every(isObject));
}

export function parseBackup(text: string, schema: number): ParseResult {
  let backup: unknown;
  try {
    backup = JSON.parse(text);
  } catch {
    return { error: 'invalid' };
  }
  if (!isBackup(backup)) return { error: 'invalid' };
  // Bản cũ hơn chỉ thiếu cột mà migration thêm sau; cột thiếu nhận giá trị mặc định khi chèn.
  if (backup.schema > schema) return { error: 'newer' };
  const live = (r: Row) => r.deletedAt == null;
  return {
    backup,
    summary: {
      exportedAt: backup.exportedAt,
      workouts: backup.tables.workouts.filter((w) => live(w) && w.status === 'done').length,
      routines: backup.tables.routines.filter(live).length,
    },
  };
}

export function backupFileName(now: number): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `lite-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
}
