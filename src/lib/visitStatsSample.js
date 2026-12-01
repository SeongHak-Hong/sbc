// 개발 화면(npm run dev)에서만 쓰는 예시 숫자 (시안 prototypes/admin-stats-options 와 같은 흐름).
// /api/stats 함수가 아직 배포되지 않아 숫자 대신 사이트 화면(html)이 올 때 visitStats.js 가 불러온다.
// import.meta.env.DEV 일 때만 불러서 운영 빌드에는 들어가지 않는다.
const BASE = [96, 42, 38, 54, 37, 46, 51]; // 일~토 하루 방문 (주일이 가장 많고 수요예배·금요기도회 날 조금 많게)

// 날짜마다 늘 같은 숫자가 나오게 날짜 글자로 씨앗을 만든다
const random = (key) => {
    let x = 2166136261;
    for (let i = 0; i < key.length; i++) {
        x ^= key.charCodeAt(i);
        x = Math.imul(x, 16777619);
    }
    let t = (x >>> 0) + 0x6d2b79f5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const dateKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const dayRows = (from, count) =>
    Array.from({ length: count }, (_, i) => {
        const d = new Date(from);
        d.setDate(d.getDate() + i);
        const visits = Math.round(BASE[d.getDay()] * (0.85 + random(dateKey(d)) * 0.3));
        return { date: dateKey(d), visits, views: Math.round(visits * 2.3) };
    });

const share = (total, list) => {
    const sum = list.reduce((t, [, s]) => t + s, 0);
    return list.map(([key, s]) => [key, Math.round((total * s) / sum)]);
};

export const sampleVisitStats = (days) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - days); // 어제까지
    const prevStart = new Date(start);
    prevStart.setDate(prevStart.getDate() - days);

    const daily = dayRows(start, days);
    const visits = daily.reduce((t, d) => t + d.visits, 0);
    const views = daily.reduce((t, d) => t + d.views, 0);

    return {
        days,
        daily,
        prevDaily: dayRows(prevStart, days),
        pages: share(views, [
            ['/', 36], ['/guide', 15], ['/news', 8], ['/post/sample', 4], ['/media', 9], ['/nextgen', 5],
            ['/nextgen/depts', 3], ['/photos', 6], ['/newcomer', 4], ['/groups', 3], ['/vision', 3], ['/team', 2], ['/gallery', 2],
        ]).map(([path, value]) => ({ path, views: value })),
        sources: share(visits, [
            ['search.naver.com', 24], ['', 30], ['m.search.naver.com', 9], ['www.google.com', 13], ['m.place.naver.com', 9],
            ['search.daum.net', 5], ['m.youtube.com', 4], ['l.instagram.com', 3],
        ]).map(([host, value]) => ({ host, visits: value })),
        devices: share(visits, [['mobile', 74], ['desktop', 23], ['tablet', 3]]).map(([type, value]) => ({ type, visits: value })),
    };
};
