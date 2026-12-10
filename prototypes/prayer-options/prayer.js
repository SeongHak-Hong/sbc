/* 중보기도 페이지 시안 — 세 가지 모습 (A 정원 · B 편지 · C 식탁)
   세 휴대폰은 같은 기도 데이터와 같은 신청 흐름을 쓰고, 장면과 '기도했어요' 반응만 다르다.

   모션 (animate 스킬 기준)
   - '기도했어요'는 한 번 들를 때 몇 번 누르는 동작 → 피드백 + 작은 기쁨. 1초 안에 끝낸다.
   - 시트 열기 360ms · 닫기 240ms, index.css의 --ease-smooth. 화면 안에서 옮겨 가는 편지만 강한 ease-in-out.
   - 가만히 있을 때 흔들리는 연출은 없다 (어르신 사용자, 읽는 데 방해).
   - prefers-reduced-motion: 위치·크기 변화는 빼고 투명도만 바꾼다. */

const RM = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduce = () => RM.matches;
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const EASE_IO = 'cubic-bezier(0.77, 0, 0.175, 1)';
const ASSET = '../../src/assets/';
const LOGO = ASSET + 'shintanjin-baptist-church-logo.svg';
const MAILBOX = ASSET + 'newcomer/shintanjin-baptist-church-newcomer-inquiry-mailbox.webp';
const TODAY = '12월 10일';
const STAMP_DATE = '12. 10';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const chunk = (a, n) => a.reduce((r, x, i) => (i % n ? r[r.length - 1].push(x) : r.push([x]), r), []);
let seq = 0;

/* ───────── 예시 기도 제목 (시안용) ─────────
   owned: 이 휴대폰 주인이 부탁한 기도. from: 'PC' 는 PC에서 부탁해서, 열쇠로 불러오기 전엔 이 휴대폰이 모른다.
   vis: 'team' 은 중보기도팀에게만 (정원에는 안 보이고 '내 기도'에만) */
const SAMPLES = () => [
  { id: 'p1', tone: 2, owned: true, from: 'PC', title: '어머니 무릎 수술이 잘 끝나도록', text: '다음 주 화요일에 어머니가 무릎 수술을 받으세요. 수술이 잘 끝나고, 회복하시는 동안 덜 아프시도록 기도해 주세요.', who: '가족', name: null, count: 14, cheers: 6, team: '12월 8일', date: '12월 1일', until: '1월 1일' },
  { id: 'p2', tone: 0, title: '옮긴 회사에 잘 적응하도록', text: '이번 달에 회사를 옮겼어요. 새 일을 잘 배우고 좋은 동료들을 만나도록 기도 부탁드려요.', who: '일터', name: '김○○ 성도', count: 5, cheers: 2, team: null, date: '12월 9일', until: '12월 23일' },
  { id: 'p3', tone: 1, title: '오랜 불면이 나아지도록', text: '몇 달째 밤에 잠을 잘 못 자요. 몸과 마음이 쉬고, 다시 푹 잘 수 있도록 기도해 주세요.', who: '건강', name: null, count: 2, cheers: 1, team: '12월 8일', date: '12월 5일', until: '1월 5일' },
  { id: 'p4', tone: 1, title: '이사 온 동네에서 좋은 이웃을 만나도록', text: '지난달 신탄진으로 이사 왔어요. 아이들과 함께 마음 나눌 이웃을 만나고, 교회에도 잘 스며들고 싶어요.', who: '이웃', name: '은혜 엄마', count: 9, cheers: 4, team: '12월 8일', date: '12월 2일', until: '1월 2일' },
  { id: 'p6', tone: 2, owned: true, title: '고3 아들이 진로를 잘 정하도록', text: '수능을 마친 아들이 어느 학과로 갈지 고민하고 있어요. 하고 싶은 일을 찾고 마음에 확신을 얻도록 기도해 주세요.', who: '가족', name: null, count: 3, cheers: 2, team: '12월 8일', date: '12월 4일', until: '1월 4일' },
  { id: 'r2', tone: 0, owned: true, from: 'PC', vis: 'team', title: '가게 형편이 나아지도록', text: '작은 가게를 하는데 요즘 손님이 많이 줄었어요. 버틸 힘과 지혜를 주시도록 기도해 주세요.', who: '일터', name: null, count: 0, cheers: 0, team: '12월 8일', date: '12월 6일', until: '1월 6일' },
  { id: 'p5', tone: 1, answered: true, title: '딸이 일할 곳을 찾도록', text: '졸업한 딸이 반년째 일자리를 찾고 있어요. 지치지 않고 맞는 곳을 만나도록 기도해 주세요.', who: '가족', name: null, count: 32, cheers: 11, joy: 18, team: '11월 24일', date: '11월 3일', until: '12월 3일', answerNote: '딸이 12월부터 새 직장에 출근해요. 함께 기도해 주셔서 고마워요.', answerDate: '12월 1일' },
];

const CHEERS = ['함께 기도해요', '혼자가 아니에요', '주님이 함께하세요'];
const PERIOD_UNTIL = { '2주': '12월 24일', '한 달': '1월 10일', '석 달': '3월 10일' };
const CRISIS = /(죽고\s*싶|자살|자해|살고\s*싶지\s*않|사라지고\s*싶|끝내고\s*싶)/;
const TEAM_DONE = ['중보기도팀에게 전했어요', '홈페이지에는 올라가지 않아요. 중보기도팀이 읽고, 화요일 중보기도회에서 함께 기도할게요.'];

/* 내 기도 열쇠: 처음 기도를 부탁할 때 생기는 숫자 8자리. 같은 열쇠가 있는 기기는 어디서든 내 기도를 고치고 마무리한다. */
const KEY_HERE = '3519-2740'; // 시안: 이 휴대폰의 열쇠 (p6을 부탁할 때 생김)
const fmtKey = (digits) => (digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4, 8)}` : digits);
const newKey = () => fmtKey(String(Math.floor(Math.random() * 1e8)).padStart(8, '0'));

// 시안용 QR 그림 (진짜 QR 아님): 모서리 세 네모 + 시간 줄 + 열쇠로 정해지는 무늬
function qrSVG(seedStr) {
  const N = 25;
  let s = [...String(seedStr)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const g = Array.from({ length: N }, () => Array(N).fill(0));
  const fixed = Array.from({ length: N }, () => Array(N).fill(false));
  const put = (r, c, on) => { if (r >= 0 && c >= 0 && r < N && c < N) { fixed[r][c] = true; g[r][c] = on ? 1 : 0; } };
  [[0, 0], [0, N - 7], [N - 7, 0]].forEach(([r0, c0]) => {
    for (let r = -1; r <= 7; r += 1) for (let c = -1; c <= 7; c += 1) {
      const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      put(r0 + r, c0 + c, inside && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)));
    }
  });
  for (let r = -2; r <= 2; r += 1) for (let c = -2; c <= 2; c += 1) put(18 + r, 18 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < N - 8; i += 1) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  let d = '';
  for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) {
    if (!fixed[r][c]) g[r][c] = rnd() < 0.47 ? 1 : 0;
    if (g[r][c]) d += `M${c + 2} ${r + 2}h1v1h-1z`;
  }
  return `<svg viewBox="0 0 ${N + 4} ${N + 4}" role="img" aria-label="내 기도 열쇠 QR 코드" shape-rendering="crispEdges"><rect width="${N + 4}" height="${N + 4}" fill="#fff"/><path d="${d}" fill="#1d1d1f"/></svg>`;
}

const ICON = {
  close: '<svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><path d="M12.5 12.5l11 11M23.5 12.5l-11 11" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>',
  menu: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 8.5h16M4 15.5h16" stroke="#1d1d1f" stroke-width="2" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  people: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.5" cy="7.6" r="3.3" fill="#37ABEA"/><path d="M2.6 19.4c.5-3.9 3-6.1 5.9-6.1s5.4 2.2 5.9 6.1Z" fill="#37ABEA"/><circle cx="16.4" cy="8.8" r="2.7" fill="#9ACDEF"/><path d="M14.2 14.1a5 5 0 0 1 2.2-.5c2.5 0 4.6 1.9 5 5.8h-6.1Z" fill="#9ACDEF"/></svg>',
};
const CLOSE_BTN = `<div class="sheet-close-wrap"><button class="sheet-close" data-act="close" aria-label="닫기"><i>${ICON.close}</i></button></div>`;

const SKINS = {
  garden: {
    title: '함께 물 주는<br>기도 정원',
    lead: '기도 제목 하나하나가 작은 씨앗이에요. 기도할 때마다 물을 주고, 자라게 하시는 하나님을 함께 기다려요.',
    today: '오늘 물 준 화분',
    place: '정원',
    slotOn: '#6fb3e6',
    icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8C10.4 5.1 12.4 7.5 12.4 10a4.4 4.4 0 0 1-8.8 0C3.6 7.5 5.6 5.1 8 1.8Z" fill="#fff"/></svg>',
    hint: '물을 적게 받은 화분부터 놓았어요.',
    short: (n) => `물 ${n}번`,
    long: (n) => `${n}명이 물을 주며 기도했어요`,
    pray: '물 주며 기도했어요',
    verse: ['나는 심었고 아볼로는 물을 주었으되 오직 하나님은 자라나게 하셨나니', '고린도전서 3:6'],
    doneTitle: '씨앗을 심었어요',
    doneText: '중보기도팀이 읽어 보고 하루 안에 정원에 심어요. 화요일 중보기도회에서도 함께 기도할게요.',
  },
  letters: {
    title: '오늘 도착한<br>기도 편지',
    lead: '한 통씩 열어 읽고, 기도한 뒤 도장을 찍어 주세요. 도장이 모이면 보낸 분께 마음이 전해져요.',
    today: '오늘 도장 찍은 편지',
    place: '편지함',
    slotOn: '#ee8b73',
    icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13.6C3.4 10.5 1.8 8.2 1.8 5.9A3.1 3.1 0 0 1 8 4.6a3.1 3.1 0 0 1 6.2 1.3c0 2.3-1.6 4.6-6.2 7.7Z" fill="#fff"/></svg>',
    hint: '도장을 적게 받은 편지부터 와요.',
    short: (n) => `도장 ${n}개`,
    long: (n) => `${n}명이 기도하고 도장을 찍었어요`,
    pray: '기도하고 도장 찍기',
    verse: ['너희가 짐을 서로 지라 그리하여 그리스도의 법을 성취하라', '갈라디아서 6:2'],
    doneTitle: '기도 편지를 보냈어요',
    doneText: '중보기도팀이 읽어 보고 하루 안에 편지함에 넣어요. 화요일 중보기도회에서도 함께 기도할게요.',
  },
  table: {
    title: '기도의 식탁에<br>함께 앉아요',
    lead: '기도 제목마다 찻주전자가 하나씩 놓여 있어요. 기도할 때마다 그 곁에 찻잔을 하나 두어요. 혼자 기다리지 않도록요.',
    today: '오늘 곁에 둔 찻잔',
    place: '식탁',
    slotOn: '#cf9a66',
    icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.4 5h8.4v4.1a3.4 3.4 0 0 1-3.4 3.4H5.8a3.4 3.4 0 0 1-3.4-3.4Z" fill="#fff"/><path d="M10.8 6.3h1.1a1.8 1.8 0 0 1 0 3.6h-1.1" stroke="#fff" stroke-width="1.5" fill="none"/></svg>',
    hint: '찻잔이 적은 자리부터 놓았어요.',
    short: (n) => `찻잔 ${n}`,
    long: (n) => `${n}명이 곁에서 기도했어요`,
    pray: '찻잔 두고 기도했어요',
    verse: ['즐거워하는 자들과 함께 즐거워하고 우는 자들과 함께 울라', '로마서 12:15'],
    doneTitle: '식탁에 자리를 마련했어요',
    doneText: '중보기도팀이 읽어 보고 하루 안에 식탁에 올려요. 화요일 중보기도회에서도 함께 기도할게요.',
  },
};

/* ───────── 그림 (새가족 페이지 그림처럼: 둥근 면, 선 없음, 옅은 그라데이션, 거친 입자) ───────── */
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<linearGradient id="g-coral" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9b4a0"/><stop offset="1" stop-color="#ea8165"/></linearGradient>
<linearGradient id="g-sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b6daf3"/><stop offset="1" stop-color="#74ade0"/></linearGradient>
<linearGradient id="g-butter" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9e0a1"/><stop offset="1" stop-color="#e9bb5b"/></linearGradient>
<linearGradient id="g-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#acd8a0"/><stop offset="1" stop-color="#67a870"/></linearGradient>
<linearGradient id="g-env-0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdeee7"/><stop offset="1" stop-color="#f6d4c6"/></linearGradient>
<linearGradient id="g-env-1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eff7fd"/><stop offset="1" stop-color="#d4e7f6"/></linearGradient>
<linearGradient id="g-env-2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdf7e4"/><stop offset="1" stop-color="#f3e1b2"/></linearGradient>
<clipPath id="env-clip"><rect width="320" height="210" rx="18"/></clipPath>
<filter id="grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.25  0 0 0 0 0.16  0 0 0 -2.2 1.32" result="s"/>
  <feComposite in="s" in2="SourceAlpha" operator="in" result="si"/>
  <feComponentTransfer in="si" result="ss"><feFuncA type="linear" slope="0.16"/></feComponentTransfer>
  <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="ss"/></feMerge>
</filter>
</defs></svg>`;

const TONES = [
  { grad: 'g-coral', light: '#f8b9a5', base: '#f29a80', dark: '#dc7a60' },
  { grad: 'g-sky', light: '#c6e2f6', base: '#93c5ec', dark: '#679fd2' },
  { grad: 'g-butter', light: '#fae3ad', base: '#f3cf7e', dark: '#d9ac52' },
];

/* A안: 화분. 단계 0 씨앗 · 1 새싹(1~2) · 2 잎(3~5) · 3 무성(6~11) · 4 꽃봉오리(12~) · 5 꽃(응답됐을 때만) */
const LEAF = 'M0 0C4 -8 15 -10 23 -3C15 3 6 4 0 0Z';
const TULIP_PATHS = '<path d="M0 4C-4.5 4 -10.5 .8 -11 -6.2C-11.4 -11.5 -9.4 -16 -7 -18.2C-5 -13.4 -2.6 -12.2 0 -16.4C2.6 -12.2 5 -13.4 7 -18.2C9.4 -16 11.4 -11.5 11 -6.2C10.5 .8 4.5 4 0 4Z" fill="url(#g-coral)"/><path d="M0 -16.4C-2.2 -12 -3 -6.6 0 1.4C3 -6.6 2.2 -12 0 -16.4Z" fill="#fccab9" opacity=".9"/>';
const leaf = (y, s, dir, rot) => `<path d="${LEAF}" fill="url(#g-leaf)" transform="translate(60 ${y})${dir < 0 ? ' scale(-1 1)' : ''} rotate(${rot}) scale(${s})"/>`;
const pair = (y, s, rot) => leaf(y, s, 1, rot) + leaf(y, s, -1, rot);

function stageOf(it) {
  if (it.answered) return 5;
  if (it.pending) return 0;
  const n = it.count;
  return n >= 12 ? 4 : n >= 6 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0;
}
function plantInner(stage) {
  if (stage === 0) return '<ellipse cx="60" cy="86.5" rx="6.5" ry="4.2" fill="#b98563"/><path d="M60 83.5c0-4 1.6-6.6 4.6-7.6" stroke="#7db679" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
  const top = { 1: 66, 2: 52, 3: 40, 4: 30, 5: 31 }[stage];
  let s = `<path d="M60 88C60 ${top + 18} 59 ${top + 8} 60 ${top}" stroke="#6aab73" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  if (stage === 1) s += pair(68, 0.62, -35);
  if (stage === 2) s += pair(72, 0.72, -15) + pair(55, 0.6, -35);
  if (stage === 3) s += pair(76, 0.8, -10) + pair(60, 0.72, -20) + pair(44, 0.58, -38);
  if (stage >= 4) s += pair(78, 0.86, -8) + pair(64, 0.8, -16) + pair(50, 0.7, -26) + pair(38, 0.52, -40);
  if (stage === 4) s += '<path d="M60 17C55.6 22 55 28.5 60 32.5C65 28.5 64.4 22 60 17Z" fill="url(#g-leaf)"/><path d="M60 17C58.4 19.2 58 21.4 60 23.6C62 21.4 61.6 19.2 60 17Z" fill="#f4a58d"/>';
  if (stage === 5) s += `<g transform="translate(60 27)"><g class="tulip">${TULIP_PATHS}</g></g>`;
  return s;
}
function plantSVG(it, cls = 'art') {
  const t = TONES[it.tone % 3];
  return `<svg class="${cls}" viewBox="0 0 120 132" aria-hidden="true"><g filter="url(#grain)">
    <ellipse cx="60" cy="128.6" rx="30" ry="3" fill="#5a3a20" opacity=".1"/>
    <path d="M31 92h58l-5.4 30.6a6 6 0 0 1-5.9 4.9H42.3a6 6 0 0 1-5.9-4.9Z" fill="url(#${t.grad})"/>
    <rect x="27" y="84" width="66" height="12" rx="6" fill="${t.light}"/>
    <ellipse class="soil" cx="60" cy="88" rx="27" ry="3.2" fill="#8a5b43"/>
    <g class="growth">${plantInner(stageOf(it))}</g>
  </g></svg>`;
}
const CAN = `<svg viewBox="0 0 110 80" aria-hidden="true"><g filter="url(#grain)">
  <path d="M47 54L18 31" stroke="#6ba5d8" stroke-width="7" stroke-linecap="round"/>
  <rect x="6" y="22" width="17" height="12" rx="4" fill="#5d97cc" transform="rotate(-38 14.5 28)"/>
  <path d="M89 35c14 0 14 26 0 26" stroke="#6ba5d8" stroke-width="6" fill="none" stroke-linecap="round"/>
  <rect x="42" y="28" width="49" height="41" rx="11" fill="url(#g-sky)"/>
  <rect x="50" y="22" width="31" height="9" rx="4.5" fill="#c6e2f6"/>
</g></svg>`;

/* B안: 편지 봉투 */
const ENV = [
  { grad: 'g-env-0', flap: '#f5d1c3', edge: '#fae0d6' },
  { grad: 'g-env-1', flap: '#d0e4f4', edge: '#e1eef9' },
  { grad: 'g-env-2', flap: '#f1dfaf', edge: '#f8ecc9' },
];
const FLAP_D = 'M14 0H306C316 0 320 6 312 12L170 102C164 106 156 106 150 102L8 12C0 6 4 0 14 0Z';
const HEART = 'M0 5.6C-5.2 1.9-7.2-.6-7.2-3.1a3.7 3.7 0 0 1 7.2-1.3 3.7 3.7 0 0 1 7.2 1.3c0 2.5-2 5-7.2 8.7Z';
function postageSVG(edge) {
  return `<g transform="translate(254 16)">
    <rect width="48" height="58" rx="2" fill="#fff"/>
    <rect x="5" y="5" width="38" height="48" rx="1.5" fill="#d3e8f7"/>
    <g transform="translate(22 31)">
      <circle cx="-6" cy="0" r="6" fill="#fff"/><circle cx="1" cy="-3.6" r="6.4" fill="#fff"/><circle cx="7" cy=".4" r="6" fill="#fff"/><circle cx="0" cy="3" r="6.4" fill="#fff"/>
      <ellipse cx="11.4" cy="-1" rx="3.5" ry="4.5" fill="#4b4b55"/>
      <path d="M-4 8.6v4.4M4.4 8.6v4.4" stroke="#4b4b55" stroke-width="2" stroke-linecap="round"/>
    </g>
    <rect width="48" height="58" rx="2" fill="none" stroke="${edge}" stroke-width="3" stroke-dasharray="0 5.5" stroke-linecap="round"/>
  </g>`;
}
function sealsSVG(n) {
  const pos = [[254, 172, -12], [274, 178, 9], [294, 168, -5]];
  return pos.slice(0, n).map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})" opacity=".8"><circle r="13" fill="none" stroke="#e0684d" stroke-width="2.4"/><path d="${HEART}" fill="#e0684d" transform="scale(.8)"/></g>`).join('');
}
// 봉투 몸통. 맨 위 봉투는 덮개(flap)를 따로 그려 열 수 있게 하고, 우표·도장은 덮개 위 층(envOverSVG)에 둔다
function envSVG(it, { flap = true, mini = false } = {}) {
  const t = ENV[it.tone % 3];
  return `<svg class="env-bg" viewBox="0 0 320 210" aria-hidden="true"><g filter="url(#grain)">
    <rect width="320" height="210" rx="18" fill="url(#${t.grad})"/>
    <path d="M8 202L160 120L312 202" fill="none" stroke="#7a5530" stroke-opacity=".07" stroke-width="2" stroke-linejoin="round"/>
    ${flap ? `<path d="${FLAP_D}" fill="${t.flap}"/>${mini ? '' : envMarks(it)}` : ''}
    ${it.answered ? '<g clip-path="url(#env-clip)"><path d="M0 128L82 210H46L0 164Z" fill="url(#g-coral)"/></g>' : ''}
  </g></svg>`;
}
const envMarks = (it) => postageSVG(ENV[it.tone % 3].edge) + (it.count ? sealsSVG(Math.min(it.count, 3)) : '');
const flapSVG = (it) => `<svg class="flap" viewBox="0 0 320 210" aria-hidden="true"><g filter="url(#grain)"><path d="${FLAP_D}" fill="${ENV[it.tone % 3].flap}"/></g></svg>`;
const envOverSVG = (it) => `<svg class="env-bg" viewBox="0 0 320 210" aria-hidden="true"><g filter="url(#grain)">${envMarks(it)}</g></svg>`;
function imprintSVG() {
  return `<svg class="imprint" viewBox="0 0 100 100" aria-hidden="true"><g filter="url(#grain)" transform="rotate(-9 50 50)" opacity=".92">
    <rect x="8" y="8" width="84" height="84" rx="20" fill="none" stroke="#e0684d" stroke-width="3.4"/>
    <rect x="14.5" y="14.5" width="71" height="71" rx="15" fill="none" stroke="#e0684d" stroke-width="1.5"/>
    <path d="${HEART}" fill="#e0684d" transform="translate(50 35) scale(1.25)"/>
    <text x="50" y="63" text-anchor="middle" font-family="JayeonSans, sans-serif" font-size="14.5" font-weight="500" fill="#e0684d" letter-spacing="-0.3">기도했어요</text>
    <text x="50" y="78" text-anchor="middle" font-family="JayeonSans, sans-serif" font-size="11" fill="#e0684d">${STAMP_DATE}</text>
  </g></svg>`;
}
const PILE_ICON = '<svg class="pile-icon" viewBox="0 0 48 36" aria-hidden="true"><rect x="6" y="3" width="36" height="24" rx="5" fill="#f3e1b2" transform="rotate(-7 24 15)"/><rect x="6" y="8" width="36" height="24" rx="5" fill="#d4e7f6" transform="rotate(5 24 20)"/><rect x="6" y="10" width="36" height="24" rx="5" fill="#fdeee7"/><path d="M9 13l15 10 15-10" stroke="#7a5530" stroke-opacity=".18" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SENT_ICON = '<svg viewBox="0 0 46 32" aria-hidden="true"><rect x="1" y="1" width="44" height="30" rx="6" fill="#fdf7e4"/><path d="M5 5l18 13 18-13" stroke="#7a5530" stroke-opacity=".2" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* C안: 위에서 본 찻주전자와 찻잔. 찻잔은 6개까지 그리고 나머지는 숫자로 */
const CUP_SLOTS = [[85, 124], [127, 107], [43, 107], [85, 17], [43, 33], [127, 33]];
const CUP_FILL = ['#fffdf8', '#dcedfa', '#fcefc9', '#fbdcd1', '#e2f3dc'];
function cupSVG(i) {
  const [x, y] = CUP_SLOTS[i];
  const deg = Math.round((Math.atan2(y - 70, x - 85) * 180) / Math.PI);
  return `<g transform="translate(${x} ${y})"><g class="cup-in">
    <rect x="6" y="-3.2" width="9" height="6.4" rx="3.2" fill="#cdbba7" transform="rotate(${deg})"/>
    <circle r="11" fill="${CUP_FILL[i % 5]}"/>
    <circle r="7.6" fill="#c4874f"/>
    <circle cx="-2.6" cy="-2.6" r="2.1" fill="#fff" opacity=".5"/>
  </g></g>`;
}
const SPRIG = `<g transform="translate(146 132) rotate(-36)"><path d="M-22 0H8" stroke="#69a971" stroke-width="2.6" stroke-linecap="round"/><path d="${LEAF}" fill="url(#g-leaf)" transform="translate(-10 0) rotate(-32) scale(.6)"/><g transform="translate(12 0) rotate(90) scale(.78)"><g class="tulip">${TULIP_PATHS}</g></g></g>`;
const STEAM = '<path d="M80 52c-4.5-5 4.5-9 0-15" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" opacity="0"/><path d="M91 50c-4.5-5 4.5-9 0-15" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" opacity="0"/>';
function teapotSVG(it, cls = 'art') {
  const t = TONES[it.tone % 3];
  const n = it.pending ? 0 : Math.min(it.count, 6);
  let cups = '';
  for (let i = 0; i < n; i += 1) cups += cupSVG(i);
  return `<svg class="${cls}" viewBox="0 0 170 150" aria-hidden="true"><g filter="url(#grain)">
    <g class="cups">${cups}</g>
    <ellipse cx="86.5" cy="73" rx="30" ry="28" fill="#5a3a20" opacity=".08"/>
    <path d="M59 58c-16-1-16 26 0 25" stroke="${t.dark}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M108 66.5L131 60" stroke="${t.base}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="85" cy="70" r="26" fill="url(#${t.grad})"/>
    <circle cx="85" cy="70" r="14.5" fill="${t.light}"/>
    <circle cx="85" cy="70" r="5" fill="${t.dark}"/>
    <ellipse cx="76" cy="60" rx="6" ry="3.6" fill="#fff" opacity=".38" transform="rotate(-35 76 60)"/>
    <g class="sprig">${it.answered ? SPRIG : ''}</g>
    <g class="steam"></g>
  </g></svg>`;
}

function makeTitle(text) {
  let s = text.split(/[\n.?!]/)[0].trim();
  s = s.replace(/\s*(기도\s*)?(해\s*주세요|부탁드려요|부탁드립니다|부탁해요)$/, '').trim();
  if (!s) return '기도 부탁';
  return s.length > 24 ? `${s.slice(0, 23)}…` : s;
}

/* ───────── 휴대폰 하나 = 시안 하나 ───────── */
class Phone {
  constructor(el) {
    this.el = el;
    this.skin = el.dataset.skin;
    this.S = SKINS[this.skin];
    this.uid = `ph${(seq += 1)}`;
    el.style.setProperty('--slot-on', this.S.slotOn);
    el.addEventListener('click', (e) => this.onClick(e));
    el.addEventListener('input', (e) => this.onInput(e));
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.closeSheet(); });
    this.reset();
  }

  $(s) { return this.el.querySelector(s); }
  $$(s) { return [...this.el.querySelectorAll(s)]; }
  get(id) { return this.items.find((i) => i.id === id) || this.mine.find((i) => i.id === id); }
  myList() { return [...this.mine.filter((i) => !i.deleted), ...this.items.filter((i) => i.mine && !i.closed && !i.deleted)]; }

  reset() {
    clearTimeout(this.toastTimer);
    clearTimeout(this.sheetTimer);
    this.items = SAMPLES();
    this.items.forEach((i) => { i.mine = !!i.owned && !i.from; }); // 이 휴대폰이 아는 내 기도 (PC에서 부탁한 건 아직 모름)
    const open = this.items.filter((i) => !i.answered).sort((a, b) => a.count - b.count);
    const done = this.items.filter((i) => i.answered);
    this.order = [...open, ...done].map((i) => i.id); // 들어올 때 한 번만 정렬 (누를 때마다 자리가 바뀌지 않게)
    this.mine = []; // 이 휴대폰에서 새로 부탁한 기도 (확인 전)
    this.key = KEY_HERE;
    this.fromMine = false;
    this.prayed = new Set();
    this.joyed = new Set();
    this.cheered = {};
    this.today = 0;
    this.mode = 'deck';
    this.idx = 0;
    this.changed = null;
    this.render();
  }

  // 보이는 순서: 확인 중인 내 기도 → 기도를 적게 받은 순 → 응답된 기도
  lists() {
    const onPage = (i) => i && !i.closed && !i.deleted && i.vis !== 'team'; // 팀에게만 부탁한 기도는 장면에 놓지 않는다
    const all = this.order.map((id) => this.get(id)).filter(onPage);
    return {
      pending: this.mine.filter(onPage),
      open: all.filter((i) => !i.answered),
      answered: all.filter((i) => i.answered),
    };
  }

  deck() {
    const { open, answered } = this.lists();
    return [...open, ...answered].map((i) => i.id);
  }

  render() {
    const S = this.S;
    this.el.innerHTML = `
      <div class="screen">
        <div class="topbar"><img src="${LOGO}" alt="신탄진침례교회"><span class="menu" aria-hidden="true">${ICON.menu}</span></div>
        <header class="hero"><h1>${S.title}</h1><p>${S.lead}</p></header>
        <div class="today"><span>${S.today}</span><span class="slots" aria-hidden="true">${[0, 1, 2].map(() => `<span class="slot">${S.icon}</span>`).join('')}</span><span class="msg" role="status" hidden></span></div>
        <section class="scene scene-${this.skin}" aria-label="기도 제목"></section>
        <div class="after"><div class="tuesday">${ICON.people}<p>매주 화요일 오전 10시 30분, 소예배실에서 중보기도팀이 이 기도 제목들을 들고 함께 기도해요.</p></div></div>
        <blockquote class="verse"><p>${S.verse[0]}</p><cite>${S.verse[1]}</cite></blockquote>
      </div>
      <div class="dock"><button class="btn btn-secondary" data-act="mine">내 기도</button><button class="btn btn-primary" data-act="form">기도 부탁하기</button></div>
      <div class="layer" aria-hidden="true"><div class="dim" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true" tabindex="-1"></div></div>
      <div class="toast" role="status" aria-live="polite"></div>`;
    this.renderScene();
  }

  renderScene() {
    const sc = this.$('.scene');
    if (this.skin === 'garden') sc.innerHTML = this.gardenHTML();
    else if (this.skin === 'letters') sc.innerHTML = this.lettersHTML();
    else sc.innerHTML = this.tableHTML();
    // 시트에서 바뀐 물건이 장면으로 돌아왔을 때 한 번 살짝 커졌다 돌아온다 (어디가 바뀌었는지)
    if (this.changed && !reduce()) {
      const art = sc.querySelector(`[data-id="${this.changed}"] .art`);
      art?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 380, easing: EASE });
    }
    this.changed = null;
  }

  updateToday() {
    const n = this.today;
    this.$$('.slot').forEach((s, i) => s.classList.toggle('on', i < n));
    const msg = this.$('.today .msg');
    msg.hidden = n < 3;
    msg.textContent = `오늘 ${n}분을 위해 기도했어요. 고마워요.`;
  }

  metaText(it) {
    if (it.pending) return '내 기도 · 확인 중';
    if (it.answered) return '응답됐어요 · 함께 기뻐해요';
    return `${it.mine ? '내 기도' : it.name || '익명'} · ${this.S.short(it.count)}`;
  }

  /* A안 */
  gardenHTML() {
    const { pending, open, answered } = this.lists();
    const beds = (list) => chunk(list, 2).map((row) => `<div class="bed">${row.map((it) => this.plantHTML(it)).join('')}</div>`).join('');
    return `<p class="scene-hint">${this.S.hint}</p>
      <div class="garden">${beds([...pending, ...open])}</div>
      ${answered.length ? `<h3 class="bed-title">응답의 꽃</h3><div class="garden">${beds(answered)}</div>` : ''}`;
  }

  plantHTML(it) {
    const m = this.metaText(it);
    return `<button class="plant" data-act="${it.pending ? 'pending' : 'detail'}" data-id="${it.id}" aria-label="${esc(it.title)}. ${esc(m)}">${plantSVG(it)}<span class="tag"><span class="t">${esc(it.title)}</span><span class="m">${esc(m)}</span></span></button>`;
  }

  /* C안 */
  tableHTML() {
    const { pending, open, answered } = this.lists();
    const set = (it) => this.settingHTML(it);
    return `<p class="scene-hint">${this.S.hint}</p>
      <div class="table"><div class="settings">${[...pending, ...open].map(set).join('')}${answered.length ? `<p class="table-sub"><span>함께 기뻐해요</span></p>${answered.map(set).join('')}` : ''}</div></div>`;
  }

  settingHTML(it) {
    const m = it.answered ? '응답됐어요' : this.metaText(it);
    return `<button class="setting${it.pending ? ' pending' : ''}" data-act="${it.pending ? 'pending' : 'detail'}" data-id="${it.id}" aria-label="${esc(it.title)}. ${esc(m)}">${teapotSVG(it)}<span class="card"><span class="t">${esc(it.title)}</span><span class="m">${esc(m)}</span></span></button>`;
  }

  /* B안 */
  lettersHTML() {
    const ids = this.deck();
    if (this.idx > ids.length) this.idx = 0;
    const seg = `<div class="seg" role="group" aria-label="편지 보는 방법"><button data-act="mode-deck" aria-pressed="${this.mode !== 'list'}">한 통씩</button><button data-act="mode-list" aria-pressed="${this.mode === 'list'}">모아 보기</button></div>`;
    const sent = this.mine.filter((i) => i.vis === 'public' && !i.deleted).map((i) => `<button class="sent" data-act="pending" data-id="${i.id}">${SENT_ICON}<span class="sent-text"><b>보낸 편지 · ${esc(i.title)}</b><span>중보기도팀이 읽어 보고 있어요</span></span></button>`).join('');
    if (this.mode === 'list') return `${seg}${sent}<div class="list-grid">${ids.map((id) => this.miniEnvHTML(this.get(id))).join('')}</div>`;
    if (this.idx >= ids.length) return `${seg}${sent}${this.deckEndHTML()}${this.pileHTML()}`;
    const it = this.get(ids[this.idx]);
    if (this.mode === 'reading') return `${seg}${sent}${this.readingHTML(it)}${this.pileHTML()}`;
    return `${seg}${sent}${this.deckHTML(ids)}${this.pileHTML()}`;
  }

  deckHTML(ids) {
    const it = this.get(ids[this.idx]);
    const n1 = this.get(ids[(this.idx + 1) % ids.length]);
    const n2 = this.get(ids[(this.idx + 2) % ids.length]);
    const S = this.S;
    let foot = S.short(it.count);
    if (it.answered) foot = `답장이 왔어요 · ${foot}`;
    else if (this.prayed.has(it.id)) foot = `도장을 찍었어요 · ${foot}`;
    const from = it.mine ? '내가 보낸 편지' : `보내는 이 · ${esc(it.name || '익명')}`;
    return `<p class="scene-hint">${S.hint}</p>
      <div class="deck">
        ${ids.length > 2 ? `<div class="env b2" aria-hidden="true">${envSVG(n2)}</div>` : ''}
        ${ids.length > 1 ? `<div class="env b1" aria-hidden="true">${envSVG(n1)}</div>` : ''}
        <button class="env top" data-act="open" aria-label="${esc(it.title)} 편지 열기">
          ${envSVG(it, { flap: false })}
          ${flapSVG(it)}
          ${envOverSVG(it)}
          <span class="front"><span class="from">${from}</span><span class="title">${esc(it.title)}</span><span class="foot">${foot}</span></span>
        </button>
      </div>
      <button class="btn btn-primary btn-block" data-act="open">편지 열어 읽기</button>
      <div class="deck-nav"><button class="btn btn-secondary" data-act="prev">이전 편지</button><span class="deck-count">${this.idx + 1} / ${ids.length}</span><button class="btn btn-secondary" data-act="next">다음 편지</button></div>`;
  }

  readingHTML(it) {
    const prayed = this.prayed.has(it.id);
    const from = it.mine ? '내가 보낸 편지' : `보내는 이 · ${esc(it.name || '익명')}`;
    return `<article class="letter" aria-label="기도 편지">
        <p class="from">${from} · ${it.date}</p>
        <h3>${esc(it.title)}</h3>
        <p class="body">${esc(it.text)}</p>
        <p class="meta"><span class="until">${it.until}</span>까지 함께 기도해요</p>
        ${this.teamHTML(it)}
        <div class="letter-foot"><p class="count">${this.S.long(it.count)}</p><span class="stamp-spot${prayed ? ' stamped' : ''}">${prayed ? imprintSVG() : ''}</span></div>
      </article>
      ${it.answered ? this.replyHTML(it) : ''}
      <div class="reading-actions">${this.letterActions(it)}</div>`;
  }

  letterActions(it) {
    const next = '<button class="btn btn-secondary btn-block" data-act="onward">다음 편지 보기</button>';
    if (it.answered) return (it.mine ? '<p class="owner-done">응답을 알렸어요. 교회 식구들과 함께 기뻐할게요.</p>' : this.joyHTML(it)) + next;
    if (it.mine) return this.ownerHTML(it) + next;
    if (this.prayed.has(it.id)) return `<button class="btn btn-primary btn-block" data-act="onward">다음 편지 보기</button>${this.cheersHTML(it)}`;
    return `<button class="btn btn-primary btn-block" data-act="stamp" data-id="${it.id}">${this.S.pray}</button><button class="btn btn-secondary btn-block" data-act="shut">봉투 닫기</button>`;
  }

  replyHTML(it) {
    return `<div class="reply"><b>답장 · ${it.answerDate}</b><p>${esc(it.answerNote)}</p></div>`;
  }

  miniEnvHTML(it) {
    let foot = this.S.short(it.count);
    if (it.answered) foot = '답장이 왔어요';
    else if (this.prayed.has(it.id)) foot = '도장을 찍었어요';
    return `<button class="mini-env" data-act="read" data-id="${it.id}" aria-label="${esc(it.title)}. ${foot}">${envSVG(it, { mini: true })}<span class="front"><span class="title">${esc(it.title)}</span><span class="foot">${foot}</span></span></button>`;
  }

  deckEndHTML() {
    const n = this.deck().filter((id) => this.prayed.has(id)).length;
    return `<div class="deck-end"><h3>오늘 온 편지를 다 읽었어요</h3><p>${n ? `도장 ${n}개를 찍었어요. 함께 기도해 주셔서 고마워요.` : '마음이 가는 편지를 다시 열어 보세요.'}</p><button class="btn btn-secondary btn-block" data-act="restart">처음부터 다시 보기</button></div>`;
  }

  pileHTML() {
    const n = this.deck().filter((id) => this.prayed.has(id)).length;
    return `<div class="pile">${PILE_ICON}<span>기도한 편지 <b>${n}</b>통</span></div>`;
  }

  /* 시트 안 공통 조각 */
  teamHTML(it) {
    return `<div class="d-team">${ICON.people}<span>${it.team ? `${it.team} 화요 중보기도회에서 함께 기도했어요` : '다음 화요일 중보기도회에서 함께 기도해요'}</span></div>`;
  }

  answerNoteHTML(it) {
    return `<div class="answer-note"><b>${it.answerDate} · 응답을 나눴어요</b>${esc(it.answerNote)}</div>`;
  }

  joyHTML(it) {
    const done = this.joyed.has(it.id);
    return `<p class="joy-count">${(it.joy || 0) + (done ? 1 : 0)}명이 함께 기뻐했어요</p><button class="btn ${done ? 'btn-done' : 'btn-primary'} btn-block" data-act="joy" data-id="${it.id}" aria-pressed="${done}">${done ? `${ICON.check}함께 기뻐했어요` : '함께 기뻐해요'}</button>`;
  }

  cheersHTML(it) {
    const sent = this.cheered[it.id];
    const total = (it.cheers || 0) + (sent != null ? 1 : 0);
    return `<div class="cheers"><p class="cheers-h">마음 한마디 보내기</p><div class="chips">${CHEERS.map((c, i) => `<button class="chip" data-act="cheer" data-id="${it.id}" data-i="${i}" aria-pressed="${sent === i}"${sent != null && sent !== i ? ' disabled' : ''}>${sent === i ? ICON.check : ''}${c}</button>`).join('')}</div><p class="cheers-note">부탁한 분께 전해져요. 지금까지 ${total}개가 모였어요.</p></div>`;
  }

  // 부탁한 사람에게만: 응답 알리기 · 고치기 · 기간 늘리기 · 마무리하기 · 지우기
  ownerHTML(it) {
    const team = it.vis === 'team';
    const where = it.from ? `${it.from}에서 ` : '';
    const edit = `<button class="btn btn-secondary" data-act="edit" data-id="${it.id}">고치기</button>`;
    if (it.pending) {
      return `<div class="owner">
        <p class="owner-note">내가 부탁한 기도예요. 올라가기 전에도 고치거나 지울 수 있어요.</p>
        <div class="owner-btns owner-pair">${edit}<button class="btn btn-secondary" data-act="delete-ask">지우기</button></div>
        ${this.confirmHTML(it)}
      </div>`;
    }
    return `<div class="owner">
      <p class="owner-note">내가 ${where}부탁한 기도예요. 내 기도 열쇠가 있는 기기에서만 아래 버튼이 보여요.</p>
      <div class="owner-answer" hidden>
        <label class="f-label" for="${this.uid}-ans">감사 한 줄 <span class="opt">(쓰지 않아도 돼요)</span></label>
        <textarea id="${this.uid}-ans" class="f-textarea short answer-text" maxlength="100" placeholder="예: 가고 싶은 학과를 정했어요. 고마워요."></textarea>
        <div class="f-row"><span>${team ? '중보기도팀에게 전해져요' : '교회 식구들에게 함께 보여요'}</span><span class="answer-cnt">0 / 100</span></div>
        <button class="btn btn-primary btn-block answer-go" data-act="answer-submit" data-id="${it.id}">응답 알리기</button>
      </div>
      <div class="owner-btns d-actions">
        <button class="btn btn-primary btn-block" data-act="answer-open">기도가 응답됐어요</button>
        <div class="owner-pair">${edit}<button class="btn btn-secondary" data-act="extend" data-id="${it.id}">2주 더 부탁하기</button></div>
        <div class="owner-links"><button class="btn-text" data-act="close-prayer" data-id="${it.id}">마무리하기</button><button class="btn-text" data-act="delete-ask">지우기</button></div>
        <p class="owner-help">바라던 대로 되지 않았어도 '마무리하기'로 고마운 마음만 남기고 내릴 수 있어요. '지우기'는 적은 글까지 모두 지워요.</p>
      </div>
      ${this.confirmHTML(it)}
    </div>`;
  }

  confirmHTML(it) {
    const from = it.vis === 'team' ? '중보기도팀 기도 목록' : this.S.place;
    return `<div class="confirm" role="group" aria-labelledby="${this.uid}-del" hidden>
      <p class="confirm-h" id="${this.uid}-del">이 기도를 지울까요?</p>
      <p class="confirm-text">${from}에서 내려가고, 적어 주신 글도 모두 지워져요. 지운 뒤에는 되돌릴 수 없어요.</p>
      <div class="owner-pair"><button class="btn btn-secondary" data-act="delete-cancel">그대로 두기</button><button class="btn btn-primary" data-act="delete" data-id="${it.id}">지우기</button></div>
    </div>`;
  }

  detailHTML(it) {
    let art = `<div class="d-art d-table">${teapotSVG(it, 'pot-big')}</div>`;
    if (this.skin === 'garden') art = `<div class="d-art d-garden">${plantSVG(it, 'plant-big')}<div class="fx"></div></div>`;
    if (this.skin === 'letters') art = `<div class="d-art d-letters"><img class="mailbox" src="${MAILBOX}" alt=""></div>`;
    const team = it.vis === 'team';
    const who = [team ? '중보기도팀만 봐요' : it.name || '익명', it.who !== '나' ? it.who : null, `${it.date}에 부탁했어요`].filter(Boolean).map(esc).join(' · ');
    let state = `${this.teamHTML(it)}<p class="d-count">${this.S.long(it.count)}</p>`;
    if (it.pending) state = `<p class="d-state">중보기도팀이 읽어 보고 하루 안에 ${team ? '함께 기도해요' : `${this.S.place}에 올려요`}.</p>`;
    else if (team) state = this.teamHTML(it);
    if (it.edited) state = `<p class="d-state">고친 글은 중보기도팀이 한 번 더 읽어 본 뒤 교회 식구들에게 보여요.</p>${state}`;
    return `${art}<div class="sheet-body">
      <h2 class="d-title">${esc(it.title)}</h2>
      <p class="d-text">${esc(it.text)}</p>
      <p class="d-meta">${who}<br><span class="until">${it.until}</span>까지 함께 기도해요</p>
      <div class="answer-slot">${it.answered ? this.answerNoteHTML(it) : ''}</div>
      ${state}
      <div class="act-slot">${this.actionsHTML(it)}</div>
    </div>`;
  }

  actionsHTML(it) {
    if (it.answered) return it.mine ? `<p class="owner-done">응답을 알렸어요. ${it.vis === 'team' ? '중보기도팀이' : '교회 식구들과'} 함께 기뻐할게요.</p>` : this.joyHTML(it);
    if (it.mine) return this.ownerHTML(it);
    const done = this.prayed.has(it.id);
    return `<div class="d-actions"><button class="btn ${done ? 'btn-done' : 'btn-primary'} btn-block" data-act="pray" data-id="${it.id}" aria-pressed="${done}">${done ? `${ICON.check}함께 기도했어요` : this.S.pray}</button></div>${done ? this.cheersHTML(it) : ''}`;
  }

  // 고치기: 같은 폼에서 글과 이름만 고친다 (공개 범위·기간은 그대로, 기간은 '2주 더 부탁하기'로)
  editFormHTML(it) {
    const u = this.uid;
    const f = this.form;
    const pub = it.vis !== 'team';
    return `<div class="sheet-body form">
      <h2 class="f-title">기도 고치기</h2>
      <p class="f-lead">${pub && !it.pending ? `고친 글은 중보기도팀이 한 번 더 읽어 본 뒤 ${this.S.place}에 보여요.` : '고친 글은 중보기도팀에게 바로 전해져요.'}</p>
      <div class="f-field">
        <label class="f-label" for="${u}-t">기도 제목</label>
        <textarea id="${u}-t" class="f-textarea" maxlength="300" data-f="text">${esc(f.text)}</textarea>
        <div class="f-row"><span>다른 분을 위한 기도라면 그분 이름은 빼고 적어 주세요.</span><span class="cnt">${f.text.length} / 300</span></div>
        <div class="crisis" hidden>
          <p>많이 힘드시죠. 혼자 견디지 않으셔도 돼요. 지금 바로 이야기 나눌 수 있는 곳이 있어요.</p>
          <div class="btns"><a class="btn btn-primary btn-block" href="tel:109">자살예방상담전화 109 (24시간)</a><a class="btn btn-secondary btn-block" href="tel:0429328156">교회에 전화하기</a></div>
        </div>
      </div>
      ${pub ? `<div class="f-field">
        <span class="f-label" id="${u}-n">이름은 어떻게 보일까요?</span>
        <div class="seg seg-form" role="group" aria-labelledby="${u}-n"><button data-f="anon" data-v="1" aria-pressed="${f.anon}">이름 없이</button><button data-f="anon" data-v="0" aria-pressed="${!f.anon}">이름 보이기</button></div>
        <input class="f-input" data-f="name" maxlength="20" placeholder="예: 홍길동 집사, 은혜 엄마" aria-label="보일 이름" value="${esc(f.name)}"${f.anon ? ' hidden' : ''}>
      </div>` : ''}
      <button class="btn btn-primary btn-block" data-act="submit">고친 내용 보내기</button>
      <button class="btn-text" data-act="edit-cancel" data-id="${it.id}">고치지 않고 돌아가기</button>
    </div>`;
  }

  formHTML() {
    const u = this.uid;
    return `<div class="sheet-body form">
      <h2 class="f-title">기도 부탁하기</h2>
      <p class="f-lead">적어 주신 기도 제목은 중보기도팀이 먼저 읽고 함께 기도해요.</p>
      <div class="f-field">
        <label class="f-label" for="${u}-t">어떤 기도가 필요하세요?</label>
        <textarea id="${u}-t" class="f-textarea" maxlength="300" data-f="text" placeholder="예: 다음 주 어머니 수술이 잘 끝나도록 기도해 주세요."></textarea>
        <div class="f-row"><span>다른 분을 위한 기도라면 그분 이름은 빼고 적어 주세요.</span><span class="cnt">0 / 300</span></div>
        <div class="crisis" hidden>
          <p>많이 힘드시죠. 혼자 견디지 않으셔도 돼요. 지금 바로 이야기 나눌 수 있는 곳이 있어요.</p>
          <div class="btns"><a class="btn btn-primary btn-block" href="tel:109">자살예방상담전화 109 (24시간)</a><a class="btn btn-secondary btn-block" href="tel:0429328156">교회에 전화하기</a></div>
        </div>
      </div>
      <div class="f-field" role="radiogroup" aria-labelledby="${u}-w">
        <span class="f-label" id="${u}-w">누구와 함께 기도할까요?</span>
        <button class="radio-card" role="radio" aria-checked="true" data-f="vis" data-v="public"><b>교회 식구들과 함께</b><span>이 페이지에 올라가요. 홈페이지는 누구나 볼 수 있어요.</span></button>
        <button class="radio-card" role="radio" aria-checked="false" data-f="vis" data-v="team"><b>중보기도팀에게만</b><span>홈페이지에는 올리지 않고, 중보기도팀만 읽고 기도해요.</span></button>
      </div>
      <div class="f-field pub-only">
        <span class="f-label" id="${u}-n">이름은 어떻게 보일까요?</span>
        <div class="seg seg-form" role="group" aria-labelledby="${u}-n"><button data-f="anon" data-v="1" aria-pressed="true">이름 없이</button><button data-f="anon" data-v="0" aria-pressed="false">이름 보이기</button></div>
        <input class="f-input" data-f="name" maxlength="20" placeholder="예: 홍길동 집사, 은혜 엄마" aria-label="보일 이름" hidden>
      </div>
      <div class="f-field">
        <span class="f-label" id="${u}-p">얼마 동안 기도할까요?</span>
        <div class="period" role="group" aria-labelledby="${u}-p"><button data-f="period" data-v="2주" aria-pressed="false">2주</button><button data-f="period" data-v="한 달" aria-pressed="true">한 달</button><button data-f="period" data-v="석 달" aria-pressed="false">석 달</button></div>
      </div>
      <div class="f-field pub-only">
        <button class="consent" role="checkbox" aria-checked="false" data-f="consent"><span class="box">${ICON.check}</span><span><b>홈페이지에 올리는 데 동의해요</b><span class="sub">누구나 볼 수 있어요. '내 기도'에서 언제든 내릴 수 있어요.</span></span></button>
      </div>
      <button class="btn btn-primary btn-block" data-act="submit" disabled>기도 부탁 보내기</button>
      <p class="f-foot">연락처는 받지 않아요. 이 휴대폰에서 '내 기도'로 다시 볼 수 있어요.</p>
    </div>`;
  }

  doneHTML(it) {
    let art = `<div class="d-art d-table">${teapotSVG(it, 'pot-big')}</div>`;
    if (this.skin === 'garden') art = `<div class="d-art d-garden">${plantSVG(it, 'plant-big')}</div>`;
    if (this.skin === 'letters') art = `<div class="d-art d-letters"><img class="mailbox" src="${MAILBOX}" alt=""></div>`;
    const [title, text] = it.vis === 'team' ? TEAM_DONE : [this.S.doneTitle, this.S.doneText];
    return `${art}<div class="sheet-body done"><h2 class="d-title">${title}</h2><p class="d-text">${text}</p>
      <div class="d-actions"><button class="btn btn-primary btn-block" data-act="close">확인</button><button class="btn btn-secondary btn-block" data-act="key-send">PC·휴대폰 다른 기기에서도 보기</button></div></div>`;
  }

  /* 내 기도 · 다른 기기에서도 (열쇠 보내기 · 불러오기) */
  mineHTML() {
    const list = this.myList();
    const status = (it) => {
      const where = it.from ? `${it.from}에서 부탁 · ` : '';
      if (it.pending) return it.vis === 'team' ? '중보기도팀에게 전했어요 · 홈페이지에는 올리지 않아요' : '중보기도팀이 읽어 보고 있어요';
      if (it.answered) return `${where}응답을 나눴어요`;
      if (it.vis === 'team') return `${where}중보기도팀만 기도해요 · ${it.until}까지`;
      return `${where}${this.S.short(it.count)} · ${it.until}까지`;
    };
    const rows = list.length
      ? `<ul class="mine-list">${list.map((it) => `<li><button class="mine-row" data-act="mine-open" data-id="${it.id}"><b>${esc(it.title)}</b><span>${status(it)}</span></button></li>`).join('')}</ul>`
      : '<p class="mine-empty">이 기기에는 아직 내 기도가 없어요. 다른 기기에서 부탁했다면 아래에서 불러올 수 있어요.</p>';
    const keyBox = this.key ? `<section class="key-box" aria-labelledby="${this.uid}-kh">
        <h3 class="key-h" id="${this.uid}-kh">PC·휴대폰 다른 기기에서도</h3>
        <p class="key-lead">같은 열쇠를 넣은 기기에서는 어디서든 고치고, 지우고, 응답을 알릴 수 있어요.</p>
        <p class="key-label">내 기도 열쇠</p>
        <p class="key-num">${this.key}</p>
        <button class="btn btn-primary btn-block" data-act="key-send">다른 기기로 보내기</button>
      </section>` : '';
    return `<div class="sheet-body">
      <h2 class="f-title">내 기도</h2>
      <p class="f-lead">${this.linked ? '이 휴대폰과 PC에서 부탁한 기도예요.' : '이 휴대폰에서 부탁한 기도예요.'}</p>
      ${rows}
      ${keyBox}
      <div class="d-actions key-more"><button class="btn btn-secondary btn-block" data-act="key-load">다른 기기에서 부탁한 기도 불러오기</button>
      ${this.key ? '<button class="btn-text" data-act="unlink">이 기기에서 내 기도 지우기</button>' : ''}</div>
    </div>`;
  }

  keySendHTML() {
    return `<div class="sheet-body">
      <h2 class="f-title">다른 기기로 보내기</h2>
      <p class="f-lead">다른 기기의 ‘내 기도’에서 ‘불러오기’를 누르고 이 번호를 적으면 돼요.</p>
      <div class="key-copy"><p class="key-num">${this.key}</p><button class="btn btn-secondary" data-act="key-copy">번호 복사</button></div>
      <button class="btn btn-primary btn-block" data-act="key-share">카카오톡으로 나에게 보내기</button>
      <p class="key-help">‘나와의 채팅’에 보내 두고, PC 카카오톡에서 링크를 누르면 번호를 적지 않아도 바로 열려요.</p>
      <div class="qr-box">${qrSVG(this.key)}<p>다른 휴대폰이라면 카메라로 이 그림을 찍어도 돼요. PC 화면에서는 이 그림이 크게 보여요.</p></div>
      <p class="key-warn">열쇠를 아는 사람은 내 기도를 고치거나 지울 수 있어요. 다른 사람에게는 알려 주지 마세요.</p>
      <button class="btn btn-secondary btn-block" data-act="mine-back">내 기도로 돌아가기</button>
    </div>`;
  }

  keyLoadHTML() {
    const u = this.uid;
    return `<div class="sheet-body">
      <h2 class="f-title">내 기도 불러오기</h2>
      <p class="f-lead">다른 기기의 ‘내 기도’에 있는 열쇠 번호 8자리를 적어 주세요.</p>
      <label class="f-label" for="${u}-key">내 기도 열쇠</label>
      <input id="${u}-key" class="key-input" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="0000-0000" aria-describedby="${u}-keyerr">
      <p class="key-err" id="${u}-keyerr" role="alert" hidden>맞는 열쇠가 없어요. 숫자를 다시 확인해 주세요.</p>
      <div class="d-actions key-go-wrap"><button class="btn btn-primary btn-block" data-act="key-go" disabled>불러오기</button></div>
      <p class="key-help">카카오톡으로 받은 링크를 누르면 적지 않아도 바로 불러와요. 열쇠를 잊으셨으면 중보기도팀(교회 042-932-8156)에 말씀해 주세요.</p>
      <p class="proto-note">시안: 아래 PC 그림의 4827-1956(아무 숫자 8자리나 돼요)을 넣으면 PC에서 부탁한 기도 2개를 불러와요. 0000-0000처럼 같은 숫자만 넣으면 틀린 열쇠 화면이 보여요.</p>
      <button class="btn btn-secondary btn-block" data-act="mine-back">내 기도로 돌아가기</button>
    </div>`;
  }

  /* 시트 열고 닫기 */
  openSheet(html, label) {
    const layer = this.$('.layer');
    const sheet = this.$('.sheet');
    clearTimeout(this.sheetTimer);
    sheet.innerHTML = CLOSE_BTN + html;
    sheet.setAttribute('aria-label', label);
    sheet.scrollTop = 0;
    if (!layer.classList.contains('open')) this.returnTo = document.activeElement;
    layer.classList.remove('closing');
    layer.classList.add('open');
    layer.setAttribute('aria-hidden', 'false');
    void sheet.offsetHeight; // 한 번 그린 뒤 .show 를 붙여야 미끄러져 올라온다
    layer.classList.add('show');
    sheet.focus({ preventScroll: true });
  }

  swapSheet(html, label) {
    const sheet = this.$('.sheet');
    sheet.innerHTML = CLOSE_BTN + html;
    sheet.setAttribute('aria-label', label);
    sheet.scrollTop = 0;
  }

  closeSheet() {
    const layer = this.$('.layer');
    if (!layer.classList.contains('open')) return;
    layer.classList.add('closing');
    layer.classList.remove('show');
    this.sheetTimer = setTimeout(() => {
      layer.classList.remove('open', 'closing');
      layer.setAttribute('aria-hidden', 'true');
      this.$('.sheet').innerHTML = '';
      const id = this.returnTo?.dataset?.id;
      const act = this.returnTo?.dataset?.act;
      this.renderScene();
      const back = (id && this.$(`.scene [data-id="${id}"]`)) || (act && this.$(`.dock [data-act="${act}"]`));
      back?.focus({ preventScroll: true });
    }, reduce() ? 200 : 250);
  }

  toast(msg) {
    const t = this.$('.toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  showScene() {
    const screen = this.$('.screen');
    const top = this.$('.scene').offsetTop - 64;
    if (screen.scrollTop > top) screen.scrollTo({ top, behavior: reduce() ? 'auto' : 'smooth' });
  }

  /* 누르기 */
  onClick(e) {
    const field = e.target.closest('button[data-f]');
    if (field && this.el.contains(field)) return this.onField(field);
    const t = e.target.closest('[data-act]');
    if (!t || !this.el.contains(t)) return undefined;
    const { id } = t.dataset;
    switch (t.dataset.act) {
      case 'detail':
      case 'pending': this.fromMine = false; return this.openSheet(this.detailHTML(this.get(id)), this.get(id).title);
      case 'close': return this.closeSheet();
      case 'edit': return this.edit(id);
      case 'edit-cancel': return this.showSheet(this.detailHTML(this.get(id)), this.get(id).title);
      case 'delete-ask': return this.deleteAsk(true);
      case 'delete-cancel': return this.deleteAsk(false);
      case 'delete': return this.remove(id);
      case 'key-send': return this.showSheet(this.keySendHTML(), '다른 기기로 보내기');
      case 'key-load': this.showSheet(this.keyLoadHTML(), '내 기도 불러오기'); return this.$('.key-input').focus({ preventScroll: true });
      case 'key-go': return this.keyGo();
      case 'key-copy': navigator.clipboard?.writeText(this.key).catch(() => {}); return this.toast('열쇠 번호를 복사했어요');
      case 'key-share': return this.toast('공유 창에서 카카오톡 → 나와의 채팅을 고르면 돼요');
      case 'mine-back': return this.showSheet(this.mineHTML(), '내 기도');
      case 'unlink': return this.unlink();
      case 'pray': return this.pray(id);
      case 'joy': return this.joy(id);
      case 'cheer': return this.cheer(id, Number(t.dataset.i));
      case 'form': return this.openForm();
      case 'submit': return this.submit();
      case 'mine': return this.openMine();
      case 'mine-open': return this.mineOpen(id);
      case 'answer-open': return this.answerOpen();
      case 'answer-submit': return this.answerSubmit(id);
      case 'extend': return this.extend(id);
      case 'close-prayer': return this.closePrayer(id);
      case 'mode-deck': this.mode = 'deck'; return this.renderScene();
      case 'mode-list': this.mode = 'list'; return this.renderScene();
      case 'open': return this.openLetter();
      case 'read': this.idx = this.deck().indexOf(id); this.mode = 'reading'; this.renderScene(); this.enterLetter(); return this.showScene();
      case 'shut': return this.shutLetter();
      case 'next': return this.step(1);
      case 'prev': return this.step(-1);
      case 'stamp': return this.stamp(id);
      case 'onward': return this.onward();
      case 'restart': this.idx = 0; this.mode = 'deck'; return this.renderScene();
      default: return undefined;
    }
  }

  onInput(e) {
    const t = e.target;
    if (t.classList.contains('key-input')) {
      // 숫자만 받아 '0000-0000' 모양으로 맞춘다
      const digits = t.value.replace(/\D/g, '').slice(0, 8);
      t.value = fmtKey(digits);
      this.$('.key-err').hidden = true;
      this.$('[data-act="key-go"]').disabled = digits.length !== 8;
      return;
    }
    if (t.dataset.f === 'text') {
      this.form.text = t.value;
      this.$('.cnt').textContent = `${t.value.length} / 300`;
      this.$('.crisis').hidden = !CRISIS.test(t.value);
      this.validate();
    } else if (t.dataset.f === 'name') {
      this.form.name = t.value;
    } else if (t.classList.contains('answer-text')) {
      this.$('.answer-cnt').textContent = `${t.value.length} / 100`;
    }
  }

  onField(t) {
    const f = this.form;
    const k = t.dataset.f;
    if (k === 'vis') {
      f.vis = t.dataset.v;
      this.$$('[data-f="vis"]').forEach((b) => b.setAttribute('aria-checked', String(b === t)));
      this.$$('.pub-only').forEach((el) => { el.hidden = f.vis !== 'public'; });
    } else if (k === 'anon') {
      f.anon = t.dataset.v === '1';
      this.$$('[data-f="anon"]').forEach((b) => b.setAttribute('aria-pressed', String(b === t)));
      const input = this.$('[data-f="name"]');
      input.hidden = f.anon;
      if (!f.anon) input.focus();
    } else if (k === 'period') {
      f.period = t.dataset.v;
      this.$$('[data-f="period"]').forEach((b) => b.setAttribute('aria-pressed', String(b === t)));
    } else if (k === 'consent') {
      f.consent = !f.consent;
      t.setAttribute('aria-checked', String(f.consent));
    }
    this.validate();
  }

  validate() {
    const f = this.form;
    const ok = f.text.trim().length >= 2 && (f.editId || f.vis === 'team' || f.consent);
    this.$('[data-act="submit"]').disabled = !ok;
  }

  // 시트가 열려 있으면 내용만 바꾸고, 닫혀 있으면 연다 (편지 읽기 화면에서 고치기를 누를 때)
  showSheet(html, label) {
    if (this.$('.layer').classList.contains('open')) this.swapSheet(html, label);
    else this.openSheet(html, label);
  }

  edit(id) {
    const it = this.get(id);
    this.form = { text: it.text, vis: it.vis || 'public', anon: !it.name, name: it.name || '', consent: true, editId: id };
    this.showSheet(this.editFormHTML(it), '기도 고치기');
    this.$('.crisis').hidden = !CRISIS.test(it.text);
  }

  saveEdit() {
    const f = this.form;
    const it = this.get(f.editId);
    it.text = f.text.trim();
    if (it.pending) it.title = makeTitle(it.text); // 올라간 기도의 짧은 제목은 팀이 다시 읽으며 다듬는다
    if (it.vis !== 'team') it.name = f.anon ? null : f.name.trim() || null;
    it.edited = !it.pending && it.vis !== 'team'; // 공개 기도는 팀이 다시 읽은 뒤 바뀐다
    this.changed = it.id;
    this.form = null;
    this.swapSheet(this.detailHTML(it), it.title);
    this.toast('고쳤어요');
  }

  deleteAsk(on) {
    const box = this.$('.confirm');
    const btns = this.$('.owner-btns');
    box.hidden = !on;
    btns.hidden = on;
    if (!on) { btns.querySelector('[data-act="delete-ask"]')?.focus({ preventScroll: true }); return; }
    if (!reduce()) box.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE });
    box.querySelector('[data-act="delete-cancel"]').focus({ preventScroll: true }); // 되돌릴 수 없는 일이라 '그대로 두기'에 먼저
    box.scrollIntoView({ block: 'nearest', behavior: reduce() ? 'auto' : 'smooth' });
  }

  remove(id) {
    const it = this.get(id);
    it.deleted = true;
    this.order = this.order.filter((x) => x !== id);
    if (this.skin === 'letters' && this.mode === 'reading' && !this.$('.layer').classList.contains('open')) {
      this.mode = 'deck';
      this.renderScene();
      this.showScene();
    } else if (this.fromMine) {
      this.swapSheet(this.mineHTML(), '내 기도');
    } else {
      this.closeSheet();
    }
    this.toast('지웠어요');
  }

  keyGo() {
    const input = this.$('.key-input');
    const digits = input.value.replace(/\D/g, '');
    if (digits.length !== 8) return;
    if (/^(\d)\1{7}$/.test(digits)) { // 시안: 같은 숫자만 넣으면 틀린 열쇠
      this.$('.key-err').hidden = false;
      input.focus({ preventScroll: true });
      return;
    }
    const found = this.items.filter((i) => i.owned && !i.mine && !i.deleted);
    found.forEach((i) => { i.mine = true; });
    this.key = fmtKey(digits); // 이 휴대폰도 같은 열쇠를 쓴다 (이 휴대폰의 기도도 같은 열쇠로 묶는다)
    this.linked = true;
    this.swapSheet(this.mineHTML(), '내 기도');
    this.toast(found.length ? `내 기도 ${found.length}개를 불러왔어요` : '이미 모두 불러왔어요');
    if (!reduce()) {
      found.forEach((i, n) => this.$(`.mine-row[data-id="${i.id}"]`)?.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 80 + n * 60, easing: EASE, fill: 'backwards' }));
    }
  }

  unlink() {
    this.items.forEach((i) => { i.mine = false; });
    this.mine = [];
    this.key = null;
    this.linked = false;
    this.closeSheet();
    this.toast('이 기기에서 지웠어요. 열쇠로 다시 불러올 수 있어요');
  }

  openForm() {
    this.form = { text: '', vis: 'public', anon: true, name: '', period: '한 달', consent: false };
    this.openSheet(this.formHTML(), '기도 부탁하기');
  }

  submit() {
    const f = this.form;
    if (f.editId) return this.saveEdit();
    if (!this.key) this.key = newKey(); // 처음 부탁할 때 이 기기의 열쇠가 생긴다
    const text = f.text.trim();
    const it = {
      id: `n${(seq += 1)}`, tone: this.mine.length % 3, title: makeTitle(text), text, who: '나',
      name: f.anon ? null : f.name.trim() || null, count: 0, cheers: 0, team: null,
      date: TODAY, until: PERIOD_UNTIL[f.period], pending: true, mine: true, vis: f.vis,
    };
    this.mine.unshift(it);
    this.swapSheet(this.doneHTML(it), '보냈어요');
    if (reduce()) return;
    if (this.skin === 'garden') this.$('.plant-big .growth').animate([{ transform: 'translateY(-34px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 440, delay: 120, easing: EASE, fill: 'backwards' });
    if (this.skin === 'letters') this.$('.mailbox').animate([{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, delay: 80, easing: EASE, fill: 'backwards' });
    if (this.skin === 'table') this.$('.pot-big').animate([{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, delay: 80, easing: EASE, fill: 'backwards' });
  }

  openMine() {
    return this.openSheet(this.mineHTML(), '내 기도');
  }

  mineOpen(id) {
    this.fromMine = true;
    if (this.skin === 'letters' && this.deck().includes(id)) {
      this.fromMine = false;
      this.closeSheet();
      this.idx = this.deck().indexOf(id);
      this.mode = 'reading';
      this.renderScene();
      this.enterLetter();
      this.showScene();
      return;
    }
    this.swapSheet(this.detailHTML(this.get(id)), this.get(id).title);
  }

  /* '기도했어요' — A안 물 주기 · C안 찻잔 두기 (시트 안) */
  pray(id) {
    if (this.prayed.has(id)) return;
    const it = this.get(id);
    const before = stageOf(it);
    it.count += 1;
    this.prayed.add(id);
    this.today += 1;
    this.changed = id;
    this.updateToday();
    this.$('.d-count').textContent = this.S.long(it.count);
    this.$('.act-slot').innerHTML = this.actionsHTML(it);
    const cheers = this.$('.sheet .cheers');
    if (cheers && !reduce()) cheers.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: 560, easing: EASE, fill: 'backwards' });
    if (this.skin === 'garden') this.water(it, before);
    else this.addCup(it);
  }

  water(it, before) {
    const art = this.$('.d-art');
    const svg = art.querySelector('.plant-big');
    const growth = svg.querySelector('.growth');
    const after = stageOf(it);
    if (reduce()) {
      if (after !== before) growth.innerHTML = plantInner(after);
      growth.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 220, easing: 'ease' });
      return;
    }
    // 물뿌리개가 기울고 → 물방울 셋 → 흙이 젖고 → 한 단계 자란다
    const can = document.createElement('div');
    can.className = 'can';
    can.innerHTML = CAN;
    art.appendChild(can);
    const tilt = [{ opacity: 0, transform: 'translate(18px, -10px) rotate(0deg)' }, { opacity: 1, transform: 'translate(0, 0) rotate(-28deg)' }];
    can.animate(tilt, { duration: 240, easing: EASE, fill: 'forwards' });
    const fx = art.querySelector('.fx');
    [14, 22, 30].forEach((x, i) => {
      const d = document.createElement('span');
      d.className = 'drop';
      d.style.left = `calc(50% + ${x}px)`;
      fx.appendChild(d);
      d.animate([
        { transform: 'translateY(0)', opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: 'translateY(62px)', opacity: 1, offset: 0.85 },
        { transform: 'translateY(70px)', opacity: 0 },
      ], { duration: 440, delay: 200 + i * 110, easing: 'linear', fill: 'both' }).finished.then(() => d.remove());
    });
    svg.querySelector('.soil').animate([{ fill: '#8a5b43' }, { fill: '#5d3a2b', offset: 0.4 }, { fill: '#8a5b43' }], { duration: 1100, delay: 420, easing: 'ease' });
    setTimeout(() => {
      if (after !== before) growth.innerHTML = plantInner(after);
      growth.animate([{ transform: 'scale(.93)' }, { transform: 'scale(1.04)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: 440, easing: EASE });
      can.animate([...tilt].reverse(), { duration: 220, easing: EASE, fill: 'forwards' }).finished.then(() => can.remove());
    }, 660);
  }

  addCup(it) {
    const svg = this.$('.pot-big');
    if (it.count <= 6) {
      svg.querySelector('.cups').insertAdjacentHTML('beforeend', cupSVG(it.count - 1));
      const cup = svg.querySelector('.cups').lastElementChild.querySelector('.cup-in');
      const [x, y] = CUP_SLOTS[it.count - 1];
      const out = `translate(${((x - 85) * 0.3).toFixed(1)}px, ${((y - 70) * 0.3).toFixed(1)}px) scale(.85)`;
      cup.animate(reduce() ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: out, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: reduce() ? 200 : 340, easing: EASE });
    }
    if (reduce()) return;
    // 찻주전자에서 김이 두 줄 피어오른다 (한 번만)
    const steam = svg.querySelector('.steam');
    steam.innerHTML = STEAM;
    steam.querySelectorAll('path').forEach((p, i) => {
      p.animate([
        { transform: 'translateY(4px)', opacity: 0 },
        { opacity: 0.95, offset: 0.35 },
        { transform: 'translateY(-16px)', opacity: 0 },
      ], { duration: 1200, delay: 180 + i * 160, easing: EASE, fill: 'both' });
    });
  }

  joy(id) {
    if (this.joyed.has(id)) return;
    this.joyed.add(id);
    const it = this.get(id);
    if (this.skin === 'letters') this.$('.reading-actions').innerHTML = this.letterActions(it);
    else this.$('.act-slot').innerHTML = this.actionsHTML(it);
  }

  cheer(id, i) {
    if (this.cheered[id] != null) return;
    this.cheered[id] = i;
    const old = this.$('.cheers');
    old.outerHTML = this.cheersHTML(this.get(id));
  }

  /* 부탁한 사람: 응답 알리기 · 기간 늘리기 · 마무리하기 */
  answerOpen() {
    const box = this.$('.owner-answer');
    box.hidden = false;
    this.$('.owner-btns').hidden = true;
    if (!reduce()) box.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE });
    box.querySelector('textarea').focus({ preventScroll: true });
    box.scrollIntoView({ block: 'nearest', behavior: reduce() ? 'auto' : 'smooth' });
  }

  answerSubmit(id) {
    const it = this.get(id);
    const note = this.$('.answer-text')?.value.trim();
    it.answered = true;
    it.answerNote = note || '함께 기도해 주셔서 고마워요.';
    it.answerDate = TODAY;
    it.joy = 0;
    this.order = [...this.order.filter((x) => x !== id), id]; // 응답된 기도는 '응답' 자리로
    this.changed = id;
    const pop = (el, kf) => { if (el && !reduce()) el.animate(kf, { duration: 420, easing: EASE }); };
    if (this.skin === 'letters') {
      this.$('.letter').insertAdjacentHTML('afterend', this.replyHTML(it));
      pop(this.$('.reply'), [{ opacity: 0, transform: 'translateY(14px) rotate(-1deg)' }, { opacity: 1, transform: 'rotate(-1deg)' }]);
      this.$('.reading-actions').innerHTML = this.letterActions(it);
      return;
    }
    this.$('.answer-slot').innerHTML = this.answerNoteHTML(it);
    pop(this.$('.answer-note'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }]);
    this.$('.act-slot').innerHTML = this.actionsHTML(it);
    if (this.skin === 'garden') {
      this.$('.plant-big .growth').innerHTML = plantInner(5);
      pop(this.$('.plant-big .tulip'), [{ opacity: 0, transform: 'scale(.55)' }, { opacity: 1, transform: 'scale(1.08)', offset: 0.6 }, { transform: 'scale(1)' }]);
    } else {
      this.$('.pot-big .sprig').innerHTML = SPRIG;
      pop(this.$('.pot-big .sprig'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }]);
    }
    this.$('.sheet').scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' });
  }

  extend(id) {
    const it = this.get(id);
    it.until = '1월 18일';
    this.$$('.until').forEach((el) => { el.textContent = it.until; });
    this.toast('2주 더 기도를 부탁했어요 · 1월 18일까지');
  }

  closePrayer(id) {
    this.get(id).closed = true;
    if (this.skin === 'letters') {
      this.mode = 'deck';
      this.renderScene();
      this.showScene();
    } else {
      this.closeSheet();
    }
    this.toast('마무리했어요. 함께 기도해 주셔서 고마워요.');
  }

  /* B안: 편지 열기 · 도장 · 다음 편지 */
  openLetter() {
    const top = this.$('.env.top');
    const go = () => { this.mode = 'reading'; this.renderScene(); this.enterLetter(); this.showScene(); };
    if (!top || reduce()) { go(); return; }
    top.querySelector('.flap').animate([{ transform: 'perspective(800px) rotateX(0deg)' }, { transform: 'perspective(800px) rotateX(180deg)' }], { duration: 280, easing: EASE, fill: 'forwards' });
    top.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(12px)', opacity: 0 }], { duration: 200, delay: 220, easing: EASE, fill: 'forwards' }).finished.then(go);
  }

  enterLetter() {
    const l = this.$('.letter');
    if (!l) return;
    l.animate(reduce() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(18px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
  }

  shutLetter() {
    this.mode = 'deck';
    this.renderScene();
    const top = this.$('.env.top');
    if (top && !reduce()) top.animate([{ transform: 'translateY(12px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EASE });
  }

  stamp(id) {
    if (this.prayed.has(id)) return;
    const it = this.get(id);
    it.count += 1;
    this.prayed.add(id);
    this.today += 1;
    this.updateToday();
    const letter = this.$('.letter');
    const spot = letter.querySelector('.stamp-spot');
    spot.innerHTML = imprintSVG();
    spot.classList.add('stamped');
    letter.querySelector('.count').textContent = this.S.long(it.count);
    const imp = spot.querySelector('.imprint');
    if (reduce()) {
      imp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    } else {
      // 꾹: 크게 들렸다가 내려와 찍히고, 종이가 살짝 눌린다
      imp.animate([{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(.96)', offset: 0.7 }, { opacity: 1, transform: 'scale(1)' }], { duration: 240, easing: EASE });
      letter.animate([{ transform: 'none' }, { transform: 'translateY(2px) scale(.996)', offset: 0.5 }, { transform: 'none' }], { duration: 180, delay: 160, easing: 'ease-out' });
    }
    this.$('.reading-actions').innerHTML = this.letterActions(it);
    const acts = this.$('.reading-actions');
    if (!reduce()) acts.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 260, easing: EASE, fill: 'backwards' });
    const pile = this.$('.pile b');
    if (pile) pile.textContent = this.deck().filter((x) => this.prayed.has(x)).length;
  }

  onward() {
    const go = () => {
      this.idx += 1;
      this.mode = 'deck';
      this.renderScene();
      const top = this.$('.env.top');
      if (top && !reduce()) top.animate([{ transform: 'translate(7px, 9px) rotate(2.4deg)' }, { transform: 'none' }], { duration: 300, easing: EASE });
      // 더미가 편지를 받았다는 표시: 살짝 들썩
      const pi = this.$('.pile-icon');
      if (pi && !reduce()) pi.animate([{ transform: 'none' }, { transform: 'translateY(-3px) scale(1.12)', offset: 0.45 }, { transform: 'none' }], { duration: 320, delay: 80, easing: EASE });
      this.showScene();
    };
    const letter = this.$('.letter');
    const pile = this.$('.pile-icon');
    if (reduce() || !letter || !pile) { go(); return; }
    // 읽은 편지는 접혀서 '기도한 편지' 더미로 들어간다 (더미가 아래 바에 가려지면 바 바로 위까지만)
    const a = letter.getBoundingClientRect();
    const b = pile.getBoundingClientRect();
    const dockTop = this.$('.dock').getBoundingClientRect().top;
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = Math.min(b.top + b.height / 2, dockTop - 28) - (a.top + a.height / 2);
    const s = Math.max(b.width / a.width, 0.08);
    this.$$('.reading-actions, .reply').forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }));
    letter.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(-8deg)`, opacity: 0.2 }], { duration: 400, easing: EASE_IO, fill: 'forwards' }).finished.then(go);
  }

  step(d) {
    const ids = this.deck();
    if (!ids.length) return;
    const top = this.$('.env.top');
    const go = () => {
      this.idx = (this.idx + d + ids.length) % ids.length;
      this.renderScene();
      const nt = this.$('.env.top');
      if (!nt) return;
      if (reduce()) { nt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); return; }
      nt.animate(d > 0
        ? [{ transform: 'translate(7px, 9px) rotate(2.4deg)' }, { transform: 'none' }]
        : [{ transform: 'translateX(-40px) rotate(-3deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: EASE });
    };
    if (!top || reduce()) { go(); return; }
    top.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${d > 0 ? -40 : 40}px) rotate(${d > 0 ? -3 : 3}deg)`, opacity: 0 }], { duration: 180, easing: EASE, fill: 'forwards' }).finished.then(go);
  }
}

document.body.insertAdjacentHTML('afterbegin', DEFS);
document.querySelectorAll('[data-qr]').forEach((el) => { el.innerHTML = qrSVG(el.dataset.qr); });
const phones = [...document.querySelectorAll('.phone')].map((el) => new Phone(el));
document.querySelector('[data-reset]')?.addEventListener('click', () => phones.forEach((p) => p.reset()));
