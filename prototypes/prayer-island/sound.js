// 소리는 파일 없이 만들어요. 처음에는 꺼져 있고, 켜면 찬양이 잔잔히 흐르면서 나무 놓이는 소리·발소리·종소리가 나요.
// 찬양은 섬에 머무는 동안에만 흘러요: 편지나 창을 열면 작고 먹먹해지고, 다른 화면으로 가거나 휴대폰을 덮으면 멈춰요.
import { jukebox } from './music.js';
import { SONGS, songOfDay } from './songs.js';

let ctx = null; let on = false; let here = true; let out = null; let music = null; let low = false; let rest = 0;
let only = null; let now = null; const ears = new Set(); // 고른 곡(null 이면 차례로) · 지금 흐르는 곡 · 곡이 넘어가면 알려 줄 곳
const tell = (id) => { now = id; ears.forEach((fn) => fn()); };
export const soundOn = () => on;
/** 지금 흐르는 곡의 이름표(id)와, 곡이 넘어갈 때 알려 주기 */
export const songNow = () => now;
export const watchSong = (fn) => { ears.add(fn); return () => ears.delete(fn); };
const flow = () => { // 켜져 있고, 섬에 있고, 화면이 보일 때만
  if (!ctx) return; clearTimeout(rest);
  if (on && here && !document.hidden) { ctx.resume?.()?.catch?.(() => {}); music?.play(); } else { music?.pause(); rest = setTimeout(() => ctx.suspend?.()?.catch?.(() => {}), 1000); }
};
/** 소리 켜기·끄기. 켜면 지금 흐르는 찬송가의 제목을 돌려줘요 (껐거나, 소리를 낼 수 없는 기기면 빈 글) */
export function setSound(v) {
  on = v;
  if (v && !ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' }); } catch { on = false; return ''; }
    tell(only || songOfDay()); out = ctx.createGain(); out.gain.value = .9; out.connect(ctx.destination); music = jukebox(ctx, out, { first: now, only, tell }); music.hush(low);
    document.addEventListener('visibilitychange', flow); window.addEventListener('pointerdown', () => { if (on && here && ctx.state !== 'running') flow(); }, { passive: true }); // 전화가 왔다 가면 다음에 누를 때 이어져요
  }
  flow(); return v ? SONGS.find((s) => s.id === now).title : '';
}
/** 듣고 싶은 곡 고르기: 그 곡이 되풀이돼요. null 이면 목록 차례로 이어서 들어요 */
export function pickSong(id) { only = id; music?.pick(id); }
/** 편지나 창이 열려 있는 동안 찬양을 작게 */
export function hush(v) { low = v; music?.hush(v); }
/** 섬에 들어올 때 true, 떠날 때 false */
export function inIsland(v) { here = v; flow(); }

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const chord = (from, n) => (music?.tones(from, n) || [0, 4, 7, 12].map((x) => from + x).slice(0, n)).map(hz); // 지금 흐르는 화음에 맞춘 음들
function tone(f, d, v, type = 'sine', at = 0, slide = 1) { const t = ctx.currentTime + at; const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
function knock(f, d, v, at = 0) { const t = ctx.currentTime + at; const n = Math.floor(ctx.sampleRate * d); const b = ctx.createBuffer(1, n, ctx.sampleRate); const a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; const s = ctx.createBufferSource(); s.buffer = b; const q = ctx.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 2.2; const g = ctx.createGain(); g.gain.value = v; s.connect(q).connect(g).connect(out); s.start(t); }
export const play = {
  plank() { if (!on) return; knock(620, .10, 1.3); tone(196, .16, .55, 'triangle', 0, .72); knock(980, .05, .5, .10); },
  step() { if (!on) return; knock(420, .06, .9); },
  bloom() { if (!on) return; chord(79, 3).forEach((f, i) => tone(f, .5, .16, 'sine', i * .07)); },
  light() { if (!on) return; chord(72, 4).forEach((f, i) => tone(f, .9, .18, 'sine', i * .11)); },
  bell() { if (!on) return; music?.dip(3.4); const f = hz((music?.tonic() ?? 60) + 12); [0, 1.05, 2.1].forEach((at, k) => [[1, .34, 2.8], [2.01, .16, 2.0], [2.76, .12, 1.4], [5.4, .05, .7]].forEach(([r, v, d]) => tone(f * r, d, v * (1 - k * .22), 'sine', at))); }, // 종이 울리는 동안 찬양은 잠시 숨을 죽여요
};
export const buzz = (ms = 14) => { try { navigator.vibrate?.(ms); } catch { /* 진동이 없는 기기 */ } };
