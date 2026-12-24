// 풀결과 돌결 그림(이어 붙는 512 칸)을 그려요. 쓰기: node grain.mjs <models 폴더>
// 빨강 = 빛 받은 풀끝, 초록 = 그늘진 풀포기, 파랑 = 넓은 얼룩 (풀밭의 옅은 빛깔 차이와 돌의 손칠 자국). 칠하는 일은 toy.js 가 해요
import { statSync } from 'node:fs';
import sharp from 'sharp';
const [,, OUT] = process.argv; const S = 512;
let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const between = (a, b) => a + (b - a) * R();

// 화면에서는 그림의 아래쪽이 위로 가요. 그래서 풀끝을 아래로 그려요
const blade = (x, y, l, w, deg, o) => { const a = (deg + 90) * Math.PI / 180; const c = Math.cos(a); const n = Math.sin(a); const p = (u, v) => `${(x + c * u - n * v).toFixed(1)} ${(y + n * u + c * v).toFixed(1)}`; return `<path d="M${p(0, -w * .36)}Q${p(l * .55, -w * .72)} ${p(l, 0)}Q${p(l * .55, w * .72)} ${p(0, w * .36)}Z" opacity="${o.toFixed(2)}"/>`; };
const tuft = (k) => { const n = R() < .35 ? 2 : 3; let t = ''; for (let i = 0; i < n; i++) { const f = i - (n - 1) / 2; t += blade(f * 6 * k, Math.abs(f) * -2, between(17, 25) * k * (f ? .84 : 1), between(6.5, 8.5) * k, -f * between(17, 26) + between(-6, 6), between(.62, 1)); } return t; };
/** 풀포기를 고르게 흩어요. step: 간격, keep: 그 자리에 심을 확률, size: 크기. 가장자리를 넘은 포기는 반대쪽에도 그려서 이어 붙여도 티가 안 나요 */
const field = (step, keep, size) => {
  const n = Math.round(S / step); let t = '';
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (R() > keep) continue;
    const x = (i + .5 * (j % 2) + between(.1, .9)) * S / n; const y = (j + between(.1, .9)) * S / n; const g = tuft(size * between(.8, 1.2));
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const X = x + dx; const Y = y + dy; if (X > -40 && X < S + 40 && Y > -40 && Y < S + 40) t += `<g transform="translate(${X.toFixed(1)} ${Y.toFixed(1)})">${g}</g>`; }
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect width="${S}" height="${S}" fill="#000"/><g fill="#fff">${t}</g></svg>`);
};
const read = (svg, blur) => sharp(svg).blur(blur).greyscale().raw().toBuffer();
const light = await read(field(34, .62, 1.0), .7); const dark = await read(field(38, .60, 1.12), .9);

// 넓은 얼룩: 이어 붙는 물결 열넷을 겹쳐요
const waves = Array.from({ length: 14 }, () => [Math.round(between(1, 4)) * (R() < .5 ? -1 : 1), Math.round(between(1, 4)) * (R() < .5 ? -1 : 1), between(0, 6.28), between(.4, 1)]);
const f = new Float32Array(S * S); let lo = 9; let hi = -9;
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (const [p, q, h, m] of waves) v += m * Math.sin((x * p + y * q) / S * 6.28318 + h); f[y * S + x] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
const rgb = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i++) { rgb[i * 3] = light[i]; rgb[i * 3 + 1] = Math.max(0, dark[i] - light[i] * .8); rgb[i * 3 + 2] = Math.round((f[i] - lo) / (hi - lo) * 255); }
await sharp(rgb, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 78, smartSubsample: true }).toFile(`${OUT}/grain.webp`); console.log('grain', statSync(`${OUT}/grain.webp`).size);
