// 중보기도 '기도 섬' (src/pages/PrayerPage.jsx) 의 데이터.
// - 서버: Cloudflare Pages 함수 /api/prayer/<동작> (functions/api/prayer/[action].js, 서비스 계정으로 Firestore에 쓴다)
//         규칙은 src/lib/prayerCore.js 한 곳에 있고, 개발 화면의 예시 저장소(prayerSample.js)도 같은 규칙을 쓴다
// - 이 기기: 내 기도 열쇠 · 오늘 기도한 섬 · 보낸 마음 한마디 · 함께 기뻐한 기도 · 감사 편지를 기다리는 섬 · 고른 동물과 찬양 · 종 울린 날 · 섬을 기다리는 내 기도 (localStorage)
// 로그인·연락처·기기 정보는 받지 않는다. 열쇠는 서버가 알아볼 수 없게 바꿔(HMAC) 저장한다.
//
// 서버가 돌려주는 기도 하나
//   모두에게:   { id, title, text, name, count, cheers: [n, n, n], joy, status: 'open' | 'answered',
//                 answerNote, answeredAt, createdAt, until, teamPrayedAt }   (날짜는 'YYYY-MM-DD')
//   부탁한 분께: 위 + { vis: 'public' | 'team', asked: 'public' | 'team', status: + 'pending', editPending, notePending }
//                 (vis 는 지금 보이는 곳, asked 는 부탁할 때 고른 곳. 많이 힘든 마음이 담긴 글은 공개로 부탁해도 vis 가 'team')
//                 (text·name은 중보기도팀이 아직 읽지 않은 고친 글이 있으면 그 글)
// 부탁한 분이 바꾸는 동작은 { prayer: 부탁한 분께 보일 모양, public: 모두에게 보일 모양 또는 null } 을 돌려준다.

export class PrayerError extends Error {
    constructor(code, message) {
        super(message);
        this.code = code;
    }
}

// 개발 화면(npm run dev)에서 함수가 없을 때 쓰는 예시 저장소. 한 번 알아내면 계속 쓴다
let sample = null;

// headers: 중보기도팀 화면(prayerTeam.js)이 관리자 로그인 표를 붙일 때만 쓴다
const request = async (action, body, headers) => {
    if (sample) return sample(action, body);
    let response;
    try {
        response = await fetch(`/api/prayer/${action}`, body === undefined
            ? { headers: { Accept: 'application/json' } }
            : {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
                body: JSON.stringify(body),
            });
    } catch {
        throw new PrayerError('network', '인터넷 연결을 확인한 뒤 다시 해 주세요.');
    }

    // 함수가 아직 배포되지 않은 곳에서는 JSON 대신 사이트 화면(html)이나 빈 응답이 온다
    if (!response.headers.get('content-type')?.includes('application/json')) {
        // 개발 화면에서만 예시 기도로 그려 본다. 운영 빌드에는 이 부분이 빠진다
        if (import.meta.env.DEV) {
            const { handlePrayerSample } = await import('./prayerSample.js');
            sample = handlePrayerSample;
            return sample(action, body);
        }
        throw new PrayerError('missing', '기도 제목을 불러오지 못했어요. 잠시 뒤 다시 들러 주세요.');
    }

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new PrayerError(result.code || `http_${response.status}`, result.error || `잠시 문제가 생겼어요. (${response.status})`);
    }
    return result;
};

// 중보기도팀 화면(src/lib/prayerTeam.js)도 같은 길로 묻는다 (개발 화면의 예시 저장소도 함께 쓴다)
export { request as prayerRequest };

export const prayerApi = {
    list: () => request('list'),
    // { text, vis, name, period, consent, sensitive, key, website }
    //   consent: 홈페이지에 올리는 데 동의(공개일 때) · sensitive: 민감한 내용 처리 동의(늘 있어야 받는다)
    //   website: 화면에 보이지 않는 칸 (자동 등록 막기)
    submit: (fields) => request('submit', fields),
    pray: (id) => request('pray', { id }),
    cheer: (id, index) => request('cheer', { id, index }),
    joy: (id) => request('joy', { id }),
    mine: (key) => request('mine', { key }),
    edit: (key, id, fields) => request('edit', { key, id, ...fields }),
    answer: (key, id, note) => request('answer', { key, id, note }),
    extend: (key, id) => request('extend', { key, id }),
    close: (key, id) => request('close', { key, id }),
    remove: (key, id) => request('delete', { key, id }),
    // 이 기기의 열쇠(from)로 부탁한 기도를 불러온 열쇠(to)로 옮겨 하나로 묶는다
    merge: (from, to) => request('merge', { from, to }),
};

/* ── 내 기도 열쇠: 숫자 8자리, 보일 때는 '0000-0000' ── */
export const KEY_LENGTH = 8;
export const keyDigits = (value) => String(value ?? '').replace(/\D/g, '').slice(0, KEY_LENGTH);
export const formatKey = (value) => {
    const digits = keyDigits(value);
    return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
};
// 다른 기기로 보내는 링크: 열쇠는 주소의 # 뒤에 둔다 (서버·방문 기록으로 넘어가지 않게, 쿼리 문자열 금지)
export const keyLink = (digits) => `${new URL(`${import.meta.env.BASE_URL}prayer`, window.location.origin).href}#k=${digits}`;
export const readKeyFromHash = (hash) => {
    const match = /^#(?:.*&)?k=(\d{8})(?:&|$)/.exec(hash || '');
    return match ? match[1] : null;
};

/* ── 날짜 ── */
const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const formatDay = (iso) => {
    if (!iso) return '';
    const [, month, day] = iso.split('-').map(Number);
    return `${month}월 ${day}일`;
};
export const isExpired = (prayer) => Boolean(prayer.until) && prayer.until < dayKey();

// 받은 마음 한마디를 모두 더한 수
export const cheerTotal = (prayer) => (prayer.cheers || []).reduce((sum, n) => sum + (n || 0), 0);

/* ── 이 기기에 남기는 것 ── */
const STORE = {
    key: 'sbc-prayer-key',
    prayed: 'sbc-prayer-prayed', // { id: 'YYYY-MM-DD' } 오늘 기도한 섬 (하루 한 번)
    cheered: 'sbc-prayer-cheered', // { id: 0~2 } 보낸 마음 한마디
    joyed: 'sbc-prayer-joyed', // { id: true } 함께 기뻐한 기도
    with: 'sbc-prayer-with', // [id] 함께 기도한 섬 (감사 편지가 오면 첫 화면에서 알려 주려고). 편지를 읽거나 기도가 끝나면 지운다
    pet: 'sbc-prayer-pet', // 섬길을 함께 걷는 내 동물
    song: 'sbc-prayer-song', // 고른 찬양 (없으면 모두 이어 듣기)
    bell: 'sbc-prayer-bell', // 'YYYY-MM-DD' 다섯 섬을 걷고 종을 울린 날 (하루 한 번)
    waiting: 'sbc-prayer-waiting', // [id] 중보기도팀이 읽고 있는 내 공개 기도 (섬이 떠오르면 한 번 알려 주려고)
};
const MAX_REMEMBERED = 300;

const read = (name, fallback) => {
    try {
        const value = localStorage.getItem(name);
        return value === null ? fallback : JSON.parse(value);
    } catch {
        return fallback;
    }
};
const write = (name, value) => {
    try {
        if (value === null) localStorage.removeItem(name);
        else localStorage.setItem(name, JSON.stringify(value));
    } catch {
        // 사생활 보호 모드 등으로 저장하지 못해도 이번 방문 동안은 화면에서 그대로 쓴다
    }
};
const readIds = (name) => {
    const ids = read(name, []);
    return Array.isArray(ids) ? ids : [];
};
// 오래된 것부터 지워 너무 쌓이지 않게
const remember = (name, id, value) => {
    const entries = Object.entries(read(name, {})).filter(([key]) => key !== id);
    entries.push([id, value]);
    write(name, Object.fromEntries(entries.slice(-MAX_REMEMBERED)));
};
const forget = (name, id) => {
    const map = read(name, {});
    delete map[id];
    write(name, map);
};

export const deviceStore = {
    getKey: () => {
        const digits = read(STORE.key, null);
        return typeof digits === 'string' && /^\d{8}$/.test(digits) ? digits : null;
    },
    setKey: (digits) => write(STORE.key, digits),
    clearKey: () => write(STORE.key, null),

    prayedToday: () => {
        const today = dayKey();
        return Object.entries(read(STORE.prayed, {})).filter(([, day]) => day === today).map(([id]) => id);
    },
    markPrayed: (id) => {
        const today = dayKey();
        const kept = Object.entries(read(STORE.prayed, {})).filter(([, day]) => day === today);
        write(STORE.prayed, { ...Object.fromEntries(kept), [id]: today });
    },
    unmarkPrayed: (id) => forget(STORE.prayed, id),

    cheered: () => read(STORE.cheered, {}),
    markCheered: (id, index) => remember(STORE.cheered, id, index),
    unmarkCheered: (id) => forget(STORE.cheered, id),

    joyed: () => read(STORE.joyed, {}),
    markJoyed: (id) => remember(STORE.joyed, id, true),
    unmarkJoyed: (id) => forget(STORE.joyed, id),

    prayedWith: () => readIds(STORE.with),
    setPrayedWith: (ids) => write(STORE.with, ids.length ? ids.slice(-MAX_REMEMBERED) : null),

    /** 이 기기에서 기도하거나 마음을 보낸 적이 있는지 */
    beenHere: () => [STORE.prayed, STORE.cheered, STORE.joyed, STORE.with].some((name) => Object.keys(read(name, {})).length > 0),

    getPet: () => read(STORE.pet, null),
    setPet: (name) => write(STORE.pet, name),

    getSong: () => read(STORE.song, null),
    setSong: (id) => write(STORE.song, id),

    bellToday: () => read(STORE.bell, null) === dayKey(),
    markBell: () => write(STORE.bell, dayKey()),

    waiting: () => readIds(STORE.waiting),
    setWaiting: (ids) => write(STORE.waiting, ids.length ? [...new Set(ids)].slice(-20) : null),
};
