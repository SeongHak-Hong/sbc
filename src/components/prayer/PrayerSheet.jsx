import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import useMediaQuery from '../../hooks/useMediaQuery';
import { CloseIcon } from './PrayerArt';
import ui from './PrayerUI.module.css';

// 기도 정원의 팝업 한 개. 기도 보기 · 부탁하기 · 내 기도 · 열쇠 화면이 이 안에서 바뀐다 (viewKey).
// 휴대폰: 아래에서 올라오는 시트 (열기 360ms · 닫기 240ms). 데스크톱: 화면 가운데 카드.
// 움직임 줄이기: 미끄러지지 않고 나타나기만 한다.
// 열려 있는 동안: 뒤 화면 스크롤을 멈추고(Lenis 포함), Tab은 시트 안에서만 돌고, Esc로 닫는다.
const EASE = [0.16, 1, 0.3, 1];
const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

const PrayerSheet = ({ open, labelledBy, viewKey, onClose, onExited, children }) => {
    const reduce = useReducedMotion();
    const isPhone = useMediaQuery('(max-width: 767px)');
    const sheetRef = useRef(null);
    const scrollerRef = useRef(null);

    // 뒤 화면 멈추기
    useEffect(() => {
        if (!open) return undefined;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.lenis?.stop();
        return () => {
            document.body.style.overflow = prev;
            window.lenis?.start();
        };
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

    const trapTab = (e) => {
        if (e.key !== 'Tab' || !sheetRef.current) return;
        const nodes = [...sheetRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === sheetRef.current)) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && active === last) {
            e.preventDefault();
            first.focus();
        }
    };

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
                <motion.div key="prayer-sheet" className={ui.layer} onKeyDown={trapTab}>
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
                        onClick={(e) => {
                            if (e.target === e.currentTarget) onClose();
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
