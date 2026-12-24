import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CHEERS, LIMITS } from '../../content/prayer';
import { formatDay, isExpired } from '../../lib/prayers';
import { useBackStep } from './backStep';
import { useDraft } from './drafts';
import { Bar } from './island/IslandBits';
import { BRIDGE, metaOf, planksOf } from './island/rules';
import { useHoldFirst } from './pageHold';
import { CalendarIcon, ClockIcon, DoneIcon, HeartIcon, LetterIcon, NextIcon, PencilIcon, PeopleIcon, TrashIcon } from './PrayerArt';
import { CrisisBox } from './PrayerForm';
import { BackToMine } from './PrayerMine';
import ui from './PrayerUI.module.css';

// 내가 부탁한 기도 한 개 (시트 안). 이웃의 기도는 섬에서 편지로 읽는다 (island/IslandPapers.jsx).
// 약속: 바탕색이 있는 네모는 누를 수 있는 것에만 쓴다. 알려 주는 글은 바탕 없이 두어야 버튼이 바로 눈에 띈다.
// 큰 버튼은 셋이다: 감사 편지 보내기 · 글 고치기 · 2주 더 부탁하기.
// 마무리하기와 지우기는 되돌릴 수 없어서, '이 기도 내리기'를 누른 뒤 설명을 보고 고른다.
const appear = (reduce) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(6px)' },
    animate: reduce ? { opacity: 1 } : { opacity: 1, transform: 'translateY(0px)' },
    transition: { duration: 0.26, ease: [0.16, 1, 0.3, 1] },
});

// 알려 주는 글 한 줄: 작은 그림 + 글
const Fact = ({ icon, children }) => (
    <p className={ui.fact}>
        {icon}
        <span>{children}</span>
    </p>
);

// 내 섬의 다리. 감사 편지를 보낸 뒤에는 칸을 더 놓지 않으므로 막대 없이 함께한 기도만 적는다
const Bridge = ({ item, answered, onVisit }) => {
    const planks = planksOf(item);
    let laid = `중보기도팀이 첫 칸을 놓고, 이웃들이 ${item.count}번 기도했어요.`;
    if (!item.count) laid = `중보기도팀이 첫 칸을 놓았어요.${answered ? '' : ' 이웃들의 기도를 기다리고 있어요.'}`;
    return (
        <div className={ui.bridge}>
            <div className={ui.bridgeHead}>
                <p className={ui.head}>{answered ? '함께 놓은 다리' : metaOf(item)}</p>
                {onVisit && (
                    <button type="button" className={ui.link} onClick={() => onVisit(item.id)}>
                        내 섬 보기
                        <NextIcon />
                    </button>
                )}
            </div>
            {!answered && planks < BRIDGE && <Bar planks={planks} />}
            <p className={ui.sub}>{laid}</p>
        </div>
    );
};

const OwnerActions = ({ item, busy, floating, onEdit, onAnswer, onExtend, onClosePrayer, onDelete }) => {
    const reduce = useReducedMotion();
    const [mode, setMode] = useState(null); // 'answer' 감사 편지 쓰기 | 'down' 마무리하기 · 지우기 고르기 | 'delete' 지울지 한 번 더 묻기
    const { draft: { note }, put } = useDraft(`thanks:${item.id}`, { note: '' }, (now) => Boolean(now.note.trim()));
    const noteId = useId();
    const askId = useId();
    const boxRef = useRef(null);
    const keepRef = useRef(null);
    const noteRef = useRef(null);
    const answerRef = useRef(null);
    const downRef = useRef(null);
    const lastMode = useRef(null);
    const holdFirst = useHoldFirst(mode);
    const team = item.vis === 'team';
    const pending = item.status === 'pending';
    const answered = item.status === 'answered';
    useBackStep(mode ? 1 : 0, () => setMode(null)); // 휴대폰의 뒤로 가기는 '그대로 두기'와 같다

    // 열린 칸으로 초점을 옮기고, 닫히면 누른 버튼으로 돌려준다 (지우기는 되돌릴 수 없는 일이라 '그대로 두기'에 먼저)
    useEffect(() => {
        if (mode === 'answer') noteRef.current?.focus({ preventScroll: true });
        if (mode === 'down') boxRef.current?.focus({ preventScroll: true });
        if (mode === 'delete') keepRef.current?.focus({ preventScroll: true });
        if (mode) boxRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
        else if (lastMode.current === 'answer') answerRef.current?.focus({ preventScroll: true });
        else if (lastMode.current) downRef.current?.focus({ preventScroll: true });
        lastMode.current = mode;
    }, [mode, reduce]);

    if (mode === 'answer') {
        return (
            <motion.div key="answer" ref={boxRef} className={ui.answerBox} onClickCapture={holdFirst} {...appear(reduce)}>
                <label className={ui.label} htmlFor={noteId}>
                    감사 한 줄 <span className={ui.opt}>(쓰지 않아도 돼요)</span>
                </label>
                <textarea
                    ref={noteRef}
                    id={noteId}
                    className={`${ui.textarea} ${ui.textareaShort}`}
                    maxLength={LIMITS.note}
                    value={note}
                    onChange={(e) => put({ note: e.target.value })}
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
                    <LetterIcon />
                    {busy === 'answer' ? '보내는 중…' : '감사 편지 보내기'}
                </button>
                <button type="button" className={ui.btnText} onClick={() => setMode(null)}>보내지 않고 돌아가기</button>
            </motion.div>
        );
    }

    if (mode === 'down') {
        return (
            <motion.div
                key="down"
                ref={boxRef}
                className={ui.confirm}
                role="group"
                aria-labelledby={askId}
                tabIndex={-1}
                onClickCapture={holdFirst}
                {...appear(reduce)}
            >
                <p className={ui.head} id={askId}>{floating ? '이 기도를 내릴까요?' : '이 기도를 정리할까요?'}</p>
                <p className={ui.confirmText}>{floating ? '내린 뒤에는 다시 올릴 수 없어요.' : '정리한 뒤에는 되돌릴 수 없어요.'}</p>
                <button type="button" className={ui.tile} disabled={busy === 'close'} onClick={() => onClosePrayer(item.id)}>
                    <DoneIcon />
                    <span className={ui.tileText}>
                        <span className={ui.tileTitle}>{busy === 'close' ? '마무리하는 중…' : '마무리하기'}</span>
                        <span className={ui.tileNote}>
                            고마운 마음만 남기고 {floating ? '섬을 내려요' : '기도를 마쳐요'}. 바라던 대로 되지 않았어도 괜찮아요.
                        </span>
                    </span>
                </button>
                <button type="button" className={ui.tile} onClick={() => setMode('delete')}>
                    <TrashIcon />
                    <span className={ui.tileText}>
                        <span className={ui.tileTitle}>지우기</span>
                        <span className={ui.tileNote}>적은 글까지 모두 지워요.</span>
                    </span>
                </button>
                <button type="button" className={ui.btnText} onClick={() => setMode(null)}>그대로 두기</button>
            </motion.div>
        );
    }

    if (mode === 'delete') {
        let gone = '적어 주신 글이';
        if (answered) gone = '적어 주신 글과 감사 편지가';
        else if (team) gone = '중보기도팀 기도 목록에서 내려가고, 적어 주신 글도';
        else if (floating) gone = '기도 섬에서 내려가고, 적어 주신 글도';
        return (
            <motion.div
                key="delete"
                ref={boxRef}
                className={ui.confirm}
                role="group"
                aria-labelledby={askId}
                onClickCapture={holdFirst}
                {...appear(reduce)}
            >
                <p className={ui.head} id={askId}>이 기도를 지울까요?</p>
                <p className={ui.confirmText}>{gone} 모두 지워져요. 지운 뒤에는 되돌릴&nbsp;수&nbsp;없어요.</p>
                <div className={ui.pair}>
                    <button ref={keepRef} type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={() => setMode(null)}>그대로 두기</button>
                    <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} disabled={busy === 'delete'} onClick={() => onDelete(item.id)}>
                        {busy === 'delete' ? '지우는 중…' : '지우기'}
                    </button>
                </div>
            </motion.div>
        );
    }

    // 중보기도팀이 읽기 전에는 고치기와 지우기만, 감사 편지를 보낸 뒤에는 지우기만 (방침: 내 기도는 언제든 지울 수 있다)
    if (pending || answered) {
        return (
            <div className={ui.actions} onClickCapture={holdFirst}>
                {pending && (
                    <button type="button" className={`${ui.btn} ${ui.btnSecondary} ${ui.btnBlock}`} onClick={() => onEdit(item.id)}>
                        <PencilIcon />
                        글 고치기
                    </button>
                )}
                <button ref={downRef} type="button" className={ui.btnText} onClick={() => setMode('delete')}>이 기도 지우기</button>
            </div>
        );
    }

    return (
        <div className={ui.actions} onClickCapture={holdFirst}>
            <button ref={answerRef} type="button" className={`${ui.btn} ${ui.btnPrimary} ${ui.btnBlock}`} onClick={() => setMode('answer')}>
                <LetterIcon />
                감사 편지 보내기
            </button>
            <div className={ui.pair}>
                <button type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={() => onEdit(item.id)}>
                    <PencilIcon />
                    글 고치기
                </button>
                <button type="button" className={`${ui.btn} ${ui.btnSecondary}`} disabled={busy === 'extend'} onClick={() => onExtend(item.id)}>
                    <CalendarIcon />
                    2주 더 부탁하기
                </button>
            </div>
            <button ref={downRef} type="button" className={ui.btnText} onClick={() => setMode('down')}>
                {floating ? '이 기도 내리기' : '이 기도 정리하기'}
            </button>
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
    const doneRef = useRef(null);
    const team = item.vis === 'team';
    const pending = item.status === 'pending';
    // 공개로 부탁했지만 지금은 중보기도팀만 보는 기도: 기도 섬에 올릴지는 팀이 살펴보고 정한다
    const keptForTeam = team && item.asked === 'public' && (pending || item.status === 'open');
    const answered = item.status === 'answered';
    const wasAnswered = useRef(answered);
    const expired = item.status === 'open' && isExpired(item);
    const who = [
        fromMine ? null : '내 기도', // 섬에서 바로 열면 '‹ 내 기도'가 없어서 여기에 적어 준다
        team ? '중보기도팀만 봐요' : item.name || '익명',
        item.createdAt ? `${formatDay(item.createdAt)}에 부탁했어요` : null,
    ].filter(Boolean).join(' · ');
    const floating = !team && !pending && !answered && !expired; // 섬이 떠 있는 동안
    const received = !team && !pending
        ? CHEERS.map((text, i) => (item.cheers?.[i] ? `${text} ${item.cheers[i]}`.replaceAll(' ', '\u00a0') : null)).filter(Boolean) // 말과 숫자가 다른 줄로 떨어지지 않게
        : [];

    // 편지를 보내면 누른 버튼이 사라지므로, 보냈다는 글로 초점을 옮긴다 (화면 낭독기가 읽고, 초점이 시트 안에 남는다)
    useEffect(() => {
        if (answered && !wasAnswered.current) {
            doneRef.current?.focus({ preventScroll: true });
            doneRef.current?.scrollIntoView({ block: 'nearest' });
        }
        wasAnswered.current = answered;
    }, [answered]);

    return (
        <div className={ui.body}>
            {fromMine && <BackToMine onBack={onBackToMine} />}
            <h2 id={titleId} className={`${ui.title} ${fromMine ? '' : ui.titlePad}`}>{item.title}</h2>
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

            {/* 고친 글에 많이 힘든 마음이 담겼을 때 (고친 직후 서버가 한 번 알려 준다) */}
            {item.crisis && <CrisisBox className={ui.crisisDone} />}

            {answered && item.answerNote && (
                <div className={ui.sent}>
                    <p className={ui.head}>{formatDay(item.answeredAt)}에 보낸 감사 편지</p>
                    <p className={ui.sentText}>{item.answerNote}</p>
                    {item.notePending && <Fact icon={<ClockIcon />}>중보기도팀이 읽은 뒤 교회 식구들에게 함께 보여요.</Fact>}
                </div>
            )}

            <div className={ui.facts}>
                {(floating || (answered && !team)) && <Bridge item={item} answered={answered} onVisit={onVisit} />}
                {expired && (
                    <Fact icon={<ClockIcon />}>
                        기도 기간이 끝나 {team ? '함께 기도하기를 마쳤어요' : '섬이 길에서 내려갔어요'}. ‘2주 더 부탁하기’를 누르면 다시 {team ? '함께 기도해요' : '떠올라요'}.
                    </Fact>
                )}
                {pending && !keptForTeam && (
                    <Fact icon={<ClockIcon />}>중보기도팀이 읽어 보고 하루 안에 {team ? '함께 기도해요' : '섬을 띄워요'}.</Fact>
                )}
                {keptForTeam && (
                    <Fact icon={<ClockIcon />}>
                        {pending ? '중보기도팀이 먼저 읽고 함께 기도해요.' : '지금은 중보기도팀만 봐요.'} 기도 섬에 올릴지는 중보기도팀이 살펴본 뒤 정해요.
                    </Fact>
                )}
                {item.editPending && (
                    <Fact icon={<ClockIcon />}>고친 글은 중보기도팀이 한 번 더 읽어 본 뒤 교회 식구들에게 보여요.</Fact>
                )}
                {!pending && (
                    <Fact icon={<PeopleIcon />}>
                        {item.teamPrayedAt
                            ? `${formatDay(item.teamPrayedAt)} 화요 중보기도회에서 함께 기도했어요`
                            : '다음 화요일 중보기도회에서 함께 기도해요'}
                    </Fact>
                )}
                {received.length > 0 && <Fact icon={<HeartIcon />}>받은 마음 · {received.join(' · ')}</Fact>}
            </div>

            {answered && (
                <p ref={doneRef} className={ui.done} tabIndex={-1}>
                    감사 편지를 보냈어요. {team ? '중보기도팀이' : '교회 식구들과'} 함께 기뻐할게요.
                </p>
            )}
            <OwnerActions
                key={item.status}
                item={item}
                busy={busy}
                floating={floating}
                onEdit={onEdit}
                onAnswer={onAnswer}
                onExtend={onExtend}
                onClosePrayer={onClosePrayer}
                onDelete={onDelete}
            />
        </div>
    );
};

export default PrayerDetail;
