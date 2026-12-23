// 기도 섬 · 동물: 조각을 맞추고, 걷고, 표정을 바꿔요 (섬 화면과 캐릭터 화면이 함께 써요)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const PETS = ['rabbit', 'bear', 'lamb', 'cat', 'dog', 'fox'];
export const FRIENDS = ['lamb']; // 그림을 보고 새로 빚은 친구. 가까이 보는 조각은 models/pet-<이름>.glb 에 따로 있어서, 고른 동물만 받아요

/** 모델 꺼내기: 압축된 정수 좌표를 그대로 쓰지 않고 실제 크기로 풀어 둬요 */
export async function loadModel(url, onProgress) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url, onProgress); const GEO = {}; const INFO = {};
  gltf.scene.children.slice().forEach((o) => {
    const g = o.geometry; const p = g.attributes.position; const k = o.scale.x; const a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i) * k; a[i * 3 + 1] = p.getY(i) * k; a[i * 3 + 2] = p.getZ(i) * k; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeBoundingSphere(); g.computeBoundingBox();
    GEO[o.name] = g; INFO[o.name] = { ...o.userData, at: o.position.clone() };
  });
  return { GEO, INFO };
}
const got = new Map();
/** 새 친구의 조각을 한 번만 받아 둬요. 못 받으면 null (그때는 멀리 서 있는 가벼운 모양으로 대신해요) */
export function loadFriend(name, base) {
  if (!FRIENDS.includes(name)) return Promise.resolve(null);
  if (!got.has(name)) got.set(name, loadModel(`${base}pet-${name}.glb`).catch((e) => { got.delete(name); console.warn(`${name} 조각을 받지 못했어요`, e); return null; }));
  return got.get(name);
}

// 표정 = 보여 줄 눈과 입
const MOOD = { plain: ['eyeL', 'eyeR', 'mouth'], blink: ['shut', 'mouth'], pray: ['shut', 'smile'], joy: ['joy', 'smile'] };
// 버릇: 눈 깜박임(몇 초마다, 얼마 동안), 기도할 때 팔 [앞으로 드는 각, 안으로 모으는 각, 어깨를 옮기는 양 x·y·z]
const TRAIT = { lamb: { blink: [4.4, .24], pray: [-1.12, .98, .100, 0, .135] } };
const PLAIN = { pray: [-1.05, .45, 0, 0, 0] };

/** 동물 한 마리. island = 섬 파일에서 꺼낸 모양들, own = 그 친구만의 조각 (없으면 섬 파일의 것) */
export function makePet(name, mat, island, own) {
  const { GEO, INFO } = own || island; const pre = own ? '' : `${name}_`; const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); const part = {}; const face = {};
  const put = (k, to, from) => { const m = new THREE.Mesh(GEO[pre + k], mat); m.position.copy(INFO[pre + k].at); if (from) m.position.sub(from); m.castShadow = true; m.receiveShadow = false; to.add(m); return m; };
  if (GEO[`${pre}body`]) {
    ['armL', 'armR', 'body'].forEach((k) => { part[k] = put(k, body); }); ['footL', 'footR'].forEach((k) => { part[k] = put(k, root); });
    const at = INFO[`${pre}head`].at; const head = part.head = new THREE.Group(); head.position.copy(at); body.add(head); put('head', head, at);
    ['eyeL', 'eyeR', 'mouth', 'shut', 'joy', 'smile'].forEach((k) => { if (GEO[pre + k]) { face[k] = put(k, head, at); face[k].castShadow = false; } });
    if (!own) { const s = new THREE.Mesh(island.GEO.scarf, mat); s.castShadow = true; body.add(s); }
  } else { // 조각을 못 받았을 때: 한 덩어리로 서 있어요
    const m = new THREE.Mesh(island.GEO[name], mat); m.castShadow = true; body.add(m); ['armL', 'armR', 'footL', 'footR', 'head', 'body'].forEach((k) => { part[k] = new THREE.Group(); body.add(part[k]); });
  }
  Object.values(part).forEach((o) => { o.userData.p0 = o.position.clone(); });
  const top = new THREE.Box3().setFromObject(root).max.y; const pet = { name, root, body, part, face, top, long: !!own, trait: { ...PLAIN, ...TRAIT[name] }, mood: '' }; setMood(pet, 'plain'); return pet;
}
export function setMood(pet, mood) { if (pet.mood === mood) return; pet.mood = mood; const on = MOOD[mood]; for (const k in pet.face) pet.face[k].visible = on.includes(k); }

const AXIS = [new THREE.Vector3(-.42, .04, .906), new THREE.Vector3(.42, .04, .906)];
/** 둥근 얼굴을 위에서 보면 눈꼬리가 올라가 화난 눈처럼 보여요. 보는 방향만큼 눈을 돌려, 어디서 봐도 그림의 눈매로 보이게 해요. a: 눈이 향한 쪽(카메라 쪽이 0), e: 내려다보는 각, d: 왼눈 1 · 오른눈 -1 */
const lid = (a, e, d) => Math.max(-.6, Math.min(.6, Math.atan((d * .08 * Math.cos(a) - Math.sin(a) * Math.sin(e)) / Math.cos(e)) - d * .117));
/** 한 순간의 자세. el: 카메라가 내려다보는 각(라디안), yaw: 카메라 쪽에서 돌아선 각, walk: 걷는 정도(0~1), ph: 걸음 박자, pray: 두 손 모은 정도(0~1), up: 폴짝 뛰는 중, look: 고개를 들어 이쪽을 보는 정도(0~1), joy: 기쁨, t: 시간(초), still: 움직임 줄이기 */
export function pose(pet, { el = .1, yaw = 0, walk = 0, ph = 0, pray = 0, up = false, look = 0, joy = false, t = 0, still = false }) {
  const w = still ? 0 : walk; const s = Math.sin(ph); const c = Math.cos(ph); const p = pet.part; const idle = still ? 0 : 1 - w; const P = pet.trait.pray;
  pet.body.position.y = Math.abs(s) * .055 * w; pet.body.rotation.z = s * .07 * w; pet.body.rotation.x = .06 * w;
  const nod = pet.long ? -Math.min(.30, el * .55) * look * (1 - pray * .45) : .30 * pray; p.head.position.y = p.head.userData.p0.y + Math.min(0, nod) * .16; // 고개를 든 만큼 머리를 낮춰 턱 밑이 비지 않게 해요
  if (pet.face.eyeL) { const e = Math.max(0, el + nod); const y = yaw + p.head.rotation.y; pet.face.eyeL.quaternion.setFromAxisAngle(AXIS[0], lid(y - .5, e, 1)); pet.face.eyeR.quaternion.setFromAxisAngle(AXIS[1], lid(y + .5, e, -1)); }
  p.head.rotation.set(nod, Math.sin(t * .47) * .16 * idle * (1 - pray), -s * .05 * w + Math.sin(t * .8) * .03 * idle);
  [[p.armL, 1], [p.armR, -1]].forEach(([a, d]) => { const o = a.userData.p0; a.position.set(o.x + d * P[2] * pray, o.y + P[3] * pray, o.z + P[4] * pray); a.rotation.set(d * s * .8 * w + P[0] * pray, 0, d * ((up ? -1.33 : 0) + P[1] * pray)); });
  [[p.footL, 1], [p.footR, -1]].forEach(([f, d]) => { const o = f.userData.p0; f.position.set(o.x, o.y + Math.max(0, d * c) * (pet.long ? .05 : .11) * w, o.z + (pet.long ? 0 : d * s * .13 * w)); f.rotation.x = pet.long ? -d * s * .62 * w : 0; }); // 다리가 긴 친구는 엉덩이에서 흔들고, 짧은 친구는 발을 옮겨요
  const b = pet.trait.blink; setMood(pet, pray > .5 ? 'pray' : joy ? 'joy' : b && !still && (t + 1.7) % b[0] < b[1] ? 'blink' : 'plain');
}
