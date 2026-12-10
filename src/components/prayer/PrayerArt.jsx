import React from 'react';

// 기도 정원 그림 (새가족 페이지 그림처럼: 둥근 면, 선 없음, 옅은 그라데이션, 거친 입자). 시안 prototypes/prayer-options A안.
// 그라데이션·입자 필터는 페이지에 한 번만 두고(PrayerArtDefs) 화분마다 id로 불러 쓴다.
// 그림 속 색(화분·잎·흙·물뿌리개)은 그림의 일부라 여기 둔다. 화면 글자·바탕 색은 index.css 토큰을 쓴다.

export const PrayerArtDefs = () => (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="pr-coral" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f9b4a0" />
                <stop offset="1" stopColor="#ea8165" />
            </linearGradient>
            <linearGradient id="pr-sky" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#b6daf3" />
                <stop offset="1" stopColor="#74ade0" />
            </linearGradient>
            <linearGradient id="pr-butter" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f9e0a1" />
                <stop offset="1" stopColor="#e9bb5b" />
            </linearGradient>
            <linearGradient id="pr-leaf" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#acd8a0" />
                <stop offset="1" stopColor="#67a870" />
            </linearGradient>
            <filter id="pr-grain" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
                <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.25  0 0 0 0 0.16  0 0 0 -2.2 1.32" result="s" />
                <feComposite in="s" in2="SourceAlpha" operator="in" result="si" />
                <feComponentTransfer in="si" result="ss">
                    <feFuncA type="linear" slope="0.16" />
                </feComponentTransfer>
                <feMerge>
                    <feMergeNode in="SourceGraphic" />
                    <feMergeNode in="ss" />
                </feMerge>
            </filter>
        </defs>
    </svg>
);

const TONES = [
    { grad: 'pr-coral', rim: '#f8b9a5' },
    { grad: 'pr-sky', rim: '#c6e2f6' },
    { grad: 'pr-butter', rim: '#fae3ad' },
];

// 자라는 부분은 흙 한가운데(60, 88)를 기준으로 커졌다 돌아온다. 꽃은 꽃 아래를 기준으로 핀다
const GROWTH_STYLE = { transformBox: 'view-box', transformOrigin: '60px 88px' };
const TULIP_STYLE = { transformBox: 'fill-box', transformOrigin: '50% 100%' };

const LEAF = 'M0 0C4 -8 15 -10 23 -3C15 3 6 4 0 0Z';
const Leaf = ({ y, s, rot, flip }) => (
    <path d={LEAF} fill="url(#pr-leaf)" transform={`translate(60 ${y})${flip ? ' scale(-1 1)' : ''} rotate(${rot}) scale(${s})`} />
);
const Pair = ({ y, s, rot }) => (
    <>
        <Leaf y={y} s={s} rot={rot} />
        <Leaf y={y} s={s} rot={rot} flip />
    </>
);

const Tulip = () => (
    <>
        <path d="M0 4C-4.5 4 -10.5 .8 -11 -6.2C-11.4 -11.5 -9.4 -16 -7 -18.2C-5 -13.4 -2.6 -12.2 0 -16.4C2.6 -12.2 5 -13.4 7 -18.2C9.4 -16 11.4 -11.5 11 -6.2C10.5 .8 4.5 4 0 4Z" fill="url(#pr-coral)" />
        <path d="M0 -16.4C-2.2 -12 -3 -6.6 0 1.4C3 -6.6 2.2 -12 0 -16.4Z" fill="#fccab9" opacity=".9" />
    </>
);

const STEM_TOP = { 1: 66, 2: 52, 3: 40, 4: 30, 5: 31 };

// 0 씨앗 · 1 새싹 · 2 잎 · 3 무성 · 4 꽃봉오리 · 5 꽃 (-1 은 빈 화분)
const Growth = ({ stage }) => {
    if (stage < 0) return null;
    if (stage === 0) {
        return (
            <>
                <ellipse cx="60" cy="86.5" rx="6.5" ry="4.2" fill="#b98563" />
                <path d="M60 83.5c0-4 1.6-6.6 4.6-7.6" stroke="#7db679" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            </>
        );
    }
    const top = STEM_TOP[stage];
    return (
        <>
            <path d={`M60 88C60 ${top + 18} 59 ${top + 8} 60 ${top}`} stroke="#6aab73" strokeWidth="3.2" fill="none" strokeLinecap="round" />
            {stage === 1 && <Pair y={68} s={0.62} rot={-35} />}
            {stage === 2 && (
                <>
                    <Pair y={72} s={0.72} rot={-15} />
                    <Pair y={55} s={0.6} rot={-35} />
                </>
            )}
            {stage === 3 && (
                <>
                    <Pair y={76} s={0.8} rot={-10} />
                    <Pair y={60} s={0.72} rot={-20} />
                    <Pair y={44} s={0.58} rot={-38} />
                </>
            )}
            {stage >= 4 && (
                <>
                    <Pair y={78} s={0.86} rot={-8} />
                    <Pair y={64} s={0.8} rot={-16} />
                    <Pair y={50} s={0.7} rot={-26} />
                    <Pair y={38} s={0.52} rot={-40} />
                </>
            )}
            {stage === 4 && (
                <>
                    <path d="M60 17C55.6 22 55 28.5 60 32.5C65 28.5 64.4 22 60 17Z" fill="url(#pr-leaf)" />
                    <path d="M60 17C58.4 19.2 58 21.4 60 23.6C62 21.4 61.6 19.2 60 17Z" fill="#f4a58d" />
                </>
            )}
            {stage === 5 && (
                <g transform="translate(60 27)">
                    <g data-tulip="" style={TULIP_STYLE}>
                        <Tulip />
                    </g>
                </g>
            )}
        </>
    );
};

// 화분 하나. 물 주기 연출은 data-soil(흙) · data-growth(자라는 부분)를 찾아 움직인다
export const Plant = ({ stage, tone = 0, className, ref }) => {
    const t = TONES[tone % TONES.length];
    return (
        <svg ref={ref} className={className} viewBox="0 0 120 132" aria-hidden="true" focusable="false">
            <g filter="url(#pr-grain)">
                <ellipse cx="60" cy="128.6" rx="30" ry="3" fill="#5a3a20" opacity=".1" />
                <path d="M31 92h58l-5.4 30.6a6 6 0 0 1-5.9 4.9H42.3a6 6 0 0 1-5.9-4.9Z" fill={`url(#${t.grad})`} />
                <rect x="27" y="84" width="66" height="12" rx="6" fill={t.rim} />
                <ellipse data-soil="" cx="60" cy="88" rx="27" ry="3.2" fill="#8a5b43" />
                <g data-growth="" style={GROWTH_STYLE}>
                    <Growth stage={stage} />
                </g>
            </g>
        </svg>
    );
};

export const WateringCan = () => (
    <svg viewBox="0 0 110 80" aria-hidden="true" focusable="false">
        <g filter="url(#pr-grain)">
            <path d="M47 54L18 31" stroke="#6ba5d8" strokeWidth="7" strokeLinecap="round" />
            <rect x="6" y="22" width="17" height="12" rx="4" fill="#5d97cc" transform="rotate(-38 14.5 28)" />
            <path d="M89 35c14 0 14 26 0 26" stroke="#6ba5d8" strokeWidth="6" fill="none" strokeLinecap="round" />
            <rect x="42" y="28" width="49" height="41" rx="11" fill="url(#pr-sky)" />
            <rect x="50" y="22" width="31" height="9" rx="4.5" fill="#c6e2f6" />
        </g>
    </svg>
);

export const PeopleIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="8.5" cy="7.6" r="3.3" fill="#37ABEA" />
        <path d="M2.6 19.4c.5-3.9 3-6.1 5.9-6.1s5.4 2.2 5.9 6.1Z" fill="#37ABEA" />
        <circle cx="16.4" cy="8.8" r="2.7" fill="#9ACDEF" />
        <path d="M14.2 14.1a5 5 0 0 1 2.2-.5c2.5 0 4.6 1.9 5 5.8h-6.1Z" fill="#9ACDEF" />
    </svg>
);

export const DropIcon = () => (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M8 1.8C10.4 5.1 12.4 7.5 12.4 10a4.4 4.4 0 0 1-8.8 0C3.6 7.5 5.6 5.1 8 1.8Z" fill="currentColor" />
    </svg>
);

export const CheckIcon = () => (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path d="M4.5 10.5l3.5 3.5 7.5-8" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export const CloseIcon = () => (
    <svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <path d="M13 13l10 10M23 13L13 23" />
    </svg>
);
