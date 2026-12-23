// 기도 섬 · 동물: 조각을 맞추고, 걷고, 표정을 바꿔요 (섬 화면과 캐릭터 화면이 함께 써요)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const PETS = ['lamb', 'bear', 'rabbit', 'cat', 'dog', 'fox']; // 그림을 보고 빚은 친구들. 가까이 보는 조각은 models/pet-<이름>.glb 에 따로 있어서, 고른 동물만 받아요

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
/** 친구의 조각을 한 번만 받아 둬요. 못 받으면 null (그때는 멀리 서 있는 가벼운 모양으로 대신해요) */
export function loadFriend(name, base) {
  if (!got.has(name)) got.set(name, loadModel(`${base}pet-${name}.glb`).catch((e) => { got.delete(name); console.warn(`${name} 조각을 받지 못했어요`, e); return null; }));
  return got.get(name);
}

// 표정 = 보여 줄 눈과 입
const MOOD = { plain: ['eyeL', 'eyeR', 'browL', 'browR', 'mouth'], blink: ['shut', 'browL', 'browR', 'mouth'], pray: ['shut', 'smile'], joy: ['joy', 'smile'] };
// 버릇: blink 눈 깜박임(몇 초마다, 얼마 동안), pray 기도할 때 팔 [앞으로 드는 각, 안으로 모으는 각, 어깨를 옮기는 양 x·y·z]
//       eye·brow 눈매 [어디서 봐도 보일 기울기, 모델에 들어 있는 기울기] (바깥이 처지면 +, 치켜 올라가면 -)
const TRAIT = {
  lamb: { blink: [4.4, .24], pray: [-1.12, .98, .100, 0, .135], eye: [.08, .117] },
  bear: { blink: [5.8, .20], pray: [-1.12, .80, .06, 0, .10], eye: [0, 0] },
  rabbit: { blink: [3.1, .15], pray: [-1.12, 1.02, .04, 0, .08] },
  cat: { blink: [6.6, .28], pray: [-1.12, .52, .04, 0, .08], eye: [-.12, -.122] },
  dog: { pray: [-1.12, .80, .04, 0, .08] },
  fox: { blink: [3.9, .18], pray: [-1.12, .80, .04, 0, .08], brow: [.45, .423] },
};

/** 동물 한 마리. own = 그 친구의 조각들, whole = 조각을 못 받았을 때 대신 세울 가벼운 한 덩어리 */
export function makePet(name, mat, whole, own) {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); const part = {}; const face = {}; const { GEO, INFO } = own || {};
  const put = (k, to, from) => { const m = new THREE.Mesh(GEO[k], mat); m.position.copy(INFO[k].at); if (from) m.position.sub(from); m.castShadow = true; to.add(m); return m; };
  if (own) {
    ['armL', 'armR', 'body'].forEach((k) => { part[k] = put(k, body); }); ['footL', 'footR'].forEach((k) => { part[k] = put(k, root); });
    const { at } = INFO.head; const head = part.head = new THREE.Group(); head.position.copy(at); body.add(head); put('head', head, at);
    ['eyeL', 'eyeR', 'browL', 'browR', 'mouth', 'shut', 'joy', 'smile'].forEach((k) => { if (GEO[k]) { face[k] = put(k, head, at); face[k].castShadow = false; } });
  } else { const m = new THREE.Mesh(whole, mat); m.castShadow = true; body.add(m); ['armL', 'armR', 'footL', 'footR', 'head', 'body'].forEach((k) => { part[k] = new THREE.Group(); body.add(part[k]); }); }
  Object.values(part).forEach((o) => { o.userData.p0 = o.position.clone(); });
  const top = new THREE.Box3().setFromObject(root).max.y; const trait = TRAIT[name];
  const eyes = ['eyeL', 'eyeR', 'browL', 'browR'].filter((k) => face[k] && INFO[k].n && trait[k.slice(0, -1)]).map((k) => { const n = new THREE.Vector3(...INFO[k].n); return { o: face[k], n, az: Math.atan2(n.x, n.z), d: k.endsWith('L') ? 1 : -1, s: trait[k.slice(0, -1)] }; });
  const pet = { name, root, body, part, face, eyes, top, trait, mood: '' }; setMood(pet, 'plain'); return pet;
}
export function setMood(pet, mood) { if (pet.mood === mood) return; pet.mood = mood; const on = MOOD[mood]; for (const k in pet.face) pet.face[k].visible = on.includes(k); }

/** 둥근 얼굴을 위에서 보면 눈꼬리가 올라가 화난 눈처럼 보여요. 보는 방향만큼 눈을 돌려, 어디서 봐도 그림의 눈매로 보이게 해요. a: 눈이 향한 쪽(카메라 쪽이 0), e: 내려다보는 각, d: 왼눈 1 · 오른눈 -1, s: 눈매 */
const lid = (a, e, d, s) => Math.max(-.6, Math.min(.6, Math.atan((d * s[0] * Math.cos(a) - Math.sin(a) * Math.sin(e)) / Math.cos(e)) - d * s[1]));
/** 한 순간의 자세. el: 카메라가 내려다보는 각(라디안), yaw: 카메라 쪽에서 돌아선 각, walk: 걷는 정도(0~1), ph: 걸음 박자, pray: 두 손 모은 정도(0~1), up: 폴짝 뛰는 중, look: 고개를 들어 이쪽을 보는 정도(0~1), joy: 기쁨, t: 시간(초), still: 움직임 줄이기 */
export function pose(pet, { el = .1, yaw = 0, walk = 0, ph = 0, pray = 0, up = false, look = 0, joy = false, t = 0, still = false }) {
  const w = still ? 0 : walk; const s = Math.sin(ph); const c = Math.cos(ph); const p = pet.part; const idle = still ? 0 : 1 - w; const P = pet.trait.pray;
  pet.body.position.y = Math.abs(s) * .055 * w; pet.body.rotation.z = s * .07 * w; pet.body.rotation.x = .06 * w;
  const nod = -Math.min(.30, el * .55) * look * (1 - pray * .45); p.head.position.y = p.head.userData.p0.y + nod * .16; // 고개를 든 만큼 머리를 낮춰 턱 밑이 비지 않게 해요
  { const e = Math.max(0, el + nod); const y = yaw + p.head.rotation.y; pet.eyes.forEach((q) => q.o.quaternion.setFromAxisAngle(q.n, lid(y + q.az, e, q.d, q.s))); }
  p.head.rotation.set(nod, Math.sin(t * .47) * .16 * idle * (1 - pray), -s * .05 * w + Math.sin(t * .8) * .03 * idle);
  [[p.armL, 1], [p.armR, -1]].forEach(([a, d]) => { const o = a.userData.p0; a.position.set(o.x + d * P[2] * pray, o.y + P[3] * pray, o.z + P[4] * pray); a.rotation.set(d * s * .8 * w + P[0] * pray, 0, d * ((up ? -1.33 : 0) + P[1] * pray)); });
  [[p.footL, 1], [p.footR, -1]].forEach(([f, d]) => { const o = f.userData.p0; f.position.set(o.x, o.y + Math.max(0, d * c) * .05 * w, o.z); f.rotation.x = -d * s * .62 * w; }); // 다리는 엉덩이에서 흔들어요
  const b = pet.trait.blink; setMood(pet, pray > .5 ? 'pray' : joy ? 'joy' : b && !still && (t + 1.7) % b[0] < b[1] ? 'blink' : 'plain');
}
