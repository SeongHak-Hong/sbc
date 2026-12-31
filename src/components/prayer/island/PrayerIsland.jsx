import React, { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import { GIFTS, HELLO, ISLAND, SAMPLE, TUESDAY, VERSE } from '../../../content/prayer';
import { deviceStore } from '../../../lib/prayers';
import { useBackStep } from '../backStep';
import { jumpPage, lockPage } from '../pageHold';
import { MENU_ART, PET_FACE } from './assets';
import { stillBox } from './frame';
import { Beat, NoteIcon, Paws, Still, TagFace } from './IslandBits';
import IslandList, { State } from './IslandList';
import Papers from './IslandPapers';
import { BRIDGE, GOAL, isSample, isThanks, labelOf, PET_NAMES, PETS, planksOf } from './rules';
import { SONGS } from './songs';
import { buzz, hush, inIsland, pickSong, play, setSound, songNow, soundOn, watchSong } from './sound';
import ui from '../PrayerUI.module.css';
import s from './Island.module.css';

// 기도 섬: 첫 화면(하늘 마을) → 내리면 섬길을 걸어요 → 마무리 글. 시안 prototypes/prayer-island (2026-12-24 결정).
// 기도 제목 하나가 섬 하나. 섬을 누르면 편지가 열리고, '기도했어요'를 누르면 그 섬으로 가는 다리가 한 칸 놓인다.
// 3D(three.js, 섬과 동물 모델)는 이 페이지에 들어왔을 때만 받는다. 받지 못하거나 쓸 수 없는 기기에서는 목록이 열린다.
// 무엇을 저장하고 되돌리는지는 PrayerPage 가 맡고, 여기서는 보여 주고 걷는 일만 한다.
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const NUMBERS = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'];
const BLANK = { id: null, title: '', lines: [], gifts: false, solo: false };
const REOPEN_WAIT = 1200; // 다리를 놓는 장면이 끝난 뒤 서버의 답을 기다려 주는 시간

const isEvening = () => {
    const asked = import.meta.env.DEV && new URLSearchParams(window.location.search).get('time'); // 개발 화면: ?time=eve
    if (asked) return asked === 'eve';
    const hour = new Date().getHours();
    return hour >= 18 || hour < 6;
};
const myPet = () => {
    const name = deviceStore.getPet();
    return PETS.includes(name) ? name : 'lamb';
};
const mySong = () => {
    const id = deviceStore.getSong();
    return SONGS.some((song) => song.id === id) ? id : null;
};

// 기도한 뒤에 하는 말. 다리가 이어진 것은 '함께 기도했다'는 뜻까지만이다 (기도가 응답됐다고 말하지 않는다)
const afterPray = (item, gifts) => {
    const n = planksOf(item);
    if (isSample(item)) {
        return n < BRIDGE
            ? { id: item.id, title: '다리가 한 칸 놓였어요', lines: ['한 사람이 기도할 때마다 이렇게 이어져요.', SAMPLE.did], gifts: false }
            : { id: item.id, title: '다리가 집까지 이어졌어요', lines: ['열두 번의 기도가 모이면 이렇게 이어져요.', SAMPLE.did], gifts: false };
    }
    if (n > BRIDGE) return { id: item.id, title: '다리 옆에 꽃이 피었어요', lines: [`벌써 기도가 ${n}번 모였어요.`], gifts };
    if (n === BRIDGE) {
        return { id: item.id, title: '다리가 집까지 이어졌어요', lines: ['열두 번의 기도가 모였어요.', '응답은 하나님께 맡기고, 계속 함께 기도해요.'], gifts };
    }
    return { id: item.id, title: '다리가 한 칸 놓였어요', lines: [`이제 ${n}칸이에요.`, `${BRIDGE - n}칸 더 놓이면 집까지 이어져요.`], gifts };
};

const PrayerIsland = ({
    ref,
    status, // 기도 제목: 'loading' | 'ready' | 'error'
    listed, // 떠 있는 섬 모두 (목록 차례대로, 내 기도에는 mine)
    path, // 길에 띄운 섬의 id
    waiting, // 중보기도팀이 읽고 있는 내 기도 (목록 맨 위에 '확인 중'으로)
    flowers, // 꽃밭의 꽃 = 끝난 기도 수
    risen, // 새로 떠오른 내 섬의 id
    thanked, // 함께 기도한 섬 가운데 감사 편지가 왔는데 아직 읽지 않은 것의 id
    prayed, // 오늘 기도한 섬
    tried, // 다리를 놓아 본 예시 섬 (이번 방문 동안만. 발자국에 세지 않는다)
    cheered,
    joyed,
    asked, // 이 기기에서 기도를 부탁한 적이 있는지 (내 기도 열쇠가 있는지)
    paused, // 시트가 덮고 있는 동안에는 3D 를 쉰다
    onPray,
    onCheer,
    onJoy,
    onOwn,
    onAsk,
    onMine,
    onRetry,
    onRisen,
    onRead,
    onBloomed,
    onToast,
}) => {
    const reduced = Boolean(useReducedMotion());
    const [saver] = useState(() => Boolean(navigator.connection?.saveData)); // 데이터를 아끼는 기기: 목록부터
    const [view, setView] = useState(saver ? 'list' : 'isle');
    const [want3d, setWant3d] = useState(!saver);
    const [stage3d, setStage3d] = useState('loading'); // 'loading' | 'ready' | 'failed'
    const [slow, setSlow] = useState(false);
    const [soon, setSoon] = useState(false); // 섬이 뜨기 전에 '섬으로 걸어가기'를 눌렀는지
    const [still, setStill] = useState(null); // 3D 를 받는 동안 보여 줄 그림의 자리
    const [shape, setShape] = useState({ wide: false, low: false });
    const [tiles, setTiles] = useState(false); // 위쪽 도구를 세로 그림 단추로 세울 자리가 있는지 (넓고 낮지 않은 화면)
    const [open, setOpen] = useState(null); // 'letter' | 'done' | 'bell' | 'pets' | 'songs'
    const [scene, setScene] = useState(false); // 섬 앞에 가 있는 동안 (첫 화면 글 · 이름표 · 위쪽 도구를 치운다)
    const [letterId, setLetterId] = useState(null);
    const [done, setDone] = useState(BLANK);
    const [rang, setRang] = useState(() => deviceStore.bellToday());
    const [pet, setPet] = useState(myPet);
    const [sound, setSoundOn] = useState(soundOn);
    const [song, setSong] = useState(mySong); // 고른 찬양 (null 이면 모두 이어 듣기)
    const flowing = useSyncExternalStore(watchSong, songNow); // 지금 흐르는 찬양
    const [evening] = useState(isEvening);
    const [untold, setUntold] = useState(() => !deviceStore.beenHere()); // 처음 온 기기: 편지를 한 번 열 때까지 첫 섬에 누르는 법을 적어 둔다

    const rootRef = useRef(null);
    const hostRef = useRef(null);
    const heroRef = useRef(null);
    const heroTextRef = useRef(null);
    const heroGoRef = useRef(null);
    const trailRef = useRef(null);
    const closingRef = useRef(null);
    const endRef = useRef(null);
    const tagsRef = useRef(null);
    const menuRef = useRef(null);
    const papers = useRef({});
    const stageRef = useRef(null);
    const openerRef = useRef(null);
    const busy = useRef(false); // 장면이 펼쳐지는 중
    const leaving = useRef(false); // 장면이 펼쳐지는 사이에 뒤로 가기를 눌렀는지 (장면이 끝나면 창을 열지 않고 닫는다)
    const turn = useRef(0); // 기다리는 사이에 다른 일이 시작됐는지
    const savedY = useRef(0);
    const landing = useRef(null); // 목록을 열 때 맨 위 대신 보여 줄 카드
    const helloN = useRef(0);

    const failed = stage3d === 'failed';
    const listMode = failed || view === 'list';
    const ready = stage3d === 'ready' && status !== 'loading';
    const locked = Boolean(open) || scene;

    const byId = useMemo(() => new Map(listed.map((p) => [p.id, p])), [listed]);
    const walk = useMemo(() => path.map((id) => byId.get(id)).filter(Boolean), [path, byId]);
    const isles = useMemo(() => walk.map((p) => ({
        id: p.id,
        planks: planksOf(p),
        thanks: isThanks(p),
        gifts: GIFTS.filter((gift, i) => p.cheers?.[i] > 0).map((gift) => gift.kind),
    })), [walk]);
    const letter = byId.get(letterId) || null;
    const total = useMemo(() => listed.reduce((sum, p) => sum + (isSample(p) ? 0 : planksOf(p)), 0), [listed]);
    const rest = useMemo(() => listed.filter((p) => !path.includes(p.id)), [listed, path]); // 길에 다 뜨지 못한 기도 제목
    const samplesOnly = listed.length > 0 && listed.every(isSample);
    const didPray = (id) => prayed.has(id) || tried.has(id);
    const hintId = untold ? walk.find((p) => !p.mine)?.id : null;

    /* ── 다음에 걸을 섬: 오늘 아직 들르지 않은 섬. 다섯 섬을 걸었거나 모두 걸었으면 종이 먼저 울린다 (하루 한 번) ── */
    const row = listMode ? listed.map((p) => p.id) : walk.map((p) => p.id);
    const canGo = (id) => {
        const p = byId.get(id);
        return !p.mine && id !== letterId && (isThanks(p) ? !joyed[id] : !didPray(id));
    };
    const from = row.indexOf(letterId);
    const ahead = [...row.slice(from + 1), ...row.slice(0, Math.max(0, from))].filter(canGo);
    const realNext = ahead.find((id) => !isSample(byId.get(id))) || null;
    const nextId = realNext || ahead[0] || null; // 예시 섬은 실제 섬을 모두 걸은 뒤에
    const bellDue = !rang && (prayed.size >= GOAL || (prayed.size > 0 && !realNext));

    // 기다렸다가 이어지는 일(장면 · 서버의 답)은 그때의 값을 봐야 한다
    const live = useRef(null);
    useLayoutEffect(() => {
        live.current = { isles, pet, evening, flowers, reduced, ready, idle: !locked && !paused && !listMode };
    });

    /* ── 3D 띄우기 ── */
    useEffect(() => {
        if (!want3d) return undefined;
        const quit = new AbortController();
        let mounted = null;
        let lost = 0;
        const fail = (reason) => {
            if (quit.signal.aborted) return;
            console.warn('기도 섬을 띄우지 못해 목록으로 보여 줘요.', reason);
            quit.abort();
            mounted?.destroy();
            stageRef.current = null;
            busy.current = false;
            leaving.current = false;
            turn.current += 1;
            setOpen(null);
            setScene(false);
            setStage3d('failed');
        };
        const now = live.current;
        import('./stage.js').then(({ mountStage }) => mountStage({
            els: {
                root: rootRef.current,
                host: hostRef.current,
                hero: heroRef.current,
                heroText: heroTextRef.current,
                heroGo: heroGoRef.current,
                trail: trailRef.current,
                closing: closingRef.current,
                tags: tagsRef.current,
                menu: menuRef.current,
            },
            isles: now.isles,
            pet: now.pet,
            eve: now.evening,
            flowers: now.flowers,
            reduced: now.reduced,
            signal: quit.signal,
            onShape: setShape,
            // 기기가 3D 자리를 거둬 가면 잠깐 기다려 보고, 돌아오지 않으면 목록으로
            onLost: (gone) => {
                clearTimeout(lost);
                if (gone) lost = setTimeout(() => fail('3D 자리를 잃었어요'), 2500);
            },
        })).then((stage) => {
            if (!stage) return;
            if (quit.signal.aborted) {
                stage.destroy();
                return;
            }
            mounted = stage;
            stageRef.current = stage;
            if (import.meta.env.DEV) window.__stage = stage;
            setStage3d('ready');
        }).catch(fail);
        return () => {
            clearTimeout(lost);
            quit.abort();
            mounted?.destroy();
            stageRef.current = null;
        };
    }, [want3d]);

    // 섬을 띄우는 데 오래 걸리면 목록으로 먼저 볼 수 있게 한다
    useEffect(() => {
        if (!want3d || ready || listMode) return undefined;
        const timer = setTimeout(() => setSlow(true), 5000);
        return () => clearTimeout(timer);
    }, [want3d, ready, listMode]);

    /* ── 기도 제목이 바뀌면 섬과 이름표도 ── */
    useEffect(() => {
        if (stage3d === 'ready') stageRef.current?.setIsles(isles);
    }, [stage3d, isles]);
    useEffect(() => {
        if (stage3d === 'ready') stageRef.current?.syncTags();
    }, [stage3d, walk, prayed, tried, hintId]);
    useEffect(() => {
        if (stage3d === 'ready') stageRef.current?.setBed(flowers);
    }, [stage3d, flowers]);
    useEffect(() => {
        if (stage3d === 'ready') stageRef.current?.setActive(!listMode && !paused);
    }, [stage3d, listMode, paused]);

    /* ── 찬양: 섬에 있는 동안만 흐르고, 편지나 시트를 열면 작아진다 ── */
    useEffect(() => {
        inIsland(true);
        return () => inIsland(false);
    }, []);
    useEffect(() => {
        hush(paused || open === 'letter');
    }, [paused, open]);

    // 기다리는 사이에 '섬으로 걸어가기'를 눌렀으면, 섬이 뜬 뒤 걸어간다. 그사이 다른 것을 열었거나 스스로 내려갔으면 두고 본다
    useEffect(() => {
        if (!ready || !soon) return undefined;
        const timer = setTimeout(() => {
            setSoon(false);
            if (live.current.idle && window.scrollY < 60) stageRef.current?.goIsle(null, true);
        }, 900); // 하늘 마을이 한 번 보이고 나서
        return () => clearTimeout(timer);
    }, [ready, soon]);

    /* ── 화면 모양과 자리 (3D 가 뜨기 전에도 첫 화면 글이 제자리에 있게) ── */
    useLayoutEffect(() => {
        const measure = () => {
            const w = rootRef.current.clientWidth;
            const h = hostRef.current.clientHeight || window.innerHeight; // 목록에서는 장면이 숨어 있어 크기가 없다
            const wide = w / h >= 1.1;
            rootRef.current.dataset.wide = wide ? '1' : '0';
            // 그림 단추 넷이 위아래로 들어갈 높이. 목록에서는 카드 옆에 설 자리까지 (글씨를 크게 쓰면 단추도 커져서 rem 으로 잰다)
            const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
            setTiles(wide && h >= Math.max(560, 28 * rem) && (!listMode || w >= 60 * rem));
            // 3D 와 같은 셈으로 그림을 놓는다 (stage.js 의 layout 처럼 휴대폰은 첫 화면 단추 아래, 넓은 화면은 머리말 아래부터)
            if (live.current.ready || listMode) return;
            setStill(stillBox(w, h, wide ? 4 * rem : heroGoRef.current.getBoundingClientRect().bottom - heroRef.current.getBoundingClientRect().top));
        };
        measure();
        let gone = false;
        document.fonts?.ready.then(() => {
            if (!gone) measure(); // 글꼴이 오면 단추 자리가 달라진다
        });
        window.addEventListener('resize', measure);
        return () => {
            gone = true;
            window.removeEventListener('resize', measure);
        };
    }, [listMode]);

    // 머리말(Header)이 숨으면 위쪽 도구가 그 자리로 올라간다. 머리말과 같은 규칙: 내리면 숨고, 올리면 나온다
    useEffect(() => {
        const root = rootRef.current;
        let last = window.scrollY;
        const onScroll = () => {
            const y = window.scrollY;
            if (y <= 0 || y < last) root.dataset.head = '1';
            else if (y > last && y > 50) root.dataset.head = '0';
            last = y;
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // 마무리 글이 아래 단추 자리까지 올라오면 아래 단추를(마무리 글에도 '기도 부탁하기'가 있다), 페이지 끝(푸터)에 닿으면 위쪽 도구를 치운다
    useEffect(() => {
        const root = rootRef.current;
        const ask = new IntersectionObserver(([e]) => { root.dataset.ask = e.isIntersecting || e.boundingClientRect.top < 0 ? '1' : '0'; }, { rootMargin: '0px 0px -88px 0px' });
        const end = new IntersectionObserver(([e]) => { root.dataset.end = e.boundingClientRect.top < window.innerHeight * 0.55 ? '1' : '0'; }, { rootMargin: '0px 0px -45% 0px' });
        ask.observe(closingRef.current);
        end.observe(endRef.current);
        return () => {
            ask.disconnect();
            end.disconnect();
        };
    }, []);

    useEffect(() => (locked ? lockPage() : undefined), [locked]);

    // 목록과 섬길을 오갈 때: 목록은 맨 위부터(길 끝에서 왔으면 길에 없던 첫 카드부터), 섬길은 걷던 자리로
    const wasList = useRef(listMode);
    useLayoutEffect(() => {
        if (wasList.current === listMode) return;
        wasList.current = listMode;
        const card = listMode && landing.current ? rootRef.current.querySelector(`[data-prayer-id="${landing.current}"]`) : null;
        landing.current = null;
        if (!card) {
            jumpPage(listMode ? 0 : savedY.current);
            return;
        }
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        jumpPage(card.getBoundingClientRect().top + window.scrollY - 5.5 * rem); // 머리말 아래로 조금 내려서
        card.focus({ preventScroll: true });
    }, [listMode]);

    /* ── 편지 ── */
    const on3d = (id) => {
        const stage = listMode ? null : stageRef.current;
        return stage && (id === undefined || stage.has(id)) ? stage : null;
    };
    const showWith = (stage, key, area) => stage.free(papers.current[key], area);

    // 편지가 펼쳐지면: 처음 온 분께 붙여 둔 말을 떼고, 기다리던 감사 편지였으면 읽은 것으로 한다
    const markRead = (id) => {
        setUntold(false);
        if (isThanks(byId.get(id))) onRead(id);
    };

    // walkTo: 첫 화면의 알림에서 왔을 때 (그 섬이 길 저편에 있어서 먼저 그 앞으로 간다)
    const openLetter = (id, opener, walkTo = false) => {
        const item = byId.get(id);
        if (busy.current || open || scene) return;
        // 내가 부탁한 기도는 고치기 · 감사 편지가 있는 시트로 (확인 중인 기도도)
        if (!item || item.mine) {
            onOwn(id, opener);
            return;
        }
        turn.current += 1;
        const my = turn.current;
        openerRef.current = opener || null;
        const stage = on3d(id);
        if (!stage) {
            setLetterId(id);
            setOpen('letter');
            markRead(id);
            return;
        }
        flushSync(() => {
            setLetterId(id);
            setScene(true);
        });
        markRead(id);
        showWith(stage, 'letter', 'letter');
        if (walkTo) stage.goIsle(id);
        stage.openIsle(id);
        wait(reduced ? 0 : walkTo ? 640 : 420).then(() => {
            if (turn.current === my) setOpen('letter');
        });
    };

    // 창을 닫고, 창을 열었던 단추로 초점을 돌려준다 (창이 열린 동안 가려 두는 단추라 먼저 다시 보이게 한다)
    const putAway = () => {
        flushSync(() => {
            setOpen(null);
            setScene(false);
        });
        if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true });
        else if (openerRef.current && !listMode) heroGoRef.current.firstElementChild.focus({ preventScroll: true }); // 읽고 나면 없어지는 첫 화면의 알림
    };
    const shut = async (was, staged = scene) => {
        turn.current += 1;
        const my = turn.current;
        const stage = on3d();
        if (!stage || !staged) {
            putAway();
            return;
        }
        setOpen(null);
        setScene(false);
        if (was === 'bell' || !letterId) stage.toTop();
        else stage.goIsle(letterId);
        await stage.closeIsle();
        if (turn.current === my && was !== 'bell' && letterId) stage.focusTag(letterId);
    };
    const close = () => {
        if (!busy.current && (open || scene)) shut(open);
    };
    // 장면이 끝났을 때: 그사이 뒤로 가기를 눌렀으면 다음 창을 열지 않고 섬길로 돌아간다
    const left = (was, stage) => {
        if (!leaving.current) return false;
        leaving.current = false;
        shut(was, Boolean(stage));
        return true;
    };

    const backToLetter = (id) => {
        const stage = on3d(id);
        if (stage) {
            showWith(stage, 'letter', 'letter');
            stage.openIsle(id);
        }
        setOpen('letter');
    };

    /* ── 기도했어요: 다리가 놓이는 장면과 서버에 알리는 일이 함께 간다. 서버가 받지 못하면 칸이 돌아가고 편지로 돌아온다 ── */
    const pray = async () => {
        const item = letter;
        if (!item || busy.current || didPray(item.id)) return;
        busy.current = true;
        turn.current += 1;
        const my = turn.current;
        buzz(10);
        const gifts = cheered[item.id] == null;
        flushSync(() => setDone(afterPray({ ...item, count: (item.count || 0) + 1 }, gifts)));
        const stage = on3d(item.id);
        let walked = null;
        if (stage) {
            showWith(stage, 'done', 'bridge');
            setOpen(null);
            walked = stage.layOne(item.id, {
                land: () => { play.plank(); buzz(16); },
                step: () => play.step(),
                light: () => play.light(),
            });
        } else play.plank();
        const sent = onPray(item.id);
        await walked;
        const answer = await Promise.race([sent, wait(stage ? REOPEN_WAIT : 0)]);
        busy.current = false;
        if (turn.current !== my || left('done', stage)) return;
        if (answer && !answer.ok) {
            backToLetter(item.id);
            return;
        }
        if (answer) setDone(afterPray({ ...item, count: answer.count }, gifts));
        setOpen('done');
        if (!answer) {
            sent.then((late) => {
                if (!late.ok && turn.current === my) backToLetter(item.id);
            });
        }
    };

    const rejoice = async () => {
        const item = letter;
        if (!item || busy.current || joyed[item.id]) return;
        busy.current = true;
        turn.current += 1;
        const my = turn.current;
        buzz(10);
        flushSync(() => setDone({ id: item.id, title: '함께 기뻐해 주셔서 고마워요', lines: [`기도가 ${planksOf(item)}번 모인 섬이에요.`], gifts: false }));
        const stage = on3d(item.id);
        play.bloom();
        onJoy(item.id);
        if (stage) {
            showWith(stage, 'done', 'bridge');
            setOpen(null);
            await stage.rejoice(item.id);
        }
        busy.current = false;
        if (turn.current === my && !left('done', stage)) setOpen('done');
    };

    // 오늘 이미 기도한 섬에 선물만 두고 가기
    const openGifts = async () => {
        if (!letter || busy.current) return;
        turn.current += 1;
        const my = turn.current;
        flushSync(() => setDone({ id: letter.id, title: '오늘 이 섬에서 기도했어요', lines: ['내일 다시 오면 다리를 한 칸 더 놓을 수 있어요.'], gifts: true }));
        const stage = on3d(letter.id);
        if (stage) {
            showWith(stage, 'done', 'bridge');
            setOpen(null);
            await stage.visit(letter.id);
        }
        if (turn.current === my) setOpen('done');
    };

    const giveGift = (index) => {
        if (cheered[done.id] != null) return;
        on3d(done.id)?.addGift(done.id, GIFTS[index].kind);
        play.bloom();
        buzz(10);
        onCheer(done.id, index);
    };

    const ring = async () => {
        deviceStore.markBell();
        setRang(true);
        turn.current += 1;
        const my = turn.current;
        const stage = on3d();
        const bell = () => { play.bell(); buzz(30); };
        if (stage) {
            setScene(true);
            busy.current = true;
            showWith(stage, 'bell', 'bell');
            setOpen(null);
            await stage.ring(bell);
            await wait(reduced ? 200 : 1300);
            busy.current = false;
        } else bell();
        if (turn.current === my && !left('bell', stage)) setOpen('bell');
    };

    const next = async () => {
        if (busy.current) return;
        if (bellDue) {
            ring();
            return;
        }
        if (!nextId) {
            close();
            return;
        }
        turn.current += 1;
        const my = turn.current;
        const stage = on3d(nextId);
        flushSync(() => {
            setLetterId(nextId);
            setOpen(stage ? null : 'letter');
            setScene(Boolean(stage));
        });
        markRead(nextId);
        if (!stage) return;
        showWith(stage, 'letter', 'letter');
        stage.goIsle(nextId);
        stage.openIsle(nextId);
        await wait(reduced ? 0 : 640);
        if (turn.current === my) setOpen('letter');
    };

    /* ── 시트에서 이어지는 장면 (PrayerPage 가 시트를 닫은 뒤 부른다) ── */
    const playScene = async (text, run, id = null) => {
        const stage = on3d();
        turn.current += 1;
        const my = turn.current;
        busy.current = true;
        flushSync(() => {
            setLetterId(id);
            setScene(true);
            if (text) setDone({ ...BLANK, ...text, solo: true });
        });
        showWith(stage, 'done', 'bridge');
        await run(stage);
        busy.current = false;
        if (turn.current !== my) return;
        const stay = !leaving.current;
        leaving.current = false;
        if (text && stay) {
            setOpen('done');
            return;
        }
        setScene(false);
        stage.closeIsle();
    };
    useImperativeHandle(ref, () => ({
        /** 눌렀던 첫 화면 단추가 없어졌을 때 (이 기기에서 내 기도를 지운 뒤) 초점이 돌아갈 자리 */
        focusHero() {
            if (heroRef.current.getBoundingClientRect().bottom > 0) heroGoRef.current.firstElementChild.focus({ preventScroll: true });
        },
        /** 내가 감사 편지를 보낸 섬에 꽃잎이 날려요 */
        thanks(id) {
            if (busy.current || open || !on3d(id)) return;
            playScene(null, (stage) => {
                stage.goIsle(id);
                play.bloom();
                return stage.rejoice(id);
            }, id);
        },
        /** 마무리한 섬이 길에서 내려가고, 광장 꽃밭에 꽃이 한 송이 피어요 */
        async bloom() {
            if (busy.current || open || !on3d()) {
                onBloomed();
                onToast('마무리했어요. 함께한 기도는 꽃밭에 꽃으로 남아요.');
                return;
            }
            await playScene({ title: '꽃밭에 꽃이 한 송이 피었어요', lines: ['마무리한 섬은 길에서 내려가요.', '함께한 기도는 이렇게 꽃으로 남아요.'] }, (stage) => stage.bloom(() => {
                play.bloom();
                buzz(10);
            }));
            onBloomed();
        },
        /** '내 기도'의 '내 섬 보기' (목록에서는 그 카드로) */
        visit(id) {
            const stage = on3d(id);
            if (stage) {
                stage.goIsle(id, true);
                return;
            }
            const card = rootRef.current.querySelector(`[data-prayer-id="${id}"]`);
            card?.scrollIntoView({ block: 'center', behavior: 'instant' });
            card?.focus({ preventScroll: true });
        },
    }));

    const rise = (id, opener) => {
        const item = byId.get(id);
        if (!item || busy.current || open) return;
        onRisen(id);
        if (!on3d(id)) {
            onOwn(id, opener);
            return;
        }
        const n = item.count || 0;
        playScene({
            title: '내 섬이 떠올랐어요',
            lines: n
                ? ['중보기도팀이 첫 칸을 놓았어요.', `그 뒤로 이웃들의 기도가 ${n}번 모였어요.`]
                : ['중보기도팀이 첫 칸을 놓았어요.', '이제 이웃들이 한 칸씩 이어 갈 거예요.'],
        }, (stage) => stage.rise(id), id);
    };

    /* ── 위쪽 도구 · 화면 누르기 ── */
    const openPets = (opener) => {
        if (busy.current || open) return;
        openerRef.current = opener || null;
        setOpen('pets');
    };
    const choosePet = (name) => {
        setPet(name);
        deviceStore.setPet(name);
        stageRef.current?.setPet(name);
        play.step();
        turn.current += 1;
        const my = turn.current;
        wait(reduced ? 0 : 260).then(() => {
            if (turn.current === my) putAway();
        });
    };
    // 찬양: 누르면 바로 흐르고, 곡을 고르거나 끄는 창이 함께 열린다
    const listen = (id) => {
        setSong(id);
        deviceStore.setSong(id);
        pickSong(id);
        const title = setSound(true);
        setSoundOn(Boolean(title));
        if (!title) onToast(ISLAND.songError);
        play.step();
    };
    const openSongs = (opener) => {
        if (busy.current || open) return;
        openerRef.current = opener || null;
        setOpen('songs');
        if (!sound) listen(song);
    };
    const quiet = () => {
        setSoundOn(false);
        setSound(false);
        close();
    };
    const toggleView = () => {
        if (listMode) {
            setWant3d(true);
            setView('isle');
        } else {
            savedY.current = window.scrollY;
            setView('list');
        }
    };
    const openRest = () => {
        landing.current = rest[0].id;
        toggleView();
    };
    const goWalk = () => {
        if (ready) stageRef.current?.goIsle(null, true);
        else setSoon(true);
    };

    /* ── 휴대폰의 뒤로 가기: 펼친 편지나 창을 닫고, 목록에서는 섬길로 돌아간다 (처음부터 목록이 열리는 기기는 그 반대) ── */
    useBackStep(!failed && view !== (saver ? 'list' : 'isle') ? 1 : 0, toggleView);
    useBackStep(open || scene ? 1 : 0, () => {
        if (busy.current) {
            leaving.current = true;
            return false;
        }
        close();
        return true;
    });
    const tapScene = (e) => {
        const stage = on3d();
        if (!stage || busy.current || locked || e.target.closest('button')) return;
        const hit = stage.tap(e.clientX, e.clientY);
        if (hit.pal) {
            stage.hello(hit.pal, HELLO[helloN.current % HELLO.length]);
            helloN.current += 1;
            play.step();
            buzz(8);
        } else if (hit.bed) {
            play.bloom();
            buzz(8);
            onToast(flowers ? ISLAND.bed : ISLAND.bedEmpty);
        } else if (hit.me) openPets();
        else if (hit.isle) openLetter(hit.isle);
    };

    const petLabel = `오늘 걸은 섬 ${prayed.size}곳. 내 동물은 ${PET_NAMES[pet]}. 누르면 동물을 바꿀 수 있어요.`;
    const gave = cheered[open === 'letter' ? letterId : done.id];
    const news = risen.find((id) => byId.has(id));
    const mail = news ? null : thanked.find((id) => byId.has(id));
    // 첫 화면 단추 아래 한 줄: 섬이 뜰 때까지는 기다리는 말, 그 뒤에는 모인 기도 수
    const waitLine = soon ? ISLAND.soon : ISLAND.loading;
    let countLine = '';
    if (status === 'ready') {
        if (total > 0) countLine = ISLAND.count(total);
        else if (samplesOnly) countLine = ISLAND.sampleLine;
    }

    return (
        <div
            ref={rootRef}
            className={s.root}
            data-view={listMode ? 'list' : 'isle'}
            data-time={evening ? 'eve' : 'day'}
            data-ready={ready ? '1' : '0'}
            data-scene={scene ? '1' : '0'}
            data-paper={open ? '1' : '0'}
            data-menu={tiles ? 'tile' : 'row'}
        >
            {/* 위쪽 도구. 넓은 화면에서는 첫 화면부터 보여서, 키보드로도 먼저 닿게 맨 앞에 둔다.
                화면이 넓으면 세로 그림 단추(tile), 아니면 한 줄(chip). 같은 단추가 모양만 바꿔서 초점이 남는다.
                '기도 부탁'은 세로일 때만 여기에 있고, 한 줄일 때는 첫 화면의 글 아래와 화면 아래에 있다 */}
            <div className={s.hud}>
                {failed ? (
                    <span className={s.today}><Paws count={prayed.size} /><span className={s.srOnly}>오늘 걸은 섬 {prayed.size}곳</span></span>
                ) : (
                    <button type="button" className={s.today} data-pet="" aria-label={petLabel} onClick={(e) => openPets(e.currentTarget)}>
                        <img className={s.todayPet} src={PET_FACE[pet]} width="44" height="44" alt="" />
                        <Paws count={prayed.size} />
                    </button>
                )}
                <div ref={menuRef} className={s.menu}>
                    <button
                        type="button"
                        className={tiles ? s.tile : `${s.chip} ${s.chipIcon}`}
                        aria-haspopup="dialog"
                        aria-label={sound ? `${tiles ? '곡' : '찬양'} 고르기와 끄기` : '찬양 듣기'}
                        onClick={(e) => openSongs(e.currentTarget)}
                    >
                        {tiles ? (
                            <>
                                <img src={MENU_ART.song} width="40" height="40" alt="" data-on={sound ? '' : undefined} />
                                <span>{sound ? '곡 고르기' : '찬양 듣기'}</span>
                            </>
                        ) : (
                            <>
                                {sound ? <Beat /> : <NoteIcon />}
                                <span className={s.chipWord}><span>{sound ? '찬양 고르기' : '찬양 듣기'}</span></span>
                            </>
                        )}
                    </button>
                    {!failed && (
                        <button type="button" className={tiles ? s.tile : s.chip} onClick={toggleView}>
                            {/* 그림 두 장을 함께 받아 두어, 처음 바꿀 때도 빈 칸이 보이지 않게 */}
                            {tiles && <img src={MENU_ART.list} width="40" height="40" alt="" hidden={listMode} />}
                            {tiles && <img src={MENU_ART.isle} width="40" height="40" alt="" hidden={!listMode} />}
                            <span>{listMode ? '섬으로' : '목록'}</span>
                        </button>
                    )}
                    {tiles && (
                        <button type="button" className={s.tile} onClick={(e) => onAsk(e.currentTarget)}>
                            <img src={MENU_ART.ask} width="40" height="40" alt="" />
                            <span>기도 부탁</span>
                        </button>
                    )}
                    {(tiles || asked) && (
                        <button type="button" className={tiles ? s.tile : `${s.chip} ${s.chipMine}`} data-later={asked ? undefined : ''} onClick={(e) => onMine(e.currentTarget)}>
                            {tiles && <img src={MENU_ART.mine} width="40" height="40" alt="" />}
                            <span>내 기도</span>
                        </button>
                    )}
                </div>
            </div>

            <div className={s.isle}>
                {/* 화면에 붙어 있는 3D 장면과 이름표. 페이지를 내린 만큼 섬길을 걷고, 푸터가 올라오면 함께 밀려 올라간다 (stage.js) */}
                <div className={s.track}><div className={s.stage}>
                    {want3d && !failed && still && <Still key={still.wide ? 'wide' : 'tall'} box={still} evening={evening} />}
                    <div ref={hostRef} className={s.host} onClick={tapScene} />
                    <ol ref={tagsRef} className={s.tags} aria-label="기도 섬">
                        {walk.map((p) => (
                            <li key={p.id} className={s.tag} data-isle={p.id}>
                                <button
                                    type="button"
                                    className={s.tagBtn}
                                    data-did={didPray(p.id) ? '' : undefined}
                                    aria-label={labelOf(p, didPray(p.id))}
                                    onClick={(e) => openLetter(p.id, e.currentTarget)}
                                >
                                    <TagFace item={p} hint={p.id === hintId} />
                                </button>
                            </li>
                        ))}
                        <li className={s.meTag} data-me="" aria-hidden="true"><span>나</span></li>
                        <li className={`${s.meTag} ${s.hello}`} data-hello="" aria-hidden="true"><span /></li>
                    </ol>
                </div></div>

                <section ref={heroRef} className={s.hero}>
                    <div ref={heroTextRef} className={s.heroText}>
                        <h1 className={s.heroTitle}>{ISLAND.title}</h1>
                        <p className={s.heroLead}>{ISLAND.lead.map((line) => <span key={line}>{line} </span>)}</p>
                        <div ref={heroGoRef} className={s.heroActions}>
                            <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} onClick={goWalk}>섬으로 걸어가기</button>
                            {!tiles && <button type="button" className={`${ui.btn} ${s.glass}`} onClick={(e) => onAsk(e.currentTarget)}>기도 부탁하기</button>}
                        </div>
                        <p className={s.heroCount} role="status">
                            {ready ? countLine : <>{waitLine}<span className={s.dots} aria-hidden="true"><i /><i /><i /></span></>}
                        </p>
                    </div>
                    <div className={s.heroEnd}>
                        {news && (
                            <button type="button" className={`${ui.btn} ${s.news}`} onClick={(e) => rise(news, e.currentTarget)}>{ISLAND.risen}</button>
                        )}
                        {mail && (
                            <button type="button" className={`${ui.btn} ${s.news}`} onClick={(e) => openLetter(mail, e.currentTarget, true)}>{ISLAND.thanked}</button>
                        )}
                        {!news && status === 'error' && (
                            <button type="button" className={`${ui.btn} ${s.glass}`} onClick={onRetry}>기도 제목 다시 불러오기</button>
                        )}
                        {slow && !ready && (
                            <button type="button" className={`${ui.btn} ${s.glass}`} onClick={toggleView}>{ISLAND.listFirst}</button>
                        )}
                        {asked && (
                            <button type="button" className={`${ui.btn} ${s.glass} ${s.heroMine}`} onClick={(e) => onMine(e.currentTarget)}>내 기도</button>
                        )}
                    </div>
                </section>

                <div ref={trailRef} className={s.trail} />

                {listMode && (
                    <IslandList
                        status={status}
                        items={[...waiting, ...listed]}
                        didPray={didPray}
                        onOpen={openLetter}
                        onRetry={onRetry}
                        onAsk={onAsk}
                    />
                )}

                {/* 마무리: 섬길에서는 3D 장면 위에, 목록에서는 카드 아래에 */}
                <section ref={closingRef} className={s.closing}>
                    <div className={s.closingInner}>
                        {/* 떠 있는 섬이 없거나 불러오지 못했을 때: 길이 끝나는 자리에서 알려 준다 */}
                        {!listMode && status !== 'loading' && (walk.length === 0 || samplesOnly) && (
                            <div className={s.trailNote}><State status={status} samples={samplesOnly} onRetry={onRetry} /></div>
                        )}
                        {/* 길에는 열두 섬까지만 뜬다. 남은 기도 제목은 목록에서, 길에 없던 첫 카드부터 */}
                        {!listMode && status === 'ready' && rest.length > 0 && (
                            <div className={s.more}>
                                <p>{ISLAND.more(rest.length)}</p>
                                <button type="button" className={`${ui.btn} ${s.glass}`} onClick={openRest}>{ISLAND.moreGo}</button>
                            </div>
                        )}
                        <p className={s.tuesday}>{TUESDAY.map((line) => <span key={line}>{line} </span>)}</p>
                        <blockquote className={s.verse}>
                            <p>{VERSE.text}</p>
                            <cite>{VERSE.cite}</cite>
                        </blockquote>
                        <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} onClick={(e) => onAsk(e.currentTarget)}>기도 부탁하기</button>
                    </div>
                </section>
            </div>
            <div ref={endRef} aria-hidden="true" />

            {!tiles && (
                <div className={s.dock}>
                    <button type="button" className={`${ui.btn} ${s.glass}`} onClick={(e) => onMine(e.currentTarget)}>내 기도</button>
                    <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} onClick={(e) => onAsk(e.currentTarget)}>기도 부탁하기</button>
                </div>
            )}

            <Papers
                ref={papers}
                open={open}
                shape={shape}
                flat={listMode}
                evening={evening}
                item={letter && !letter.mine ? letter : null}
                prayed={didPray(letterId)}
                joyed={Boolean(joyed[letterId])}
                gave={gave}
                done={done}
                goOn={!done.solo && (bellDue || Boolean(nextId))}
                bellTitle={prayed.size >= GOAL ? `오늘 ${NUMBERS[prayed.size] || `${prayed.size}개`} 섬을 걸었어요` : '오늘 떠 있는 섬을 모두 걸었어요'}
                pet={pet}
                song={song}
                flowing={sound ? flowing : null}
                onClose={close}
                onPray={pray}
                onJoy={rejoice}
                onGifts={openGifts}
                onGift={giveGift}
                onNext={next}
                onPet={choosePet}
                onSong={listen}
                onQuiet={quiet}
            />
        </div>
    );
};

export default PrayerIsland;
