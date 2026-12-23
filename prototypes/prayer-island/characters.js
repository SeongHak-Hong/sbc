// 기도 섬 · 캐릭터 화면: 그림(위)과 섬에서 쓰는 3D 모델(아래)을 같은 자세로 나란히 놓고 봐요
// 모델·재질·빛은 섬 화면과 똑같은 것을 써요 (toy.js, pets.js)
import * as THREE from 'three';
import { SKY, U, toy } from './toy.js';
import { loadFriend, makePet, pose } from './pets.js';

const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; const query = new URLSearchParams(location.search);
// 그림마다 다른 것. tall: 그림 속 키(귀는 빼고, 점), x·yaw: 앞·옆·뒤 세 자리와 돌아선 각, ground: 발바닥 높이, top: 보여 줄 윗선, el: 그림을 그린 눈높이(도), solo: 휴대폰에서 한 마리만 볼 때의 폭, bg: 그림 바탕색
const SHEET = {
  lamb: { ko: '어린양', mind: '졸린 눈에 시큰둥한 입. 뜨개 목도리를 두르고 작은 가방을 멨어요.', tall: 535, x: [250.5, 668, 1096.5], yaw: [0, -56, 180], ground: 772.6, top: 130, el: 5.6, solo: 480, bg: '#DAD4ED' },
  bear: { ko: '곰', mind: '느긋하고 듬직해요. 눈은 납작하고 입은 살짝 웃어요. 멜빵바지를 입고 바구니를 멨어요.', tall: 614, x: [228.5, 674, 1122.5], yaw: [0, -48, -162], ground: 793, top: 100, el: 3, solo: 500, bg: '#FDFEFD' },
  rabbit: { ko: '토끼', mind: '잘 놀라요. 눈도 동그랗고 입도 동그래요. 귀 옆에 꽃을 꽂고 분홍 앞치마를 둘렀어요.', tall: 560, x: [218, 677.5, 1137.5], yaw: [0, -36, 180], ground: 816, top: 75, el: 2.5, solo: 470, bg: '#FDFEFE' },
  cat: { ko: '고양이', mind: '새침하고 까칠해요. 반쯤 감은 눈으로 흘겨보고 입은 삐죽 나왔어요. 보라 베레모에 줄무늬 스웨터를 입었어요.', tall: 560, x: [213, 662, 1119], yaw: [0, -45.5, -149], ground: 774, top: 95, el: 2.5, solo: 480, bg: '#E7E2DE' },
  dog: { ko: '강아지', mind: '늘 싱글벙글이에요. 눈을 꼭 감고 웃어요. 비가 와도 신나서 노란 비옷에 장화를 신었어요.', tall: 569, x: [235, 677, 1093], yaw: [0, -90, 180], ground: 767, top: 100, el: 1.5, solo: 520, bg: '#EEEFFC' },
  fox: { ko: '여우', mind: '걱정이 많고 정이 깊어요. 눈썹이 축 처졌고 볼이 발그레해요. 음표 모자를 쓰고 작은 가방을 멨어요.', tall: 620, x: [205.7, 650, 1141], yaw: [0, -41, -155.6], ground: 811, top: 105, el: 2.5, solo: 540, bg: '#CBC2C2' },
};
const ROWS = 760; const names = Object.keys(SHEET); let name = SHEET[query.get('pet')] ? query.get('pet') : names[0]; let S = SHEET[name]; let PX = 1.28 / S.tall;

const canvas = $('model'); const base = new URL('models/', document.baseURI).href;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30); U.uCurve.value = 0;
const sun = new THREE.DirectionalLight('#fff', 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 768); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 7; sun.position.set(-.52, 1, .50).normalize().multiplyScalar(9);
Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 1.9, bottom: -1.9, near: 2, far: 16 }); const hemi = new THREE.HemisphereLight('#fff', '#fff', 1.6); scene.add(sun, hemi);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 6).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#6A5F96', opacity: .15 })); floor.receiveShadow = true; scene.add(floor);
sun.color.set(SKY.day.sun); sun.intensity = SKY.day.sunI; hemi.color.set(SKY.day.sky); hemi.groundColor.set(SKY.day.ground); hemi.intensity = SKY.day.hemi; U.uNight.value = 0; // 섬의 낮 빛
const mat = toy({ clay: true }); let pets = [];

/* ── 크기: 넓은 화면은 그림처럼 셋, 휴대폰은 하나를 크게 ── */
let solo = false; const size = { w: 0, h: 0 };
function resize() {
  const w = canvas.clientWidth; const h = canvas.clientHeight; if (!w || (w === size.w && h === size.h)) return; size.w = w; size.h = h; solo = w < 620; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false);
  const W = (solo ? S.solo : 1344) * PX; const H = W * h / w; const el = S.el * Math.PI / 180; camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2; camera.updateProjectionMatrix();
  const mid = solo ? H / 2 - 40 * PX : (S.ground - S.top - ROWS / 2) * PX; camera.position.set(0, mid + Math.sin(el) * 10, Math.cos(el) * 10); camera.lookAt(0, mid, 0); pets.forEach((q) => { q.p.root.visible = !solo || q.i === 0; q.p.root.position.x = solo ? 0 : q.x; });
}
new ResizeObserver(resize).observe(canvas);

/* ── 친구 바꾸기 ── */
async function choose(k) {
  name = k; S = SHEET[k]; $('stage').classList.remove('ready', 'none'); document.querySelectorAll('[data-pet]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pet === k)));
  $('name').textContent = S.ko; $('mind').textContent = S.mind; $('go').href = `./page.html?pet=${k}`; $('go').textContent = `섬에서 ${S.ko}${(S.ko.charCodeAt(S.ko.length - 1) - 44032) % 28 ? '으' : ''}로 걸어 보기`; const im = $('pic'); im.src = `./characters/${k}.webp`; im.alt = `${S.ko}의 앞, 옆, 뒷모습 그림. ${S.mind}`; im.style.objectPosition = `50% ${(S.top / (896 - ROWS) * 100).toFixed(1)}%`; $('pair').style.background = S.bg; canvas.setAttribute('aria-label', `그림을 보고 만든 ${S.ko} 3D 모델. 옆으로 밀면 돌아가요`);
  const own = await loadFriend(k, base); if (name !== k) return; if (!own) { $('stage').classList.add('none'); return; }
  pets.forEach((q) => scene.remove(q.p.root)); PX = 1.28 / S.tall; pets = S.x.map((x, i) => { const p = makePet(k, mat, null, own); const yaw = S.yaw[i] * Math.PI / 180; scene.add(p.root); return { p, x: (x - 672) * PX, yaw0: yaw, yaw, v: 0, i }; }); size.w = 0; resize(); $('stage').classList.add('ready');
}
$('who').innerHTML = names.map((k) => `<button type="button" class="friend" data-pet="${k}" aria-pressed="false"><img src="./models/pets/${k}.webp" width="96" height="96" alt=""><span>${SHEET[k].ko}</span></button>`).join('');
$('who').addEventListener('click', (e) => { const b = e.target.closest('[data-pet]'); if (!b || b.dataset.pet === name) return; const u = new URL(location.href); u.searchParams.set('pet', b.dataset.pet); history.replaceState(null, '', u); choose(b.dataset.pet); });

/* ── 옆으로 밀면 그 양이 돌아요. 놓으면 밀던 힘만큼 더 돌다 멈춰요 ── */
let grab = null;
canvas.addEventListener('pointerdown', (e) => { if (!pets.length) return; const r = canvas.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; const q = solo ? pets[0] : pets[Math.min(2, Math.floor(x * 3))]; grab = { q, x: e.clientX, yaw: q.yaw, id: e.pointerId }; q.v = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (!grab || e.pointerId !== grab.id) return; const to = grab.yaw + (e.clientX - grab.x) * .011; grab.q.v = grab.q.v * .5 + (to - grab.q.yaw) * 30; grab.q.yaw = to; });
const drop = (e) => { if (grab && e.pointerId === grab.id) { if (reduced) grab.q.v = 0; grab = null; } }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

/* ── 표정과 움직임 ── */
let act = query.get('act') || 'plain'; const now = { walk: 0, pray: 0, ph: 0 };
const press = (row, on) => row.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
document.querySelectorAll('button[data-act]').forEach((b) => { b.addEventListener('click', () => { act = b.dataset.act; press(b.parentElement, b); }); if (b.dataset.act === act) press(b.parentElement, b); });
$('reset').addEventListener('click', () => pets.forEach((q) => { q.yaw = q.yaw0; q.v = 0; }));

let last = 0; let t = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; t += dt; const k = reduced ? 1 : 1 - Math.exp(-dt * 8); const el = S.el * Math.PI / 180;
  now.walk += ((act === 'walk' ? 1 : 0) - now.walk) * k; now.pray += ((act === 'pray' ? 1 : 0) - now.pray) * k; now.ph += dt * 9;
  pets.forEach((q) => { if (!grab || grab.q !== q) { q.yaw += q.v * dt; q.v *= Math.exp(-dt * 3.2); } q.p.root.rotation.y = q.yaw; pose(q.p, { el, yaw: q.yaw, walk: now.walk, ph: now.ph, pray: now.pray, joy: act === 'joy', t: act === 'still' ? 0 : t, still: reduced || act === 'still' }); });
  renderer.render(scene, camera);
}
/** 동물 고르는 창에 넣을 그림 (투명 배경 PNG 주소). face 면 얼굴만 */
function snap(face, px = 720) {
  const { top, part, face: f } = pets[0].p; const [mid, W] = face ? [part.head.position.y + f.eyeL.position.y + .06, 1] : [top / 2, Math.max(1.44, top * 1.12)]; // 얼굴은 눈높이에 맞춰요 (귀가 긴 토끼도 얼굴이 가운데 오게)
  const c = new THREE.OrthographicCamera(-W / 2, W / 2, W / 2, -W / 2, .1, 30); c.position.set(face ? -.6 : -1, mid + (face ? .55 : .8), 4); c.lookAt(0, mid, 0);
  const a = pets[0]; const x = a.p.root.position.x; pets.forEach((q) => { q.p.root.visible = q === a; }); floor.visible = false; a.p.root.position.x = 0; a.p.root.rotation.y = 0; pose(a.p, { el: .15, yaw: .2, still: true }); a.p.body.visible = true; ['footL', 'footR'].forEach((k) => { a.p.part[k].visible = !face; });
  renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.render(scene, c); const url = canvas.toDataURL('image/png'); ['footL', 'footR'].forEach((k) => { a.p.part[k].visible = true; }); a.p.root.position.x = x; floor.visible = true; size.w = 0; resize(); return url;
}
await choose(name); requestAnimationFrame(frame); window.__pets = { snap, choose, get pets() { return pets; }, get S() { return S; }, scene, camera, renderer, set: (a) => { act = a; } };
