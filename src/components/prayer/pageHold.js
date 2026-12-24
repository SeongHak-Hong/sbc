import { useEffect, useRef } from 'react';

// 중보기도 페이지의 창(시트 · 섬의 편지)이 함께 쓰는 것: 뒤 화면 잡아 두기, 초점 가두기, 자리로 바로 가기, 두 번 누름 흘려보내기.

// 창이 열려 있는 동안 뒤 화면이 따라 움직이지 않게 한다 (Lenis 포함). 여러 창이 겹쳐도 마지막 창이 닫힐 때 풀린다.
// 스크롤 막대가 있던 자리는 비워 둬서(scrollbar-gutter) PC에서 화면이 옆으로 밀리지 않는다
let held = 0;
let before = null;
export const lockPage = () => {
    const { style } = document.documentElement;
    if (held === 0) {
        before = { overflow: style.overflow, gutter: style.scrollbarGutter };
        if (window.innerWidth > document.documentElement.clientWidth) style.scrollbarGutter = 'stable';
        style.overflow = 'hidden';
        window.lenis?.stop();
    }
    held += 1;
    let mine = true;
    return () => {
        if (!mine) return;
        mine = false;
        held -= 1;
        if (held > 0) return;
        style.overflow = before.overflow;
        style.scrollbarGutter = before.gutter;
        window.lenis?.start();
    };
};

// 페이지의 그 높이로 바로 간다 (Lenis 가 아직 예전 길이를 알고 있을 수 있어 먼저 다시 재게 한다)
export const jumpPage = (y) => {
    const top = Math.max(0, Math.round(y));
    if (window.lenis) {
        window.lenis.resize();
        window.lenis.scrollTo(top, { immediate: true, force: true });
    } else {
        window.scrollTo({ top, behavior: 'instant' });
    }
};

const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

// Tab 이 창(box) 안에서만 돈다
export const trapTab = (e, box) => {
    if (e.key !== 'Tab' || !box) return;
    const nodes = [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    // 제목처럼 Tab 으로는 가지 않는 자리에 초점이 있어도 안에서 돈다
    const outside = !nodes.includes(active);
    if (e.shiftKey && (active === first || (outside && !nodes.some((el) => active.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)))) {
        e.preventDefault();
        last.focus();
    } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
    }
};

// 같은 자리를 두 번 누르는 습관이 있어도 괜찮게: 버튼들이 막 바뀐 뒤(what 이 바뀐 뒤) 이만큼(ms)은 누름을 흘려보낸다.
// 열린 칸이 도로 닫히거나, 아직 읽지 않은 버튼(마무리하기 · 지우기)이 눌리지 않는다. 버튼들을 감싼 칸의 onClickCapture 에 건다
export const TWICE = 600;
export const useHoldFirst = (what) => {
    const since = useRef(0);
    useEffect(() => {
        since.current = performance.now();
    }, [what]);
    return (e) => {
        if (performance.now() - since.current < TWICE) e.stopPropagation();
    };
};
