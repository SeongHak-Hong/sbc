// 기도 섬 · 캐릭터 화면: 그림(위)과 섬에서 쓰는 3D 모델(아래)을 같은 자세로 나란히 놓고 봐요
// 모델·재질·빛은 섬 화면과 똑같은 것을 써요 (toy.js, pets.js)
import * as THREE from 'three';
import { SKY, U, toy } from './toy.js';
import { loadFriend, makePet, pose } from './pets.js';

const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; const query = new URLSearchParams(location.search);
const PX = 1.28 / 535; const EL = 5.6 * Math.PI / 180; // 그림의 1점 = 모델의 길이, 그림을 그린 눈높이
const SPOT = [[250.5, 0], [668, -56], [1096.5, 180]].map(([x, yaw]) => [(x - 672) * PX, yaw * Math.PI / 180]); // 그림 속 세 자리: [가로, 돌아선 각]

const canvas = $('model'); const base = new URL('models/', document.baseURI).href;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30); U.uCurve.value = 0;
const sun = new THREE.DirectionalLight('#fff', 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 768); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 7; sun.position.set(-.52, 1, .50).normalize().multiplyScalar(9);
Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 1.9, bottom: -1.9, near: 2, far: 16 }); const hemi = new THREE.HemisphereLight('#fff', '#fff', 1.6); scene.add(sun, hemi);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 6).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#6A5F96', opacity: .15 })); floor.receiveShadow = true; scene.add(floor);
sun.color.set(SKY.day.sun); sun.intensity = SKY.day.sunI; hemi.color.set(SKY.day.sky); hemi.groundColor.set(SKY.day.ground); hemi.intensity = SKY.day.hemi; U.uNight.value = 0; // 섬의 낮 빛

const mat = toy({ clay: true }); const name = 'lamb'; const own = await loadFriend(name, base);
if (!own) { $('wait').textContent = '3D 모델을 불러오지 못했어요. 새로고침해 주세요.'; throw new Error('모델 없음'); }
const pets = SPOT.map(([x, yaw], i) => { const p = makePet(name, mat, null, own); p.root.position.x = x; scene.add(p.root); return { p, x, yaw0: yaw, yaw, v: 0, i }; });
$('stage').classList.add('ready');

/* ── 크기: 넓은 화면은 그림처럼 셋, 휴대폰은 하나를 크게 ── */
let solo = false; const size = { w: 0, h: 0 };
function resize() {
  const w = canvas.clientWidth; const h = canvas.clientHeight; if (!w || (w === size.w && h === size.h)) return; size.w = w; size.h = h; solo = w < 620; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false);
  const W = solo ? 480 * PX : 1344 * PX; const H = W * h / w; camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2; camera.updateProjectionMatrix();
  const mid = (solo ? 262 : 772.6 - 520) * PX; camera.position.set(0, mid + Math.sin(EL) * 10, Math.cos(EL) * 10); camera.lookAt(0, mid, 0); pets.forEach((q) => { q.p.root.visible = !solo || q.i === 0; q.p.root.position.x = solo ? 0 : q.x; });
}
new ResizeObserver(resize).observe(canvas); resize();

/* ── 옆으로 밀면 그 양이 돌아요. 놓으면 밀던 힘만큼 더 돌다 멈춰요 ── */
let grab = null;
canvas.addEventListener('pointerdown', (e) => { const r = canvas.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; const q = solo ? pets[0] : pets[Math.min(2, Math.floor(x * 3))]; grab = { q, x: e.clientX, yaw: q.yaw, id: e.pointerId }; q.v = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (!grab || e.pointerId !== grab.id) return; const to = grab.yaw + (e.clientX - grab.x) * .011; grab.q.v = grab.q.v * .5 + (to - grab.q.yaw) * 30; grab.q.yaw = to; });
const drop = (e) => { if (grab && e.pointerId === grab.id) { if (reduced) grab.q.v = 0; grab = null; } }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

/* ── 표정과 움직임 ── */
let act = query.get('act') || 'plain'; const now = { walk: 0, pray: 0, ph: 0 };
const press = (row, on) => row.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
document.querySelectorAll('button[data-act]').forEach((b) => { b.addEventListener('click', () => { act = b.dataset.act; press(b.parentElement, b); }); if (b.dataset.act === act) press(b.parentElement, b); });
$('reset').addEventListener('click', () => pets.forEach((q) => { q.yaw = q.yaw0; q.v = 0; }));

let last = 0; let t = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; t += dt; const k = reduced ? 1 : 1 - Math.exp(-dt * 8);
  now.walk += ((act === 'walk' ? 1 : 0) - now.walk) * k; now.pray += ((act === 'pray' ? 1 : 0) - now.pray) * k; now.ph += dt * 9;
  pets.forEach((q) => { if (!grab || grab.q !== q) { q.yaw += q.v * dt; q.v *= Math.exp(-dt * 3.2); } q.p.root.rotation.y = q.yaw; pose(q.p, { el: EL, yaw: q.yaw, walk: now.walk, ph: now.ph, pray: now.pray, joy: act === 'joy', t: act === 'still' ? 0 : t, still: reduced || act === 'still' }); });
  renderer.render(scene, camera);
}
/** 동물 고르는 창에 넣을 그림 (투명 배경 PNG 주소). face 면 얼굴만 */
function snap(face, px = 720) {
  const [mid, W] = face ? [.93, 1.05] : [.64, 1.44]; const c = new THREE.OrthographicCamera(-W / 2, W / 2, W / 2, -W / 2, .1, 30); c.position.set(face ? -.6 : -1, mid + (face ? .55 : .8), 4); c.lookAt(0, mid, 0);
  const a = pets[0]; const x = a.p.root.position.x; pets.forEach((q) => { q.p.root.visible = q === a; }); floor.visible = false; a.p.root.position.x = 0; a.p.root.rotation.y = 0; pose(a.p, { el: .15, yaw: .2, still: true }); a.p.body.visible = true; ['footL', 'footR'].forEach((k) => { a.p.part[k].visible = !face; });
  renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.render(scene, c); const url = canvas.toDataURL('image/png'); ['footL', 'footR'].forEach((k) => { a.p.part[k].visible = true; }); a.p.root.position.x = x; floor.visible = true; size.w = 0; resize(); return url;
}
requestAnimationFrame(frame); window.__pets = { snap, pets, scene, camera, renderer, set: (a) => { act = a; } };
