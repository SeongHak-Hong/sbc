// 관리자 첫 화면 '홈페이지 소식' 카드.
// functions/api/stats.js 가 주는 방문 숫자를 받아, 카드에서 문장으로 읽을 모양으로 정리한다.
import { auth } from '../firebase';

export class VisitStatsError extends Error {
    constructor(code, message) {
        super(message);
        this.code = code;
    }
}

export const fetchVisitStats = async (days) => {
    const token = await auth?.currentUser?.getIdToken();
    if (!token) throw new VisitStatsError('login', '로그인이 필요해요. 다시 로그인해 주세요.');

    let response;
    try {
        response = await fetch(`/api/stats?days=${days}`, { headers: { Authorization: `Bearer ${token}` } });
    } catch {
        throw new VisitStatsError('network', '인터넷 연결을 확인한 뒤 다시 불러와 주세요.');
    }

    // 함수가 아직 배포되지 않은 곳에서는 숫자 대신 사이트 화면(html)이 온다
    if (!response.headers.get('content-type')?.includes('application/json')) {
        // 개발 화면(npm run dev)에서만 예시 숫자로 카드를 그려 본다. 운영 빌드에는 이 부분이 빠진다
        if (import.meta.env.DEV) {
            const { sampleVisitStats } = await import('./visitStatsSample.js');
            return sampleVisitStats(days);
        }
        throw new VisitStatsError('missing', '방문 숫자를 불러오지 못했어요.');
    }

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new VisitStatsError(result.code || `http_${response.status}`, result.error || `서버 오류가 났어요. (${response.status})`);
    }
    return result;
};

/* ── 글자 다듬기 ── */
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const WD_LONG = ['주일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
const KO_COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];

export const fmt = (n) => n.toLocaleString('ko-KR');
const toDate = (text) => {
    const [y, m, d] = text.split('-').map(Number);
    return new Date(y, m - 1, d);
};
export const md = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`;
export const mdw = (d) => `${md(d)} (${WD[d.getDay()]})`;

// 마지막 글자 받침으로 조사를 고른다
const jong = (w) => {
    const c = w.charCodeAt(w.length - 1);
    return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0;
};
const eulReul = (w) => (jong(w) ? '을' : '를');
const euro = (w) => (jong(w) && jong(w) !== 8 ? '으로' : '로');
const ieosseoyo = (w) => (jong(w) ? '이었어요' : '였어요');

/* ── 주소 → 화면 이름 (App.jsx 의 탭 제목과 같게). 첫 화면('/')과 모르는 주소는 세지 않는다 ── */
const PAGE_NAMES = [
    [/^\/guide$/, '교회 안내'],
    [/^\/(news|post\/.+)$/, '소식 · 주보'],
    [/^\/media$/, '예배영상'],
    [/^\/nextgen(\/.*)?$/, '다음세대'],
    [/^\/photos$/, '갤러리'],
    [/^\/newcomer$/, '새가족'],
    [/^\/groups$/, '구역 안내'],
    [/^\/vision$/, '인사말 · 비전'],
    [/^\/team$/, '섬기는 사람들'],
    [/^\/gallery$/, '교회 발자취'],
    [/^\/outreach$/, '선교전도'],
    [/^\/events$/, '교회 일정'],
];
const pageOf = (path) => {
    const p = (path || '/').toLowerCase().replace(/\/+$/, '') || '/';
    const name = PAGE_NAMES.find(([re]) => re.test(p))?.[1];
    return name ? { id: name, name } : null;
};

/* ── 들어온 곳 (앞쪽 규칙이 먼저) ── */
const SITE_HOSTS = /(^|\.)shintanjin\.or\.kr$|\.pages\.dev$|^localhost$|^127\.0\.0\.1$/;
const SOURCES = [
    [/(^|\.)(map|place)\.naver\.com$/, 'navermap', '네이버 지도'],
    [/(^|\.)blog\.naver\.com$/, 'naverblog', '네이버 블로그'],
    [/(^|\.)cafe\.naver\.com$/, 'navercafe', '네이버 카페'],
    [/(^|\.)naver\.com$/, 'naver', '네이버 검색'],
    [/(^|\.)google\.|googlequicksearchbox/, 'google', '구글 검색'],
    [/(^|\.)cafe\.daum\.net$/, 'daumcafe', '다음 카페'],
    [/(^|\.)daum\.net$/, 'daum', '다음 검색'],
    [/(^|\.)map\.kakao\.com$/, 'kakaomap', '카카오맵'],
    [/(^|\.)kakao\.com$/, 'kakao', '카카오톡'],
    [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube', '유튜브'],
    [/(^|\.)instagram\.com$/, 'instagram', '인스타그램'],
    [/(^|\.)facebook\.com$/, 'facebook', '페이스북'],
    [/(^|\.)band\.us$/, 'band', '밴드'],
    [/(^|\.)bing\.com$/, 'bing', '빙 검색'],
    [/(^|\.)zum\.com$/, 'zum', '줌 검색'],
];
const sourceOf = (host) => {
    const h = (host || '').toLowerCase();
    if (!h) return { id: 'direct', name: '바로 들어옴' };
    if (SITE_HOSTS.test(h)) return null; // 홈페이지 안에서 옮겨 다닌 것
    const hit = SOURCES.find(([re]) => re.test(h));
    if (hit) return { id: hit[1], name: hit[2] };
    const name = h.replace(/^(www|m)\./, '');
    return { id: name, name };
};

// 색은 기기를 따라간다 (순위가 바뀌어도 휴대폰은 늘 같은 색)
const DEVICES = [
    ['mobile', '휴대폰', 'var(--admin-chart-1)'],
    ['desktop', '컴퓨터', 'var(--admin-chart-2)'],
    ['tablet', '태블릿', 'var(--admin-chart-3)'],
];

const sumOf = (list, key) => list.reduce((t, x) => t + (x[key] || 0), 0);
const groupSum = (rows, keyOf, valueOf) => {
    const map = new Map();
    for (const row of rows) {
        const key = keyOf(row);
        if (!key) continue;
        const entry = map.get(key.id) || { ...key, value: 0 };
        entry.value += valueOf(row);
        map.set(key.id, entry);
    }
    return [...map.values()].filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
};

export const summarizeVisits = (raw) => {
    const n = raw.days;
    const days = raw.daily.map((d) => ({ ...d, date: toDate(d.date) }));
    const total = sumOf(raw.daily, 'visits');

    // 기록이 처음 생긴 날. 그 전 기간 첫날부터 기록이 있어야 두 기간을 견준다
    const first = [...raw.prevDaily, ...raw.daily].findIndex((d) => d.views > 0 || d.visits > 0);
    const comparable = first === 0;
    const since = first > n ? days[first - n].date : null; // 이번 기간 중간부터 세기 시작
    const counted = first > n ? days.slice(first - n) : days;

    // 1) 언제 많이 들어왔나: 7일은 날마다, 30일은 요일별 하루 평균
    let when;
    if (n <= 7) {
        const top = counted.reduce((a, d) => (d.visits > a.visits ? d : a), counted[0]);
        when = {
            title: `${WD_LONG[top.date.getDay()]}(${md(top.date)})에 가장 많이 들어왔어요.`,
            label: `최근 ${n}일 날마다 방문`,
            rows: days.map((d) => ({ value: d.visits, tick: WD[d.date.getDay()], tip: mdw(d.date) })),
            table: {
                head: ['날짜', '방문'],
                rows: days.slice().reverse().map((d) => [mdw(d.date), `${fmt(d.visits)}번`]),
            },
        };
    } else {
        const acc = WD.map(() => ({ sum: 0, count: 0 }));
        counted.forEach((d) => {
            const a = acc[d.date.getDay()];
            a.sum += d.visits;
            a.count += 1;
        });
        const avg = acc.map((a) => (a.count ? Math.round(a.sum / a.count) : 0));
        const top = avg.reduce((a, v, i) => (v > avg[a] ? i : a), 0);
        when = {
            title: `${WD_LONG[top]}에 가장 많이 들어와요.`,
            label: '요일별 하루 평균 방문',
            rows: avg.map((v, i) => ({ value: v, tick: WD[i], tip: `${WD_LONG[i]} 하루 평균` })),
            table: { head: ['요일', '하루 평균'], rows: avg.map((v, i) => [WD_LONG[i], `${fmt(v)}번`]) },
        };
    }

    // 2) 무엇을 봤나 (화면을 연 횟수)
    const pages = groupSum(raw.pages, (r) => pageOf(r.path), (r) => r.views);

    // 3) 어디서 들어왔나 (방문 횟수)
    const sources = groupSum(raw.sources, (r) => sourceOf(r.host), (r) => r.visits);
    const topSource = sources[0];

    // 4) 무엇으로 봤나
    const devices = DEVICES.map(([type, name, color]) => ({
        id: type,
        name,
        color,
        value: sumOf(raw.devices.filter((d) => d.type === type), 'visits'),
    })).filter((d) => d.value > 0);
    const deviceTotal = sumOf(devices, 'value');
    const topDevice = devices.reduce((a, d) => (!a || d.value > a.value ? d : a), null);
    let deviceTitle = null;
    if (topDevice) {
        const tenth = Math.max(1, Math.min(10, Math.round((topDevice.value / deviceTotal) * 10)));
        const tail = `${topDevice.name}${ieosseoyo(topDevice.name)}.`;
        deviceTitle = tenth === 10 ? `방문은 거의 모두 ${tail}` : `방문 열 번 중 ${KO_COUNT[tenth]} 번은 ${tail}`;
    }

    return {
        days: n,
        label: `최근 ${n}일`,
        prevLabel: `그 전 ${n}일`,
        start: days[0].date,
        end: days[days.length - 1].date,
        hasData: first !== -1,
        total,
        prevTotal: comparable ? sumOf(raw.prevDaily, 'visits') : null,
        since,
        when,
        pages: {
            title: pages[0] ? `‘${pages[0].name}’${eulReul(pages[0].name)} 가장 많이 봤어요.` : null,
            rows: pages.slice(0, 3),
        },
        sources: {
            title: !topSource
                ? null
                : topSource.id === 'direct'
                  ? '카톡 링크나 즐겨찾기로 바로 들어온 경우가 가장 많아요.'
                  : `${topSource.name}${euro(topSource.name)} 가장 많이 들어왔어요.`,
            rows: sources.slice(0, 3),
            hasDirect: sources.slice(0, 3).some((s) => s.id === 'direct'),
        },
        devices: { title: deviceTitle, list: devices },
    };
};
