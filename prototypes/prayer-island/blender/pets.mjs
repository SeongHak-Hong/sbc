// 블렌더로 찍은 동물·선물 그림을 화면용 webp로 줄여요. 쓰기: node pets.mjs <작업 폴더> <models/pets 폴더>
import sharp from 'sharp';
import { existsSync, statSync } from 'node:fs';
const [,, W, OUT] = process.argv; const pets = ['rabbit', 'bear', 'lamb', 'cat', 'dog', 'fox']; let sum = 0;
for (const k of [...pets, 'gift-flower', 'gift-tea', 'gift-lamp', ...pets.map((p) => `${p}-face`)]) {
  if (!existsSync(`${W}/pet_${k}.png`)) continue; const f = `${OUT}/${k}.webp`; const small = k.startsWith('gift') || k.endsWith('face');
  await sharp(`${W}/pet_${k}.png`).resize(small ? 144 : 252).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(f); sum += statSync(f).size;
}
console.log('pets', sum);
