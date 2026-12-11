import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import Footer from '../components/Footer';
import PageTopGradient from '../components/PageTopGradient';
import PrayerSheet from '../components/prayer/PrayerSheet';
import PrayerDetail from '../components/prayer/PrayerDetail';
import { PrayerDone, PrayerEditForm, PrayerRequestForm } from '../components/prayer/PrayerForm';
import { PrayerKeyLoad, PrayerKeySend, PrayerMine } from '../components/prayer/PrayerMine';
import { DropIcon, PeopleIcon, Plant, PrayerArtDefs } from '../components/prayer/PrayerArt';
import useMediaQuery from '../hooks/useMediaQuery';
import { GARDEN, TUESDAY, VERSE } from '../content/prayer';
import { deviceStore, formatDay, prayerApi, readKeyFromHash, stageOf, toneOf } from '../lib/prayers';
import ui from '../components/prayer/PrayerUI.module.css';
import styles from './PrayerPage.module.css';

// 중보기도 '기도 정원' (/prayer) — 시안 prototypes/prayer-options A안 (2026-12-10 결정).
// 기도 제목 하나가 화분 하나. 누르면 시트가 열리고 '물 주며 기도했어요'로 함께 기도한다.
// 부탁한 분은 '내 기도 열쇠'(숫자 8자리)로 PC·휴대폰 어디서든 고치고, 지우고, 응답을 알린다 (로그인·연락처 없음).
// 열쇠를 다른 기기로 보내는 링크는 주소의 # 뒤에 열쇠를 둔다(/prayer#k=12345678). 읽은 뒤 주소에서 바로 지운다.
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const NO_KEY_TEXT = '맞는 열쇠가 없어요. 숫자를 다시 확인해 주세요. 부탁한 기도가 모두 지워지면 열쇠도 한 달 안에 없어져요.';

// 한 줄에 놓는 화분 수: 줄마다 선반을 하나씩 그리려고 화면 폭에 따라 나눈다
const useColumns = () => {
    const xl = useMediaQuery('(min-width: 1080px)');
    const lg = useMediaQuery('(min-width: 768px)');
    const md = useMediaQuery('(min-width: 560px)');
    if (xl) return 5;
    if (lg) return 4;
    return md ? 3 : 2;
};

const chunk = (list, size) => list.reduce((rows, item, i) => {
    if (i % size === 0) rows.push([]);
    rows[rows.length - 1].push(item);
    return rows;
}, []);

// 처음 불러올 때 한 번만 줄을 세운다: 물을 적게 받은 화분부터, 응답의 꽃은 최근 것부터.
// 물을 줄 때마다 자리가 바뀌면 누르려던 화분이 도망가서, 다시 들어오기 전까지 이 순서를 지킨다
const orderOf = (prayers) => [
    ...prayers.filter((p) => p.status === 'open').sort((a, b) => (a.count || 0) - (b.count || 0)),
    ...prayers.filter((p) => p.status === 'answered').sort((a, b) => String(b.answeredAt).localeCompare(String(a.answeredAt))),
].map((p) => p.id);

const plantMeta = (p) => {
    if (p.status === 'pending') return '내 기도 · 확인 중';
    if (p.status === 'answered') return '응답됐어요 · 함께 기뻐해요';
    return `${p.mine ? '내 기도' : p.name || '익명'} · 물 ${p.count || 0}번`;
};

const PlantButton = ({ item, onOpen }) => {
    const meta = plantMeta(item);
    return (
        <button
            type="button"
            className={styles.plant}
            data-prayer-id={item.id}
            aria-label={`${item.title}. ${meta}`}
            onClick={(e) => onOpen(item.id, e.currentTarget)}
        >
            <Plant stage={stageOf(item)} tone={toneOf(item.id)} className={styles.plantArt} />
            <span className={styles.tag}>
                <span className={styles.tagTitle}>{item.title}</span>
                <span className={styles.tagMeta}>{meta}</span>
            </span>
        </button>
    );
};

const Beds = ({ items, cols, onOpen }) => (
    <div className={styles.garden}>
        {chunk(items, cols).map((row, i) => (
            // 줄은 자리 그 자체라 순서로 구분한다 (화분이 다른 줄로 옮겨 가도 줄은 그대로)
            <div key={i} className={styles.bed} style={{ '--cols': cols }}>
                {row.map((item) => <PlantButton key={item.id} item={item} onOpen={onOpen} />)}
            </div>
        ))}
    </div>
);

// 불러오는 동안 · 빈 정원: 빈 화분이 선반에 놓여 있다
const EmptyBed = ({ cols }) => (
    <div className={styles.bed} style={{ '--cols': cols }} aria-hidden="true">
        {Array.from({ length: cols }, (_, i) => (
            <div key={i} className={styles.pot}>
                <Plant stage={-1} tone={i % 3} className={styles.plantArt} />
            </div>
        ))}
    </div>
);

const Today = ({ count }) => (
    <div className={styles.todayWrap}>
        <div className={styles.today}>
            <span>{GARDEN.today}</span>
            <span className={styles.slots} aria-hidden="true">
                {[0, 1, 2].map((i) => (
                    <span key={i} className={`${styles.slot} ${i < count ? styles.slotOn : ''}`}>
                        <DropIcon />
                    </span>
                ))}
            </span>
            <span className={styles.srOnly}>{count}개</span>
        </div>
        <p className={styles.todayMsg} role="status">
            {count >= 3 ? `오늘 ${count}분을 위해 기도했어요. 고마워요.` : ''}
        </p>
    </div>
);

const PrayerPage = () => {
    const location = useLocation();
    const reduce = useReducedMotion();
    const cols = useColumns();
    const titleId = useId();

    const [garden, setGarden] = useState({ status: 'loading', items: [], order: [] });
    const [mine, setMine] = useState({ status: 'idle', items: [] });
    const [key, setKey] = useState(() => deviceStore.getKey());
    const [prayed, setPrayed] = useState(() => new Set(deviceStore.prayedToday()));
    const [cheered, setCheered] = useState(() => deviceStore.cheered());
    const [joyed, setJoyed] = useState(() => deviceStore.joyed());
    const [view, setView] = useState(null); // { view: 'detail' | 'form' | 'edit' | 'done' | 'mine' | 'keySend' | 'keyLoad', id, fromMine }
    const [sheetOpen, setSheetOpen] = useState(false);
    const [busy, setBusy] = useState(null);
    const [keyError, setKeyError] = useState(null);
    const [highlight, setHighlight] = useState([]);
    const [toast, setToast] = useState({ text: '', shown: false });
    const [dockOn, setDockOn] = useState(false);

    const openRef = useRef(false);
    const returnRef = useRef(null);
    const changedRef = useRef(null);
    const lastItemRef = useRef(null);
    const toastTimer = useRef(null);
    const startedRef = useRef(false);
    const linkSeenRef = useRef(null);
    const heroActionsRef = useRef(null);
    const endRef = useRef(null);
    const sceneRef = useRef(null);

    /* ── 알림 ── */
    const showToast = useCallback((text) => {
        clearTimeout(toastTimer.current);
        setToast({ text, shown: true });
        toastTimer.current = setTimeout(() => {
            setToast((t) => ({ ...t, shown: false }));
            // 사라진 뒤 글을 비워 두면 같은 알림이 다시 떠도 화면 낭독기가 읽어 준다
            toastTimer.current = setTimeout(() => setToast({ text: '', shown: false }), 240);
        }, 2800);
    }, []);
    useEffect(() => () => clearTimeout(toastTimer.current), []);

    /* ── 시트 열고 닫기 ── */
    const openView = useCallback((next, opener) => {
        if (!openRef.current) {
            openRef.current = true;
            returnRef.current = opener ?? null;
            setSheetOpen(true);
        }
        setView(next);
    }, []);

    const closeSheet = useCallback(() => {
        openRef.current = false;
        setSheetOpen(false);
    }, []);

    // 닫히고 나면 누른 화분(버튼)으로 초점을 돌려주고, 바뀐 화분은 한 번 살짝 커졌다 돌아온다
    const onSheetExited = () => {
        setView(null);
        setKeyError(null);
        const opener = returnRef.current;
        const changed = changedRef.current;
        returnRef.current = null;
        changedRef.current = null;
        if (opener?.isConnected) opener.focus({ preventScroll: true });
        if (document.activeElement !== opener) sceneRef.current?.focus({ preventScroll: true });
        if (changed && !reduce) {
            document.querySelector(`[data-prayer-id="${changed}"] svg`)?.animate(
                [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.4 }, { transform: 'scale(1)' }],
                { duration: 380, easing: EASE },
            );
        }
    };

    /* ── 불러오기 ── */
    const loadGarden = useCallback(async () => {
        setGarden((g) => ({ ...g, status: 'loading' }));
        try {
            const { prayers = [] } = await prayerApi.list();
            setGarden({ status: 'ready', items: prayers, order: orderOf(prayers) });
        } catch {
            setGarden({ status: 'error', items: [], order: [] });
        }
    }, []);

    const loadMine = useCallback(async (digits) => {
        if (!digits) return;
        setMine((m) => ({ ...m, status: m.items.length ? 'ready' : 'loading' }));
        try {
            const { prayers = [] } = await prayerApi.mine(digits);
            setMine({ status: 'ready', items: prayers });
        } catch (e) {
            if (e.code === 'no_key') {
                // 서버에 없는 열쇠(중보기도팀이 정리한 경우 등)는 이 기기에서도 내려놓는다
                deviceStore.clearKey();
                setKey(null);
                setMine({ status: 'idle', items: [] });
            } else {
                setMine((m) => ({ ...m, status: m.items.length ? 'ready' : 'error' }));
            }
        }
    }, []);

    useEffect(() => {
        if (startedRef.current) return;
        startedRef.current = true;
        loadGarden();
        const digits = deviceStore.getKey();
        if (digits && !readKeyFromHash(window.location.hash)) loadMine(digits);
    }, [loadGarden, loadMine]);

    // 검색에 잡히지 않게 (기도 제목은 교회 식구들끼리 나누는 글)
    useEffect(() => {
        let meta = document.querySelector('meta[name="robots"]');
        const created = !meta;
        const before = meta?.getAttribute('content');
        if (!meta) {
            meta = document.createElement('meta');
            meta.name = 'robots';
            document.head.appendChild(meta);
        }
        meta.setAttribute('content', 'noindex, nofollow');
        return () => {
            if (created) meta.remove();
            else meta.setAttribute('content', before ?? '');
        };
    }, []);

    /* ── 화면에 놓을 것 ── */
    const mineById = useMemo(() => new Map(mine.items.map((p) => [p.id, p])), [mine.items]);

    const scene = useMemo(() => {
        const byId = new Map(garden.items.map((p) => [p.id, p]));
        const placed = new Set(garden.order);
        const ids = [...garden.order, ...garden.items.map((p) => p.id).filter((id) => !placed.has(id))];
        const list = ids
            .map((id) => byId.get(id))
            .filter(Boolean)
            .map((p) => (mineById.has(p.id) ? { ...p, mine: true } : p));
        // 확인 중인 내 공개 기도는 부탁한 분 화면에만 씨앗으로 먼저 놓는다
        const pending = mine.items
            .filter((p) => p.status === 'pending' && p.vis === 'public')
            .reverse()
            .map((p) => ({ ...p, mine: true }));
        return {
            growing: [...pending, ...list.filter((p) => p.status === 'open')],
            answered: list.filter((p) => p.status === 'answered'),
        };
    }, [garden, mine.items, mineById]);

    const mineList = useMemo(
        () => [...mine.items].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
        [mine.items],
    );

    // 내 기도는 부탁한 분께 보일 모양(고친 글 포함)에, 물 · 마음 한마디 수는 정원의 최신 값을 쓴다
    const findItem = (id) => {
        const own = mineById.get(id);
        const pub = garden.items.find((p) => p.id === id);
        if (own) return { ...own, ...(pub ? { count: pub.count, cheers: pub.cheers, joy: pub.joy } : {}), mine: true };
        return pub || null;
    };

    /* ── 바꾸기 도우미 ── */
    const patchGarden = (id, patch) => setGarden((g) => ({
        ...g,
        items: g.items.map((p) => (p.id === id ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch) } : p)),
    }));

    // 부탁한 분이 바꾼 결과: 내 기도는 새 모양으로, 정원은 모두에게 보일 모양으로 (안 보이게 됐으면 내린다)
    const applyOwner = ({ prayer, public: shown }) => {
        setMine((m) => ({ ...m, items: m.items.map((p) => (p.id === prayer.id ? prayer : p)) }));
        setGarden((g) => {
            const has = g.items.some((p) => p.id === prayer.id);
            if (!shown) return has ? { ...g, items: g.items.filter((p) => p.id !== prayer.id) } : g;
            if (has) return { ...g, items: g.items.map((p) => (p.id === shown.id ? shown : p)) };
            return { ...g, items: [...g.items, shown] };
        });
    };

    const dropOwned = (id) => {
        setMine((m) => ({ ...m, items: m.items.filter((p) => p.id !== id) }));
        setGarden((g) => ({ ...g, items: g.items.filter((p) => p.id !== id) }));
    };

    /* ── 함께 기도하는 분 ── */
    const pray = async (id) => {
        if (prayed.has(id)) return;
        deviceStore.markPrayed(id);
        setPrayed((s) => new Set(s).add(id));
        patchGarden(id, (p) => ({ count: (p.count || 0) + 1 }));
        changedRef.current = id;
        try {
            const { count } = await prayerApi.pray(id);
            patchGarden(id, { count });
        } catch (e) {
            deviceStore.unmarkPrayed(id);
            setPrayed((s) => {
                const next = new Set(s);
                next.delete(id);
                return next;
            });
            patchGarden(id, (p) => ({ count: Math.max(0, (p.count || 1) - 1) }));
            showToast(e.message);
        }
    };

    const cheer = async (id, index) => {
        if (cheered[id] != null) return;
        const bump = (step) => (p) => ({ cheers: [0, 1, 2].map((i) => Math.max(0, (p.cheers?.[i] || 0) + (i === index ? step : 0))) });
        deviceStore.markCheered(id, index);
        setCheered((c) => ({ ...c, [id]: index }));
        patchGarden(id, bump(1));
        try {
            const { cheers } = await prayerApi.cheer(id, index);
            patchGarden(id, { cheers });
        } catch (e) {
            deviceStore.unmarkCheered(id);
            setCheered((c) => {
                const next = { ...c };
                delete next[id];
                return next;
            });
            patchGarden(id, bump(-1));
            showToast(e.message);
        }
    };

    const joy = async (id) => {
        if (joyed[id]) return;
        deviceStore.markJoyed(id);
        setJoyed((j) => ({ ...j, [id]: true }));
        patchGarden(id, (p) => ({ joy: (p.joy || 0) + 1 }));
        try {
            const result = await prayerApi.joy(id);
            patchGarden(id, { joy: result.joy });
        } catch (e) {
            deviceStore.unmarkJoyed(id);
            setJoyed((j) => {
                const next = { ...j };
                delete next[id];
                return next;
            });
            patchGarden(id, (p) => ({ joy: Math.max(0, (p.joy || 1) - 1) }));
            showToast(e.message);
        }
    };

    /* ── 기도 부탁 ── */
    const submit = async (fields) => {
        setBusy('submit');
        try {
            const result = await prayerApi.submit({ ...fields, key });
            if (result.key && result.key !== key) {
                deviceStore.setKey(result.key);
                setKey(result.key);
            }
            setMine((m) => ({ status: 'ready', items: [...m.items, result.prayer] }));
            if (result.prayer.vis === 'public') changedRef.current = result.prayer.id;
            setView({ view: 'done', id: result.prayer.id });
        } catch (e) {
            showToast(e.message);
        } finally {
            setBusy(null);
        }
    };

    /* ── 부탁한 분 (내 기도 열쇠가 있는 기기) ── */
    const ownerRun = async (kind, run, done) => {
        if (!key) {
            showToast('이 기기에서는 바꿀 수 없는 기도예요. 내 기도 열쇠를 다시 불러와 주세요.');
            return;
        }
        setBusy(kind);
        try {
            done(await run());
        } catch (e) {
            showToast(e.message);
        } finally {
            setBusy(null);
        }
    };

    const finishOwned = (id, message) => {
        const backToMine = view?.fromMine;
        dropOwned(id);
        showToast(message);
        if (backToMine) setView({ view: 'mine' });
        else closeSheet();
    };

    const edit = (id, fields) => ownerRun('edit', () => prayerApi.edit(key, id, fields), (result) => {
        applyOwner(result);
        changedRef.current = id;
        setView((v) => ({ view: 'detail', id, fromMine: v?.fromMine }));
        showToast(result.prayer.editPending ? '고친 글을 보냈어요. 중보기도팀이 읽은 뒤 바뀌어요.' : '고쳤어요.');
    });

    const answer = (id, note) => ownerRun('answer', () => prayerApi.answer(key, id, note), (result) => {
        applyOwner(result);
        changedRef.current = id;
    });

    const extend = (id) => ownerRun('extend', () => prayerApi.extend(key, id), (result) => {
        applyOwner(result);
        changedRef.current = id;
        showToast(`2주 더 부탁했어요. ${formatDay(result.prayer.until)}까지 함께 기도해요.`);
    });

    const closePrayer = (id) => ownerRun('close', () => prayerApi.close(key, id), () => {
        finishOwned(id, '마무리했어요. 함께 기도해 주셔서 고마워요.');
    });

    const remove = (id) => ownerRun('delete', () => prayerApi.remove(key, id), () => {
        finishOwned(id, '지웠어요.');
    });

    /* ── 내 기도 · 열쇠 ── */
    const openMine = (opener) => {
        setHighlight([]);
        openView({ view: 'mine' }, opener);
        if (key) loadMine(key);
    };

    const openForm = (opener) => openView({ view: 'form' }, opener);

    // 다른 기기의 열쇠를 넣으면: 맞는 열쇠인지 먼저 보고, 이 기기에 다른 열쇠가 있으면 그 기도를 넣은 열쇠로 옮겨 하나로 묶는다
    const loadKey = async (digits, { fromLink = false } = {}) => {
        setBusy('key');
        setKeyError(null);
        const before = new Set(mine.items.map((p) => p.id));
        try {
            let result = await prayerApi.mine(digits);
            const oldKey = deviceStore.getKey();
            if (oldKey && oldKey !== digits) {
                try {
                    await prayerApi.merge(oldKey, digits);
                    result = await prayerApi.mine(digits);
                } catch (e) {
                    // 이 기기에 있던 열쇠가 이미 없어졌으면(다른 기기에서 묶었거나 새 열쇠를 받았으면) 옮길 기도가 없다
                    if (e.code !== 'no_old_key') throw e;
                }
            }
            deviceStore.setKey(digits);
            setKey(digits);
            setMine({ status: 'ready', items: result.prayers });
            setHighlight(result.prayers.filter((p) => !before.has(p.id)).map((p) => p.id));
            setView({ view: 'mine' });
            showToast(result.prayers.length ? '내 기도를 불러왔어요.' : '열쇠를 이 기기에 넣었어요.');
        } catch (e) {
            setKeyError(e.code === 'no_key' ? NO_KEY_TEXT : e.message);
            if (fromLink) setView({ view: 'keyLoad' });
        } finally {
            setBusy(null);
        }
    };

    const unlink = () => {
        deviceStore.clearKey();
        setKey(null);
        setMine({ status: 'idle', items: [] });
        setHighlight([]);
        showToast('이 기기에서 내 기도를 지웠어요.');
    };

    // 카카오톡·QR로 받은 링크(/prayer#k=12345678)로 들어오면 바로 불러온다. 열쇠는 읽자마자 주소에서 지운다
    const loadKeyRef = useRef(loadKey);
    loadKeyRef.current = loadKey;
    useEffect(() => {
        const digits = readKeyFromHash(location.hash);
        if (!digits || linkSeenRef.current === location.key) return;
        linkSeenRef.current = location.key;
        window.history.replaceState(window.history.state, '', `${location.pathname}${location.search}`);
        openView({ view: 'mine' }, null);
        loadKeyRef.current(digits, { fromLink: true });
    }, [location.key, location.hash, location.pathname, location.search, openView]);

    /* ── 아래 버튼 줄 ── */
    useEffect(() => {
        const hero = heroActionsRef.current;
        const end = endRef.current;
        if (!hero || !end || typeof IntersectionObserver === 'undefined') return undefined;
        let pastHero = false;
        let atEnd = false;
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.target === hero) pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
                else atEnd = entry.isIntersecting || entry.boundingClientRect.top < 0;
            });
            setDockOn(pastHero && !atEnd);
        });
        io.observe(hero);
        io.observe(end);
        return () => io.disconnect();
    }, []);

    /* ── 시트 안 ── */
    const detailItem = view && (view.view === 'detail' || view.view === 'edit' || view.view === 'done') ? findItem(view.id) : null;
    useEffect(() => {
        if (detailItem) lastItemRef.current = detailItem;
    });
    // 지우거나 마무리해서 목록에서 빠진 뒤에도, 시트가 닫히는 동안에는 보던 모습을 그대로 둔다
    const shownItem = detailItem || (view && lastItemRef.current?.id === view.id ? lastItemRef.current : null);

    let content = null;
    if (view?.view === 'detail' && shownItem) {
        content = (
            <PrayerDetail
                item={shownItem}
                titleId={titleId}
                fromMine={Boolean(view.fromMine)}
                prayed={prayed.has(shownItem.id)}
                cheeredIndex={cheered[shownItem.id]}
                joyed={Boolean(joyed[shownItem.id])}
                busy={busy}
                onPray={pray}
                onCheer={cheer}
                onJoy={joy}
                onEdit={(id) => setView((v) => ({ view: 'edit', id, fromMine: v?.fromMine }))}
                onAnswer={answer}
                onExtend={extend}
                onClosePrayer={closePrayer}
                onDelete={remove}
                onBackToMine={() => openMine()}
            />
        );
    } else if (view?.view === 'edit' && shownItem) {
        content = (
            <PrayerEditForm
                key={shownItem.id}
                item={shownItem}
                titleId={titleId}
                busy={busy === 'edit'}
                onSubmit={(fields) => edit(shownItem.id, fields)}
                onCancel={() => setView((v) => ({ view: 'detail', id: shownItem.id, fromMine: v?.fromMine }))}
            />
        );
    } else if (view?.view === 'form') {
        content = <PrayerRequestForm titleId={titleId} busy={busy === 'submit'} onSubmit={submit} />;
    } else if (view?.view === 'done' && shownItem) {
        content = (
            <PrayerDone
                item={shownItem}
                titleId={titleId}
                onClose={closeSheet}
                onKeySend={() => setView({ view: 'keySend' })}
            />
        );
    } else if (view?.view === 'mine') {
        content = (
            <PrayerMine
                titleId={titleId}
                list={mineList}
                keyValue={key}
                loading={busy === 'key' || (mine.status === 'loading' && !mine.items.length)}
                highlight={highlight}
                onOpen={(id) => setView({ view: 'detail', id, fromMine: true })}
                onKeySend={() => setView({ view: 'keySend' })}
                onKeyLoad={() => {
                    setKeyError(null);
                    setView({ view: 'keyLoad' });
                }}
                onUnlink={unlink}
            />
        );
    } else if (view?.view === 'keySend' && key) {
        content = <PrayerKeySend titleId={titleId} keyValue={key} onBack={() => openMine()} onToast={showToast} />;
    } else if (view?.view === 'keyLoad') {
        content = (
            <PrayerKeyLoad
                titleId={titleId}
                busy={busy === 'key'}
                error={keyError}
                merging={Boolean(key && mine.items.length)}
                onSubmit={(digits) => loadKey(digits)}
                onBack={() => openMine()}
                onTyping={() => setKeyError(null)}
            />
        );
    }

    /* ── 정원 ── */
    let sceneBody;
    if (garden.status === 'loading') {
        sceneBody = (
            <div className={styles.sceneState}>
                <EmptyBed cols={cols} />
                <p className={styles.stateText}>{GARDEN.loading}</p>
            </div>
        );
    } else if (garden.status === 'error') {
        sceneBody = (
            <div className={styles.sceneState}>
                <p className={styles.stateText}>{GARDEN.error}</p>
                <button type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={loadGarden}>다시 불러오기</button>
            </div>
        );
    } else if (!scene.growing.length && !scene.answered.length) {
        sceneBody = (
            <div className={styles.sceneState}>
                <EmptyBed cols={cols} />
                <p className={styles.stateTitle}>{GARDEN.emptyTitle}</p>
                <p className={styles.stateText}>{GARDEN.emptyText}</p>
                <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} onClick={(e) => openForm(e.currentTarget)}>기도 부탁하기</button>
            </div>
        );
    } else {
        const openDetail = (id, opener) => openView({ view: 'detail', id }, opener);
        sceneBody = (
            <>
                {scene.growing.length > 0 && (
                    <>
                        <p className={styles.hint}>{GARDEN.hint}</p>
                        <Beds items={scene.growing} cols={cols} onOpen={openDetail} />
                    </>
                )}
                {scene.answered.length > 0 && (
                    <>
                        <h3 className={styles.bedTitle}>{GARDEN.answeredTitle}</h3>
                        <Beds items={scene.answered} cols={cols} onOpen={openDetail} />
                    </>
                )}
            </>
        );
    }

    return (
        <div className={styles.page}>
            <PrayerArtDefs />

            {/* ① 첫 화면 */}
            <section className={styles.hero}>
                <PageTopGradient />
                <div className={styles.wrap}>
                    <h1 className={styles.heroTitle}>{GARDEN.title[0]}<br />{GARDEN.title[1]}</h1>
                    <p className={styles.heroLead}>{GARDEN.lead}</p>
                    <div ref={heroActionsRef} className={styles.heroActions}>
                        <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} onClick={(e) => openForm(e.currentTarget)}>
                            기도 부탁하기
                        </button>
                        <button type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={(e) => openMine(e.currentTarget)}>
                            내 기도
                        </button>
                    </div>
                </div>
            </section>

            {/* ② 오늘 물 준 화분 + 정원 */}
            <section className={styles.gardenSec} aria-labelledby="prayer-garden-title">
                <div className={styles.wrap}>
                    <h2 id="prayer-garden-title" className={styles.srOnly}>기도 제목</h2>
                    <Today count={prayed.size} />
                    <div ref={sceneRef} className={styles.scene} tabIndex={-1} aria-busy={garden.status === 'loading'}>
                        {sceneBody}
                    </div>
                </div>
            </section>

            {/* ③ 화요 중보기도회 · 말씀 */}
            <div className={styles.after}>
                <div className={styles.wrap}>
                    <div className={styles.afterInner}>
                        <div className={styles.tuesday}>
                            <PeopleIcon />
                            <p>{TUESDAY}</p>
                        </div>
                        <blockquote className={styles.verse}>
                            <p>{VERSE.text}</p>
                            <cite>{VERSE.cite}</cite>
                        </blockquote>
                    </div>
                </div>
            </div>
            <div ref={endRef} aria-hidden="true" />

            <Footer />

            {/* 아래 버튼 줄: 첫 화면 버튼이 지나가면 올라온다 */}
            <div className={`${styles.dock} ${dockOn ? styles.dockOn : ''}`}>
                <button type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={(e) => openMine(e.currentTarget)}>
                    내 기도
                </button>
                <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} onClick={(e) => openForm(e.currentTarget)}>
                    기도 부탁하기
                </button>
            </div>

            <PrayerSheet
                open={sheetOpen}
                labelledBy={titleId}
                viewKey={view ? `${view.view}:${view.id || ''}` : 'none'}
                onClose={closeSheet}
                onExited={onSheetExited}
            >
                {content}
            </PrayerSheet>

            {createPortal(
                <div className={`${ui.toast} ${toast.shown ? ui.toastShown : ''}`} role="status" aria-live="polite">
                    {toast.text}
                </div>,
                document.body,
            )}
        </div>
    );
};

export default PrayerPage;
