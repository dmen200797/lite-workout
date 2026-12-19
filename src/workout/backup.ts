// Bản sao toàn bộ dữ liệu dạng JSON, dùng chung cho xuất/nhập file và sao lưu Google Drive.

// Thứ tự bảng cha trước bảng con: chèn theo thứ tự này, xóa theo thứ tự ngược lại.
export const TABLES = ['exercises', 'routines', 'routineExercises', 'workouts', 'workoutExercises', 'sets', 'settings', 'measurements', 'progressPhotos'] as const;

// Bảng thêm sau: số migration đầu tiên có bảng. Bản sao từ app cũ hơn không có bảng đó thì coi là rỗng.
const TABLE_SINCE: Partial<Record<(typeof TABLES)[number], number>> = { measurements: 5, progressPhotos: 5 };

export type Row = Record<string, unknown>;
export type Tables = Record<(typeof TABLES)[number], Row[]>;
// schema: số migration của app lúc xuất.
export type Backup = { app: 'lite'; format: 1; schema: number; exportedAt: number; tables: Tables };
export type Summary = { exportedAt: number; workouts: number; routines: number };
export type ParseResult = { backup: Backup; summary: Summary } | { error: 'invalid' | 'newer' };

// Khóa settings thuộc về máy (tài khoản và lần sao lưu Drive): không ghi ra bản sao, khi khôi phục giữ giá trị trên máy.
export const DEVICE_SETTINGS = ['googleEmail', 'driveBackupAt', 'driveBackupHash'];

const withoutDeviceSettings = (tables: Tables): Tables => ({ ...tables, settings: tables.settings.filter((s) => !DEVICE_SETTINGS.includes(s.key as string)) });

export function makeBackup(tables: Tables, schema: number, now: number): Backup {
  return { app: 'lite', format: 1, schema, exportedAt: now, tables: withoutDeviceSettings(tables) };
}

const isObject = (v: unknown): v is Row => typeof v === 'object' && v !== null && !Array.isArray(v);

// File đến từ ngoài app: chỉ kiểm tra khung, không kiểm tra kiểu từng trường. Dòng thiếu cột bắt buộc thì SQLite báo lỗi khi chèn và cả transaction quay lại.
function isBackup(v: unknown): v is Backup {
  if (!isObject(v) || v.app !== 'lite' || v.format !== 1 || typeof v.schema !== 'number' || typeof v.exportedAt !== 'number') return false;
  const tables = v.tables;
  const schema = v.schema;
  return isObject(tables) && TABLES.every((t) => (tables[t] === undefined ? schema < (TABLE_SINCE[t] ?? 0) : Array.isArray(tables[t]) && tables[t].every(isObject)));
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
  const tables = Object.fromEntries(TABLES.map((t) => [t, backup.tables[t] ?? []])) as Tables;
  return {
    backup: { ...backup, tables: withoutDeviceSettings(tables) },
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

export type AutoBackup = {
  reason: 'daily' | 'workout';
  signedIn: boolean;
  doneWorkouts: number;
  changed: boolean; // mã băm dữ liệu khác lần tải lên gần nhất
  lastAt: number | null;
  now: number;
};

// Tự sao lưu: sau mỗi buổi tập, và khi mở app nếu bản gần nhất đã quá 24 giờ.
// Máy chưa có buổi nào (vd. máy mới chưa khôi phục) thì không tự sao lưu để khỏi đẩy bản tốt ra khỏi 10 bản giữ lại.
export function autoBackupDue(a: AutoBackup): boolean {
  if (!a.signedIn || a.doneWorkouts === 0 || !a.changed) return false;
  return a.reason === 'workout' || a.lastAt === null || a.now - a.lastAt >= 24 * 3600 * 1000;
}

export function backupsToDelete(files: { id: string; createdTime: string }[], keep = 10): string[] {
  return [...files]
    .sort((a, b) => b.createdTime.localeCompare(a.createdTime))
    .slice(keep)
    .map((f) => f.id);
}

export function formatBackupAt(at: number): string {
  const d = new Date(at);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())} ${d.getDate()}/${d.getMonth() + 1}`;
}
