// 기도 섬 · 살아 있는 풍경: 섬에 심는 나무와 꽃(blender/plants.py), 분수에서 섬 끝까지 흐르는 물, 연못의 금붕어, 떠다니는 작은 섬(blender/garden.py), 디딤돌 길과 다리 난간(blender/land.py)
import * as THREE from 'three';
import { toy } from './toy.js';

const V3 = THREE.Vector3;
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ── 나무와 꽃 심기 ── */
const raw = (a) => (a.isInterleavedBufferAttribute ? [a.data.array, a.data.stride, a.offset] : [a.array, a.itemSize, 0]);
/** 파일에는 나무마다 모양이 한 벌씩만 있고, 섬마다 심을 자리 [x, y, z, 돌린 각, 크기] 가 적혀 있어요. 받은 뒤에 그 자리로 옮겨 섬과 한 덩어리로 합쳐요 (그릴 때는 섬 하나를 한 번에) */
export function plant(GEO, INFO) {
  Object.entries(INFO).forEach(([name, { plants }]) => {
    if (!plants) return;
    const bits = [[GEO[name], [0, 0, 0, 0, 1]]]; Object.entries(plants).forEach(([kind, spots]) => spots.forEach((at) => bits.push([GEO[`plant_${kind}`], at])));
    const sum = (f) => bits.reduce((n, [g]) => n + f(g), 0); const nv = sum((g) => g.attributes.position.count);
    const pos = new Float32Array(nv * 3); const nor = new Int8Array(nv * 4); const col = new Uint8Array(nv * 4); const idx = new Uint32Array(sum((g) => g.index.count)); let v = 0; let t = 0;
    bits.forEach(([g, [x, y, z, turn, size]]) => {
      const c = Math.cos(turn * Math.PI / 180); const s = Math.sin(turn * Math.PI / 180); const n = g.attributes.position.count; const from = g.index.array;
      const [P, ps, po] = raw(g.attributes.position); const [Q, qs, qo] = raw(g.attributes.normal); const [C, cs, co] = raw(g.attributes.color);
      for (let i = 0; i < n; i++) {
        const p = i * ps + po; const q = i * qs + qo; const k = i * cs + co; const o = v + i;
        pos[o * 3] = x + (c * P[p] + s * P[p + 2]) * size; pos[o * 3 + 1] = y + P[p + 1] * size; pos[o * 3 + 2] = z + (c * P[p + 2] - s * P[p]) * size;
        nor[o * 4] = c * Q[q] + s * Q[q + 2]; nor[o * 4 + 1] = Q[q + 1]; nor[o * 4 + 2] = c * Q[q + 2] - s * Q[q];
        col[o * 4] = C[k]; col[o * 4 + 1] = C[k + 1]; col[o * 4 + 2] = C[k + 2]; col[o * 4 + 3] = C[k + 3];
      }
      for (let i = 0; i < from.length; i++) idx[t + i] = from[i] + v;
      v += n; t += from.length;
    });
    const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(nv > 65535 ? idx : Uint16Array.from(idx), 1)); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
    g.computeBoundingSphere(); g.computeBoundingBox(); GEO[name] = g;
  });
}

/* ── 물길 ── */
/** 지나는 자리 [x, y, z, 반너비] 를 따라 흐르다가, 끝에서는 나아가던 쪽으로 포물선을 그리며 떨어지는 물 한 줄기. drop: 떨어지는 높이, reach: 앞으로 뻗는 거리, fade: 아래로 갈수록 스르르 사라지는지, rings: 첫머리에 물 떨어지는 물결이 있는지 */
function ribbon(way, { drop, reach, fade, rings }) {
  const P = way.map(([x, y, z, w]) => ({ p: new V3(x, y, z), w, a: 1 })); const a = P[P.length - 2].p; const b = P[P.length - 1]; const d = b.p.clone().sub(a).setY(0).normalize(); const K = fade ? 18 : 6;
  for (let i = 1; i <= K; i++) { const t = i / K; P.push({ p: new V3(b.p.x + d.x * reach * (1 - (1 - t) ** 2), b.p.y - drop * t ** 1.8, b.p.z + d.z * reach * (1 - (1 - t) ** 2)), w: b.w * (1 + (fade ? .30 : .1) * t), a: fade ? 1 - ss(.50, 1, t) : 1 - .6 * ss(.7, 1, t) }); }
  const pos = []; const flow = []; const idx = []; const C = 6; let run = rings ? 0 : 10; let side = null; // C: 가로로 나눈 칸
  P.forEach((q, i) => {
    const f = P[Math.min(P.length - 1, i + 1)].p; const e = P[Math.max(0, i - 1)].p; const t = f.clone().sub(e); const len = t.length() || 1; const fall = ss(.25, .85, -t.y / len); if (i) run += q.p.distanceTo(P[i - 1].p);
    if (Math.hypot(t.x, t.z) > .002) side = new V3(-t.z, 0, t.x).normalize();
    for (let j = 0; j <= C; j++) { const u = (j / C) * 2 - 1; pos.push(q.p.x + side.x * q.w * u, q.p.y - (1 - fall) * .004 * u * u, q.p.z + side.z * q.w * u); flow.push(u, run, fall, q.a); if (i && j) { const n = i * (C + 1) + j; idx.push(n - C - 2, n - 1, n - C - 1, n - 1, n, n - C - 1); } }
  });
  const n = pos.length / 3; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 4)); g.setIndex(idx);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(1), 4)); return g;
}
/** 물 한 줄기를 그려요. 섬 위에서는 물길로, 섬 끝에서는 폭포로 끊김 없이 이어져요 */
export function stream(parent, way, opt = {}) {
  const m = new THREE.Mesh(ribbon(way, { drop: 2.5, reach: .55, fade: true, rings: false, ...opt }), toy({ flow: true })); m.receiveShadow = true; m.renderOrder = 5; m.frustumCulled = false; parent.add(m); return m;
}

/* ── 금붕어 ── */
const FISH = { // [빛깔, 크기, 도는 폭(물 너비의 몇 배), 빠르기, 첫 자리, 가운데에서 비켜난 만큼]
  pond: [['fish_gold', .88, .44, .30, 0, [0, 0]], ['fish_koi', 1.02, .38, .25, 2.5, [-.03, .02]], ['fish_sun', .70, .30, .36, 4.3, [.05, -.03]]],
  pool: [['fish_gold', .74, .60, .24, .6, [0, 0]], ['fish_koi', .70, .62, .20, 2.9, [0, 0]], ['fish_sun', .62, .58, .27, 4.7, [0, 0]]], // 분수에서는 가운데 기둥을 돌아요
};
/** 물 [x, y, z, 돌린 각, 반너비, 반깊이] 에 금붕어를 풀어요. step(t) 으로 헤엄쳐요 */
export function school(parent, GEO, mat, [x, y, z, turn, a, b], kind = 'pond', from = 0) {
  const pond = new THREE.Group(); pond.position.set(x, y, z); pond.rotation.y = turn; parent.add(pond);
  const all = FISH[kind].map(([k, s, r, w, ph, [ox, oz]]) => { const m = new THREE.Mesh(GEO[k], mat); m.scale.setScalar(s); m.receiveShadow = true; pond.add(m); return { m, r, w, ph: ph + from, ox, oz }; });
  // 쉬었다 가듯 빨라졌다 느려졌다 하며 돌고, 도는 폭도 조금씩 달라져요
  const at = (f, t) => { const q = f.ph + t * f.w + .42 * Math.sin(t * .53 + f.ph * 2); const r = kind === 'pool' ? f.r - .115 * Math.cos(q * 4) : f.r * (1 + .16 * Math.sin(q * 2 + f.ph)); // 분수는 네 잎 모양이라 잎마다 바깥으로 부풀어요
    return [f.ox + Math.cos(q) * a * r, f.oz + Math.sin(q) * b * r]; };
  return { step(t) { all.forEach((f) => { const [px, pz] = at(f, t); const [qx, qz] = at(f, t + .12); f.m.position.set(px, Math.sin(t * 1.1 + f.ph) * .003, pz); f.m.rotation.y = Math.atan2(qx - px, qz - pz); }); } };
}

/* ── 디딤돌 길 ── */
const STONE = ['#FFF9EF', '#FAEDDF', '#F6ECF3', '#FFF3E8', '#ECEAF5', '#F8F1E2'].map((c) => new THREE.Color(c)); // 돌마다 조금씩 다른 빛깔
// 한 줄에 놓이는 돌: [모양, 옆으로, 앞뒤로, 돌린 각]. 일곱 줄이 되풀이돼요
const ROWS = [
  [['a', 0, 0, .04]],
  [['b', -.17, .01, -.05], ['c', .285, -.02, .3]],
  [['d', -.235, 0, .1], ['d', .225, .02, 3.3]],
  [['c', -.30, .02, 1.2], ['b', .15, -.01, 3.1]],
  [['a', .02, 0, 3.2]],
  [['b', -.18, -.01, 3.2], ['c', .28, .02, 2.2]],
  [['c', -.29, -.01, 4.2], ['b', .16, .01, .06]],
];
/** 디딤돌과, 그 틈에 난 풀과 이끼. 돌려준 함수에 줄 [{ x, z, dx, dz: 길이 나아가는 쪽, e: 1 이다가 길 끝에서 0 }] 을 주면 그 자리에 놓아요 */
export function trail(inst, GEO, max) {
  const flags = {}; ['a', 'b', 'c', 'd'].forEach((k, q) => { const m = inst(GEO[`flag_${k}`], max); for (let i = 0; i < max; i++) m.setColorAt(i, STONE[(i * 5 + (i >> 2) + q * 2) % 6]); flags[k] = m; });
  const grass = inst(GEO.edging, Math.ceil(max / 5)); const moss = inst(GEO.cushion, Math.ceil(max / 3)); const all = [...Object.values(flags), grass, moss]; const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  return (rows, rnd) => {
    all.forEach((m) => { m.count = 0; });
    rows.forEach(({ x, z, dx, dz, e }, k) => {
      const yaw = Math.atan2(dx, dz); const f = .30 + .70 * e; // 길 끝에서는 작아지며 구름에 잠겨요
      const put = (m, u, v, y, turn, s, tip = 0) => { o.position.set(x + dz * u + dx * v, y - .035 - (1 - e) * .34, z - dx * u + dz * v); o.rotation.set((rnd() - .5) * tip, yaw + turn, (rnd() - .5) * tip); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(m.count, o.matrix); m.count += 1; };
      ROWS[k % 7].forEach(([kind, u, v, turn]) => put(flags[kind], (u + (rnd() - .5) * .03) * f, v + (rnd() - .5) * .02, -rnd() * .022, turn + (rnd() - .5) * .10, (.95 + rnd() * .06) * f, .07));
      if (e <= .8) return;
      if (k % 5 === 2) put(grass, (Math.floor(k / 5) % 2 ? 1 : -1) * (.42 + rnd() * .05), .17, -.075, rnd() * 6.28, .92 + rnd() * .3); // 길섶의 풀은 왼쪽 오른쪽 번갈아
      else if (k % 3 === 0) put(moss, (rnd() - .5) * .5, .20, -.085, rnd() * 6.28, .85 + rnd() * .45);
    });
    all.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };
}

/* ── 다리 난간 ── */
const LOG = ['#DDB083', '#B07D55', '#F1D3A8'].map((c) => new THREE.Color(c)); const ROPE = ['#FFF3DC', '#D9B98C'].map((c) => new THREE.Color(c)); // 통나무: 위, 아래, 잘린 끝
/** 널빤지 양옆을 받치는 통나무와, 기둥 사이에 느슨하게 맨 밧줄. 아직 놓이지 않은 칸도 어디까지 이어질지 보여요. 돌려준 함수에 섬들을 주면 다리마다 놓아요. grow: 길에서 섬 쪽으로 뻗은 만큼 (0~1) */
export function railing(scene, inst, GEO, max) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), toy()); mesh.castShadow = mesh.receiveShadow = true; mesh.visible = mesh.frustumCulled = false; scene.add(mesh);
  const bars = inst(GEO.bridge_post, max * 4); const at = new THREE.Matrix4(); mesh.name = bars.name = 'bridge';
  return (node, grow = 1) => {
    const reach = (pts) => { const q = (pts.length - 1) * Math.max(.05, grow); const i = Math.floor(q); return i > pts.length - 2 ? pts : [...pts.slice(0, i + 1), pts[i].clone().lerp(pts[i + 1], q - i)]; };
    const pos = []; const nor = []; const col = []; const idx = []; let count = 0;
    const dot = (p, n, c) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b, 0); };
    // 점들을 따라 둥근 줄 하나를 이어요. seg: 둘레 칸 수, tint(둘레 몇째 칸, 위를 보는 정도, 길이 몇째 칸): 색, cap: 잘린 끝의 색
    const pipe = (whole, r, seg, tint, cap) => {
      const pts = reach(whole); const from = pos.length / 3; const last = pts.length - 1;
      pts.forEach((p, j) => {
        const t = pts[Math.min(j + 1, last)].clone().sub(pts[Math.max(0, j - 1)]).normalize(); const u = new V3(-t.z, 0, t.x).normalize(); const v = u.clone().cross(t);
        for (let q = 0; q < seg; q++) { const a = (q / seg) * Math.PI * 2; const e = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)); dot(p.clone().addScaledVector(e, r), e, tint(q, e.y, j)); }
      });
      for (let j = 0; j < last; j++) for (let q = 0; q < seg; q++) { const a = from + j * seg + q; const b = from + j * seg + ((q + 1) % seg); idx.push(a, a + seg, b, b, a + seg, b + seg); }
      if (cap) [[0, 1], [last, last - 1]].forEach(([i, k]) => {
        const out = pts[i].clone().sub(pts[k]).normalize(); const c = pos.length / 3; dot(pts[i].clone().addScaledVector(out, r * .35), out, cap);
        for (let q = 0; q < seg; q++) { const p = (from + i * seg + q) * 3; dot({ x: pos[p], y: pos[p + 1], z: pos[p + 2] }, out, cap); }
        for (let q = 0; q < seg; q++) { const a = c + 1 + q; const b = c + 1 + ((q + 1) % seg); if (i) idx.push(c, b, a); else idx.push(c, a, b); }
      });
    };
    node.forEach((n) => {
      const side = new V3(-n.dir.z, 0, n.dir.x); const along = (t, k, y) => { const p = n.at(t).addScaledVector(side, k * .335); p.y += y; return p; };
      const lamps = (n.info.lamps || []).filter((l) => Math.abs(l[3] - .34) < .01).map((l) => new V3(l[0], l[1] - .150, l[2]).applyMatrix4(n.g.matrixWorld)); // 문 앞 등불 기둥 둘 (build.py 의 post2)
      [-1, 1].forEach((k) => {
        const near = n.a.clone().addScaledVector(side, k * .33).addScaledVector(n.dir, -.02).setY(.315); const far = lamps.find((p) => Math.sign(p.clone().sub(n.b).dot(side)) === k) || along(1, k, .30); const foot = far.clone(); foot.y -= .345;
        pipe(Array.from({ length: 15 }, (_, j) => { const t = -.03 + 1.05 * j / 14; return along(t, k, -.055).lerp(foot, ss(.66, 1.02, t)); }), .040, 7, (q, up) => LOG[up > .1 ? 0 : 1], LOG[2]); // 섬 쪽 끝은 문 앞 등불 기둥 발치에 닿아요
        const mid = [.30, .68].map((t) => { const p = along(t, k, -.03); if (t <= grow) { bars.setMatrixAt(count, at.makeTranslation(p.x, p.y, p.z)); count += 1; } return p.setY(p.y + .262); });
        const hang = [near, ...mid, far]; const line = []; for (let j = 0; j < 3; j++) for (let q = 0; q < 9; q++) { const t = q / 9; const p = hang[j].clone().lerp(hang[j + 1], t); p.y -= .22 * t * (1 - t); line.push(p); } line.push(far);
        pipe(line, .0165, 6, (q, up, j) => ROPE[(q + j * 2) % 6 < 3 ? 0 : 1]); // 두 가닥을 꼰 밧줄
      });
    });
    bars.count = count; bars.instanceMatrix.needsUpdate = true; mesh.visible = node.length > 0;
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); mesh.geometry.dispose(); mesh.geometry = g;
  };
}

/* ── 떠다니는 작은 섬 ── */
// 자리는 손으로 정했어요: 큰 것·중간 것·부스러기를 섞고, 이름표와 다리는 가리지 않게
// 섬길 곁: [모양, 옆으로(그 섬이 있는 쪽이 +), 높이, 앞뒤(섬에서 앞으로 +), 크기, 돌린 각]
const TALL = [
  [['shroom', 2.02, .20, 3.05, .62, -.3], ['crumb', 2.45, -.05, 4.25, .42, 1]],
  [['pines', 1.92, .02, 3.05, .74, .2], ['crumbs', 2.36, .25, 1.75, .40, 0]],
  [['nest', 2.05, .25, 2.85, .56, -.2], ['crumb', 1.62, -.10, 3.95, .50, 2.4]],
  [['swing', 2.02, -.12, 3.55, .52, -.15], ['crumbs', 2.45, .10, 4.55, .40, 1.2]],
  [['bloom', 2.02, .20, 2.75, .50, .4], ['crumbs', 2.20, .00, 3.95, .44, 2]],
  [['lamp', 1.90, .02, 3.05, .62, -.1], ['crumb', 2.42, .20, 1.70, .34, 1.8]],
  [['mail', 2.04, .20, 2.90, .60, -.25], ['crumb', 2.42, -.05, 4.10, .46, .6]],
  [['spring', 1.90, .02, 3.05, .66, -.2], ['crumbs', 2.45, .10, 4.50, .38, 0]],
];
// 넓은 화면: 옆으로 = 큰 섬 바깥 끝에서 화면 끝까지를 0~1 로
const WIDE = [
  [['shroom', .55, .10, -.55, .74, -.3], ['crumb', .15, .25, 1.55, .50, 1]],
  [['pines', .62, .05, .10, .92, .2], ['crumbs', .18, .30, -1.60, .60, 0]],
  [['nest', .45, .30, .55, .62, -.2], ['crumb', .92, .05, -.70, .80, 2.4]],
  [['swing', .66, -.05, -.30, .86, -.15], ['crumbs', .20, .20, 1.60, .52, 1.2]],
  [['bloom', .46, .25, .80, .56, .4], ['crumbs', .86, .10, -.60, .66, 2]],
  [['lamp', .62, .00, -.25, .80, -.1], ['crumb', .12, .30, 1.50, .42, 1.8]],
  [['mail', .50, .20, .45, .68, -.25], ['crumbs', .95, .05, -.85, .74, .6]],
  [['spring', .64, .00, .00, .86, -.2], ['crumb', .16, .30, -1.65, .52, 0]],
];
// 마을 섬 곁: [모양, x, 높이, z, 크기, 돌린 각]. 십자가 뒤 하늘과, 넓은 화면의 오른쪽 위(그림 단추 자리)는 비워 둬요
const HOME = {
  tall: [['shroom', 3.02, -.12, 5.15, .50, -.3], ['crumbs', -3.02, .02, 4.75, .40, 0], ['crumb', 3.55, .42, 3.30, .34, 1], ['pines', -4.35, 1.75, -6.6, .52, .3], ['bloom', 4.45, 1.55, -5.6, .50, 0], ['crumb', 3.75, 2.55, -7.4, .56, 2]],
  wide: [['mail', -4.70, .10, 2.95, .66, .3], ['crumbs', -7.15, .05, 2.75, .60, 0], ['swing', -4.42, 1.98, -6.6, .50, -.2], ['crumb', 3.72, -.05, 3.05, .52, 1], ['bloom', 2.70, 3.25, -6.6, .50, .2], ['crumb', -3.70, 2.75, -7.0, .50, 2]],
  // 눕힌 휴대폰: 그림 단추가 없으니 오른쪽 위에도 띄우고, 왼쪽은 글에 내줘요
  low: [['mail', -4.70, .10, 2.95, .66, .3], ['crumbs', -7.15, .05, 2.75, .60, 0], ['swing', 4.72, 1.05, -5.6, .62, -.2], ['crumb', 3.72, -.05, 3.05, .52, 1], ['bloom', -4.55, 1.95, -6.2, .46, .2], ['crumb', -3.70, 2.75, -7.0, .50, 2]],
};
/** 작은 섬들을 띄워요. set(섬들, 화면 꼴) 로 자리를 잡고, step(t, 보고 있는 자리) 로 물에 뜬 듯 천천히 오르내려요. lamps: 저녁에 켤 불빛 [x, y, z, 크기] */
export function drift(scene, GEO, INFO) {
  const mat = toy({ thin: true }); const pool = {}; let on = []; let near = 9;
  const make = (k) => { const name = `mini_${k}`; const m = new THREE.Mesh(GEO[name], mat); m.receiveShadow = true; m.frustumCulled = false; if (INFO[name].way) stream(m, INFO[name].way, { drop: 2.3, reach: .42 }); scene.add(m); return m; };
  return {
    set(node, L) {
      const used = {}; on = []; near = L.wide ? 9 : 14; const lamps = []; // 세로 화면은 아래쪽으로 더 가까운 곳까지 보여요
      const put = ([k, , , , s, yaw], x, y, z, flip = 1) => {
        const list = (pool[k] ||= []); const n = (used[k] = (used[k] || 0) + 1); const m = list[n - 1] || (list.push(make(k)), list[n - 1]); m.scale.setScalar(s); m.rotation.set(0, yaw * flip, 0); m.position.set(x, y, z); m.updateMatrix(); on.push({ m, y, z, ph: x * 1.7 + z * .9 });
        (INFO[`mini_${k}`].lamps || []).forEach((l) => { const v = new V3(l[0], l[1], l[2]).applyMatrix4(m.matrix); lamps.push([v.x, v.y, v.z, l[3] * s * 1.7]); });
      };
      const long = L.W / L.H; const hide = { crumbs: L.wide && long < 1.42, mail: L.wide && long < (L.low ? 1.9 : 1.6), bloom: L.low ? long < 1.9 : L.tight }; // 첫 화면의 글이나 오른쪽 위 그림 단추가 그 자리까지 오는 화면(태블릿 가로, 낮은 창, 눕힌 작은 휴대폰)에서는 띄우지 않아요
      (L.low ? HOME.low : L.wide ? HOME.wide : HOME.tall).forEach((d) => { if (!hide[d[0]]) put(d, d[1], d[2], d[3]); });
      const edge = L.side + 1.84; const room = Math.max(.9, L.W / 2 - edge);
      node.forEach((n) => (L.wide ? WIDE : TALL)[n.i % 8].forEach((d) => put(d, n.s * (L.wide ? edge + room * d[1] : d[1]), d[2], n.pos.z + d[3], n.s)));
      Object.entries(pool).forEach(([k, list]) => list.forEach((m, i) => { if (i >= (used[k] || 0)) m.visible = false; })); return lamps;
    },
    // 땅이 둥글게 굽어서 화면 밖인지는 거리로 가려요
    step(t, focus) { on.forEach(({ m, y, z, ph }) => { const d = z - focus; m.visible = d > -33 && d < near; if (!m.visible) return; m.castShadow = d > -10; m.position.y = y + Math.sin(t * .55 + ph) * .055; m.rotation.z = Math.sin(t * .38 + ph * 2) * .016; }); },
  };
}
