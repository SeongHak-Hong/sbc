// 구름 그림 두 장을 화면용 webp로 줄여요. 쓰기: node tex.mjs <작업 폴더> <models 폴더>
import sharp from 'sharp';
import { statSync } from 'node:fs';
const [,, W, OUT] = process.argv;
await sharp(`${W}/puffs.png`).resize({ width: 1024 }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${OUT}/puffs.webp`);
await sharp(`${W}/sea.png`).removeAlpha().greyscale().webp({ quality: 84, effort: 6 }).toFile(`${OUT}/sea.webp`);
for (const f of ['puffs', 'sea']) console.log(f, statSync(`${OUT}/${f}.webp`).size);
