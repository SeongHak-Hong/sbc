// GET /api/stats?days=7|30 — 관리자 첫 화면 '홈페이지 소식' 카드에 쓸 방문 숫자.
// Cloudflare Web Analytics(Pages 프로젝트 > Metrics 에서 켬)가 모은 기록을 GraphQL API 로 읽는다.
// Cloudflare Pages 대시보드 > Settings > Variables and Secrets 에 넣을 값:
//   CF_ACCOUNT_ID        Cloudflare 계정 ID (계정 홈 오른쪽 'Account ID', 32자리)
//   CF_WA_SITE_TAG       Web Analytics 사이트 태그 (Web Analytics 에서 사이트를 누르면 주소창의 siteTag~in= 뒤 값)
//   CF_ANALYTICS_TOKEN   'Account Analytics: Read' 권한만 준 API 토큰 (Secret 으로)
// 관리자만 볼 수 있다: gallery/_middleware.js 와 같은 방법으로 Firebase 로그인과 admins/{uid} 문서를 확인한다.
// 기간은 한국 시간 어제까지 센다. 오늘(하루 중간까지)을 섞으면 지난 기간보다 늘 줄어든 것처럼 보인다.
// 관리자 화면(/manager-lounge) 기록은 세지 않는다.
import { createRemoteJWKSet, jwtVerify } from 'jose';

const firebaseKeys = createRemoteJWKSet(
    new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

const DAY = 86400000;
const KST = 9 * 3600000;
const PERIODS = [7, 30];

const fail = (status, error, extra = {}) =>
    Response.json({ error, ...extra }, { status, headers: { 'Cache-Control': 'no-store' } });

const verifyIdToken = async (token, projectId) => {
    const { payload } = await jwtVerify(token, firebaseKeys, {
        algorithms: ['RS256'],
        issuer: `https://securetoken.google.com/${projectId}`,
        audience: projectId,
    });

    // 서버 간 시계 차이 60초까지는 봐준다
    const now = Date.now() / 1000 + 60;
    if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('sub 없음');
    if (!(payload.iat <= now && payload.auth_time <= now)) throw new Error('발급 시각 오류');
    return payload.sub;
};

// 한국 시간 날짜 'YYYY-MM-DD'
const kstDate = (ms) => new Date(ms + KST).toISOString().slice(0, 10);
// 한국 시간 오늘 0시 (UTC 밀리초)
const kstMidnight = (ms) => {
    const d = new Date(ms + KST);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - KST;
};
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');

const buildQuery = (account, site, start, end, prevStart) => {
    const filter = (from, to) =>
        `{ siteTag: "${site}", datetime_geq: "${iso(from)}", datetime_lt: "${iso(to)}", requestPath_notlike: "/manager-lounge%" }`;
    const cur = filter(start, end);
    const prev = filter(prevStart, start);
    // 날짜는 한국 시간으로 나눠야 해서(주일 새벽 기록이 토요일로 가지 않게) 한 시간 단위로 받아 여기서 묶는다
    return `{
  viewer {
    accounts(filter: { accountTag: "${account}" }) {
      hours: rumPageloadEventsAdaptiveGroups(limit: 1000, filter: ${cur}) { count sum { visits } dimensions { datetimeHour } }
      prevHours: rumPageloadEventsAdaptiveGroups(limit: 1000, filter: ${prev}) { count sum { visits } dimensions { datetimeHour } }
      pages: rumPageloadEventsAdaptiveGroups(limit: 100, orderBy: [count_DESC], filter: ${cur}) { count dimensions { requestPath } }
      sources: rumPageloadEventsAdaptiveGroups(limit: 100, orderBy: [sum_visits_DESC], filter: ${cur}) { sum { visits } dimensions { refererHost } }
      devices: rumPageloadEventsAdaptiveGroups(limit: 10, orderBy: [sum_visits_DESC], filter: ${cur}) { sum { visits } dimensions { deviceType } }
    }
  }
}`;
};

// 한 시간 단위 기록 → 한국 시간 날짜별 { date, visits(방문), views(화면을 연 횟수) }
const byDay = (rows, from, days) => {
    const out = Array.from({ length: days }, (_, i) => ({ date: kstDate(from + i * DAY), visits: 0, views: 0 }));
    const index = new Map(out.map((d, i) => [d.date, i]));
    for (const row of rows ?? []) {
        const i = index.get(kstDate(Date.parse(row.dimensions?.datetimeHour)));
        if (i === undefined) continue;
        out[i].visits += row.sum?.visits ?? 0;
        out[i].views += row.count ?? 0;
    }
    return out;
};

export async function onRequestGet({ request, env }) {
    const projectId = env.VITE_FIREBASE_PROJECT_ID;
    if (!projectId) return fail(500, '관리자 확인 설정이 끝나지 않았어요.');

    const token = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) return fail(401, '로그인이 필요해요.');

    let uid;
    try {
        uid = await verifyIdToken(token, projectId);
    } catch {
        return fail(401, '로그인이 만료되었어요. 다시 로그인해 주세요.');
    }

    // 규칙상 본인 문서만 읽을 수 있어서, 문서가 없거나(404) 거부되면(403) 관리자가 아니다
    let adminDoc;
    try {
        adminDoc = await fetch(
            `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/admins/${encodeURIComponent(uid)}`,
            { headers: { Authorization: `Bearer ${token}` } }
        );
    } catch {
        return fail(502, '관리자 확인 중 오류가 났어요. 잠시 후 다시 시도해 주세요.');
    }
    if (!adminDoc.ok) return fail(403, '관리자 계정만 볼 수 있어요.');

    const days = Number(new URL(request.url).searchParams.get('days') ?? 7);
    if (!PERIODS.includes(days)) return fail(400, '기간은 7일이나 30일만 볼 수 있어요.');

    const { CF_ACCOUNT_ID: account, CF_WA_SITE_TAG: site, CF_ANALYTICS_TOKEN: apiToken } = env;
    if (!account || !site || !apiToken) {
        return fail(503, '방문 통계 설정이 아직 끝나지 않았어요.', { code: 'not_configured' });
    }
    // 질의문에 그대로 넣는 값이라 모양을 먼저 확인한다
    if (!/^[0-9a-f]{32}$/i.test(account) || !/^[\w-]{6,64}$/.test(site)) {
        return fail(500, '방문 통계 설정 값(CF_ACCOUNT_ID, CF_WA_SITE_TAG)의 모양이 맞지 않아요.', { code: 'bad_config' });
    }

    const end = kstMidnight(Date.now());
    const start = end - days * DAY;
    const prevStart = start - days * DAY;

    let result;
    try {
        const response = await fetch('https://api.cloudflare.com/client/v4/graphql', {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: buildQuery(account, site, start, end, prevStart) }),
        });
        result = await response.json().catch(() => null);
        if (!response.ok || !result || result.errors?.length) {
            const detail = result?.errors?.map((e) => e.message).join(' / ') || `HTTP ${response.status}`;
            console.error('Cloudflare GraphQL 오류', detail);
            return fail(502, '방문 숫자를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.', { detail });
        }
    } catch (error) {
        console.error('Cloudflare GraphQL 연결 실패', error);
        return fail(502, '방문 숫자를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    }

    const data = result.data?.viewer?.accounts?.[0];
    if (!data) {
        return fail(502, '방문 숫자를 불러오지 못했어요.', { detail: 'CF_ACCOUNT_ID 계정을 찾지 못했어요.' });
    }

    return Response.json(
        {
            days,
            daily: byDay(data.hours, start, days),
            prevDaily: byDay(data.prevHours, prevStart, days),
            pages: (data.pages ?? []).map((r) => ({ path: r.dimensions?.requestPath ?? '', views: r.count ?? 0 })),
            sources: (data.sources ?? [])
                .map((r) => ({ host: r.dimensions?.refererHost ?? '', visits: r.sum?.visits ?? 0 }))
                .filter((r) => r.visits > 0),
            devices: (data.devices ?? []).map((r) => ({ type: r.dimensions?.deviceType ?? '', visits: r.sum?.visits ?? 0 })),
        },
        { headers: { 'Cache-Control': 'private, max-age=300' } }
    );
}
