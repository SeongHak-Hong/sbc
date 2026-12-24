// 3D 를 받는 동안 먼저 보여 주는 첫 화면 그림 네 장(휴대폰 · 넓은 화면 × 낮 · 저녁)을 실제 화면에서 찍어요.
// 개발 서버(npm run dev)를 켜 두고: node still.mjs <그림 폴더> [주소=http://localhost:5173/prayer]
// 섬마다 집과 다리가 다르니 기도 섬은 빼고, 하늘 마을과 길과 구름만 담아요. 꽃밭도 비워 둬요 (3D 가 뜨면서 나타나는 쪽이 자연스러워요).
// 섬이 그림의 어디에 얼마나 크게 놓이는지는 홈페이지와 같은 셈(src/components/prayer/island/frame.js)으로 정해요. 그 셈이나 섬 모델이 바뀌면 다시 찍어요.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { heroFrame, PICTURE } from '../../../src/components/prayer/island/frame.js';

const [OUT, SITE = 'http://localhost:5173/prayer'] = process.argv.slice(2);
const EDGE = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

// high: 그림 높이(그림 너비 = 1) · out: 파일의 너비 · w, h, dpr: 찍는 화면 · q: 압축
const SHOT = {
  tall: { high: 2.6, out: 780, w: 390, h: 844, dpr: 2, q: 68 },
  wide: { high: .55, out: 1640, w: 2100, h: 900, dpr: 1, q: 74 },
};

async function browser(w, h, dpr, mobile) {
  const dir = mkdtempSync(join(tmpdir(), 'isle-still-'));
  const proc = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', '--enable-gpu', '--use-angle=d3d11', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let page; for (let i = 0; i < 100 && !page; i++) { await wait(150); try { const port = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* 아직 */ } }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((ok) => { ws.onopen = ok; });
  let id = 0; const asked = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); const q = asked.get(d.id); if (!q) return; asked.delete(d.id); if (d.error) q.no(new Error(d.error.message)); else q.ok(d.result); };
  const send = (method, params = {}) => new Promise((ok, no) => { id += 1; asked.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); // 구름과 동물이 가만히 있게
  const run = async (js) => { const r = await send('Runtime.evaluate', { expression: `(async () => { ${js} })()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  return { send, run, close: async () => { try { await send('Browser.close'); } catch { /* 이미 닫힘 */ } await wait(500); proc.kill(); try { rmSync(dir, { recursive: true, force: true }); } catch { /* 임시 폴더라 남아도 괜찮아요 */ } } };
}

// 기도 섬과 다리, 그 둘레의 등불과 그늘을 치우고 꽃밭을 비워요
const BARE = `const w = window.__stage.world; const all = w.node[0].g.parent.children; const N = w.node.length; w.setBed(0); w.node.forEach((n) => { n.g.visible = false; });
  all.forEach((o) => { const many = o.isInstancedMesh ? o.instanceMatrix.count : 0;
    if ([192, 128, 32].includes(many) || (o.isMesh && !many && o.geometry.index?.count === N * 576)) o.visible = false;
    if (many === 17) { for (let i = 0; i < N; i++) o.instanceMatrix.array.fill(0, i * 16, i * 16 + 16); o.instanceMatrix.needsUpdate = true; }
    if (o.renderOrder === 7) { const at = Object.values(o.geometry.attributes).find((a) => a.isInstancedBufferAttribute); for (let i = 0; i < at.count; i++) if (at.getZ(i) > 5) at.setW(i, 0); at.needsUpdate = true; } });`;

async function shoot(kind, time) {
  const f = { ...PICTURE[kind], ...SHOT[kind] }; const b = await browser(f.w, f.h, f.dpr, kind === 'tall');
  try {
    await b.send('Page.navigate', { url: `${SITE}?time=${time}` });
    for (let i = 0; i < 200; i++) { await wait(100); try { if (await b.run("return !!document.querySelector('[data-ready=\"1\"]')")) break; } catch { /* 옮기는 중 */ } }
    await wait(900);
    // 십자가 끝이 바라는 높이에 오도록 화면을 위아래로 밀어 두 번 나눠 찍어요 (그대로 밀기만 해서 똑같이 이어져요)
    const { land, shift, cross: drift } = heroFrame(f.w, f.h, 0);
    const grab = (cross) => b.run(`${BARE} const top = ${cross - drift}; w.heroAt(top + 99); w.heroAt(top); await new Promise((k) => setTimeout(k, 300));
      const c = document.querySelector('[class*="host"] canvas'); return await new Promise((ok) => { const off = w.onFrame(() => { off(); ok(c.toDataURL('image/png')); }); });`);
    const wide = f.w * f.land / land; const lower = f.h - (f.high - f.cross) * wide; // 그림 너비(화면 px) · 아래쪽을 찍을 때 십자가 끝의 높이
    const a = await grab(f.cross * wide); const z = await grab(lower);
    const px = f.dpr; const left = Math.round((f.w * (.5 + shift) - f.x * wide) * px); const W = Math.round(wide * px); const H = Math.round(f.high * wide * px); const drop = Math.round((f.cross * wide - lower) * px);
    const buf = (s) => Buffer.from(s.split(',')[1], 'base64'); const full = f.h * px;
    // 겹치는 띠에서 스르르 이어 붙여요
    const top = await sharp(buf(a)).ensureAlpha().toBuffer(); const seam = 120 * px; const from = drop; const start = Math.round((from + full) / 2 - seam / 2);
    const ramp = Buffer.from(`<svg width="${f.w * px}" height="${full}"><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="${start}" fill="#fff"/><rect y="${start}" width="100%" height="${seam}" fill="url(#g)"/></svg>`);
    const upper = await sharp(top).composite([{ input: ramp, blend: 'dest-in' }]).png().toBuffer();
    const all = await sharp({ create: { width: f.w * px, height: full + drop, channels: 4, background: '#fff' } }).composite([{ input: buf(z), left: 0, top: drop }, { input: upper, left: 0, top: 0 }]).png().toBuffer();
    const file = join(OUT, `still-${kind}-${time}.webp`);
    await sharp(all).extract({ left, top: 0, width: W, height: H }).removeAlpha().resize(f.out).webp({ quality: f.q, effort: 6 }).toFile(file);
    console.log(`${kind} ${time}`, `${Math.round(statSync(file).size / 1024)}KB`);
  } finally { await b.close(); }
}

const jobs = Object.keys(SHOT).flatMap((k) => ['day', 'eve'].map((t) => [k, t])).filter(([k, t]) => !process.env.ONLY || process.env.ONLY === `${k}-${t}`);
await Promise.all(jobs.map(([k, t]) => shoot(k, t)));
