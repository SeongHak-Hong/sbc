// 기도 섬의 그림과 모델 주소. 원본과 만드는 법은 prototypes/prayer-island (blender/, characters/).
// 주소만 모아 두고, 실제로 받는 것은 쓸 때마다 하나씩 (3D 는 world.js 가, 그림은 <img> 가).
import island from './models/island.glb';
import grain from './models/grain.webp';
import horizon from './models/horizon.webp';
import puffs from './models/puffs.webp';
import sea from './models/sea.webp';
import bearGlb from './models/pet-bear.glb';
import catGlb from './models/pet-cat.glb';
import dogGlb from './models/pet-dog.glb';
import foxGlb from './models/pet-fox.glb';
import lambGlb from './models/pet-lamb.glb';
import rabbitGlb from './models/pet-rabbit.glb';
import bear from './models/pets/bear.webp';
import bearFace from './models/pets/bear-face.webp';
import cat from './models/pets/cat.webp';
import catFace from './models/pets/cat-face.webp';
import dog from './models/pets/dog.webp';
import dogFace from './models/pets/dog-face.webp';
import fox from './models/pets/fox.webp';
import foxFace from './models/pets/fox-face.webp';
import lamb from './models/pets/lamb.webp';
import lambFace from './models/pets/lamb-face.webp';
import rabbit from './models/pets/rabbit.webp';
import rabbitFace from './models/pets/rabbit-face.webp';
import flower from './models/pets/gift-flower.webp';
import lamp from './models/pets/gift-lamp.webp';
import tea from './models/pets/gift-tea.webp';

export const SCENE_URL = { island, grain, horizon, puffs, sea };
export const PET_GLB = { bear: bearGlb, cat: catGlb, dog: dogGlb, fox: foxGlb, lamb: lambGlb, rabbit: rabbitGlb };
export const PET_ART = { bear, cat, dog, fox, lamb, rabbit };
export const PET_FACE = { bear: bearFace, cat: catFace, dog: dogFace, fox: foxFace, lamb: lambFace, rabbit: rabbitFace };
export const GIFT_ART = { flower, tea, lamp };
