// menu.py 가 찍은 단추 그림을 화면용 webp로 줄여요. 쓰기: node menu.mjs <작업 폴더> <models/menu 폴더>
import sharp from 'sharp'; import { mkdirSync, statSync } from 'node:fs';
const [W, OUT] = process.argv.slice(2); let sum = 0; mkdirSync(OUT, { recursive: true });
for (const k of ['song', 'list', 'isle', 'ask', 'mine']) { const f = `${OUT}/${k}.webp`; await sharp(`${W}/menu_${k}.png`).resize(132).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(f); console.log(k, statSync(f).size); sum += statSync(f).size; }
console.log('모두', sum);
