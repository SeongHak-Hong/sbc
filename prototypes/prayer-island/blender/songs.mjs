// songs.py 가 찍은 오르골 그림을 화면용 webp로 줄여요. 쓰기: node songs.mjs <작업 폴더> <models/songs 폴더>
import sharp from 'sharp'; import { statSync } from 'node:fs';
const [W, OUT] = process.argv.slice(2); let sum = 0;
for (const k of ['all', 'hour', 'world', 'love', 'friend']) { const f = `${OUT}/${k}.webp`; await sharp(`${W}/song_${k}.png`).resize(168).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(f); console.log(k, statSync(f).size); sum += statSync(f).size; }
console.log('모두', sum);
