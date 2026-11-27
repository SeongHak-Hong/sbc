// 다음세대 부서 소개 '사진첩': 펼친 앨범을 three.js로 넘긴다 (시안 prototypes/nextgen-visual/album3d.js 를 옮김)
// 오른쪽 반쪽만 책등을 축으로 접혀 넘어가고, 그 아래엔 다음 쪽이 펼쳐져 기다린다. 양옆엔 지난 쪽·남은 쪽이 비스듬히 겹친다.
// WebGL이 안 되면 mountAlbum3d가 예외를 던지고, 페이지는 평면 앨범을 쓴다.
// 장면(spreads)은 content/nextgenAlbum.js 에서 받는다: { t(메모 제목), d(부서나 때), a(큰 사진 주소) }
// fontReady: 손글씨 글꼴 CSS가 들어오면 풀리는 약속 (페이지가 넣는다)
import * as THREE from 'three';

const DEG = Math.PI / 180;
const ASPECT = 1.28;            // 펼친 두 쪽 전체의 가로 : 세로 (휘어 보이는 만큼 줄어들어 영상의 1.2 정도로 보인다)
const PW = 1, PH = 2 / ASPECT;  // 한 쪽(반쪽)의 너비·높이
const SEG = 40;                 // 종이를 휘게 하려고 가로로 잘게 나눈 칸 수
const START = 0;                // 1번 장면부터 연다 (가운데서 열면 책을 중간부터 펼친 것 같았다. 2026-11-27)
const T = { open: 10 * DEG, curve: 24 * DEG, bend: 28 * DEG, angle: 48 * DEG, step: 0.2, dur: 700, thick: 0.016,
  // 책 그림자 (참고 영상에서 잰 값): 책 뒤 벽까지 거리, 빛이 내려오는 기울기, 짙기, 흐림(화면 높이에 대한 몫)
  wall: 3.5, drop: 0.21, shadowA: 0.22, shadowBlur: 0.005 };
const RADIUS = 0.065; // 바깥 모서리 둥글기 (높이 대비). 귀엽게 둥글게

// ── 종이 두께: 넘어가는 종이가 들리고 설 때 옆면이 흰 띠로 보인다. 앞면 둘레에는 흰 테두리가 생기지 않는다 ──
// 종이 한 장 = 앞면 + 뒷면(두께만큼 떨어짐) + 둘레를 잇는 옆면. 책등 쪽은 제본에 묻혀 보이지 않으니 잇지 않는다
const CR = PH * RADIUS; // 둥근 모서리 반지름 (그림 캔버스의 둥근 모서리와 같은 값)
const PROF = 1;         // 옆면은 앞면 가장자리와 뒷면 가장자리를 곧게 잇는 벽 (바깥으로 부풀지 않아 정면에서는 보이지 않는다)
// 둘레 길: [가로 위치 u, 세로 위치 v, 바깥 방향 du, dv]. 위 가장자리 → 바깥 위 모서리 → 바깥 가장자리 → 바깥 아래 모서리 → 아래 가장자리
const OUTLINE = (() => {
  const out = [], dt = PW / SEG, uEnd = PW - CR, ARC = 8;
  for (let j = 0; j * dt < uEnd - 1e-6; j++) out.push([j * dt, PH / 2, 0, 1]);
  for (let k = 0; k <= ARC; k++) { const th = Math.PI / 2 * (1 - k / ARC); out.push([uEnd + CR * Math.cos(th), PH / 2 - CR + CR * Math.sin(th), Math.cos(th), Math.sin(th)]); }
  for (let k = 0; k <= ARC; k++) { const th = -Math.PI / 2 * k / ARC; out.push([uEnd + CR * Math.cos(th), -PH / 2 + CR + CR * Math.sin(th), Math.cos(th), Math.sin(th)]); }
  for (let j = Math.ceil((uEnd - 1e-6) / dt) - 1; j >= 0; j--) out.push([j * dt, -PH / 2, 0, -1]);
  return out;
})();
// 옆면 띠의 삼각형 (바깥을 향하게 감는다)
const EDGE_INDEX = (() => {
  const idx = [], R = PROF + 1;
  for (let i = 0; i < OUTLINE.length - 1; i++) for (let k = 0; k < PROF; k++) {
    const a = i * R + k, b = (i + 1) * R + k, c = b + 1, d = a + 1;
    idx.push(a, d, c, a, c, b);
  }
  return idx;
})();
const CX = new Float32Array(SEG + 1), CZ = new Float32Array(SEG + 1), CA = new Float32Array(SEG + 1);

export function mountAlbum3d({ view, spreads: SPREADS, onStatus, fontReady: FONT_READY }) {
const N = SPREADS.length;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
if (!renderer.getContext()) throw new Error('no webgl');
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
view.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 100);
const CAM_D = 9; // 멀리서 좁은 화각으로 본다 (영상처럼 원근이 부드럽게)
const LIFT = 0.2; // 책을 화면에서 조금 올려 아래에 그림자 자리를 둔다

// ── 책 그림자: 책 뒤 벽(z = -T.wall)에 비친 책 실루엣. 빛이 앞 위에서 비스듬히 내려와 그림자가 아래로 떨어지고,
//    벽이 책보다 멀어서 책보다 작게 보인다 (참고 영상: 책 폭의 76%쯤, 책 높이의 25%쯤 아래로).
//    그림자 장면을 먼저 그려 책 뒤 캔버스에 옮기고, 흐림과 옅기는 CSS가 맡는다. 종이가 넘어가면 그림자도 따라 넘어간다
const shadowCv = document.createElement('canvas');
Object.assign(shadowCv.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', zIndex: '0', pointerEvents: 'none', opacity: String(T.shadowA) });
shadowCv.setAttribute('aria-hidden', 'true');
view.insertBefore(shadowCv, renderer.domElement);
const sctx = shadowCv.getContext('2d');
const shadowScene = new THREE.Scene();
const shadowMat = new THREE.Matrix4();
scene.add(new THREE.AmbientLight(0xffffff, 1.3));
const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(0, 2, 6); scene.add(key);

// ── 장면 그림: 펼친 두 쪽 크기의 캔버스 하나에 큰 사진과 손글씨 메모를 그린다 ──
const maxAniso = renderer.capabilities.getMaxAnisotropy();
const TEX_W = matchMedia('(max-width: 767px)').matches ? 1024 : 1400;
function roundRect(x, X, Y, W, H, r) {
  x.beginPath(); x.moveTo(X + r, Y);
  x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
}
const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
function cover(ctx, im, x, y, w, h) {
  if (!im) { ctx.fillStyle = '#d9d2c3'; ctx.fillRect(x, y, w, h); return; }
  const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
}
// 캔버스 하나를 두 쪽이 나눠 쓴다: 오른쪽 쪽은 가운데→오른쪽 끝, 왼쪽 쪽은 가운데→왼쪽 끝
const spreads = SPREADS.map(sp => {
  const c = document.createElement('canvas'); c.width = TEX_W; c.height = Math.round(TEX_W / ASPECT);
  const x = c.getContext('2d'); x.fillStyle = '#EFE8DA'; roundRect(x, 0, 0, c.width, c.height, c.height * RADIUS); x.fill();
  const base = new THREE.CanvasTexture(c);
  base.colorSpace = THREE.SRGBColorSpace; base.anisotropy = maxAniso;
  const R = base.clone(); R.repeat.set(0.5, 1); R.offset.set(0.5, 0);
  const L = base.clone(); L.repeat.set(-0.5, 1); L.offset.set(0.5, 0);
  return { sp, c, R, L };
});
// 앞뒤 표지 안쪽처럼 그림이 없는 면도 모서리는 둥글게 (옆면과 맞도록)
const blank = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 / ASPECT);
  const x = c.getContext('2d'); x.fillStyle = '#EFE8DA'; roundRect(x, 0, 0, c.width, c.height, c.height * RADIUS); x.fill();
  const base = new THREE.CanvasTexture(c); base.colorSpace = THREE.SRGBColorSpace;
  const R = base.clone(); R.repeat.set(0.5, 1); R.offset.set(0.5, 0);
  const L = base.clone(); L.repeat.set(-0.5, 1); L.offset.set(0.5, 0);
  return { R, L };
})();
async function drawSpread(k) {
  const { sp, c, R, L } = spreads[k];
  const W = c.width, H = c.height, x = c.getContext('2d');
  const a = await loadImg(sp.a);
  x.clearRect(0, 0, W, H);
  x.save();
  roundRect(x, 0, 0, W, H, H * RADIUS); x.clip();
  cover(x, a, 0, 0, W, H);
  // 책등: 가운데 접히는 자리에 옅은 그늘
  const sw = W * 0.06, g = x.createLinearGradient(W / 2 - sw, 0, W / 2 + sw, 0);
  g.addColorStop(0, 'rgba(20,16,10,0)'); g.addColorStop(0.5, 'rgba(20,16,10,.24)'); g.addColorStop(1, 'rgba(20,16,10,0)');
  x.fillStyle = g; x.fillRect(W / 2 - sw, 0, sw * 2, H);
  // 손글씨 메모는 장면마다 좌우를 바꿔 아래 구석에 (짝수 장면 왼쪽, 홀수 장면 오른쪽. 책등은 넘지 않게)
  // 폴라로이드는 사진을 가려 거슬려서 뺐다 (2026-11-27)
  // 글씨 크기: 데스크톱은 장면 폭에 비례(제목 0.042W, 아랫줄 0.027W). 휴대폰·태블릿처럼 앨범이 작게 보이면
  // 화면에서 제목 20px, 아랫줄 16px 아래로 내려가지 않게 키운다 (어르신 기준, 휴대폰 16px 아래 금지).
  // memoK = 그림 몇 px이 화면 1px로 보이는지 (resize에서 잰다)
  const memoLeft = k % 2 === 0;
  const kk = memoK || TEX_W / 600;
  let ft = Math.max(W * 0.042, 20 * kk);
  const fd = Math.max(W * 0.027, 16 * kk);
  x.font = `${fd}px "Nanum Pen Script"`;
  const dw = x.measureText(sp.d).width;
  x.font = `${ft}px "Nanum Pen Script"`;
  let tw = x.measureText(sp.t).width;
  // 메모는 한 쪽(책등 전까지) 안에 들어가야 한다. 제목이 넘치면 제목만 줄인다 (아랫줄 16px은 지킨다)
  const maxW = W * 0.42;
  const fit = Math.min(1, maxW / (tw + ft));
  ft *= fit; tw *= fit;
  const padX = ft * 0.5, padY = ft * 0.35;
  const mw = Math.min(maxW, Math.max(W * 0.34, Math.max(tw, dw) + padX * 2));
  const mh = padY * 2 + ft * 1.05 + fd * 1.15;
  const mx = memoLeft ? W * 0.07 : W * 0.93 - mw, my = H - mh - H * 0.09;
  x.save(); x.translate(mx + mw / 2, my + mh / 2); x.rotate((memoLeft ? -2 : 2) * DEG);
  x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = W * 0.014; x.shadowOffsetY = W * 0.006;
  x.fillStyle = 'rgba(251,247,238,.96)'; x.fillRect(-mw / 2, -mh / 2, mw, mh); x.shadowColor = 'transparent';
  x.textBaseline = 'top';
  x.fillStyle = '#243B48'; x.font = `${ft}px "Nanum Pen Script"`; x.fillText(sp.t, -mw / 2 + padX, -mh / 2 + padY);
  x.fillStyle = '#626C71'; x.font = `${fd}px "Nanum Pen Script"`; x.fillText(sp.d, -mw / 2 + padX, -mh / 2 + padY + ft * 1.05);
  x.restore();
  x.restore();
  R.needsUpdate = true; L.needsUpdate = true; dirty = true;
}

// ── 낱장: 책등에 붙은 종이 한 장. 앞면 = 이 장면의 오른쪽 쪽, 뒷면 = 다음 장면의 왼쪽 쪽 (동화책 넘기기와 같은 짜임) ──
// -1번 장은 앞표지 안쪽(뒷면만 보임), N-1번 장은 뒤표지 안쪽(앞면만 보임)
const WHITE = new THREE.Color(0xffffff);
const EDGE = new THREE.Color(0xF4F0E8); // 종이 옆면: 사진을 뽑은 종이의 흰 속살
const leaves = [];
for (let i = -1; i < N; i++) {
  const fgeo = new THREE.PlaneGeometry(PW, PH, SEG, 1), bgeo = new THREE.PlaneGeometry(PW, PH, SEG, 1);
  const egeo = new THREE.BufferGeometry(), nE = OUTLINE.length * (PROF + 1) * 3;
  egeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nE), 3));
  egeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nE), 3));
  egeo.setIndex(EDGE_INDEX);
  const front = new THREE.MeshStandardMaterial({ map: i >= 0 ? spreads[i].R : blank.R, roughness: .85, alphaTest: .5 });
  const back = new THREE.MeshStandardMaterial({ map: i + 1 < N ? spreads[i + 1].L : blank.L, roughness: .85, alphaTest: .5, side: THREE.BackSide });
  // 옆면은 빛을 덜 받는 방향에서도 종이처럼 밝게 보이도록 스스로 조금 빛나게
  const edge = new THREE.MeshStandardMaterial({ color: EDGE, roughness: .8, emissive: EDGE, emissiveIntensity: .2 });
  const g = new THREE.Group();
  const [, , emesh] = [[fgeo, front], [bgeo, back], [egeo, edge]].map(([geo, m]) => { const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; g.add(mesh); return mesh; });
  scene.add(g);
  // 그림자: 같은 종이 모양(앞면)을 벽에 눌러 그린다. 둥근 모서리는 앞면 그림의 투명도로 따라간다
  const sh = new THREE.Mesh(fgeo, new THREE.MeshBasicMaterial({ color: 0x000000, map: front.map, alphaTest: .5, side: THREE.DoubleSide }));
  sh.matrixAutoUpdate = false; sh.frustumCulled = false;
  shadowScene.add(sh);
  leaves.push({ i, fgeo, bgeo, egeo, front, back, edge, emesh, g, sh });
}
// 점 P를 빛 방향 (0, -drop, -1)으로 벽 z = -wall까지 민다: S = (x, y - drop·(z + wall), -wall)
function updateShadowMatrix() {
  const D = T.wall, ly = T.drop;
  shadowMat.set(1, 0, 0, 0, 0, 1, -ly, -ly * D, 0, 0, 0, -D, 0, 0, 0, 1);
  for (const L of leaves) { L.sh.matrix.copy(shadowMat); L.sh.matrixWorldNeedsUpdate = true; }
}
updateShadowMatrix();

// 종이 모양: 책등 쪽 가장자리(hx, hz)에서 출발해 방향각 α(t) = a0 + a1·t + a2·t² 로 바깥 가장자리까지 이어지는 휜 띠.
// α는 xz 평면에서 잰다 (0 = 오른쪽, 90° = 보는 사람 쪽, 180° = 왼쪽)
// 앞면은 가운데 선에서 두께의 반만큼 앞으로, 뒷면은 반만큼 뒤로. 옆면은 둘레를 따라 두 면을 곧게 잇는다.
// ek: 두께를 얼마나 드러낼지 (0이면 두께 없이 한 장처럼, 1이면 다 드러냄)
function shape(L, q, ek) {
  const dt = PW / SEG, h = T.thick / 2 * ek;
  L.emesh.visible = ek > 0.002;
  let x = q.hx, z = q.hz;
  for (let j = 0; j <= SEG; j++) {
    if (j > 0) { const tm = (j - 0.5) / SEG, am = q.a0 + q.a1 * tm + q.a2 * tm * tm; x += Math.cos(am) * dt; z += Math.sin(am) * dt; }
    const t = j / SEG; CX[j] = x; CZ[j] = z; CA[j] = q.a0 + q.a1 * t + q.a2 * t * t;
  }
  const fp = L.fgeo.attributes.position, fn = L.fgeo.attributes.normal, bp = L.bgeo.attributes.position, bn = L.bgeo.attributes.normal;
  for (let j = 0; j <= SEG; j++) {
    const nx = -Math.sin(CA[j]), nz = Math.cos(CA[j]);
    fp.setXYZ(j, CX[j] + nx * h, PH / 2, CZ[j] + nz * h); fp.setXYZ(SEG + 1 + j, CX[j] + nx * h, -PH / 2, CZ[j] + nz * h);
    bp.setXYZ(j, CX[j] - nx * h, PH / 2, CZ[j] - nz * h); bp.setXYZ(SEG + 1 + j, CX[j] - nx * h, -PH / 2, CZ[j] - nz * h);
    fn.setXYZ(j, nx, 0, nz); fn.setXYZ(SEG + 1 + j, nx, 0, nz);
    bn.setXYZ(j, nx, 0, nz); bn.setXYZ(SEG + 1 + j, nx, 0, nz);
  }
  fp.needsUpdate = fn.needsUpdate = bp.needsUpdate = bn.needsUpdate = true;
  const ep = L.egeo.attributes.position, en = L.egeo.attributes.normal, EP = ep.array, EN = en.array;
  let o = 0;
  for (const [u, v, du, dv] of OUTLINE) {
    const f = Math.min(u / dt, SEG - 1e-6), j0 = Math.floor(f), w = f - j0;
    const bx = CX[j0] + (CX[j0 + 1] - CX[j0]) * w, bz = CZ[j0] + (CZ[j0 + 1] - CZ[j0]) * w, a = CA[j0] + (CA[j0 + 1] - CA[j0]) * w;
    const tx = Math.cos(a), tz = Math.sin(a), nx = -tz, nz = tx;   // 종이 결 방향, 앞면 방향
    const ox = du * tx, oy = dv, oz = du * tz;                    // 둘레에서 바깥 방향
    for (let k = 0; k <= PROF; k++) {
      const sg = 2 * k / PROF - 1; // -1 = 뒷면 가장자리, 1 = 앞면 가장자리
      EP[o] = bx + nx * h * sg; EP[o + 1] = v; EP[o + 2] = bz + nz * h * sg;
      EN[o] = ox; EN[o + 1] = oy; EN[o + 2] = oz; o += 3;
    }
  }
  ep.needsUpdate = en.needsUpdate = true;
}

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sstep = (e0, e1, v) => { const t = clamp((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const mix = (A, B, e) => ({ hx: lerp(A.hx, B.hx, e), hz: lerp(A.hz, B.hz, e), a0: lerp(A.a0, B.a0, e), a1: lerp(A.a1, B.a1, e), a2: lerp(A.a2, B.a2, e) });
const mirror = A => ({ hx: -A.hx, hz: A.hz, a0: Math.PI - A.a0, a1: -A.a1, a2: -A.a2 });
let narrow = false;

// 펼친 쪽: 책등에서 살짝 들려 바깥으로 갈수록 앞으로 휜다. 한 장을 넘기는 동안엔 책이 조금 펴진다
const relax = s => 1 - 0.55 * Math.sin(Math.PI * s);
const flatPose = s => ({ hx: 0, hz: 0, a0: T.open * relax(s), a1: T.curve * relax(s), a2: 0 });
// 오른쪽 묶음 n번째(1부터): 비스듬히 뒤로 물러나며 겹친다. 바깥 가장자리만 조금씩 보인다
function stackPose(n) {
  const st = T.step * (narrow ? 0.62 : 1), k = n - 1;
  return { hx: 0.62 + Math.cos(66 * DEG) * st * k, hz: -0.05 - Math.sin(66 * DEG) * st * k - 0.015 * k * k, a0: -T.angle, a1: 6 * DEG, a2: 0 };
}
const rightPose = (a, s) => (a <= 1 ? mix(flatPose(s), stackPose(1), a) : stackPose(a));
// 넘어가는 장: 책등을 축으로 보는 사람 쪽으로 들려 왼쪽으로 넘어간다.
// 앞 절반은 바깥 가장자리가 먼저 들리고, 뒤 절반은 바깥 가장자리가 늦게 내려앉아 종이가 휜다.
// 똑바로 선 순간에도 살짝 휘어 있어서 책등에 선 종이가 보인다
function turnPose(s) {
  const r = relax(s), open = T.open * r, curve = T.curve * r;
  const a2 = T.bend * (0.85 * Math.sin(2 * Math.PI * s) - 0.3 * Math.sin(Math.PI * s));
  return { hx: 0, hz: 0, a0: lerp(open, Math.PI - open, s), a1: lerp(curve, -curve, s), a2 };
}
const openEarly = s => sstep(0, 0.32, s); // 뒤에서 기다리던 다음 쪽은 넘기기 시작할 때 먼저 펼쳐진다
const tuckLate = s => sstep(0.62, 1, s);  // 지난 쪽은 넘긴 장이 내려앉을 때 왼쪽 묶음으로 들어간다

// 정면을 향해 펼쳐진 두 쪽은 바깥 끝이 앞으로 휘어 옆면이 흰 줄로 비치므로 두께를 감춘다
// (묶음에서 펼쳐지며 서서히 사라지고, 묶음으로 들어가며 다시 생긴다). 넘어가는 장은 들리면서 두께가 드러난다
const turnEdge = s => sstep(0, 0.18, s) * (1 - sstep(0.82, 1, s));

function layout(p) {
  const fl = Math.floor(p), s = p - fl;
  for (const L of leaves) {
    const d = L.i - p, m = L.i - fl;
    let q, depth, ek;
    if (d >= 0) { depth = s > 0 ? m - openEarly(s) : m; q = rightPose(depth, s); ek = clamp(depth, 0, 1); }
    else if (d <= -1) { depth = -1 - m + tuckLate(s); q = mirror(rightPose(depth, s)); ek = clamp(depth, 0, 1); }
    else { depth = 0; q = turnPose(s); ek = turnEdge(s); }
    L.g.visible = L.sh.visible = depth < 8.5;
    if (!L.g.visible) continue;
    shape(L, q, ek);
    const shade = 1 - 0.045 * Math.min(depth, 8);
    L.front.color.copy(WHITE).multiplyScalar(shade);
    L.back.color.copy(WHITE).multiplyScalar(shade);
    L.edge.color.copy(EDGE).multiplyScalar(shade);
    L.edge.emissive.copy(EDGE).multiplyScalar(shade);
  }
}

// ── 화면 크기: 같은 거리에서 화각만 바꿔 맞춘다 (원근감이 화면 크기에 따라 달라지지 않게) ──
let pxPerUnit = 100, memoK = 0, drawnK = 0;
// 처음 크기를 잰 뒤에 그림을 그린다 (앨범이 아직 숨겨져 있으면 폭이 0이라 메모 글씨 크기를 정할 수 없다)
let sizedResolve;
const sized = new Promise(r => { sizedResolve = r; });
function resize() {
  const w = view.clientWidth, h = view.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  narrow = w < 640;
  camera.aspect = w / h;
  const f = narrow ? 0.86 : 0.5;                 // 펼친 두 쪽이 화면 폭에서 차지하는 몫
  const needW = 1.95 / f, needH = PH + 0.64;     // 위 여백 + 책 + 아래로 떨어진 그림자
  const viewH = Math.max(needH, needW / camera.aspect);
  camera.fov = 2 * Math.atan(viewH / 2 / CAM_D) / DEG;
  camera.position.set(0, -LIFT, CAM_D); camera.lookAt(0, -LIFT, 0);
  camera.updateProjectionMatrix();
  // 그림자 캔버스는 반 해상도면 충분하다 (흐리게 보이므로)
  const dpr = renderer.getPixelRatio();
  shadowCv.width = Math.max(1, Math.round(w * dpr / 2)); shadowCv.height = Math.max(1, Math.round(h * dpr / 2));
  shadowCv.style.filter = `blur(${Math.max(2, h * T.shadowBlur).toFixed(1)}px)`;
  pxPerUnit = w / (viewH * camera.aspect);
  // 펼친 두 쪽은 화면에서 약 1.9단위 폭으로 보인다 (가운데가 살짝 휘어서 2보다 조금 좁다)
  memoK = TEX_W / (1.9 * pxPerUnit);
  sizedResolve();
  // 휴대폰을 돌리는 등 크기가 크게 바뀌면 메모 글씨를 다시 맞춰 그린다
  if (drawnK && Math.abs(memoK - drawnK) / drawnK > 0.15) redrawAll();
  dirty = true;
}

// ── 움직임 ──
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) { if (sx(t) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return sy(t);
  };
}
const EASE_IO = bezier(0.65, 0, 0.35, 1);  // 버튼·키·누르기로 넘길 때
const EASE_OUT = bezier(0.23, 1, 0.32, 1); // 끌다가 손을 뗐을 때, 넘기는 중에 또 눌렀을 때
let p = START, target = START, tw = null, drag = null, dirty = true, raf = 0, dead = false;

function status() {
  const i = clamp(Math.round(target), 0, N - 1);
  onStatus?.(i);
}
function tweenTo(to, ease, dur) {
  target = to;
  if (reduce || dur <= 0) { p = to; tw = null; dirty = true; status(); return; }
  tw = { from: p, to, t0: performance.now(), dur, ease };
  status();
}
function go(to, moving = !!tw) {
  to = clamp(Math.round(to), 0, N - 1);
  if (to === target && (tw || p === to)) return;
  tweenTo(to, moving ? EASE_OUT : EASE_IO, T.dur * clamp(Math.abs(to - p), 0.5, 2.2));
}
function frame(now) {
  if (tw) {
    const k = clamp((now - tw.t0) / tw.dur, 0, 1);
    p = lerp(tw.from, tw.to, tw.ease(k));
    if (k >= 1) { p = tw.to; tw = null; }
    dirty = true;
  }
  if (dirty) {
    layout(p);
    // 그림자 장면을 먼저 그려 뒤 캔버스로 옮긴 다음, 같은 캔버스에 책을 그린다 (화면에는 책만 보인다)
    renderer.render(shadowScene, camera);
    sctx.clearRect(0, 0, shadowCv.width, shadowCv.height);
    sctx.drawImage(renderer.domElement, 0, 0, shadowCv.width, shadowCv.height);
    renderer.render(scene, camera);
    dirty = false;
  }
  raf = requestAnimationFrame(frame);
}

const onKey = e => {
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(target - 1); }
  if (e.key === 'ArrowRight') { e.preventDefault(); go(target + 1); }
};
view.addEventListener('keydown', onKey);
// 끌면 종이가 손가락을 따라 넘어가다 멈추고, 놓으면 가까운 쪽(빠르게 밀었으면 그 방향 쪽)에 선다.
// 끌지 않고 누르면 오른쪽은 다음, 왼쪽은 이전
const rubber = v => 0.14 * (1 - 1 / (1 + v * 2.5));
const onDown = e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const t = performance.now();
  drag = { x: e.clientX, p0: p, t0: t, base: tw ? target : Math.round(p), wasMoving: !!tw, moved: false, hist: [[t, e.clientX]] };
  tw = null;
  view.setPointerCapture(e.pointerId);
  view.classList.add('dragging');
};
const onMove = e => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 6) drag.moved = true;
  let np = drag.p0 - dx / (1.55 * pxPerUnit);
  if (np < 0) np = -rubber(-np); else if (np > N - 1) np = N - 1 + rubber(np - (N - 1));
  p = np; dirty = true;
  const t = performance.now(); drag.hist.push([t, e.clientX]);
  while (drag.hist.length > 2 && t - drag.hist[0][0] > 100) drag.hist.shift();
};
view.addEventListener('pointerdown', onDown);
view.addEventListener('pointermove', onMove);
function release(e) {
  if (!drag) return;
  const d = drag; drag = null; view.classList.remove('dragging');
  if (!d.moved) {
    if (e.type === 'pointerup' && performance.now() - d.t0 < 500) {
      const r = view.getBoundingClientRect();
      go(d.base + (e.clientX > r.left + r.width / 2 ? 1 : -1), d.wasMoving);
    } else go(Math.round(p), d.wasMoving);
    return;
  }
  const h = d.hist, [t0, x0] = h[0], [t1, x1] = h[h.length - 1];
  const v = (x1 - x0) / Math.max(1, t1 - t0); // px/ms
  let to = Math.abs(v) > 0.3 ? (v < 0 ? Math.floor(p) + 1 : Math.ceil(p) - 1) : Math.round(p);
  to = clamp(to, 0, N - 1);
  tweenTo(to, EASE_OUT, 240 + 460 * Math.min(1.2, Math.abs(to - p)));
}
view.addEventListener('pointerup', release);
view.addEventListener('pointercancel', release);

const ro = new ResizeObserver(resize);
ro.observe(view);
resize();
status();
raf = requestAnimationFrame(frame);

// 그림은 지금 장면에서 가까운 것부터 그린다. 손글씨 글꼴이 늦게 오면 한 번 더 그린다.
// 구글 글꼴은 한글을 글자 묶음(unicode-range)별 파일로 나눠 준다. 캔버스는 나중에 도착한 글자를 다시 그리지 않으므로,
// 메모에 쓰는 글자를 모두 넘겨 필요한 묶음을 다 받은 뒤에 그린다 (안 그러면 한두 글자만 다른 글꼴로 남는다)
const MEMO_TEXT = [...new Set(SPREADS.map(s => s.t + s.d).join(''))].join('');
const fontP = (FONT_READY || Promise.resolve())
  .then(() => (document.fonts ? document.fonts.load('40px "Nanum Pen Script"', MEMO_TEXT) : null))
  .catch(() => null);
let fontLate = false;
function redrawAll() {
  if (dead) return;
  drawnK = memoK;
  for (let k = 0; k < N; k++) drawSpread(k);
}
Promise.all([Promise.race([fontP, new Promise(r => setTimeout(() => { fontLate = true; r(); }, 1200))]), sized]).then(() => {
  if (dead) return;
  drawnK = memoK;
  const order = [...Array(N).keys()].sort((a, b) => Math.abs(a - START) - Math.abs(b - START));
  order.reduce((ch, k) => ch.then(() => (dead ? null : drawSpread(k))), Promise.resolve());
});
Promise.all([fontP, sized]).then(() => { if (fontLate) redrawAll(); });

// 페이지를 떠나면 그리기를 멈추고 GPU 자원을 돌려준다
function destroy() {
  dead = true;
  cancelAnimationFrame(raf);
  ro.disconnect();
  view.removeEventListener('keydown', onKey);
  view.removeEventListener('pointerdown', onDown);
  view.removeEventListener('pointermove', onMove);
  view.removeEventListener('pointerup', release);
  view.removeEventListener('pointercancel', release);
  for (const L of leaves) { L.fgeo.dispose(); L.bgeo.dispose(); L.egeo.dispose(); L.front.dispose(); L.back.dispose(); L.edge.dispose(); L.sh.material.dispose(); }
  for (const sp of spreads) { sp.R.dispose(); sp.L.dispose(); }
  blank.R.dispose(); blank.L.dispose();
  renderer.dispose();
  renderer.domElement.remove();
  shadowCv.remove();
}

return { go, prev: () => go(target - 1), next: () => go(target + 1), destroy };
}
