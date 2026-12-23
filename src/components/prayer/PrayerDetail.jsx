import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CHEERS, LIMITS } from '../../content/prayer';
import { cheerTotal, formatDay, isExpired, stageOf, toneOf } from '../../lib/prayers';
import { CheckIcon, PeopleIcon, Plant, WateringCan } from './PrayerArt';
import { CrisisBox } from './PrayerForm';
import ui from './PrayerUI.module.css';

// 기도 한 개 보기 (시트 안). 시안 A안의 '물 주며 기도했어요':
// 물뿌리개가 기울고 → 물방울 셋 → 흙이 젖고 → 한 단계 자란다. 1초 안에 끝나고, 가만히 있을 때 흔들리는 연출은 없다.
// 움직임 줄이기: 크기·위치 변화 없이 자란 모습이 옅게 나타나기만 한다.
// 부탁한 분(내 기도 열쇠가 있는 기기)에게는 기도 버튼 대신 감사 편지 보내기 · 고치기 · 기간 늘리기 · 마무리하기 · 지우기가 보인다.
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const TILT = [
    { opacity: 0, transform: 'translate(18px, -10px) rotate(0deg)' },
    { opacity: 1, transform: 'translate(0px, 0px) rotate(-28deg)' },
];
const DROPS = [14, 22, 30];
const popGrowth = (svg) => svg?.querySelector('[data-growth]')?.animate(
    [{ transform: 'scale(.93)' }, { transform: 'scale(1.04)', offset: 0.55 }, { transform: 'scale(1)' }],
    { duration: 440, easing: EASE },
);
const bloom = (svg, delay = 0) => svg?.querySelector('[data-tulip]')?.animate(
    [{ opacity: 0, transform: 'scale(.55)' }, { opacity: 1, transform: 'scale(1.08)', offset: 0.6 }, { transform: 'scale(1)' }],
    { duration: 420, delay, easing: EASE, fill: 'backwards' },
);
// 그림 윗부분이 시트(또는 화면) 위로 밀려 올라가 있는지
const artOutOfView = (art) => {
    const dialog = art?.closest('[role="dialog"]');
    if (!art || !dialog) return false;
    return art.getBoundingClientRect().top < Math.max(0, dialog.getBoundingClientRect().top) - 1;
};
const appear = (reduce, delay = 0) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(6px)' },
    animate: reduce ? { opacity: 1 } : { opacity: 1, transform: 'translateY(0px)' },
    transition: { duration: 0.26, delay, ease: [0.16, 1, 0.3, 1] },
});

const TeamLine = ({ item }) => (
    <div className={ui.team}>
        <PeopleIcon />
        <p>
            {item.teamPrayedAt
                ? `${formatDay(item.teamPrayedAt)} 화요 중보기도회에서 함께 기도했어요`
                : '다음 화요일 중보기도회에서 함께 기도해요'}
        </p>
    </div>
);

const Cheers = ({ item, sentIndex, onCheer }) => {
    const titleId = useId();
    return (
        <div className={ui.cheers}>
            <p className={ui.cheersTitle} id={titleId}>마음 한마디 보내기</p>
            <div className={ui.chips} role="group" aria-labelledby={titleId}>
                {CHEERS.map((text, i) => {
                    const sent = sentIndex === i;
                    return (
                        <button
                            key={text}
                            type="button"
                            className={ui.chip}
                            aria-pressed={sent}
                            disabled={sentIndex != null && !sent}
                            onClick={() => {
                                if (sentIndex == null) onCheer(item.id, i);
                            }}
                        >
                            {sent && <CheckIcon />}
                            {text}
                        </button>
                    );
                })}
            </div>
            <p className={ui.cheersNote}>부탁한 분께 전해져요. 지금까지 {cheerTotal(item)}개가 모였어요.</p>
        </div>
    );
};

const OwnerActions = ({ item, busy, fromMine, onEdit, onAnswer, onExtend, onClosePrayer, onDelete, onBackToMine }) => {
    const reduce = useReducedMotion();
    const [mode, setMode] = useState(null); // 'answer' | 'delete'
    const [note, setNote] = useState('');
    const noteId = useId();
    const confirmId = useId();
    const boxRef = useRef(null);
    const keepRef = useRef(null);
    const noteRef = useRef(null);
    const deleteRef = useRef(null);
    const answerRef = useRef(null);
    const lastMode = useRef(null);
    const team = item.vis === 'team';
    const pending = item.status === 'pending';

    // 묻는 칸이 열리면 그 칸으로, 닫히면 누른 버튼으로 초점을 옮긴다 (되돌릴 수 없는 일이라 '그대로 두기'에 먼저)
    useEffect(() => {
        if (mode === 'delete') keepRef.current?.focus({ preventScroll: true });
        if (mode === 'answer') noteRef.current?.focus({ preventScroll: true });
        if (mode) boxRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
        if (!mode && lastMode.current === 'delete') deleteRef.current?.focus({ preventScroll: true });
        if (!mode && lastMode.current === 'answer') answerRef.current?.focus({ preventScroll: true });
        lastMode.current = mode;
    }, [mode, reduce]);

    const confirm = (
        <motion.div ref={boxRef} className={ui.confirm} role="group" aria-labelledby={confirmId} {...appear(reduce)}>
            <p className={ui.confirmTitle} id={confirmId}>이 기도를 지울까요?</p>
            <p className={ui.confirmText}>
                {team ? '중보기도팀 기도 목록' : '정원'}에서 내려가고, 적어 주신 글도 모두 지워져요. 지운 뒤에는 되돌릴 수 없어요.
            </p>
            <div className={ui.pair}>
                <button ref={keepRef} type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={() => setMode(null)}>그대로 두기</button>
                <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} disabled={busy === 'delete'} onClick={() => onDelete(item.id)}>
                    {busy === 'delete' ? '지우는 중…' : '지우기'}
                </button>
            </div>
        </motion.div>
    );

    const back = fromMine && (
        <button type="button" className={`${ui.btn} ${ui.btnSecondary} ${ui.btnBlock}`} onClick={onBackToMine}>내 기도로 돌아가기</button>
    );

    if (pending) {
        return (
            <div className={ui.owner}>
                <p className={ui.ownerNote}>내가 부탁한 기도예요. 올라가기 전에도 고치거나 지울 수 있어요.</p>
                {mode === 'delete' ? confirm : (
                    <div className={ui.pair}>
                        <button type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={() => onEdit(item.id)}>고치기</button>
                        <button ref={deleteRef} type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={() => setMode('delete')}>지우기</button>
                    </div>
                )}
                {back}
            </div>
        );
    }

    return (
        <div className={ui.owner}>
            <p className={ui.ownerNote}>내가 부탁한 기도예요. 내 기도 열쇠가 있는 기기에서만 아래 버튼이 보여요.</p>
            {mode === 'answer' && (
                <motion.div ref={boxRef} className={ui.answerBox} {...appear(reduce)}>
                    <label className={ui.label} htmlFor={noteId}>
                        감사 한 줄 <span className={ui.opt}>(쓰지 않아도 돼요)</span>
                    </label>
                    <textarea
                        ref={noteRef}
                        id={noteId}
                        className={`${ui.textarea} ${ui.textareaShort}`}
                        maxLength={LIMITS.note}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="예: 가고 싶은 학과를 정했어요. 고마워요."
                    />
                    <div className={ui.row}>
                        <span>{team ? '중보기도팀에게 전해져요.' : '중보기도팀이 읽은 뒤 교회 식구들에게 함께 보여요.'}</span>
                        <span className={ui.counter}>{note.length} / {LIMITS.note}</span>
                    </div>
                    <button
                        type="button"
                        className={`${ui.btn} ${ui.btnPrimary} ${ui.btnBlock}`}
                        disabled={busy === 'answer'}
                        onClick={() => onAnswer(item.id, note.trim())}
                    >
                        {busy === 'answer' ? '보내는 중…' : '감사 편지 보내기'}
                    </button>
                    <button type="button" className={ui.btnText} onClick={() => setMode(null)}>보내지 않고 돌아가기</button>
                </motion.div>
            )}
            {mode === 'delete' && confirm}
            {!mode && (
                <>
                    <button ref={answerRef} type="button" className={`${ui.btn} ${ui.btnPrimary} ${ui.btnBlock}`} onClick={() => setMode('answer')}>
                        감사 편지 보내기
                    </button>
                    <div className={ui.pair}>
                        <button type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={() => onEdit(item.id)}>고치기</button>
                        <button type="button" className={`${ui.btn} ${ui.btnSecondary}`} disabled={busy === 'extend'} onClick={() => onExtend(item.id)}>
                            2주 더 부탁하기
                        </button>
                    </div>
                    <div className={ui.links}>
                        <button type="button" className={ui.btnText} disabled={busy === 'close'} onClick={() => onClosePrayer(item.id)}>마무리하기</button>
                        <button ref={deleteRef} type="button" className={ui.btnText} onClick={() => setMode('delete')}>지우기</button>
                    </div>
                    <p className={ui.ownerHelp}>
                        바라던 대로 되지 않았어도 ‘마무리하기’로 고마운 마음만 남기고 내릴 수 있어요. ‘지우기’는 적은 글까지 모두 지워요.
                    </p>
                </>
            )}
            {back}
        </div>
    );
};

const PrayerDetail = ({
    item,
    titleId,
    fromMine,
    prayed,
    cheeredIndex,
    joyed,
    busy,
    onPray,
    onCheer,
    onJoy,
    onEdit,
    onAnswer,
    onExtend,
    onClosePrayer,
    onDelete,
    onBackToMine,
}) => {
    const reduce = useReducedMotion();
    const stage = stageOf(item);
    // 물 주는 동안에는 물방울이 흙에 닿을 때까지(660ms) 예전 모습을 잡아 둔다
    const [held, setHeld] = useState(null);
    const shown = held ?? stage;
    const [justPrayed, setJustPrayed] = useState(false);
    const artRef = useRef(null);
    const plantRef = useRef(null);
    const canRef = useRef(null);
    const dropRefs = useRef([]);
    const timerRef = useRef(null);
    const stageRef = useRef(stage);
    const shownRef = useRef(shown);

    useEffect(() => () => clearTimeout(timerRef.current), []);

    // 보이는 단계가 바뀌면 한 번 '톡' 자란다 (감사 편지를 보내면 꽃이 피고 그림이 보이게 올린다)
    useLayoutEffect(() => {
        const before = shownRef.current;
        shownRef.current = shown;
        stageRef.current = stage;
        if (before === shown) return;
        if (shown === 5) {
            // 꽃이 피는 순간을 보도록: 그림이 위로 밀려 있으면 먼저 올리고, 올라온 뒤에 핀다
            const away = artOutOfView(artRef.current);
            if (away) artRef.current.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
            if (!reduce) bloom(plantRef.current, away ? 320 : 0);
        } else if (!reduce) {
            popGrowth(plantRef.current);
        }
    }, [shown, stage, reduce]);

    const pray = () => {
        if (prayed) return;
        setJustPrayed(true);
        const svg = plantRef.current;
        if (reduce) {
            onPray(item.id);
            svg?.querySelector('[data-growth]')?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 220, easing: 'ease' });
            return;
        }
        const before = stage;
        setHeld(before);
        onPray(item.id);
        canRef.current?.animate(TILT, { duration: 240, easing: EASE, fill: 'forwards' });
        dropRefs.current.forEach((drop, i) => drop?.animate(
            [
                { transform: 'translateY(0px)', opacity: 0 },
                { opacity: 1, offset: 0.15 },
                { transform: 'translateY(62px)', opacity: 1, offset: 0.85 },
                { transform: 'translateY(70px)', opacity: 0 },
            ],
            { duration: 440, delay: 200 + i * 110, easing: 'linear', fill: 'both' },
        ));
        svg?.querySelector('[data-soil]')?.animate(
            [{ fill: '#8a5b43' }, { fill: '#5d3a2b', offset: 0.4 }, { fill: '#8a5b43' }],
            { duration: 1100, delay: 420, easing: 'ease' },
        );
        timerRef.current = setTimeout(() => {
            setHeld(null); // 단계가 바뀌었으면 위 효과가 자라게 하고,
            if (stageRef.current === before) popGrowth(plantRef.current); // 그대로면 여기서 한 번 톡
            canRef.current?.animate([...TILT].reverse(), { duration: 220, easing: EASE, fill: 'forwards' });
        }, 660);
    };

    const team = item.vis === 'team';
    const owner = Boolean(item.mine);
    const pending = item.status === 'pending';
    // 공개로 부탁했지만 지금은 중보기도팀만 보는 기도: 정원에 올릴지는 팀이 살펴보고 정한다
    const keptForTeam = owner && team && item.asked === 'public' && (pending || item.status === 'open');
    const answered = item.status === 'answered';
    const expired = owner && item.status === 'open' && isExpired(item);
    const who = [
        team ? '중보기도팀만 봐요' : item.name || '익명',
        item.createdAt ? `${formatDay(item.createdAt)}에 부탁했어요` : null,
    ].filter(Boolean).join(' · ');
    const count = item.count || 0;
    const received = owner && !team && !pending
        ? CHEERS.map((text, i) => (item.cheers?.[i] ? `${text} ${item.cheers[i]}` : null)).filter(Boolean)
        : [];

    let actions;
    if (answered) {
        actions = owner ? (
            <p className={ui.ownerDone}>감사 편지를 보냈어요. {team ? '중보기도팀이' : '교회 식구들과'} 함께 기뻐할게요.</p>
        ) : (
            <>
                <p className={ui.joyCount}>{item.joy || 0}명이 함께 기뻐했어요</p>
                <button
                    type="button"
                    className={`${ui.btn} ${joyed ? ui.btnDone : ui.btnPrimary} ${ui.btnBlock}`}
                    aria-pressed={Boolean(joyed)}
                    onClick={() => {
                        if (!joyed) onJoy(item.id);
                    }}
                >
                    {joyed ? (<><CheckIcon />함께 기뻐했어요</>) : '함께 기뻐해요'}
                </button>
            </>
        );
    } else if (owner) {
        actions = (
            <OwnerActions
                item={item}
                busy={busy}
                fromMine={fromMine}
                onEdit={onEdit}
                onAnswer={onAnswer}
                onExtend={onExtend}
                onClosePrayer={onClosePrayer}
                onDelete={onDelete}
                onBackToMine={onBackToMine}
            />
        );
    } else {
        actions = (
            <>
                <div className={ui.actions}>
                    <button
                        type="button"
                        className={`${ui.btn} ${prayed ? ui.btnDone : ui.btnPrimary} ${ui.btnBlock}`}
                        aria-pressed={Boolean(prayed)}
                        onClick={pray}
                    >
                        {prayed ? (<><CheckIcon />함께 기도했어요</>) : '물 주며 기도했어요'}
                    </button>
                </div>
                {(prayed || cheeredIndex != null) && (
                    <motion.div {...(justPrayed ? appear(reduce, 0.56) : { initial: false })}>
                        <Cheers item={item} sentIndex={cheeredIndex} onCheer={onCheer} />
                    </motion.div>
                )}
            </>
        );
    }

    return (
        <>
            <div ref={artRef} className={ui.art}>
                <Plant ref={plantRef} stage={shown} tone={toneOf(item.id)} className={ui.plantBig} />
                <div className={ui.fx} aria-hidden="true">
                    {DROPS.map((x, i) => (
                        <span
                            key={x}
                            ref={(el) => { dropRefs.current[i] = el; }}
                            className={ui.drop}
                            style={{ left: `calc(50% + ${x}px)` }}
                        />
                    ))}
                </div>
                <div ref={canRef} className={ui.can} aria-hidden="true"><WateringCan /></div>
            </div>

            <div className={ui.body}>
                <h2 id={titleId} className={ui.title}>{item.title}</h2>
                <p className={ui.text}>{item.text}</p>
                <p className={ui.meta}>
                    {who}
                    {!answered && !expired && item.until && (
                        <>
                            <br />
                            {formatDay(item.until)}까지 함께 기도해요
                        </>
                    )}
                </p>

                {answered && item.answerNote && (
                    <div className={ui.answerNote}>
                        <b>{formatDay(item.answeredAt)} · 감사 편지</b>
                        {item.answerNote}
                        {owner && item.notePending && (
                            <span className={ui.noteWait}>중보기도팀이 읽은 뒤 교회 식구들에게 함께 보여요.</span>
                        )}
                    </div>
                )}

                {owner && item.editPending && (
                    <p className={ui.state}>고친 글은 중보기도팀이 한 번 더 읽어 본 뒤 교회 식구들에게 보여요.</p>
                )}
                {expired && (
                    <p className={ui.state}>기도 기간이 끝나 정원에서 내려갔어요. ‘2주 더 부탁하기’를 누르면 다시 올라가요.</p>
                )}

                {pending && !keptForTeam && (
                    <p className={ui.state}>
                        중보기도팀이 읽어 보고 하루 안에 {team ? '함께 기도해요' : '정원에 올려요'}.
                    </p>
                )}
                {keptForTeam && (
                    <p className={ui.state}>
                        {pending ? '중보기도팀이 먼저 읽고 함께 기도해요.' : '지금은 중보기도팀만 봐요.'} 정원에 올릴지는 중보기도팀이 살펴본 뒤 정해요.
                    </p>
                )}
                {/* 고친 글에 많이 힘든 마음이 담겼을 때 (고친 직후 서버가 한 번 알려 준다) */}
                {owner && item.crisis && <CrisisBox className={ui.crisisDone} />}
                {!pending && <TeamLine item={item} />}
                {!pending && !team && (
                    <p className={ui.count} aria-live="polite">
                        {count > 0 ? `${count}명이 물을 주며 기도했어요` : '첫 물을 기다리고 있어요'}
                    </p>
                )}
                {received.length > 0 && <p className={ui.received}>받은 마음 한마디 · {received.join(' · ')}</p>}

                {actions}
            </div>
        </>
    );
};

export default PrayerDetail;
