/* 기도 정원 첫 화면 연출 시안 — A 정원 길 따라 · B 온실 문을 열면 · C 위에서 본 정원
   그림은 자리를 잡으려고 그린 임시 그림이에요 (새가족 페이지 그림체 흉내: 둥근 면, 선 없음, 옅은 그라데이션, 입자).
   움직임은 transform · opacity 만 쓰고, 스크롤 값을 rAF 한 번에 읽어 바꿔요. 스크롤은 가로채지 않아요.
   움직임 줄이기(prefers-reduced-motion)에서는 확대 · 패럴랙스 · 문 열림 없이 바로 보여요. */

const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

/* ── 예시 기도 ── */
const OPEN = [
    { id: 'p1', title: '오래 다투던 동생과 화해하도록', name: '한 집사', count: 1 },
    { id: 'p2', title: '오랜 불면이 나아지도록', name: '익명', count: 2 },
    { id: 'p3', title: '고3 아들이 진로를 잘 정하도록', name: '익명', count: 3 },
    { id: 'p4', title: '옮긴 회사에 잘 적응하도록', name: '김○○ 성도', count: 5 },
    { id: 'p5', title: '아버지 심장 수술이 잘 되도록', name: '김 집사', count: 7 },
    { id: 'p6', title: '남편 건강 검진 결과가 좋도록', name: '익명', count: 11 },
];
const ANSWERED = [
    { id: 'a1', title: '어머니 무릎 수술이 잘 끝나도록', name: '이 권사', note: '함께 기도해 주셔서 고마워요.', tone: 0 },
    { id: 'a2', title: '조카가 시험을 잘 치르도록', name: '이모', note: '합격했어요. 고마워요.', tone: 1 },
];
const stageOf = (n) => {
    if (n >= 10) return 4;
    if (n >= 6) return 3;
    return n >= 3 ? 2 : 1;
};
const metaOf = (p) => `${p.name} · 물 ${p.count}번`;

/* ── 작은 도구 ── */
const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const prog = (v, a, b) => clamp((v - a) / (b - a));
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const cub = (a, b, c, d, t) => {
    const u = 1 - t;
    return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};
const f1 = (n) => Math.round(n * 10) / 10;
const pick = (r, list) => list[Math.floor(r() * list.length)];

const PETAL = ['#f19a80', '#f5b5c4', '#f5d27c', '#c8b6ea', '#fff3e3', '#a8d2f0'];
// 꽃밭은 색종이처럼 섞지 않고 같은 색끼리 무리 지어 심는다 (drift)
const DRIFT = [['#f19a80', '#f5b5c4'], ['#f5d27c', '#fff3e3'], ['#c8b6ea', '#a8d2f0'], ['#f5b5c4', '#fff3e3'], ['#fff3e3', '#f5d27c']];
const driftColor = (r, band) => {
    const set = DRIFT[Math.floor(Math.abs(band + (r() - 0.5) * 0.5)) % DRIFT.length];
    const roll = r();
    if (roll < 0.72) return set[0];
    return roll < 0.94 ? set[1] : pick(r, PETAL);
};
const circle = (x, y, r, fill, op) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}"${op ? ` opacity="${op}"` : ''}/>`;
const canopy = (parts) => parts.map(([x, y, r, c, o]) => circle(x, y, r, c, o)).join('');
const flower = (x, y, r, c) => {
    if (r < 3.2) return circle(x, y, r, c);
    const p = r * 0.52;
    let s = '';
    for (let k = 0; k < 5; k += 1) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        s += circle(x + Math.cos(a) * p, y + Math.sin(a) * p, r * 0.56, c);
    }
    return s + circle(x, y, r * 0.34, c === '#f5d27c' ? '#e3a344' : '#f2c25f');
};
const butterfly = (x, y, a, c) => `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse cx="-3.6" cy="-1" rx="4.2" ry="3" fill="${c}"/><ellipse cx="3.6" cy="-1" rx="4.2" ry="3" fill="${c}"/><ellipse cx="-2.6" cy="2.4" rx="2.6" ry="2" fill="${c}"/><ellipse cx="2.6" cy="2.4" rx="2.6" ry="2" fill="${c}"/><rect x="-.7" y="-3.4" width="1.4" height="7" rx=".7" fill="#7b6a5a"/></g>`;

/* ── 식물 (지금 페이지 PrayerArt 그림을 옮김) ── */
const LEAF = 'M0 0C4 -8 15 -10 23 -3C15 3 6 4 0 0Z';
const leaf = (y, s, rot, flip) => `<path d="${LEAF}" fill="url(#g-leaf)" transform="translate(60 ${y})${flip ? ' scale(-1 1)' : ''} rotate(${rot}) scale(${s})"/>`;
const pair = (y, s, rot) => leaf(y, s, rot) + leaf(y, s, rot, true);
const TULIP_FILL = ['url(#g-coral)', 'url(#g-pink)', 'url(#g-butter)'];
const TULIP_TINT = ['#fccab9', '#fde0e7', '#fdf0c4'];
const tulip = (tone = 0) => `<path d="M0 4C-4.5 4 -10.5 .8 -11 -6.2C-11.4 -11.5 -9.4 -16 -7 -18.2C-5 -13.4 -2.6 -12.2 0 -16.4C2.6 -12.2 5 -13.4 7 -18.2C9.4 -16 11.4 -11.5 11 -6.2C10.5 .8 4.5 4 0 4Z" fill="${TULIP_FILL[tone % 3]}"/><path d="M0 -16.4C-2.2 -12 -3 -6.6 0 1.4C3 -6.6 2.2 -12 0 -16.4Z" fill="${TULIP_TINT[tone % 3]}" opacity=".9"/>`;
const STEM_TOP = { 1: 66, 2: 52, 3: 40, 4: 30, 5: 31 };
const growth = (stage, tone) => {
    const top = STEM_TOP[stage];
    let s = `<path d="M60 88C60 ${top + 18} 59 ${top + 8} 60 ${top}" stroke="#6aab73" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    if (stage === 1) s += pair(68, 0.62, -35);
    if (stage === 2) s += pair(72, 0.72, -15) + pair(55, 0.6, -35);
    if (stage === 3) s += pair(76, 0.8, -10) + pair(60, 0.72, -20) + pair(44, 0.58, -38);
    if (stage >= 4) s += pair(78, 0.86, -8) + pair(64, 0.8, -16) + pair(50, 0.7, -26) + pair(38, 0.52, -40);
    if (stage === 4) s += '<path d="M60 17C55.6 22 55 28.5 60 32.5C65 28.5 64.4 22 60 17Z" fill="url(#g-leaf)"/><path d="M60 17C58.4 19.2 58 21.4 60 23.6C62 21.4 61.6 19.2 60 17Z" fill="#f4a58d"/>';
    if (stage === 5) s += `<g transform="translate(60 27)">${tulip(tone)}</g>`;
    return s;
};
const POT = [
    { grad: 'url(#g-coral)', rim: '#f8b9a5' },
    { grad: 'url(#g-skypot)', rim: '#c6e2f6' },
    { grad: 'url(#g-butter)', rim: '#fae3ad' },
];
// ground: 'soil' 땅에 심은 식물(A · C) · 'pot' 화분(B)
const plant = (stage, ground = 'soil', tone = 0) => {
    let base;
    if (ground === 'pot') {
        const t = POT[tone % 3];
        base = `<ellipse cx="60" cy="128.6" rx="30" ry="3" fill="#5a3a20" opacity=".1"/><path d="M31 92h58l-5.4 30.6a6 6 0 0 1-5.9 4.9H42.3a6 6 0 0 1-5.9-4.9Z" fill="${t.grad}"/><rect x="27" y="84" width="66" height="12" rx="6" fill="${t.rim}"/><ellipse cx="60" cy="88" rx="27" ry="3.2" fill="#8a5b43"/>`;
    } else {
        base = '<ellipse cx="60" cy="96" rx="44" ry="12" fill="#8fc07f" opacity=".45"/><ellipse cx="60" cy="92" rx="31" ry="8" fill="#a97b5a"/><ellipse cx="60" cy="90.5" rx="25" ry="5.2" fill="#8a5b43"/>';
    }
    const viewBox = ground === 'pot' ? '0 0 120 132' : '0 0 120 108';
    return `<svg class="plant-art" viewBox="${viewBox}" aria-hidden="true" focusable="false">${base}<g class="growth">${growth(stage, tone)}</g></svg>`;
};
// 물뿌리개 (viewBox 0 0 110 80) — A안 길 입구 풀밭에 놓아 둔다
const CAN = '<ellipse cx="62" cy="72" rx="38" ry="5" fill="#5a3a20" opacity=".1"/><path d="M47 54L18 31" stroke="#6ba5d8" stroke-width="7" stroke-linecap="round"/><rect x="6" y="22" width="17" height="12" rx="4" fill="#5d97cc" transform="rotate(-38 14.5 28)"/><path d="M89 35c14 0 14 26 0 26" stroke="#6ba5d8" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="42" y="28" width="49" height="41" rx="11" fill="url(#g-skypot)"/><rect x="50" y="22" width="31" height="9" rx="4.5" fill="#c6e2f6"/>';
const DROP = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.8C10.4 5.1 12.4 7.5 12.4 10a4.4 4.4 0 0 1-8.8 0C3.6 7.5 5.6 5.1 8 1.8Z" fill="currentColor"/></svg>';
const PEOPLE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="8.5" cy="7.6" r="3.3" fill="#37ABEA"/><path d="M2.6 19.4c.5-3.9 3-6.1 5.9-6.1s5.4 2.2 5.9 6.1Z" fill="#37ABEA"/><circle cx="16.4" cy="8.8" r="2.7" fill="#9ACDEF"/><path d="M14.2 14.1a5 5 0 0 1 2.2-.5c2.5 0 4.6 1.9 5 5.8h-6.1Z" fill="#9ACDEF"/></svg>';

/* ── 세 안이 같이 쓰는 조각 ── */
const header = () => '<div class="ph-head"><span class="ph-logo">신탄진침례교회</span><span class="ph-menu" aria-hidden="true"><i></i><i></i></span></div>';
const heroText = () => `<div class="hero-text" data-text>
    <p class="hero-title">함께 물 주는<br>기도 정원</p>
    <p class="hero-lead">기도 제목 하나하나가 작은 씨앗이에요. 기도할 때마다 물을 주고, 자라게 하시는 하나님을 함께 기다려요.</p>
  </div>`;
const heroCta = () => '<div class="hero-cta" data-cta-box><button type="button" class="btn btn-primary" data-cta>기도 부탁하기</button><button type="button" class="btn btn-secondary" data-cta>내 기도</button></div>';
const todayBox = () => `<div class="today"><span>오늘 물 준 화분</span><span class="slots">${[0, 1, 2].map(() => `<span class="slot">${DROP}</span>`).join('')}</span></div>`;
const card = (p, answered) => `<span class="card"><span class="c-title">${p.title}</span><span class="c-meta">${answered ? `${p.name} · 응답됐어요` : metaOf(p)}</span>${answered ? `<span class="c-note">“${p.note}”</span>` : ''}</span>`;
const prayerButton = (p, cls, ground, answered = false, tone = 0) => `<button type="button" class="pbtn ${cls}" data-id="${p.id}" aria-label="${p.title}. ${answered ? '응답됐어요' : metaOf(p)}"><span class="plant-wrap">${plant(answered ? 5 : stageOf(p.count), ground, answered ? p.tone : tone)}</span>${card(p, answered)}</button>`;
const after = () => `<div class="after">
    <p class="tuesday">${PEOPLE}<span>매주 화요일 오전 10시 30분, 소예배실에서 중보기도팀이 이 기도 제목들을 들고 함께 기도해요.</span></p>
    <blockquote class="verse"><p>나는 심었고 아볼로는 물을 주었으되 오직 하나님은 자라나게 하셨나니</p><cite>고린도전서 3:6</cite></blockquote>
  </div>`;
const farTrees = (r, base) => {
    let s = '';
    for (let x = -30; x < 430; x += 30) s += circle(x + r() * 12, base - 16 + r() * 10, 24 + r() * 14, '#cde3c3');
    [[40, 0.9], [118, 1.1], [272, 1], [352, 0.85]].forEach(([x, k]) => {
        s += `<ellipse cx="${x}" cy="${f1(base - 26 * k)}" rx="${f1(11 * k)}" ry="${f1(40 * k)}" fill="#a9cda4"/>`;
    });
    for (let x = -16; x < 420; x += 38) s += circle(x + r() * 12, base + 4 + r() * 8, 24 + r() * 12, '#b4d6ac');
    return s;
};
const bigLeaf = (x, y, a, k, c) => `<path d="M0 0C14 -26 52 -36 86 -12C54 10 22 14 0 0Z" fill="${c}" transform="translate(${x} ${y}) rotate(${a}) scale(${k})"/>`;
const stemTulip = (x, y0, y1, tone, k) => `<path d="M${x} ${y0}C${x - 3} ${f1((y0 + y1) / 2)} ${x + 3} ${y1 + 24} ${x} ${y1}" stroke="#6aab73" stroke-width="3.6" fill="none" stroke-linecap="round"/>${bigLeaf(x, f1(y0 - (y0 - y1) * 0.32), -64, 0.42, '#74b276')}<g transform="translate(${x} ${y1}) scale(${k})">${tulip(tone)}</g>`;
const spike = (x, y0, y1, c, r) => {
    let s = `<path d="M${x} ${y0}L${x} ${y1}" stroke="#6aab73" stroke-width="3.4" stroke-linecap="round"/>`;
    for (let i = 0; i < 9; i += 1) {
        const y = y1 + i * 9;
        s += circle(x + (i % 2 ? 4 : -4), y, 3 + i * 0.45 + r() * 0.8, c);
    }
    return s;
};

/* ───────── A 정원 길 따라 ───────── */
const A_LEFT = { x: [182, 174, 148, 116], y: [474, 562, 642, 820] };
const A_RIGHT = { x: [208, 218, 248, 274], y: [474, 562, 652, 820] };
const edgeAt = (e, t) => [cub(...e.x, t), cub(...e.y, t)];

const aFar = () => {
    const r = rng(3);
    return `<rect width="390" height="820" fill="url(#g-sky)"/>${farTrees(r, 436)}<path d="M0 446C110 436 280 436 390 446V560H0Z" fill="#cfe5bf"/>`;
};

const aArch = () => {
    const r = rng(9);
    // 아치 너머: 빛나는 문이 아니라 정원 저편이 보이게 (둘레 하늘과 같은 밝기)
    let s = '<path d="M167 397A28 28 0 0 1 223 397V476H167Z" fill="#e7eee7"/>';
    s += canopy([[171, 446, 12, '#c4dcba'], [189, 440, 10, '#cde3c3'], [207, 445, 12, '#c4dcba'], [221, 441, 9, '#cde3c3']]);
    s += '<path d="M167 451H223V476H167Z" fill="#cfe5bf"/><path d="M192 451H198L205 476H185Z" fill="#ecdcc0"/>';
    s += '<rect x="160" y="392" width="8" height="84" rx="3" fill="url(#g-wood)"/><rect x="222" y="392" width="8" height="84" rx="3" fill="url(#g-wood)"/>';
    s += '<path d="M159 398A36 36 0 0 1 231 398H222A27 27 0 0 0 168 398Z" fill="#7db67c"/>';
    for (let i = 0; i < 13; i += 1) {
        const y = 404 + i * 5.6;
        s += circle(160 + (r() - 0.5) * 6, y, 3 + r() * 2.2, i % 3 ? '#86bd80' : '#74b276');
        s += circle(230 + (r() - 0.5) * 6, y, 3 + r() * 2.2, i % 3 ? '#86bd80' : '#74b276');
    }
    for (let i = 0; i < 22; i += 1) {
        const a = Math.PI + (i / 21) * Math.PI;
        const rad = 31.5 + (r() - 0.5) * 6;
        s += circle(195 + Math.cos(a) * rad, 398 + Math.sin(a) * rad, 2 + r() * 1.6, pick(r, ['#f4a3b3', '#f19a80', '#fbd3dc', '#f4a3b3']));
    }
    for (let i = 0; i < 8; i += 1) {
        s += circle(160 + (r() - 0.5) * 7, 410 + r() * 56, 1.8 + r() * 1.2, '#f4a3b3');
        s += circle(230 + (r() - 0.5) * 7, 410 + r() * 56, 1.8 + r() * 1.2, '#fbd3dc');
    }
    return s;
};

// 길 양옆 꽃밭: 멀리(위)는 좁고 작게, 가까이(아래)는 넓고 크게
const aBed = (side, seed) => {
    const r = rng(seed);
    const e = side < 0 ? A_LEFT : A_RIGHT;
    const width = (t) => 10 + 96 * t ** 1.5;
    let outer = '';
    let inner = '';
    for (let i = 0; i <= 16; i += 1) {
        const t = i / 16;
        const [x, y] = edgeAt(e, t);
        inner += `${i ? 'L' : 'M'}${f1(x)} ${f1(y)} `;
        outer = `L${f1(x + side * (width(t) + 8))} ${f1(y + 2)} ${outer}`;
    }
    let s = `<path d="${inner}${outer}Z" fill="#a3cf93"/>`;
    const list = [];
    for (let i = 0; i < 200; i += 1) {
        const t = r() ** 0.75;
        const [ex, ey] = edgeAt(e, t);
        const d = 2 + r() * width(t);
        const rad = (1.3 + 5.6 * t ** 1.3) * (0.75 + r() * 0.5);
        list.push({ x: ex + side * d, y: ey + (r() - 0.6) * (4 + 18 * t), rad, c: driftColor(r, t * 5 + d / 70 + (side > 0 ? 0.5 : 0)), leafy: r() < 0.35 });
    }
    list.sort((a, b) => a.y - b.y).forEach((f) => {
        if (f.leafy && f.rad > 2.4) s += circle(f.x + f.rad * 0.6, f.y + f.rad * 0.7, f.rad * 0.9, '#86bd80');
        s += flower(f.x, f.y, f.rad, f.c);
    });
    return s;
};

const aTrees = () => {
    const r = rng(5);
    let s = '<path d="M50 572C54 524 57 474 64 428H74C67 474 65 524 64 572Z" fill="#b98a63"/>';
    s += canopy([[60, 376, 56, 'url(#g-leafdk)'], [18, 414, 44, '#7fb57f'], [104, 410, 40, '#8cc48a'], [68, 330, 38, '#96c98f'], [28, 356, 34, '#86bd80'], [54, 344, 15, '#b7dca9', 0.9], [96, 392, 11, '#b7dca9', 0.9], [22, 398, 9, '#b7dca9', 0.8]]);
    s += '<path d="M341 572C337 524 334 474 327 428H317C324 474 326 524 328 572Z" fill="#b98a63"/>';
    s += canopy([[332, 378, 52, 'url(#g-blossom)'], [372, 412, 42, '#f2b2c1'], [292, 406, 38, '#f6c4cf'], [328, 334, 36, '#f8cfd8'], [364, 354, 30, '#f0a9b9'], [314, 356, 13, '#fde3e8', 0.9], [352, 396, 10, '#fde3e8', 0.9]]);
    for (let i = 0; i < 30; i += 1) s += circle(290 + r() * 98, 330 + r() * 112, 1.5 + r() * 1.8, pick(r, ['#e98aa1', '#fbe2e7', '#f5b5c4', '#9fd093']));
    s += canopy([[8, 574, 20, '#86bd80'], [32, 562, 17, '#93c48c'], [22, 550, 9, '#a9d69d', 0.9], [382, 574, 20, '#86bd80'], [358, 562, 17, '#93c48c'], [368, 550, 9, '#a9d69d', 0.9]]);
    return s;
};

const aMid = () => {
    let s = '<path d="M0 452C110 444 280 444 390 452V820H0Z" fill="url(#g-lawn)"/>';
    s += '<path d="M-10 490C6 456 52 456 86 464C118 454 152 458 172 478V496H-10Z" fill="#93c48c"/>';
    s += '<path d="M400 490C384 456 338 456 304 464C272 454 238 458 218 478V496H400Z" fill="#93c48c"/>';
    s += aTrees();
    s += aArch();
    s += '<path d="M182 474C174 562 148 642 116 820H274C248 652 218 562 208 474Z" fill="url(#g-path)"/>';
    // 맨 아래 돌은 첫 화면 끝에서 반쯤 잘려 떠오르는 원처럼 보여서 빼 둔다
    for (let k = 0; k < 10; k += 1) {
        const t = ((k + 0.7) / 11.2) ** 1.2;
        const [lx, ly] = edgeAt(A_LEFT, t);
        const [rx, ry] = edgeAt(A_RIGHT, t);
        const w = rx - lx;
        const y = (ly + ry) / 2;
        const cx = (lx + rx) / 2 + (k % 2 ? -1 : 1) * w * 0.1;
        s += `<ellipse cx="${f1(cx)}" cy="${f1(y)}" rx="${f1(w * 0.2)}" ry="${f1(w * 0.066)}" fill="#e2cca7" opacity=".85"/>`;
    }
    s += aBed(-1, 11) + aBed(1, 12);
    s += butterfly(252, 520, -20, '#f5d27c') + butterfly(136, 590, 16, '#fff3e3') + butterfly(214, 430, 10, '#c8b6ea');
    return s;
};

const aNear = () => {
    const r = rng(17);
    let s = '';
    s += bigLeaf(-16, 800, -58, 1.15, '#5f9e6c') + bigLeaf(-8, 806, -28, 1, '#74b276') + bigLeaf(8, 812, -82, 0.9, '#8cc48a');
    s += stemTulip(30, 812, 664, 0, 1.75) + stemTulip(58, 812, 706, 1, 1.5);
    s += canopy([[16, 806, 30, '#7fb57f'], [66, 814, 22, '#8cc48a']]);
    s += bigLeaf(406, 800, -122, 1.15, '#5f9e6c') + bigLeaf(398, 806, -152, 1, '#74b276') + bigLeaf(382, 812, -98, 0.9, '#8cc48a');
    s += spike(356, 812, 646, '#c8b6ea', r) + spike(334, 812, 694, '#f5b5c4', r);
    s += canopy([[374, 806, 30, '#86bd80'], [324, 814, 22, '#7fb57f']]);
    return s;
};

const laneSide = (i) => (i % 2 === 0 ? 'is-r' : 'is-l');
const buildA = (state) => {
    let lanes = `<div class="a-lane is-first ${laneSide(0)}" data-lane><div class="a-box"><div>${todayBox()}<p class="hint">물을 적게 받은 화분부터 놓았어요.</p><p class="today-msg" role="status"></p></div></div></div>`;
    let i = 1;
    state.open.forEach((p) => {
        lanes += `<div class="a-lane ${laneSide(i)}" data-lane>${prayerButton(p, 'a-item', 'soil')}</div>`;
        i += 1;
    });
    lanes += `<div class="a-lane ${laneSide(i)}" data-lane><div class="a-box"><span class="a-bloom">${plant(5, 'soil', 2)}</span><div><p class="bed-title">응답의 꽃</p><p class="bed-sub">부탁한 분이 응답을 알리면 꽃이 피어요.</p></div></div></div>`;
    i += 1;
    ANSWERED.forEach((p) => {
        lanes += `<div class="a-lane ${laneSide(i)}" data-lane>${prayerButton(p, 'a-item', 'soil', true)}</div>`;
        i += 1;
    });
    return `<div class="hero hero-a">
      <svg class="layer l-far" viewBox="0 0 390 820" aria-hidden="true">${aFar()}</svg>
      <svg class="layer l-mid" viewBox="0 0 390 820" aria-hidden="true">${aMid()}</svg>
      <svg class="layer l-near" viewBox="0 0 390 820" aria-hidden="true">${aNear()}</svg>
      <div class="grain"></div>${header()}${heroText()}${heroCta()}
    </div>
    <div class="a-walk"><svg class="a-path" aria-hidden="true"></svg><div class="grain"></div>${lanes}<div class="a-end" data-end>${after()}</div></div>`;
};

// 길: 그림 속 길이 내려와 굽이굽이 이어진다. 굽이 안쪽마다 기도 하나 (휴대폰은 왼쪽 · 오른쪽 번갈아)
const drawWalk = (phone) => {
    const walk = phone.screen.querySelector('.a-walk');
    const svgEl = walk.querySelector('.a-path');
    const lanes = [...walk.querySelectorAll('[data-lane]')];
    const end = walk.querySelector('[data-end]');
    const W = 390;
    const PW = 44;
    const runs = lanes.map((l) => l.offsetTop - PW / 2);
    runs.push(end.offsetTop - PW / 2);
    const turns = lanes.map((_, i) => {
        const rad = (runs[i + 1] - runs[i]) / 2;
        const right = i % 2 === 0;
        const x = right ? Math.min(270, W - 8 - rad - PW / 2) : Math.max(120, 8 + rad + PW / 2);
        return { rad, right, x };
    });
    // 그림에서 나온 넓은 길이 좁아지며 첫 굽이로
    // 둥근 끝이 첫 화면 위로 비어져 나오지 않게, 목(neck) 안쪽에서 시작한다
    let d = `M195 28V${runs[0] - 40}A40 40 0 0 0 235 ${runs[0]}H${turns[0].x}`;
    turns.forEach((t, i) => {
        d += ` A${f1(t.rad)} ${f1(t.rad)} 0 0 ${t.right ? 1 : 0} ${t.x} ${runs[i + 1]}`;
        if (i + 1 < turns.length) d += ` H${turns[i + 1].x}`;
    });
    const lastY = runs[runs.length - 1];
    const goingLeft = turns[turns.length - 1].right;
    d += goingLeft ? ` H235A40 40 0 0 0 195 ${lastY + 40}` : ` H155A40 40 0 0 1 195 ${lastY + 40}`;
    const plazaY = end.offsetTop + 96;
    d += ` V${plazaY}`;

    const height = walk.offsetHeight;
    svgEl.setAttribute('viewBox', `0 0 ${W} ${height}`);
    svgEl.setAttribute('height', String(height));
    svgEl.innerHTML = `<path d="${d}" fill="none"/>`;
    const probe = svgEl.querySelector('path');
    const total = probe.getTotalLength();

    // 피하는 자리: 기도 카드 · 식물 · 글
    const base = walk.getBoundingClientRect();
    const avoid = [...walk.querySelectorAll('.pbtn, .a-box, .after > *')].map((el) => {
        const b = el.getBoundingClientRect();
        return { x0: b.left - base.left - 6, y0: b.top - base.top - 6, x1: b.right - base.left + 6, y1: b.bottom - base.top + 6 };
    });
    const free = (x, y) => x > 4 && x < W - 4 && y > 6 && !avoid.some((a) => x > a.x0 && x < a.x1 && y > a.y0 && y < a.y1);

    const r = rng(29);
    // 디딤돌: 길 색과 가까운 옅은 돌을 좌우로 엇갈려 (눈에 띄지 않게)
    let stones = '';
    let flowers = '';
    for (let s = 24, k = 0; s < total - 10; s += 38, k += 1) {
        const p = probe.getPointAtLength(s);
        const q = probe.getPointAtLength(s + 1);
        const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
        const off = (k % 2 ? 6 : -6) + (r() - 0.5) * 3;
        stones += `<ellipse cx="0" cy="${f1(off)}" rx="${f1(9 + r() * 2.5)}" ry="${f1(6 + r() * 1.2)}" fill="#e7d3b2" opacity=".8" transform="translate(${f1(p.x)} ${f1(p.y)}) rotate(${f1(ang)})"/>`;
    }
    for (let s = 0; s < total; s += 6.5) {
        const p = probe.getPointAtLength(s);
        const q = probe.getPointAtLength(Math.min(total, s + 1));
        const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const nx = -(q.y - p.y) / len;
        const ny = (q.x - p.x) / len;
        [-1, 1].forEach((side) => {
            if (r() > 0.62 || s < runs[0] - 30) return; // 목 부분은 따로 심는다
            const o = PW / 2 + 5 + r() * 10;
            const x = p.x + nx * o * side;
            const y = p.y + ny * o * side;
            if (!free(x, y) || ((x - 195) / 116) ** 2 + ((y - plazaY) / 76) ** 2 < 1) return;
            if (r() < 0.3) flowers += circle(x + 2, y + 3, 3.6 + r() * 2, '#93c48c');
            flowers += flower(x, y, 2.2 + r() * 2.4, driftColor(r, s / 260 + (side > 0 ? 0.5 : 0)));
        });
    }
    // 그림 속 넓은 길(아래 끝 x 116–274)이 좁아지며 굽잇길로 이어지는 목
    const neckEnd = runs[0] - 40;
    const neck = `<path d="M110 -1C150 ${f1(neckEnd * 0.3)} 168 ${f1(neckEnd * 0.6)} 170 ${neckEnd}H220C222 ${f1(neckEnd * 0.6)} 240 ${f1(neckEnd * 0.3)} 280 -1Z" fill="#e2cda9"/>`
        + `<path d="M116 -1C153 ${f1(neckEnd * 0.3)} 171 ${f1(neckEnd * 0.6)} 173 ${neckEnd}H217C219 ${f1(neckEnd * 0.6)} 237 ${f1(neckEnd * 0.3)} 274 -1Z" fill="#f1e5cf"/>`;
    let neckFlowers = '';
    for (let k = 0; k < 70; k += 1) {
        const t = r();
        const side = k % 2 ? 1 : -1;
        const edge = side < 0 ? cub(110, 150, 168, 170, t) : cub(280, 240, 222, 220, t);
        const y = cub(-1, neckEnd * 0.3, neckEnd * 0.6, neckEnd, t);
        const x = edge + side * (4 + r() * (40 * (1 - t) + 10));
        if (!free(x, y)) continue;
        if (r() < 0.35) neckFlowers += circle(x + 2, y + 3, 4 + r() * 2.4, '#86bd80');
        neckFlowers += flower(x, y, 2.8 + (1 - t) * 2.6 + r(), driftColor(r, 4.5 + t * 1.2 + (side > 0 ? 0.5 : 0)));
    }
    neckFlowers = `<ellipse cx="201" cy="12" rx="14" ry="6" fill="#e7d3b2" opacity=".85"/><ellipse cx="190" cy="36" rx="12" ry="6" fill="#e7d3b2" opacity=".8"/>${neckFlowers}`;
    // 첫 화면과 맞닿는 줄은 양옆 덤불로 덮어 이음매가 보이지 않게
    const seamR = rng(31);
    let seam = '';
    [[-6, 112], [278, 396]].forEach(([x0, x1]) => {
        for (let x = x0; x < x1; x += 13) seam += circle(x + seamR() * 6, 2 + seamR() * 8, 11 + seamR() * 8, pick(seamR, ['#86bd80', '#93c48c', '#9ccf94']));
        for (let k = 0; k < 9; k += 1) seam += flower(x0 + 6 + seamR() * (x1 - x0 - 12), -2 + seamR() * 12, 2.6 + seamR() * 2, driftColor(seamR, 4.2 + (x0 > 0 ? 0.5 : 0)));
    });
    // 길 들머리 풀밭에 물뿌리개 하나
    const can = `<svg x="58" y="${f1(neckEnd * 0.5 - 4)}" width="76" height="55" viewBox="0 0 110 80" overflow="visible">${CAN}</svg>`;
    // 길 끝 작은 마당과 벤치 둘
    const plaza = `<ellipse cx="195" cy="${plazaY}" rx="104" ry="64" fill="#e3cca8"/><ellipse cx="195" cy="${plazaY}" rx="98" ry="58" fill="url(#g-path)"/>`
        + `<g transform="translate(118 ${plazaY - 14})"><rect width="44" height="12" rx="4" fill="#c79669"/><rect y="16" width="44" height="6" rx="3" fill="#b5835a"/></g>`
        + `<g transform="translate(228 ${plazaY - 14})"><rect width="44" height="12" rx="4" fill="#c79669"/><rect y="16" width="44" height="6" rx="3" fill="#b5835a"/></g>`
        + [[86, plazaY - 44, 1], [304, plazaY - 44, 1], [82, plazaY + 42, 0.8], [308, plazaY + 42, 0.8]].map(([x, y, k]) => canopy([[x, y, 18 * k, '#86bd80'], [x + 14 * k, y + 6 * k, 13 * k, '#93c48c'], [x - 6 * k, y - 7 * k, 8 * k, '#a9d69d', 0.9]])).join('');
    let petals = '';
    for (let k = 0; k < 40; k += 1) {
        const a = (k / 40) * Math.PI * 2;
        petals += flower(195 + Math.cos(a) * 112, plazaY + Math.sin(a) * 72, 2.4 + r() * 2.2, pick(r, PETAL));
    }
    svgEl.innerHTML = `<path d="${d}" fill="none" stroke="#e2cda9" stroke-width="${PW + 6}" stroke-linecap="round" stroke-linejoin="round"/>`
        + `<path d="${d}" fill="none" stroke="#f1e5cf" stroke-width="${PW}" stroke-linecap="round" stroke-linejoin="round"/>`
        + neck + plaza + stones + flowers + neckFlowers + petals + seam + can;
};

/* ───────── B 온실 문을 열면 ───────── */
const bScene = () => {
    const r = rng(21);
    let s = `<rect width="390" height="820" fill="url(#g-sky)"/>${farTrees(r, 446)}`;
    s += '<path d="M0 456C110 448 280 448 390 456V820H0Z" fill="url(#g-lawn)"/>';
    // 양옆 키 큰 나무
    s += '<path d="M28 640C30 580 33 520 38 470H46C42 520 40 580 40 640Z" fill="#b98a63"/>';
    s += canopy([[40, 420, 50, 'url(#g-leafdk)'], [8, 460, 38, '#7fb57f'], [74, 452, 34, '#8cc48a'], [44, 378, 30, '#96c98f'], [34, 400, 12, '#b7dca9', 0.9]]);
    s += '<path d="M362 640C360 580 357 520 352 470H344C348 520 350 580 350 640Z" fill="#b98a63"/>';
    s += canopy([[350, 422, 48, 'url(#g-blossom)'], [384, 458, 36, '#f2b2c1'], [316, 454, 32, '#f6c4cf'], [346, 380, 28, '#f8cfd8'], [336, 404, 11, '#fde3e8', 0.9]]);
    for (let i = 0; i < 20; i += 1) s += circle(310 + r() * 80, 380 + r() * 100, 1.5 + r() * 1.6, pick(r, ['#e98aa1', '#fbe2e7']));
    // 온실 안 (유리 너머로 보이는 것)
    const body = 'M72 478L195 382L318 478V630H72Z';
    s += `<path d="${body}" fill="#e2f0e5"/>`;
    s += canopy([[104, 604, 28, '#9ccf94'], [142, 616, 22, '#7fb57f'], [250, 608, 28, '#8cc48a'], [292, 618, 22, '#9ccf94'], [118, 560, 16, '#a9d69d'], [276, 556, 18, '#a9d69d']]);
    s += '<rect x="84" y="574" width="222" height="6" rx="3" fill="#d8b48c" opacity=".8"/>';
    [[110, 'url(#g-coral)'], [150, 'url(#g-butter)'], [240, 'url(#g-skypot)'], [280, 'url(#g-coral)']].forEach(([x, g]) => {
        s += `<path d="M${x - 9} 562h18l-2 12h-14Z" fill="${g}"/>` + circle(x, 554, 7, '#8cc48a');
    });
    s += circle(120, 508, 10, '#8cc48a') + circle(272, 512, 11, '#8cc48a') + circle(124, 522, 6, '#f5b5c4') + circle(266, 526, 6, '#f19a80');
    // 유리 · 빛 반사
    s += `<path d="${body}" fill="url(#g-glass)" opacity=".42"/>`;
    s += '<path d="M92 492L108 480L86 600L72 610Z" fill="#fff" opacity=".42"/><path d="M262 470L276 460L256 588L244 596Z" fill="#fff" opacity=".36"/><path d="M178 404L190 396L174 470L164 476Z" fill="#fff" opacity=".4"/>';
    // 흰 틀
    const frame = '#fbfaf5';
    s += `<path d="M66 480L195 378L324 480L318 486L195 390L72 486Z" fill="${frame}"/>`;
    s += `<rect x="66" y="476" width="258" height="7" rx="2" fill="${frame}"/><rect x="66" y="534" width="258" height="5" rx="2" fill="${frame}"/>`;
    s += `<rect x="67" y="478" width="8" height="152" rx="2" fill="${frame}"/><rect x="315" y="478" width="8" height="152" rx="2" fill="${frame}"/>`;
    [113, 154, 236, 277].forEach((x) => {
        const top = x < 195 ? 478 - ((x - 72) * 96) / 123 : 478 - ((318 - x) * 96) / 123;
        s += `<rect x="${x - 2.5}" y="${f1(top)}" width="5" height="${f1(630 - top)}" rx="2" fill="${frame}"/>`;
    });
    s += `<rect x="192.5" y="388" width="5" height="128" fill="${frame}"/>`;
    // 벽돌 받침
    s += '<rect x="60" y="604" width="270" height="34" rx="5" fill="#e8b49d"/>';
    for (let i = 0; i < 9; i += 1) s += `<rect x="${66 + i * 30}" y="${i % 2 ? 612 : 622}" width="22" height="6" rx="3" fill="#dc9f88" opacity=".7"/>`;
    // 문 (열리면 안이 보인다)
    s += '<rect x="163" y="512" width="64" height="126" rx="4" fill="#cfe5d2"/>';
    s += canopy([[180, 620, 16, '#8cc48a'], [212, 624, 14, '#9ccf94'], [196, 590, 10, '#a9d69d']]) + circle(196, 584, 4, '#f19a80');
    const leafDoor = (x) => `<rect x="${x}" y="514" width="31" height="124" rx="3" fill="${frame}"/><rect x="${x + 5}" y="520" width="21" height="52" rx="2" fill="#dff0ec"/><rect x="${x + 5}" y="578" width="21" height="54" rx="2" fill="#dff0ec"/><path d="M${x + 8} 524L${x + 14} 520L${x + 9} 566L${x + 5} 568Z" fill="#fff" opacity=".7"/>`;
    s += `<g class="door door-l">${leafDoor(164)}${circle(191, 578, 2.2, '#d7b78d')}</g>`;
    s += `<g class="door door-r">${leafDoor(195)}${circle(199, 578, 2.2, '#d7b78d')}</g>`;
    s += `<rect x="160" y="508" width="70" height="7" rx="3" fill="${frame}"/>`;
    // 문 앞 길 · 화분 · 꽃
    s += '<path d="M174 638C168 700 146 760 126 820H264C244 760 222 700 216 638Z" fill="url(#g-path)"/>';
    for (let k = 0; k < 6; k += 1) {
        const y = 654 + k * 30 + k * k * 2;
        const w = 20 + k * 9;
        s += `<ellipse cx="${195 + (k % 2 ? -6 : 6)}" cy="${y}" rx="${w * 0.6}" ry="${f1(w * 0.2)}" fill="#e6d1af"/>`;
    }
    s += canopy([[34, 640, 40, '#86bd80'], [80, 660, 28, '#9ccf94'], [356, 640, 40, '#86bd80'], [312, 662, 28, '#9ccf94']]);
    [[138, 'url(#g-coral)', '#f5b5c4'], [252, 'url(#g-butter)', '#f19a80']].forEach(([x, g, c]) => {
        s += `<path d="M${x - 15} 646h30l-4 24h-22Z" fill="${g}"/>` + circle(x, 634, 13, '#8cc48a') + circle(x - 6, 628, 4, c) + circle(x + 6, 632, 4, c) + circle(x, 622, 4, c);
    });
    const bed = [];
    for (let i = 0; i < 130; i += 1) {
        const side = i % 2 ? 1 : -1;
        const t = r();
        bed.push({ y: 656 + t * 166, x: 195 + side * (30 + t * 58 + r() * (36 + t * 56)), rad: 2 + t * 4.4, c: driftColor(r, t * 3 + (side > 0 ? 0.5 : 0)), leafy: r() < 0.4 });
    }
    bed.sort((a, b) => a.y - b.y).forEach((f) => {
        if (f.leafy) s += circle(f.x + f.rad * 0.6, f.y + f.rad * 0.7, f.rad * 0.9, '#86bd80');
        s += flower(f.x, f.y, f.rad, f.c);
    });
    [[30, 628], [52, 646], [84, 654], [350, 628], [334, 650], [306, 656]].forEach(([x, y]) => { s += flower(x, y, 4.2, x < 195 ? '#fff3e3' : '#f5b5c4'); });
    s += butterfly(118, 540, -14, '#f5d27c') + butterfly(286, 588, 18, '#fff3e3');
    return s;
};

const bRoof = () => {
    const r = rng(33);
    let s = '<rect width="390" height="230" fill="none"/>';
    for (let k = -6; k <= 6; k += 1) s += `<path d="M${195 + k * 22} 0L${195 + k * 70} 230" stroke="#fbfaf5" stroke-width="5"/>`;
    s += '<rect x="0" y="0" width="390" height="10" fill="#fbfaf5"/><rect x="0" y="132" width="390" height="5" fill="#fbfaf5" opacity=".9"/>';
    const basket = (x, y, tone) => {
        let b = `<path d="M${x} 0V${y - 20}" stroke="#fbfaf5" stroke-width="2"/>`;
        for (let i = 0; i < 12; i += 1) b += `<ellipse cx="${f1(x - 26 + r() * 52)}" cy="${f1(y + 8 + r() * 40)}" rx="5" ry="9" fill="${pick(r, ['#86bd80', '#9ccf94', '#74b276'])}"/>`;
        b += `<path d="M${x - 24} ${y - 8}h48l-6 18h-36Z" fill="url(#g-wood)"/>` + circle(x, y - 14, 16, '#8cc48a');
        for (let i = 0; i < 6; i += 1) b += flower(x - 14 + r() * 28, y - 22 + r() * 14, 3 + r() * 1.6, tone);
        return b;
    };
    s += basket(84, 150, '#f5b5c4') + basket(306, 176, '#f19a80');
    return s;
};

const buildB = (state) => {
    const rows = (list, answered) => {
        let html = '';
        for (let i = 0; i < list.length; i += 2) {
            html += `<div class="b-row">${list.slice(i, i + 2).map((p, j) => prayerButton(p, 'b-item', 'pot', answered, i + j)).join('')}</div>`;
        }
        return html;
    };
    return `<div class="b-stage">
      <div class="hero b-hero">
        <svg class="layer b-scene" viewBox="0 0 390 820" aria-hidden="true">${bScene()}</svg>
        <div class="grain"></div>
        <div class="b-inside" data-inside><svg viewBox="0 0 390 230" aria-hidden="true">${bRoof()}</svg></div>
        ${header()}${heroText()}${heroCta()}
      </div>
    </div>
    <div class="b-room">
      <div class="b-roof-static"><svg viewBox="0 0 390 230" aria-hidden="true">${bRoof()}</svg></div>
      <div class="b-intro">${todayBox()}<p class="hint">물을 적게 받은 화분부터 놓았어요.</p><p class="today-msg" role="status"></p></div>
      ${rows(state.open, false)}
      <p class="bed-title">응답의 꽃</p><p class="bed-sub">부탁한 분이 응답을 알리면 꽃이 피어요.</p>
      ${rows(ANSWERED, true)}
      ${after()}
    </div>`;
};

/* ───────── C 위에서 본 정원 ───────── */
const cPlotArt = (seed, w = 150, h = 62) => {
    const r = rng(seed);
    let s = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect x="2" y="4" width="${w - 4}" height="${h - 6}" rx="18" fill="#cfa985"/><rect x="0" y="0" width="${w - 4}" height="${h - 8}" rx="18" fill="#dcb892"/>`;
    for (let k = 0; k < 3; k += 1) s += `<rect x="16" y="${10 + k * 14}" width="${w - 36}" height="5" rx="2.5" fill="#c9a27b" opacity=".55"/>`;
    for (let k = 0; k < 7; k += 1) s += circle(12 + r() * (w - 28), 8 + r() * (h - 22), 3 + r() * 3, pick(r, ['#9ccf94', '#86bd80', '#f5b5c4', '#f5d27c']));
    return `${s}</svg>`;
};

const cMap = () => {
    const r = rng(41);
    let s = '<rect width="390" height="820" fill="#e1eed3"/>';
    s += '<rect width="390" height="360" fill="url(#c-top)"/>';
    s += '<defs><linearGradient id="c-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f0e3"/><stop offset=".62" stop-color="#eef2e2"/><stop offset="1" stop-color="#e1eed3"/></linearGradient></defs>';
    // 길 (세로 큰길 + 가로 샛길)
    s += '<rect x="173" y="318" width="44" height="520" rx="22" fill="#e2cda9"/><rect x="176" y="320" width="38" height="520" rx="19" fill="url(#g-path)"/>';
    s += '<rect x="20" y="560" width="350" height="40" rx="20" fill="#e2cda9"/><rect x="23" y="563" width="344" height="34" rx="17" fill="#f0e3cb"/>';
    for (let y = 340; y < 820; y += 30) if (y < 552 || y > 606) s += `<ellipse cx="${195 + (y % 60 ? 4 : -4)}" cy="${y}" rx="11" ry="7.5" fill="#e6d1af"/>`;
    // 화단 (흙 · 줄 · 위에서 본 잎)
    const plot = (x, y, w, h) => {
        let p = `<rect x="${x + 2}" y="${y + 3}" width="${w}" height="${h}" rx="18" fill="#cfa985"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#dcb892"/>`;
        const rows = Math.max(2, Math.round(h / 30));
        for (let k = 0; k < rows; k += 1) {
            const yy = y + 16 + (k * (h - 30)) / Math.max(1, rows - 1);
            for (let xx = x + 18; xx < x + w - 12; xx += 22) {
                const big = 6 + r() * 4;
                p += circle(xx + r() * 4, yy, big, pick(r, ['#8cc48a', '#9ccf94', '#74b276']));
                p += circle(xx + r() * 4 - 1, yy - 1.5, big * 0.42, '#c3e3b5');
                if (r() < 0.3) p += flower(xx + 6, yy + 4, 3.4, pick(r, PETAL));
            }
        }
        return p;
    };
    s += plot(26, 334, 132, 92) + plot(26, 444, 132, 98) + plot(26, 618, 132, 86) + plot(26, 722, 132, 110);
    s += plot(232, 470, 132, 72) + plot(232, 618, 132, 86) + plot(232, 722, 132, 110);
    // 연못
    s += '<path d="M240 338C262 322 330 320 352 340C370 358 366 420 340 438C314 456 262 452 244 430C226 408 222 352 240 338Z" fill="url(#g-pond)"/>';
    s += '<ellipse cx="290" cy="368" rx="26" ry="8" fill="#e4f3fa" opacity=".8"/>';
    [[266, 404, 11], [316, 414, 9], [334, 372, 8], [262, 360, 7]].forEach(([x, y, rad]) => {
        s += `<path d="M${x} ${y}L${x + rad} ${y - 2}A${rad} ${rad} 0 1 1 ${x + rad * 0.6} ${y - rad * 0.8}Z" fill="#8cc48a"/>`;
    });
    s += flower(318, 410, 4.4, '#f5b5c4') + flower(268, 398, 3.8, '#fff3e3');
    // 나무 (그림자 + 둥근 잎)
    const tree = (x, y, rad, c, blossom) => {
        let t = circle(x + rad * 0.22, y + rad * 0.26, rad, '#9cc48e', 0.6) + circle(x, y, rad, c) + circle(x - rad * 0.3, y - rad * 0.32, rad * 0.42, blossom ? '#fbdbe2' : '#b7dca9', 0.85);
        if (blossom) for (let i = 0; i < 10; i += 1) t += circle(x - rad * 0.7 + r() * rad * 1.4, y - rad * 0.7 + r() * rad * 1.4, 2 + r() * 1.4, '#e98aa1');
        return t;
    };
    s += tree(8, 470, 40, '#7fb57f') + tree(386, 560, 36, 'url(#g-blossom)', true) + tree(2, 650, 30, '#8cc48a') + tree(386, 780, 40, '#7fb57f') + tree(70, 330, 26, '#8cc48a');
    // 벤치
    s += '<g transform="translate(232 604)"><rect width="46" height="12" rx="4" fill="#c79669"/><rect y="15" width="46" height="5" rx="2.5" fill="#b5835a"/></g>';
    // 큰길 옆 꽃
    for (let y = 330; y < 820; y += 9) {
        [-1, 1].forEach((side) => {
            if (r() < 0.45 || (y > 552 && y < 608)) return;
            s += flower(195 + side * (27 + r() * 6), y + r() * 6, 2.2 + r() * 1.8, pick(r, PETAL));
        });
    }
    s += butterfly(208, 470, 12, '#f5d27c') + butterfly(146, 600, -18, '#fff3e3');
    return s;
};

const buildC = (state) => {
    const items = (list, answered) => list.map((p, i) => `<button type="button" class="pbtn c-item" data-id="${p.id}" aria-label="${p.title}. ${answered ? '응답됐어요' : metaOf(p)}"><span class="c-plot">${cPlotArt(50 + i + (answered ? 20 : 0))}<span class="plant-wrap">${plant(answered ? 5 : stageOf(p.count), 'soil', answered ? p.tone : 0)}</span></span>${card(p, answered)}</button>`).join('');
    return `<div class="hero hero-c">
      <svg class="layer l-map" viewBox="0 0 390 820" aria-hidden="true">${cMap()}</svg>
      <div class="grain"></div>${header()}${heroText()}${heroCta()}
    </div>
    <div class="c-beds"><svg class="c-path" aria-hidden="true"></svg><div class="grain"></div>
      <div class="c-intro" data-plaza>${todayBox()}<p class="hint">물을 적게 받은 화분부터 놓았어요.</p><p class="today-msg" role="status"></p></div>
      <div class="c-grid">${items(state.open, false)}</div>
      <div class="c-mid" data-plaza><p class="bed-title">응답의 꽃</p><p class="bed-sub">부탁한 분이 응답을 알리면 꽃이 피어요.</p></div>
      <div class="c-grid">${items(ANSWERED, true)}</div>
      <div data-end>${after()}</div>
    </div>`;
};

// 지도 속 큰길이 그대로 내려온다. 길 양옆 화단에 기도가 두 줄로 놓인다
const drawBeds = (phone) => {
    const beds = phone.screen.querySelector('.c-beds');
    const svgEl = beds.querySelector('.c-path');
    const height = beds.offsetHeight;
    const endY = beds.querySelector('[data-end]').offsetTop + 24;
    const r = rng(47);
    const base = beds.getBoundingClientRect();
    const avoid = [...beds.querySelectorAll('.pbtn, .after > *, .today, .c-intro .hint, .c-mid > *')].map((el) => {
        const b = el.getBoundingClientRect();
        return { x0: b.left - base.left - 4, y0: b.top - base.top - 4, x1: b.right - base.left + 4, y1: b.bottom - base.top + 4 };
    });
    const free = (x, y) => !avoid.some((a) => x > a.x0 && x < a.x1 && y > a.y0 && y < a.y1);
    let s = `<rect x="173" y="-40" width="44" height="${endY + 40}" rx="22" fill="#e2cda9"/><rect x="176" y="-40" width="38" height="${endY + 40}" rx="19" fill="url(#g-path)"/>`;
    // 쉼터(둥근 마당): 안의 글을 감싸는 크기로, 섹션 위 끝을 넘지 않게
    beds.querySelectorAll('[data-plaza]').forEach((el) => {
        const boxes = [...el.children].filter((c) => c.offsetHeight > 0).map((c) => c.getBoundingClientRect());
        const top = Math.min(...boxes.map((b) => b.top)) - base.top;
        const bottom = Math.max(...boxes.map((b) => b.bottom)) - base.top;
        const half = Math.max(...boxes.map((b) => b.width)) / 2;
        const cy = (top + bottom) / 2;
        const ry = Math.min((bottom - top) / 2 + 20, cy - 4);
        const rx = Math.max(150, half + 34);
        s += `<ellipse cx="195" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="#e2cda9"/><ellipse cx="195" cy="${f1(cy)}" rx="${f1(rx - 4)}" ry="${f1(ry - 4)}" fill="#f0e3cb"/>`;
    });
    for (let y = 18; y < endY; y += 30) if (free(195, y)) s += `<ellipse cx="${195 + (Math.round(y / 30) % 2 ? 4 : -4)}" cy="${y}" rx="11" ry="7.5" fill="#e6d1af"/>`;
    for (let y = 0; y < endY; y += 8) {
        [-1, 1].forEach((side) => {
            if (r() < 0.4) return;
            const x = 195 + side * (27 + r() * 6);
            const yy = y + r() * 5;
            if (free(x, yy)) s += flower(x, yy, 2.2 + r() * 1.8, pick(r, PETAL));
        });
    }
    // 지도(첫 화면)가 끝나는 줄은 낮은 산울타리로 덮는다
    const seamR = rng(53);
    [[-6, 166], [224, 396]].forEach(([x0, x1]) => {
        for (let x = x0; x < x1; x += 12) s += circle(x + seamR() * 5, 4 + seamR() * 6, 10 + seamR() * 6, pick(seamR, ['#86bd80', '#93c48c', '#9ccf94']));
        for (let k = 0; k < 8; k += 1) s += flower(x0 + 8 + seamR() * (x1 - x0 - 16), 2 + seamR() * 10, 2.6 + seamR() * 1.6, driftColor(seamR, x0 > 0 ? 2 : 0));
    });
    svgEl.setAttribute('viewBox', `0 0 390 ${height}`);
    svgEl.setAttribute('height', String(height));
    svgEl.innerHTML = s;
};

/* ───────── 스크롤 연출 ───────── */
const UPDATE = {
    a(ph, y) {
        ph.dock.classList.toggle('on', y > 760);
        if (REDUCE) return;
        const p = clamp(y / 820);
        // 가운데 층은 아치 쪽으로 다가가기만 한다(밀리지 않음). 그래야 첫 화면 아래 끝의 길 폭이 아래 굽잇길 목과 늘 맞는다
        ph.far.style.transform = `translate3d(0, ${f1(y * 0.38)}px, 0)`;
        ph.mid.style.transform = `scale(${(1 + 0.14 * p).toFixed(4)})`;
        ph.near.style.transform = `translate3d(0, ${f1(-y * 0.18)}px, 0)`;
        ph.text.style.transform = `translate3d(0, ${f1(y * 0.3)}px, 0)`;
        ph.text.style.opacity = (1 - prog(y, 0, 300)).toFixed(3);
    },
    b(ph, y) {
        const p = clamp(y / 640);
        if (REDUCE) {
            // 움직임 줄이기: 문 열림 · 확대 없이 온실 그림 다음에 바로 안(선반)이 이어진다
            ph.dock.classList.toggle('on', y > 760);
            return;
        }
        ph.dock.classList.toggle('on', p > 0.14);
        ph.cta.style.pointerEvents = p > 0.1 ? 'none' : '';
        const door = easeInOut(prog(p, 0.12, 0.5));
        const zoom = easeInOut(prog(p, 0.28, 0.82));
        ph.text.style.opacity = (1 - prog(p, 0, 0.22)).toFixed(3);
        ph.text.style.transform = `translate3d(0, ${f1(-36 * prog(p, 0, 0.22))}px, 0)`;
        ph.cta.style.opacity = (1 - prog(p, 0, 0.12)).toFixed(3);
        ph.doorL.style.transform = `scaleX(${(1 - 0.84 * door).toFixed(4)})`;
        ph.doorR.style.transform = `scaleX(${(1 - 0.84 * door).toFixed(4)})`;
        ph.scene.style.transform = `scale(${(1 + 1.25 * zoom).toFixed(4)})`;
        ph.inside.style.opacity = prog(p, 0.5, 0.78).toFixed(3);
        const room = prog(p, 0.74, 0.92);
        ph.room.style.opacity = room.toFixed(3);
        ph.room.classList.toggle('on', room > 0.5);
    },
    c(ph, y) {
        ph.dock.classList.toggle('on', y > 760);
        if (REDUCE) return;
        const p = clamp(y / 820);
        // 크게 키우면 지도 속 길 폭이 아래 길과 어긋나서 살짝만 다가간다
        ph.map.style.transform = `translate3d(0, ${f1(y * 0.18)}px, 0) scale(${(1 + 0.1 * easeOut(p)).toFixed(4)})`;
        ph.text.style.transform = `translate3d(0, ${f1(y * 0.3)}px, 0)`;
        ph.text.style.opacity = (1 - prog(y, 0, 300)).toFixed(3);
    },
};

/* ───────── 물 주기 ───────── */
const toast = (ph, text) => {
    clearTimeout(ph.toastTimer);
    ph.toast.textContent = text;
    ph.toast.classList.add('on');
    ph.toastTimer = setTimeout(() => ph.toast.classList.remove('on'), 2200);
};
const bounce = (el) => {
    if (REDUCE || !el) return;
    el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 420, easing: EASE });
};
const drops = (wrap) => {
    if (REDUCE) return;
    [-14, 0, 14].forEach((dx, i) => {
        const d = document.createElement('span');
        d.className = 'drop';
        d.style.left = `calc(50% + ${dx - 4}px)`;
        wrap.appendChild(d);
        d.animate([
            { transform: 'translateY(-18px)', opacity: 0 },
            { transform: 'translateY(0)', opacity: 1, offset: 0.35 },
            { transform: 'translateY(26px)', opacity: 0 },
        ], { duration: 620, delay: i * 70, easing: 'ease-out' }).finished.then(() => d.remove(), () => d.remove());
    });
};
const water = (ph, btn) => {
    const item = ph.state.open.find((p) => p.id === btn.dataset.id);
    const wrap = btn.querySelector('.plant-wrap');
    if (!item) {
        bounce(wrap.querySelector('svg'));
        toast(ph, '함께 기뻐해요.');
        return;
    }
    item.count += 1;
    const ground = ph.opt === 'b' ? 'pot' : 'soil';
    const tone = ph.opt === 'b' ? ph.state.open.indexOf(item) : 0;
    wrap.innerHTML = plant(stageOf(item.count), ground, tone);
    btn.querySelector('.c-meta').textContent = metaOf(item);
    btn.setAttribute('aria-label', `${item.title}. ${metaOf(item)}`);
    drops(wrap);
    bounce(wrap.querySelector('svg'));
    ph.state.prayed.add(item.id);
    const n = ph.state.prayed.size;
    ph.screen.querySelectorAll('.slot').forEach((slot, i) => slot.classList.toggle('on', i < n));
    const msg = ph.screen.querySelector('.today-msg');
    if (msg) msg.textContent = n >= 3 ? `오늘 ${n}분을 위해 기도했어요. 고마워요.` : '';
    toast(ph, '물을 줬어요. 함께 기도해요.');
};

/* ───────── 휴대폰 하나 꾸리기 ───────── */
const BUILD = { a: buildA, b: buildB, c: buildC };
const LABEL = { a: 'A안 정원 길 따라', b: 'B안 온실 문을 열면', c: 'C안 위에서 본 정원' };

const mount = (el) => {
    const opt = el.dataset.option;
    const state = { open: OPEN.map((p) => ({ ...p })), prayed: new Set() };
    el.innerHTML = `<div class="screen" tabindex="0" aria-label="${LABEL[opt]} 휴대폰 화면">${BUILD[opt](state)}</div>
      <div class="dock"><button type="button" class="btn btn-secondary" data-cta>내 기도</button><button type="button" class="btn btn-primary" data-cta>기도 부탁하기</button></div>
      <div class="ptoast" role="status" aria-live="polite"></div>`;
    const screen = el.querySelector('.screen');
    const ph = {
        opt,
        state,
        screen,
        dock: el.querySelector('.dock'),
        toast: el.querySelector('.ptoast'),
        text: screen.querySelector('[data-text]'),
        cta: screen.querySelector('[data-cta-box]'),
        far: screen.querySelector('.l-far'),
        mid: screen.querySelector('.l-mid'),
        near: screen.querySelector('.l-near'),
        map: screen.querySelector('.l-map'),
        scene: screen.querySelector('.b-scene'),
        doorL: screen.querySelector('.door-l'),
        doorR: screen.querySelector('.door-r'),
        inside: screen.querySelector('[data-inside]'),
        room: screen.querySelector('.b-room'),
    };
    el.ph = ph;
    let ticking = false;
    screen.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            ticking = false;
            UPDATE[opt](ph, screen.scrollTop);
        });
    }, { passive: true });
    UPDATE[opt](ph, 0);
    const draw = () => {
        if (opt === 'a') drawWalk(ph);
        if (opt === 'c') drawBeds(ph);
    };
    draw();
    document.fonts.ready.then(draw);
};

const phones = [...document.querySelectorAll('.phone')];
phones.forEach((el) => {
    el.addEventListener('click', (e) => {
        const ph = el.ph;
        const prayer = e.target.closest('.pbtn');
        if (prayer) {
            water(ph, prayer);
            return;
        }
        if (e.target.closest('[data-cta]')) toast(ph, '시안이라 여기서는 열리지 않아요.');
    });
    mount(el);
});
document.querySelector('[data-reset]').addEventListener('click', () => phones.forEach(mount));
