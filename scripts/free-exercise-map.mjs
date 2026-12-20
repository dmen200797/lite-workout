// Sinh src/db/freeExerciseImages.ts: mã bài gốc → các hình đã thu nhỏ (Metro cần require tĩnh từng file).
// Chạy sau scripts/free-exercise-images.ps1: node scripts/free-exercise-map.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const source = JSON.parse(readFileSync(new URL('data/free-exercise-db/exercises.json', root), 'utf8'));
const lines = [];
for (const e of source) {
  if (e.category === 'stretching' || !e.images.length) continue;
  for (const img of e.images) if (!existsSync(new URL(`assets/free-exercise-db/${img}`, root))) throw new Error(`thiếu hình ${img}`);
  lines.push(`  '${e.id}': [${e.images.map((img) => `require('../../assets/free-exercise-db/${img}')`).join(', ')}],`);
}
writeFileSync(
  new URL('src/db/freeExerciseImages.ts', root),
  `// Sinh bởi scripts/free-exercise-map.mjs, không sửa tay.\nexport const exerciseImages: Record<string, number[]> = {\n${lines.join('\n')}\n};\n`,
);
console.log(`OK: ${lines.length} bài có hình`);
