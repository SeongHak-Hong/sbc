// 소리는 파일 없이 만들어요. 처음에는 꺼져 있고, 켜면 나무 놓이는 소리·발소리·종소리가 나요.
let ctx = null; let on = false; let out = null;
export const soundOn = () => on;
export function setSound(v) { on = v; if (v && !ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination); } if (v) ctx.resume?.(); }
function tone(f, d, v, type = 'sine', at = 0, slide = 1) { const t = ctx.currentTime + at; const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
function knock(f, d, v, at = 0) { const t = ctx.currentTime + at; const n = Math.floor(ctx.sampleRate * d); const b = ctx.createBuffer(1, n, ctx.sampleRate); const a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; const s = ctx.createBufferSource(); s.buffer = b; const q = ctx.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 2.2; const g = ctx.createGain(); g.gain.value = v; s.connect(q).connect(g).connect(out); s.start(t); }
export const play = {
  plank() { if (!on) return; knock(620, .10, 1.3); tone(196, .16, .55, 'triangle', 0, .72); knock(980, .05, .5, .10); },
  step() { if (!on) return; knock(420, .06, .5); },
  bloom() { if (!on) return; [784, 988, 1175].forEach((f, i) => tone(f, .5, .16, 'sine', i * .07)); },
  light() { if (!on) return; [523, 659, 784, 1047].forEach((f, i) => tone(f, .9, .18, 'sine', i * .11)); },
  bell() { if (!on) return; [0, 1.05, 2.1].forEach((at, k) => [[1, .34, 2.8], [2.01, .16, 2.0], [2.76, .12, 1.4], [5.4, .05, .7]].forEach(([r, v, d]) => tone(523 * r, d, v * (1 - k * .22), 'sine', at))); },
};
export const buzz = (ms = 14) => { try { navigator.vibrate?.(ms); } catch { /* 진동이 없는 기기 */ } };
