// Dựng ảnh trực giao mặt trước/sau từ muscles.glb, kèm mặt nạ cho từng nhóm cơ.
// Chạy: node scripts/render-muscles.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const glb = readFileSync(new URL('../assets/muscles/muscles.glb', import.meta.url));
const jsonLen = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLen));
const bin = glb.subarray(20 + jsonLen + 8);

const read = (i) => {
  const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC3: 3 }[a.type];
  const [size, get] = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'], 5120: [1, 'readInt8'], 5122: [2, 'readInt16LE'] }[a.componentType];
  const stride = v.byteStride || size * n, off = (v.byteOffset || 0) + (a.byteOffset || 0), out = [];
  const div = a.normalized ? { 5120: 127, 5122: 32767, 5121: 255, 5123: 65535 }[a.componentType] : 1;
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out.push(bin[get](off + k * stride + c * size) / div);
  return out;
};

const groups = {
  chest: ['pec_major_upper', 'pec_major_lower'], shoulders: ['anterior_delt', 'lateral_delt', 'posterior_delt'],
  biceps: ['biceps', 'brachialis'], triceps: ['triceps_lateral', 'triceps_long', 'triceps_medial'],
  forearms: ['brachioradialis', 'forearm_flexors', 'forearm_extensors'],
  abs: ['rectus_abdominis', 'obliques', 'transverse_abdominis', 'serratus_anterior'],
  back: ['upper_lats', 'lower_lats', 'teres_major', 'rhomboids', 'rotator_cuff'], traps: ['upper_traps', 'mid_traps', 'lower_traps'],
  lowerBack: ['erector_spinae'], quads: ['vastus_group', 'rectus_femoris'], hamstrings: ['medial_hamstrings', 'lateral_hamstrings'],
  glutes: ['glute_max'], abductors: ['glute_med'], adductors: ['adductors'], calves: ['gastrocnemius', 'soleus'],
};
const keys = Object.keys(groups);
const groupOf = (name) => keys.findIndex((k) => groups[k].includes(name)) + 1;
const tone = (name) => (name === 'context_tendon' ? 1.06 : name === 'context_bone' ? 1.02 : name === 'context_skin' || name === 'body_context' ? 0.95 : 0.93);

// gom tam giác theo tọa độ thế giới
const tris = [];
const mul = (a, b) => { const r = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) r[c * 4 + row] += a[k * 4 + row] * b[c * 4 + k]; return r; };
const local = (n) => {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
};
const walk = (i, parent, owner) => {
  const n = gltf.nodes[i], m = mul(parent, local(n));
  const name = owner || n.name;
  if (n.mesh !== undefined) for (const p of gltf.meshes[n.mesh].primitives) {
    const pos = read(p.attributes.POSITION), nor = read(p.attributes.NORMAL), idx = p.indices === undefined ? [...Array(pos.length / 3).keys()] : read(p.indices);
    const vert = (k) => { const a = pos.slice(k * 3, k * 3 + 3), b = nor.slice(k * 3, k * 3 + 3); const t = (v, w) => [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * w); const nn = t(b, 0), l = Math.hypot(...nn) || 1; return { p: t(a, 1), n: nn.map((v) => v / l) }; };
    for (let k = 0; k < idx.length; k += 3) tris.push({ v: [vert(idx[k]), vert(idx[k + 1]), vert(idx[k + 2])], g: groupOf(name), tone: tone(name), name });
  }
  for (const c of n.children || []) walk(c, m, name);
};
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
for (const root of gltf.scenes[gltf.scene || 0].nodes) walk(root, identity);

const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
for (const t of tris) for (const v of t.v) for (let c = 0; c < 3; c++) { min[c] = Math.min(min[c], v.p[c]); max[c] = Math.max(max[c], v.p[c]); }
// mặt trước là phía có cơ ngực
const avgZ = (names) => { const s = tris.filter((t) => names.includes(t.name)); return s.reduce((a, t) => a + t.v[0].p[2], 0) / s.length; };
const frontSign = avgZ(groups.chest) > avgZ(groups.lowerBack) ? 1 : -1;

const W = 400, H = 880, S = 3, w = W * S, h = H * S;
const scale = Math.min((w * 0.98) / (max[0] - min[0]), (h * 0.98) / (max[1] - min[1]));
const cx = (min[0] + max[0]) / 2, cy = (min[1] + max[1]) / 2;

const png = (name, width, height, channels, data) => {
  const raw = Buffer.alloc((width * channels + 1) * height);
  for (let y = 0; y < height; y++) data.copy(raw, y * (width * channels + 1) + 1, y * width * channels, (y + 1) * width * channels);
  const chunk = (type, body) => { const b = Buffer.concat([Buffer.from(type), body]); const len = Buffer.alloc(4), crc = Buffer.alloc(4); len.writeUInt32BE(body.length); crc.writeUInt32BE(crc32(b)); return Buffer.concat([len, b, crc]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = { 1: 0, 2: 4, 4: 6 }[channels];
  const file = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  writeFileSync(new URL(name, import.meta.url), file);
  return file.length;
};

for (const [view, side] of [['front', frontSign], ['back', -frontSign]]) {
  const depth = new Float32Array(w * h).fill(-1e9), shade = new Float32Array(w * h), id = new Uint8Array(w * h), hit = new Uint8Array(w * h);
  const light = [-0.35, 0.45, 0.82];
  for (const t of tris) {
    const [a, b, c] = t.v.map((v) => ({ x: w / 2 + (v.p[0] - cx) * scale * side, y: h / 2 - (v.p[1] - cy) * scale, z: v.p[2] * side, n: [v.n[0] * side, v.n[1], v.n[2] * side] }));
    const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (!area) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y))); y <= Math.min(h - 1, Math.ceil(Math.max(a.y, b.y, c.y))); y++)
      for (let x = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x))); x <= Math.min(w - 1, Math.ceil(Math.max(a.x, b.x, c.x))); x++) {
        const px = x + 0.5, py = y + 0.5;
        const u = ((b.x - px) * (c.y - py) - (b.y - py) * (c.x - px)) / area;
        const v = ((c.x - px) * (a.y - py) - (c.y - py) * (a.x - px)) / area;
        const q = 1 - u - v;
        if (u < 0 || v < 0 || q < 0) continue;
        const z = u * a.z + v * b.z + q * c.z, i = y * w + x;
        if (z <= depth[i]) continue;
        const n = [0, 1, 2].map((k) => u * a.n[k] + v * b.n[k] + q * c.n[k]), l = (Math.hypot(...n) || 1) * (n[2] < 0 ? -1 : 1); // một số pháp tuyến của atlas bị lật
        const facing = n[2] / l, diffuse = Math.max(0, (n[0] * light[0] + n[1] * light[1] + n[2] * light[2]) / l);
        const spec = Math.pow(diffuse, 24) * 0.18;
        depth[i] = z; id[i] = t.g; hit[i] = 1;
        shade[i] = Math.min(1, t.tone * (0.3 + 0.5 * diffuse + 0.25 * facing) + spec);
      }
  }
  // đường rãnh: tối đi ở chỗ lõm và ranh giới giữa các cơ
  const unit = (max[1] - min[1]) / 100, r = 3 * S;
  for (let y = r; y < h - r; y++) for (let x = r; x < w - r; x++) {
    const i = y * w + x;
    if (!hit[i]) continue;
    let occ = 0;
    for (const j of [i - r, i + r, i - r * w, i + r * w, i - r * w - r, i - r * w + r, i + r * w - r, i + r * w + r]) if (hit[j]) occ += Math.min(1, Math.max(0, (depth[j] - depth[i]) / unit));
    shade[i] *= 1 - Math.min(0.45, (occ / 8) * 0.9);
  }
  // App không có chế độ hòa trộn multiply nên dựng thêm: body (bóng trắng, tô màu da bằng tintColor), mặt nạ nhóm cơ dạng trắng + alpha,
  // shade (đen, alpha = 1 - độ sáng) phủ lên trên cùng; chồng ba lớp này cho kết quả bằng multiply.
  const rgba = Buffer.alloc(W * H * 4), masks = keys.map(() => Buffer.alloc(W * H * 2)), body = Buffer.alloc(W * H * 2), shadeImg = Buffer.alloc(W * H * 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let sum = 0, n = 0; const cover = new Array(keys.length + 1).fill(0);
    for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) { const i = (y * S + dy) * w + x * S + dx; if (hit[i]) { sum += shade[i]; n++; cover[id[i]]++; } }
    const o = (y * W + x) * 4, g = n ? sum / n : 0;
    rgba[o] = Math.round(g * 232); rgba[o + 1] = Math.round(g * 236); rgba[o + 2] = Math.round(g * 246); rgba[o + 3] = Math.round((n / (S * S)) * 255);
    const p = (y * W + x) * 2, alpha = n / (S * S);
    body[p] = 255; body[p + 1] = Math.round(alpha * 255);
    shadeImg[p] = 0; shadeImg[p + 1] = Math.round(alpha * (1 - g) * 255);
    for (let k = 0; k < keys.length; k++) { masks[k][p] = 255; masks[k][p + 1] = Math.round((cover[k + 1] / (S * S)) * 255); }
  }
  let total = png(`../assets/muscles/${view}.png`, W, H, 4, rgba) + png(`../assets/muscles/${view}-body.png`, W, H, 2, body) + png(`../assets/muscles/${view}-shade.png`, W, H, 2, shadeImg);
  const used = [];
  keys.forEach((k, i) => { if (masks[i].reduce((a, v, j) => a + (j % 2 === 1 && v > 127), 0) > 150) { total += png(`../assets/muscles/${view}-${k}.png`, W, H, 2, masks[i]); used.push(k); } });
  console.log(view, used.join(','), Math.round(total / 1024) + ' KB');
}
