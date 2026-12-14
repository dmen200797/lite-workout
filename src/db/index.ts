import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

const sqlite = openDatabaseSync('lite.db', { enableChangeListener: true });
// WAL: bản ghi vừa lưu vẫn còn khi hệ điều hành đóng app giữa chừng.
sqlite.execSync('PRAGMA journal_mode = WAL;');

export const db = drizzle(sqlite);
