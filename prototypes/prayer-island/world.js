// 기도 섬 · 3D 장면 (2026-12-23 시안)
// 모델: models/island.glb (blender/build.py 로 만든 것). 여기서는 섬을 놓고, 카메라·동물·다리를 움직이기만 해요.
// 스크롤은 가로채지 않아요. 페이지를 내린 만큼 카메라와 내 동물이 섬길을 따라 걸어요.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const outCubic = (t) => 1 - (1 - t) ** 3;
const inOut = (t) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
const rand = (seed) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
const V3 = THREE.Vector3;

export const PETS = ['rabbit', 'bear', 'lamb', 'cat', 'dog', 'fox'];
export const BRIDGE = 12; // 다리 한 개에 놓는 널빤지 수

// 지붕·문 색: 섬마다 다르게
const ROOFS = ['#F29A86', '#8FC2E6', '#F3C06B', '#A9D08F', '#C3A9E0', '#F0A3B6', '#7FC4BE', '#F0A56E'];
const DOORS = ['#5FB4DE', '#F0A37F', '#7FBF9A', '#F3C672', '#EE9DAE', '#8FA9DE'];

// 낮과 저녁 (해는 그리지 않고 하늘빛과 불빛만 바꿔요)
const SKY = {
  day: { top: '#A9D6F3', mid: '#DCEFFB', low: '#FFF3EA', mist: '#F8FAFF', c0: '#BFD2F0', c1: '#E6EEFB', c2: '#FFFFFF', haze: '#F3F6FC', sun: '#FFF1DE', sunI: 2.15, sky: '#E3F1FF', ground: '#FBE4D6', hemi: 1.72, night: 0, ray: .55 },
  eve: { top: '#7E8FD0', mid: '#B9B2E2', low: '#F8D6D2', mist: '#CFCBEC', c0: '#8E95CF', c1: '#B4B4E2', c2: '#E6D8EE', haze: '#CBC3E6', sun: '#FFD2BE', sunI: .95, sky: '#AEB7F0', ground: '#D9B4C6', hemi: 1.42, night: 1, ray: .20 },
};

// 모든 재질이 함께 쓰는 값
const U = {
  uTime: { value: 0 }, uCurve: { value: .0175 }, uFocusZ: { value: 0 }, uNight: { value: 0 }, uGrass: { value: null },
  uMist: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uHazeR: { value: new THREE.Vector2(11, 26) }, uSway: { value: 1 },
};

// 장난감 재질: 꼭짓점 색 + 땅 굽음 + 아래쪽은 구름에 잠김 + 지붕·문 색 바꾸기 + 창문 불
function toy({ roof, door, scarf, lit = 0 } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  const own = {
    uRoof: { value: new THREE.Color(roof || '#fff') }, uDoor: { value: new THREE.Color(door || '#fff') }, uScarf: { value: new THREE.Color(scarf || '#fff') },
    uTint: { value: new V3(roof ? 1 : 0, door ? 1 : 0, scarf ? 1 : 0) }, uLit: { value: lit }, uRise: { value: 0 },
  };
  m.userData.u = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uCurve, uFocusZ, uSway, uRise; uniform vec3 uRoof, uDoor, uScarf, uTint;
        varying vec3 vW; varying float vPid;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        vPid = floor(color.a * 255. + .5); vColor.a = 1.;
        #ifdef USE_INSTANCING_COLOR
          if (vPid != 12.) vColor.rgb = color.rgb; // 송이마다 다른 빛깔은 꽃잎에만
        #endif
        { float l = dot(vColor.rgb, vec3(.33, .5, .17));
          if (vPid == 1.) vColor.rgb = mix(vColor.rgb, uRoof * min(1.25, l / .36), uTint.x);
          else if (vPid == 2.) vColor.rgb = mix(vColor.rgb, uDoor * min(1.2, l / .26), uTint.y);
          else if (vPid == 8.) vColor.rgb = mix(vColor.rgb, uScarf * min(1.2, l / .40), uTint.z); }`)
      .replace('#include <project_vertex>', `
        vec4 wPos = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wPos = instanceMatrix * wPos;
        #endif
        wPos = modelMatrix * wPos;
        if (vPid > 10.5 && vPid < 12.5) wPos.x += uSway * clamp(wPos.y, 0., 1.6) * (sin(uTime * 1.2 + wPos.x * 1.3 + wPos.z * .9) * .014 + sin(uTime * 2.3 + wPos.x * 3.1) * .005);
        vW = wPos.xyz;
        vec4 cPos = wPos; float dz = cPos.z - uFocusZ;
        cPos.y -= uCurve * dz * dz;
        vec4 mvPosition = viewMatrix * cPos;
        gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uNight, uLit, uFocusZ; uniform vec3 uMist, uHaze; uniform vec2 uHazeR; uniform sampler2D uGrass;
        varying vec3 vW; varying float vPid;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pid = floor(vPid + .5); vec3 glow = vec3(0.);
        if (pid == 7.) diffuseColor.rgb *= .955 + .13 * texture2D(uGrass, vW.xz * .19).r;
        else if (pid == 3.) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .78, .40), uLit * .9); glow = uLit * vec3(.34, .22, .07) * (.7 + uNight * 1.1); }
        else if (pid == 4.) glow = vec3(.50, .34, .12) * (.12 + uNight * .60);
        else if (pid == 5.) { float w = sin(vW.x * 9. + sin(vW.z * 7. + uTime * 1.1) * 1.3 + uTime * .9) * sin(vW.z * 8. - uTime * 1.3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .98, 1.), smoothstep(.55, .95, w) * .55); }`)
      .replace('#include <opaque_fragment>', `
        { float fr = 1. - max(dot(normal, normalize(vViewPosition)), 0.); outgoingLight += diffuseColor.rgb * fr * fr * fr * mix(.30, .22, uNight) + glow; }
        #include <opaque_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uMist, (1. - smoothstep(-2.15, -.62, vW.y)) * .96);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, smoothstep(uHazeR.x, uHazeR.y, uFocusZ - vW.z) * .72);`);
  };
  m.customProgramCacheKey = () => 'toy';
  return m;
}

const TEX = new THREE.TextureLoader();
const loadTex = (url, repeat) => new Promise((ok, no) => TEX.load(url, (t) => { if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; ok(t); }, undefined, no));
// 투명한 가장자리가 지저분해지지 않게, 색에 투명도를 미리 곱해서 올려요
const loadSheet = (url) => loadTex(url).then((t) => { t.premultiplyAlpha = true; t.anisotropy = 4; t.needsUpdate = true; return t; });

/** 다리 상태 하나: 섬 i 의 자리, 문 앞, 다리 시작 */
export async function createWorld({ canvas, isles, pet = 'rabbit', reduced = false, onProgress }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor('#DCEFFB');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 2, 90);

  const base = new URL('models/', document.baseURI).href;
  const [gltf, puffTex, seaTex, dayTex] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}island.glb`, (e) => onProgress?.(e.total ? e.loaded / e.total : 0)),
    loadTex(`${base}puffs.webp`), loadTex(`${base}sea.webp`, true), loadSheet(`${base}heaven-day.webp`),
  ]);
  puffTex.colorSpace = THREE.SRGBColorSpace; U.uGrass.value = seaTex;

  // 모델 꺼내기: 압축된 정수 좌표를 그대로 쓰지 않고 실제 크기로 풀어 둬요
  const GEO = {}; const INFO = {};
  gltf.scene.children.slice().forEach((o) => {
    const g = o.geometry; const p = g.attributes.position; const k = o.scale.x; const a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i) * k; a[i * 3 + 1] = p.getY(i) * k; a[i * 3 + 2] = p.getZ(i) * k; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeBoundingSphere(); g.computeBoundingBox();
    GEO[o.name] = g; INFO[o.name] = { ...o.userData, at: o.position.clone() };
  });

  /* ── 빛 ── */
  const sun = new THREE.DirectionalLight('#fff', 2); const LIGHT = new V3(-.52, 1, .50).normalize();
  sun.castShadow = true; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3.2; sun.shadow.intensity = .62;
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 1.6);
  scene.add(sun, sun.target, hemi);

  /* ── 하늘: 화면 전체에 까는 그라데이션 + 위에서 내려오는 옅은 빛줄기 (해는 없음) ── */
  const skyU = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uHor: { value: .6 }, uRay: { value: .5 }, uAsp: { value: 1 }, uTime: U.uTime };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: skyU, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 uTop, uMid, uLow; uniform float uHor, uRay, uAsp, uTime;
      float ray(vec2 p, float x, float w, float sl){ float d = (p.x - x + (1. - p.y) * sl) / (w * (1.25 - p.y * .55)); return exp(-d * d); }
      void main(){ float t = clamp((vUv.y - uHor) / max(.08, 1. - uHor), 0., 1.);
        vec3 c = mix(uLow, uMid, smoothstep(0., .42, t)); c = mix(c, uTop, smoothstep(.30, 1.05, t));
        vec2 p = vec2((vUv.x - .5) * min(uAsp, 1.4), vUv.y); float r = ray(p, -.16, .050, -.34) * .8 + ray(p, .02, .085, -.34) + ray(p, .21, .042, -.34) * .7 + ray(p, .40, .10, -.34) * .6;
        c = mix(c, vec3(1., .985, .955), clamp(r * uRay * smoothstep(-.25, .55, t) * .62, 0., .75));
        gl_FragColor = vec4(c, 1.);\n #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  /* ── 구름바다 ── */
  const curveGLSL = 'uniform float uCurve, uFocusZ; float bend(float z){ float d = z - uFocusZ; return uCurve * d * d; }';
  const seaU = { uSea: { value: seaTex }, uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uHaze: U.uHaze, uTime: U.uTime, uCurve: U.uCurve, uFocusZ: U.uFocusZ };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(110, 64, 56, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: seaU,
    vertexShader: `${curveGLSL} uniform sampler2D uSea; uniform float uTime; varying vec3 vP;
      void main(){ vec3 p = (modelMatrix * vec4(position, 1.)).xyz; float h = texture2D(uSea, p.xz * .072 + uTime * vec2(.0012, .0007)).r; p.y += (h - .5) * .75; vP = p; p.y -= bend(p.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform sampler2D uSea; uniform vec3 uC0, uC1, uC2, uHaze; uniform float uTime, uFocusZ; varying vec3 vP;
      void main(){ vec2 p = vP.xz; float a = texture2D(uSea, p * .072 + uTime * vec2(.0012, .0007)).r; float b = texture2D(uSea, mat2(.8, -.6, .6, .8) * p * .043 + .37 + uTime * vec2(-.0009, .0011)).r;
        float t = clamp(a * .58 + b * .52 - .02, 0., 1.); vec3 c = mix(uC0, uC1, smoothstep(.0, .42, t)); c = mix(c, uC2, smoothstep(.34, .82, t));
        c = mix(c, uHaze, smoothstep(8., 21., uFocusZ - vP.z) * .92); gl_FragColor = vec4(c, 1.);\n #include <colorspace_fragment>
      }`,
  }));
  sea.position.y = -2.35; sea.frustumCulled = false; sea.renderOrder = -5; scene.add(sea);

  /* ── 구름 덩이: 화면을 보는 판에 부드러운 구름 그림. 가장자리가 스르르 풀려요 ── */
  function puffLayer(max) {
    const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const at = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); const sz = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    g.setAttribute('aAt', at); g.setAttribute('aSz', sz); g.instanceCount = 0;
    const u = { uMap: { value: puffTex }, uLo: seaU.uC1, uHi: seaU.uC2, uHaze: U.uHaze, uTime: U.uTime, uCurve: U.uCurve, uFocusZ: U.uFocusZ, uFade: { value: 1 }, uSoft: { value: -2.12 }, uOff: { value: new V3() }, uK: { value: 1 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false,
      vertexShader: `${curveGLSL} attribute vec4 aAt, aSz; uniform float uTime, uK; uniform vec3 uOff; varying vec2 vUv, vQ; varying float vA, vD, vH;
        void main(){ vec3 c = aAt.xyz * uK + uOff; float ph = aAt.w; c.x += sin(uTime * .05 + ph * 6.28) * .55; c.y += sin(uTime * .16 + ph * 9.) * .05; vD = uFocusZ - c.z; float upY = max(.55, viewMatrix[1][1]); float f = fract(ph * 7.31) > .5 ? -1. : 1.;
          c.y += position.y * aSz.y * uK / upY; vH = c.y; c.y -= bend(c.z); vec4 v = viewMatrix * vec4(c, 1.); v.x += position.x * aSz.x * uK; gl_Position = projectionMatrix * v;
          float k = floor(fract(ph * 3.77) * 4.); vec2 cell = vec2(mod(k, 2.), floor(k / 2.)); vUv = (cell + vec2(f > 0. ? uv.x : 1. - uv.x, uv.y)) * .5; vQ = uv; vA = aSz.z; }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uLo, uHi, uHaze; uniform float uFade, uSoft; varying vec2 vUv, vQ; varying float vA, vD, vH;
        void main(){ vec4 t = texture2D(uMap, vUv); float l = clamp((t.r - .62) / .38, 0., 1.); vec3 c = mix(uLo, uHi, l); c = mix(c, uHaze, smoothstep(7., 20., vD) * .8);
          vec2 e = smoothstep(vec2(0.), vec2(.20), vQ) * smoothstep(vec2(0.), vec2(.20), 1. - vQ); float a = t.a * vA * uFade * e.x * e.y * smoothstep(uSoft, uSoft + .85, vH); if (a < .004) discard; gl_FragColor = vec4(c, a);\n #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.userData = { at, sz, g, u, max };
    m.setAll = (list) => { list.sort((a, b) => a[2] - b[2]); const n = Math.min(max, list.length); for (let i = 0; i < n; i++) { const [x, y, z, w, h, a, ph] = list[i]; at.setXYZW(i, x, y, z, ph); sz.setXYZW(i, w, h, a, 0); } g.instanceCount = n; at.needsUpdate = sz.needsUpdate = true; };
    return m;
  }
  const puffs = puffLayer(620); puffs.renderOrder = 6; scene.add(puffs);
  const farPuffs = puffLayer(40); farPuffs.renderOrder = -9; farPuffs.userData.u.uSoft.value = -9; scene.add(farPuffs);

  /* ── 섬이 구름에 드리우는 옅은 그늘 ── */
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color('#9FB2DE') }, uCurve: U.uCurve, uFocusZ: U.uFocusZ, uNight: U.uNight }, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, depthTest: false,
    vertexShader: `${curveGLSL} varying vec2 vUv; void main(){ vUv = uv; vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); p.y -= bend(p.z); gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: 'uniform vec3 uC; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float a = 1. - smoothstep(.1, 1., d); gl_FragColor = vec4(uC, a * a * .50);\n #include <colorspace_fragment>\n }',
  }), isles.length + 1); shade.frustumCulled = false; shade.renderOrder = -4; scene.add(shade);

  /* ── 섬들 ── */
  const N = isles.length;
  const home = new THREE.Mesh(GEO.home, toy({ roof: ROOFS[0] })); home.castShadow = home.receiveShadow = true; scene.add(home);
  const HOME = INFO.home; const bell = new THREE.Mesh(GEO.bell, toy()); bell.position.fromArray(HOME.bell); bell.castShadow = true; scene.add(bell);

  /* ── 멀리 보이는 하늘 마을: 미리 그려 둔 그림(낮·저녁)을 구름 위에 세우고, 물빛만 흐르게 해요. 1 = 마을 너비 ── */
  const heaven = (() => {
    const W = 1120; const H = 1090; const pos = []; const uv = []; const bob = []; const idx = [];
    const quad = (px, py, w, h, x, y, k, ph, amp) => { const n = pos.length / 3; [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b]) => { pos.push(x + (a - .5) * w * k / 1000, y + (b - .5) * h * k / 1000, 0); uv.push((px + a * w) / W, 1 - (py + (1 - b) * h) / H); bob.push(ph, amp); }); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    quad(0, 900, 190, 190, -.585, .305, .92, 0, .010); quad(190, 900, 190, 190, .590, .430, .84, 2.4, .012); quad(0, 0, 1120, 890, 0, .185, 1, 0, 0);
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aBob', new THREE.Float32BufferAttribute(bob, 2));
    const u = { uDay: { value: dayTex }, uEve: { value: dayTex }, uSea: { value: seaTex }, uHaze: U.uHaze, uNight: U.uNight, uTime: U.uTime, uAt: { value: new V3() }, uK: { value: 1 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, premultipliedAlpha: true, depthWrite: false,
      vertexShader: 'attribute vec2 aBob; uniform vec3 uAt; uniform float uK, uTime; varying vec2 vUv, vP; varying float vTown; void main(){ vUv = uv; vP = position.xy; vTown = 1. - step(.001, aBob.y); vec4 v = viewMatrix * vec4(uAt, 1.); v.xy += (position.xy + vec2(0., sin(uTime * .55 + aBob.x) * aBob.y)) * uK; gl_Position = projectionMatrix * v; }',
      fragmentShader: `uniform sampler2D uDay, uEve, uSea; uniform vec3 uHaze; uniform float uNight, uTime; varying vec2 vUv, vP; varying float vTown;
        void main(){ vec4 d = texture2D(uDay, vUv); vec4 t = mix(d, texture2D(uEve, vUv), uNight);
          float w = vTown * step(abs(vP.x), mix(.076, .030, smoothstep(-.10, .42, vP.y))) * smoothstep(.02, .10, d.b - d.r); t.rgb += w * t.a * (texture2D(uSea, vec2(vP.x * 5., vP.y * 1.2 + uTime * .05)).r - .46) * .55 * (1. - .4 * uNight);
          t.rgb = mix(t.rgb, pow(uHaze, vec3(1. / 2.2)) * t.a, .08 + .30 * vTown * smoothstep(.20, -.10, vP.y)); t *= mix(1., smoothstep(-.185, -.035, vP.y), vTown); gl_FragColor = t; }` }));
    m.frustumCulled = false; m.renderOrder = -8; scene.add(m); loadSheet(`${base}heaven-eve.webp`).then((t) => { u.uEve.value = t; });
    const bank = puffLayer(30); bank.renderOrder = -6; bank.userData.u.uSoft.value = -99; bank.userData.u.uCurve = bank.material.uniforms.uCurve = { value: 0 }; scene.add(bank);
    m.setAt = (x, y, z, k) => { u.uAt.value.set(x, y, z); u.uK.value = k; bank.userData.u.uOff.value.set(x, y, z + 1); bank.userData.u.uK.value = k; };
    m.bank = bank; return m;
  })();

  const TYPES = [1, 2, 3, 4, 5, 6];
  const node = isles.map((p, i) => {
    const type = `islet_${TYPES[i % 6]}`; const g = new THREE.Group();
    const mat = toy({ roof: ROOFS[(i * 3 + 1) % ROOFS.length], door: DOORS[(i * 2 + 1) % DOORS.length], lit: p.answered || p.count >= BRIDGE ? 1 : 0 });
    const mesh = new THREE.Mesh(GEO[type], mat); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); scene.add(g);
    const n = { i, p, type, info: INFO[type], g, mesh, mat, laid: Math.min(p.count, BRIDGE), extra: Math.max(0, p.count - BRIDGE), lit: mat.userData.u.uLit, gifts: [] };
    if (p.answered) { const gl = new THREE.Mesh(GEO.garland, toy()); gl.castShadow = true; gl.scale.setScalar(.72); gl.position.set(0, .0, n.info.dock[2] - .42); g.add(gl); n.garland = gl; }
    return n;
  });

  // 여러 번 되풀이되는 것들은 한꺼번에 그려요
  const inst = (geo, count, mat = toy()) => { const m = new THREE.InstancedMesh(geo, mat, count); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
  const planks = inst(GEO.plank, N * BRIDGE + 1); const slabs = inst(GEO.slab, 420); const posts = inst(GEO.post, N * 2 + 2); const pebbles = inst(GEO.pebble, 60); const blooms = inst(GEO.bridge_flower, N * 8 + 1);
  const railMat = toy(); const rails = new THREE.Mesh(new THREE.BufferGeometry(), railMat); rails.castShadow = rails.receiveShadow = true; rails.frustumCulled = false; scene.add(rails);

  /* ── 광장 꽃밭: 끝난 기도 하나에 꽃 한 송이. 누구의 어떤 기도였는지는 드러내지 않아요 (빛깔은 자리마다 정해 둔 것) ── */
  const BED = HOME.bed; const TINT = ['#FFD3DD', '#FFE9B4', '#FFFFFF', '#E3D6F8', '#FFD6C0'].map((c) => new THREE.Color(c));
  const bed = inst(GEO.bed_bloom, BED.length); BED.forEach((_, i) => bed.setColorAt(i, TINT[(i * 3 + (i >> 2)) % 5]));
  const bedMid = BED.reduce((v, p) => v.add(new V3(...p)), new V3()).divideScalar(BED.length);

  /* ── 떨어지는 물: 섬 가장자리에서 구름으로 ── */
  const fall = (() => {
    const a = new V3().fromArray(HOME.fall[0]); const b = new V3().fromArray(HOME.fall[1]); const d = b.clone().sub(a).setY(0).normalize(); const s = new V3(-d.z, 0, d.x); const pos = []; const uv = []; const idx = []; const K = 22;
    for (let i = 0; i <= K; i++) { const t = i / K; const c = b.clone().addScaledVector(d, .10 + .42 * (1 - Math.exp(-3 * t))); c.y = .0 - 2.55 * t ** 1.7 - .02; const w = .17 + .12 * t; pos.push(...c.clone().addScaledVector(s, w).toArray(), ...c.clone().addScaledVector(s, -w).toArray()); uv.push(0, t, 1, t); if (i < K) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSea: { value: seaTex }, uTime: U.uTime, uCurve: U.uCurve, uFocusZ: U.uFocusZ, uNight: U.uNight },
      vertexShader: `${curveGLSL} varying vec2 vUv; void main(){ vUv = uv; vec4 p = modelMatrix * vec4(position, 1.); p.y -= bend(p.z); gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: `uniform sampler2D uSea; uniform float uTime, uNight; varying vec2 vUv; void main(){ float n = texture2D(uSea, vec2(vUv.x * .22 + .1, vUv.y * .30 - uTime * .16)).r * .6 + texture2D(uSea, vec2(vUv.x * .35 + .5, vUv.y * .42 - uTime * .23)).r * .4;
        float e = smoothstep(0., .16, vUv.x) * (1. - smoothstep(.84, 1., vUv.x)); vec3 c = mix(vec3(.36, .70, .90), vec3(1.), smoothstep(.36, .66, n + vUv.y * .25)); c = mix(c, c * vec3(.72, .72, .95), uNight * .7); gl_FragColor = vec4(c, e * (1. - smoothstep(.62, 1., vUv.y)) * .95);\n #include <colorspace_fragment>\n }` }));
    m.renderOrder = 5; scene.add(m); return m;
  })();

  /* ── 불빛 번짐 (저녁) ── */
  const glows = (() => {
    const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const at = new THREE.InstancedBufferAttribute(new Float32Array(160 * 4), 4); g.setAttribute('aAt', at); g.instanceCount = 0;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uCurve: U.uCurve, uFocusZ: U.uFocusZ, uNight: U.uNight },
      vertexShader: `${curveGLSL} attribute vec4 aAt; varying vec2 vUv; varying float vA; void main(){ vUv = uv; vec3 c = aAt.xyz; vA = 1. - smoothstep(5., 13., uFocusZ - c.z); c.y -= bend(c.z); vec4 v = viewMatrix * vec4(c, 1.); v.z += .25; v.xy += position.xy * aAt.w * 2.9; gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'uniform float uNight; varying vec2 vUv; varying float vA; void main(){ float d = clamp(1. - length(vUv - .5) * 2., 0., 1.); gl_FragColor = vec4(vec3(1., .66, .30) * d * d * d * (.05 + .32 * uNight) * vA, 1.);\n #include <colorspace_fragment>\n }' }));
    m.frustumCulled = false; m.renderOrder = 7; scene.add(m); m.setAll = (l) => { l.slice(0, 160).forEach((p, i) => at.setXYZW(i, ...p)); g.instanceCount = Math.min(160, l.length); at.needsUpdate = true; }; return m;
  })();

  /* ── 꽃잎 (다리가 놓일 때·종이 울릴 때) ── */
  const petals = (() => {
    const MAX = 90; const g = new THREE.CircleGeometry(.055, 7); g.scale(1, .68, 1); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true }), MAX); m.frustumCulled = false; m.count = 0; m.renderOrder = 8; scene.add(m);
    const C = ['#FFC9D3', '#FFE0B8', '#FFFFFF', '#FFD9E0', '#FFF1C9'].map((c) => new THREE.Color(c)); for (let i = 0; i < MAX; i++) m.setColorAt(i, C[i % C.length]);
    const P = []; const o = new THREE.Object3D();
    m.burst = (at, n, spread = 1, up = 1.6) => { if (reduced) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; const r = Math.random() * spread; P.push({ x: at.x + Math.cos(a) * r * .3, y: at.y + .1, z: at.z + Math.sin(a) * r * .3, vx: Math.cos(a) * r * 1.1, vy: up * (.6 + Math.random() * .6), vz: Math.sin(a) * r * 1.1, r: Math.random() * 6, w: (Math.random() - .5) * 7, t: 0, l: 1.5 + Math.random() * 1.0 }); } while (P.length > MAX) P.shift(); };
    m.step = (dt) => { for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.l) { P.splice(i, 1); continue; } p.vy -= 2.6 * dt; p.vy = Math.max(p.vy, -.55); p.vx *= 1 - 1.4 * dt; p.vz *= 1 - 1.4 * dt; p.x += p.vx * dt + Math.sin(p.t * 5 + p.r) * .004; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; }
      P.forEach((p, i) => { const dz = p.z - U.uFocusZ.value; o.position.set(p.x, p.y - U.uCurve.value * dz * dz, p.z); o.rotation.set(p.r, p.r * .7, p.r * .4); o.scale.setScalar(clamp(p.t * 8) * clamp((p.l - p.t) * 2.4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.count = P.length; m.instanceMatrix.needsUpdate = true; };
    m.alive = () => P.length > 0; return m;
  })();

  /* ── 자리 잡기: 휴대폰은 한 줄(좌우로 번갈아), 넓은 화면은 길 양쪽 두 줄 ── */
  const L = { wide: false, W: 5.8, H: 10, D: 6.3, z0: 8.4, A: 1.95, side: .95, rot: .2, zEnd: 0 };
  const gate = 3.35; // 마을 섬 앞쪽 끝
  function pathX(z) {
    if (z <= gate) return 0;
    if (L.wide) return .55 * Math.sin((z - gate) * .72) * ss(gate, gate + 3, z);
    const s0 = -1; if (z < L.z0) return lerp(0, -s0 * L.A, ss(gate, L.z0, z));
    const k = (z - L.z0) / L.D; const i = Math.floor(k);
    if (i >= N - 1) { const s = i === N - 1 ? (i % 2 ? 1 : -1) : 0; const from = -((N - 1) % 2 ? 1 : -1) * L.A; return i === N - 1 ? lerp(from, 0, ss(0, 1, k - i)) : 0 * s; }
    const s = i % 2 ? 1 : -1; return -s * L.A * Math.cos(Math.PI * (k - i));
  }
  const dir = (z) => { const e = .05; const dx = pathX(z + e) - pathX(z - e); const l = Math.hypot(dx, 2 * e); return [dx / l, 2 * e / l]; };
  const O = new THREE.Object3D();
  const put = (m, i, x, y, z, ry, s) => { O.position.set(x, y, z); O.rotation.set(0, ry, 0); if (typeof s === 'number') O.scale.setScalar(s); else O.scale.set(...s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };

  function place() {
    const rnd = rand(5); const cl = []; const glow = []; const railPos = []; const railIdx = []; const railCol = []; const railNor = [];
    const pushLamps = (info, M) => (info.lamps || []).forEach((l) => { const v = new V3(l[0], l[1], l[2]).applyMatrix4(M); glow.push([v.x, v.y, v.z, l[3]]); });
    home.updateMatrixWorld(); pushLamps(HOME, home.matrixWorld);
    let np = 0;
    node.forEach((n) => {
      const s = n.i % 2 ? 1 : -1; const z = L.z0 + n.i * L.D; const x = s * L.side; const ry = -s * L.rot;
      n.s = s; n.pos = new V3(x, 0, z); n.ry = ry; n.g.position.copy(n.pos); n.g.rotation.y = ry; n.g.updateMatrixWorld(true);
      n.dock = new V3(...n.info.dock).applyMatrix4(n.g.matrixWorld); n.top = new V3(...n.info.top).applyMatrix4(n.g.matrixWorld);
      // 다리가 닿는 길 위의 점
      const pz = L.wide ? z + 1.95 : z + 3.50; const P = new V3(pathX(pz), -.02, pz); const d = n.dock.clone().sub(P).setY(0); const len = d.length(); d.normalize();
      n.join = P; n.a = P.clone().addScaledVector(d, .36); n.b = n.dock.clone(); n.dir = d; n.len = n.a.distanceTo(n.b); n.yaw = Math.atan2(-d.z, d.x);
      n.at = (t) => { const v = n.a.clone().lerp(n.b, t); v.y += .17 * 4 * t * (1 - t) + .035; return v; };
      n.mid = n.at(.5); pushLamps(n.info, n.g.matrixWorld);
      // 난간 두 줄: 아직 놓이지 않은 칸도 어디까지 이어질지 보이게
      const side = new V3(-d.z, 0, d.x); const S = 12; const w = .042; const h = .036;
      [-1, 1].forEach((k) => { const st = railPos.length / 3; for (let j = 0; j <= S; j++) { const c = n.at(j / S).addScaledVector(side, k * .245); c.y -= .085; [[-w, -h], [w, -h], [w, h], [-w, h]].forEach(([u, v]) => { railPos.push(c.x + side.x * u, c.y + v, c.z + side.z * u); railNor.push(side.x * Math.sign(u) * .6, Math.sign(v) * .8, side.z * Math.sign(u) * .6); const t = v > 0 ? 1 : .72; railCol.push(.96 * t, .93 * t, .97 * t, 0); }); }
        for (let j = 0; j < S; j++) for (let q = 0; q < 4; q++) { const a = st + j * 4 + q; const b = st + j * 4 + ((q + 1) % 4); railIdx.push(a, b, a + 4, b, b + 4, a + 4); } });
      // 길 쪽 기둥
      [-1, 1].forEach((k) => { const c = n.a.clone().addScaledVector(side, k * .33).addScaledVector(d, -.02); put(posts, np++, c.x, -.04, c.z, 0, .92); glow.push([c.x, .50, c.z, .30]); });
      // 섬을 받치는 구름
      const r = n.info.r; for (let j = 0; j < 9; j++) { const a = -.35 + (j / 8) * (Math.PI + .7); const f = .95 + rnd() * .35; const front = Math.sin(a); cl.push([x + Math.cos(a) * r[0] * f, -1.36 - rnd() * .34 - front * .06, z + Math.sin(a) * r[1] * f + .30, 2.6 + rnd() * 1.4, 1.40 + rnd() * .5, .80 + rnd() * .16, rnd()]); }
      for (let j = 0; j < 3; j++) cl.push([x + (rnd() - .5) * 3.2, -1.25, z - r[1] * (1.0 + rnd() * .5), 2.6 + rnd(), 1.4, .6, rnd()]);
      put(shade, n.i, x + .55, -2.05, z + .1, 0, [r[0] * 3.3, 1, r[1] * 3.1]);
    });
    posts.count = np; posts.instanceMatrix.needsUpdate = true;
    put(shade, N, .7, -2.25, .3, 0, [HOME.r[0] * 2.9, 1, HOME.r[1] * 2.8]); shade.instanceMatrix.needsUpdate = true;
    const rg = rails.geometry; rg.setIndex(railIdx); rg.setAttribute('position', new THREE.Float32BufferAttribute(railPos, 3)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(railNor, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(railCol, 4));
    // 징검돌 길
    L.zEnd = L.z0 + (N - 1) * L.D; let k = 0; let z = gate - .02; const last = L.zEnd + (L.wide ? 4.2 : 5.4);
    while (z < last && k < 420) { const [dx, dzz] = dir(z); const r = rnd(); const e = clamp((last - z) / 2.6, 0, 1); const f = .30 + .70 * e; put(slabs, k++, pathX(z) + (r - .5) * .05, -.035 - r * .02 - (1 - e) * .34, z, Math.atan2(dx, dzz) + (r - .5) * .16, [(.62 + r * .05) * f, .8, .66 * (.5 + .5 * e)]); z += .405 * dzz; }
    slabs.count = k; slabs.instanceMatrix.needsUpdate = true;
    // 떠다니는 작은 돌
    let pb = 0; node.forEach((n) => { for (let j = 0; j < 3; j++) { const a = (rnd() - .2) * 2.4 * n.s; const f = 1.35 + rnd() * .4; put(pebbles, pb++, n.pos.x + Math.sin(a) * n.info.r[0] * f * (L.wide ? 1 : .78), -.35 - rnd() * .8, n.pos.z - Math.cos(a) * n.info.r[1] * f, rnd() * 6, .5 + rnd() * .7); } }); pebbles.count = Math.min(60, pb); pebbles.instanceMatrix.needsUpdate = true;
    // 마을 섬 둘레 구름과 넓은 구름밭
    for (let j = 0; j < 22; j++) { const a = -.5 + (j / 21) * (Math.PI + 1.0); const f = .96 + rnd() * .28; cl.push([Math.cos(a) * HOME.r[0] * f, -1.62 - rnd() * .4, Math.sin(a) * HOME.r[1] * f + .35, 3.0 + rnd() * 1.6, 1.7 + rnd() * .6, .85, rnd()]); }
    const f1 = HOME.fall[1]; for (let j = 0; j < 4; j++) cl.push([f1[0] - .35 + rnd() * .5, -1.86 + rnd() * .12, f1[2] + .6 + rnd() * .3, 1.7 + rnd() * .7, 1.1 + rnd() * .3, .9, rnd()]);
    const span = (L.wide ? 13 : 7.5); for (let zz = -17; zz < last + 9; zz += L.wide ? .62 : .80) { const w = 3.6 + rnd() * 3.4; cl.push([(rnd() * 2 - 1) * span, -1.92 + rnd() * .22, zz, w, w * (.34 + rnd() * .10), .40 + rnd() * .34, rnd()]); }
    puffs.setAll(cl); glows.setAll(glow);
    // 먼 하늘의 구름, 그리고 하늘 마을을 받치는 구름 (마을 너비를 1로)
    const far = []; const cz = -30;
    const bk = []; for (let j = 0; j < 13; j++) { const q = (j / 12 - .5) * 2; bk.push([q * .66 + (rnd() - .5) * .05, -.085 + Math.abs(q) ** 3 * .035 - (j % 2) * .035 - rnd() * .02, .0, .36 + rnd() * .10, .185 + rnd() * .04, .98, rnd()]); }
    for (let j = 0; j < 9; j++) { const q = (j / 8 - .5) * 2; bk.push([q * .84, -.165 - rnd() * .03, .02, .46 + rnd() * .12, .21 + rnd() * .05, .95, rnd()]); }
    heaven.bank.setAll(bk);
    for (let j = 0; j < 15; j++) far.push([(j / 14 - .5) * (L.wide ? 44 : 22) + (rnd() - .5) * 2, (L.wide ? -2.6 : -2.0) + rnd() * 1.1 + (j % 3 ? 0 : .7), cz + 1.5 + rnd() * 4, 7 + rnd() * 4, 3.0 + rnd() * 1.4, .82, rnd()]);
    farPuffs.setAll(far); farPuffs.userData.u.uCurve = { value: 0 }; farPuffs.material.uniforms.uCurve = { value: 0 }; aimHeaven();
    node.forEach(layPlanks); syncGifts();
  }

  /* ── 다리 널빤지 ── */
  const plankY = (n) => n.yaw;
  function setPlank(n, j, y = 0, rz = 0, sq = 1) { const t = (j + .5) / BRIDGE; const c = n.at(t); const e = n.at(Math.min(1, t + .04)).sub(n.at(Math.max(0, t - .04))); const slope = Math.atan2(e.y, Math.hypot(e.x, e.z)); O.position.set(c.x, c.y + y, c.z); O.rotation.set(0, plankY(n), 0); O.rotateZ(slope + rz); O.scale.set((n.len / BRIDGE) / .205 , sq, .64); O.updateMatrix(); planks.setMatrixAt(n.i * BRIDGE + j, O.matrix); }
  const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  function layPlanks(n) { for (let j = 0; j < BRIDGE; j++) { if (j < n.laid) setPlank(n, j); else planks.setMatrixAt(n.i * BRIDGE + j, HIDE); } planks.count = N * BRIDGE; planks.instanceMatrix.needsUpdate = true; layBlooms(n); }
  // 열두 칸이 넘으면 다리 옆에 꽃이 하나씩
  function layBlooms(n) { const e = Math.min(8, n.extra); const side = new V3(-n.dir.z, 0, n.dir.x); for (let j = 0; j < 8; j++) { if (j < e) { const c = n.at(.14 + Math.floor(j / 2) * .24).addScaledVector(side, (j % 2 ? 1 : -1) * .33); put(blooms, n.i * 8 + j, c.x, c.y - .09, c.z, j * 1.3, .62); } else blooms.setMatrixAt(n.i * 8 + j, HIDE); } blooms.count = N * 8; blooms.instanceMatrix.needsUpdate = true; }

  /* ── 꽃밭 채우기 ── */
  const bedAt = (i, w = 1, h = w) => { const s = .94 + ((i * 7) % 10) * .018; put(bed, i, BED[i][0], BED[i][1], BED[i][2], Math.sin(i * 7.3) * .45, [s * w, s * h, s * w]); bed.instanceMatrix.needsUpdate = true; };
  function setBed(n) { state.bed = Math.min(n, BED.length); for (let i = 0; i < state.bed; i++) bedAt(i); bed.count = state.bed; }

  /* ── 문 앞 선물 ── */
  const giftMat = toy();
  function syncGifts() { node.forEach((n) => n.gifts.forEach((g, i) => giftAt(n, g, i))); }
  const DOORSTEP = [[.18, 1.12], [-.18, 1.06], [.19, .72], [-.19, .66]]; // [옆, 앞뒤]
  // 섬이 길 쪽으로 돌아앉은 만큼 옆으로 옮겨서, 화면에서 보면 늘 두 등불 기둥 사이에 놓여요
  function giftAt(n, g, i) { const [x, z] = DOORSTEP[i % 4]; g.position.set((1.37 - z) * Math.tan(n.ry) + x * n.s, .045, z); }
  function addGift(i, kind) { const n = node[i]; const g = new THREE.Mesh(GEO[`gift_${kind}`], giftMat); g.castShadow = true; n.g.add(g); n.gifts.push(g); giftAt(n, g, n.gifts.length - 1); const s = { tea: .84, flower: .92, lamp: 1.05 }[kind]; tween(reduced ? .01 : .5, (t) => { const k = t < 1 ? 1 + Math.sin(t * Math.PI) * .28 * (1 - t) : 1; g.scale.setScalar(s * outCubic(t) * k); }); const w = g.getWorldPosition(new V3()); petals.burst(w, 6, .5, 1); }

  /* ── 동물 ── */
  const petMat = toy({ scarf: '#F0867A' });
  function makePet(name) {
    const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); const part = {};
    ['body', 'head', 'armL', 'armR', 'footL', 'footR'].forEach((k) => { const key = `${name}_${k}`; const m = new THREE.Mesh(GEO[key], petMat); m.position.copy(INFO[key].at); m.castShadow = true; m.receiveShadow = false; (k.startsWith('foot') ? root : body).add(m); part[k] = m; m.userData.p0 = m.position.clone(); });
    const scarf = new THREE.Mesh(GEO.scarf, petMat); scarf.castShadow = true; body.add(scarf); return { root, body, part, scarf };
  }
  const PET = .56; const me = { name: pet, z: 1.25, v: 0, ph: 0, yaw: 0, pos: new V3(0, .05, 1.25), job: null, y: 0, sq: 1, look: 0, walk: 0 };
  let my = makePet(pet); my.root.scale.setScalar(PET); scene.add(my.root);
  function setPet(name) { if (!PETS.includes(name)) return; scene.remove(my.root); my = makePet(name); my.root.scale.setScalar(PET); scene.add(my.root); me.name = name; setCrowd(state.crowd); if (!reduced) hop(.34, .30); }
  function hop(h = .26, d = .34) { me.hop = { t: 0, h, d }; }

  // 오늘 다녀간 이웃: 마을 섬 광장 + 응답받은 섬의 잔치
  const crowd = []; const crowdMesh = {}; PETS.forEach((k) => { crowdMesh[k] = inst(GEO[k], 14, petMat); });
  const PLAZA = [[-1.44, 1.02, .70], [.70, .06, -.45], [2.02, .72, -.80], [-.68, .20, .45], [.74, 2.02, -.35], [-2.52, .66, .95], [-.64, 2.06, .30], [2.26, .62, -1.0]]; // 가로등(-.98·1.00)과 꽃담 뒤, 내 동물 이름표 뒤는 비워 둬요
  function setCrowd(n) {
    crowd.length = 0; const kin = PETS.filter((k) => k !== me.name); for (let i = 0; i < Math.min(n, PLAZA.length); i++) { const [x, z, yaw] = PLAZA[i]; crowd.push({ k: kin[i % 5], x, y: .045, z, yaw, s: .50, ph: i * 1.7, home: true }); }
    node.forEach((q) => { if (!q.p.answered) return; [[-.62, .95, .5], [.60, .88, -.5], [-.95, .42, .9], [.98, .38, -.9]].forEach(([x, z, yaw], j) => { const v = new V3(x, .045, z).applyMatrix4(q.g.matrixWorld); crowd.push({ k: kin[(q.i + j * 2 + 1) % 5], x: v.x, y: .045, z: v.z, yaw: yaw + q.ry, s: .47, ph: j * 2.1 + q.i, joy: 1 }); }); });
  }
  let cheerT = 0; const Q = new THREE.Quaternion(); const E = new THREE.Euler(); const M4 = new THREE.Matrix4(); const S3 = new V3(); const P3 = new V3();
  function greet(px, py) { let best = null; let bd = 34; crowd.forEach((c) => { if (Math.abs(c.z - U.uFocusZ.value) > 12) return; const p = project(c.x, c.y + .34, c.z); const d = Math.hypot(p.x - px, p.y - py); if (d < bd) { bd = d; best = c; } }); if (best && nearBed(px, py) < bd) return null; if (best) best.hop = 0; return best; }
  function stepCrowd(t, calm, dt = 0) {
    const cnt = {}; PETS.forEach((k) => { cnt[k] = 0; });
    crowd.forEach((c) => {
      if (Math.abs(c.z - U.uFocusZ.value) > 17) return; let y = 0; let sq = 1; let roll = 0; let yaw = c.yaw;
      if (!reduced && !calm) { const cyc = (t * (c.joy ? .62 : .22) + c.ph * .37) % 1; const w = c.joy ? .42 : .13; if (cyc < w || (cheerT > 0 && c.home)) { const q = cheerT > 0 && c.home ? (t * 2.2 + c.ph) % 1 : cyc / w; y = 4 * q * (1 - q) * (c.joy || cheerT > 0 ? .17 : .10); sq = 1 + (y > .02 ? .05 : -.05); } roll = Math.sin(t * .9 + c.ph) * .035; yaw += Math.sin(t * .33 + c.ph * 2) * .22; sq *= 1 + Math.sin(t * 2 + c.ph) * .008; }
      if (c.hop != null) { c.hop += dt; const q = c.hop / .42; if (q >= 2) c.hop = null; else { const k = q % 1; y = Math.max(y, 4 * k * (1 - k) * (q < 1 ? .24 : .12)); sq = 1.05; yaw = c.yaw * .3; } }
      E.set(0, yaw, roll); Q.setFromEuler(E); P3.set(c.x, c.y + y, c.z); S3.set(c.s * (2 - sq), c.s * sq, c.s * (2 - sq)); M4.compose(P3, Q, S3); crowdMesh[c.k].setMatrixAt(cnt[c.k]++, M4);
    });
    PETS.forEach((k) => { crowdMesh[k].count = cnt[k]; crowdMesh[k].instanceMatrix.needsUpdate = true; });
  }

  /* ── 짧은 움직임 모음 ── */
  const tweens = new Set();
  function tween(d, fn, delay = 0) { return new Promise((ok) => { tweens.add({ t: -delay, d, fn, ok }); }); }
  function stepTweens(dt) { tweens.forEach((w) => { w.t += dt; if (w.t < 0) return; const k = clamp(w.t / w.d); w.fn(k); if (k >= 1) { tweens.delete(w); w.ok(); } }); }

  /* ── 카메라 ── */
  const size = { w: 390, h: 844 }; const cam = { x: 0, y: 0, z: 0, W: 8, tilt: 20, yaw: 0, sx: 0, sy: 0 }; let fly = null; let mode = 'walk'; let focusI = -1; let scrollZ = 0; let scrollK = 0;
  function walkCam(o = {}) {
    // scrollK: 첫 화면(0) → 섬길(1). scrollZ: 섬길에서 본 자리
    const k = inOut(clamp(scrollK)); const wide = L.wide;
    const hero = wide ? { x: 0, y: .9, z: .2, W: L.W * .84, tilt: 17, yaw: 0, sx: .17, sy: .12 } : { x: 0, y: .9, z: .2, W: 8.35, tilt: 17.5, yaw: 0, sx: 0, sy: .185 + clamp((1.95 - size.h / size.w) * .28, 0, .075) * (size.w < 600 ? 1 : 0) };
    const trail = { x: 0, y: .2, z: scrollZ, W: L.W, tilt: wide ? 40 : 41, yaw: 0, sx: 0, sy: wide ? .03 : .04 };
    for (const q in trail) o[q] = lerp(hero[q], trail[q], k); o.z = lerp(hero.z, trail.z, clamp(scrollK)); return o;
  }
  // 종이(편지·결과)가 가리지 않는 자리에 지붕부터 다리 끝까지 꼭 맞게 담아요. free: 위·아래에서 가려지는 높이(px)
  const free = { letter: { top: 20, bot: 300 }, bridge: { top: 20, bot: 340 }, bell: { top: 60, bot: 310 } };
  function fit(o, { x, z, up, dn, need, tilt, sx = 0, area }) {
    const S = Math.sin(tilt * Math.PI / 180); const C = Math.cos(tilt * Math.PI / 180); const u = C * up; const d = S * dn; const h = Math.max(120, size.h - area.top - area.bot);
    const ppu = Math.min(h / ((u + d) * (!L.wide && size.w > 600 ? 1.18 : 1.05)), size.w / need); const mid = (u - d) / 2;
    return Object.assign(o, { x, y: mid > 0 ? mid / C : 0, z: z + (mid > 0 ? 0 : -mid / S), W: size.w / ppu, tilt, yaw: 0, sx, sy: (area.top + size.h - area.bot) / 2 / size.h - .5 });
  }
  function focusCam(i, what, o = {}) {
    const n = node[i]; const wide = L.wide; const x = (n.pos.x + n.s * 1.8 + n.join.x - n.s * .55) / 2; const span = Math.abs(n.pos.x + n.s * 1.8 - n.join.x + n.s * .55); const letter = what === 'letter'; const aside = wide && (letter || L.low);
    return fit(o, { x, z: n.pos.z, up: 2.25, dn: wide ? 2.5 : n.join.z - n.pos.z + .5, need: wide ? span / (L.low ? .42 : letter ? .49 : .62) : Math.max(4.1, span + .5), tilt: letter ? (wide ? 33 : 30) : 36, sx: aside ? (L.low ? -.245 : -.19) : 0, area: free[letter ? 'letter' : 'bridge'] });
  }
  const bellCam = () => { const a = free.bell; const top = L.wide ? a.top : Math.max(a.top + 72, size.h - a.bot - 4.05 * size.w / 4.7); return fit({}, { x: 0, z: -1.0, up: L.wide && !L.low ? 4.9 : 3.3, dn: 2.6, need: L.wide ? 9.5 : 4.7, tilt: 13, sx: L.low ? -.245 : L.wide ? -.17 : 0, area: { top, bot: a.bot } }); };
  const bedCam = () => Object.assign(fit({}, { x: bedMid.x - .16, z: bedMid.z, up: L.wide ? 2.2 : 1.55, dn: 1.15, need: L.wide ? 7.4 : 3.4, tilt: 27, sx: L.low ? -.245 : 0, area: free.bridge }), { yaw: L.wide ? -.22 : -.36 }); // 살짝 왼쪽에서 봐서 장미 문이 로고 뒤에 겹치지 않게 해요
  const tmpCam = {}; let target = () => walkCam(tmpCam);
  function goCam(fn, d = 1.0) {
    target = fn; if (reduced) { fly = null; Object.assign(cam, fn()); return cut(); }
    spot.k0 = spot.k; fly = { from: { ...cam }, t: 0, d }; return new Promise((ok) => { fly.ok = ok; });
  }
  let fade = null; function cut() { canvas.style.transition = 'none'; canvas.style.opacity = '.0'; canvas.getBoundingClientRect(); canvas.style.transition = 'opacity .28s ease'; canvas.style.opacity = '1'; clearTimeout(fade); return new Promise((ok) => { fade = setTimeout(ok, 260); }); }
  function applyCam() {
    const a = size.w / size.h; const fov = lerp(34, 26, ss(.6, 1.5, a)); camera.fov = fov; camera.aspect = a; const D = cam.W / (2 * Math.tan(fov * Math.PI / 360) * a); const t = cam.tilt * Math.PI / 180;
    camera.position.set(cam.x + Math.sin(cam.yaw) * D * Math.cos(t), cam.y + D * Math.sin(t), cam.z + Math.cos(cam.yaw) * D * Math.cos(t)); camera.lookAt(cam.x, cam.y, cam.z); camera.near = Math.max(1, D - 16); camera.far = D + 60;
    camera.setViewOffset(size.w, size.h, -cam.sx * size.w, -cam.sy * size.h, size.w, size.h); camera.updateMatrixWorld(); U.uFocusZ.value = cam.z;
    sea.position.z = cam.z - 9; sea.position.x = cam.x;
    // 하늘이 시작되는 높이(화면 세로 0~1): 굽은 땅이 사라지는 선
    const h = camera.position.y + 2.35; const zc = Math.cos(t) * D; const k = U.uCurve.value; const zt = (-2 * k * zc + Math.sqrt(4 * k * k * zc * zc + 4 * k * h)) / (2 * k); P3.set(cam.x, -2.35 - k * zt * zt, cam.z - zt).project(camera); skyU.uHor.value = clamp(P3.y * .5 + .5, -.4, .95); skyU.uAsp.value = a;
    // 그림자 상자: 보이는 만큼만
    const hw = cam.W * .5 + 1.6; const back = L.wide ? 9 : 12; const front = L.wide ? 6 : 8; const c = sun.shadow.camera; const cz = Math.round((cam.z - (back - front) * .5) * 8) / 8; const cx = Math.round(cam.x * 8) / 8;
    sun.target.position.set(cx, 0, cz); sun.position.copy(sun.target.position).addScaledVector(LIGHT, 22); if (Math.abs(c.right - hw) > .15 || !c.userData.ok) { c.left = -hw - .8; c.right = hw + .8; c.top = (back + front) * .5; c.bottom = -(back + front) * .5; c.near = 6; c.far = 40; c.userData.ok = 1; c.updateProjectionMatrix(); }
  }

  /** 땅 위의 한 점 → 화면 위치(px) */
  const pv = new V3();
  function project(x, y, z) { const d = z - U.uFocusZ.value; pv.set(x, y - U.uCurve.value * d * d, z).project(camera); return { x: (pv.x * .5 + .5) * size.w, y: (-pv.y * .5 + .5) * size.h, ok: pv.z < 1, d }; }

  /* ── 하늘 마을 자리: 첫 화면과 종 울리는 장면에서, 문 위 십자가 바로 위의 하늘에 맞춰요 ── */
  const HZ = -30; let skyTop = 70; const spot = { hero: null, bell: null, k: 0, k0: 0 };
  function aim(view, top) {
    const keep = { ...cam }; Object.assign(cam, view); applyCam(); const g = project(0, 3.02, HOME.bell[2]).y; const m = L.wide ? 16 : 14;
    const px = clamp((g - top - m) / .65, L.wide ? 210 : 168, L.wide ? 420 : Math.min(460, size.w * .72)); const base = Math.max(g - .05 * px, top + m + .60 * px); // px: 화면에서 마을 너비
    P3.set(0, 1 - base / size.h * 2, .5).unproject(camera); const o = camera.position; const d = P3.sub(o); const y = o.y + d.y * (HZ - o.z) / d.z; const depth = Math.hypot(HZ - o.z, y - o.y);
    Object.assign(cam, keep); applyCam(); return { y, k: px * 2 * Math.tan(camera.fov * Math.PI / 360) * depth / size.h };
  }
  function aimHeaven() { const k0 = scrollK; scrollK = 0; const h = walkCam({}); scrollK = k0; spot.hero = aim(h, skyTop); spot.bell = aim(bellCam(), 66); setHeaven(); }
  function setHeaven() { const { hero: A, bell: B, k } = spot; heaven.setAt(0, lerp(A.y, B.y, k), HZ, lerp(A.k, B.k, k)); }
  function stepHeaven() { const to = mode === 'bell' ? 1 : 0; if (spot.k === to) return; spot.k = fly ? lerp(spot.k0, to, inOut(clamp(fly.t / fly.d))) : to; setHeaven(); }

  /* ── 크기 ── */
  let quality = 1; let dpr = 1;
  function resize(w, h, top = 70) {
    size.w = w; size.h = h; skyTop = top; const a = w / h; const wide = a >= 1.1; L.wide = wide; L.low = wide && h < 560;
    if (wide) { L.H = 9.9; L.W = L.H * a; L.side = clamp(L.W * .5 - 2.6, 3.3, 3.95); L.D = 3.45; L.z0 = 7.9; L.rot = .46; }
    else { L.W = 5.85 * Math.max(1, (a / .46) ** .35); L.H = L.W / a; L.side = .95; L.D = 6.35; L.z0 = 8.5; L.rot = .16; L.A = 1.95; }
    U.uCurve.value = wide ? .021 : .0175; U.uHazeR.value.set(wide ? 9 : 11, wide ? 20 : 26);
    dpr = Math.min(window.devicePixelRatio || 1, 2) * quality; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    const s = quality >= 1 ? 2048 : 1024; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } sun.shadow.camera.userData.ok = 0;
    place(); setCrowd(state.crowd); if (!fly) Object.assign(cam, target()); applyCam();
  }
  const state = { crowd: 7, bed: 0 };

  /* ── 낮·저녁 ── */
  const pal = {}; let palT = null; const col = (k) => new THREE.Color(k);
  const setPal = (p) => { skyU.uTop.value.copy(p.top); skyU.uMid.value.copy(p.mid); skyU.uLow.value.copy(p.low); U.uMist.value.copy(p.mist); U.uHaze.value.copy(p.haze); seaU.uC0.value.copy(p.c0); seaU.uC1.value.copy(p.c1); seaU.uC2.value.copy(p.c2); sun.color.copy(p.sun); sun.intensity = p.sunI; hemi.color.copy(p.sky); hemi.groundColor.copy(p.ground); hemi.intensity = p.hemi; U.uNight.value = p.night; skyU.uRay.value = p.ray; };
  const toPal = (k) => Object.fromEntries(Object.entries(SKY[k]).map(([q, v]) => [q, typeof v === 'string' ? col(v) : v]));
  function setTime(k, instant) { const to = toPal(k); state.time = k; if (instant || reduced || !pal.top) { Object.assign(pal, to); setPal(pal); return; } const from = Object.fromEntries(Object.entries(pal).map(([q, v]) => [q, v.isColor ? v.clone() : v])); if (palT) palT.dead = true; const me2 = { dead: false }; palT = me2; tween(1.6, (t) => { if (me2.dead) return; for (const q in to) { if (to[q].isColor) pal[q].copy(from[q]).lerp(to[q], ss(0, 1, t)); else pal[q] = lerp(from[q], to[q], ss(0, 1, t)); } setPal(pal); }); }
  setTime('day', true);

  /* ── 내 동물 걷기 ── */
  const heading = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  function stepMe(dt, t) {
    let tx; let ty = .0; let tz; let face = 0; let moving = 0; const ground = (z) => (z < gate - .2 ? .045 : .0);
    if (me.job) { const j = me.job; tx = j.x; ty = j.y; tz = j.z; face = j.face ?? 0; me.pos.lerp(P3.set(tx, ty, tz), 1 - Math.exp(-dt * 9)); moving = Math.hypot(tx - me.pos.x, tz - me.pos.z) > .05 ? 1 : 0; me.z = me.pos.z; }
    else {
      const goal = clamp(me.goal ?? 1.25, 1.25, L.zEnd + (L.wide ? 2.1 : 3.6)); const gap = goal - me.z; const far = Math.abs(gap) > 9; if (far) me.z = goal - Math.sign(gap) * 9; const want = clamp((goal - me.z) * 4.2, -9, 9); me.v += (want - me.v) * (1 - Math.exp(-dt * 10)); if (Math.abs(goal - me.z) < .004) me.v = 0; me.z += me.v * dt;
      P3.set(pathX(me.z), ground(me.z), me.z); me.pos.lerp(P3, 1 - Math.exp(-dt * 16)); moving = clamp(Math.abs(me.v) / 1.4); const [dx, dz] = dir(me.z); face = moving > .12 ? Math.atan2(dx * Math.sign(me.v), dz * Math.sign(me.v)) : 0;
    }
    me.walk += (moving - me.walk) * (1 - Math.exp(-dt * 12)); me.yaw = heading(me.yaw, face, 1 - Math.exp(-dt * 10)); me.ph += dt * (7 + Math.min(9, Math.abs(me.v)) * 1.1);
    let y = me.pos.y; let sq = 1; if (me.hop) { me.hop.t += dt; const q = me.hop.t / me.hop.d; if (q >= 1) { me.hop = null; me.land = .16; } else { y += 4 * me.hop.h * q * (1 - q); sq = 1.07; } } if (me.land > 0) { me.land -= dt; sq = 1 - .13 * Math.sin(clamp(me.land / .16) * Math.PI); }
    const w = reduced ? 0 : me.walk; const s = Math.sin(me.ph); const c = Math.cos(me.ph); const p = my.part;
    my.root.position.set(me.pos.x, y, me.pos.z); my.root.rotation.y = me.yaw; const br = 1 + (reduced ? 0 : Math.sin(t * 2.1) * .010 * (1 - w)); my.root.scale.set(PET * (2 - sq), PET * sq * br, PET * (2 - sq));
    my.body.position.y = Math.abs(s) * .055 * w; my.body.rotation.z = s * .07 * w; my.body.rotation.x = .06 * w; p.head.rotation.z = -s * .05 * w + (reduced ? 0 : Math.sin(t * .8) * .03 * (1 - w)); p.head.rotation.y = reduced ? 0 : Math.sin(t * .47) * .16 * (1 - w); p.head.rotation.x = me.pray ? .30 * me.pray : 0;
    const up = me.hop ? -1.9 : 0; p.armL.rotation.x = s * .8 * w - (me.pray || 0) * 1.05; p.armR.rotation.x = -s * .8 * w - (me.pray || 0) * 1.05; p.armL.rotation.z = up * .7 + (me.pray || 0) * .45; p.armR.rotation.z = -up * .7 - (me.pray || 0) * .45;
    p.footL.position.copy(p.footL.userData.p0); p.footR.position.copy(p.footR.userData.p0); p.footL.position.z += s * .13 * w; p.footR.position.z -= s * .13 * w; p.footL.position.y += Math.max(0, c) * .11 * w; p.footR.position.y += Math.max(0, -c) * .11 * w;
  }

  /* ── 놀이 동작 ── */
  // 섬 앞으로 가서 편지를 읽을 준비: 내 동물은 다리 앞에 서서 두 손을 모아요
  function openIsle(i) { mode = 'letter'; focusI = i; const n = node[i]; const k = Math.min(n.laid, BRIDGE); const c = k > 1 ? n.at((k - .5) / BRIDGE) : n.join; me.job = { x: c.x, y: c.y - (k > 1 ? .02 : 0), z: c.z, face: Math.atan2(n.dir.x, n.dir.z) + Math.PI * .72 * (n.s) }; me.job.face = 0; tween(.5, (t) => { me.pray = t; }, .5); return goCam(() => focusCam(i, 'letter', tmpCam), 1.05); }
  function closeIsle() { mode = 'walk'; focusI = -1; me.job = null; const p0 = me.pray || 0; tween(.25, (t) => { me.pray = p0 * (1 - t); }); return goCam(() => walkCam(tmpCam), .9); }
  /** 다리 한 칸 놓기 → 몇 칸이 됐는지 돌려줘요 */
  async function layOne(i, hooks = {}) {
    const n = node[i]; mode = 'bridge'; const p0 = me.pray || 0; tween(.3, (t) => { me.pray = p0 * (1 - t); }); goCam(() => focusCam(i, 'bridge', tmpCam), .85); const full = n.laid >= BRIDGE;
    if (full) { n.extra += 1; await tween(reduced ? .01 : .55, () => {}); layBlooms(n); const e = Math.min(8, n.extra) - 1; const c = n.at(.14 + Math.floor(e / 2) * .24); hooks.land?.(); petals.burst(c, 14, .8, 1.4); hop(); await tween(.5, () => {}); return { full: true, done: false }; }
    const j = n.laid; const R = Math.random() > .5 ? 1 : -1;
    await tween(reduced ? .01 : .30, () => {});
    await tween(reduced ? .01 : .46, (t) => { const q = t * t; setPlank(n, j, 1.9 * (1 - q), R * .55 * (1 - q)); planks.instanceMatrix.needsUpdate = true; });
    n.laid += 1; hooks.land?.(); petals.burst(n.at((j + .5) / BRIDGE), 12, .7, 1.2);
    tween(reduced ? .01 : .34, (t) => { setPlank(n, j, -.05 * Math.sin(t * Math.PI) * (1 - t * .4), 0, 1 - .16 * Math.sin(t * Math.PI)); planks.instanceMatrix.needsUpdate = true; });
    await tween(reduced ? .01 : .16, () => {}); const c = n.at((j + .5) / BRIDGE); me.job = { x: c.x, y: c.y - .02, z: c.z, face: 0 }; hop(.24, .34); await tween(.42, () => {}); hooks.step?.();
    if (n.laid < BRIDGE) return { full: false, done: false };
    // 다리가 이어졌어요: 집 앞까지 걸어가고 창문에 불이 켜져요
    const face = Math.atan2(n.dir.x, n.dir.z); me.job = { x: n.dock.x, y: .045, z: n.dock.z, face }; await tween(.42, () => {}); const d = new V3(-.15 * n.s, .045, .84).applyMatrix4(n.g.matrixWorld); me.job = { x: d.x, y: .045, z: d.z, face }; await tween(.45, () => {}); hooks.light?.(); tween(reduced ? .01 : .9, (t) => { n.lit.value = t; }); petals.burst(n.top.clone().add(P3.set(0, -.5, .6)), 26, 1.5, 1.7); me.job.face = 0; hop(.32, .40); await tween(.55, () => {}); hop(.22, .32); return { full: false, done: true };
  }
  async function rejoice(i) { const n = node[i]; mode = 'bridge'; goCam(() => focusCam(i, 'bridge', tmpCam), .85); await tween(.5, () => {}); petals.burst(n.top.clone().add(P3.set(0, -.4, .8)), 30, 1.7, 1.8); hop(.32, .4); await tween(.45, () => {}); hop(.24, .34); }
  let swing = 0; async function ring(hook) { mode = 'bell'; me.job = { x: 0, y: .045, z: -.72, face: 0 }; me.z = 1.25; spot.bell = aim(bellCam(), 66); goCam(bellCam, 1.5); await tween(reduced ? .3 : 1.25, () => {}); swing = 1; cheerT = 3.2; hook?.(); petals.burst(new V3(0, 3.2, -1.1), 40, 2.2, .9); }
  /** 기도 기간이 끝난 섬이 내려간 뒤: 광장 꽃밭에 꽃이 한 송이 피어요 */
  async function bloomOne(hook) {
    const i = Math.min(state.bed, BED.length - 1); const at = new V3(...BED[i]); mode = 'bed'; me.job = { x: 1.38, y: .045, z: 1.40, face: .45 }; goCam(bedCam, 1.35);
    await tween(reduced ? .05 : .75, () => {}); petals.burst(P3.set(at.x, 1.15, at.z).clone(), 9, .5, .25); await tween(reduced ? .01 : .75, () => {});
    bed.count = i + 1; hook?.(); await tween(reduced ? .01 : .95, (t) => { const q = outCubic(t); const b = Math.sin(t * Math.PI) * .20 * (1 - t); bedAt(i, Math.max(.02, ss(.15, 1, t) + b), Math.max(.02, q + b)); }); bedAt(i);
    state.bed = i + 1; petals.burst(at.clone().add(P3.set(0, .25, 0)), 12, .6, 1.0); hop(.26, .36); if (!reduced) cheerT = 1.6; await tween(reduced ? .05 : .7, () => {});
  }
  /** 막 부탁한 섬처럼 첫 칸만 남겨요 */
  function fresh(i) { const n = node[i]; n.laid = 1; n.extra = 0; n.gifts.splice(0).forEach((g) => n.g.remove(g)); n.lit.value = 0; layPlanks(n); }
  /** 새 섬이 구름 속에서 떠오르는 장면 */
  async function rise(i) { const n = node[i]; mode = 'rise'; const y0 = -4.4; n.g.position.y = y0; const keep = n.laid; n.laid = 0; layPlanks(n); goCam(() => focusCam(i, 'bridge', tmpCam), .9); await tween(reduced ? .05 : 1.0, () => {}); await tween(reduced ? .01 : 1.9, (t) => { const q = 1 - (1 - t) ** 3; n.g.position.y = lerp(y0, 0, q) + Math.sin(t * Math.PI) * .10; }); n.g.position.y = 0; petals.burst(n.top.clone().add(P3.set(0, -.8, .8)), 20, 1.6, 1.3); await tween(.35, () => {}); for (let k = 0; k < keep; k++) { const j = n.laid; await tween(reduced ? .01 : .34, (t) => { setPlank(n, j, 1.4 * (1 - t * t), .4 * (1 - t * t)); planks.instanceMatrix.needsUpdate = true; }); n.laid += 1; } layPlanks(n); }

  /* ── 매 프레임 ── */
  let last = 0; let raf = 0; let running = false; let acc = 0; let nf = 0; let slow = 0; const stat = { fps: 0, ms: 0, calls: 0, tris: 0 }; const after = new Set();
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; const calm = mode === 'letter' && !fly && tweens.size === 0; U.uTime.value += reduced ? 0 : dt * (calm ? .25 : 1); const t = U.uTime.value;
    stepTweens(dt); if (fly) { fly.t += dt; const k = clamp(fly.t / fly.d); const e = inOut(k); const to = target(); for (const q in to) cam[q] = lerp(fly.from[q], to[q], e); if (k >= 1) { const f = fly; fly = null; f.ok?.(); } } else Object.assign(cam, target());
    if (cheerT > 0) cheerT -= dt; if (swing > 0) { swing = Math.max(0, swing - dt * .24); bell.rotation.z = Math.sin(U.uTime.value * 7.2) * .62 * swing; }
    stepHeaven(); applyCam(); stepMe(dt, t); stepCrowd(t, calm, dt); petals.step(dt); renderer.render(scene, camera); after.forEach((f) => f());
    // 느린 기기에서는 화면 촘촘함부터 낮춰요
    acc += dt; nf += 1; if (acc >= 1) { stat.fps = Math.round(nf / acc); stat.calls = renderer.info.render.calls; stat.tris = renderer.info.render.triangles; acc = 0; nf = 0; if (document.hasFocus?.() !== false && stat.fps < 34) slow += 1; else slow = Math.max(0, slow - 1); if (slow >= 3 && quality > .5) { quality = quality > .8 ? .75 : .5; slow = 0; resize(size.w, size.h); } }
  }
  const start = () => { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }; const stop = () => { running = false; cancelAnimationFrame(raf); };
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  /* ── 누른 자리에서 가장 가까운 섬 ── */
  function hit(px, py) { let best = -1; let bd = 1; const u = size.w / cam.W; node.forEach((n) => { const p = project(n.pos.x, .45, n.pos.z + .1); const dx = (p.x - px) / (u * 1.75); const dy = (p.y - py) / (u * 1.55); const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = n.i; } }); const m = project(me.pos.x, me.pos.y + .35, me.pos.z); if (Math.hypot(m.x - px, m.y - py) < Math.max(30, u * .42)) return { me: true, isle: best }; return { isle: best }; }

  /** 광장 꽃밭까지의 거리(px). 꽃 뒤에 선 동물보다 꽃이 가까우면 꽃밭을 누른 거예요 */
  function nearBed(px, py) { return Math.abs(bedMid.z - U.uFocusZ.value) < 9 ? Math.min(...BED.map(([x, y, z]) => { const p = project(x, y + .15, z); return Math.hypot(p.x - px, p.y - py); })) : 999; }
  const atBed = (px, py) => nearBed(px, py) < 22;

  return {
    L, node, stat, me, U, project, hit, greet, renderer, scene, camera, resize, start, stop, setTime, setPet, setCrowd, setBed, bloomOne, atBed, openIsle, closeIsle, layOne, rejoice, ring, rise, fresh, addGift,
    onFrame: (f) => after.add(f), get mode() { return mode; }, get time() { return state.time; }, get quality() { return quality; }, get flying() { return !!fly; },
    /** 종이가 가리는 높이(px)를 알려 줘요 */
    setFree(k, top, bot) { free[k] = { top, bot }; },
    /** 페이지를 내린 정도를 알려 줘요 (k: 첫 화면→섬길, z: 섬길에서의 자리) */
    scroll(k, z) { scrollK = k; scrollZ = z; if (mode === 'walk') me.goal = k < .28 ? 1.25 : z + (L.wide ? .9 : 1.15); },
    leaveBell() { return closeIsle(); },
    /** 첫 화면 글이 끝나는 높이(px)가 바뀌면 하늘 마을 자리만 다시 맞춰요 */
    skyAt(top) { if (Math.abs(top - skyTop) > 1) { skyTop = top; aimHeaven(); } },
    isleZ: (i) => L.z0 + i * L.D + (L.wide ? 1.0 : 1.5),
    dispose() { stop(); renderer.dispose(); },
  };
}
