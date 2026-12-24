// 개발 화면(npm run dev)에서만 쓰는 예시 기도 섬 (시안 prototypes/prayer-island 와 비슷한 기도 제목).
// /api/prayer 함수가 JSON 대신 사이트 화면(html)을 줄 때(= Vite 개발 서버) prayers.js 가 불러온다.
// import.meta.env.DEV 일 때만 불러서 운영 빌드에는 들어가지 않는다.
//
// 규칙은 실제 서버와 같은 prayerCore.js 를 쓰고, 저장만 브라우저 저장소(localStorage)에 한다.
// 그래서 여기서 눌러 본 그대로 서버도 움직인다. 중보기도팀 동작(team-*)도 로그인 없이 시험해 볼 수 있다.
// 다른 기기 흉내: '불러오기'에 4827-1956 을 넣으면 'PC에서 부탁한' 기도 2개(공개 1 · 팀에게만 1)가 들어온다.
// 중보기도팀 화면(관리자 라운지 > 중보기도)용 예시도 있다: 확인 전 기도 3개(많이 힘든 마음이 담긴 글 1개,
// 자동 검사가 전화번호를 표시한 글 1개. 개발 화면은 OpenAI 에 묻지 않고 낱말 목록만 본다),
// 고친 글 1개, 감사 한 줄 1개, 지지난 화요일에 함께 기도하고 지난 화요일 기도회는 아직 남기지 않은 기도들,
// 현장에서 받아 팀이 적은 기도 2개(팀에게만 · 기간이 곧 끝나는 것 1개, 홈페이지에는 이름 없이 올린 것 1개).
// 기도가 하나도 남지 않은 열쇠 기록은 서버처럼 한 달에 한 번 확인해서 지운다 (기도 섬 · 팀 화면을 열 때).
// 다리를 끝까지 잇는 장면은 '항암 치료를 잘 견디도록'(지금 11칸)에서 해 볼 수 있다.
// 처음 상태로: 브라우저 저장소(localStorage)에서 sbc-prayer-demo 와 sbc-prayer-key 를 지운다.
import { DEFAULT_THANKS, KEY_CHECK_DAYS, addDays, derive, runPrayerAction, sweepKeys } from './prayerCore.js';
import { dayKey } from './prayers.js';

const DB_NAME = 'sbc-prayer-demo';
const VERSION = 8;
const DAY = 86400000;

const day = (offset) => dayKey(new Date(Date.now() + offset * DAY));
const lastTuesday = () => {
    const back = (new Date().getDay() - 2 + 7) % 7 || 7;
    return day(-back);
};

const seed = () => {
    const today = dayKey();
    // 지지난 화요일: 중보기도팀 화면에서 '지난 화요일 기도회에 함께 기도한 것 남기기'를 해 볼 수 있게.
    // 그날 함께 기도한 기도는 부탁한 날도 그 전이어야 하니 tue 에서 거꾸로 센다 (무슨 요일에 열어도 앞뒤가 맞게)
    const tue = addDays(lastTuesday(), -7);
    const before = (n) => addDays(tue, -n);
    const prayer = (id, fields) => {
        const p = {
            id, owner: null, vis: 'public', status: 'open', name: null, count: 0, cheers: [0, 0, 0], joy: 0,
            answerNote: null, pendingNote: null, pendingEdit: null, answeredAt: null, closedAt: null, teamPrayedAt: tue,
            ...fields,
        };
        p.asked ??= p.vis; // 부탁할 때 고른 공개 범위 (k1 처럼 따로 적은 것만 다르다)
        return { ...p, createdMs: p.createdMs ?? Date.parse(`${p.createdAt}T09:00:00`), ...derive(p, today) };
    };
    return {
        v: VERSION,
        // 열쇠 이름. 실제 서버는 숫자를 HMAC 으로 바꿔 저장하고, 여기서는 숫자 그대로 쓴다
        keys: ['48271956', '35192740'],
        // 열쇠마다 다음 확인 날 (이날이 되면 그 열쇠로 부탁한 기도가 남아 있는지 보고, 없으면 지운다)
        keyChecks: { '48271956': addDays(today, KEY_CHECK_DAYS), '35192740': addDays(today, KEY_CHECK_DAYS) },
        flowers: 13, // 꽃밭에 남은 꽃 (끝난 기도의 수만)
        prayers: [
            // 부탁한 분이 고친 글을 중보기도팀이 아직 읽지 않았다
            prayer('p1', { owner: '48271956', title: '어머니 무릎 수술이 잘 끝나도록', text: '다음 주 화요일에 어머니가 무릎 수술을 받으세요. 수술이 잘 끝나고, 회복하시는 동안 덜 아프시도록 기도해 주세요.', count: 14, cheers: [3, 2, 1], createdAt: before(1), until: day(21),
                pendingEdit: { text: '수술 날짜가 다음 주 목요일로 바뀌었어요. 수술이 잘 끝나고, 회복하시는 동안 덜 아프시도록 기도해 주세요.', name: null } }),
            prayer('p2', { title: '옮긴 회사에 잘 적응하도록', text: '이번 달에 회사를 옮겼어요. 새 일을 잘 배우고 좋은 동료들을 만나도록 기도 부탁드려요.', name: '김○○ 성도', count: 5, cheers: [1, 1, 0], createdAt: day(-1), until: day(13), teamPrayedAt: null }),
            prayer('p3', { title: '오랜 불면이 나아지도록', text: '몇 달째 밤에 잠을 잘 못 자요. 몸과 마음이 쉬고, 다시 푹 잘 수 있도록 기도해 주세요.', count: 2, cheers: [1, 0, 0], createdAt: before(4), until: day(26) }),
            prayer('p4', { title: '이사 온 동네에서 좋은 이웃을 만나도록', text: '지난달 신탄진으로 이사 왔어요. 아이들과 함께 마음 나눌 이웃을 만나고, 교회에도 잘 스며들고 싶어요.', name: '은혜 엄마', count: 9, cheers: [2, 1, 1], createdAt: before(2), until: day(23) }),
            prayer('p6', { owner: '35192740', title: '고3 아들이 진로를 잘 정하도록', text: '수능을 마친 아들이 어느 학과로 갈지 고민하고 있어요. 하고 싶은 일을 찾고 마음에 확신을 얻도록 기도해 주세요.', count: 3, cheers: [1, 1, 0], createdAt: before(3), until: day(25) }),
            prayer('p7', { title: '첫 아이를 건강하게 만나도록', text: '다음 달에 첫 아이가 태어나요. 엄마와 아기 모두 건강하게 만날 수 있도록 기도해 주세요.', count: 7, cheers: [2, 2, 1], createdAt: before(2), until: day(27) }),
            prayer('p8', { title: '항암 치료를 잘 견디도록', text: '친구가 항암 치료를 시작했어요. 몸이 잘 견디고 마음도 지치지 않도록 함께 기도해 주세요.', count: 10, cheers: [3, 2, 3], createdAt: before(6), until: day(80) }),
            prayer('p9', { title: '오래 다투던 동생과 화해하도록', text: '몇 년째 연락하지 않던 동생과 이번 겨울에는 마음을 열고 만나고 싶어요. 용기를 주시도록 기도해 주세요.', name: '한 집사', count: 1, cheers: [0, 1, 0], createdAt: day(-2), until: day(12), teamPrayedAt: null }),
            prayer('r2', { owner: '48271956', vis: 'team', title: '가게 형편이 나아지도록', text: '작은 가게를 하는데 요즘 손님이 많이 줄었어요. 버틸 힘과 지혜를 주시도록 기도해 주세요.', createdAt: before(5), until: day(27) }),
            // 감사 편지로 보내온 감사 한 줄을 중보기도팀이 아직 읽지 않았다 (그동안 섬에는 기본 인사)
            prayer('p10', { status: 'answered', title: '아버지가 무사히 퇴원하시도록', text: '아버지가 폐렴으로 입원하셨어요. 숨쉬기 편해지고 무사히 퇴원하시도록 기도해 주세요.', name: '박 권사', count: 21, cheers: [4, 3, 2], joy: 4, createdAt: day(-15), until: day(15), answeredAt: day(-1), answerNote: DEFAULT_THANKS, pendingNote: '아버지가 어제 퇴원하셨어요. 함께 기도해 주셔서 정말 고마워요.' }),
            prayer('c1', { status: 'closed', title: '허리 디스크 수술 뒤 잘 회복하도록', text: '허리 디스크 수술을 받았어요. 잘 회복해서 다시 걸을 수 있도록 기도해 주세요.', count: 8, cheers: [2, 1, 0], createdAt: day(-31), until: day(-1), closedAt: day(-6), teamPrayedAt: addDays(tue, -7) }),
            prayer('p5', { status: 'answered', title: '딸이 일할 곳을 찾도록', text: '졸업한 딸이 반년째 일자리를 찾고 있어요. 지치지 않고 맞는 곳을 만나도록 기도해 주세요.', count: 32, cheers: [5, 4, 2], joy: 18, createdAt: day(-37), until: day(-7), answeredAt: day(-9), answerNote: '딸이 12월부터 새 직장에 출근해요. 함께 기도해 주셔서 고마워요.' }),
            // 중보기도팀 화면에서만 보이는 예시: 아직 확인 전인 기도 · 팀에게만 부탁한 기도.
            // k1 은 공개로 부탁했지만 많이 힘든 마음이 담겨 팀만 보기로 받아 둔 기도 (기도 섬에 올릴지는 팀이 정한다)
            prayer('k1', { status: 'pending', vis: 'team', asked: 'public', title: '요즘 너무 지쳐서 사라지고 싶다는 생각까지…', text: '요즘 너무 지쳐서 사라지고 싶다는 생각까지 들어요. 다시 힘을 낼 수 있도록 기도해 주세요.', createdAt: day(0), createdMs: Date.parse(`${today}T07:40:00`), until: day(30), teamPrayedAt: null }),
            // 연락처가 담긴 글: 섬을 띄우기 전에 '글 고치기'로 지운다
            prayer('q3', { status: 'pending', title: '아버지 심장 수술이 잘 되도록', text: '아버지가 다음 주에 심장 수술을 받으세요. 수술이 잘 되도록 기도해 주세요. 궁금하신 분은 010-1234-5678로 연락 주세요.', name: '김 집사', createdAt: day(0), createdMs: Date.parse(`${today}T08:20:00`), until: day(30), teamPrayedAt: null }),
            prayer('q1', { status: 'pending', title: '조카가 시험을 잘 치르도록', text: '조카가 다음 주에 자격증 시험을 봐요. 떨지 않고 준비한 만큼 풀 수 있도록 기도해 주세요.', name: '이모', createdAt: day(0), until: day(30), teamPrayedAt: null }),
            // 현장에서 받아 중보기도팀이 적은 기도: 열쇠가 없고, 부탁하신 분 이름(asker)은 팀만 본다
            prayer('m1', { by: 'team', asker: '이○○ 권사', vis: 'team', title: '무릎 통증이 가라앉도록', text: '계단을 오르내리실 때 무릎이 많이 아프세요. 통증이 가라앉고 예배 오시는 길이 편안하도록 기도해 주세요.', createdAt: before(2), until: day(5) }),
            prayer('m2', { by: 'team', asker: '정○○ 집사', title: '손자가 어린이집에 잘 적응하도록', text: '손자가 이번 달부터 어린이집에 다녀요. 낯선 곳에서도 잘 먹고 잘 웃으며 지내도록 기도해 주세요.', count: 4, cheers: [1, 0, 1], createdAt: before(1), until: day(24) }),
            prayer('q2', { vis: 'team', title: '남편 건강 검진 결과가 좋도록', text: '남편이 건강 검진에서 다시 검사를 받으라는 말을 들었어요. 결과가 좋게 나오도록 기도해 주세요.', createdAt: day(-1), until: day(29), teamPrayedAt: null }),
        ],
    };
};

const load = () => {
    try {
        const db = JSON.parse(localStorage.getItem(DB_NAME));
        if (db?.v === VERSION) return db;
    } catch {
        // 처음이거나 망가졌으면 처음 상태로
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

const copy = (value) => (value == null ? null : structuredClone(value));

// prayerCore.js 가 바라는 저장소 모양 (서버의 Firestore 저장소와 같은 이름)
const memoryStore = (db) => {
    const at = (id) => db.prayers.find((p) => p.id === id);
    // 예전(확인 날을 적기 전) 저장소에도 칸을 만든다
    const checks = () => {
        db.keyChecks ??= {};
        return db.keyChecks;
    };
    return {
        today: () => dayKey(),
        keyId: (digits) => digits,
        hasKey: (keyId) => db.keys.includes(keyId),
        addKey: (keyId) => {
            if (db.keys.includes(keyId)) return false;
            db.keys.push(keyId);
            checks()[keyId] = addDays(dayKey(), KEY_CHECK_DAYS);
            return true;
        },
        dropKey: (keyId) => {
            db.keys = db.keys.filter((k) => k !== keyId);
            delete checks()[keyId];
        },
        dueKeys: (limit) => Object.entries(checks())
            .filter(([keyId, day]) => day <= dayKey() && db.keys.includes(keyId))
            .slice(0, limit)
            .map(([keyId]) => keyId),
        settleKeys: ({ drop, keep }) => {
            db.keys = db.keys.filter((k) => !drop.includes(k));
            for (const keyId of drop) delete checks()[keyId];
            for (const keyId of keep) checks()[keyId] = addDays(dayKey(), KEY_CHECK_DAYS);
        },
        get: (id) => copy(at(id)),
        getMany: (ids) => db.prayers.filter((p) => ids.includes(p.id)).map(copy),
        listed: () => db.prayers.filter((p) => p.listed).map(copy),
        owned: (keyId) => db.prayers.filter((p) => p.owner === keyId).map(copy),
        all: () => db.prayers.map(copy),
        create: (fields) => {
            const p = { ...copy(fields), id: `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` };
            db.prayers.push(p);
            return copy(p);
        },
        update: (id, fields) => {
            const p = at(id);
            if (p) Object.assign(p, copy(fields));
        },
        updateMany: (changes) => {
            for (const { id, fields } of changes) {
                const p = at(id);
                if (p) Object.assign(p, copy(fields));
            }
        },
        bump: (id, field) => {
            const p = at(id);
            const cheer = /^cheer(\d)$/.exec(field);
            if (cheer) {
                const i = Number(cheer[1]);
                p.cheers[i] = (p.cheers[i] || 0) + 1;
                return p.cheers[i];
            }
            p[field] = (p[field] || 0) + 1;
            return p[field];
        },
        remove: (id) => {
            db.prayers = db.prayers.filter((p) => p.id !== id);
        },
        flowers: () => db.flowers || 0,
        bloom: () => {
            db.flowers = (db.flowers || 0) + 1;
        },
    };
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const handlePrayerSample = async (action, body = {}) => {
    await wait(220 + Math.random() * 180); // 실제 서버처럼 조금 기다린다
    const db = load();
    const store = memoryStore(db);
    // 개발 화면에서는 중보기도팀 동작도 로그인 없이 해 볼 수 있다
    const result = await runPrayerAction(store, action, body, { team: true });
    // 서버처럼 기도 섬 · 팀 화면을 열 때 기도가 하나도 없는 열쇠 기록을 정리한다
    if (action === 'list' || action === 'team-list') await sweepKeys(store);
    save(db);
    return JSON.parse(JSON.stringify(result));
};
