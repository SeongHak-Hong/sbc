// /api/prayer/<동작> — 중보기도 '기도 섬'(/prayer)의 서버 함수.
// 무엇을 받아 무엇을 돌려주는지는 src/lib/prayerCore.js 에 있다 (개발 화면의 예시 저장소와 같은 규칙).
// 여기서 하는 일: Firestore 에 읽고 쓰기(서비스 계정) · 내 기도 열쇠를 HMAC 으로 바꾸기 ·
//               중보기도팀 로그인 · 명단 확인 · 한곳에서 너무 많이 보내지 못하게 막기 · 지울 날이 지난 기도 지우기.
//
// Cloudflare Pages 대시보드 > Settings > Variables and Secrets 에 넣을 값 (순서는 docs/prayer-setup.md):
//   PRAYER_SERVICE_ACCOUNT   Firestore 만 쓸 수 있는 서비스 계정 키 (JSON 파일 내용 전체) — Secret 으로
//   PRAYER_KEY_SECRET        열쇠를 바꿔 저장할 때 섞는 긴 비밀 문자열 (32자 이상) — Secret 으로.
//                            바꾸면 그동안 나눠 드린 열쇠가 모두 맞지 않게 되니, 한 번 정하면 그대로 둔다
//   VITE_FIREBASE_PROJECT_ID 이미 있음 (Firestore 프로젝트 · 중보기도팀 로그인 확인)
//   OPENAI_API_KEY           기도 글 자동 검사(OpenAI 검사, 무료) 키 — Secret 으로. 없으면 낱말 목록으로만 살핀다 (docs ⑦)
// Firestore 컬렉션: prayers(기도) · prayerKeys(열쇠, 문서 이름이 HMAC. 만든 시각과 다음 확인 시각만) · prayerLimits(횟수 세기, 한 시간 단위)
//                  · prayerBloom(꽃밭: 끝난 기도의 수 하나만. 문서 all 의 n) · prayerTeam(중보기도팀 명단, 문서 이름이 계정 UID.
//                    사람이 콘솔에서 만들고 이 함수는 읽기만)
// 브라우저는 이 다섯 컬렉션을 직접 읽거나 쓰지 않는다. Firestore 규칙에서 열어 두지 않는다.
// 접속한 곳(IP)은 저장하지 않는다: 횟수를 셀 때만 비밀 문자열과 섞어 알아볼 수 없는 이름으로 바꿔 두 시간 쓴다.
import { createRemoteJWKSet, importPKCS8, jwtVerify, SignJWT } from 'jose';
import { KEY_CHECK_DAYS, PrayerFail, runPrayerAction, sweepKeys } from '../../../src/lib/prayerCore.js';
import { aiCheckOn, moderate } from '../../../src/lib/prayerCheck.js';

const FIRESTORE = 'https://firestore.googleapis.com/v1';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const HOUR = 3600000;
const KST = 9 * HOUR;
const MAX_BODY = 16 * 1024;

// 한곳(IP)에서 한 시간에 보낼 수 있는 횟수 [세는 칸, 횟수].
// 교회 와이파이처럼 여럿이 한 주소를 쓰는 곳에서, 주일 예배 뒤 여럿이 한꺼번에 부탁하고 다리를 놓아도 막히지 않게 넉넉하게
const HOURLY = {
    submit: ['write', 30],
    pray: ['tap', 600],
    cheer: ['tap', 600],
    joy: ['tap', 600],
    edit: ['owner', 60],
    answer: ['owner', 60],
    extend: ['owner', 60],
    close: ['owner', 60],
    delete: ['owner', 60],
};
// 열쇠를 확인하는 동작: 틀린 열쇠를 한 시간에 20번 넘게 넣으면 그 시간 동안은 확인을 쉰다 (숫자를 차례로 넣어 보는 것을 막는다)
const KEYED = new Set(['mine', 'merge', 'edit', 'answer', 'extend', 'close', 'delete']);
const MISS_CODES = new Set(['no_key', 'not_owner', 'no_old_key']);
const MISS_MAX = 20;
// 지울 날이 지난 기도 · 다 쓴 횟수 칸 · 기도가 하나도 없는 열쇠 기록은 누군가 기도 섬을 쓸 때 10분에 한 번쯤 (팀 화면은 열 때마다) 정리한다
const SWEEP_EVERY = 10 * 60000;
let lastSweep = 0;

const reply = (status, data) =>
    Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
const limited = () => new PrayerFail('limited', '여러 번 보내셨어요. 한 시간쯤 뒤에 다시 해 주세요.', 429);

/* ── 꽃밭: 끝난 기도의 수 (글 · 이름 없이 숫자만) ── */
const bloomWrite = (db, n) => ({
    update: { name: `${db.root}/prayerBloom/all`, fields: {} },
    updateMask: { fieldPaths: [] },
    updateTransforms: [{ fieldPath: 'n', increment: { integerValue: String(n) } }],
});

/* ── 날짜 ── */
const kstToday = () => new Date(Date.now() + KST).toISOString().slice(0, 10);
const kstMidnight = (day) => new Date(`${day}T00:00:00+09:00`);
// 열쇠 기록을 다시 볼 시각 (그 열쇠로 부탁한 기도가 남아 있는지)
const nextKeyCheck = (from) => new Date(from.getTime() + KEY_CHECK_DAYS * 24 * HOUR);

/* ── HMAC (열쇠 · 횟수 칸 이름) ── */
const utf8 = new TextEncoder();
let hmac = null; // { secret, key }
const hmacHex = async (secret, value) => {
    if (hmac?.secret !== secret) {
        const key = await crypto.subtle.importKey('raw', utf8.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        hmac = { secret, key };
    }
    const signature = new Uint8Array(await crypto.subtle.sign('HMAC', hmac.key, utf8.encode(value)));
    return Array.from(signature, (b) => b.toString(16).padStart(2, '0')).join('');
};

/* ── 서비스 계정 → 접근 토큰 (한 시간짜리, 함수가 살아 있는 동안 다시 쓴다) ── */
let cachedToken = null; // { value, expires, email }
const serviceToken = async (account) => {
    const now = Math.floor(Date.now() / 1000);
    if (cachedToken && cachedToken.email === account.client_email && cachedToken.expires - 300 > now) return cachedToken.value;
    const key = await importPKCS8(String(account.private_key).replace(/\\n/g, '\n'), 'RS256');
    const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/datastore' })
        .setProtectedHeader({ alg: 'RS256', typ: 'JWT', ...(account.private_key_id ? { kid: account.private_key_id } : {}) })
        .setIssuer(account.client_email)
        .setSubject(account.client_email)
        .setAudience(TOKEN_URL)
        .setIssuedAt(now)
        .setExpirationTime(now + 3600)
        .sign(key);
    const response = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token) {
        throw new Error(`서비스 계정 토큰을 받지 못했어요: ${response.status} ${data.error ?? ''} ${data.error_description ?? ''}`);
    }
    cachedToken = { value: data.access_token, expires: now + Number(data.expires_in || 3600), email: account.client_email };
    return cachedToken.value;
};

/* ── Firestore REST ── */
const encode = (value) => {
    if (value === null || value === undefined) return { nullValue: null };
    if (value instanceof Date) return { timestampValue: value.toISOString() };
    if (typeof value === 'boolean') return { booleanValue: value };
    if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
    if (typeof value === 'string') return { stringValue: value };
    if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
    return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)])) } };
};
const decode = (value) => {
    if (!value) return null;
    if ('integerValue' in value) return Number(value.integerValue);
    if ('doubleValue' in value) return Number(value.doubleValue);
    if ('stringValue' in value) return value.stringValue;
    if ('booleanValue' in value) return value.booleanValue;
    if ('timestampValue' in value) return value.timestampValue;
    if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(decode);
    if ('mapValue' in value) {
        return Object.fromEntries(Object.entries(value.mapValue.fields ?? {}).map(([k, v]) => [k, decode(v)]));
    }
    return null;
};

const firestore = (projectId, token) => {
    const root = `projects/${projectId}/databases/(default)/documents`;
    // allow404: 없으면 null · allow409: 이미 있으면 { conflict: true }
    const call = async (method, path, body, { allow404 = false, allow409 = false } = {}) => {
        const response = await fetch(`${FIRESTORE}/${path}`, {
            method,
            headers: { Authorization: `Bearer ${await token()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
            body: body ? JSON.stringify(body) : undefined,
        });
        if (response.status === 404 && allow404) return null;
        if (response.status === 409 && allow409) return { conflict: true };
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(`Firestore ${method} ${path.split('?')[0]}: ${response.status} ${data.error?.status ?? ''} ${data.error?.message ?? ''}`);
        }
        return data;
    };
    const query = async (collectionId, where, limit) => {
        const structuredQuery = { from: [{ collectionId }], limit };
        if (where) {
            structuredQuery.where = { fieldFilter: { field: { fieldPath: where[0] }, op: where[1], value: encode(where[2]) } };
        }
        const rows = await call('POST', `${root}:runQuery`, { structuredQuery });
        return (Array.isArray(rows) ? rows : []).filter((row) => row.document).map((row) => row.document);
    };
    const commit = (writes, options) => call('POST', `${root}:commit`, { writes }, options);
    return { root, call, query, commit };
};

// 마음 한마디 세 칸은 하나씩 올릴 수 있게 cheer0~2 로 나눠 저장하고, 지울 날(keepUntil)은 deleteAt 시각으로도 적는다
const toFields = (prayer) => {
    const fields = {};
    for (const [k, v] of Object.entries(prayer)) {
        if (k === 'id' || v === undefined) continue;
        if (k === 'cheers') {
            v.forEach((n, i) => {
                fields[`cheer${i}`] = encode(n);
            });
            continue;
        }
        fields[k] = encode(v);
        if (k === 'keepUntil' && v) fields.deleteAt = encode(kstMidnight(v));
    }
    return fields;
};
const fromDoc = (doc) => {
    const { cheer0 = 0, cheer1 = 0, cheer2 = 0, deleteAt: _deleteAt, ...rest } = Object.fromEntries(
        Object.entries(doc.fields ?? {}).map(([k, v]) => [k, decode(v)]),
    );
    return { ...rest, id: doc.name.slice(doc.name.lastIndexOf('/') + 1), cheers: [cheer0, cheer1, cheer2] };
};

// prayerCore.js 가 바라는 저장소 (개발 화면 prayerSample.js 의 memoryStore 와 같은 이름)
const prayerStore = (db, secret) => {
    const doc = (id) => `${db.root}/prayers/${id}`;
    const keyDoc = (keyId) => `${db.root}/prayerKeys/${keyId}`;
    const notFound = () => new PrayerFail('not_found', '이 기도는 이미 내려갔어요.', 404);
    return {
        today: kstToday,
        keyId: (digits) => hmacHex(secret, `prayer-key:${digits}`),
        hasKey: async (keyId) => Boolean(await db.call('GET', keyDoc(keyId), undefined, { allow404: true })),
        addKey: async (keyId) => {
            const now = new Date();
            const fields = { createdAt: encode(now), checkAt: encode(nextKeyCheck(now)) };
            const result = await db.call('POST', `${db.root}/prayerKeys?documentId=${keyId}`, { fields }, { allow409: true });
            return !result.conflict;
        },
        dropKey: async (keyId) => {
            await db.call('DELETE', keyDoc(keyId), undefined, { allow404: true });
        },
        dueKeys: async (limit) => (await db.query('prayerKeys', ['checkAt', 'LESS_THAN', new Date()], limit))
            .map((d) => d.name.slice(d.name.lastIndexOf('/') + 1)),
        // 한 번에 함께: 기도가 없는 열쇠는 지우고, 아직 있는 열쇠는 다음 확인 시각만 바꾼다.
        // 그사이 다른 일(새 열쇠 드리기 등)로 없어진 열쇠가 있으면 아무것도 바뀌지 않고 다음 정리 때 다시 본다
        settleKeys: async ({ drop, keep }) => {
            const next = encode(nextKeyCheck(new Date()));
            await db.commit([
                ...drop.map((keyId) => ({ delete: keyDoc(keyId) })),
                ...keep.map((keyId) => ({
                    update: { name: keyDoc(keyId), fields: { checkAt: next } },
                    updateMask: { fieldPaths: ['checkAt'] },
                    currentDocument: { exists: true },
                })),
            ], { allow404: true });
        },
        get: async (id) => {
            const found = await db.call('GET', doc(id), undefined, { allow404: true });
            return found ? fromDoc(found) : null;
        },
        getMany: async (ids) => {
            const rows = await db.call('POST', `${db.root}:batchGet`, { documents: ids.map(doc) });
            return (Array.isArray(rows) ? rows : []).filter((row) => row.found).map((row) => fromDoc(row.found));
        },
        listed: async () => (await db.query('prayers', ['listed', 'EQUAL', true], 500)).map(fromDoc),
        owned: async (keyId) => (await db.query('prayers', ['owner', 'EQUAL', keyId], 200)).map(fromDoc),
        all: async () => (await db.query('prayers', null, 1000)).map(fromDoc),
        create: async (fields) => fromDoc(await db.call('POST', `${db.root}/prayers`, { fields: toFields(fields) })),
        update: async (id, fields) => {
            const body = toFields(fields);
            const mask = Object.keys(body).map((k) => `updateMask.fieldPaths=${k}`).join('&');
            const result = await db.call('PATCH', `${doc(id)}?${mask}&currentDocument.exists=true`, { fields: body }, { allow404: true });
            if (!result) throw notFound();
        },
        updateMany: async (changes) => {
            if (!changes.length) return;
            const writes = changes.map(({ id, fields }) => {
                const body = toFields(fields);
                return { update: { name: doc(id), fields: body }, updateMask: { fieldPaths: Object.keys(body) }, currentDocument: { exists: true } };
            });
            // 한 번에 함께 바뀐다. 그사이 하나라도 지워졌으면 아무것도 바뀌지 않는다
            if (!(await db.commit(writes, { allow404: true }))) throw notFound();
        },
        bump: async (id, field) => {
            const result = await db.commit([{
                transform: { document: doc(id), fieldTransforms: [{ fieldPath: field, increment: { integerValue: '1' } }] },
                currentDocument: { exists: true },
            }], { allow404: true });
            if (!result) throw notFound();
            return decode(result.writeResults?.[0]?.transformResults?.[0]) ?? 0;
        },
        remove: async (id) => {
            await db.call('DELETE', doc(id), undefined, { allow404: true });
        },
        // 꽃을 세지 못해도 섬을 보여 주고 마무리하는 일은 그대로 되게 한다
        flowers: async () => {
            try {
                const found = await db.call('GET', `${db.root}/prayerBloom/all`, undefined, { allow404: true });
                return decode(found?.fields?.n) ?? 0;
            } catch (error) {
                console.error('꽃밭 읽기 실패', error);
                return 0;
            }
        },
        bloom: async () => {
            await db.commit([bloomWrite(db, 1)]).catch((error) => console.error('꽃밭 세기 실패', error));
        },
    };
};

/* ── 한곳에서 너무 많이 보내지 않게 ── */
const limiter = (db, secret, ip) => {
    const hour = Math.floor(Date.now() / HOUR);
    const expiresAt = new Date((hour + 2) * HOUR);
    const docName = async (bucket) => `${db.root}/prayerLimits/${await hmacHex(secret, `prayer-limit:${bucket}:${ip}:${hour}`)}`;
    const countUp = async (bucket) => {
        const result = await db.commit([{
            update: { name: await docName(bucket), fields: { expiresAt: encode(expiresAt) } },
            updateMask: { fieldPaths: ['expiresAt'] },
            updateTransforms: [{ fieldPath: 'n', increment: { integerValue: '1' } }],
        }]);
        return decode(result.writeResults?.[0]?.transformResults?.[0]) ?? 0;
    };
    return {
        hit: async (bucket, max) => {
            if ((await countUp(bucket)) > max) throw limited();
        },
        blocked: async (bucket, max) => {
            const found = await db.call('GET', await docName(bucket), undefined, { allow404: true });
            return (decode(found?.fields?.n) ?? 0) >= max;
        },
        miss: (bucket) => countUp(bucket),
    };
};

/* ── 지울 날이 지난 기도 · 다 쓴 횟수 칸 · 기도가 없는 열쇠 기록 지우기 ── */
const sweep = async (db, secret) => {
    const now = new Date();
    const prayers = await db.query('prayers', ['deleteAt', 'LESS_THAN', now], 200);
    const limits = await db.query('prayerLimits', ['expiresAt', 'LESS_THAN', now], 200);
    // 섬으로 떠 있던 기도는 꽃밭에 숫자로만 남긴다 (마무리한 기도는 그때 이미 셌다).
    // 지우기와 세기는 함께 된다. 그사이 다른 곳에서 먼저 지웠으면 아무것도 바뀌지 않고, 다음 정리 때 다시 본다 (두 번 세지 않게)
    if (prayers.length) {
        const bloomed = prayers.filter((d) => decode(d.fields?.listed) === true).length;
        await db.commit([
            ...prayers.map((d) => ({ delete: d.name, currentDocument: { exists: true } })),
            ...(bloomed ? [bloomWrite(db, bloomed)] : []),
        ], { allow404: true });
    }
    if (limits.length) await db.commit(limits.map((d) => ({ delete: d.name })));
    // 기도를 먼저 지운 뒤에 본다: 방금 마지막 기도가 지워진 열쇠도 확인 시각이 지났으면 함께 지운다 (바깥 요청 8번 안쪽)
    await sweepKeys(prayerStore(db, secret));
};

/* ── OpenAI 검사 (src/lib/prayerCheck.js) ── */
// 기도 글 · 고친 글 · 감사 한 줄만 보낸다 (이름 · 열쇠 · 접속 정보는 보내지 않는다).
// 3초 안에 답이 없거나 실패하면 null 이라서 낱말 목록만으로 받는다. 로그에는 글을 남기지 않는다
// 처리방침에 알린 날(AI_CHECK_FROM) 전에는 키가 있어도 보내지 않는다
const openaiCheck = (apiKey) => (apiKey && aiCheckOn()
    ? async (text) => {
        try {
            return (await moderate(text, { apiKey })).flags;
        } catch (error) {
            console.error('OpenAI 검사 실패 (낱말 목록만으로 받아요)', error?.message ?? String(error));
            return null;
        }
    }
    : null);

/* ── 중보기도팀 확인: Firebase 로그인 표를 확인하고(gallery/_middleware.js 와 같은 방법), 중보기도팀 명단에 있는지 본다 ── */
// 명단은 Firestore prayerTeam/{그분 계정의 UID} 문서. Firebase 콘솔에서 사람이 직접 만든다 (docs/prayer-setup.md ⑥).
// 관리자(admins)여도 명단에 없으면 기도 글을 볼 수 없다. 명단은 이 함수의 서비스 계정으로 읽는다
// (Firestore 규칙과 상관없이 읽히므로, 규칙에서는 홈페이지가 명단을 읽거나 쓰지 못하게 닫아 둔다)
const firebaseKeys = createRemoteJWKSet(
    new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);
const checkTeam = async (request, projectId, db) => {
    const token = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) throw new PrayerFail('login', '중보기도팀 계정으로 로그인해 주세요.', 401);
    let uid;
    try {
        const { payload } = await jwtVerify(token, firebaseKeys, {
            algorithms: ['RS256'],
            issuer: `https://securetoken.google.com/${projectId}`,
            audience: projectId,
        });
        // 서버 간 시계 차이 60초까지는 봐준다
        const now = Date.now() / 1000 + 60;
        if (typeof payload.sub !== 'string' || !payload.sub || !(payload.iat <= now && payload.auth_time <= now)) {
            throw new Error('로그인 정보 오류');
        }
        uid = payload.sub;
    } catch {
        throw new PrayerFail('login', '로그인이 만료되었어요. 다시 로그인해 주세요.', 401);
    }
    const member = await db.call('GET', `${db.root}/prayerTeam/${encodeURIComponent(uid)}`, undefined, { allow404: true });
    if (!member) throw new PrayerFail('not_team', '이 계정은 아직 중보기도팀 명단에 없어요.', 403);
};

export async function onRequest(context) {
    const { request, env, params } = context;
    const action = String(params?.action ?? '');
    const team = action.startsWith('team-');
    if (request.method !== (action === 'list' ? 'GET' : 'POST')) {
        return reply(405, { code: 'method', error: '이 주소는 그렇게 쓸 수 없어요.' });
    }

    let account = null;
    try {
        account = JSON.parse(env.PRAYER_SERVICE_ACCOUNT || 'null');
    } catch {
        account = null;
    }
    const secret = String(env.PRAYER_KEY_SECRET ?? '');
    const projectId = env.VITE_FIREBASE_PROJECT_ID || account?.project_id;
    if (!account?.client_email || !account?.private_key || secret.length < 16 || !projectId) {
        return reply(503, { code: 'not_configured', error: '기도 섬 준비가 아직 끝나지 않았어요. 잠시 뒤 다시 들러 주세요.' });
    }

    let body = {};
    if (request.method === 'POST') {
        const raw = await request.text();
        if (raw.length > MAX_BODY) return reply(413, { code: 'too_large', error: '글이 너무 길어요.' });
        try {
            body = raw ? JSON.parse(raw) : {};
        } catch {
            return reply(400, { code: 'invalid', error: '보낸 내용을 읽지 못했어요.' });
        }
    }

    const db = firestore(projectId, () => serviceToken(account));
    const limits = limiter(db, secret, request.headers.get('CF-Connecting-IP') || 'local');
    try {
        // 이 기기의 열쇠를 붙여 기도를 부탁할 때도 열쇠를 확인하는 셈이라 같이 센다
        const keyGiven = action === 'submit' && typeof body?.key === 'string' && body.key !== '';
        if (team) {
            await checkTeam(request, projectId, db);
        } else {
            if ((KEYED.has(action) || keyGiven) && (await limits.blocked('miss', MISS_MAX))) throw limited();
            const rule = Object.hasOwn(HOURLY, action) ? HOURLY[action] : null;
            if (rule) await limits.hit(rule[0], rule[1]);
        }
        const check = openaiCheck(String(env.OPENAI_API_KEY ?? '').trim());
        const result = await runPrayerAction(prayerStore(db, secret), action, body, { team, check });
        // 붙여 온 열쇠가 없어서 새 열쇠가 나갔으면 틀린 열쇠로 센다 (열쇠가 있는지 알아보는 길로 쓰지 못하게)
        if (keyGiven && result.key !== body.key) await limits.miss('miss').catch((e) => console.error('횟수 세기 실패', e));
        // 정리는 응답을 기다리게 하지 않는다
        if (action === 'team-list' || Date.now() - lastSweep > SWEEP_EVERY) {
            lastSweep = Date.now();
            const cleanup = sweep(db, secret).catch((error) => console.error('기도 섬 정리 실패', error));
            if (context.waitUntil) context.waitUntil(cleanup);
        }
        return reply(200, result);
    } catch (error) {
        if (error instanceof PrayerFail) {
            if (!team && MISS_CODES.has(error.code)) {
                await limits.miss('miss').catch((e) => console.error('횟수 세기 실패', e));
            }
            return reply(error.status, { code: error.code, error: error.message });
        }
        console.error('기도 섬 서버 오류', action, error);
        return reply(500, { code: 'server', error: '잠시 문제가 생겼어요. 조금 뒤 다시 해 주세요.' });
    }
}
