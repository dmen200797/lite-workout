/// <reference types="node" />
import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

// Chỉ dùng trong test: chạy store.ts thật trên node:sqlite (trong bộ nhớ) thay cho expo-sqlite.
// Gọi trước khi import store.ts, và import bằng `await import`.

const stubs: Record<string, string> = {
  'expo-sqlite': 'export const openDatabaseSync = () => globalThis.testSqlite; export const addDatabaseChangeListener = () => ({ remove() {} });',
  'expo-router': 'export const useNavigation = () => {};',
  './notify': 'export const syncWorkoutNotifications = () => {};',
  '../db/seed': 'export const seed = () => {};',
};

export function openTestDb(): DatabaseSync {
  const raw = new DatabaseSync(':memory:');
  const dir = new URL('../../drizzle/', import.meta.url);
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) raw.exec(readFileSync(new URL(f, dir), 'utf8'));

  // Phần API của expo-sqlite mà Drizzle gọi tới.
  const testSqlite = {
    execSync: (sql: string) => raw.exec(sql),
    prepareSync(sql: string) {
      const stmt = raw.prepare(sql);
      return {
        executeSync(params: never[]) {
          if (stmt.columns().length) return { getAllSync: () => stmt.all(...params), getFirstSync: () => stmt.get(...params) };
          const { changes, lastInsertRowid } = stmt.run(...params);
          return { changes, lastInsertRowId: lastInsertRowid };
        },
        executeForRawResultSync(params: never[]) {
          stmt.setReturnArrays(true);
          return { getAllSync: () => stmt.all(...params) };
        },
      };
    },
  };
  Object.assign(globalThis, { testSqlite, require: () => ({ randomUUID }) });

  registerHooks({
    resolve(specifier, context, next) {
      if (specifier in stubs) return { url: `data:text/javascript,${encodeURIComponent(stubs[specifier])}`, shortCircuit: true };
      // Metro cho import không đuôi, Node thì không.
      if (specifier.startsWith('.') && context.parentURL?.startsWith('file:') && !context.parentURL.includes('node_modules')) {
        for (const end of ['.ts', '/index.ts']) {
          const url = new URL(specifier + end, context.parentURL);
          if (existsSync(fileURLToPath(url))) return next(url.href, context);
        }
      }
      return next(specifier, context);
    },
    load(url, context, next) {
      if (url.endsWith('.json')) return { format: 'module', source: `export default ${readFileSync(fileURLToPath(url), 'utf8')}`, shortCircuit: true };
      return next(url, context);
    },
  });
  return raw;
}

// n buổi giả, 3 ngày một buổi tính lùi từ now: 6 bài mỗi buổi trong 30 bài, 4 set mỗi bài, tạ tăng dần.
export function fillWorkouts(raw: DatabaseSync, n: number, now: number) {
  const insert = (table: string, row: Record<string, string | number | null>) => {
    const r: Record<string, string | number | null> = { created_at: 0, updated_at: 0, ...row };
    const keys = Object.keys(r);
    raw.prepare(`insert into ${table} (${keys.join()}) values (${keys.map(() => '?').join()})`).run(...Object.values(r));
  };
  raw.exec('begin');
  for (let e = 0; e < 30; e++) insert('exercises', { id: `e${e}`, name: `Bài ${e}`, primary_muscle: 'chest', secondary_muscles: '["triceps"]', equipment: 'barbell', type: 'weightReps', source: 'builtin' });
  for (let w = 0; w < n; w++) {
    const at = now - (n - w) * 3 * 86_400_000;
    insert('workouts', { id: `w${w}`, name: `Buổi ${w}`, started_at: at, ended_at: at + 3_600_000, status: 'done' });
    for (let i = 0; i < 6; i++) {
      insert('workout_exercises', { id: `w${w}i${i}`, workout_id: `w${w}`, exercise_id: `e${(w * 6 + i) % 30}`, position: i });
      for (let s = 0; s < 4; s++) insert('sets', { id: `w${w}i${i}s${s}`, workout_exercise_id: `w${w}i${i}`, position: s, weight_kg: 40 + ((w * 7) % 13) + Math.floor(w / 50), reps: 5 + ((w + s) % 6), completed: 1 });
    }
  }
  raw.exec('commit');
}
