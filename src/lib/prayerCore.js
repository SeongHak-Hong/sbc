// 중보기도 '기도 섬'의 규칙: 무엇을 받아 어떻게 저장하고, 누구에게 무엇을 돌려주는지.
// 한 곳에만 적고 두 곳이 같이 쓴다.
//   · 실제 서버  functions/api/prayer/[action].js  (Cloudflare Pages 함수 → Firestore)
//   · 개발 화면  src/lib/prayerSample.js           (npm run dev 에서 함수가 없을 때, 브라우저 저장소)
// 둘은 저장소(store)만 다르다. 그래서 개발 화면에서 눌러 본 그대로 서버도 움직인다.
//
// store 가 갖출 것 (async 여도 된다. today 만 바로 값을 돌려준다)
//   today()                          오늘 'YYYY-MM-DD' (서버는 한국 시간)
//   keyId(digits)                    열쇠 숫자 → 저장할 이름 (서버는 HMAC, 개발 화면은 숫자 그대로)
//   hasKey(keyId) · addKey(keyId) · dropKey(keyId)     addKey 는 이미 있으면 false (만들 때 다음 확인 날도 잡는다)
//   dueKeys(limit) · settleKeys({ drop, keep })        확인 날이 지난 열쇠 이름들 · 지우거나(drop) 다음 확인 날을 다시 잡는다(keep)
//   get(id) · getMany(ids)           기도 하나 또는 null · 있는 것만 모아서
//   listed() · owned(keyId) · all()  섬 후보(listed) · 그 열쇠로 부탁한 기도 · 모든 기도
//   create(fields)                   새 기도에 id 를 붙여 돌려준다
//   update(id, fields)               적은 칸만 바꾼다
//   updateMany([{ id, fields }])     여러 기도를 한 번에 (서버는 요청 하나로: Cloudflare 무료 요금제는 함수 하나가 바깥에 50번까지만 물을 수 있다)
//   bump(id, field)                  count · joy · cheer0~2 하나를 1 올리고 새 값을 돌려준다 (여럿이 같이 눌러도 빠지지 않게)
//   remove(id)
//   flowers() · bloom()              꽃밭에 남긴 꽃의 수(끝난 뒤 홈페이지에서 사라진 기도의 수) · 한 송이 더하기.
//                                    글 · 이름 없이 숫자 하나만 둔다. 세지 못해도 하려던 일은 그대로 되게 store 가 오류를 던지지 않는다
//
// 저장하는 기도 하나
//   owner(열쇠 이름. 현장에서 받아 팀이 적은 기도는 열쇠를 드리기 전까지 null)
//   status 'pending'(팀 확인 전)|'open'|'answered'|'closed'(마무리)
//   by    'team'           종이 · 전화 · 말로 부탁받아 중보기도팀이 대신 적은 기도 (홈페이지로 부탁한 기도에는 없다)
//   asker                  부탁하신 분 (by 'team' 인 기도만). 중보기도팀만 보는 이름이라 기도 섬 · 내 기도에는 보내지 않는다
//                          홈페이지에 보이는 이름은 늘 name 하나다
//   asked 'public'|'team'  부탁한 분이 고른 공개 범위 ('public' 이면 홈페이지에 올리는 데 동의한 것)
//   vis   'public'|'team'  지금 보이는 곳. 많이 힘든 마음이 담긴 글은 공개로 부탁해도 'team' 으로 받아 두고,
//                          기도 섬에 올릴지는 중보기도팀이 정한다 (asked 가 'public' 인 기도만 올릴 수 있다)
//   title · text · name · count · cheers[3] · joy · answerNote · pendingNote · pendingEdit{ text, name, aiFlags }
//   aiFlags · noteAiFlags  OpenAI 검사가 붙인 표시 이름 (기도 글 · 감사 한 줄. 검사를 못 했으면 null, src/lib/prayerCheck.js).
//                          낱말 목록 표시는 저장하지 않고 중보기도팀 화면을 열 때마다 지금 글로 다시 본다
//   createdAt · createdMs · until · answeredAt · closedAt · teamPrayedAt   (날짜는 'YYYY-MM-DD')
//   listed(기도 섬에 보일 수 있는지) · keepUntil(이날이 지나면 서버가 지운다)
// 접속한 기기 · 연락처 · IP 는 받지도 저장하지도 않는다.
// 부탁할 때는 민감한 내용(건강 · 신앙 등) 처리 동의를 다른 동의와 따로 받는다 (없으면 받지 않는다).
// 현장에서 받은 기도는 팀이 부탁하신 분께 여쭤본 것을 표시해야 적을 수 있다 (없으면 받지 않는다).
import { CHEERS, EXTEND_DAYS, LIMITS, PERIODS, makeTitle } from '../content/prayer.js';
import { mergeFlags, wordFlags } from './prayerCheck.js';

export const DEFAULT_THANKS = '함께 기도해 주셔서 고마워요.';
export const ANSWERED_DAYS = 30; // 감사 편지가 온 섬은 30일 더 떠 있는다
export const KEEP_DAYS = 60; // 기도가 끝나고(기간이 지나거나 감사 편지·마무리) 60일이 지나면 지운다
// 열쇠 기록은 열쇠마다 한 달에 한 번, 그 열쇠로 부탁한 기도가 남아 있는지 본다. 하나도 없으면 지운다 (sweepKeys)
export const KEY_CHECK_DAYS = 30;
const TITLE_MAX = 30;
const KEY_RE = /^\d{8}$/;
const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;

export class PrayerFail extends Error {
    constructor(code, message, status = 400) {
        super(message);
        this.code = code;
        this.status = status;
    }
}
const fail = (code, message, status = 400) => {
    throw new PrayerFail(code, message, status);
};

const NOT_FOUND = '이 기도는 이미 내려갔어요.';
const NO_KEY = '맞는 열쇠가 없어요. 숫자를 다시 확인해 주세요. 부탁한 기도가 모두 지워지면 열쇠도 한 달 안에 없어져요.';
const NOT_OWNER = '이 기기에서는 바꿀 수 없는 기도예요. 내 기도 열쇠를 다시 불러와 주세요.';

/* ── 날짜 ('YYYY-MM-DD') ── */
export const addDays = (iso, days) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};
const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

/* ── 저장할 때마다 다시 정하는 칸 ── */
const endOf = (p) => (p.status === 'answered' ? p.answeredAt : p.status === 'closed' ? p.closedAt : p.until);
export const derive = (p, today) => ({
    listed: p.vis === 'public' && (p.status === 'open' || p.status === 'answered'),
    keepUntil: addDays(endOf(p) || today, KEEP_DAYS),
});
const cheersOf = (p) => CHEERS.map((_, i) => Number(p.cheers?.[i]) || 0);
// 부탁한 분이 고른 공개 범위 (asked 가 없던 때의 기도는 지금 보이는 곳으로 본다: 팀만 보던 기도는 올릴 수 없다)
export const askedOf = (p) => p.asked ?? p.vis;
// OpenAI 검사: 서버만 ctx.check 를 넘긴다 (글 → 표시 목록, 못 했으면 null). 개발 화면은 낱말 목록만 본다.
// 무엇이 돌아오든 아는 표시만 남기고, 검사가 실패해도 기도는 받는다 (서버는 실패를 로그에 남긴다)
const aiCheck = async (ctx, text) => {
    if (!ctx?.check) return null;
    try {
        const flags = await ctx.check(text);
        return Array.isArray(flags) ? mergeFlags(flags) : null;
    } catch {
        return null;
    }
};
// 현장에서 받은 기도는 부탁하신 분이 OpenAI 검사 안내를 받지 않았으니, 나중에 열쇠로 직접 고치셔도 보내지 않는다
// (처리방침 src/content/legal.js: 자동 검사 없이 중보기도팀이 직접 받는다)
const aiCheckOf = async (ctx, p, text) => (p.by === 'team' ? null : aiCheck(ctx, text));
// 많이 힘든 마음이 담긴 글: 낱말 목록(content/prayer.js CRISIS)이나 OpenAI 검사가 그렇게 본 글
const crisisIn = (text, aiFlags) => wordFlags(text).includes('crisis') || Boolean(aiFlags?.includes('crisis'));
// 공개 기도에 많이 힘든 마음이 담긴 글이 들어오면 섬을 띄우지 않고 중보기도팀만 본다.
// 내릴 때는 부탁한 분이 고른 공개 범위(asked)도 함께 적어 둔다 (asked 가 없던 기도도 다시 올릴 수 있게)
const holdIfCrisis = (p, text, aiFlags) => (p.vis === 'public' && crisisIn(text, aiFlags) ? { vis: 'team', asked: askedOf(p) } : {});

/* ── 돌려주는 모양 ── */
// 모두에게: 누가 부탁했는지(owner)와 팀이 아직 읽지 않은 글은 빼고
const publicView = (p) => ({
    id: p.id,
    title: p.title,
    text: p.text,
    name: p.name ?? null,
    count: p.count || 0,
    cheers: cheersOf(p),
    joy: p.joy || 0,
    status: p.status,
    answerNote: p.answerNote ?? null,
    answeredAt: p.answeredAt ?? null,
    createdAt: p.createdAt,
    until: p.until,
    teamPrayedAt: p.teamPrayedAt ?? null,
});
// 부탁한 분께: 내가 고친 글 · 남긴 감사 한 줄은 팀이 읽기 전에도 그대로 보인다
const ownerView = (p) => ({
    ...publicView(p),
    text: p.pendingEdit ? p.pendingEdit.text : p.text,
    name: p.pendingEdit ? p.pendingEdit.name ?? null : p.name ?? null,
    vis: p.vis,
    asked: askedOf(p),
    editPending: Boolean(p.pendingEdit),
    answerNote: p.pendingNote ?? p.answerNote ?? null,
    notePending: Boolean(p.pendingNote),
});
// 중보기도팀에게: 모두. 자동 검사 표시(낱말 목록 + OpenAI)는 글마다 따로: 지금 글 · 고친 글 · 감사 한 줄
const teamView = (p) => {
    const flags = mergeFlags(wordFlags(p.text, p.name), p.aiFlags);
    const editFlags = p.pendingEdit ? mergeFlags(wordFlags(p.pendingEdit.text, p.pendingEdit.name), p.pendingEdit.aiFlags) : [];
    const noteFlags = p.pendingNote ? mergeFlags(wordFlags(p.pendingNote), p.noteAiFlags) : [];
    return {
        ...publicView(p),
        vis: p.vis,
        asked: askedOf(p),
        by: p.by ?? null,
        asker: p.asker ?? null,
        keyed: Boolean(p.owner), // 열쇠가 있는지만 알린다 (열쇠 이름은 보내지 않는다)
        pendingEdit: p.pendingEdit ? { text: p.pendingEdit.text, name: p.pendingEdit.name ?? null } : null,
        pendingNote: p.pendingNote ?? null,
        closedAt: p.closedAt ?? null,
        createdMs: p.createdMs || 0,
        review: p.status === 'pending' || Boolean(p.pendingEdit) || Boolean(p.pendingNote),
        flags,
        editFlags,
        noteFlags,
        // 많이 힘든 마음이 보이는 글은 팀이 먼저 살피도록 표시한다
        crisis: [flags, editFlags, noteFlags].some((list) => list.includes('crisis')),
    };
};

// 기도 섬에 보이는 것: 공개 · 팀 확인 끝 · 기간 안 (감사 편지가 온 기도는 온 뒤 30일까지)
const shownPublic = (p, today) => {
    if (p.vis !== 'public') return null;
    if (p.status === 'open' && p.until >= today) return publicView(p);
    if (p.status === 'answered' && p.answeredAt >= addDays(today, -ANSWERED_DAYS)) return publicView(p);
    return null;
};
const changed = (p, today) => ({ prayer: ownerView(p), public: shownPublic(p, today) });
const teamResult = (p) => ({ prayer: teamView(p) });

/* ── 받은 글 확인 ── */
const cleanText = (value) => {
    const text = String(value ?? '').trim();
    if (text.length < 2) fail('invalid', '기도 제목을 두 글자 이상 적어 주세요.');
    if (text.length > LIMITS.text) fail('invalid', `기도 제목은 ${LIMITS.text}자까지 적을 수 있어요.`);
    return text;
};
const cleanName = (value) => {
    const name = String(value ?? '').trim();
    if (name.length > LIMITS.name) fail('invalid', `이름은 ${LIMITS.name}자까지 적을 수 있어요.`);
    return name || null;
};
const cleanTitle = (value) => {
    const title = String(value ?? '').trim();
    if (!title || title.length > TITLE_MAX) fail('invalid', `짧은 제목은 1~${TITLE_MAX}자로 적어 주세요.`);
    return title;
};
const cleanNote = (value) => String(value ?? '').trim().slice(0, LIMITS.note);

// 새 기도 한 장 (홈페이지로 부탁한 기도 · 현장에서 받아 팀이 적은 기도가 같은 모양으로 시작한다)
const blankPrayer = (f, asked, text, today) => {
    const period = PERIODS.find((x) => x.id === f.period);
    if (!period) fail('invalid', '기도할 기간을 골라 주세요.');
    return {
        asked,
        vis: asked,
        status: 'pending',
        title: makeTitle(text),
        text,
        name: asked === 'public' ? cleanName(f.name) : null,
        count: 0,
        cheers: CHEERS.map(() => 0),
        joy: 0,
        answerNote: null,
        pendingNote: null,
        pendingEdit: null,
        createdAt: today,
        createdMs: Date.now(),
        until: addDays(today, period.days),
        answeredAt: null,
        closedAt: null,
        teamPrayedAt: null,
    };
};
// 2주 더: 이미 끝난 기도는 오늘부터 다시 센다
const extended = (p, today) => ({ until: addDays(p.until > today ? p.until : today, EXTEND_DAYS) });

/* ── 열쇠 ── */
const keyOf = async (store, digits) => (typeof digits === 'string' && KEY_RE.test(digits) ? store.keyId(digits) : null);
const ownerOf = async (store, digits) => {
    const keyId = await keyOf(store, digits);
    if (!keyId || !(await store.hasKey(keyId))) fail('no_key', NO_KEY, 404);
    return keyId;
};
const randomKey = () => {
    const box = new Uint32Array(1);
    // 4,200,000,000 아래에서만 뽑아 여덟 자리가 고르게 나오게
    do {
        crypto.getRandomValues(box);
    } while (box[0] >= 4_200_000_000);
    return String(box[0] % 100_000_000).padStart(8, '0');
};
const newKey = async (store) => {
    for (let i = 0; i < 12; i += 1) {
        const digits = randomKey();
        if (await store.addKey(await store.keyId(digits))) return digits;
    }
    return fail('busy', '잠시 문제가 생겼어요. 조금 뒤 다시 해 주세요.', 503);
};

// 열쇠 기록 정리 (서버는 지난 기도를 지울 때, 개발 화면은 기도 섬 · 팀 화면을 열 때 부른다).
// 확인 날이 지난 열쇠를 몇 개씩 보고, 그 열쇠로 부탁한 기도가 하나도 없으면 지우고 아니면 한 달 뒤 다시 본다.
// 기도를 모두 지운 뒤 곧 다시 부탁하면 대개 확인 날 전이라 같은 열쇠를 그대로 쓴다
export const sweepKeys = async (store, limit = 5) => {
    const drop = [];
    const keep = [];
    for (const keyId of await store.dueKeys(limit)) {
        if ((await store.owned(keyId)).length) keep.push(keyId);
        else drop.push(keyId);
    }
    if (drop.length || keep.length) await store.settleKeys({ drop, keep });
    return { dropped: drop.length, kept: keep.length };
};

/* ── 기도 찾기 ── */
const found = async (store, id) => {
    const p = typeof id === 'string' && ID_RE.test(id) ? await store.get(id) : null;
    if (!p) fail('not_found', NOT_FOUND, 404);
    return p;
};
const owned = async (store, digits, id) => {
    const keyId = await keyOf(store, digits);
    const p = keyId && typeof id === 'string' && ID_RE.test(id) ? await store.get(id) : null;
    if (!p || p.owner !== keyId || !(await store.hasKey(keyId))) fail('not_owner', NOT_OWNER, 403);
    return p;
};
const save = async (store, p, fields) => {
    const next = { ...p, ...fields };
    const all = { ...fields, ...derive(next, store.today()) };
    await store.update(p.id, all);
    return { ...next, ...all };
};

/* ── 누구나 · 부탁한 분 ── */
const PUBLIC = {
    // flowers: 광장 꽃밭의 꽃. 홈페이지에 떠 있던 기도가 끝날 때마다 한 송이 (감사 편지가 왔든 기간이 지났든 똑같은 꽃).
    // 기간이 막 지나 아직 지우지 않은 기도는 여기서 세고, 마무리했거나 지운 기도는 숫자(store.flowers)로만 남아 있다.
    // '지우기'로 지운 기도와 팀에게만 부탁한 기도는 꽃을 남기지 않는다
    async list(store) {
        const today = store.today();
        const [listed, kept] = await Promise.all([store.listed(), store.flowers()]);
        const prayers = listed.map((p) => shownPublic(p, today)).filter(Boolean);
        return { prayers, flowers: kept + listed.length - prayers.length };
    },

    async submit(store, f, ctx) {
        const text = cleanText(f.text);
        const asked = f.vis === 'team' ? 'team' : 'public';
        if (asked === 'public' && f.consent !== true) fail('invalid', '홈페이지에 올리는 데 동의해 주세요.');
        if (f.sensitive !== true) fail('invalid', '민감한 내용 처리에 동의해 주세요.');
        const today = store.today();
        const p = blankPrayer(f, asked, text, today);
        // 사람에게는 보이지 않는 칸(website)이 채워져 왔으면 자동 등록 프로그램으로 보고, 받은 척만 하고 저장하지 않는다
        if (f.website) {
            const digits = typeof f.key === 'string' && KEY_RE.test(f.key) ? f.key : randomKey();
            return { key: digits, prayer: ownerView({ ...p, id: `x${p.createdMs.toString(36)}` }) };
        }
        // 많이 힘든 마음이 담긴 글은 공개로 부탁해도 중보기도팀만 먼저 본다 (올릴지는 팀이 정한다).
        // OpenAI 검사가 그렇게 본 글도 같다. crisis: 부탁한 분 화면에 109 상담 전화를 안내한다 (팀에게만 부탁한 글도)
        p.aiFlags = await aiCheck(ctx, text);
        const crisis = crisisIn(text, p.aiFlags);
        if (crisis) p.vis = 'team';
        const given = await keyOf(store, f.key);
        const digits = given && (await store.hasKey(given)) ? f.key : await newKey(store);
        const owner = await store.keyId(digits);
        const created = await store.create({ ...p, owner, ...derive(p, today) });
        return { key: digits, prayer: { ...ownerView(created), crisis } };
    },

    async pray(store, { id }) {
        const p = await found(store, id);
        if (p.status !== 'open' || !shownPublic(p, store.today())) {
            fail('not_open', p.status === 'answered' ? '이 섬에는 감사 편지가 왔어요. 새로 들어오시면 읽을 수 있어요.' : '이 섬은 기도 기간이 끝나 길에서 내려갔어요.', 409);
        }
        return { count: await store.bump(p.id, 'count') };
    },

    async cheer(store, { id, index }) {
        const p = await found(store, id);
        if (!Number.isInteger(index) || index < 0 || index >= CHEERS.length) fail('invalid', '마음 한마디를 골라 주세요.');
        if (!shownPublic(p, store.today())) fail('not_open', '지금은 마음을 보낼 수 없는 기도예요.', 409);
        const cheers = cheersOf(p);
        cheers[index] = await store.bump(p.id, `cheer${index}`);
        return { cheers };
    },

    async joy(store, { id }) {
        const p = await found(store, id);
        if (p.status !== 'answered' || !shownPublic(p, store.today())) {
            fail('not_answered', '아직 감사 편지가 오지 않은 기도예요.', 409);
        }
        return { joy: await store.bump(p.id, 'joy') };
    },

    async mine(store, { key }) {
        const owner = await ownerOf(store, key);
        return { prayers: (await store.owned(owner)).filter((p) => p.status !== 'closed').map(ownerView) };
    },

    async edit(store, { key, id, text, name }, ctx) {
        const p = await owned(store, key, id);
        if (p.status !== 'pending' && p.status !== 'open') fail('not_open', '지금은 고칠 수 없는 기도예요.', 409);
        const nextText = cleanText(text);
        const nextName = askedOf(p) === 'public' ? cleanName(name) : null;
        // 이미 검사한 글이면(이름만 고친 때 · 기다리는 고친 글과 같을 때) OpenAI 에 다시 묻지 않는다
        const checked = async () => {
            if (nextText === p.text) return p.aiFlags ?? null;
            if (p.pendingEdit && nextText === p.pendingEdit.text) return p.pendingEdit.aiFlags ?? null;
            return aiCheckOf(ctx, p, nextText);
        };
        let fields;
        let crisis = false;
        if (p.status === 'pending' || p.vis === 'team') {
            // 아직 섬이 떠오르지 않았거나 팀에게만 보이는 기도는 바로 고친다
            const aiFlags = await checked();
            crisis = crisisIn(nextText, aiFlags);
            fields = { text: nextText, name: nextName, aiFlags, pendingEdit: null, ...holdIfCrisis(p, nextText, aiFlags) };
            if (p.status === 'pending') fields.title = makeTitle(nextText);
        } else if (nextText === p.text && nextName === (p.name ?? null)) {
            fields = { pendingEdit: null };
        } else {
            // 섬이 떠 있는 공개 기도는 중보기도팀이 다시 읽은 뒤 바뀐다 (그동안 섬에는 예전 글)
            const aiFlags = await checked();
            crisis = crisisIn(nextText, aiFlags);
            fields = { pendingEdit: { text: nextText, name: nextName, aiFlags } };
        }
        const result = changed(await save(store, p, fields), store.today());
        return { ...result, prayer: { ...result.prayer, crisis } };
    },

    async answer(store, { key, id, note }, ctx) {
        const p = await owned(store, key, id);
        if (p.status !== 'open') fail('not_open', '지금은 감사 편지를 보낼 수 없는 기도예요.', 409);
        const text = cleanNote(note);
        const today = store.today();
        const fields = { status: 'answered', answeredAt: today };
        if (p.vis === 'public' && text) {
            // 감사 한 줄은 팀이 읽은 뒤 함께 보이고, 그동안 교회 식구들에게는 기본 인사가 보인다
            Object.assign(fields, { pendingNote: text, noteAiFlags: await aiCheckOf(ctx, p, text), answerNote: DEFAULT_THANKS });
        } else {
            Object.assign(fields, { answerNote: text || DEFAULT_THANKS, pendingNote: null, noteAiFlags: null });
        }
        return changed(await save(store, p, fields), today);
    },

    async extend(store, { key, id }) {
        const p = await owned(store, key, id);
        if (p.status !== 'pending' && p.status !== 'open') fail('not_open', '지금은 기간을 늘릴 수 없는 기도예요.', 409);
        const today = store.today();
        return changed(await save(store, p, extended(p, today)), today);
    },

    // 마무리: 섬이 길에서 내려가고, 떠 있던 섬이었으면 꽃밭에 꽃이 한 송이 남는다
    async close(store, { key, id }) {
        const p = await owned(store, key, id);
        await save(store, p, { status: 'closed', closedAt: store.today() });
        if (p.listed) await store.bloom();
        return { ok: true };
    },

    async delete(store, { key, id }) {
        const p = await owned(store, key, id);
        await store.remove(p.id);
        return { ok: true };
    },

    // 이 기기의 열쇠(from)로 부탁한 기도를 불러온 열쇠(to)로 옮겨 하나로 묶는다. from 열쇠는 없어진다.
    // from 도 있는 열쇠여야 한다: 아니면 남의 열쇠를 차례로 넣어 보는 길이 된다 (서버는 틀린 열쇠로 센다).
    // 이미 없어진 열쇠(다른 기기에서 묶었거나 새 열쇠를 받았을 때)면 no_old_key 라서 화면은 그냥 넘어간다
    async merge(store, { from, to }) {
        const target = await ownerOf(store, to);
        const source = await keyOf(store, from);
        if (!source || !(await store.hasKey(source))) fail('no_old_key', '이 기기에 있던 열쇠는 이미 없어졌어요.', 404);
        if (source !== target) {
            const moving = await store.owned(source);
            await store.updateMany(moving.map((p) => ({ id: p.id, fields: { owner: target } })));
            await store.dropKey(source);
        }
        return { ok: true };
    },
};

/* ── 중보기도팀 (명단에 있는 계정인지는 서버가 먼저 확인한다) ── */
const TEAM = {
    async list(store) {
        const order = { pending: 0, open: 1, answered: 2, closed: 3 };
        const prayers = (await store.all())
            .map(teamView)
            .sort((a, b) => Number(b.review) - Number(a.review)
                || (order[a.status] ?? 9) - (order[b.status] ?? 9)
                || b.createdMs - a.createdMs);
        return { prayers, today: store.today() };
    },

    // 현장에서 받은 기도(종이 · 전화 · 말)를 대신 적는다. 팀이 이미 읽은 글이라 확인 단계 없이 바로 순서지에,
    // 공개면 섬도 바로 떠오른다. 열쇠는 없고, 바라시면 '열쇠 만들어 드리기'(rekey)로 드린다.
    // 글은 OpenAI 에 보내지 않는다. 많이 힘든 마음이 담긴 글은 공개를 골라도 낱말 목록으로 보고 팀만 보기로 받아 둔다
    async add(store, f) {
        const text = cleanText(f.text);
        const asked = f.vis === 'public' ? 'public' : 'team';
        if (f.sensitive !== true) fail('invalid', '적어 두는 데 동의하셨는지 부탁하신 분께 여쭤봐 주세요.');
        if (asked === 'public' && f.consent !== true) fail('invalid', '홈페이지에 올리는 데 동의하셨는지 부탁하신 분께 여쭤봐 주세요.');
        const today = store.today();
        const p = {
            ...blankPrayer(f, asked, text, today),
            status: 'open',
            by: 'team',
            asker: cleanName(f.asker),
            aiFlags: null,
            ...(f.title === undefined ? {} : { title: cleanTitle(f.title) }),
        };
        Object.assign(p, holdIfCrisis(p, text, null));
        return teamResult(await store.create({ ...p, owner: null, ...derive(p, today) }));
    },

    // 받은 기도를 확인한다 (짧은 제목을 다듬어서): 공개 기도는 섬으로, 팀만 보는 기도는 순서지에
    async approve(store, { id, title }) {
        const p = await found(store, id);
        if (p.status !== 'pending') fail('not_pending', '이미 확인한 기도예요.', 409);
        return teamResult(await save(store, p, { status: 'open', ...(title === undefined ? {} : { title: cleanTitle(title) }) }));
    },

    async 'apply-edit'(store, { id, title }) {
        const p = await found(store, id);
        if (!p.pendingEdit) fail('no_change', '확인할 고친 글이 없어요.', 409);
        return teamResult(await save(store, p, {
            text: p.pendingEdit.text,
            name: p.pendingEdit.name ?? null,
            aiFlags: p.pendingEdit.aiFlags ?? null,
            pendingEdit: null,
            ...holdIfCrisis(p, p.pendingEdit.text, p.pendingEdit.aiFlags),
            ...(title === undefined ? {} : { title: cleanTitle(title) }),
        }));
    },

    async 'drop-edit'(store, { id }) {
        const p = await found(store, id);
        return teamResult(await save(store, p, { pendingEdit: null }));
    },

    async 'apply-note'(store, { id }) {
        const p = await found(store, id);
        if (!p.pendingNote) fail('no_change', '확인할 감사 한 줄이 없어요.', 409);
        return teamResult(await save(store, p, {
            answerNote: p.pendingNote,
            pendingNote: null,
            noteAiFlags: null,
            ...holdIfCrisis(p, p.pendingNote, p.noteAiFlags),
        }));
    },

    async 'drop-note'(store, { id }) {
        const p = await found(store, id);
        return teamResult(await save(store, p, { pendingNote: null, noteAiFlags: null }));
    },

    // 열쇠를 잊은 분이 전화로 부탁하면 대신 고친다 (짧은 제목만 다듬을 때도).
    // 섬을 띄우기 전에 전화번호 같은 것을 지울 때도 쓴다 (확인 전 기도의 '글 고치기')
    async edit(store, { id, text, name, title, asker }) {
        const p = await found(store, id);
        const fields = {};
        if (text !== undefined) {
            fields.text = cleanText(text);
            // 팀이 고친 글은 OpenAI 에 다시 묻지 않는다. 많이 힘든 마음 표시만 남긴다 (낱말 목록은 고친 글로 다시 본다)
            if (fields.text !== p.text) fields.aiFlags = p.aiFlags?.includes('crisis') ? ['crisis'] : null;
        }
        if (name !== undefined) fields.name = askedOf(p) === 'public' ? cleanName(name) : null;
        if (title !== undefined) fields.title = cleanTitle(title);
        // 부탁하신 분 이름은 현장에서 받은 기도에만 적는다 (홈페이지로 이름 없이 부탁한 분의 이름을 적어 두지 않게)
        if (asker !== undefined && p.by === 'team') fields.asker = cleanName(asker);
        if (!Object.keys(fields).length) fail('invalid', '고칠 내용이 없어요.');
        return teamResult(await save(store, p, fields));
    },

    // 기도 섬에 올리기 어려운 글: 홈페이지에서는 내리고 중보기도팀만 기도한다.
    // 부탁한 분이 고른 이름은 남겨 둔다 ('기도 섬에 올리기'로 다시 올리면 그대로 보이게)
    async only(store, { id }) {
        const p = await found(store, id);
        return teamResult(await save(store, p, {
            vis: 'team',
            asked: askedOf(p),
            ...(p.status === 'pending' ? { status: 'open' } : {}),
            ...(p.pendingEdit ? { text: p.pendingEdit.text, aiFlags: p.pendingEdit.aiFlags ?? null, pendingEdit: null } : {}),
            ...(p.pendingNote ? { answerNote: p.pendingNote, pendingNote: null, noteAiFlags: null } : {}),
        }));
    },

    // 부탁한 분이 홈페이지에 올리는 데 동의했지만 팀만 보고 있던 기도를 기도 섬에 올린다
    // (많이 힘든 마음이 담겨 팀만 보기로 받아 둔 기도 · 팀이 '중보기도팀만 기도하기'로 둔 기도)
    async show(store, { id, title }) {
        const p = await found(store, id);
        if (askedOf(p) !== 'public') fail('no_consent', '부탁하신 분이 홈페이지에 올리는 데 동의하지 않은 기도예요.', 409);
        if (p.vis === 'public') fail('no_change', '이미 기도 섬에 떠 있는 기도예요.', 409);
        if (p.status === 'closed') fail('not_open', '마무리한 기도는 기도 섬에 올릴 수 없어요.', 409);
        return teamResult(await save(store, p, {
            vis: 'public',
            ...(p.status === 'pending' ? { status: 'open' } : {}),
            ...(title === undefined ? {} : { title: cleanTitle(title) }),
        }));
    },

    // 부탁하신 분이 감사 소식을 알려 오시면 대신 남긴다 (열쇠가 없는 현장 기도 · 열쇠를 잊은 분).
    // 팀이 적은 감사 한 줄이라 다시 확인하지 않고 바로 보인다
    async answer(store, { id, note }) {
        const p = await found(store, id);
        if (p.status !== 'open') fail('not_open', '지금은 감사 편지를 남길 수 없는 기도예요.', 409);
        const text = cleanNote(note);
        return teamResult(await save(store, p, {
            status: 'answered',
            answeredAt: store.today(),
            answerNote: text || DEFAULT_THANKS,
            pendingNote: null,
            noteAiFlags: null,
            ...holdIfCrisis(p, text, null),
        }));
    },

    // 더 기도해 달라고 하시면 2주 늘린다. 기간이 끝난 기도도 오늘부터 다시 2주
    async extend(store, { id }) {
        const p = await found(store, id);
        if (p.status !== 'pending' && p.status !== 'open') fail('not_open', '지금은 기간을 늘릴 수 없는 기도예요.', 409);
        return teamResult(await save(store, p, extended(p, store.today())));
    },

    async close(store, { id }) {
        const p = await found(store, id);
        const next = await save(store, p, { status: 'closed', closedAt: store.today() });
        if (p.listed) await store.bloom();
        return teamResult(next);
    },

    async delete(store, { id }) {
        const p = await found(store, id);
        await store.remove(p.id);
        return { ok: true };
    },

    // 화요 중보기도회에서 함께 기도한 기도 제목에 날짜를 남긴다
    async prayed(store, { ids, date }) {
        if (!Array.isArray(ids) || !ids.length || ids.length > 300) fail('invalid', '기도한 기도 제목을 골라 주세요.');
        if (date !== undefined && !isDay(date)) fail('invalid', '날짜 모양이 맞지 않아요.');
        const day = date ?? store.today();
        const wanted = [...new Set(ids.filter((id) => typeof id === 'string' && ID_RE.test(id)))];
        const prayers = wanted.length ? await store.getMany(wanted) : [];
        // 기도한 날짜는 기도 섬에 보일지 · 지울 날에 영향이 없어 그 칸만 바꾼다
        await store.updateMany(prayers.map((p) => ({ id: p.id, fields: { teamPrayedAt: day } })));
        return { prayers: prayers.map((p) => teamView({ ...p, teamPrayedAt: day })) };
    },

    // 열쇠를 잊은 분께 새 열쇠를 드린다: 그분 기도를 모두 새 열쇠로 옮기고, 잃어버린 열쇠는 없앤다.
    // 현장에서 받은 기도처럼 열쇠가 없으면 이 기도 하나에 처음 열쇠를 만들어 드린다
    async rekey(store, { id }) {
        const p = await found(store, id);
        const digits = await newKey(store);
        const owner = await store.keyId(digits);
        const items = p.owner ? await store.owned(p.owner) : [p];
        await store.updateMany(items.map((x) => ({ id: x.id, fields: { owner } })));
        if (p.owner && p.owner !== owner) await store.dropKey(p.owner);
        return { key: digits, count: items.length };
    },
};

// action: list · submit · pray · cheer · joy · mine · edit · answer · extend · close · delete · merge
//         team-list · team-add · team-approve · team-apply-edit · team-drop-edit · team-apply-note · team-drop-note
//         team-edit · team-only · team-show · team-answer · team-extend · team-close · team-delete · team-prayed · team-rekey
// team: 서버가 중보기도팀 명단(prayerTeam)에 있는 계정의 로그인을 확인했을 때만 true
// check: OpenAI 검사 (서버가 OPENAI_API_KEY 가 있을 때만 넘긴다. 글 → 표시 목록, 못 했으면 null. 오류를 던지지 않는다)
export const runPrayerAction = async (store, action, body, { team = false, check = null } = {}) => {
    const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
    const ctx = { check };
    const name = String(action ?? '');
    if (name.startsWith('team-')) {
        if (!team) fail('forbidden', '중보기도팀 계정으로 로그인해 주세요.', 403);
        const run = Object.hasOwn(TEAM, name.slice(5)) ? TEAM[name.slice(5)] : null;
        if (!run) fail('unknown', '알 수 없는 요청이에요.', 404);
        return run(store, input, ctx);
    }
    const run = Object.hasOwn(PUBLIC, name) ? PUBLIC[name] : null;
    if (!run) fail('unknown', '알 수 없는 요청이에요.', 404);
    return run(store, input, ctx);
};
