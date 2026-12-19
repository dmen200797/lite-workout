import { Directory, File, Paths } from 'expo-file-system';
import { Alert } from 'react-native';

import { backupFileName, makeBackup, parseBackup } from './backup.ts';
import { activeWorkout, dumpTables, restoreTables, SCHEMA_VERSION } from './store';

// Xuất/nhập file JSON ở Cài đặt. Bản dữ liệu ngay trước lần khôi phục gần nhất nằm trong bộ nhớ riêng của app,
// vì bộ chọn file của Android không mở được thư mục đó.
export const beforeRestoreFile = () => new File(Paths.document, 'before-restore.json');

export const backupText = () => JSON.stringify(makeBackup(dumpTables(), SCHEMA_VERSION, Date.now()));

export async function exportToFile() {
  let dir: Directory;
  try {
    dir = await Directory.pickDirectoryAsync();
  } catch {
    return; // bấm hủy ở màn chọn thư mục
  }
  try {
    const name = backupFileName(Date.now());
    await dir.createFile(name, 'application/json').write(backupText());
    Alert.alert('Đã xuất file', name);
  } catch (e) {
    Alert.alert('Không xuất được file', (e as Error).message);
  }
}

export async function importFromFile() {
  if (blockedByWorkout()) return;
  const picked = await File.pickFileAsync(); // không lọc loại file: máy Samsung có thể gắn .json là loại khác
  if (picked.canceled) return;
  let text: string;
  try {
    text = await picked.result.text();
  } catch (e) {
    return Alert.alert('Không đọc được file', (e as Error).message);
  }
  confirmRestore(text);
}

export async function restoreBeforeImport() {
  if (blockedByWorkout()) return;
  confirmRestore(await beforeRestoreFile().text());
}

// Khôi phục sẽ thay mất buổi đang tập.
export function blockedByWorkout(): boolean {
  if (!activeWorkout()) return false;
  Alert.alert('Đang có buổi tập dở', 'Kết thúc hoặc hủy buổi đang tập trước khi khôi phục.');
  return true;
}

// after: chạy sau khi khôi phục xong (khôi phục từ Drive thì tải ảnh về).
export function confirmRestore(text: string, after?: () => void) {
  const parsed = parseBackup(text, SCHEMA_VERSION);
  if ('error' in parsed) {
    return Alert.alert(
      'Không nhập được',
      parsed.error === 'newer' ? 'File được tạo từ bản app mới hơn. Cập nhật app rồi thử lại.' : 'File không phải bản sao lưu của Lite hoặc đã hỏng.',
    );
  }
  const { exportedAt, workouts, routines } = parsed.summary;
  const d = new Date(exportedAt);
  const at = `${d.toLocaleDateString('vi-VN')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  Alert.alert(`Khôi phục từ bản ngày ${at}?`, `${workouts} buổi tập, ${routines} routine. Toàn bộ dữ liệu hiện tại sẽ bị thay.`, [
    { text: 'Hủy', style: 'cancel' },
    {
      text: 'Khôi phục',
      style: 'destructive',
      onPress: async () => {
        try {
          // Lưu dữ liệu hiện tại trước để còn đường quay lại nếu chọn nhầm file.
          await beforeRestoreFile().write(backupText());
          restoreTables(parsed.backup.tables);
          Alert.alert('Đã khôi phục', `${workouts} buổi tập, ${routines} routine.`);
          after?.();
        } catch (e) {
          Alert.alert('Không khôi phục được', `Dữ liệu trên máy vẫn giữ nguyên.\n${(e as Error).message}`);
        }
      },
    },
  ]);
}
