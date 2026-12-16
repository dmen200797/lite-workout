import { accessToken, dropToken } from './google';

// Drive API v3 gọi thẳng bằng fetch. Quyền drive.file: app chỉ thấy thư mục và file do chính nó tạo.
// Thư mục "Lite backups" nằm ở Drive của anh, nhìn thấy được, để Claude đọc qua kết nối Google Drive.

const API = 'https://www.googleapis.com/drive/v3';
const FOLDER = 'Lite backups';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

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
async function folderId(create: boolean): Promise<string | null> {
  const query = `name='${FOLDER}' and mimeType='${FOLDER_MIME}' and trashed=false`;
  const { files } = await (await call(`${API}/files?q=${q(query)}&fields=files(id)&orderBy=createdTime`)).json();
  if (files.length) return files[0].id;
  if (!create) return null;
  const res = await call(`${API}/files?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: FOLDER, mimeType: FOLDER_MIME }),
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

export async function deleteBackup(id: string) {
  await call(`${API}/files/${id}`, { method: 'DELETE' });
}
