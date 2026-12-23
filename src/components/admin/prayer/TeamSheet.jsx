import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import useMediaQuery from '../../../hooks/useMediaQuery';
import s from './PrayerTeam.module.css';

// 중보기도팀 화면의 팝업 한 개 (확인할 기도 · 기도 자세히 · 기도 제목 추가하기).
// 휴대폰: 아래에서 올라오는 시트 (열기 320ms · 닫기 220ms). 컴퓨터: 화면 가운데 창 (200ms, 0.97배에서 커지며).
// 안의 카드가 바뀌면(viewKey) 앞 카드는 왼쪽으로 160ms 나가고 새 카드가 오른쪽에서 240ms 들어온다.
// 움직임 줄이기: 미끄러지지 않고 나타나기만 한다.
// 열려 있는 동안: 뒤 화면 스크롤을 멈추고, Tab은 시트 안에서만 돌고, Esc로 닫는다. 닫으면 연 단추로 초점이 돌아간다.
const EASE = [0.16, 1, 0.3, 1];
const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

const TeamSheet = ({ open, title, viewKey, onClose, onExited, children }) => {
    const reduce = useReducedMotion();
    const isPhone = useMediaQuery('(max-width: 767px)');
    const titleId = useId();
    const sheetRef = useRef(null);
    const backRef = useRef(null);

    // 뒤 화면 멈추기 · 닫으면 연 단추로 초점 돌려주기
    useEffect(() => {
        if (!open) return undefined;
        backRef.current = document.activeElement;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.lenis?.stop();
        return () => {
            document.body.style.overflow = prev;
            window.lenis?.start();
            const back = backRef.current;
            if (back?.isConnected) back.focus({ preventScroll: true });
        };
    }, [open]);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    // 처음 열면 시트로 초점 (화면 읽기 프로그램이 제목부터 읽도록)
    useEffect(() => {
        if (open) sheetRef.current?.focus({ preventScroll: true });
    }, [open]);

    // 앞 카드가 다 나간 뒤: 맨 위로 올리고, 누른 단추가 사라졌으면 초점을 시트로
    const afterSwap = () => {
        const sheet = sheetRef.current;
        if (!sheet) return;
        sheet.scrollTop = 0;
        if (!sheet.contains(document.activeElement)) sheet.focus({ preventScroll: true });
    };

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
            animate: { transform: 'translateY(0%)', transition: { duration: 0.32, ease: EASE } },
            exit: { transform: 'translateY(100%)', transition: { duration: 0.22, ease: EASE } },
        };
    } else {
        motionProps = {
            initial: { opacity: 0, transform: 'scale(0.97)' },
            animate: { opacity: 1, transform: 'scale(1)', transition: { duration: 0.2, ease: EASE } },
            exit: { opacity: 0, transform: 'scale(0.97)', transition: { duration: 0.16, ease: EASE } },
        };
    }

    const swap = reduce
        ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.2 } }, exit: { opacity: 0, transition: { duration: 0.12 } } }
        : {
            initial: { opacity: 0, transform: 'translateX(16px)' },
            animate: { opacity: 1, transform: 'translateX(0px)', transition: { duration: 0.24, ease: EASE } },
            exit: { opacity: 0, transform: 'translateX(-16px)', transition: { duration: 0.16, ease: EASE } },
        };

    return createPortal(
        <AnimatePresence onExitComplete={onExited}>
            {open && (
                <motion.div key="team-sheet" className={s.layer} onKeyDown={trapTab}>
                    <motion.div
                        className={s.scrim}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.2 } }}
                        exit={{ opacity: 0, transition: { duration: 0.2 } }}
                        onClick={onClose}
                        aria-hidden="true"
                    />
                    <motion.div
                        ref={sheetRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                        tabIndex={-1}
                        className={`${s.sheet} ${isPhone ? s.sheetPhone : s.sheetDesk}`}
                        data-lenis-prevent
                        {...motionProps}
                    >
                        {isPhone && <div className={s.grab} aria-hidden="true" />}
                        <div className={s.sheetTop}>
                            <h2 id={titleId} className={s.sheetTitle}>{title}</h2>
                            <button type="button" className={s.iconBtn} aria-label="닫기" onClick={onClose}>
                                <span className={`material-symbols-outlined ${s.ic}`} aria-hidden="true" translate="no">close</span>
                            </button>
                        </div>
                        <div className={s.sheetBody}>
                            <AnimatePresence mode="wait" initial={false} onExitComplete={afterSwap}>
                                <motion.div key={viewKey} {...swap}>
                                    {children}
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body,
    );
};

export default TeamSheet;
