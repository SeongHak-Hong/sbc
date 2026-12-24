// '내 기도' 자세히 화면 시안. 지금 화면(진짜 컴포넌트)과 A · B · C 를 같은 기도로 견준다.
// 주소: page.html?opt=now|a|b|c & state=open|edit|expired|pending|answered|team|long & view=detail|list
// 약속: 바탕색이 있는 네모는 누를 수 있는 것에만 쓴다. 알려 주는 글은 바탕 없이 둔다.
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, useReducedMotion } from 'framer-motion';
import '/src/index.css';
import PrayerSheet from '/src/components/prayer/PrayerSheet.jsx';
import PrayerDetail from '/src/components/prayer/PrayerDetail.jsx';
import { PrayerMine } from '/src/components/prayer/PrayerMine.jsx';
import { PeopleIcon } from '/src/components/prayer/PrayerArt.jsx';
import { BRIDGE, metaOf, planksOf } from '/src/components/prayer/island/rules.js';
import { CHEERS, LIMITS } from '/src/content/prayer.js';
import { formatDay, isExpired } from '/src/lib/prayers.js';
import ui from '/src/components/prayer/PrayerUI.module.css';
import s from './page.module.css';

const query = new URLSearchParams(window.location.search);
const OPT = query.get('opt') || 'a';
const KEY = '35192740';

/* ── 예시 기도 (날짜는 오늘에서 센다) ── */
const day = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const BASE = {
    id: 'p6', mine: true, title: '고3 아들이 진로를 잘 정하도록', name: null,
    text: '수능을 마친 아들이 어느 학과로 갈지 고민하고 있어요. 하고 싶은 일을 찾고 마음에 확신을 얻도록 기도해 주세요.',
    count: 3, cheers: [1, 1, 0], joy: 0, status: 'open', vis: 'public', asked: 'public',
    createdAt: day(-12), until: day(25), teamPrayedAt: day(-9),
};
const STATES = {
    open: BASE,
    edit: { ...BASE, editPending: true },
    expired: { ...BASE, count: 9, until: day(-2) },
    pending: { ...BASE, status: 'pending', count: 0, cheers: [0, 0, 0], createdAt: day(0), teamPrayedAt: null },
    answered: { ...BASE, status: 'answered', answeredAt: day(0), notePending: true, answerNote: '가고 싶은 학과를 정했어요. 함께 기도해 주셔서 고마워요.' },
    team: { ...BASE, vis: 'team', asked: 'team', title: '가게 형편이 나아지도록', text: '작은 가게를 하는데 요즘 손님이 많이 줄었어요. 버틸 힘과 지혜를 주시도록 기도해 주세요.', cheers: [0, 0, 0] },
    long: {
        ...BASE, title: '어머니 무릎 수술이 잘 끝나고 덜 아프시도록', name: '한 집사', count: 14, cheers: [3, 2, 1],
        text: '어머니께서 다음 주에 무릎 수술을 받으세요. 오래 미뤄 온 수술이라 걱정이 많으세요. 수술하시는 선생님의 손길을 지켜 주시고, 회복하시는 동안 통증이 덜하도록, 혼자 계신 시간에도 외롭지 않으시도록, 곁을 지키는 가족들도 지치지 않도록 함께 기도해 주세요. 새봄에는 예전처럼 손잡고 산책하실 수 있기를 바라요. 늘 함께 기도해 주셔서 고맙습니다.',
    },
};

/* ── 그림 ── */
const Line = ({ children }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
);
const LetterIcon = () => <Line><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="M4.6 7.4l7.4 5.7 7.4-5.7" /></Line>;
const PencilIcon = () => <Line><path d="M5 19l.9-3.9 9.8-9.8a1.9 1.9 0 0 1 2.7 0l.3.3a1.9 1.9 0 0 1 0 2.7l-9.8 9.8L5 19z" /><path d="M13.9 7.1l3 3" /></Line>;
const CalendarIcon = () => <Line><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M4 10h16M8.5 3.6v3.6M15.5 3.6v3.6M12 12.4v4.8M9.6 14.8h4.8" /></Line>;
const DownIcon = () => <Line><path d="M12 4.2v10.6M7.8 10.6l4.2 4.2 4.2-4.2M5 19.6h14" /></Line>;
const CheckIcon = () => <Line><circle cx="12" cy="12" r="8.2" /><path d="M8.4 12.2l2.5 2.5 4.8-5.2" /></Line>;
const TrashIcon = () => <Line><path d="M5 7h14M9.4 7V5.4c0-.8.6-1.4 1.4-1.4h2.4c.8 0 1.4.6 1.4 1.4V7M7 7l.8 11.1c.1 1.1.9 1.9 2 1.9h4.4c1.1 0 1.9-.8 2-1.9L17 7M10.5 11v5M13.5 11v5" /></Line>;
const ClockIcon = () => <Line><circle cx="12" cy="12" r="8.2" /><path d="M12 7.6V12l3 2" /></Line>;
const NextIcon = () => <Line><path d="M9.5 6l6 6-6 6" /></Line>;
const BackIcon = () => <Line><path d="M14.5 6l-6 6 6 6" /></Line>;
const HeartIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M12 19.6S4 15.1 4 9.6A4.1 4.1 0 0 1 12 7.8a4.1 4.1 0 0 1 8 1.8c0 5.5-8 10-8 10z" />
    </svg>
);

const appear = (reduce) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(6px)' },
    animate: reduce ? { opacity: 1 } : { opacity: 1, transform: 'translateY(0px)' },
    transition: { duration: 0.26, ease: [0.16, 1, 0.3, 1] },
});

const cx = (...names) => names.filter(Boolean).join(' ');
const Pill = ({ dark, wide, icon, children, ...rest }) => (
    <button type="button" className={cx(ui.btn, dark ? ui.btnPrimary : s.soft, wide && ui.btnBlock)} {...rest}>{icon}{children}</button>
);
// 설명이 붙은 단추: 그림 · 이름 · 한 줄 설명 · 화살표
const Tile = ({ icon, title, text, arrow = true, dark, ...rest }) => (
    <button type="button" className={cx(s.tile, dark && s.tileDark)} {...rest}>
        {icon && <span className={s.tileIcon}>{icon}</span>}
        <span className={s.tileText}><b>{title}</b>{text && <span>{text}</span>}</span>
        {arrow && <span className={s.tileNext}><NextIcon /></span>}
    </button>
);

/* ── 알려 주는 글 (바탕 없음) ── */
const Info = ({ item, titleId, onBack, onVisit }) => {
    const team = item.vis === 'team';
    const pending = item.status === 'pending';
    const answered = item.status === 'answered';
    const expired = item.status === 'open' && isExpired(item);
    const floating = !team && !pending && !answered && !expired;
    const planks = planksOf(item);
    const received = !team && !pending ? CHEERS.map((t, i) => (item.cheers?.[i] ? `${t} ${item.cheers[i]}` : null)).filter(Boolean) : [];
    return (
        <>
            {onBack && <button type="button" className={cx(s.link, s.back)} onClick={onBack}><BackIcon />내 기도</button>}
            <h2 id={titleId} className={cx(ui.title, !onBack && ui.titlePad)}>{item.title}</h2>
            <p className={ui.text}>{item.text}</p>
            <p className={ui.meta}>
                {[team ? '중보기도팀만 봐요' : item.name || '익명', `${formatDay(item.createdAt)}에 부탁했어요`].join(' · ')}
                {!answered && !expired && <><br />{formatDay(item.until)}까지 함께 기도해요</>}
            </p>

            {answered && (
                <div className={s.letter}>
                    <p className={s.head}>{formatDay(item.answeredAt)}에 보낸 감사 편지</p>
                    <p className={s.letterText}>{item.answerNote}</p>
                    {item.notePending && <p className={s.line}><ClockIcon />중보기도팀이 읽은 뒤 교회 식구들에게 함께 보여요.</p>}
                </div>
            )}

            <div className={s.facts}>
                {(floating || answered) && (
                    <div className={s.bridge}>
                        <div className={s.bridgeHead}>
                            <p className={s.head}>{answered ? '다리가 놓인 내 섬' : metaOf(item)}</p>
                            {onVisit && <button type="button" className={s.link} onClick={onVisit}>내 섬 보기<NextIcon /></button>}
                        </div>
                        {planks < BRIDGE && !answered && (
                            <span className={s.bar} aria-hidden="true">{Array.from({ length: BRIDGE }, (_, i) => <i key={i} data-on={i < planks ? '' : undefined} />)}</span>
                        )}
                        <p className={s.sub}>중보기도팀이 첫 칸을 놓고, 이웃들이 {item.count}번 기도했어요.</p>
                    </div>
                )}
                {expired && <p className={s.line}><ClockIcon />기도 기간이 끝나 섬이 길에서 내려갔어요. ‘{OPT === 'c' ? '2주 늘리기' : '2주 더 부탁하기'}’를 누르면 다시 떠올라요.</p>}
                {pending && <p className={s.line}><ClockIcon />중보기도팀이 읽어 보고 하루 안에 섬을 띄워요.</p>}
                {item.editPending && <p className={s.line}><ClockIcon />고친 글은 중보기도팀이 한 번 더 읽어 본 뒤 교회 식구들에게 보여요.</p>}
                {!pending && <p className={s.line}><PeopleIcon />{formatDay(item.teamPrayedAt)} 화요 중보기도회에서 함께 기도했어요</p>}
                {received.length > 0 && <p className={cx(s.line, s.heart)}><HeartIcon />받은 마음 · {received.join(' · ')}</p>}
            </div>
        </>
    );
};

/* ── 단추를 눌렀을 때 그 자리에 열리는 칸 ── */
// 열린 칸이 보이도록 시트 안에서만 내린다 (판 전체가 따라 움직이지 않게)
const useShowEnd = () => {
    const box = useRef(null);
    useEffect(() => {
        for (let el = box.current?.parentElement; el; el = el.parentElement) {
            if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) {
                el.scrollTop = el.scrollHeight;
                return;
            }
        }
    }, []);
    return box;
};
const Write = ({ team, onSend, onStop }) => {
    const reduce = useReducedMotion();
    const [note, setNote] = useState('');
    const id = useId();
    const box = useShowEnd();
    return (
        <motion.div ref={box} className={cx(s.panel, s.write)} {...appear(reduce)}>
            <label className={ui.label} htmlFor={id}>감사 한 줄 <span className={ui.opt}>(쓰지 않아도 돼요)</span></label>
            <textarea id={id} className={cx(ui.textarea, ui.textareaShort)} maxLength={LIMITS.note} value={note} onChange={(e) => setNote(e.target.value)} placeholder="예: 가고 싶은 학과를 정했어요. 고마워요." />
            <div className={ui.row}>
                <span>{team ? '중보기도팀에게 전해져요.' : '중보기도팀이 읽은 뒤 교회 식구들에게 함께 보여요.'}</span>
                <span className={ui.counter}>{note.length} / {LIMITS.note}</span>
            </div>
            <Pill dark wide icon={<LetterIcon />} onClick={() => onSend(note.trim())}>감사 편지 보내기</Pill>
            <button type="button" className={ui.btnText} onClick={onStop}>보내지 않고 돌아가기</button>
        </motion.div>
    );
};
const Down = ({ team, onFinish, onDelete, onStop }) => {
    const reduce = useReducedMotion();
    const id = useId();
    const box = useShowEnd();
    return (
        <motion.div ref={box} className={s.panel} role="group" aria-labelledby={id} {...appear(reduce)}>
            <p id={id} className={s.ask}>이 기도를 내릴까요?</p>
            <Tile icon={<CheckIcon />} title="마무리하기" text={`고마운 마음만 남기고 ${team ? '기도를 마쳐요' : '섬을 내려요'}. 바라던 대로 되지 않았어도 괜찮아요.`} arrow={false} onClick={onFinish} />
            <Tile icon={<TrashIcon />} title="지우기" text="적은 글까지 모두 지워요. 되돌릴 수 없어요." arrow={false} onClick={onDelete} />
            <button type="button" className={ui.btnText} onClick={onStop}>그대로 두기</button>
        </motion.div>
    );
};
const Sure = ({ ask, text, yes, onYes, onStop }) => {
    const reduce = useReducedMotion();
    const id = useId();
    const box = useShowEnd();
    return (
        <motion.div ref={box} className={s.panel} role="group" aria-labelledby={id} {...appear(reduce)}>
            <p id={id} className={s.ask}>{ask}</p>
            <p className={s.askText}>{text}</p>
            <div className={s.two}><Pill onClick={onStop}>그대로 두기</Pill><Pill dark onClick={onYes}>{yes}</Pill></div>
        </motion.div>
    );
};

/* ── 세 가지 안: 단추 자리 ── */
const Actions = ({ item, set, act }) => {
    const pending = item.status === 'pending';
    if (item.status === 'answered') return <p className={s.done}>감사 편지를 보냈어요. 교회 식구들과 함께 기뻐할게요.</p>;
    if (OPT === 'b') {
        return (
            <div className={s.acts}>
                {!pending && <Tile dark icon={<LetterIcon />} title="감사 편지 보내기" text="함께 기도한 분들께 소식을 전해요." onClick={() => set('write')} />}
                <Tile icon={<PencilIcon />} title="글 고치기" text="부탁한 글과 이름을 바꿔요." onClick={act.edit} />
                {!pending && <Tile icon={<CalendarIcon />} title="2주 더 부탁하기" text={`${formatDay(day(39))}까지 함께 기도해요.`} onClick={act.more} />}
                {!pending && <Tile icon={<CheckIcon />} title="마무리하기" text="고마운 마음만 남기고 섬을 내려요." onClick={() => set('end')} />}
                <Tile icon={<TrashIcon />} title="지우기" text="적은 글까지 모두 지워요." onClick={() => set('sure')} />
            </div>
        );
    }
    if (OPT === 'c') {
        return (
            <div className={s.dock}>
                {!pending && <Pill dark wide icon={<LetterIcon />} onClick={() => set('write')}>감사 편지 보내기</Pill>}
                <div className={s.keys} data-n={pending ? 2 : 3}>
                    <button type="button" className={s.key} onClick={act.edit}><PencilIcon />글 고치기</button>
                    {!pending && <button type="button" className={s.key} onClick={act.more}><CalendarIcon />2주 늘리기</button>}
                    <button type="button" className={s.key} onClick={() => set(pending ? 'sure' : 'down')}>{pending ? <TrashIcon /> : <DownIcon />}{pending ? '지우기' : '기도 내리기'}</button>
                </div>
            </div>
        );
    }
    return (
        <div className={s.acts}>
            {!pending && <Pill dark wide icon={<LetterIcon />} onClick={() => set('write')}>감사 편지 보내기</Pill>}
            {pending ? <Pill wide icon={<PencilIcon />} onClick={act.edit}>글 고치기</Pill> : (
                <div className={s.two}>
                    <Pill icon={<PencilIcon />} onClick={act.edit}>글 고치기</Pill>
                    <Pill icon={<CalendarIcon />} onClick={act.more}>2주 더 부탁하기</Pill>
                </div>
            )}
            <button type="button" className={ui.btnText} onClick={() => set(pending ? 'sure' : 'down')}>{pending ? '이 기도 지우기' : '이 기도 내리기'}</button>
        </div>
    );
};

const Detail = ({ item, titleId, onBack, act }) => {
    const [mode, setMode] = useState(null); // 'write' · 'down' · 'end' · 'sure'
    const stop = () => setMode(null);
    return (
        <div className={cx(ui.body, OPT === 'c' && !mode && item.status !== 'answered' && s.bodyDock)}>
            <Info item={item} titleId={titleId} onBack={onBack} onVisit={act.visit} />
            {mode === 'write' && <Write team={item.vis === 'team'} onSend={(note) => { stop(); act.send(note); }} onStop={stop} />}
            {mode === 'down' && <Down team={item.vis === 'team'} onFinish={act.finish} onDelete={() => setMode('sure')} onStop={stop} />}
            {mode === 'end' && <Sure ask="이 기도를 마무리할까요?" text="고마운 마음만 남기고 섬을 내려요. 바라던 대로 되지 않았어도 괜찮아요." yes="마무리하기" onYes={act.finish} onStop={stop} />}
            {mode === 'sure' && <Sure ask="이 기도를 지울까요?" text="기도 섬에서 내려가고, 적어 주신 글도 모두 지워져요. 지운 뒤에는 되돌릴 수 없어요." yes="지우기" onYes={act.remove} onStop={stop} />}
            {!mode && <Actions item={item} set={setMode} act={act} />}
        </div>
    );
};

// 같은 약속을 쓴 '내 기도' 목록: 기도 줄에 화살표, 열쇠 안내는 바탕 없이
const List = ({ list, titleId, onOpen, say }) => (
    <div className={ui.body}>
        <h2 id={titleId} className={cx(ui.title, ui.titlePad)}>내 기도</h2>
        {list.length > 0 && <p className={ui.lead}>누르면 고치거나 감사 편지를 보낼 수 있어요.</p>}
        <div className={s.rows}>
            {list.map((p) => <Tile key={p.id} title={p.title} text={`${metaOf(p)} · ${formatDay(p.until)}까지`} onClick={() => onOpen(p.id)} />)}
            {!list.length && <p className={s.sub}>아직 내 기도가 없어요.</p>}
        </div>
        <section className={s.device}>
            <h3 className={s.head}>다른 휴대폰이나 PC에서도</h3>
            <p className={s.sub}>아래 열쇠 번호를 넣으면 어디서든 내 기도를 볼 수 있어요.</p>
            <p className={cx(ui.keyNum, s.num)}>3519-2740</p>
            <div className={s.acts}>
                <Pill wide onClick={() => say('다른 기기로 보내기 화면이 열려요.')}>다른 기기로 보내기</Pill>
                <Pill wide onClick={() => say('불러오기 화면이 열려요.')}>다른 기기에서 부탁한 기도 불러오기</Pill>
                <button type="button" className={ui.btnText} onClick={() => say('이 기기에서 지울지 한 번 더 물어요.')}>이 기기에서 내 기도 지우기</button>
            </div>
        </section>
    </div>
);

const App = () => {
    const titleId = useId();
    const [items, setItems] = useState([STATES[query.get('state')] || BASE]);
    const [view, setView] = useState(query.get('view') || 'detail');
    const [toast, setToast] = useState('');
    const timer = useRef(null);
    const say = useCallback((text) => { clearTimeout(timer.current); setToast(text); timer.current = setTimeout(() => setToast(''), 2600); }, []);
    const patch = (fields) => setItems((all) => all.map((p) => ({ ...p, ...fields })));
    const item = items[0];
    const act = {
        visit: () => say('시트가 닫히고 내 섬으로 가요.'),
        edit: () => say('글 고치기 화면이 열려요.'),
        more: () => { patch({ until: day(39) }); say(`2주 더 부탁했어요. ${formatDay(day(39))}까지 함께 기도해요.`); },
        send: (note) => patch({ status: 'answered', answeredAt: day(0), answerNote: note || '함께 기도해 주셔서 고마워요.', notePending: Boolean(note) }),
        finish: () => { setView('list'); setItems([]); say('마무리했어요. 함께 기도해 주셔서 고마워요.'); },
        remove: () => { setView('list'); setItems([]); say('기도를 지웠어요.'); },
    };
    const floating = item && item.vis === 'public' && (item.status === 'answered' || (item.status === 'open' && !isExpired(item)));
    let content;
    if (view === 'list' || !item) {
        content = OPT === 'now'
            ? <PrayerMine titleId={titleId} list={items} keyValue={KEY} onOpen={() => setView('detail')} onKeySend={() => say('다른 기기로 보내기 화면이 열려요.')} onKeyLoad={() => say('불러오기 화면이 열려요.')} onUnlink={() => setItems([])} />
            : <List titleId={titleId} list={items} onOpen={() => setView('detail')} say={say} />;
    } else if (OPT === 'now') {
        content = <PrayerDetail item={item} titleId={titleId} fromMine busy={null} onVisit={floating ? act.visit : null} onEdit={act.edit} onAnswer={(id, note) => act.send(note)} onExtend={act.more} onClosePrayer={act.finish} onDelete={act.remove} onBackToMine={() => setView('list')} />;
    } else {
        content = <Detail item={item} titleId={titleId} onBack={() => setView('list')} act={{ ...act, visit: floating ? act.visit : null }} />;
    }
    return (
        <div>
            <div className={s.behind} />
            <PrayerSheet open labelledBy={titleId} viewKey={view} onClose={() => say('시트가 닫혀요.')}>{content}</PrayerSheet>
            <div className={cx(ui.toast, toast && ui.toastShown, OPT !== 'now' && s.toastTop)} role="status" aria-live="polite">{toast}</div>
        </div>
    );
};

createRoot(document.getElementById('root')).render(<App />);
