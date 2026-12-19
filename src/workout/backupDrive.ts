import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import { useSyncExternalStore } from 'react';
import { Alert } from 'react-native';

import { autoBackupDue, backupFileName, backupsToDelete, formatBackupAt, makeBackup } from './backup.ts';
import { blockedByWorkout, confirmRestore } from './backupFile';
import { deleteFile, DriveError, downloadBackup, downloadPhoto, listBackups, listPhotos, uploadBackup, uploadPhoto } from './drive';
import { NeedSignIn, NoDriveAccess, signIn, signOut } from './google';
import { photoSync } from './measurements.ts';
import { photoFile } from './photos';
import { doneWorkoutCount, dumpTables, getSetting, livePhotoNames, SCHEMA_VERSION, setSetting } from './store';

// Sao lưu Google Drive: tự chạy sau mỗi buổi tập và khi mở app (mỗi ngày một lần nếu có thay đổi), giữ 10 bản.

export const googleEmail = () => getSetting('googleEmail') || null;
export const lastDriveBackup = () => Number(getSetting('driveBackupAt')) || null;

const DRIVE_HINT = 'Lite chưa được cấp quyền Google Drive: ở màn xin quyền của Google cần tick ô "See, edit, create, and delete only the specific Google Drive files you use with this app".';

function errorText(e: unknown): string {
  if (e instanceof NeedSignIn) return 'Cần đăng nhập lại Google trong Cài đặt.';
  if (e instanceof NoDriveAccess) return `${DRIVE_HINT} Đăng nhập lại và tick ô đó.`;
  // Đăng nhập từ v0.7.0 mà không tick ô quyền Drive: token không có quyền drive.file.
  if (e instanceof DriveError && e.status === 403 && /insufficient|scope/i.test(e.message)) return `${DRIVE_HINT} Chạm email để đăng xuất, rồi đăng nhập lại và tick ô đó.`;
  if (e instanceof DriveError) return `Google Drive báo lỗi ${e.status}.`;
  if (e instanceof TypeError) return 'Không kết nối được. Kiểm tra mạng rồi thử lại.';
  return (e as Error).message;
}

type Reason = 'manual' | 'daily' | 'workout';
let queue: Promise<void> = Promise.resolve();

// Chạy lần lượt, không bỏ lần nào: lần sau buổi tập không bị mất khi lần kiểm tra hằng ngày đang chạy.
export function backupToDrive(reason: Reason) {
  queue = queue.then(() => backupOnce(reason)).catch((e) => console.warn(e));
  return queue;
}

// manual: bấm "Sao lưu ngay", luôn tải lên và báo kết quả. Tự sao lưu thì lỗi (mất mạng...) bỏ qua, lần sau thử lại.
async function backupOnce(reason: Reason) {
  if (reason !== 'manual' && !googleEmail()) return;
  try {
    const now = Date.now();
    const backup = makeBackup(dumpTables(), SCHEMA_VERSION, now);
    const hash = await digestStringAsync(CryptoDigestAlgorithm.SHA256, JSON.stringify(backup.tables));
    if (reason !== 'manual') {
      const due = autoBackupDue({
        reason,
        signedIn: !!googleEmail(),
        doneWorkouts: doneWorkoutCount(),
        changed: hash !== getSetting('driveBackupHash'),
        lastAt: lastDriveBackup(),
        now,
      });
      if (!due) return;
    }
    // Ảnh trước, JSON sau: bản JSON trên Drive không nhắc tới ảnh chưa tải lên.
    await syncPhotos();
    await uploadBackup(backupFileName(now), JSON.stringify(backup));
    for (const id of backupsToDelete(await listBackups())) await deleteFile(id);
    setSetting('driveBackupAt', String(now));
    setSetting('driveBackupHash', hash);
    if (reason === 'manual') Alert.alert('Đã sao lưu', `Lúc ${formatBackupAt(now)}, thư mục "Lite backups" trên Google Drive.`);
  } catch (e) {
    if (reason === 'manual') Alert.alert('Không sao lưu được', errorText(e));
  }
}

export async function driveBackupList() {
  try {
    return await listBackups();
  } catch (e) {
    Alert.alert('Không lấy được danh sách bản sao lưu', errorText(e));
    return null;
  }
}

export async function restoreFromDrive(id: string) {
  if (blockedByWorkout()) return;
  try {
    confirmRestore(await downloadBackup(id), downloadMissingPhotos);
  } catch (e) {
    Alert.alert('Không tải được bản sao lưu', errorText(e));
  }
}

// Đăng nhập. Máy chưa có buổi tập nào mà Drive đã có bản sao lưu (máy mới) thì mời khôi phục bản mới nhất.
export async function signInGoogle() {
  try {
    if (!(await signIn())) return;
    if (doneWorkoutCount() > 0) return void backupToDrive('daily');
    const [latest] = await listBackups();
    if (!latest) return;
    Alert.alert('Khôi phục bản sao lưu?', `Máy này chưa có buổi tập nào. Trên Google Drive có bản lúc ${formatBackupAt(Date.parse(latest.createdTime))}.`, [
      { text: 'Không', style: 'cancel' },
      { text: 'Khôi phục', onPress: () => restoreFromDrive(latest.id) },
    ]);
  } catch (e) {
    Alert.alert('Không đăng nhập được', errorText(e));
  }
}

export function confirmSignOut(email: string) {
  Alert.alert('Đăng xuất Google?', `${email}\nApp sẽ ngừng tự sao lưu. Các bản trên Drive vẫn giữ nguyên.`, [
    { text: 'Không', style: 'cancel' },
    { text: 'Đăng xuất', style: 'destructive', onPress: () => signOut().catch((e) => Alert.alert('Không đăng xuất được', errorText(e))) },
  ]);
}

// Ảnh tiến độ: tải lên ảnh mới, xóa trên Drive ảnh đã xóa trên máy (quy tắc ở photoSync).
async function syncPhotos() {
  const plan = photoSync(
    livePhotoNames().map((fileName) => ({ fileName, onDevice: photoFile(fileName).exists })),
    await listPhotos(),
  );
  for (const name of plan.upload) await uploadPhoto(photoFile(name));
  for (const id of plan.remove) await deleteFile(id);
}

// Tiến độ tải ảnh sau khi khôi phục từ Drive; null là không tải.
type Progress = { done: number; total: number } | null;
let progress: Progress = null;
const listeners = new Set<() => void>();
const setProgress = (p: Progress) => {
  progress = p;
  listeners.forEach((l) => l());
};
export const usePhotoDownload = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => progress,
  );

// Tải về ảnh có dòng mà máy chưa có file. Lỗi giữa chừng thì cho thử lại; lần sau chỉ tải ảnh còn thiếu.
export async function downloadMissingPhotos() {
  const missing = livePhotoNames().filter((n) => !photoFile(n).exists);
  if (!missing.length) return;
  setProgress({ done: 0, total: missing.length });
  try {
    const onDrive = new Map((await listPhotos()).map((f) => [f.name, f.id]));
    let absent = 0;
    for (const [i, name] of missing.entries()) {
      const id = onDrive.get(name);
      if (id) await downloadPhoto(id, photoFile(name));
      else absent++;
      setProgress({ done: i + 1, total: missing.length });
    }
    setProgress(null);
    if (absent) Alert.alert('Thiếu ảnh trên Google Drive', `${absent} ảnh tiến độ không có trong thư mục "Lite backups/photos".`);
  } catch (e) {
    setProgress(null);
    Alert.alert('Chưa tải xong ảnh tiến độ', errorText(e), [
      { text: 'Để sau', style: 'cancel' },
      { text: 'Thử lại', onPress: () => void downloadMissingPhotos() },
    ]);
  }
}
