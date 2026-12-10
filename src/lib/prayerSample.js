// 개발 화면(npm run dev)에서만 쓰는 예시 기도 정원 (시안 prototypes/prayer-options 와 같은 기도 제목).
// /api/prayer 함수가 아직 없어 JSON 대신 사이트 화면(html)이 올 때 prayers.js 가 불러온다.
// import.meta.env.DEV 일 때만 불러서 운영 빌드에는 들어가지 않는다.
//
// 서버 함수가 할 일을 그대로 흉내 낸다: 공개 기도는 중보기도팀 확인 전까지 정원에 안 보이고,
// 올라간 공개 기도를 고치거나 감사 한 줄을 남기면 팀이 다시 읽기 전까지는 예전 글이 보인다.
// 다른 기기 흉내: '불러오기'에 4827-1956 을 넣으면 'PC에서 부탁한' 기도 2개(공개 1 · 팀에게만 1)가 들어온다.
// 처음 상태로: 브라우저 저장소(localStorage)에서 sbc-prayer-demo 와 sbc-prayer-key 를 지운다.
import { makeTitle, LIMITS, PERIODS, EXTEND_DAYS } from '../content/prayer.js';
import { PrayerError, dayKey } from './prayers.js';

const DB_NAME = 'sbc-prayer-demo';
const VERSION = 1;
const DAY = 86400000;
const DEFAULT_THANKS = '함께 기도해 주셔서 고마워요.';

const day = (offset) => dayKey(new Date(Date.now() + offset * DAY));
const addDays = (iso, days) => {
    const [y, m, d] = iso.split('-').map(Number);
    return dayKey(new Date(y, m - 1, d + days));
};
const lastTuesday = () => {
    const back = (new Date().getDay() - 2 + 7) % 7 || 7;
    return day(-back);
};

const seed = () => {
    const tue = lastTuesday();
    const prayer = (id, fields) => ({
        id, key: null, vis: 'public', status: 'open', name: null, count: 0, cheers: [0, 0, 0], joy: 0,
        answerNote: null, answeredAt: null, teamPrayedAt: tue, pendingEdit: null, pendingNote: null, ...fields,
    });
    return {
        v: VERSION,
        // 열쇠(숫자) → 그 열쇠로 부탁한 기도. 실제 서버는 열쇠를 HMAC으로 바꿔 저장한다
        keys: { 48271956: ['p1', 'r2'], 35192740: ['p6'] },
        prayers: [
            prayer('p1', { key: '48271956', title: '어머니 무릎 수술이 잘 끝나도록', text: '다음 주 화요일에 어머니가 무릎 수술을 받으세요. 수술이 잘 끝나고, 회복하시는 동안 덜 아프시도록 기도해 주세요.', count: 14, cheers: [3, 2, 1], createdAt: day(-9), until: day(21) }),
            prayer('p2', { title: '옮긴 회사에 잘 적응하도록', text: '이번 달에 회사를 옮겼어요. 새 일을 잘 배우고 좋은 동료들을 만나도록 기도 부탁드려요.', name: '김○○ 성도', count: 5, cheers: [1, 1, 0], createdAt: day(-1), until: day(13), teamPrayedAt: null }),
            prayer('p3', { title: '오랜 불면이 나아지도록', text: '몇 달째 밤에 잠을 잘 못 자요. 몸과 마음이 쉬고, 다시 푹 잘 수 있도록 기도해 주세요.', count: 2, cheers: [1, 0, 0], createdAt: day(-5), until: day(26) }),
            prayer('p4', { title: '이사 온 동네에서 좋은 이웃을 만나도록', text: '지난달 신탄진으로 이사 왔어요. 아이들과 함께 마음 나눌 이웃을 만나고, 교회에도 잘 스며들고 싶어요.', name: '은혜 엄마', count: 9, cheers: [2, 1, 1], createdAt: day(-8), until: day(23) }),
            prayer('p6', { key: '35192740', title: '고3 아들이 진로를 잘 정하도록', text: '수능을 마친 아들이 어느 학과로 갈지 고민하고 있어요. 하고 싶은 일을 찾고 마음에 확신을 얻도록 기도해 주세요.', count: 3, cheers: [1, 1, 0], createdAt: day(-6), until: day(25) }),
            prayer('p7', { title: '첫 아이를 건강하게 만나도록', text: '다음 달에 첫 아이가 태어나요. 엄마와 아기 모두 건강하게 만날 수 있도록 기도해 주세요.', count: 7, cheers: [2, 2, 1], createdAt: day(-3), until: day(27) }),
            prayer('p8', { title: '항암 치료를 잘 견디도록', text: '친구가 항암 치료를 시작했어요. 몸이 잘 견디고 마음도 지치지 않도록 함께 기도해 주세요.', count: 11, cheers: [3, 2, 3], createdAt: day(-10), until: day(80) }),
            prayer('p9', { title: '오래 다투던 동생과 화해하도록', text: '몇 년째 연락하지 않던 동생과 이번 겨울에는 마음을 열고 만나고 싶어요. 용기를 주시도록 기도해 주세요.', name: '한 집사', count: 1, cheers: [0, 1, 0], createdAt: day(-2), until: day(12), teamPrayedAt: null }),
            prayer('r2', { key: '48271956', vis: 'team', title: '가게 형편이 나아지도록', text: '작은 가게를 하는데 요즘 손님이 많이 줄었어요. 버틸 힘과 지혜를 주시도록 기도해 주세요.', createdAt: day(-4), until: day(27) }),
            prayer('p5', { status: 'answered', title: '딸이 일할 곳을 찾도록', text: '졸업한 딸이 반년째 일자리를 찾고 있어요. 지치지 않고 맞는 곳을 만나도록 기도해 주세요.', count: 32, cheers: [5, 4, 2], joy: 18, createdAt: day(-37), until: day(-7), answeredAt: day(-9), answerNote: '딸이 12월부터 새 직장에 출근해요. 함께 기도해 주셔서 고마워요.' }),
        ],
    };
};

const load = () => {
    try {
        const db = JSON.parse(localStorage.getItem(DB_NAME));
        if (db?.v === VERSION) return db;
    } catch {
        // 처음이거나 망가졌으면 새로 심는다
    }
    return seed();
};
const save = (db) => {
    try {
        localStorage.setItem(DB_NAME, JSON.stringify(db));
    } catch {
        // 저장하지 못해도 이번 방문 동안은 그대로 쓴다
    }
};

/* ── 서버가 돌려줄 모양 ── */
const publicView = (p) => ({
    id: p.id, title: p.title, text: p.text, name: p.name, count: p.count, cheers: p.cheers, joy: p.joy,
    status: p.status, answerNote: p.answerNote, answeredAt: p.answeredAt, createdAt: p.createdAt, until: p.until,
    teamPrayedAt: p.teamPrayedAt,
});
const ownerView = (p) => ({
    ...publicView(p),
    text: p.pendingEdit ? p.pendingEdit.text : p.text,
    name: p.pendingEdit ? p.pendingEdit.name : p.name,
    vis: p.vis,
    editPending: Boolean(p.pendingEdit),
    answerNote: p.pendingNote ?? p.answerNote,
    notePending: Boolean(p.pendingNote),
});
// 정원에 보이는 것: 공개 · 확인 끝 · 기간 안 (응답된 기도는 응답 뒤 30일까지)
const shownPublic = (p) => {
    if (p.vis !== 'public') return null;
    const today = dayKey();
    if (p.status === 'open' && p.until >= today) return publicView(p);
    if (p.status === 'answered' && p.answeredAt >= day(-30)) return publicView(p);
    return null;
};
const changed = (p) => ({ prayer: ownerView(p), public: shownPublic(p) });

/* ── 확인 ── */
const invalid = (message) => new PrayerError('invalid', message);
const cleanText = (value) => {
    const text = String(value ?? '').trim();
    if (text.length < 2) throw invalid('기도 제목을 두 글자 넘게 적어 주세요.');
    if (text.length > LIMITS.text) throw invalid(`기도 제목은 ${LIMITS.text}자까지 적을 수 있어요.`);
    return text;
};
const cleanName = (value) => {
    const name = String(value ?? '').trim();
    if (name.length > LIMITS.name) throw invalid(`이름은 ${LIMITS.name}자까지 적을 수 있어요.`);
    return name || null;
};
const find = (db, id) => {
    const p = db.prayers.find((x) => x.id === id);
    if (!p) throw new PrayerError('not_found', '이 기도는 이미 내려갔어요.');
    return p;
};
const owned = (db, key, id) => {
    const p = db.prayers.find((x) => x.id === id);
    if (!p || !key || p.key !== key || !db.keys[key]) {
        throw new PrayerError('not_owner', '이 기기에서는 바꿀 수 없는 기도예요. 내 기도 열쇠를 다시 불러와 주세요.');
    }
    return p;
};
const newKey = (db) => {
    let digits;
    do {
        digits = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e8).padStart(8, '0');
    } while (db.keys[digits]);
    db.keys[digits] = [];
    return digits;
};

const ACTIONS = {
    list: (db) => ({ prayers: db.prayers.map(shownPublic).filter(Boolean) }),

    submit: (db, f) => {
        const text = cleanText(f.text);
        const vis = f.vis === 'team' ? 'team' : 'public';
        if (vis === 'public' && !f.consent) throw invalid('홈페이지에 올리는 데 동의해 주세요.');
        const period = PERIODS.find((x) => x.id === f.period);
        if (!period) throw invalid('기도할 기간을 골라 주세요.');
        const key = f.key && db.keys[f.key] ? f.key : newKey(db);
        const today = dayKey();
        const p = {
            id: `n${Date.now().toString(36)}`, key, vis, status: 'pending', title: makeTitle(text), text,
            name: vis === 'public' ? cleanName(f.name) : null, count: 0, cheers: [0, 0, 0], joy: 0,
            answerNote: null, answeredAt: null, createdAt: today, until: addDays(today, period.days),
            teamPrayedAt: null, pendingEdit: null, pendingNote: null,
        };
        db.prayers.push(p);
        db.keys[key].push(p.id);
        return { key, prayer: ownerView(p) };
    },

    pray: (db, { id }) => {
        const p = find(db, id);
        if (!shownPublic(p) || p.status !== 'open') throw new PrayerError('not_open', '지금은 물을 줄 수 없는 화분이에요.');
        p.count += 1;
        return { count: p.count };
    },

    cheer: (db, { id, index }) => {
        const p = find(db, id);
        if (![0, 1, 2].includes(index)) throw invalid('마음 한마디를 골라 주세요.');
        p.cheers[index] += 1;
        return { cheers: p.cheers };
    },

    joy: (db, { id }) => {
        const p = find(db, id);
        if (p.status !== 'answered') throw new PrayerError('not_answered', '아직 응답을 나누지 않은 기도예요.');
        p.joy += 1;
        return { joy: p.joy };
    },

    mine: (db, { key }) => {
        if (!key || !db.keys[key]) throw new PrayerError('no_key', '맞는 열쇠가 없어요. 숫자를 다시 확인해 주세요.');
        const prayers = db.keys[key]
            .map((id) => db.prayers.find((x) => x.id === id))
            .filter((p) => p && p.status !== 'closed')
            .map(ownerView);
        return { prayers };
    },

    edit: (db, { key, id, text, name }) => {
        const p = owned(db, key, id);
        const nextText = cleanText(text);
        const nextName = p.vis === 'public' ? cleanName(name) : null;
        if (p.status === 'pending' || p.vis === 'team') {
            p.text = nextText;
            p.name = nextName;
            if (p.status === 'pending') p.title = makeTitle(nextText);
        } else {
            p.pendingEdit = { text: nextText, name: nextName }; // 올라간 공개 기도는 팀이 다시 읽은 뒤 바뀐다
        }
        return changed(p);
    },

    answer: (db, { key, id, note }) => {
        const p = owned(db, key, id);
        if (p.status !== 'open') throw new PrayerError('not_open', '지금은 응답을 알릴 수 없는 기도예요.');
        const text = String(note ?? '').trim().slice(0, LIMITS.note);
        p.status = 'answered';
        p.answeredAt = dayKey();
        if (p.vis === 'public' && text) {
            p.pendingNote = text; // 감사 한 줄은 팀이 읽은 뒤 함께 보인다
            p.answerNote = DEFAULT_THANKS; // 그동안 교회 식구들에게는 기본 인사가 보인다
        } else {
            p.answerNote = text || DEFAULT_THANKS;
        }
        return changed(p);
    },

    extend: (db, { key, id }) => {
        const p = owned(db, key, id);
        const today = dayKey();
        p.until = addDays(p.until > today ? p.until : today, EXTEND_DAYS);
        return changed(p);
    },

    close: (db, { key, id }) => {
        const p = owned(db, key, id);
        p.status = 'closed';
        return { ok: true };
    },

    delete: (db, { key, id }) => {
        const p = owned(db, key, id);
        db.prayers = db.prayers.filter((x) => x !== p);
        db.keys[key] = db.keys[key].filter((x) => x !== id);
        return { ok: true };
    },

    merge: (db, { from, to }) => {
        if (!to || !db.keys[to]) throw new PrayerError('no_key', '맞는 열쇠가 없어요. 숫자를 다시 확인해 주세요.');
        if (from && from !== to && db.keys[from]) {
            db.keys[from].forEach((id) => {
                const p = db.prayers.find((x) => x.id === id);
                if (p) p.key = to;
            });
            db.keys[to] = [...db.keys[to], ...db.keys[from]];
            delete db.keys[from];
        }
        return { ok: true };
    },
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const handlePrayerSample = async (action, body = {}) => {
    await wait(220 + Math.random() * 180); // 실제 서버처럼 조금 기다린다
    const run = ACTIONS[action];
    if (!run) throw new PrayerError('unknown', '알 수 없는 요청이에요.');
    const db = load();
    const result = run(db, body);
    save(db);
    return JSON.parse(JSON.stringify(result));
};
