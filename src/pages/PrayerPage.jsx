import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import Footer from '../components/Footer';
import PrayerIsland from '../components/prayer/island/PrayerIsland';
import { isThanks, PATH_MAX, pathOf, walkOrder } from '../components/prayer/island/rules';
import { SAMPLE_FILL, SAMPLE_ISLES } from '../content/prayer';
import { useBackStep } from '../components/prayer/backStep';
import { dropAllDrafts, dropDraft } from '../components/prayer/drafts';
import PrayerSheet from '../components/prayer/PrayerSheet';
import PrayerDetail from '../components/prayer/PrayerDetail';
import { PrayerDone, PrayerEditForm, PrayerRequestForm } from '../components/prayer/PrayerForm';
import { PrayerKeyLoad, PrayerKeySend, PrayerMine } from '../components/prayer/PrayerMine';
import { deviceStore, formatDay, prayerApi, readKeyFromHash } from '../lib/prayers';
import ui from '../components/prayer/PrayerUI.module.css';
import styles from './PrayerPage.module.css';

// 중보기도 '기도 섬' (/prayer) — 시안 prototypes/prayer-island (2026-12-24 결정).
// 기도 제목 하나가 섬 하나. 섬의 편지를 읽고 '기도했어요'를 누르면 그 섬으로 가는 다리가 한 칸 놓인다 (island/PrayerIsland.jsx).
// 부탁한 분은 '내 기도 열쇠'(숫자 8자리)로 PC·휴대폰 어디서든 고치고, 지우고, 감사 편지를 보낸다 (로그인·연락처 없음).
// 열쇠를 다른 기기로 보내는 링크는 주소의 # 뒤에 열쇠를 둔다(/prayer#k=12345678). 읽은 뒤 주소에서 바로 지운다.
// 여기서는 불러오고 저장하는 일과 시트(부탁하기 · 내 기도 · 열쇠)를 맡는다.
const NO_KEY_TEXT = '맞는 열쇠가 없어요. 숫자를 다시 확인해 주세요. 부탁한 기도가 모두 지워지면 열쇠도 한 달 안에 없어져요.';
const MINE_WAIT = 2500; // 내 기도가 늦게 오면 이만큼만 기다리고 섬을 먼저 띄운다
const EMPTY = { status: 'loading', items: [], order: [], path: [], flowers: 0, samples: [] };

// 나중에 떠오른 섬을 넣는 자리: 길의 다섯째
const placeAt = (ids, id) => (ids.includes(id) ? ids : [...ids.slice(0, 4), id, ...ids.slice(4)]);

// 시트 안에서 한 걸음 앞 화면 (없으면 시트가 닫힌다). 휴대폰의 뒤로 가기가 이 길을 거꾸로 걷는다
const before = (at) => {
    if (at.view === 'edit') return { view: 'detail', id: at.id, fromMine: at.fromMine };
    if (at.view === 'keySend' || at.view === 'keyLoad' || (at.view === 'detail' && at.fromMine)) return { view: 'mine' };
    return null;
};
const stepsIn = (at) => (at ? 1 + stepsIn(before(at)) : 0);

const PrayerPage = () => {
    const location = useLocation();
    const titleId = useId();

    // order: 목록 차례 · path: 길에 띄운 섬. 들어왔을 때 한 번 정한다 (기도할 때마다 섬이 자리를 옮기면 누르려던 섬이 달아난다)
    const [board, setBoard] = useState(EMPTY);
    const [mine, setMine] = useState({ status: 'idle', items: [] });
    const [key, setKey] = useState(() => deviceStore.getKey());
    const [prayed, setPrayed] = useState(() => new Set(deviceStore.prayedToday()));
    const [tried, setTried] = useState(() => new Set()); // 다리를 놓아 본 예시 섬. 기기에도 서버에도 남기지 않는다
    const [cheered, setCheered] = useState(() => deviceStore.cheered());
    const [joyed, setJoyed] = useState(() => deviceStore.joyed());
    const [view, setView] = useState(null); // { view: 'detail' | 'form' | 'edit' | 'done' | 'mine' | 'keySend' | 'keyLoad', id, fromMine }
    const [sheetOpen, setSheetOpen] = useState(false);
    const [busy, setBusy] = useState(null);
    const [keyError, setKeyError] = useState(null);
    const [highlight, setHighlight] = useState([]);
    const [toast, setToast] = useState({ text: '', shown: false, top: false }); // top: 시트가 열려 있을 때 뜬 알림
    const [hoped, setHoped] = useState(() => deviceStore.waiting()); // 섬이 떠오르기를 기다리는 내 기도
    const [prayedWith, setPrayedWith] = useState(() => deviceStore.prayedWith()); // 이 기기에서 함께 기도한 섬 (감사 편지가 오면 알려 주려고)

    const openRef = useRef(false);
    const returnRef = useRef(null);
    const sceneRef = useRef(null); // 시트가 닫힌 뒤 섬에서 이어질 장면: { kind: 'thanks' | 'bloom' | 'visit', id }
    const lastItemRef = useRef(null);
    const toastTimer = useRef(null);
    const startedRef = useRef(false);
    const linkSeenRef = useRef(null);
    const islandRef = useRef(null);

    /* ── 알림 ── */
    const showToast = useCallback((text) => {
        clearTimeout(toastTimer.current);
        // 시트가 열려 있으면 화면 위에 뜬다 (아래에 뜨면 시트의 버튼을 가린다). 그사이 시트가 닫혀도 뜬 자리는 그대로
        setToast({ text, shown: true, top: openRef.current });
        toastTimer.current = setTimeout(() => {
            setToast((t) => ({ ...t, shown: false }));
            // 사라진 뒤 글을 비워 두면 같은 알림이 다시 떠도 화면 낭독기가 읽어 준다
            toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, text: '' })), 240);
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

    // 닫히고 나면 누른 섬(버튼)으로 초점을 돌려주고, 시트에서 한 일이 섬에서 이어지면 그 장면을 보여 준다
    const onSheetExited = () => {
        setView(null);
        setKeyError(null);
        const opener = returnRef.current;
        const scene = sceneRef.current;
        returnRef.current = null;
        sceneRef.current = null;
        if (opener?.isConnected) opener.focus({ preventScroll: true });
        if (opener && document.activeElement !== opener) islandRef.current?.focusHero(); // 눌렀던 단추가 없어졌거나 숨었을 때
        if (scene) setTimeout(() => islandRef.current?.[scene.kind](scene.id), 0);
    };

    /* ── 불러오기 ── */
    const setWaiting = useCallback((ids) => {
        deviceStore.setWaiting(ids);
        setHoped(ids);
    }, []);

    const keepPrayedWith = useCallback((ids) => {
        deviceStore.setPrayedWith(ids);
        setPrayedWith(ids);
    }, []);

    const loadMine = useCallback(async (digits) => {
        if (!digits) return [];
        setMine((m) => ({ ...m, status: m.items.length ? 'ready' : 'loading' }));
        try {
            const { prayers = [] } = await prayerApi.mine(digits);
            setMine({ status: 'ready', items: prayers });
            // 지웠거나 이미 끝난 기도는 더 기다리지 않는다
            const before = deviceStore.waiting();
            const still = before.filter((id) => prayers.some((p) => p.id === id && (p.status === 'pending' || p.status === 'open')));
            if (still.length !== before.length) setWaiting(still);
            return prayers;
        } catch (e) {
            if (e.code === 'no_key') {
                // 서버에 없는 열쇠(중보기도팀이 정리한 경우 등)는 이 기기에서도 내려놓는다
                deviceStore.clearKey();
                setKey(null);
                setMine({ status: 'idle', items: [] });
            } else {
                setMine((m) => ({ ...m, status: m.items.length ? 'ready' : 'error' }));
            }
            return [];
        }
    }, [setWaiting]);

    const load = useCallback(async () => {
        setBoard(EMPTY);
        const digits = deviceStore.getKey();
        const own = digits && !readKeyFromHash(window.location.hash) ? loadMine(digits) : [];
        try {
            const { prayers = [], flowers = 0 } = await prayerApi.list();
            const mineItems = await Promise.race([own, new Promise((ok) => { setTimeout(() => ok([]), MINE_WAIT); })]);
            const order = walkOrder(prayers, new Set(deviceStore.prayedToday()));
            // 함께 기도한 섬 가운데 이미 내려간 것은 잊고, 감사 편지가 온 섬은 길에 꼭 띄운다
            const shown = new Map(prayers.map((p) => [p.id, p]));
            const together = deviceStore.prayedWith().filter((id) => shown.has(id));
            keepPrayedWith(together);
            const letters = new Set(together.filter((id) => isThanks(shown.get(id)) && !deviceStore.joyed()[id]));
            setBoard({ status: 'ready', items: prayers, order, path: pathOf(order, new Set(mineItems.map((p) => p.id)), letters), flowers, samples: SAMPLE_ISLES.slice(0, Math.max(0, SAMPLE_FILL - prayers.length)) });
        } catch {
            setBoard({ ...EMPTY, status: 'error' });
        }
    }, [loadMine, keepPrayedWith]);

    useEffect(() => {
        if (startedRef.current) return;
        startedRef.current = true;
        load();
    }, [load]);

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

    // 떠 있는 섬 모두 (목록 차례대로). 처음 정한 차례에 없던 섬은 맨 뒤에, 예시 섬은 그보다 더 뒤에
    const listed = useMemo(() => {
        const byId = new Map(board.items.map((p) => [p.id, p]));
        const placed = new Set(board.order);
        return [...board.order, ...board.items.map((p) => p.id).filter((id) => !placed.has(id))]
            .map((id) => byId.get(id))
            .filter(Boolean)
            .map((p) => (mineById.has(p.id) ? { ...p, mine: true } : p))
            .concat(board.samples);
    }, [board, mineById]);
    const path = useMemo(() => [...board.path, ...board.samples.map((p) => p.id)], [board.path, board.samples]);

    // 중보기도팀이 읽고 있는 내 공개 기도: 아직 섬이 아니라 '내 기도'와 목록 맨 위에만 보인다
    const waiting = useMemo(
        () => mine.items.filter((p) => p.status === 'pending' && p.vis === 'public').reverse().map((p) => ({ ...p, mine: true })),
        [mine.items],
    );

    // 기다리던 내 기도가 섬으로 떠올랐으면 첫 화면에서 한 번 알려 준다
    const risen = useMemo(
        () => hoped.filter((id) => mineById.has(id) && board.items.some((p) => p.id === id && p.status === 'open')),
        [hoped, mineById, board.items],
    );
    const sawRisen = (id) => {
        if (hoped.includes(id)) setWaiting(hoped.filter((one) => one !== id));
    };

    // 함께 기도한 섬에 감사 편지가 왔으면, 읽을 때까지 첫 화면에서 알려 준다 (함께 기뻐했으면 이미 읽은 편지)
    const thanked = useMemo(
        () => prayedWith.filter((id) => !mineById.has(id) && !joyed[id] && board.items.some((p) => p.id === id && isThanks(p))),
        [prayedWith, mineById, joyed, board.items],
    );
    const readThanks = (id) => {
        const ids = deviceStore.prayedWith();
        if (ids.includes(id)) keepPrayedWith(ids.filter((one) => one !== id));
    };

    const mineList = useMemo(
        () => [...mine.items].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
        [mine.items],
    );

    // 내 기도는 부탁한 분께 보일 모양(고친 글 포함)에, 기도 · 마음 한마디 수는 섬의 최신 값을 쓴다
    const findItem = (id) => {
        const own = mineById.get(id);
        const pub = board.items.find((p) => p.id === id);
        if (own) return { ...own, ...(pub ? { count: pub.count, cheers: pub.cheers, joy: pub.joy } : {}), mine: true };
        return pub || null;
    };

    /* ── 바꾸기 도우미 ── */
    const addFlower = () => setBoard((b) => ({ ...b, flowers: b.flowers + 1 }));
    // 시트가 닫힌 뒤 이어질 장면. 앞서 마무리한 섬의 꽃이 아직 피지 않았으면 꽃밭의 수만 먼저 더해 둔다
    const queueScene = (scene) => {
        if (sceneRef.current?.kind === 'bloom') addFlower();
        sceneRef.current = scene;
    };
    const patchBoard = (id, patch) => setBoard((b) => ({
        ...b,
        items: b.items.map((p) => (p.id === id ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch) } : p)),
    }));

    // 부탁한 분이 바꾼 결과: 내 기도는 새 모양으로, 섬은 모두에게 보일 모양으로 (안 보이게 됐으면 내린다)
    const applyOwner = ({ prayer, public: shown }) => {
        setMine((m) => ({ ...m, items: m.items.map((p) => (p.id === prayer.id ? prayer : p)) }));
        setBoard((b) => {
            const has = b.items.some((p) => p.id === prayer.id);
            if (!shown) return has ? { ...b, items: b.items.filter((p) => p.id !== prayer.id) } : b;
            if (has) return { ...b, items: b.items.map((p) => (p.id === shown.id ? shown : p)) };
            return { ...b, items: [...b.items, shown], order: placeAt(b.order, shown.id), path: placeAt(b.path, shown.id).slice(0, PATH_MAX) };
        });
    };

    const dropOwned = (id) => {
        dropDraft(`edit:${id}`, `thanks:${id}`);
        setMine((m) => ({ ...m, items: m.items.filter((p) => p.id !== id) }));
        setBoard((b) => ({ ...b, items: b.items.filter((p) => p.id !== id) }));
    };

    /* ── 함께 기도하는 분: 화면을 먼저 바꾸고, 서버가 받지 못하면 되돌린다. 섬의 장면이 결과를 기다리므로 { ok, count } 를 돌려준다 ── */
    const pray = async (id) => {
        const sample = board.samples.find((p) => p.id === id);
        if (sample) {
            const count = sample.count + 1;
            setTried((s) => new Set(s).add(id));
            setBoard((b) => ({ ...b, samples: b.samples.map((p) => (p.id === id ? { ...p, count } : p)) }));
            return { ok: true, count };
        }
        if (prayed.has(id)) return { ok: false };
        deviceStore.markPrayed(id);
        setPrayed((s) => new Set(s).add(id));
        patchBoard(id, (p) => ({ count: (p.count || 0) + 1 }));
        try {
            const { count } = await prayerApi.pray(id);
            patchBoard(id, { count });
            const together = deviceStore.prayedWith();
            if (!together.includes(id)) keepPrayedWith([...together, id]);
            return { ok: true, count };
        } catch (e) {
            deviceStore.unmarkPrayed(id);
            setPrayed((s) => {
                const next = new Set(s);
                next.delete(id);
                return next;
            });
            patchBoard(id, (p) => ({ count: Math.max(0, (p.count || 1) - 1) }));
            showToast(e.message);
            return { ok: false };
        }
    };

    const cheer = async (id, index) => {
        if (cheered[id] != null) return;
        const bump = (step) => (p) => ({ cheers: [0, 1, 2].map((i) => Math.max(0, (p.cheers?.[i] || 0) + (i === index ? step : 0))) });
        deviceStore.markCheered(id, index);
        setCheered((c) => ({ ...c, [id]: index }));
        patchBoard(id, bump(1));
        try {
            const { cheers } = await prayerApi.cheer(id, index);
            patchBoard(id, { cheers });
        } catch (e) {
            deviceStore.unmarkCheered(id);
            setCheered((c) => {
                const next = { ...c };
                delete next[id];
                return next;
            });
            patchBoard(id, bump(-1));
            showToast(e.message);
        }
    };

    const joy = async (id) => {
        if (joyed[id]) return;
        deviceStore.markJoyed(id);
        setJoyed((j) => ({ ...j, [id]: true }));
        patchBoard(id, (p) => ({ joy: (p.joy || 0) + 1 }));
        try {
            const result = await prayerApi.joy(id);
            patchBoard(id, { joy: result.joy });
        } catch (e) {
            deviceStore.unmarkJoyed(id);
            setJoyed((j) => {
                const next = { ...j };
                delete next[id];
                return next;
            });
            patchBoard(id, (p) => ({ joy: Math.max(0, (p.joy || 1) - 1) }));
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
            if (result.prayer.vis === 'public' && result.prayer.status === 'pending') setWaiting([...hoped, result.prayer.id]);
            dropDraft('ask');
            if (openRef.current) setView({ view: 'done', id: result.prayer.id });
            else showToast('기도 부탁을 받았어요. ‘내 기도’에서 다시 볼 수 있어요.'); // 보내는 사이에 창을 닫았을 때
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
        dropOwned(id);
        if (view?.fromMine) setView({ view: 'mine' });
        else closeSheet();
        if (message) showToast(message); // 시트를 닫은 다음이라야 섬 화면의 알림 자리에 뜬다
    };

    const edit = (id, fields) => ownerRun('edit', () => prayerApi.edit(key, id, fields), (result) => {
        dropDraft(`edit:${id}`);
        applyOwner(result);
        setView((v) => ({ view: 'detail', id, fromMine: v?.fromMine }));
        showToast(result.prayer.editPending ? '고친 글을 보냈어요. 중보기도팀이 읽은 뒤 바뀌어요.' : '고쳤어요.');
    });

    const answer = (id, note) => ownerRun('answer', () => prayerApi.answer(key, id, note), (result) => {
        dropDraft(`thanks:${id}`);
        applyOwner(result);
        if (result.public) queueScene({ kind: 'thanks', id });
    });

    const extend = (id) => ownerRun('extend', () => prayerApi.extend(key, id), (result) => {
        applyOwner(result);
        showToast(`2주 더 부탁했어요. ${formatDay(result.prayer.until)}까지 함께 기도해요.`);
    });

    // 섬이 떠 있던 기도를 마무리하면, 시트가 닫힌 뒤 광장 꽃밭에 꽃이 한 송이 핀다
    const closePrayer = (id) => ownerRun('close', () => prayerApi.close(key, id), () => {
        const floating = board.items.some((p) => p.id === id);
        if (floating) queueScene({ kind: 'bloom', id });
        finishOwned(id, floating && !view?.fromMine ? '' : '마무리했어요. 함께 기도해 주셔서 고마워요.');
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

    useBackStep(sheetOpen ? stepsIn(view) : 0, (left) => {
        let to = view;
        while (to && stepsIn(to) > left) to = before(to);
        if (!to) closeSheet();
        else if (to.view === 'mine') openMine();
        else setView(to);
    });

    const openOwn = (id, opener) => {
        sawRisen(id);
        openView({ view: 'detail', id }, opener);
    };

    const visit = (id) => {
        queueScene({ kind: 'visit', id });
        closeSheet();
    };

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
        dropAllDrafts(); // 함께 쓰는 기기라면 쓰던 글도 남지 않게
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
                busy={busy}
                onVisit={view.fromMine && board.path.includes(shownItem.id) && board.items.some((p) => p.id === shownItem.id) ? visit : null}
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
                onCancel={() => {
                    dropDraft(`edit:${shownItem.id}`);
                    setView((v) => ({ view: 'detail', id: shownItem.id, fromMine: v?.fromMine }));
                }}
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

    return (
        <div className={styles.page}>
            <PrayerIsland
                ref={islandRef}
                status={board.status}
                listed={listed}
                path={path}
                waiting={waiting}
                flowers={board.flowers}
                risen={risen}
                thanked={thanked}
                prayed={prayed}
                tried={tried}
                cheered={cheered}
                joyed={joyed}
                asked={Boolean(key)}
                paused={sheetOpen}
                onPray={pray}
                onCheer={cheer}
                onJoy={joy}
                onOwn={openOwn}
                onAsk={openForm}
                onMine={openMine}
                onRetry={load}
                onRisen={sawRisen}
                onRead={readThanks}
                onBloomed={addFlower}
                onToast={showToast}
            />

            <Footer />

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
                <div
                    className={`${ui.toast} ${(toast.text ? toast.top : sheetOpen) ? ui.toastTop : ''} ${toast.shown ? ui.toastShown : ''}`}
                    role="status"
                    aria-live="polite"
                >
                    {toast.text}
                </div>,
                document.body,
            )}
        </div>
    );
};

export default PrayerPage;
