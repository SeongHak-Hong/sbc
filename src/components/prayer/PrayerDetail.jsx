import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CHEERS, LIMITS } from '../../content/prayer';
import { formatDay, isExpired } from '../../lib/prayers';
import { Bar } from './island/IslandBits';
import { BRIDGE, metaOf, planksOf } from './island/rules';
import { PeopleIcon } from './PrayerArt';
import { CrisisBox } from './PrayerForm';
import ui from './PrayerUI.module.css';

// 내가 부탁한 기도 한 개 (시트 안). 이웃의 기도는 섬에서 편지로 읽는다 (island/IslandPapers.jsx).
// 부탁한 분(내 기도 열쇠가 있는 기기)에게 감사 편지 보내기 · 고치기 · 기간 늘리기 · 마무리하기 · 지우기를 보여 준다.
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
                {team ? '중보기도팀 기도 목록' : '기도 섬'}에서 내려가고, 적어 주신 글도 모두 지워져요. 지운 뒤에는 되돌릴 수 없어요.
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
    busy,
    onVisit,
    onEdit,
    onAnswer,
    onExtend,
    onClosePrayer,
    onDelete,
    onBackToMine,
}) => {
    const team = item.vis === 'team';
    const pending = item.status === 'pending';
    // 공개로 부탁했지만 지금은 중보기도팀만 보는 기도: 기도 섬에 올릴지는 팀이 살펴보고 정한다
    const keptForTeam = team && item.asked === 'public' && (pending || item.status === 'open');
    const answered = item.status === 'answered';
    const expired = item.status === 'open' && isExpired(item);
    const who = [
        team ? '중보기도팀만 봐요' : item.name || '익명',
        item.createdAt ? `${formatDay(item.createdAt)}에 부탁했어요` : null,
    ].filter(Boolean).join(' · ');
    const floating = !team && !pending && !answered && !expired; // 섬이 떠 있는 동안
    const received = !team && !pending
        ? CHEERS.map((text, i) => (item.cheers?.[i] ? `${text} ${item.cheers[i]}` : null)).filter(Boolean)
        : [];

    return (
        <div className={ui.body}>
            <h2 id={titleId} className={`${ui.title} ${ui.titlePad}`}>{item.title}</h2>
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

            {floating && (
                <div className={ui.bridge}>
                    <p>{metaOf(item)}</p>
                    {planksOf(item) < BRIDGE && <Bar planks={planksOf(item)} />}
                    <p className={ui.bridgeNote}>
                        {item.count
                            ? `중보기도팀이 첫 칸을 놓고, 이웃들이 ${item.count}번 기도했어요.`
                            : '중보기도팀이 첫 칸을 놓았어요. 이웃들의 기도를 기다리고 있어요.'}
                    </p>
                </div>
            )}

            {answered && item.answerNote && (
                <div className={ui.answerNote}>
                    <b>{formatDay(item.answeredAt)} · 감사 편지</b>
                    {item.answerNote}
                    {item.notePending && (
                        <span className={ui.noteWait}>중보기도팀이 읽은 뒤 교회 식구들에게 함께 보여요.</span>
                    )}
                </div>
            )}

            {item.editPending && (
                <p className={ui.state}>고친 글은 중보기도팀이 한 번 더 읽어 본 뒤 교회 식구들에게 보여요.</p>
            )}
            {expired && (
                <p className={ui.state}>기도 기간이 끝나 섬이 길에서 내려갔어요. ‘2주 더 부탁하기’를 누르면 다시 떠올라요.</p>
            )}

            {pending && !keptForTeam && (
                <p className={ui.state}>
                    중보기도팀이 읽어 보고 하루 안에 {team ? '함께 기도해요' : '섬을 띄워요'}.
                </p>
            )}
            {keptForTeam && (
                <p className={ui.state}>
                    {pending ? '중보기도팀이 먼저 읽고 함께 기도해요.' : '지금은 중보기도팀만 봐요.'} 기도 섬에 올릴지는 중보기도팀이 살펴본 뒤 정해요.
                </p>
            )}
            {/* 고친 글에 많이 힘든 마음이 담겼을 때 (고친 직후 서버가 한 번 알려 준다) */}
            {item.crisis && <CrisisBox className={ui.crisisDone} />}
            {!pending && <TeamLine item={item} />}
            {received.length > 0 && <p className={ui.received}>받은 마음 한마디 · {received.join(' · ')}</p>}

            {onVisit && (floating || answered) && (
                <button type="button" className={`${ui.btn} ${ui.btnSecondary} ${ui.btnBlock} ${ui.visit}`} onClick={() => onVisit(item.id)}>내 섬 보러 가기</button>
            )}
            {answered ? (
                <p className={ui.ownerDone}>감사 편지를 보냈어요. {team ? '중보기도팀이' : '교회 식구들과'} 함께 기뻐할게요.</p>
            ) : (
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
            )}
        </div>
    );
};

export default PrayerDetail;
