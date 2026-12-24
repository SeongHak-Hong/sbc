import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import useMediaQuery from '../../hooks/useMediaQuery';
import { lockPage, trapTab, TWICE } from './pageHold';
import { CloseIcon } from './PrayerArt';
import ui from './PrayerUI.module.css';

// 기도 섬의 팝업 한 개. 내가 부탁한 기도 · 부탁하기 · 내 기도 · 열쇠 화면이 이 안에서 바뀐다 (viewKey).
// 휴대폰: 아래에서 올라오는 시트 (열기 360ms · 닫기 240ms). 데스크톱: 화면 가운데 카드.
// 움직임 줄이기: 미끄러지지 않고 나타나기만 한다.
// 열려 있는 동안: 뒤 화면 스크롤을 멈추고(Lenis 포함), Tab은 시트 안에서만 돌고, Esc로 닫는다.
const EASE = [0.16, 1, 0.3, 1];

const PrayerSheet = ({ open, labelledBy, viewKey, onClose, onExited, children }) => {
    const reduce = useReducedMotion();
    const isPhone = useMediaQuery('(max-width: 767px)');
    const sheetRef = useRef(null);
    const scrollerRef = useRef(null);
    const touched = useRef(0); // 시트가 열리거나 시트 안을 누른 때
    const fromDim = useRef(false); // 누르기 시작한 곳이 시트 밖인지

    // 뒤 화면 멈추기
    useEffect(() => (open ? lockPage() : undefined), [open]);
    useEffect(() => {
        if (open) touched.current = performance.now();
    }, [open]);

    // Esc로 닫기 (딤을 눌러 초점이 바깥에 있어도)
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    // 화면이 바뀌면 맨 위부터, 초점은 시트로 (화면이 스스로 초점을 옮긴 경우는 그대로)
    useLayoutEffect(() => {
        if (!open) return;
        if (sheetRef.current) sheetRef.current.scrollTop = 0;
        if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
    }, [open, viewKey]);

    useEffect(() => {
        if (!open) return;
        const sheet = sheetRef.current;
        if (sheet && !sheet.contains(document.activeElement)) sheet.focus({ preventScroll: true });
    }, [open, viewKey]);

    let motionProps;
    if (reduce) {
        motionProps = {
            initial: { opacity: 0 },
            animate: { opacity: 1, transition: { duration: 0.2 } },
            exit: { opacity: 0, transition: { duration: 0.16 } },
        };
    } else if (isPhone) {
        motionProps = {
            initial: { transform: 'translateY(100%)' },
            animate: { transform: 'translateY(0%)', transition: { duration: 0.36, ease: EASE } },
            exit: { transform: 'translateY(100%)', transition: { duration: 0.24, ease: EASE } },
        };
    } else {
        motionProps = {
            initial: { opacity: 0, transform: 'translateY(24px)' },
            animate: { opacity: 1, transform: 'translateY(0px)', transition: { duration: 0.36, ease: EASE } },
            exit: { opacity: 0, transform: 'translateY(16px)', transition: { duration: 0.24, ease: EASE } },
        };
    }

    return createPortal(
        <AnimatePresence onExitComplete={onExited}>
            {open && (
                <motion.div key="prayer-sheet" className={ui.layer} onKeyDown={(e) => trapTab(e, sheetRef.current)}>
                    <motion.div
                        className={ui.dim}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.24 } }}
                        exit={{ opacity: 0, transition: { duration: 0.24 } }}
                        aria-hidden="true"
                    />
                    <div
                        ref={scrollerRef}
                        className={ui.scroller}
                        data-lenis-prevent
                        onPointerDown={(e) => {
                            fromDim.current = e.target === e.currentTarget;
                        }}
                        onClick={(e) => {
                            // 시트 밖을 누르면 닫는다. 적은 글을 끌어서 고르다 밖에서 뗐거나, 버튼을 두 번 누르는 사이
                            // 시트가 열리거나 줄어서 밖에 닿은 것이면 그대로 둔다
                            const outside = e.target === e.currentTarget && fromDim.current;
                            if (outside && performance.now() - touched.current > TWICE) onClose();
                        }}
                    >
                        <motion.div
                            ref={sheetRef}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby={labelledBy}
                            tabIndex={-1}
                            className={ui.sheet}
                            data-lenis-prevent
                            onClickCapture={() => {
                                touched.current = performance.now();
                            }}
                            {...motionProps}
                        >
                            <div className={ui.closeWrap}>
                                <button type="button" className={ui.close} aria-label="닫기" onClick={onClose}>
                                    <span className={ui.closeIcon}><CloseIcon /></span>
                                </button>
                            </div>
                            {/* 화면이 바뀔 때 새 내용만 살짝 떠오르며 나타난다 */}
                            <motion.div
                                key={viewKey}
                                initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(8px)' }}
                                animate={reduce ? { opacity: 1 } : { opacity: 1, transform: 'translateY(0px)' }}
                                transition={{ duration: 0.24, ease: EASE }}
                            >
                                {children}
                            </motion.div>
                        </motion.div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body,
    );
};

export default PrayerSheet;
