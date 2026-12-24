// 배경 찬양: 저작권 보호 기간이 끝난 찬송가 네 곡의 곡조를 칼림바·오르골·줄 소리로 새로 편곡했어요.
// 가사·음원·지금 찬송가집의 화음은 쓰지 않고, 소리는 파일 없이 여기서 만들어요 (곡조의 출처와 작곡가는 docs/prayer-setup.md).
// 길이의 단위는 8분음표. 곡조는 '음이름+옥타브:길이', 화음은 '이름:길이' (길이를 안 적으면 반 마디). 제목과 차례는 songs.js 에 있어요.
import { SONGS as NAMES } from './songs.js';

const HOUR = 'D4:1 F#4:2 G4:1 A4:2 A4:1 B4:2 C#5:1 D5:2 B4:1 A4:2 F#4:1 F#4:1 E4:1 D4:1'; const HOUR2 = 'D4:1 D4:2 E4:1 F#4:2 F#4:1 G4:2 A4:1 B4:2 G4:1 F#4:2 D4:1 D4:1 C#4:1 D4:1';
const HIGH = 'D5:2 C#5:1 D5:2 B4:1 A4:2 F#4:1'; const HIGH2 = 'F#4:2 G4:1 A4:2 G4:1 F#4:2 D4:1';
const LOVE = 'G4:2 E4:2 E4:2 D4:2 E4:2 G4:2 G4:4 A4:2 A4:2'; const LOVE2 = 'E4:2 C4:2 C4:2 B3:2 C4:2 E4:2 E4:4 F4:2 F4:2';
const EARTH = 'C5:2 Bb4:2 G4:2 G4:2 F4:1 Eb4:1 G4:2 F4:2 Eb4:2 Bb3:2 Eb4:1 F4:1 G4:2 Bb4:2 F4:1 G4:1 Eb4:6'; const EARTH2 = 'Ab4:2 G4:2 Eb4:2 D4:2 D4:1 C4:1 D4:2 D4:2 C4:2 G3:2 C4:1 D4:1 Eb4:2 D4:2 D4:1 Eb4:1 Bb3:6';
const FRIEND = 'C5:3 C5:1 D5:1 C5:1 A4:1 F4:1 F4:4 D4:4 C4:3 F4:1 A4:1'; const FRIEND2 = 'A4:3 A4:1 Bb4:1 A4:1 F4:1 C4:1 D4:4 Bb3:4 A3:3 C4:1 F4:1'; const FRIEND3 = FRIEND2.replace('Bb3', 'B3');

const LEVEL = .75; // 찬양의 크기 (효과음보다 작게)

const SCORE = {
  hour: { bar: 6, pick: 1, u: .372, tonic: 62, comp: 'lull',
    tune: `${HOUR} E4:2 F#4:1 E4:2 ${HOUR} F#4:2 E4:1 D4:2 A4:1 ${HIGH} A4:2 A4:1 ${HIGH} E4:2 ${HOUR} F#4:2 E4:1 D4:2`,
    alto: `${HOUR2} C#4:2 D4:1 C#4:2 ${HOUR2} D4:2 C#4:1 A3:2 F#4:1 ${HIGH2} F#4:2 D4:1 ${HIGH2} C#4:2 ${HOUR2} D4:2 C#4:1 A3:2`,
    one: 'D D G G D Bm A A7  D D G G D/A Bm D/A:2 A7:1 D  D G D D/F# D G D/F# A7  D D7 G G D/A Bm D/A:2 A7:1 D',
    two: 'D F#m G Em7 D/F# Bm7 E7/G# A7  D F#m G Em7 D/A Bm7 D/A:2 A7:1 D  D D/F#:2 G:1 D/F# Bm7 Bm7 D/F#:2 G:1 D/A A7  D D7/F# G G#dim D/A Bm7 D/A:2 A7:1 D',
    last: 93, hold: { 81: .4, 82: .4 } }, // 늘임표: 마지막 줄의 가장 높은 음
  world: { bar: 8, pick: 2, u: .335, tonic: 63, comp: 'flow',
    tune: `Eb4:1 F4:1 G4:2 Bb4:2 G4:2 F4:2 Eb4:6 F4:1 G4:1 Ab4:2 C5:2 Bb4:2 G4:2 F4:6 ${EARTH} Bb4:2 Eb5:2 Bb4:2 C5:2 D5:2 Eb5:6 Eb5:1 D5:1 C5:2 Eb5:2 D5:2 C5:2 Bb4:6 ${EARTH}`,
    alto: `C4:1 D4:1 Eb4:2 G4:2 Eb4:2 D4:2 Bb3:6 D4:1 Eb4:1 Eb4:2 Ab4:2 G4:2 Eb4:2 D4:6 ${EARTH2} F4:2 G4:2 G4:2 Ab4:2 Ab4:2 G4:6 G4:1 F4:1 Eb4:2 Ab4:2 Ab4:2 Ab4:2 G4:6 ${EARTH2}`,
    one: 'Eb Bb7 Eb Eb Ab Eb Bb Bb7  Eb Bb7 Bb7 Eb Eb Bb7 Eb Eb  Eb Ab:2 Bb7:2 Eb Cm Ab Bb7 Eb Eb  Eb Bb7 Bb7 Eb Eb Bb7 Eb Eb',
    two: 'Eb Gm7 Cm7 Eb/Bb Ab Eb/G Fm7 Bb7  Eb Bb7 Bb7 Cm7 Eb/G Bb7 Eb Eb/G  Eb Ab:2 Bb7:2 Eb Cm7 Ab Bb7 Eb/G Cm7  Eb Bb7 Bb7 Cm7 Eb/G Bb7 Eb Eb',
    last: 120 },
  love: { bar: 8, pick: 0, u: .305, tonic: 60, comp: 'skip', swing: .15,
    tune: `${LOVE} C5:2 A4:2 A4:2 G4:2 G4:4 ${LOVE} G4:2 C4:2 E4:2 D4:2 C4:4 G4:4 E4:2 G4:2 A4:2 C5:6 G4:4 E4:2 C4:2 E4:2 D4:6 G4:4 E4:2 G4:2 A4:2 C5:4 A4:2 G4:2 C4:2 E4:2 D4:2 C4:8`,
    alto: `${LOVE2} A4:2 F4:2 F4:2 E4:2 E4:4 ${LOVE2} E4:2 G3:2 C4:2 B3:2 G3:4 E4:4 C4:2 E4:2 F4:2 A4:6 E4:4 C4:2 A3:2 C4:2 B3:6 E4:4 C4:2 E4:2 F4:2 A4:4 F4:2 E4:2 G3:2 C4:2 B3:2 G3:8`,
    one: 'C C C C F F F C  C C C C7 F C C/G:2 G7:2 C  C C F F C Am C/G:2 G:2 G7  C C7 F Dm7 C/G C/G:2 G7:2 C C',
    two: 'C Am7 C/E C F Dm7 F C  C Am7 C/G C7 F C/E C/G:2 G7:2 C  C Em7 F F/A C/E Am7 D7/F#:2 G:2 G7  C C7 F/A Dm7 C/G C/G:2 G7:2 C C',
    last: 120 },
  friend: { bar: 8, pick: 0, u: .352, tonic: 65, comp: 'pick',
    tune: `${FRIEND} F4:1 C5:1 A4:1 G4:8 ${FRIEND} G4:1 F4:1 E4:1 F4:8 G4:3 F#4:1 G4:1 A4:1 Bb4:1 G4:1 A4:4 C5:4 D5:3 D5:1 C5:1 A4:1 Bb4:1 A4:1 G4:8 ${FRIEND} G4:1 F4:1 E4:1 F4:8`,
    alto: `${FRIEND2} C4:1 A4:1 F4:1 E4:8 ${FRIEND3} E4:1 D4:1 C4:1 A3:8 E4:3 D#4:1 E4:1 F4:1 G4:1 E4:1 F4:4 A4:4 Bb4:3 Bb4:1 A4:1 F4:1 G4:1 F4:1 E4:8 ${FRIEND3} E4:1 D4:1 C4:1 A3:8`,
    one: 'F Bb:2 F:2 Bb Gm7 F F C C7  F Bb:2 F:2 Bb Gm7 F/C C7 F F  C7 C7 F F Bb F C C7  F Bb:2 F:2 Bb Gm7 F/C C7 F F',
    two: 'F Bb:2 F/A:2 Bb Gm7 F/A Dm7 Gm7 C7  F Bb:2 F/A:2 Bb Bdim F/C C7 F F  C7/E C7 F Dm7 Bb F/A G7 C7  F Bb:2 F/A:2 Bb Bdim F/C C7 F F',
    last: 120 },
};
export const SONGS = NAMES.map((name) => ({ ...name, ...SCORE[name.id] }));

/* ── 악보 읽기 ── */
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; const KIND = { '': [0, 4, 7], 7: [0, 4, 7, 10], m: [0, 3, 7], m7: [0, 3, 7, 10], dim: [0, 3, 6, 9] };
const pc = (s) => (STEP[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? 11 : 0)) % 12;
const notes = (text) => { let at = 0; return text.trim().split(/\s+/).map((w) => { const [, n, o, d] = /^([A-G][#b]?)(\d):(\d+)$/.exec(w); const e = { at, d: +d, m: 12 * (+o + 1) + STEP[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) }; at += e.d; return e; }); };
const chords = (text, half) => { let at = 0; return text.trim().split(/\s+/).map((w) => { const [, r, k = '', b, d = half] = /^([A-G][#b]?)(m7|dim|m|7)?(?:\/([A-G][#b]?))?(?::(\d+))?$/.exec(w); const root = pc(r); const e = { at, d: +d, set: KIND[k].map((x) => (root + x) % 12), bass: b ? pc(b) : root, root }; at += e.d; return e; }); };
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** 한 곡을 연주 순서로 풀어요: 전주(마지막 두 마디) → 칼림바 한 절 → 오르골 한 절 → 끝 화음.
 *  돌려주는 값: { list: [{ t 시각, k 악기, m 음, v 세기, p 좌우, o 손을 떼는 때 }], map: [{ t, set 화음 }], len } (초) */
export function compose(song) {
  const { bar, pick, u, comp, last, hold = {}, swing = 0 } = song; const all = 16 * bar; const tail = all - 2 * bar; const A = 2 * bar; const B = A + all; const end = B + all; // 두 절의 첫 박과 끝 화음
  const tune = notes(song.tune); const alto = notes(song.alto); const rnd = dice(97); const list = []; const map = [];

  // 사람이 치듯 숨 쉬는 빠르기: 넉 마디 끝마다 살짝, 전주와 절의 끝에서는 조금 더, 곡의 끝에서는 천천히
  const part = (x) => (x < A ? [0, x + tail] : x < B ? [1, x - A] : [2, x - B]); // [전주·첫 절·둘째 절, 절 안의 자리]
  const slow = (x) => { const [n, y] = part(x); const r = Math.min(1, Math.max(0, (y - tail) / (last - tail))); return 1 + (y > last ? .08 : [.16, .10, .36][n] * r * r) + (y < tail && y % (4 * bar) >= 3.5 * bar ? .05 : 0) + (n === 2 && hold[y] ? hold[y] : 0); };
  const start = [0]; for (let x = 0; x < end + 2 * bar; x++) start.push(start[x] + u * slow(x));
  const when = (x) => { const i = Math.floor(x + 1e-6); return start[i] + (x - i + (i % 2 ? swing : 0)) * (start[i + 1] - start[i]) + .12; };
  const swell = (x) => { const y = Math.max(0, part(x)[1]); return .92 + .11 * Math.sin(Math.PI * ((y % (4 * bar)) / (4 * bar))) + (Math.floor(y / (4 * bar)) === 2 ? .04 : 0); }; // 줄마다 부풀었다 가라앉게
  const add = (x, k, m, v, p = 0, late = 0, off = 0) => { const t = Math.max(.1, when(x) + late + (rnd() - .5) * .012); list.push({ t, k, m, v: v * swell(x) * (.95 + rnd() * .1), p, o: off ? when(off) - t : 0 }); };

  const over = (set, from, n) => { const out = []; for (let m = from; out.length < n; m++) if (set.includes(m % 12)) out.push(m); return out; }; // from 위로 화음의 음 n개
  let low = 56; const voicing = (set) => { let best = null; for (let m = 52; m <= 62; m++) if (set.includes(m % 12)) { const s = Math.abs(m - low) + Math.abs(m - 57) * .3; if (!best || s < best[0]) best = [s, m]; } low = best[1]; return over(set, low, 4); };
  const deep = (p, was) => { let m = 41 + ((p - 41 % 12) + 12) % 12; if (was != null && m + 12 <= 54 && Math.abs(m + 12 - was) < Math.abs(m - was)) m += 12; return m; };
  const calm = (parts, y, m) => { const near = (far) => parts.every((one) => one.every((n) => n.at > y + far || n.at + n.d <= y || ![1, 11].includes(Math.abs(n.m % 12 - m % 12)))); return near(1) ? 2 : near(0) ? 1 : 0; }; // 그 자리(와 바로 다음)의 노래와 반음으로 부딪히지 않는지
  const pick1 = (parts, y, row) => row.find((m) => calm(parts, y, m) === 2) ?? row.find((m) => calm(parts, y, m) === 1);

  // 반주: 낮은 줄 + 아르페지오. 노래와 반음으로 부딪히는 음은 화음의 다른 음으로 비켜 가고, 화음이 바뀌면 손을 떼요
  const bed = (from, text, a, b, loud, parts) => {
    let was = null; const row = chords(text, bar / 2).filter((c) => c.at >= a && c.at < b); row.forEach((c, i) => {
      const x = from + c.at - a; const v = voicing(c.set); let j = i; while (row[j + 1]?.set.join() === c.set.join()) j++; const off = from + row[j].at + row[j].d - a; map.push({ t: when(x), set: c.set });
      let h = i; while (h && row[h - 1].set.join() === c.set.join() && row[h - 1].bass === c.bass) h--; const step = (i - h) % 2 && c.bass === c.root && c.set.includes((c.root + 7) % 12) ? 7 : 0; // 같은 화음이 이어지면 낮은 줄은 으뜸음과 다섯째 음을 오가요
      const tied = (q) => row[q]?.at % (bar / 2) > 0 && row[q].bass === row[q - 1]?.bass; let z = i; while (tied(z + 1)) z++; // 반 마디 안에서 낮은 음이 그대로면 다시 치지 않고 이어요
      if (!tied(i)) add(x, 'bass', was = deep((c.bass + step) % 12, was), (step ? .52 : .60) * loud, 0, 0, from + row[z].at + row[z].d - a);
      const pluck = (dx, n, g, late = 0) => { const m = dx >= 0 && dx < c.d ? pick1(parts, pick + c.at + dx, [n, n + 1, n - 1, n + 2, n - 2].map((q) => v[q]).filter(Boolean)) : null; if (m) add(x + dx, 'string', m, g * loud, -.28, late, off); };
      if (comp === 'lull') { pluck(0, 0, .26); pluck(1, 1, .34); pluck(2, 2, .36); }
      if (comp === 'flow') { pluck(0, 0, .26); pluck(1, 1, .32); pluck(2, 2, .36); pluck(3, 1, .30); }
      if (comp === 'pick') { pluck(1, 2, .32); pluck(2, 0, .30); pluck(2, 1, .24); pluck(3, 3, .30); }
      if (comp === 'skip') { const y = c.at % 4; [0, 1, 2].forEach((n) => pluck(2 - y, n, .30, n * .014)); if (loud > .95) { pluck(1 - y, 1, .20); pluck(3 - y, 2, .24); } }
    });
  };
  const sing = (from, line, a, k, v, up, p = 0, every = null) => line.forEach((n) => { if (n.at < a) return; const x = from + n.at - a; const r = (((n.at - pick) % bar) + bar) % bar; add(x, k, n.m + up, v * (r === 0 ? 1 : r === bar / 2 ? .93 : .84), p, 0, x + n.d); every?.(n, x); });
  const at = (text, y) => chords(text, bar / 2).find((c) => y >= c.at && y < c.at + c.d); // 그 자리의 화음
  const answer = (text, g, parts) => (n, x) => { // 길게 머무는 음에는 종소리가 대답해요
    const close = comp === 'lull' && (n.at + n.d) % 24 === 0; if (n.d < 4 && !close) return; const run = over(at(text, Math.max(0, n.at - pick)).set, n.m + 15, 4); const by = close ? [1, 2] : n.d >= 8 ? [2, 3, 4, 6] : n.d >= 6 ? [2, 3, 4] : [2, 3];
    by.forEach((dx, i) => { const y = Math.min(all - 1, n.at + dx); const want = run[[0, 1, 2, 1][i]]; const m = pick1(parts, y, over(at(text, Math.max(0, y - pick)).set, n.m + 13, 6).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))); if (m) add(x + dx, 'bell', m, g * (1 - i * .1), i % 2 ? .4 : -.4); });
  };
  const spark = (x, y, g) => over(at(song.two, y).set, 79, 5).forEach((m, i) => add(x, 'bell', m, g * (.7 + i * .08), -.4 + i * .2, (i - 5) * .075)); // 별가루처럼 도르르

  sing(0, tune, tail + pick, 'box', .62, 12); bed(0, song.one, tail, all, .72, [tune]); // 전주
  sing(A - pick, tune, 0, 'kalimba', 1, 12, 0, answer(song.one, .20, [tune])); bed(A, song.one, 0, all, .9, [tune]); // 첫 절
  sing(B - pick, tune, 0, 'box', .86, 12, 0, answer(song.two, .20, [tune, alto])); sing(B - pick, tune, 0, 'bell', .10, 24, .2); sing(B - pick, alto, 0, 'kalimba', .42, 12, .26); bed(B, song.two, 0, all, 1, [tune, alto]); // 둘째 절: 둘째 목소리와 함께
  spark(B, 0, .17); spark(B + 8 * bar, 8 * bar, .15);
  const home = [0, 4, 7].map((x) => (song.tonic + x) % 12); map.push({ t: when(end), set: home }); add(end, 'bass', deep(song.tonic % 12), .5); over(home, song.tonic - 5, 7).forEach((m, i) => add(end, i < 4 ? 'string' : 'box', m, .34 + (i > 5 ? .12 : 0), i < 4 ? -.28 : 0, i * .085)); // 끝 화음은 아래에서 위로
  list.sort((a, b) => a.t - b.t); return { list, map, len: when(end) + 5 };
}

/* ── 악기 (울림 하나하나를 더해서 만들어요): [배음, 크기, 잦아드는 시간(초)] ── */
const KINDS = {
  kalimba: { ref: 440, slow: .5, soft: .0028, parts: [[1, 1, .56], [2.004, .11, .28], [3.01, .08, .18], [5.62, .20, .085], [8.9, .07, .035]], thump: .10, gain: .25 },
  box: { ref: 880, slow: .45, soft: .0016, parts: [[1, .82, .62], [1.0017, .30, .74], [2.002, .16, .42], [3.004, .15, .30], [4.01, .06, .20], [6.27, .20, .12], [9.4, .07, .05]], thump: .02, gain: .245 },
  bell: { ref: 1200, slow: .4, soft: .0014, parts: [[1, 1, .60], [2.756, .34, .28], [5.404, .15, .13]], thump: 0, gain: .24 },
  string: { ref: 260, slow: .62, soft: .0022, parts: Array.from({ length: 11 }, (_, i) => { const n = i + 1; return [n * Math.sqrt(1 + .00006 * n * n), Math.abs(Math.sin(n * Math.PI * .21)) / n ** 1.02, .54 / (1 + .24 * i)]; }), thump: .05, gain: .27 },
  bass: { ref: 110, slow: .4, soft: .006, parts: [[1, 1, .62], [2, .50, .46], [3, .26, .30], [4, .12, .18], [5, .06, .11]], thump: .04, gain: .34 },
};
/** 여러 음의 소리를 한 판에 차례로 구워 둬요. 브라우저의 소리 엔진이 화면 뒤에서 만들어서 화면이 멈칫하지 않아요. row: [[악기, 음]], sr: 1초의 표본 수 */
export function bake(row, sr) {
  let end = 0; const plan = row.map(([kind, midi]) => {
    const K = KINDS[kind]; const f = 440 * 2 ** ((midi - 69) / 12); const k = Math.min(1.7, (K.ref / f) ** K.slow); const parts = K.parts.filter(([r]) => r * f < Math.min(13000, sr * .45)); const long = Math.min(3.2, Math.max(...parts.map((p) => p[2])) * k * 5.2); const at = Math.ceil(end * sr) / sr; end = at + long + .02;
    return { K, f, k, parts, long, at, midi, sum: Math.sqrt(parts.reduce((q, p) => q + p[1] * p[1], 0)) * 1.15 };
  });
  const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil(sr * end), sr);
  plan.forEach(({ K, f, k, parts, long, at, midi, sum }) => {
    const hand = c.createGain(); hand.gain.setValueAtTime(0, at); hand.gain.linearRampToValueAtTime(1, at + K.soft); hand.gain.setValueAtTime(1, at + long * .8); hand.gain.linearRampToValueAtTime(0, at + long); hand.connect(c.destination);
    parts.forEach(([r, a, d], i) => { const o = c.createOscillator(); o.frequency.value = r * f; const g = c.createGain(); g.gain.setValueAtTime((a / sum) * (i % 2 ? -1 : 1), at); g.gain.setTargetAtTime(0, at, d * k); o.connect(g).connect(hand); o.start(at); o.stop(at + Math.min(long, d * k * 7)); });
    if (!K.thump) return; const n = Math.floor(sr * .03); const b = c.createBuffer(1, n, sr); const a = b.getChannelData(0); const rnd = dice(41 + midi); let l = 0; for (let j = 0; j < n; j++) { l += ((rnd() * 2 - 1) - l) * .16; a[j] = l * K.thump * (1 - j / n) ** 3; } const s = c.createBufferSource(); s.buffer = b; s.connect(hand); s.start(at); // 손끝이 닿는 작은 소리
  });
  return { spots: plan.map(({ at, long }) => [at, long]), wait: c.startRendering() };
}
/** 작은 방의 울림 */
function room(ctx) { const n = Math.floor(ctx.sampleRate * 1.5); const b = ctx.createBuffer(2, n, ctx.sampleRate); const fall = Math.exp(-6.2 / n); const up = ctx.sampleRate * .012; for (let c = 0; c < 2; c++) { const rnd = dice(7 + c * 90); const a = b.getChannelData(c); let l = 0; let v = 1; for (let i = 0; i < n; i++) { l += ((rnd() * 2 - 1) - l) * (.62 - .46 * i / n); v *= fall; a[i] = l * v * (i < up ? i / up : 1); } } return b; }
const WET = { kalimba: .30, box: .36, bell: .50, string: .18, bass: .04 }; // 방에 울리는 만큼
const REST = { kalimba: .09, box: .12, bell: .2, string: .06, bass: .05 }; // 손을 뗀 뒤에 남는 만큼
/** 악단: strike(음, 시각) 로 한 음을 울려요 */
export function band(ctx, out) {
  const air = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 1800; air.gain.value = 4; air.connect(out); // 오르골의 반짝임을 조금 더
  const dry = ctx.createGain(); dry.connect(air); const send = ctx.createGain(); const hall = ctx.createConvolver(); hall.buffer = room(ctx); const back = ctx.createGain(); back.gain.value = .9; send.connect(hall).connect(back).connect(air); let kept = {}; const seats = {};
  const deep = (e) => e.k === 'bass' || e.k === 'string'; // 낮은 악기는 표본을 반만 써서 기억 공간을 아껴요
  const make = (list) => Promise.all([list.filter(deep), list.filter((e) => !deep(e))].map(async (part, i) => { const row = part.filter((e) => !kept[e.k + e.m] && (kept[e.k + e.m] = {})); if (!row.length) return; const { spots, wait } = bake(row.map((e) => [e.k, e.m]), ctx.sampleRate / (i ? 1 : 2)); const mine = row.map((e) => kept[e.k + e.m]); const buffer = await wait; mine.forEach((one, n) => { [one.at, one.long] = spots[n]; one.buffer = buffer; }); })).catch(() => {});
  const seat = (k, p) => (seats[k + p.toFixed(1)] ||= (() => { const a = ctx.createStereoPanner?.() || ctx.createGain(); if (a.pan) a.pan.value = p; const w = ctx.createGain(); w.gain.value = WET[k]; a.connect(dry); a.connect(w).connect(send); return a; })());
  return {
    known: (e) => Boolean(kept[e.k + e.m]), make,
    clear() { kept = {}; }, // 곡이 바뀌면 앞 곡의 악기 소리는 비워요
    strike(e, t) { const { buffer, at, long } = kept[e.k + e.m] || {}; if (!buffer) return null; const s = ctx.createBufferSource(); s.buffer = buffer; const g = ctx.createGain(); const v = e.v * KINDS[e.k].gain; g.gain.setValueAtTime(v, t); if (e.o > 0) g.gain.setTargetAtTime(v * REST[e.k], t + e.o, .07); s.connect(g).connect(seat(e.k, e.p)); s.start(t, at, long); s.end = t + long; return s; },
  };
}

/** 찬양을 이어서 틀어요. first: 처음 틀 곡, only: 되풀이할 곡(없으면 목록 차례로), tell: 곡이 넘어갈 때마다 이름표를 알려 줄 곳.
 *  play · pause · pick(곡 고르기) · hush(작고 먹먹하게) · dip(종이 울리는 동안) · tones(지금 화음의 음들) */
export function jukebox(ctx, out, { first, only = null, tell = () => {} } = {}) {
  const vol = ctx.createGain(); vol.gain.value = 0; const veil = ctx.createBiquadFilter(); veil.type = 'lowpass'; veil.Q.value = .3; veil.frequency.value = 18000; const under = ctx.createGain(); vol.connect(veil).connect(under).connect(out);
  const spot = (id) => Math.max(0, SONGS.findIndex((s) => s.id === id)); const nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const sheets = []; let players = null; let i = spot(first); let song = null; let k = 0; let from = 0; let timer = 0; let live = []; let quiet = false; let want = false; let cueing = false; let baking = false; let turn = 0;
  const to = (param, v, s, t = ctx.currentTime) => { param.setTargetAtTime(v, t, s); };
  const loud = () => (quiet ? .42 : 1) * LEVEL;
  const tick = () => { // 0.7초 앞까지만 미리 걸어 두고, 다음에 쓸 악기 소리도 조금씩 만들어 둬요
    const now = ctx.currentTime; const { list, len } = song; live = live.filter((s) => s.end > now);
    if (k < list.length && from + list[k].t < now - .1) from = now + .05 - list[k].t; // 화면이 멈칫했으면 몰아서 치지 않고 그만큼 늦춰요
    while (k < list.length && from + list[k].t < now + .7) { const e = list[k++]; const t = Math.max(now, from + e.t); const s = players.strike(e, t); if (s) live.push(s); }
    const soon = baking ? [] : list.slice(k, k + 120).filter((e) => !players.known(e)).slice(0, 12); if (soon.length) { baking = true; players.make(soon).then(() => { baking = false; }); }
    if (now > from + len) { if (!only) i = (i + 1) % SONGS.length; cue(); }
  };
  const start = () => { from = ctx.currentTime + .12 - (k ? song.list[Math.min(k, song.list.length - 1)].t : 0); vol.gain.cancelScheduledValues(ctx.currentTime); to(vol.gain, loud(), k ? .4 : .05); tick(); timer = setInterval(tick, 180); };
  const still = (fade, ring) => { clearInterval(timer); timer = 0; const t = ctx.currentTime; to(vol.gain, 0, fade); live.forEach((s) => s.stop(t + ring)); live = []; return t; };
  const cue = async (gap = 0) => { // 곡을 펴고, 첫 몇 초에 쓸 악기 소리가 다 되면 시작해요. 그 사이에 다른 곡을 고르면 나중에 고른 곡만 시작해요
    const my = ++turn; cueing = true; clearInterval(timer); timer = 0; k = 0; tell(SONGS[i].id); await nap(0);
    if (my !== turn) return; song = sheets[i] ||= compose(SONGS[i]); players ||= band(ctx, vol); players.clear(); await Promise.all([players.make(song.list.slice(0, 16)), nap(gap)]); if (my !== turn) return; cueing = false; if (want) start();
  };
  return {
    play() { want = true; if (timer || cueing) return; if (song) start(); else cue(); },
    pause() { want = false; if (!timer) return; const t = still(.15, .8); while (k && from + song.list[k - 1].t > t) k--; },
    pick(id) { // 그 곡이 되풀이돼요. 비워 두면 지금 곡부터 목록 차례로. 지금 흐르는 곡을 고르면 끊지 않고 이어요
      only = id; if (!id) return; const n = spot(id); if (n === i && (cueing || (timer && ctx.currentTime < from + song.len - 5))) return;
      i = n; if (timer) still(.05, .3); if (song) cue(300); else tell(id);
    },
    hush(v) { quiet = v; to(veil.frequency, v ? 1500 : 18000, .25); if (timer) to(vol.gain, loud(), v ? .25 : .5); },
    dip(s) { const t = ctx.currentTime; under.gain.cancelScheduledValues(t); to(under.gain, .12, .1, t); to(under.gain, 1, .8, t + s); },
    tones(low, n) { let c = song?.map[0]; const t = ctx.currentTime - from + .08; for (const x of song?.map || []) { if (x.t > t) break; c = x; } const set = c?.set || [0, 4, 7]; const row = []; for (let m = low; row.length < n; m++) if (set.includes(m % 12)) row.push(m); return row; },
    tonic: () => SONGS[i].tonic,
  };
}
