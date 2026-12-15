// Dựng icon thông báo Android (trắng trên nền trong suốt) từ docs/logo/symbol-mono.svg.
// Chạy: node scripts/render-notification-icon.mjs
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const SIZE = 96; // xxxhdpi của icon 24dp
const SS = 4; // lấy mẫu 4×4 mỗi điểm ảnh để khử răng cưa
const VIEW = { x: 28, y: 15, w: 224 }; // viewBox của logo
const HALF = 10; // nửa độ dày nét (stroke-width 20)

// Các nét của logo, rải điểm dày để đo khoảng cách.
const points = [];
const line = (x1, y1, x2, y2) => {
  for (let t = 0; t <= 1; t += 0.002) points.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
};
const arc = (cx, cy, rx, ry, a1, a2) => {
  for (let t = 0; t <= 1; t += 0.002) {
    const a = a1 + (a2 - a1) * t;
    points.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
};
line(60, 60, 60, 172); // thân chữ L
arc(108, 172, 48, 48, Math.PI, Math.PI / 2); // góc bo của chữ L
line(108, 220, 232, 220); // chân chữ L
arc(158, 174, 60, 58, Math.PI, 2 * Math.PI); // bắp tay

const inRoundRect = (x, y) => {
  const [l, t, r, b, rad] = [38, 24, 110, 80, 20];
  if (x < l || x > r || y < t || y > b) return false;
  const cx = Math.min(Math.max(x, l + rad), r - rad);
  const cy = Math.min(Math.max(y, t + rad), b - rad);
  return (x - cx) ** 2 + (y - cy) ** 2 <= rad * rad;
};
const onStroke = (x, y) => points.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 <= HALF * HALF);

const rows = [];
for (let py = 0; py < SIZE; py++) {
  const row = Buffer.alloc(1 + SIZE * 4);
  for (let px = 0; px < SIZE; px++) {
    let hit = 0;
    for (let sy = 0; sy < SS; sy++)
      for (let sx = 0; sx < SS; sx++) {
        const x = VIEW.x + ((px + (sx + 0.5) / SS) / SIZE) * VIEW.w;
        const y = VIEW.y + ((py + (sy + 0.5) / SS) / SIZE) * VIEW.w;
        if (inRoundRect(x, y) || onStroke(x, y)) hit++;
      }
    row.set([255, 255, 255, Math.round((hit / (SS * SS)) * 255)], 1 + px * 4);
  }
  rows.push(row);
}

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header.set([8, 6, 0, 0, 0], 8); // 8 bit, RGBA
writeFileSync(
  new URL('../assets/notification-icon.png', import.meta.url),
  Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]),
);
