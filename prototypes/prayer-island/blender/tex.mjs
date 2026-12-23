// 구운 구름(clouds.html 에서 받은 그림들)을 화면용 webp 세 장으로 묶어요. 쓰기: node tex.mjs <작업 폴더> <models 폴더>
import sharp from 'sharp'; import { statSync } from 'node:fs';
const [,, W, OUT] = process.argv;
/** 위 절반은 빛, 아래 절반은 짙기 → 크기를 줄이고, 투명한 자리에도 가까운 빛을 번져 넣어요 (가장자리에 어두운 테가 안 생기게) */
async function read(name, w, h) {
  const src = sharp(`${W}/cloud_${name}.png`).removeAlpha(); const m = await src.metadata(); const H = m.height / 2; const raw = await src.raw().toBuffer(); const f = new Float32Array(m.width * H * 3);
  for (let i = 0, n = m.width * H; i < n; i++) { const a = raw[(i + n) * 3] / 255; f[i * 3] = raw[i * 3] * a; f[i * 3 + 1] = raw[i * 3 + 1] * a; f[i * 3 + 2] = a; } // 짙기를 곱해 둔 빛
  const kx = m.width / w; const ky = H / h; const s = new Float32Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = [0, 0, 0]; let c = 0; for (let v = Math.floor(y * ky); v < (y + 1) * ky; v++) for (let u = Math.floor(x * kx); u < (x + 1) * kx; u++) { const i = (v * m.width + u) * 3; q[0] += f[i]; q[1] += f[i + 1]; q[2] += f[i + 2]; c++; } for (let k = 0; k < 3; k++) s[(y * w + x) * 3 + k] = q[k] / c; }
  const out = Buffer.alloc(w * h * 4); let level = { w, h, d: s }; const pyr = [level]; while (level.w > 2 && level.h > 2) { const p = level; const nw = p.w >> 1; const nh = p.h >> 1; const d = new Float32Array(nw * nh * 3); for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let k = 0; k < 3; k++) d[(y * nw + x) * 3 + k] = (p.d[(y * 2 * p.w + x * 2) * 3 + k] + p.d[(y * 2 * p.w + x * 2 + 1) * 3 + k] + p.d[((y * 2 + 1) * p.w + x * 2) * 3 + k] + p.d[((y * 2 + 1) * p.w + x * 2 + 1) * 3 + k]) / 4; level = { w: nw, h: nh, d }; pyr.push(level); }
  const at = (p, x, y, k) => { const u = Math.max(0, Math.min(p.w - 1.001, x * p.w - .5)); const v = Math.max(0, Math.min(p.h - 1.001, y * p.h - .5)); const i = Math.floor(u); const j = Math.floor(v); const a = u - i; const b = v - j; const g = (q, r) => p.d[(r * p.w + q) * 3 + k]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; const X = (x + .5) / w; const Y = (y + .5) / h; let r = 0; let g = 0; let a = 0; for (const p of pyr) { const t = (1 - a); const pa = at(p, X, Y, 2); r += t * at(p, X, Y, 0); g += t * at(p, X, Y, 1); a += t * pa; if (a > .98) break; } out[o] = Math.round(r / Math.max(a, 1e-4)); out[o + 1] = Math.round(g / Math.max(a, 1e-4)); out[o + 2] = Math.round((out[o] + out[o + 1]) / 2); out[o + 3] = Math.round(s[(y * w + x) * 3 + 2] * 255); }
  return { input: out, raw: { width: w, height: h, channels: 4 } };
}
/** 자리: [이름, 왼쪽, 위, 너비, 높이]. 먼 구름의 자리는 world.js 의 SHEET 와 같아야 해요 */
async function atlas(file, W2, H2, cells, q) { const all = Buffer.alloc(W2 * H2 * 4); for (const [n, x, y, w, h] of cells) { const { input } = await read(n, w, h); for (let v = 0; v < h; v++) input.copy(all, ((y + v) * W2 + x) * 4, v * w * 4, (v + 1) * w * 4); } await sharp(all, { raw: { width: W2, height: H2, channels: 4 } }).webp({ quality: q, alphaQuality: 88, effort: 6, exact: true, smartSubsample: true }).toFile(`${OUT}/${file}.webp`); }
await Promise.all([
  atlas('horizon', 2048, 1296, [['tall1', 0, 0, 1024, 720], ['tall2', 1024, 0, 1024, 720], ['low1', 0, 720, 1024, 288], ['low2', 1024, 720, 1024, 288], ['mid', 0, 1008, 640, 288], ['small', 640, 1008, 512, 288]], 78),
  atlas('puffs', 1024, 512, [['near1', 0, 0, 512, 256], ['near2', 512, 0, 512, 256], ['near3', 0, 256, 512, 256], ['near4', 512, 256, 512, 256]], 80),
  read('sea', 512, 512).then(({ input, raw }) => sharp(input, { raw }).removeAlpha().webp({ quality: 80, effort: 6 }).toFile(`${OUT}/sea.webp`)),
]);
for (const f of ['horizon', 'puffs', 'sea']) console.log(f, statSync(`${OUT}/${f}.webp`).size);
