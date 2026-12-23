import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatDay } from '../../../lib/prayers';
import { MEETING, who } from '../../../lib/prayerTeam';
import s from './PrayerTeam.module.css';

// '종이로 뽑기' (화요 기도회 순서지를 A4 로). 시안 prototypes/prayer-team-options C안 맨 아래 종이와 같은 모양.
// 화면 밖에 한 줄로 그려 각 덩어리 높이를 잰 뒤 A4 쪽으로 나눈다: 둘째 장부터 '이어서' 줄, 모든 장에 쪽 번호,
// 갈래 제목만 쪽 끝에 홀로 남지 않게. 인쇄할 때는 이 종이들만 나온다 (이 화면이 열려 있는 동안만 쓰는 인쇄 규칙).
const PRINT_RULES = `
@page { size: A4; margin: 0; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  body > *:not([data-prayer-print]) { display: none !important; }
}`;
// 화면과 종이의 글자 그리기가 조금 달라도 넘치지 않게 남겨 두는 높이 (px)
const SLACK = 16;

const Item = ({ p }) => (
    <div className={s.pitem}>
        <span className={s.box} aria-hidden="true" />
        <div>
            <p className={s.pitemTitle}><b>{p.title}</b> <span className={s.pitemWho}>· {who(p)}</span></p>
            <p className={s.pitemText}>{p.status === 'answered' ? (p.pendingNote || p.answerNote) : p.text}</p>
        </div>
    </div>
);

const MeetingPaper = ({ meeting, lists }) => {
    const label = `화요 중보기도회 · ${formatDay(meeting)}`;
    const blocks = useMemo(() => {
        const out = [{
            key: 'head',
            kind: 'head',
            node: (
                <header className={s.paperHead}>
                    <p className={s.paperSmall}>신탄진침례교회 중보기도팀</p>
                    <h1 className={s.paperTitle}>{label}</h1>
                    <p className={s.paperSmall}>{MEETING.time} · {MEETING.place}</p>
                </header>
            ),
        }];
        [['처음 기도해요', lists.fresh], ['계속 기도해요', lists.keep], ['감사해요', lists.thanks]].forEach(([title, items]) => {
            if (!items.length) return;
            out.push({ key: `h-${title}`, kind: 'sec', node: <h2 className={s.paperSec}>{title} ({items.length})</h2> });
            items.forEach((p) => out.push({ key: p.id, kind: 'item', node: <Item p={p} /> }));
        });
        if (out.length === 1) {
            out.push({ key: 'none', kind: 'item', node: <p className={s.pitemText}>이번 기도회에 함께 기도할 기도 제목이 아직 없어요.</p> });
        }
        out.push({
            key: 'foot',
            kind: 'foot',
            node: <p className={s.paperFoot}>부탁하신 분들의 마음이 담긴 종이예요. 기도회가 끝나면 모아서 파쇄해 주세요.</p>,
        });
        return out;
    }, [label, lists]);

    const measureRef = useRef(null);
    const pageRef = useRef(null);
    const contRef = useRef(null);
    // 쪽마다 들어갈 덩어리 번호와, 그때 잰 덩어리들. 기도가 바뀌어 덩어리가 달라지면 다시 잴 때까지 한 장에 모두
    // (지운 기도의 번호가 남아 있으면 안 되니까. 다시 재는 일은 화면에 그리기 전에 끝난다)
    const [pages, setPages] = useState(null);

    useLayoutEffect(() => {
        let alive = true;
        const measure = () => {
            const col = measureRef.current;
            const page = pageRef.current;
            if (!alive || !col || !page) return;
            const style = getComputedStyle(page);
            const room = page.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - SLACK;
            if (room <= 0) return; // 인쇄하는 동안에는 재는 곳이 빠져 있다: 화면에서 잰 대로 둔다
            const contH = contRef.current?.getBoundingClientRect().height || 0;
            const heights = [...col.children].map((node) => node.getBoundingClientRect().height);
            const out = [];
            let cur = [];
            let used = 0;
            heights.forEach((h, i) => {
                const limit = out.length ? room - contH : room;
                if (cur.length && used + h > limit) {
                    // 갈래 제목만 쪽 끝에 홀로 남지 않게 다음 쪽으로 함께 넘긴다
                    const carry = blocks[cur[cur.length - 1]].kind === 'sec' ? [cur.pop()] : [];
                    out.push(cur);
                    cur = carry;
                    used = carry.reduce((sum, n) => sum + heights[n], 0);
                }
                cur.push(i);
                used += h;
            });
            out.push(cur);
            setPages({ blocks, list: out });
        };
        measure();
        // 글꼴이 늦게 오면 줄 수가 달라지니 다 온 뒤에 한 번 더
        document.fonts?.ready.then(measure);
        document.fonts?.addEventListener?.('loadingdone', measure);
        return () => {
            alive = false;
            document.fonts?.removeEventListener?.('loadingdone', measure);
        };
    }, [blocks]);

    const shown = pages?.blocks === blocks ? pages.list : [blocks.map((_, i) => i)];
    return createPortal(
        <div className={s.print} data-prayer-print="" aria-hidden="true">
            <style>{PRINT_RULES}</style>
            {/* 재는 곳: 한 줄로 늘어놓은 덩어리 · 빈 A4 한 장 · '이어서' 줄 (인쇄할 때는 빠진다) */}
            <div className={s.paperMeasure}>
                <div ref={measureRef}>
                    {blocks.map((b) => <div key={b.key} className={s.block}>{b.node}</div>)}
                </div>
                <div className={s.block} ref={contRef}><p className={s.paperCont}>{label} · 이어서</p></div>
                <div className={s.paper} ref={pageRef} />
            </div>
            {shown.map((idx, n) => (
                <section key={n} className={s.paper}>
                    {n > 0 && <div className={s.block}><p className={s.paperCont}>{label} · 이어서</p></div>}
                    {idx.map((i) => <div key={blocks[i].key} className={s.block}>{blocks[i].node}</div>)}
                    <p className={s.pno}>{n + 1} / {shown.length}</p>
                </section>
            ))}
        </div>,
        document.body,
    );
};

export default MeetingPaper;
