// 관리자 라운지 > 중보기도 (중보기도팀 화면, src/pages/admin/AdminPrayer.jsx) 가 쓰는 것.
// 시안: prototypes/prayer-team-options C안 '화요 기도회 순서지'
// - 서버: /api/prayer/team-<동작>. 로그인 표(Firebase ID 토큰)를 붙여 보내면 서버(functions/api/prayer/[action].js)가
//   중보기도팀 명단(Firestore prayerTeam)에 있는 계정인지 확인한 뒤 prayerCore.js 규칙대로 바꾼다.
//   명단에 없으면 code 'not_team' (관리자 계정이어도). 명단에 넣는 법은 docs/prayer-setup.md ⑥.
// - 개발 화면(npm run dev)에서는 기도 섬처럼 예시 저장소(prayerSample.js)로 돌아간다 (로그인 확인 없이).
import { auth } from '../firebase';
import { ANSWERED_DAYS, addDays } from './prayerCore';
import { PrayerError, formatDay, prayerRequest } from './prayers';

const send = async (action, body = {}) => {
    const user = auth?.currentUser;
    if (!user) throw new PrayerError('login', '로그인이 풀렸어요. 다시 로그인해 주세요.');
    let token;
    try {
        token = await user.getIdToken();
    } catch {
        throw new PrayerError('network', '인터넷 연결을 확인한 뒤 다시 해 주세요.');
    }
    return prayerRequest(`team-${action}`, body, { Authorization: `Bearer ${token}` });
};

// 돌려받는 기도 하나(prayerCore.js teamView): 기도 섬에 보이는 칸 + vis(지금 보이는 곳) · asked(부탁한 분이 고른 곳)
//   · pendingEdit · pendingNote · closedAt · createdMs
//   · by('team' 현장에서 받아 팀이 적은 기도, 아니면 null) · asker(부탁하신 분, 팀만 보는 이름) · keyed(열쇠가 있는지)
//   · review(확인할 것이 있음) · crisis(많이 힘든 마음이 보이는 글). 부탁한 분의 열쇠는 오지 않는다.
export const teamApi = {
    list: () => send('list'), // { prayers, today }
    // 현장에서 받은 기도 적기: { text, title, asker, vis, name, period, sensitive, consent } → { prayer }
    add: (fields) => send('add', fields),
    approve: (id, title) => send('approve', { id, title }), // title 이 없으면 지금 제목 그대로
    applyEdit: (id) => send('apply-edit', { id }),
    dropEdit: (id) => send('drop-edit', { id }),
    applyNote: (id) => send('apply-note', { id }),
    dropNote: (id) => send('drop-note', { id }),
    only: (id) => send('only', { id }),
    show: (id, title) => send('show', { id, title }), // 공개에 동의한 기도를 기도 섬에 올린다 (확인 전이면 확인도 함께)
    edit: (id, fields) => send('edit', { id, ...fields }), // { text, name, title, asker } 가운데 바꿀 것
    answer: (id, note) => send('answer', { id, note }), // note 가 없으면 기본 인사
    extend: (id) => send('extend', { id }), // 2주 더 (끝난 기도는 오늘부터)
    close: (id) => send('close', { id }),
    remove: (id) => send('delete', { id }),
    prayed: (ids, date) => send('prayed', { ids, date }), // { prayers }
    rekey: (id) => send('rekey', { id }), // { key, count }
};

/* ── 화요 중보기도회: 매주 화요일 오전 10시 30분 · 소예배실 (content/prayer.js 의 TUESDAY 와 같은 때 · 곳) ── */
export const MEETING = { weekday: 2, time: '오전 10시 30분', place: '소예배실' };
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const weekdayOf = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};
export const isMeetingDay = (iso) => weekdayOf(iso) === MEETING.weekday;
// 함께 기도한 것을 남기는 기도회: 오늘이 화요일이면 오늘, 아니면 지난 화요일 (늦게 남겨도 그날로)
export const recordMeeting = (today) => addDays(today, -((weekdayOf(today) - MEETING.weekday + 7) % 7));
// 순서지 · 종이에 적는 기도회: 오늘이 화요일이면 오늘, 아니면 다음 화요일
export const nextMeeting = (today) => addDays(today, (MEETING.weekday - weekdayOf(today) + 7) % 7);
export const dayWithWeekday = (iso) => `${formatDay(iso)} ${WEEKDAYS[weekdayOf(iso)]}요일`;

/* ── 날짜 · 시각 (교회 시간, 한국) ── */
export const whenDay = (iso, today) => (iso === today ? '오늘' : formatDay(iso));
const KST = 9 * 3600 * 1000;
export const clockOf = (ms) => {
    if (!ms) return '';
    const d = new Date(ms + KST);
    const h = d.getUTCHours();
    const m = d.getUTCMinutes();
    return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`;
};

/* ── 기도 하나를 읽는 말 ── */
export const needsReview = (p) => p.status === 'pending' || Boolean(p.pendingEdit) || Boolean(p.pendingNote);
export const reviewKind = (p) => (p.status === 'pending' ? 'new' : p.pendingEdit ? 'edit' : 'note');
const KIND_ORDER = { new: 0, edit: 1, note: 2 };
// 많이 힘든 마음이 담긴 글을 가장 먼저, 그다음 새로 온 기도 · 고친 글 · 감사 한 줄
export const reviewQueue = (prayers) => prayers
    .filter(needsReview)
    .sort((a, b) => Number(b.crisis) - Number(a.crisis) || KIND_ORDER[reviewKind(a)] - KIND_ORDER[reviewKind(b)]);
// '나중에 보기'를 누른 기도는 차례 맨 뒤로 (목사님 답을 기다릴 때)
export const orderQueue = (queue, later) => [
    ...queue.filter((p) => !later.includes(p.id)),
    ...later.map((id) => queue.find((p) => p.id === id)).filter(Boolean),
];

export const isLive = (p, today) => p.status === 'open' && p.until >= today; // 기간 안에서 기도 중
// 부탁한 분은 홈페이지 공개에 동의했지만 지금은 중보기도팀만 보는 기도 (힘든 마음이 담겨 받아 둔 글 · 팀이 내린 글)
export const isHeld = (p) => p.vis === 'team' && p.asked === 'public';
export const canShow = (p) => isHeld(p) && p.status !== 'closed';
// 누가 부탁했는지. 현장에서 받은 기도는 팀만 보는 이름(asker)을 앞에 두고, 홈페이지에 다르게 보이면 그것도 알린다
export const who = (p) => {
    if (p.vis === 'team') return p.asker ? `${p.asker} · 중보기도팀만` : '중보기도팀만';
    if (!p.asker || p.asker === p.name) return p.name || '이름 없이';
    return `${p.asker} · 홈페이지에는 ${p.name ? `‘${p.name}’` : '이름 없이'}`;
};

// 화요 기도회 순서지. fresh: 이 화면을 연 뒤로 '아직 함께 기도한 적 없던' 기도 (저장해도 자리가 바뀌지 않게)
// 확인 전(pending) 기도는 넣지 않는다: 먼저 읽고 섬을 띄우거나 팀만 기도하기로 정한 뒤에 순서지와 종이에 들어간다
export const meetingLists = (prayers, today, fresh) => {
    const record = recordMeeting(today);
    const since = addDays(today, -ANSWERED_DAYS);
    const open = prayers.filter((p) => isLive(p, today));
    return {
        fresh: open.filter((p) => fresh.has(p.id)),
        keep: open.filter((p) => !fresh.has(p.id)),
        // 감사 편지가 온 뒤 아직 함께 감사 기도를 드리지 않은 기도
        thanks: prayers.filter((p) => p.status === 'answered' && p.answeredAt >= since
            && (!p.teamPrayedAt || p.teamPrayedAt <= p.answeredAt || p.teamPrayedAt === record)),
    };
};
// 그 기도회 날 이미 있던 기도만 '기도했어요'로 남길 수 있다 (화요일 뒤에 들어온 기도는 다음 기도회에서)
export const canMark = (p, record) => p.teamPrayedAt !== record
    && (p.status === 'answered' ? p.answeredAt : p.createdAt) <= record;

// 현장에서 받은 기도는 기간이 끝나도 부탁하신 분께 알림이 가지 않는다. 끝나기 전 마지막 기도회의 순서지에 알려,
// 팀이 여쭤보고 감사 편지를 남기거나 2주 늘릴 수 있게 한다
export const endsSoon = (p, meeting) => p.by === 'team' && p.status === 'open' && p.until < addDays(meeting, 7);

export const prayedLine = (iso, today) => (iso === today ? '오늘 함께 기도했어요' : `${formatDay(iso)}에 함께 기도했어요`);

// '모든 기도' 줄에 붙는 짧은 말
export const metaOf = (p, today) => {
    if (p.status === 'pending') {
        return p.crisis ? '많이 힘든 마음이 담긴 글 · 먼저 봐 주세요' : `새로 온 기도 · ${whenDay(p.createdAt, today)} ${clockOf(p.createdMs)}`.trim();
    }
    if (p.pendingEdit) return '고친 글을 확인해 주세요';
    if (p.pendingNote) return '감사 한 줄을 확인해 주세요';
    // 현장에서 받은 기도는 부탁하신 분이 연락 주셨을 때 이름으로 찾으니, 끝난 기도에도 이름을 보인다
    const asker = p.asker ? `${p.asker} · ` : '';
    if (p.status === 'answered') return `${asker}감사 편지가 왔어요 · ${formatDay(p.answeredAt)}`;
    if (p.status === 'closed') return `${asker}마무리했어요 · ${formatDay(p.closedAt)}`;
    if (!isLive(p, today)) return `${asker}기간이 끝났어요 · ${formatDay(p.until)}까지`;
    const tail = p.teamPrayedAt === recordMeeting(today) ? prayedLine(p.teamPrayedAt, today) : `${formatDay(p.until)}까지`;
    return p.vis === 'team' ? `${who(p)} · ${tail}` : `${who(p)} · 이웃 기도 ${p.count}번 · ${tail}`;
};

// 고친 글: 낱말 단위로 맞춰 보고 빠진 말(del) · 새로 쓴 말(add)을 나눈다 (가장 긴 공통 부분, LCS)
export const wordDiff = (before, after) => {
    const A = before.split(/(\s+)/);
    const B = after.split(/(\s+)/);
    const L = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
    for (let i = A.length - 1; i >= 0; i -= 1) {
        for (let j = B.length - 1; j >= 0; j -= 1) {
            L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
        }
    }
    const was = [];
    const now = [];
    const space = (t) => /^\s+$/.test(t);
    let i = 0;
    let j = 0;
    while (i < A.length && j < B.length) {
        if (A[i] === B[j]) {
            was.push({ t: A[i], k: 'same' });
            now.push({ t: B[j], k: 'same' });
            i += 1;
            j += 1;
        } else if (L[i + 1][j] >= L[i][j + 1]) {
            was.push({ t: A[i], k: space(A[i]) ? 'space' : 'del' });
            i += 1;
        } else {
            now.push({ t: B[j], k: space(B[j]) ? 'space' : 'add' });
            j += 1;
        }
    }
    for (; i < A.length; i += 1) was.push({ t: A[i], k: space(A[i]) ? 'space' : 'del' });
    for (; j < B.length; j += 1) now.push({ t: B[j], k: space(B[j]) ? 'space' : 'add' });
    // 칠한 말 사이의 띄어쓰기도 함께 칠해 한 덩어리로 보이게 하고, 같은 종류끼리 잇는다
    const runs = (tokens) => tokens.reduce((out, tok, n) => {
        let k = tok.k;
        if (k === 'space' || (k === 'same' && space(tok.t))) {
            const prev = tokens[n - 1]?.k;
            const next = tokens[n + 1]?.k;
            k = prev && prev === next && prev !== 'same' && prev !== 'space' ? prev : 'same';
        }
        const last = out[out.length - 1];
        if (last && last.k === k) last.t += tok.t;
        else if (tok.t) out.push({ t: tok.t, k });
        return out;
    }, []);
    return { was: runs(was), now: runs(now) };
};
