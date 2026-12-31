import React, { useState } from 'react';
import { ISLAND, SAMPLE } from '../../../content/prayer';
import { STILL } from './assets';
import { BRIDGE, GOAL, isPending, isSample, isThanks, metaOf, planksOf } from './rules';
import s from './Island.module.css';

// 섬 화면 여러 곳에서 함께 쓰는 작은 조각: 발자국 · 찬양 · 닫기 그림, 다리 칸 막대, 이름표 속, 3D 를 받는 동안의 그림.

export const PawIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
        <ellipse cx="12" cy="16.2" rx="5.1" ry="4.3" />
        <ellipse cx="5.2" cy="10.9" rx="2" ry="2.6" transform="rotate(-18 5.2 10.9)" />
        <ellipse cx="9.6" cy="7.2" rx="2.05" ry="2.75" transform="rotate(-6 9.6 7.2)" />
        <ellipse cx="14.4" cy="7.2" rx="2.05" ry="2.75" transform="rotate(6 14.4 7.2)" />
        <ellipse cx="18.8" cy="10.9" rx="2" ry="2.6" transform="rotate(18 18.8 10.9)" />
    </svg>
);

export const NoteIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M9 17.6V6.6l10-2.2v11" />
        <circle cx="6.5" cy="17.6" r="2.5" />
        <circle cx="16.5" cy="15.4" r="2.5" />
    </svg>
);

// 찬양이 흐르는 동안 오르내리는 작은 막대
export const Beat = () => <span className={s.beat} aria-hidden="true"><i /><i /><i /></span>;

export const XIcon = () => (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
        <path d="M5 5l10 10M15 5L5 15" />
    </svg>
);

// 오늘 걸은 섬: 발자국 다섯 개 (점수가 아니라, 다섯이면 충분하다는 표시)
export const Paws = ({ count }) => (
    <span className={s.paws} aria-hidden="true">
        {Array.from({ length: GOAL }, (_, i) => (
            <span key={i} className={s.pawStep} data-on={i < count ? '' : undefined}><PawIcon /></span>
        ))}
    </span>
);

// 다리 열두 칸 가운데 놓인 칸
export const Bar = ({ planks }) => (
    <span className={s.bar} aria-hidden="true">
        {Array.from({ length: BRIDGE }, (_, i) => <i key={i} data-on={i < planks ? '' : undefined} />)}
    </span>
);

// 이름표 속: 제목 + 놓인 칸 막대 (다리가 이어졌거나 감사 편지가 온 섬은 짧은 말). 오늘 기도한 섬에는 발자국.
// hint: 처음 온 분께, 누르면 편지가 열린다는 말 (화면 낭독기는 이미 단추라고 읽어 준다)
export const TagFace = ({ item, hint }) => {
    const bar = !isThanks(item) && !isPending(item) && planksOf(item) < BRIDGE;
    return (
        <>
            {item.mine && <span className={s.tagMine}>내 기도</span>}
            {isSample(item) && <span className={s.tagSample}>{SAMPLE.who}</span>}
            <span className={s.tagTitle}>{item.title}</span>
            {bar ? <Bar planks={planksOf(item)} /> : <span className={s.tagMeta} data-joy={isThanks(item) ? '' : undefined}>{metaOf(item)}</span>}
            {hint && <span className={s.tagHint} data-hint="">{ISLAND.tagHint}</span>}
            <span className={s.tagPaw}><PawIcon /></span>
        </>
    );
};

// 3D 를 받는 동안 그 자리에 먼저 놓는 섬 그림. box 는 frame.js 의 stillBox 가 3D 카메라와 같은 셈으로 정해서, 3D 가 그 위로 떠도 섬이 움직이지 않는다.
// 기도 섬은 날마다 달라서 그림에 없다 (하늘 마을과 길까지만)
export const Still = ({ box, evening }) => {
    const [seen, setSeen] = useState(false);
    return (
        <img
            className={s.still}
            data-on={seen ? '' : undefined}
            src={STILL[box.wide ? 'wide' : 'tall'][evening ? 'eve' : 'day']}
            style={{ left: box.left, top: box.top, width: box.width }}
            alt=""
            fetchPriority="high"
            onLoad={() => setSeen(true)}
        />
    );
};
