import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { auth } from '../../firebase';
import { Plant, PrayerArtDefs } from '../../components/prayer/PrayerArt';
import TeamSheet from '../../components/admin/prayer/TeamSheet';
import AddCard from '../../components/admin/prayer/AddCard';
import ReviewCard from '../../components/admin/prayer/ReviewCard';
import DetailCard from '../../components/admin/prayer/DetailCard';
import MeetingPaper from '../../components/admin/prayer/MeetingPaper';
import { Icon } from '../../components/admin/prayer/TeamParts';
import { formatDay, stageOf, toneOf } from '../../lib/prayers';
import {
    MEETING, canMark, dayWithWeekday, endsSoon, isHeld, isLive, isMeetingDay, meetingLists, metaOf, needsReview, nextMeeting,
    orderQueue, prayedLine, recordMeeting, reviewKind, reviewQueue, teamApi, who,
} from '../../lib/prayerTeam';
import s from '../../components/admin/prayer/PrayerTeam.module.css';

// 관리자 라운지 > 중보기도: 중보기도팀 화면. 시안 prototypes/prayer-team-options C안 '화요 기도회 순서지'.
// 첫 화면은 화요 중보기도회 순서지(함께 기도할 기도 제목 + '기도했어요'). 새로 온 기도 · 고친 글 · 감사 한 줄은
// 위 알림의 '확인하기'로 한 장씩 본다. '모든 기도'에서는 열쇠를 잃어버린 분을 대신 도와 드린다.
// 종이 · 전화 · 말로 받은 기도는 '기도 제목 추가하기'로 적는다 (AddCard). 확인 단계 없이 바로 순서지에 들어가고,
// 감사 편지와 기간은 '모든 기도'에서 팀이 맡는다 (부탁하신 분께 열쇠가 없어서).
// 서버 규칙은 src/lib/prayerCore.js, 서버에 묻는 길은 src/lib/prayerTeam.js.
const EASE = [0.16, 1, 0.3, 1];

const CALL = {
    approve: (p, x) => teamApi.approve(p.id, x?.title),
    only: (p) => teamApi.only(p.id),
    show: (p, x) => teamApi.show(p.id, x?.title),
    remove: (p) => teamApi.remove(p.id),
    'apply-edit': (p) => teamApi.applyEdit(p.id),
    'drop-edit': (p) => teamApi.dropEdit(p.id),
    'apply-note': (p) => teamApi.applyNote(p.id),
    'drop-note': (p) => teamApi.dropNote(p.id),
    close: (p) => teamApi.close(p.id),
    edit: (p, x) => teamApi.edit(p.id, x),
    answer: (p, x) => teamApi.answer(p.id, x?.note),
    extend: (p) => teamApi.extend(p.id),
    rekey: (p) => teamApi.rekey(p.id),
};
// 끝나면 아래에 잠깐 보이는 말 (p: 누르기 전 기도, next: 바뀐 뒤 기도)
// 많이 힘든 마음이 담긴 글로 바꾸면 서버가 정원에서 내린다 (prayerCore.js holdIfCrisis)
const leftGarden = (p, next) => p.vis === 'public' && next?.vis === 'team';
const DONE = {
    approve: (p) => (p.vis === 'team' ? '순서지에 넣었어요. 화요 기도회에서 함께 기도해요.' : '정원에 심었어요. 이제 교회 식구들이 물을 줄 수 있어요.'),
    only: () => '중보기도팀만 기도하도록 두었어요. 정원에는 보이지 않아요.',
    show: () => '정원에 올렸어요. 이제 교회 식구들이 함께 기도할 수 있어요.',
    remove: () => '기도를 지웠어요.',
    'apply-edit': (p, next) => (leftGarden(p, next) ? '고친 글로 바꿨어요. 정원에서 내려가 중보기도팀만 봐요.' : '고친 글로 바꿨어요.'),
    'drop-edit': () => '지금 글을 그대로 두었어요.',
    'apply-note': (p, next) => (leftGarden(p, next) ? '감사 한 줄을 남겼어요. 정원에서 내려가 중보기도팀만 봐요.' : '감사 한 줄이 정원에 보여요.'),
    'drop-note': () => '기본 인사만 보이게 두었어요.',
    close: (p) => (p.vis === 'team' ? '마무리했어요. 순서지에서 내려갔어요.' : '마무리했어요. 정원에서 내려갔어요.'),
    edit: (p) => {
        if (p.status === 'pending') return '글을 고쳤어요.';
        const done = p.by === 'team' ? '고쳤어요.' : '대신 고쳤어요.';
        return p.vis === 'team' ? done : `${done} 정원에도 바로 바뀌어요.`;
    },
    answer: (p, next) => {
        if (leftGarden(p, next)) return '감사 편지를 남겼어요. 정원에서 내려가 중보기도팀만 봐요.';
        return `감사 편지를 남겼어요. 순서지의 ‘감사해요’로 옮겼어요.${next?.vis === 'public' ? ' 정원에도 보여요.' : ''}`;
    },
    extend: (p, next) => `2주 늘렸어요. ${formatDay(next.until)}까지 함께 기도해요.`,
};
// '기도 제목 추가하기'로 적은 기도를 저장한 뒤. 많이 힘든 마음이 담긴 글은 공개를 골라도 서버가 팀만 보기로 받아 둔다
const addedLine = (p) => {
    if (p.vis === 'public') return '순서지에 넣고 정원에도 심었어요.';
    return isHeld(p) ? '중보기도팀만 보도록 순서지에 넣었어요. 담당 목사님께 먼저 알려 주세요.' : '순서지에 넣었어요. 화요 기도회에서 함께 기도해요.';
};
// '모든 기도'에서 연 자세히 창은 이 일을 마치면 닫는다 (고치기 · 2주 더 · 새 열쇠는 창 안에서 이어진다)
const CLOSES_DETAIL = new Set(['approve', 'only', 'show', 'remove', 'apply-edit', 'drop-edit', 'apply-note', 'drop-note', 'answer', 'close']);

const scrollTop = () => {
    if (window.lenis) window.lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
};

const DoneCard = ({ heading = 'h2', flat = false, children }) => {
    const Heading = heading;
    return (
        <div className={`${s.card} ${s.done} ${flat ? s.flat : ''}`}>
            <Plant stage={5} tone={0} className={s.doneArt} />
            <Heading className={s.doneTitle}>확인할 기도를 다 봤어요</Heading>
            <p className={s.doneText}>새 기도가 오면 메뉴의 ‘중보기도’ 옆에 숫자로 알려 드려요.</p>
            {children}
        </div>
    );
};

const AdminPrayer = () => {
    const reduce = useReducedMotion();
    const report = useOutletContext()?.setPrayerReview;

    const [prayers, setPrayers] = useState(null);
    const [today, setToday] = useState('');
    // 이 화면을 연 뒤로 '아직 함께 기도한 적 없던' 기도: '기도했어요'를 저장해도 '처음 기도해요'에 그대로 둔다
    const [fresh, setFresh] = useState(() => new Set());
    const [loadError, setLoadError] = useState(null);
    const [reload, setReload] = useState(0);
    const [view, setView] = useState('meet'); // 'meet' 순서지 · 'all' 모든 기도
    const [checked, setChecked] = useState(() => new Set());
    const [later, setLater] = useState([]);
    // { type: 'review' } · { type: 'detail', id, snap } · { type: 'add', n(이어서 몇 개 적었는지), draft }
    const [sheet, setSheet] = useState(null);
    const [sheetOpen, setSheetOpen] = useState(false);
    // 기도 제목을 적다가 시트를 닫으면 이 화면에 있는 동안만 기억한다 (다른 곳에 저장하지 않는다)
    const draftRef = useRef(null);
    const keepDraft = useCallback((form) => {
        draftRef.current = form;
    }, []);
    const [busy, setBusy] = useState(false);
    // 알림 자리: 'sheet' 시트가 열려 있는 동안(시트 단추를 가리지 않게 화면 위쪽) · 'lifted' 저장 막대 위 · 'bottom'
    const [toast, setToast] = useState(null); // { text, n, place }
    const [query, setQuery] = useState('');

    useEffect(() => {
        let alive = true;
        teamApi.list().then((result) => {
            if (!alive) return;
            setToday(result.today);
            setPrayers(result.prayers);
            setFresh((old) => {
                const next = new Set(old);
                result.prayers.forEach((p) => {
                    if (!p.teamPrayedAt) next.add(p.id);
                });
                return next;
            });
        }, (error) => {
            if (alive) setLoadError(error);
        });
        return () => {
            alive = false;
        };
    }, [reload]);

    useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(null), 2800);
        return () => clearTimeout(timer);
    }, [toast]);
    const say = useCallback((text, place = 'bottom') => setToast((old) => ({ text, place, n: (old?.n || 0) + 1 })), []);

    const queue = useMemo(() => (prayers ? orderQueue(reviewQueue(prayers), later) : []), [prayers, later]);
    // 메뉴의 '중보기도' 옆 숫자
    useEffect(() => {
        if (prayers) report?.(queue.length);
    }, [prayers, queue.length, report]);

    const lists = useMemo(
        () => (prayers ? meetingLists(prayers, today, fresh) : { fresh: [], keep: [], thanks: [] }),
        [prayers, today, fresh],
    );

    // 시트 안 카드에서 부른다. place: 끝난 뒤 알림 자리 (시트가 그대로 열려 있으면 'sheet')
    const act = useCallback(async (name, p, extra, place = 'sheet') => {
        if (name === 'later') {
            setLater((old) => [...old.filter((id) => id !== p.id), p.id]);
            return true;
        }
        if (name === 'rekey-done') {
            say('새 열쇠를 드렸어요.', 'sheet');
            return true;
        }
        const call = CALL[name];
        if (!call || busy) return null;
        setBusy(true);
        try {
            const result = await call(p, extra);
            if (name === 'remove') setPrayers((list) => list.filter((x) => x.id !== p.id));
            else if (name === 'rekey') setPrayers((list) => list.map((x) => (x.id === p.id ? { ...x, keyed: true } : x)));
            else if (result?.prayer) setPrayers((list) => list.map((x) => (x.id === p.id ? result.prayer : x)));
            if (DONE[name]) say(DONE[name](p, result?.prayer), place);
            return result;
        } catch (error) {
            say(error.message || '잠시 문제가 생겼어요. 다시 해 주세요.', 'sheet');
            return null;
        } finally {
            setBusy(false);
        }
    }, [busy, say]);

    const actInDetail = useCallback(async (name, p, extra) => {
        const closes = CLOSES_DETAIL.has(name);
        const result = await act(name, p, extra, closes ? 'bottom' : 'sheet');
        if (result && closes) setSheetOpen(false);
        return result;
    }, [act]);

    const openSheet = (next) => {
        setSheet(next);
        setSheetOpen(true);
    };
    const closeSheet = useCallback(() => setSheetOpen(false), []);

    // 현장에서 받은 기도 적기. 저장하면 순서지의 '처음 기도해요' 맨 위에 바로 보인다.
    // again: 이어서 적는다 (새 카드로 넘어가고, 보이는 곳 · 기간은 방금 고른 대로)
    const openAdd = () => openSheet({ type: 'add', n: 0, draft: draftRef.current });
    const add = async (fields, again) => {
        if (busy) return false;
        setBusy(true);
        try {
            const { prayer } = await teamApi.add(fields);
            setPrayers((list) => [prayer, ...list]);
            setFresh((old) => new Set(old).add(prayer.id));
            keepDraft(null);
            say(addedLine(prayer), again ? 'sheet' : 'lifted');
            if (again) setSheet((old) => ({ type: 'add', n: (old?.n || 0) + 1, draft: { vis: fields.vis, period: fields.period } }));
            else setSheetOpen(false);
            return true;
        } catch (error) {
            say(error.message || '잠시 문제가 생겼어요. 다시 해 주세요.', 'sheet');
            return false;
        } finally {
            setBusy(false);
        }
    };

    if (!prayers) {
        return (
            <div className={s.page}>
                <header className={s.head}>
                    <h1 className={s.h1}>중보기도</h1>
                    {!loadError && <p className={s.headLine} role="status">기도를 불러오고 있어요…</p>}
                </header>
                {loadError && (
                    <div className={s.card} role="alert">
                        <p className={s.ptext}>{loadError.message || '기도를 불러오지 못했어요.'}</p>
                        {loadError.code === 'not_team' && (
                            <>
                                <p className={s.uidHelp}>
                                    기도 글은 중보기도팀 명단에 있는 계정만 볼 수 있어요. 홈페이지 담당자에게 아래 계정 번호를 알려 주시면 명단에 넣어 드려요.
                                </p>
                                {auth?.currentUser?.uid && <p className={s.uid}>{auth.currentUser.uid}</p>}
                            </>
                        )}
                        <div className={s.actions}>
                            <button
                                type="button"
                                className={`${s.btn} ${s.primary}`}
                                onClick={() => {
                                    setLoadError(null);
                                    setReload((n) => n + 1);
                                }}
                            >
                                다시 불러오기
                            </button>
                            {loadError.code === 'login' && (
                                <Link className={s.btn} to="/manager-lounge/login">다시 로그인하기</Link>
                            )}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    /* ── 오늘 기준으로 정하는 것 ── */
    const record = recordMeeting(today); // '기도했어요'를 남기는 기도회
    const upcoming = nextMeeting(today); // 순서지 · 종이에 적는 기도회
    const meetingDay = isMeetingDay(today);
    const all = [...lists.fresh, ...lists.keep, ...lists.thanks];
    const markable = all.filter((p) => canMark(p, record));
    const markIds = new Set(markable.map((p) => p.id));
    const picked = [...checked].filter((id) => markIds.has(id));
    const savedCount = all.filter((p) => p.teamPrayedAt === record).length;
    const showBar = view === 'meet' && markable.length > 0;

    const toggle = (id) => setChecked((old) => {
        const next = new Set(old);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });
    const everyPicked = markable.length > 0 && picked.length === markable.length;
    const pickAll = () => setChecked(everyPicked ? new Set() : new Set(markable.map((p) => p.id)));

    const save = async () => {
        if (!picked.length) {
            say('함께 기도한 것을 먼저 골라 주세요.', 'lifted');
            return;
        }
        if (busy) return;
        setBusy(true);
        try {
            const result = await teamApi.prayed(picked, record);
            const byId = new Map(result.prayers.map((p) => [p.id, p]));
            setPrayers((list) => list.map((x) => byId.get(x.id) || x));
            setChecked(new Set());
            const garden = result.prayers.some((p) => p.vis === 'public');
            const when = record === today ? '오늘' : formatDay(record);
            // 고를 기도가 남아 있으면 저장 막대도 남는다
            say(
                `함께 기도한 ${picked.length}개를 남겼어요.${garden ? ` 정원 화분에도 ${when} 함께 기도했다고 보여요.` : ''}`,
                markable.length > picked.length ? 'lifted' : 'bottom',
            );
        } catch (error) {
            say(error.message || '잠시 문제가 생겼어요. 다시 해 주세요.', 'lifted');
        } finally {
            setBusy(false);
        }
    };

    /* ── 머리말 ── */
    const gardenCount = prayers.filter((p) => p.vis === 'public' && isLive(p, today)).length;
    const teamCount = prayers.filter((p) => p.vis === 'team' && isLive(p, today)).length;
    const head = (
        <header className={s.head}>
            <h1 className={s.h1}>중보기도</h1>
            <p className={s.headLine}>
                정원에 있는 기도 {gardenCount}개 · 중보기도팀만 {teamCount}개 · {meetingDay
                    ? `오늘 ${MEETING.time} 화요 기도회`
                    : `다음 화요 기도회 ${formatDay(upcoming)} ${MEETING.time}`}
            </p>
        </header>
    );

    /* ── 확인할 기도 알림 ── */
    const crisis = queue.some((p) => p.crisis);
    const onlyNew = queue.every((p) => p.status === 'pending' && p.vis === 'public');
    const banner = queue.length > 0 && (
        <div className={`${s.banner} ${crisis ? s.bannerWarm : ''}`}>
            <Plant stage={0} tone={1} className={s.art} />
            <div>
                <p className={s.bannerTitle}>
                    {onlyNew ? `정원에 심기 전에 확인할 기도가 ${queue.length}개 있어요` : `확인할 기도가 ${queue.length}개 있어요`}
                </p>
                <p className={s.bannerSub}>
                    {crisis
                        ? '많이 힘든 마음이 담긴 글이 있어요. 먼저 봐 주세요.'
                        : queue.some((p) => p.status === 'pending') ? '하나씩 읽고 정원에 심어 주세요.' : '하나씩 읽고 정해 주세요.'}
                </p>
            </div>
            <button type="button" className={`${s.btn} ${s.primary}`} onClick={() => openSheet({ type: 'review' })}>
                확인하기
            </button>
        </div>
    );
    const more = (
        <p className={s.more}>
            <button
                type="button"
                className={s.linkBtn}
                onClick={() => {
                    setView('all');
                    scrollTop();
                }}
            >
                <Icon name="list" />모든 기도 보기 · 열쇠를 잃어버린 분 돕기
            </button>
        </p>
    );

    const addButton = (
        <button type="button" className={`${s.btn} ${s.sm}`} onClick={openAdd}>
            <Icon name="add" />기도 제목 추가하기
        </button>
    );

    /* ── 화요 기도회 순서지 ── */
    const item = (p) => {
        const saved = p.teamPrayedAt === record;
        const can = markIds.has(p.id);
        const on = checked.has(p.id);
        const warm = p.crisis && fresh.has(p.id);
        const bits = [who(p)];
        if (p.vis === 'public' && p.status === 'open') bits.push(`물 ${p.count}번`);
        if (p.teamPrayedAt && !saved) bits.push(`${formatDay(p.teamPrayedAt)}에 함께 기도했어요`);
        if (!saved && !can) bits.push('다음 화요 기도회에서 함께 기도해요');
        if (endsSoon(p, upcoming)) bits.push(`${formatDay(p.until)}에 기간이 끝나요`);
        let end = null;
        if (saved) {
            end = <p className={s.saved}><Icon name="check_circle" />{prayedLine(record, today)}</p>;
        } else if (can) {
            end = (
                <button
                    type="button"
                    className={s.check}
                    aria-pressed={on}
                    aria-label={`${p.title}, 기도했어요`}
                    onClick={() => toggle(p.id)}
                >
                    <Icon name={on ? 'check_circle' : 'radio_button_unchecked'} />기도했어요
                </button>
            );
        }
        return (
            <li key={p.id} className={`${s.mitem} ${warm ? s.mitemWarm : ''}`}>
                <div>
                    <p className={s.mTitle}>{p.title}</p>
                    <p className={s.mText}>{p.text}</p>
                    {p.status === 'answered' && <p className={s.mNote}>{p.pendingNote || p.answerNote}</p>}
                    {warm && <p className={s.mWarn}>많이 힘든 마음이 담긴 글이에요. 담당 목사님께도 알려 주세요.</p>}
                    <p className={s.mMeta}>{bits.join(' · ')}</p>
                </div>
                {end}
            </li>
        );
    };
    const section = (title, sub, items) => (items.length > 0 && (
        <section key={title}>
            <h3 className={s.secTitle}>{title} <span className={s.secCount}>{items.length}개</span></h3>
            {sub && <p className={s.secSub}>{sub}</p>}
            <ul className={s.mitems}>{items.map(item)}</ul>
        </section>
    ));
    const meeting = (
        <section aria-labelledby="prayer-meeting-title">
            <div className={s.meetHead}>
                <p className={s.meetKind}><Icon name="event" />{meetingDay ? '오늘 화요 중보기도회' : '다음 화요 중보기도회'}</p>
                <h2 id="prayer-meeting-title" className={s.meetTitle}>{dayWithWeekday(upcoming)} {MEETING.time}</h2>
                <p className={s.meetPlace}>{MEETING.place} · 기도 제목 {all.length}개</p>
                {!meetingDay && markable.length > 0 && (
                    <p className={s.meetNote}>‘기도했어요’는 지난 {formatDay(record)} 기도회에 함께 기도한 것으로 남겨요.</p>
                )}
                <div className={s.meetTools}>
                    {addButton}
                    {markable.length > 0 && (
                        <button type="button" className={`${s.btn} ${s.sm}`} onClick={pickAll}>
                            <Icon name={everyPicked ? 'remove_done' : 'done_all'} />{everyPicked ? '모두 풀기' : '모두 고르기'}
                        </button>
                    )}
                    <button type="button" className={`${s.btn} ${s.sm}`} onClick={() => window.print()}>
                        <Icon name="print" />종이로 뽑기
                    </button>
                </div>
            </div>
            {section('처음 기도해요', '아직 중보기도회에서 함께 기도하지 않은 기도예요.', lists.fresh)}
            {section('계속 기도해요', '', lists.keep)}
            {section('감사해요', '감사 편지가 온 기도예요. 함께 감사 기도를 드려요.', lists.thanks)}
            {!all.length && <p className={s.empty}>아직 함께 기도할 기도 제목이 없어요.</p>}
            {all.length > 0 && !markable.length && savedCount > 0 && (
                <p className={s.allDone}>
                    {record === today ? '오늘' : `${formatDay(record)} 기도회에서`} 함께 기도한 것을 모두 남겼어요.
                </p>
            )}
        </section>
    );

    /* ── 모든 기도 ── */
    const allView = () => {
        const q = query.trim();
        const match = (p) => !q || `${p.title} ${p.name || ''} ${p.asker || ''} ${p.text}`.includes(q);
        const groups = [
            ['확인할 기도', queue],
            ['기도 중', prayers.filter((p) => isLive(p, today) && !needsReview(p))],
            ['감사 편지 · 마무리', prayers.filter((p) => p.status !== 'pending' && !isLive(p, today) && !needsReview(p))],
        ].map(([title, items]) => [title, items.filter(match)]);
        const found = groups.some(([, items]) => items.length);
        return (
            <>
                <div className={s.back}>
                    <button
                        type="button"
                        className={s.linkBtn}
                        onClick={() => {
                            setView('meet');
                            scrollTop();
                        }}
                    >
                        <Icon name="arrow_back" />순서지로 돌아가기
                    </button>
                </div>
                <label className={s.search}>
                    <Icon name="search" />
                    <input
                        className={s.searchInput}
                        type="search"
                        placeholder="제목이나 이름으로 찾기"
                        aria-label="기도 찾기"
                        enterKeyHint="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                </label>
                <div className={s.allTools}>{addButton}</div>
                {groups.map(([title, items]) => items.length > 0 && (
                    <React.Fragment key={title}>
                        <h2 className={s.groupTitle}>{title} <span className={s.secCount}>{items.length}개</span></h2>
                        <ul className={s.list}>
                            {items.map((p) => (
                                <li key={p.id}>
                                    <button
                                        type="button"
                                        className={`${s.row} ${p.status === 'pending' && p.crisis ? s.rowWarm : ''}`}
                                        onClick={() => openSheet({ type: 'detail', id: p.id, snap: p })}
                                    >
                                        <Plant stage={stageOf(p)} tone={toneOf(p.id)} className={s.art} />
                                        <span>
                                            <span className={s.rowTitle}>{p.title}</span>
                                            <span className={s.rowMeta}>{metaOf(p, today)}</span>
                                        </span>
                                        <span className={s.rowEnd}><Icon name="chevron_right" /></span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </React.Fragment>
                ))}
                {!found && <p className={s.empty}>{q ? '찾는 기도가 없어요.' : '아직 받은 기도가 없어요.'}</p>}
                <p className={s.hint}>기도를 누르면 감사 편지 남기기 · 2주 더 기도하기 · 대신 고치기 · 새 열쇠 드리기를 할 수 있어요.</p>
            </>
        );
    };

    /* ── 시트 안 ── */
    let sheetTitle = '';
    let sheetKey = 'none';
    let sheetBody = null;
    if (sheet?.type === 'review') {
        const p = queue[0];
        sheetTitle = queue.length ? `확인할 기도 ${queue.length}개 남았어요` : '확인할 기도';
        sheetKey = p ? `${p.id}:${reviewKind(p)}` : 'done';
        sheetBody = p
            ? <ReviewCard key={sheetKey} prayer={p} today={today} more={queue.length > 1} busy={busy} flat onAct={act} />
            : (
                <DoneCard heading="h3" flat>
                    <button type="button" className={s.btn} onClick={closeSheet}>순서지로 돌아가기</button>
                </DoneCard>
            );
    } else if (sheet?.type === 'detail') {
        // 닫히는 동안에는 연 때 모습 그대로 (방금 바뀐 내용으로 다시 넘어가지 않게). 지워진 기도도 마찬가지
        const p = (sheetOpen && prayers.find((x) => x.id === sheet.id)) || sheet.snap;
        const review = needsReview(p);
        sheetTitle = '기도 자세히';
        sheetKey = `${p.id}:${review ? reviewKind(p) : 'view'}`;
        sheetBody = review
            ? <ReviewCard key={sheetKey} prayer={p} today={today} showTitle busy={busy} flat onAct={actInDetail} />
            : <DetailCard key={p.id} prayer={p} today={today} busy={busy} onAct={actInDetail} />;
    } else if (sheet?.type === 'add') {
        sheetTitle = sheet.n ? `이어서 적기 · ${sheet.n}개 적었어요` : '기도 제목 추가하기';
        sheetKey = `add:${sheet.n}`;
        sheetBody = (
            <AddCard
                key={sheetKey}
                today={today}
                draft={sheet.draft}
                startTyping={sheet.n > 0}
                busy={busy}
                onSave={add}
                onDraft={keepDraft}
            />
        );
    }

    // 위쪽 알림은 위에서, 아래쪽 알림은 아래에서 들어오고 같은 쪽으로 나간다
    const away = toast?.place === 'sheet' ? 'translateY(-12px)' : 'translateY(12px)';
    const toastMotion = reduce
        ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
        : {
            initial: { opacity: 0, transform: away },
            animate: { opacity: 1, transform: 'translateY(0px)' },
            exit: { opacity: 0, transform: away },
        };
    let toastPlace = '';
    if (toast?.place === 'sheet') toastPlace = s.toastSheet;
    else if (toast?.place === 'lifted' && showBar) toastPlace = s.toastLifted;

    return (
        <div className={`${s.page} ${showBar ? s.withBar : ''}`}>
            <PrayerArtDefs />
            <div className={s.content}>
                {head}
                {view === 'all' ? allView() : (
                    <div className={s.grid}>
                        <div>
                            {/* 좁은 화면: 알림 · 순서지 · 모든 기도 차례로 */}
                            <div className={s.narrowOnly}>{banner}</div>
                            {meeting}
                            <div className={s.narrowOnly}>{more}</div>
                        </div>
                        <aside className={`${s.rail} ${s.wideOnly}`} aria-label="확인할 기도">
                            {banner || <DoneCard />}
                            {more}
                        </aside>
                    </div>
                )}
            </div>

            {showBar && (
                <div className={s.savebar} role="region" aria-label="함께 기도한 것 남기기">
                    <div className={s.savebarInner}>
                        <div className={s.savebarRow}>
                            <p className={s.savebarText}>
                                고른 기도 {picked.length}개
                                {!meetingDay && <span className={s.savebarDay}>{formatDay(record)} 기도회로 남겨요</span>}
                            </p>
                            <button type="button" className={`${s.btn} ${s.primary} ${s.sm}`} disabled={busy} onClick={save}>
                                저장하기
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <TeamSheet open={sheetOpen} title={sheetTitle} viewKey={sheetKey} onClose={closeSheet} onExited={() => setSheet(null)}>
                {sheetBody}
            </TeamSheet>

            <MeetingPaper meeting={upcoming} lists={lists} />

            {/* 알림: 화면 읽기 프로그램은 이 칸을 읽고, 보이는 알림은 아래 가운데에 잠깐 */}
            <p className={s.srOnly} role="status">{toast?.text || ''}</p>
            {createPortal(
                <AnimatePresence>
                    {toast && (
                        <motion.p
                            key={toast.n}
                            className={`${s.toast} ${toastPlace}`}
                            aria-hidden="true"
                            transition={{ duration: 0.22, ease: EASE }}
                            {...toastMotion}
                        >
                            {toast.text}
                        </motion.p>
                    )}
                </AnimatePresence>,
                document.body,
            )}
        </div>
    );
};

export default AdminPrayer;
