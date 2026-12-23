// 하늘 마을 그림 묶기: 마을 한 장 + 작은 섬 둘을 한 그림에 모으고, 윤곽을 따라 번지는 옅은 빛을 깔아요 (동그란 빛은 쓰지 않아요)
// 쓰기: node heaven.mjs <작업 폴더(town-day.png, town-eve.png, islets-day.png, islets-eve.png)> <models 폴더>
import sharp from 'sharp';
import { statSync } from 'node:fs';
const [,, W, OUT] = process.argv;
export const SHEET = { w: 1120, h: 1090, town: { left: 190, top: 10, width: 1120, height: 890 }, cell: 190 };
const box = async (file, left, width) => { // 투명하지 않은 부분의 네모
  const { data, info } = await sharp(file).extract({ left, top: 0, width, height: (await sharp(file).metadata()).height }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = 1e9; let y0 = 1e9; let x1 = 0; let y1 = 0; for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { left: left + x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
};
for (const [m, glow, k] of [['day', '#FFFDF7', .62], ['eve', '#FFE2C4', .50]]) {
  const T = SHEET.town; const town = await sharp(`${W}/town-${m}.png`).extract(T).png().toBuffer();
  // 윤곽을 넓게 흐린 빛: 가장자리에서는 0이 되게
  const a = await sharp(town).extractChannel(3).blur(34).raw().toBuffer(); const c = glow.match(/\w\w/g).map((h) => parseInt(h, 16)); const g = Buffer.alloc(T.width * T.height * 4);
  for (let y = 0; y < T.height; y++) for (let x = 0; x < T.width; x++) { const i = y * T.width + x; const e = Math.min(1, x / 60, (T.width - 1 - x) / 60, y / 60); const v = a[i] / 255; g[i * 4] = c[0]; g[i * 4 + 1] = c[1]; g[i * 4 + 2] = c[2]; g[i * 4 + 3] = Math.round(255 * k * v * e * e * (3 - 2 * e)); }
  const glowPng = await sharp(g, { raw: { width: T.width, height: T.height, channels: 4 } }).png().toBuffer();
  const parts = [{ input: glowPng, left: 0, top: 0 }, { input: town, left: 0, top: 0 }]; const isl = `${W}/islets-${m}.png`; const w = (await sharp(isl).metadata()).width; let i = 0;
  for (const [l, ww] of [[0, w >> 1], [w >> 1, w - (w >> 1)]]) { const b = await box(isl, l, ww); const s = Math.min(1, (SHEET.cell - 16) / Math.max(b.width, b.height)); const p = await sharp(isl).extract(b).resize({ width: Math.round(b.width * s) }).png().toBuffer({ resolveWithObject: true }); parts.push({ input: p.data, left: Math.round(SHEET.cell * i + (SHEET.cell - p.info.width) / 2), top: Math.round(T.height + 10 + (SHEET.cell - p.info.height) / 2) }); i += 1; }
  await sharp({ create: { width: SHEET.w, height: SHEET.h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(parts).webp({ quality: 84, alphaQuality: 86, effort: 6, smartSubsample: true }).toFile(`${OUT}/heaven-${m}.webp`);
  console.log(m, statSync(`${OUT}/heaven-${m}.webp`).size);
}
