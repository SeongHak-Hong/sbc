// 기도 섬 · 구름 굽기 (브라우저의 그래픽 카드로 계산해요. clouds.html 이 불러 써요)
// 크고 작은 덩이를 쌓아 부피를 만들고, 햇빛이 얼마나 스며드는지 재서 그림 한 장으로 찍어요.
// 색은 칠하지 않아요. R = 햇빛, G = 하늘빛, A = 짙기만 담고, 낮·저녁 색은 화면(world.js)에서 입혀요.

/* ── 구름 모양 ── */
const rng = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// 덩이 겉에 작은 덩이를 얹어요. [x, y, z, 반지름]
const kids = (r, list, m, f0, f1, minUp, tuck = .86) => { const k = []; for (const [bx, by, bz, R] of list) for (let j = 0; j < m; j++) { const a = r() * 6.283; const u = minUp + r() * (1 - minUp); const s = Math.sqrt(Math.max(0, 1 - u * u)); const q = R * (f0 + r() * (f1 - f0)); k.push([bx + Math.cos(a) * s * R * tuck, by + u * R * tuck, bz + Math.sin(a) * s * R * tuck * .9, q]); } return k; };
/** 산처럼 솟는 뭉게구름. peaks: [가운데에서 옆으로, 높이, 굵기, 앞으로] */
function tower(r, [x, y, z], w, peaks, dz = .5) {
  const big = []; const n = Math.max(5, Math.round(w * 1.7));
  for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * 2 - 1; const R = (.40 + r() * .16) * (1 - .35 * t * t); big.push([x + t * (w * .5 - R), y + R * .2, z + (r() - .5) * dz, R]); }
  for (const [px, h, R0, pz = 0] of peaks) { const m = Math.max(2, Math.ceil(h / (R0 * .75))); for (let i = 0; i < m; i++) { const u = i / (m - 1); const R = R0 * (1.12 - .42 * u) * (.92 + r() * .16); big.push([x + px + (r() - .5) * R0 * .45 * (1 - u * .4), y + u * (h - R), z + pz + (r() - .5) * dz * .7, R]); } }
  const mid = kids(r, big, 6, .34, .56, -.1); const small = kids(r, mid, 3, .34, .54, 0); return [...big, ...mid, ...small].filter((b) => b[1] + b[3] > y + .02);
}
/** 낮고 넓은 구름: 섬을 받치는 가까운 구름 */
function mound(r, [x, y, z], w, h, dz = .9) {
  const big = []; const n = 8; for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * 2 - 1; const env = 1 - Math.abs(t) ** 2.1; const R = h * (.42 + .30 * env) * (.86 + r() * .28); big.push([x + t * (w * .5 - R * .8) + (r() - .5) * .16, y + R * .18 + env * h * (.12 + r() * .36), z + (r() - .5) * dz, R]); }
  const mid = kids(r, big, 7, .36, .58, -.05); const small = kids(r, mid, 2, .36, .54, .05); return [...big, ...mid, ...small].filter((b) => b[1] + b[3] > y + .02);
}
/** 위에서 내려다본 구름바다. 가로세로로 이어 붙여도 이음매가 없어요 */
function field(r, S) {
  const big = []; for (let i = 0; i < 78; i++) { const R = [.55, .75, .95, 1.2][Math.floor(r() * 4)] * (.85 + r() * .3); big.push([r() * S, .55 - R * .55 + r() * .42, r() * S, R]); }
  return [...big, ...kids(r, big, 9, .30, .52, .1).map(([x, y, z, R]) => [((x % S) + S) % S, y, ((z % S) + S) % S, R])];
}

const SUN = [-.52, 1, .5]; const MUL = [.62, .42, .40]; // 화면의 햇빛 방향, 빛이 속에서 번지는 정도
// 먼 구름. win: 그림에 담는 너비·높이, px: 1단위에 몇 점, foot: 발치가 풀리는 높이
export const far = (name, seed, [W, H], px, w, peaks) => ({ name, box: [W + 1, H + .3, 3.8], vox: W > 7 ? 54 : 50, k: 9, amp: [.20, .080, .020, .20], edge: [.11, .34, .16], base: .14, sig: 14, sun: SUN, tilt: .10, out: [Math.round(W * px), Math.round(H * px)], win: [.5, -.16, W, H], fray: .34, seed, mul: MUL, foot: [-.02, .62], balls: tower(rng(seed), [(W + 1) / 2, .14, 1.9], w, peaks, H > 3 ? .9 : .5) });
const near = (name, seed, w, h, dz) => ({ name, box: [5.6, 2.2, 3.6], vox: 66, k: 8, amp: [.20, .080, .016, .22], edge: [.13, .36, .16], base: .14, sig: 11, sun: SUN, tilt: .5, out: [1024, 512], win: [0, -1.44, 5.6, 2.8], fray: .30, seed, mul: MUL, foot: [-1.38, -.50], balls: mound(rng(seed), [2.8, .14, 1.8], w, h, dz) });
/** 굽는 그림들 */
export const CLOUDS = [
  // 지평선에 솟은 먼 구름: 높이 솟은 것 둘, 넓고 낮은 것 둘, 작은 것 둘
  far('tall1', 7, [6.4, 4.5], 250, 5.4, [[.35, 3.9, .80, -.6], [-1.05, 2.7, .66, 0], [1.5, 2.15, .58, .1], [-2.1, 1.45, .48, .3], [2.35, 1.1, .40, .3], [.15, 1.5, .60, .8]]),
  far('tall2', 29, [6.4, 4.5], 250, 5.6, [[-1.1, 2.7, .64, -.4], [.15, 3.1, .62, -.5], [1.35, 1.9, .56, .2], [-2.2, 1.3, .44, .3], [2.3, 1.05, .40, .2], [-.5, 1.4, .54, .8]]),
  far('low1', 31, [8, 2.25], 256, 7.4, [[-2.3, 1.05, .46], [-.5, 1.45, .54], [1.2, 1.0, .48], [2.6, .78, .38]]),
  far('low2', 58, [8, 2.25], 256, 7.5, [[-2.7, .66, .36], [-1.0, .90, .42], [.9, .74, .38], [2.5, .58, .32]]),
  far('mid', 45, [5, 2.25], 256, 4.2, [[-.35, 1.7, .60], [.75, 1.22, .50], [-1.2, .92, .42]]), far('small', 63, [4, 2.25], 256, 3.2, [[-.2, 1.10, .46], [.65, .80, .36]]),
  // 섬을 받치는 가까운 구름 넷
  near('near1', 3, 4.4, 1.05, .9), near('near2', 14, 4.6, .95, 1.1), near('near3', 27, 3.7, 1.15, .8), near('near4', 39, 4.7, .82, 1.2),
  // 구름바다 바닥
  { name: 'sea', box: [8, 2.2, 8], wrapZ: true, vox: 44, k: 7, amp: [.22, .08, .016, .24], edge: [.16, .5, .05], base: -.6, sig: 9, sun: SUN, tilt: 1.5707, out: [1024, 1024], win: [0, -8, 8, 8], fray: .25, seed: 5, mul: MUL, balls: field(rng(5), 8) },
];

/* ── 굽기 ── */
export function makeBaker() {
  const cv = document.createElement('canvas'); const gl = cv.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
  const VS = '#version 300 es\nout vec2 vUv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }';
  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D; in vec2 vUv; out vec4 o; uniform vec3 uBox; uniform float uSeed; uniform int uWrapZ;
uvec3 pcg(uvec3 v){ v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 h3(ivec3 c, float f){ int per = int(uBox.x * f + .5); c.x = ((c.x % per) + per) % per; if (uWrapZ == 1) { int pz = int(uBox.z * f + .5); c.z = ((c.z % pz) + pz) % pz; } return vec3(pcg(uvec3(c + ivec3(1000 + int(uSeed) * 37, 2000, 3000)))) * (1. / 4294967295.); }
// 되풀이되는 잡음: f 는 1단위에 들어가는 칸 수, x 방향 칸 수가 딱 떨어져야 이음매가 없다
float worley(vec3 p, float f){ p *= f; ivec3 c = ivec3(floor(p)); vec3 q = p - vec3(c); float m = 9.; for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec3 d = vec3(i, j, k) + h3(c + ivec3(i, j, k), f) - q; m = min(m, dot(d, d)); } return sqrt(m); }
float vnoise(vec3 p, float f){ p *= f; ivec3 c = ivec3(floor(p)); vec3 q = p - vec3(c); q = q * q * q * (q * (q * 6. - 15.) + 10.); float r[8]; for (int n = 0; n < 8; n++) r[n] = h3(c + ivec3(n & 1, (n >> 1) & 1, (n >> 2) & 1), f).x;
  return mix(mix(mix(r[0], r[1], q.x), mix(r[2], r[3], q.x), q.y), mix(mix(r[4], r[5], q.x), mix(r[6], r[7], q.x), q.y), q.z); }
`;
  const prog = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, HEAD + fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const loc = {}; p.u = (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n))); return p; };

  const DENS = prog(`uniform sampler2D uBalls; uniform int uN; uniform float uZ, uK; uniform vec4 uAmp; uniform vec3 uEdge; uniform float uBase;
    void main(){ vec3 p = vec3(vUv * uBox.xy, uZ); vec3 wp = p + (vec3(vnoise(p, 1.5), vnoise(p.yzx + 7.3, 1.5), vnoise(p.zxy + 3.1, 1.5)) - .5) * uAmp.w; float s = 0.; float lo = 9.;
      for (int i = 0; i < uN; i++){ vec4 b = texelFetch(uBalls, ivec2(i, 0), 0); vec3 q = wp - b.xyz; q.x -= uBox.x * floor(q.x / uBox.x + .5); if (uWrapZ == 1) q.z -= uBox.z * floor(q.z / uBox.z + .5); float d = length(q) - b.w; lo = min(lo, d); if (d < .9) s += exp(-d * uK); }
      float d = s > 0. ? -log(s) / uK : lo;
      if (d > .55) { o = vec4(0.); return; }
      // 뭉게뭉게: 잔 덩이일수록 꼭대기에 더 또렷하게
      float up = smoothstep(uBase - .05, uBase + .5, p.y); d += (worley(p, 3.) - .55) * uAmp.x * mix(.6, 1., up) + (worley(p, 7.) - .55) * uAmp.y * mix(.35, 1., up) + (worley(p, 15.) - .55) * uAmp.z * mix(.2, 1., up);
      float e = mix(uEdge.y, uEdge.x, up); float r = clamp(-d / e, 0., 1.); r = r * r * (3. - 2. * r); r *= smoothstep(uBase - uEdge.z, uBase, p.y); o = vec4(r, 0., 0., 1.); }`);
  const LIGHT = prog(`uniform sampler3D uVol; uniform float uZ, uSig; uniform vec3 uSun;
    float rho(vec3 p){ if (p.y > uBox.y || (uWrapZ == 0 && (p.z > uBox.z || p.z < 0.))) return 0.; return texture(uVol, p / uBox).r; }
    float tau(vec3 p, vec3 d, float far, int n){ float t = 0.; float a = 0.; float L = 0.; for (int i = 0; i < n; i++){ float b = far * pow(float(i + 1) / float(n), 1.7); float m = (a + b) * .5; t += rho(p + d * m) * (b - a); a = b; } return t * uSig; }
    void main(){ vec3 p = vec3(vUv * uBox.xy, uZ); float s = tau(p, uSun, 3.2, 28);
      float k = 0.; vec3 D[9]; D[0] = vec3(0., 1., 0.); D[1] = normalize(vec3(.8, .75, .3)); D[2] = normalize(vec3(-.8, .75, .3)); D[3] = normalize(vec3(.4, .7, .9)); D[4] = normalize(vec3(-.4, .7, .9)); D[5] = normalize(vec3(.1, .25, 1.)); D[6] = normalize(vec3(.95, .18, .4)); D[7] = normalize(vec3(-.95, .18, .4)); D[8] = normalize(vec3(0., .6, -.8));
      for (int i = 0; i < 9; i++) { float t = tau(p, D[i], 1.6, 12); k += exp(-t * .34) * .62 + exp(-t * .10) * .38; } o = vec4(s, k / 9., 0., 1.); }`);
  const VIEW = prog(`uniform sampler3D uVol, uLit; uniform float uSig, uTilt; uniform vec4 uWin; uniform vec3 uMul; uniform float uFray; uniform vec2 uFoot;
    float hash(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main(){ float c = cos(uTilt), s = sin(uTilt); vec2 q = uWin.xy + vUv * uWin.zw; vec3 rd = vec3(0., -s, -c); vec3 p0 = vec3(q.x, 0., 0.) + vec3(0., c, -s) * q.y;
      // 부피 상자의 앞뒤
      float t0 = (p0.z - uBox.z) / c; if (s > .001) t0 = max(t0, (p0.y - uBox.y) / s); float t1 = p0.z / c; if (s > .001) t1 = min(t1, p0.y / s); if (t1 <= t0) { o = vec4(0.); return; }
      const int N = 260; float dt = (t1 - t0) / float(N); float t = t0 + dt * hash(gl_FragCoord.xy); float T = 1.; float S = 0.; float A = 0.;
      for (int i = 0; i < N; i++){ vec3 p = p0 + rd * t; float r = texture(uVol, p / uBox).r;
        if (r > .002) { float th = 1. - r; float n = vnoise(p + 11., 22.) * .6 + vnoise(p + 5., 47.) * .4; r = clamp(r - (n - .28) * uFray * th * 1.6, 0., 1.);
          if (r > .001) { float a = 1. - exp(-r * uSig * dt); vec2 l = texture(uLit, p / uBox).rg; float m = 0.; float w = 1.; float e = 1.; for (int k = 0; k < 5; k++) { m += w * exp(-l.r * e); w *= uMul.x; e *= uMul.y; } S += T * a * m * uMul.z; A += T * a * l.g; T *= 1. - a; if (T < .004) break; } }
        t += dt; }
      float al = 1. - T; float f = uFoot.y > uFoot.x ? smoothstep(uFoot.x, uFoot.y, q.y) : 1.; o = vec4(al > .0 ? S / al : 0., al > .0 ? A / al : 0., 0., al * f); }`);

  const tex3 = (w, h, d, fmt, wz) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, 1, fmt, w, h, d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, wz ? gl.REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v); return t; };
  const fb = gl.createFramebuffer(); const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const common = (p, s) => { gl.useProgram(p); gl.uniform3fv(p.u('uBox'), s.box); gl.uniform1f(p.u('uSeed'), s.seed || 1); gl.uniform1i(p.u('uWrapZ'), s.wrapZ ? 1 : 0); };
  const slices = async (p, tex, w, h, d, Z) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); for (let i = 0; i < d; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i); gl.uniform1f(p.u('uZ'), (i + .5) / d * Z); gl.drawArrays(gl.TRIANGLES, 0, 3); if (i % 8 === 7) { gl.finish(); await 0; } } gl.finish(); };

  return async (s) => {
    const [X, Y, Z] = s.box; const v = s.vox; const dim = [X, Y, Z].map((a) => Math.max(8, Math.round(a * v))); const vol = tex3(...dim, gl.R16F, s.wrapZ);
    const bt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, bt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, s.balls.length, 1, 0, gl.RGBA, gl.FLOAT, new Float32Array(s.balls.flat())); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    common(DENS, s); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, bt); gl.uniform1i(DENS.u('uBalls'), 0); gl.uniform1i(DENS.u('uN'), s.balls.length); gl.uniform1f(DENS.u('uK'), s.k || 12); gl.uniform4fv(DENS.u('uAmp'), s.amp); gl.uniform3fv(DENS.u('uEdge'), s.edge); gl.uniform1f(DENS.u('uBase'), s.base || 0); await slices(DENS, vol, dim[0], dim[1], dim[2], Z);
    const ld = dim.map((n) => Math.ceil(n / 2)); const lit = tex3(...ld, gl.RG16F, s.wrapZ); common(LIGHT, s); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, vol); gl.uniform1i(LIGHT.u('uVol'), 1); gl.uniform1f(LIGHT.u('uSig'), s.sig); const L = Math.hypot(...s.sun); gl.uniform3f(LIGHT.u('uSun'), ...s.sun.map((q) => q / L)); await slices(LIGHT, lit, ...ld, Z);
    const [W, H] = s.out; cv.width = W; cv.height = H; gl.bindFramebuffer(gl.FRAMEBUFFER, null); common(VIEW, s); gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, vol); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_3D, lit); gl.uniform1i(VIEW.u('uVol'), 1); gl.uniform1i(VIEW.u('uLit'), 2); gl.uniform1f(VIEW.u('uSig'), s.sig); gl.uniform1f(VIEW.u('uTilt'), s.tilt); gl.uniform4fv(VIEW.u('uWin'), s.win); gl.uniform3fv(VIEW.u('uMul'), s.mul || [.62, .42, .42]); gl.uniform1f(VIEW.u('uFray'), s.fray ?? .5); gl.uniform2fv(VIEW.u('uFoot'), s.foot || [0, 0]);
    gl.enable(gl.SCISSOR_TEST); for (let y = 0; y < H; y += 128) for (let x = 0; x < W; x += 256) { gl.scissor(x, y, 256, 128); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); } gl.disable(gl.SCISSOR_TEST);
    const buf = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf); gl.deleteTexture(vol); gl.deleteTexture(lit); gl.deleteTexture(bt); const err = gl.getError();
    // 아래에서 위로 담긴 줄을 뒤집어 돌려줘요
    const px = new Uint8Array(buf.length); for (let y = 0; y < H; y++) px.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); if (err) throw new Error(`GL ${err}`); return { w: W, h: H, px };
  };
}
