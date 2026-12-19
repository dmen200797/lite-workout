import { File, Paths, UploadType } from 'expo-file-system';

import { accessToken, dropToken } from './google';

// Drive API v3 gọi thẳng bằng fetch. Quyền drive.file: app chỉ thấy thư mục và file do chính nó tạo.
// Thư mục "Lite backups" nằm ở Drive của anh, nhìn thấy được, để Claude đọc qua kết nối Google Drive.

const API = 'https://www.googleapis.com/drive/v3';
const FOLDER = 'Lite backups';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const PHOTO_FOLDER = 'photos';

export type DriveFile = { id: string; name: string; createdTime: string };

export class DriveError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const token = await accessToken();
    const res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
    if (res.status === 401 && attempt === 0) {
      await dropToken(token);
      continue;
    }
    if (!res.ok) throw new DriveError(res.status, await res.text());
    return res;
  }
}

const q = (s: string) => encodeURIComponent(s);

// Tìm lại thư mục mỗi lần thay vì nhớ id, vì anh có thể xóa hoặc đổi chỗ thư mục trên Drive.
// Không có parent: thư mục "Lite backups"; có parent: thư mục con "photos" bên trong.
async function folderId(create: boolean, parent?: string): Promise<string | null> {
  const name = parent ? PHOTO_FOLDER : FOLDER;
  const query = `name='${name}' and mimeType='${FOLDER_MIME}' and trashed=false${parent ? ` and '${parent}' in parents` : ''}`;
  const { files } = await (await call(`${API}/files?q=${q(query)}&fields=files(id)&orderBy=createdTime`)).json();
  if (files.length) return files[0].id;
  if (!create) return null;
  const res = await call(`${API}/files?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, mimeType: FOLDER_MIME, ...(parent ? { parents: [parent] } : {}) }),
  });
  return (await res.json()).id;
}

export async function listBackups(): Promise<DriveFile[]> {
  const folder = await folderId(false);
  if (!folder) return [];
  const query = `'${folder}' in parents and trashed=false and mimeType='application/json'`;
  const res = await call(`${API}/files?q=${q(query)}&orderBy=createdTime%20desc&pageSize=100&fields=files(id,name,createdTime)`);
  return (await res.json()).files;
}

export async function uploadBackup(name: string, text: string) {
  const folder = await folderId(true);
  const boundary = 'lite-backup-boundary';
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
    JSON.stringify({ name, parents: [folder], mimeType: 'application/json' }) +
    `\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${boundary}--`;
  await call('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
}

export async function downloadBackup(id: string): Promise<string> {
  return (await call(`${API}/files/${id}?alt=media`)).text();
}

// Xóa một file do app tạo (bản sao lưu cũ hoặc ảnh).
export async function deleteFile(id: string) {
  await call(`${API}/files/${id}`, { method: 'DELETE' });
}

// Ảnh tiến độ trong "Lite backups/photos", mỗi ảnh một file tên <uuid>.jpg như trên máy.

async function photoFolderId(create: boolean): Promise<string | null> {
  const parent = await folderId(create);
  return parent && folderId(create, parent);
}

export async function listPhotos(): Promise<{ id: string; name: string }[]> {
  const folder = await photoFolderId(false);
  if (!folder) return [];
  const query = `'${folder}' in parents and trashed=false`;
  const files: { id: string; name: string }[] = [];
  let page = '';
  do {
    const res = await (await call(`${API}/files?q=${q(query)}&pageSize=1000&fields=nextPageToken,files(id,name)${page ? `&pageToken=${page}` : ''}`)).json();
    files.push(...res.files);
    page = res.nextPageToken ?? '';
  } while (page);
  return files;
}

// Tải lên kiểu resumable: gửi tên và thư mục trước, rồi đẩy nội dung file thẳng từ native (fetch của React Native không gửi được file nhị phân).
export async function uploadPhoto(file: File) {
  const folder = await photoFolderId(true);
  const res = await call('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'image/jpeg' },
    body: JSON.stringify({ name: file.name, parents: [folder] }),
  });
  const session = res.headers.get('Location');
  if (!session) throw new DriveError(res.status, 'Drive không trả địa chỉ tải lên.');
  const up = await file.upload(session, { httpMethod: 'PUT', uploadType: UploadType.BINARY_CONTENT, headers: { 'Content-Type': 'image/jpeg' } });
  if (up.status >= 300) throw new DriveError(up.status, up.body);
}

// Tải về file tạm rồi mới chuyển vào chỗ: mất mạng giữa chừng không để lại ảnh hỏng.
export async function downloadPhoto(id: string, dest: File) {
  const temp = new File(Paths.cache, dest.name);
  if (temp.exists) temp.delete();
  for (let attempt = 0; ; attempt++) {
    const token = await accessToken();
    try {
      await File.downloadFileAsync(`${API}/files/${id}?alt=media`, temp, { headers: { Authorization: `Bearer ${token}` } });
      break;
    } catch (e) {
      if (attempt === 0 && /401/.test((e as Error).message)) {
        await dropToken(token);
        continue;
      }
      throw e;
    }
  }
  await temp.move(dest);
}
