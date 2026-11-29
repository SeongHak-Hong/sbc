import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import Footer from '../components/Footer';
import useNearViewport from '../hooks/useNearViewport';
import { InquiryDialog } from './WelcomePage';
import { kidsWorshipTime } from '../content/nextgenWorshipTime';
import { NEXTGEN_ALBUM } from '../content/nextgenAlbum';
import styles from './NextGenDeptPage.module.css';

import heroImg from '../assets/nextgen/shintanjin-baptist-church-nextgen-depts-hero-teacher-child.webp';
import heroImgMobile from '../assets/nextgen/shintanjin-baptist-church-nextgen-depts-hero-teacher-child-mobile.webp';
import deptKindergarten from '../assets/nextgen/shintanjin-baptist-church-nextgen-depts-kindergarten-first-bible.webp';
import deptElementary from '../assets/nextgen/shintanjin-baptist-church-nextgen-depts-elementary-raising-hand.webp';
import deptYouth from '../assets/nextgen/shintanjin-baptist-church-nextgen-depts-youth-side-by-side.webp';
import deptYoungAdults from '../assets/nextgen/shintanjin-baptist-church-nextgen-depts-youngadults-bible-study.webp';
import sunDoor from '../assets/nurture/shintanjin-baptist-church-newcomer-step-01-open-door.webp';
import sunNotes from '../assets/nextgen/shintanjin-baptist-church-nextgen-depts-sunday-music-notes.webp';
import sunPraying from '../assets/nextgen/shintanjin-baptist-church-nextgen-depts-sunday-praying-hands.webp';
import sunHands from '../assets/nextgen/shintanjin-baptist-church-nextgen-depts-sunday-holding-hands.webp';
import eventDefault from '../assets/nextgen/shintanjin-baptist-church-nextgen-depts-events-default.webp';
import visitMailbox from '../assets/newcomer/shintanjin-baptist-church-newcomer-inquiry-mailbox.webp';

// 다음세대 부서 소개 (/nextgen/depts). D안: 애플 초중고 교육 페이지 흐름. 시안: prototypes/nextgen-visual
// 사진 첫 화면 → 바로가기 줄 → 우리 아이 부서(사진 넷) → 주일 아침(그림 넷) → 일 년 프로그램(회색 띠)
// → 다가오는 행사(관리자 행사 게시판) → 사진첩(옅은 하늘, 3D 앨범) → 처음 오신다면(흰 바탕) → 푸터
// 그림·사진 계획과 프롬프트: docs/nextgen-story.md '부서 소개 페이지 (D안)'

const ease = [0.16, 1, 0.3, 1];
const HEADER_H = 64;
const kidsTime = kidsWorshipTime(); // 2026-12-01부터 오전 10시 30분 (그 전엔 9시)

const SECTIONS = [
    { id: 'depts', label: '우리 아이 부서' },
    { id: 'sunday', label: '주일 예배' },
    { id: 'year', label: '일 년 프로그램' },
    { id: 'events', label: '다가오는 행사' },
    { id: 'people', label: '사진첩' },
    { id: 'visit', label: '처음 오신다면' },
];

const DEPTS = [
    { key: 'kindergarten', name: '유치부', time: `주일 ${kidsTime.time}`, place: '유치부실', img: deptKindergarten, alt: '그림 성경을 펴는 작은 손', title: '유치부, 느려도 괜찮아요.', text: '꼬물꼬물 작은 손으로 처음 성경을 펴요. 7세 이하 아이들이 함께해요.' },
    { key: 'elementary', name: '초등부', time: `주일 ${kidsTime.time}`, place: '러브키즈예배실', img: deptElementary, alt: '친구들 사이에서 손을 드는 아이', title: '초등부, 쭈뼛거려도 괜찮아요.', text: '친구들과 어울리다 보면 어느 날 먼저 손을 드는 아이가 돼 있어요. 초등학생들이 함께해요.' },
    { key: 'youth', name: '중고등부', time: `주일 ${kidsTime.time}`, place: '소예배실', img: deptYouth, alt: '소예배실 의자에 나란히 앉은 두 친구의 뒷모습', title: '중고등부, 말수가 줄어도 괜찮아요.', text: '말이 없는 날에도 옆자리는 비어 있지 않아요. 중·고등학생들이 함께해요.' },
    { key: 'youngadults', name: '청년부', time: '주일 오후 1:30', place: '소예배실', img: deptYoungAdults, alt: '성경과 공책을 함께 펴 놓은 손', title: '청년부, 길을 찾는 중이어도 괜찮아요.', text: '진로도 관계도 고민 많은 때, 또래와 함께 말씀 앞에서 길을 물어요. 고등학교를 졸업한 청년들이 함께해요.' },
];

// 주일 아침: 아이를 처음 맡기는 부모님 눈으로 본 순서. 번호 없이 시간으로 순서를 보인다
const SUNDAY = [
    { img: sunDoor, when: `${kidsTime.say} 전`, title: '이름을 불러 맞이해요', text: '아이와 함께 부서 예배실로 오세요. 처음 온 아이는 선생님이 이름부터 묻고 불러 줘요. 아이가 편해질 때까지 곁에 계시다가 11시 예배에 가셔도 돼요.' },
    { img: sunNotes, when: kidsTime.say, title: '또래와 함께 예배드려요', text: '함께 찬양하고 말씀을 들은 뒤, 선생님·친구들과 반별로 둘러앉아 이야기 나눠요.' },
    { img: sunPraying, when: '오전 11시', title: '그동안 부모님도 예배드려요', text: '아이가 예배드리는 동안 부모님은 본관 3층 대예배실에서 예배드려요. 아기와 함께라면 예배실 뒤 자모실이 편해요.' },
    { img: sunHands, when: '예배를 마치고', title: '아이를 데리러 와요', text: '11시 예배를 마치면 부서 예배실에서 아이를 만나요.' },
];

// 일 년 프로그램: 계절을 골라 보는 목록 (시안: prototypes/nextgen-depts-options/year.html?v=b)
// 계절 배치는 docs/nextgen-story.md 계절표와 관리자 행사 날짜(달란트 잔치 7월·11월, 여름성경학교·수련회 7~8월, 추수감사주일 11월)로 정했다.
// 부서에 확인할 것: 부모초청예배와 하반기 프렌드십 캠프가 몇 월인지, 신입생 환영회가 3월인지 1월인지
const YEAR_ICONS = {
    balloon: <><path d="M12 3c3 0 5 2.5 5 5.6S14.4 15 12 15s-5-3.3-5-6.4S9 3 12 3Z" /><path d="M11 15l-.6 1.4h3.2L13 15" /><path d="M12 16.4c0 1.9-1.6 2.6-1.6 4.6" /></>,
    people: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
    bag: <><rect x="5" y="7" width="14" height="14" rx="4" /><path d="M9 7V5.5a3 3 0 0 1 6 0V7" /><path d="M8.5 14h7v3.5h-7z" /></>,
    coins: <><ellipse cx="9.5" cy="7" rx="5.5" ry="2.5" /><path d="M4 7v4.5C4 12.9 6.5 14 9.5 14S15 12.9 15 11.5V7" /><path d="M15 10.6c2.7.2 5 1.2 5 2.4v4.5c0 1.4-2.5 2.5-5.5 2.5S9 18.9 9 17.5V14" /></>,
    book: <><path d="M12 6.5C10.3 5.2 7.9 4.5 5 4.5H3.5v13H5c2.9 0 5.3.7 7 2 1.7-1.3 4.1-2 7-2h1.5v-13H19c-2.9 0-5.3.7-7 2Z" /><path d="M12 6.5v13" /></>,
    mountain: <><path d="M2.5 20h19" /><path d="M4.5 20 12 4.5 19.5 20" /><path d="M9.5 20 12 14.5 14.5 20" /></>,
    calendar: <><path d="M6.5 5h11a3 3 0 0 1 3 3v9.5a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" /><path d="M3.5 9.5h17M8 3v3.5M16 3v3.5" /><path d="M12 11.7l.85 2.33 2.48.09-1.95 1.53.68 2.38L12 16.65l-2.06 1.38.68-2.38-1.95-1.53 2.48-.09Z" /></>,
    pen: <><path d="M15.5 4.5l4 4L9 19H5v-4Z" /><path d="M13.5 6.5l4 4" /></>,
    tree: <><path d="M12 3 7.5 9.5h2.8L6.5 15h11l-3.8-5.5h2.8Z" /><path d="M12 15v5.5M9.5 20.5h5" /></>,
    letter: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m3.5 7.5 8.5 6 8.5-6" /></>,
    tteok: <><path d="M5.5 11h13l-1.6 9.2a1.5 1.5 0 0 1-1.5 1.3H8.6a1.5 1.5 0 0 1-1.5-1.3Z" /><path d="M8 11V8.5a1.5 1.5 0 0 1 3 0V11M11.5 11V7.5a1.5 1.5 0 0 1 3 0V11" /><path d="M16 11l3-7.5" /></>,
};

const SEASONS = [
    {
        key: 'spring', name: '봄', months: '3~5월', items: [
            { icon: 'balloon', t: '신입생 환영회', d: '새 학년이 되어 올라온 친구들을 반갑게 맞아요.' },
            { icon: 'calendar', t: '부활절 · 어린이주일', d: '체험활동과 함께 예배드려요.' },
            { icon: 'bag', t: '봄 소풍', d: '다 함께 도시락 싸 들고 떠나요.' },
            { icon: 'people', t: '프렌드십 캠프', d: '친구를 초대해 함께 놀며 말씀을 배워요.' },
            { icon: 'letter', t: '부모초청예배', d: '아이들이 부모님을 예배에 초대하는 날이에요.' },
        ],
    },
    {
        key: 'summer', name: '여름', months: '6~8월', items: [
            { icon: 'book', t: '여름성경학교', d: '며칠 동안 말씀을 집중해서 배우고 익혀요. 유치부와 초등부에서 열려요.' },
            { icon: 'mountain', t: '여름 수련회', d: '중고등부와 청년부가 각각 떠나 말씀 앞에 머물러요.' },
            { icon: 'coins', t: '달란트 잔치', d: '예배에 오며 모은 달란트(칭찬 쿠폰)로 먹거리와 선물을 골라요.' },
        ],
    },
    {
        key: 'fall', name: '가을', months: '9~11월', items: [
            { icon: 'bag', t: '가을 소풍', d: '가을에도 도시락 싸 들고 함께 떠나요.' },
            { icon: 'calendar', t: '추수감사주일', d: '체험활동과 함께 감사 예배를 드려요.' },
            { icon: 'coins', t: '달란트 잔치', d: '여름에 이어 한 번 더, 모은 달란트로 먹거리와 선물을 골라요.' },
            { icon: 'people', t: '프렌드십 캠프', d: '봄에 이어 한 번 더, 친구를 초대해 함께 놀아요.' },
            { icon: 'pen', t: '수능 응원', d: '수능을 앞둔 친구들을 함께 응원해요.' },
        ],
    },
    {
        key: 'winter', name: '겨울', months: '12~2월', items: [
            { icon: 'tree', t: '성탄절', d: '성탄 예배 뒤 이어지는 축하 행사를 함께 준비해요.' },
            { icon: 'book', t: '겨울성경학교', d: '초등부가 며칠 동안 말씀을 집중해서 배워요.' },
            { icon: 'mountain', t: '겨울 수련회', d: '중고등부와 청년부가 각각 떠나요.' },
        ],
    },
];

const WEEKLY = { icon: 'tteok', when: '매주 목요일', t: '떡볶이데이', d: '수업을 마친 아이들과 교회 식당에서 떡볶이를 나눠요.' };

// 오늘이 든 계절 (3~5월 봄, 6~8월 여름, 9~11월 가을, 12~2월 겨울). 12월이 되면 겨울이 먼저 열린다
const seasonIndexOf = (date) => Math.floor(((date.getMonth() + 10) % 12) / 3);

const Chevron = ({ dir }) => (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={dir < 0 ? 'M15 18l-6-6 6-6' : 'M9 6l6 6-6 6'} /></svg>
);

// ---------- 행사: 관리자 다음세대 화면(Firestore nextgen/부서)에 올린 행사 ----------
const md = (s) => {
    if (!s) return '';
    const [, m, d] = s.split('-');
    return m && d ? `${parseInt(m, 10)}월 ${parseInt(d, 10)}일` : s;
};
const eventDate = (ev) => {
    const start = ev.startDate || ev.date;
    const end = ev.endDate && ev.endDate !== start ? ev.endDate : '';
    if (!start) return md(end);
    if (!end) return md(start);
    const [, sm] = start.split('-');
    const [, em, ed] = end.split('-');
    return sm === em ? `${md(start)} ~ ${parseInt(ed, 10)}일` : `${md(start)} ~ ${md(end)}`;
};
const firstImage = (content) => {
    if (!content) return null;
    const m = content.match(/!\[.*?\]\((.*?)\)/) || content.match(/<img[^>]+src="([^">]+)"/);
    return m ? m[1] : null;
};
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0];
const EVENT_DEPTS = DEPTS.map((d) => d.key);

// 네 부서 행사 중 끝나지 않은 것(가까운 순). 하나도 없으면 최근에 끝난 행사를 대신 보여 줘 섹션이 비지 않게 한다
// 날짜를 넣지 않은 글(포스터·전도지만 올린 것 등)은 '다가오는 행사'가 아니라서 넣지 않는다
// (지금 /nextgen 페이지는 이런 글을 '지금 진행 중인 행사'에 보여 준다)
const useNextgenEvents = () => {
    const [state, setState] = useState(null);
    useEffect(() => {
        let alive = true;
        Promise.all(EVENT_DEPTS.map((k) => getDoc(doc(db, 'nextgen', k))))
            .then((snaps) => {
                const now = today();
                const upcoming = [];
                const past = [];
                snaps.forEach((snap, si) => {
                    if (!snap.exists()) return;
                    const data = snap.data();
                    (data.events || []).forEach((ev, idx) => {
                        const last = ev.endDate || ev.date || ev.startDate || '';
                        if (!last) return;
                        const item = { ...ev, idx, deptKey: EVENT_DEPTS[si], deptName: data.name || DEPTS[si].name };
                        (last < now ? past : upcoming).push(item);
                    });
                });
                const start = (e) => e.startDate || e.date || '';
                upcoming.sort((a, b) => start(a).localeCompare(start(b)));
                past.sort((a, b) => start(b).localeCompare(start(a)));
                if (alive) setState(upcoming.length ? { upcoming: true, list: upcoming.slice(0, 4) } : { upcoming: false, list: past.slice(0, 4) });
            })
            .catch((err) => {
                console.error('다음세대 행사 불러오기 오류:', err);
                if (alive) setState({ upcoming: true, list: [] });
            });
        return () => { alive = false; };
    }, []);
    return state;
};

// 포스터는 정사각 틀에 잘리지 않게 통째로 넣고, 남는 곳은 같은 포스터를 흐리게 깐다. 포스터 없는 글은 풍선 그림
const Poster = ({ src }) => (
    <span className={styles.poster} aria-hidden="true">
        {src ? (
            <>
                <img className={styles.posterBg} src={src} alt="" loading="lazy" />
                <img className={styles.posterFg} src={src} alt="" loading="lazy" />
            </>
        ) : (
            <img className={`${styles.posterFg} ${styles.posterCover}`} src={eventDefault} width={1024} height={1024} alt="" loading="lazy" />
        )}
    </span>
);

const Events = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const state = useNextgenEvents();

    const open = (ev) => {
        const when = eventDate(ev);
        let content = '';
        if (ev.time) content += `🕒 시간: ${ev.time}  \n`;
        if (ev.location) content += `🚩 장소: ${ev.location}  \n`;
        if (content) content += '\n';
        content += ev.desc || '';
        const img = ev.img || firstImage(ev.desc);
        navigate(`/post/nextgen-${ev.deptKey}-${ev.idx}`, {
            state: {
                background: location,
                title: ev.title,
                author: ev.deptName,
                date: when,
                content,
                imageUrl: img || null,
                imageUrls: ev.imageUrls?.length ? ev.imageUrls : (img ? [img] : []),
            },
        });
    };

    let body = null;
    if (state === null) body = <p className={styles.empty}>행사를 불러오고 있어요.</p>;
    else if (!state.list.length) body = <p className={styles.empty}>정해진 행사가 아직 없어요.</p>;
    else {
        body = (
            <ul className={styles.evNews}>
                {state.list.map((ev) => (
                    <li key={`${ev.deptKey}-${ev.idx}`}>
                        <button type="button" className={styles.evRow} onClick={() => open(ev)}>
                            <Poster src={ev.img || firstImage(ev.desc)} />
                            <span className={styles.evInfo}>
                                <span className={styles.evDept}>{ev.deptName}</span>
                                <span className={styles.evTitle}>{ev.title}</span>
                                <span className={styles.evMeta}>{[eventDate(ev), ev.time, ev.location].filter(Boolean).join(' · ')}</span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        );
    }

    return (
        <section id="events" className={styles.chap} aria-labelledby="events-title">
            <div className={styles.wrap}>
                <h2 id="events-title" className={styles.secTitle}>
                    {state && !state.upcoming && state.list.length ? '최근에 이런 행사가 있었어요.' : '다가오는 행사예요.'}
                </h2>
                {body}
                <div className={`${styles.btns} ${styles.evMore}`}>
                    <Link className={`${styles.btn} ${styles.btnBand}`} to="/news?tab=nextgen">다음세대 소식 모두 보기</Link>
                </div>
            </div>
        </section>
    );
};

// ---------- 일 년 프로그램: 계절 단추(지금 계절이 먼저 열림) + 그 계절 목록 + 매주 떡볶이데이 ----------
const YearPrograms = () => {
    const [at, setAt] = useState(() => seasonIndexOf(new Date()));
    const tabRefs = useRef([]);
    const season = SEASONS[at];

    // 왼쪽·오른쪽 화살표, Home·End로 계절을 옮긴다 (단추를 옮기면 바로 그 계절이 열림)
    const onTabKey = (e) => {
        const last = SEASONS.length - 1;
        const next = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, Home: 0, End: last }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        setAt(next);
        tabRefs.current[next]?.focus();
    };

    return (
        <section id="year" className={`${styles.chap} ${styles.yearChap}`} aria-labelledby="year-title">
            <div className={styles.wrap}>
                <h2 id="year-title" className={`${styles.secTitle} ${styles.yearTitle}`}>일 년 내내,<br />함께 자라요.</h2>
                {/* 고른 칸은 단추 줄 한 벌(어두운 바탕 + 흰 글)을 겹쳐 그 칸만 보이게 잘라 옮긴다 */}
                <div className={styles.seasonPick} role="tablist" aria-label="계절 고르기" style={{ '--i': at }}>
                    {SEASONS.map((s, i) => (
                        <button
                            key={s.key}
                            ref={(el) => { tabRefs.current[i] = el; }}
                            type="button"
                            role="tab"
                            id={`season-tab-${s.key}`}
                            aria-selected={i === at}
                            aria-controls="season-panel"
                            tabIndex={i === at ? 0 : -1}
                            className={styles.seasonTab}
                            onClick={() => setAt(i)}
                            onKeyDown={onTabKey}
                        >
                            {s.name}
                        </button>
                    ))}
                    <div className={styles.seasonCopy} aria-hidden="true">
                        {SEASONS.map((s) => <span key={s.key}>{s.name}</span>)}
                    </div>
                </div>
                <div id="season-panel" role="tabpanel" aria-labelledby={`season-tab-${season.key}`} tabIndex={0} className={styles.seasonPanel}>
                    <div key={season.key} className={styles.panelBody}>
                        <div className={styles.panelHead}>
                            <h3>{season.name}</h3>
                            <p>{season.months}</p>
                        </div>
                        <ul className={styles.panelList}>
                            {season.items.map((it) => (
                                <li key={it.t} className={styles.prow}>
                                    <svg className={styles.icIcon} viewBox="0 0 24 24" aria-hidden="true">{YEAR_ICONS[it.icon]}</svg>
                                    <div>
                                        <h4>{it.t}</h4>
                                        <p>{it.d}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
                <div className={`${styles.prow} ${styles.weekly}`}>
                    <svg className={styles.icIcon} viewBox="0 0 24 24" aria-hidden="true">{YEAR_ICONS[WEEKLY.icon]}</svg>
                    <div>
                        <p className={styles.weeklyWhen}>{WEEKLY.when}</p>
                        <h3>{WEEKLY.t}</h3>
                        <p>{WEEKLY.d}</p>
                    </div>
                </div>
            </div>
        </section>
    );
};

// ---------- 사진첩: 펼친 앨범 ----------
// WebGL이 되고 움직임 줄이기를 켜지 않았으면 3D 앨범(three.js, 화면 가까이 오면 불러옴).
// 그렇지 않으면 같은 장면을 평면 한 장씩 바꿔 보여 준다
// 손글씨 글꼴(Nanum Pen Script)은 사진첩에서만 쓰니 사진첩이 가까워지면 불러온다.
// 3D 앨범은 이 글꼴 CSS가 들어온 뒤에 메모 글자를 받아 그린다 (album3d.js)
let penFontCss = null;
const loadPenFontCss = () => {
    if (!penFontCss) {
        penFontCss = new Promise((resolve) => {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&display=swap';
            link.onload = resolve;
            link.onerror = resolve;
            document.head.appendChild(link);
        });
    }
    return penFontCss;
};

const Album = ({ reduceMotion }) => {
    const sectionRef = useRef(null);
    const viewRef = useRef(null);
    const apiRef = useRef(null);
    const near = useNearViewport(sectionRef, '600px 0px');
    const [is3d, setIs3d] = useState(false);
    const [at, setAt] = useState(0);
    const N = NEXTGEN_ALBUM.length;

    useEffect(() => {
        if (!near) return undefined;
        const fontCss = loadPenFontCss();
        if (reduceMotion) return undefined;
        let alive = true;
        import('../components/nextgen/album3d')
            .then(({ mountAlbum3d }) => {
                if (!alive || !viewRef.current) return;
                try {
                    apiRef.current = mountAlbum3d({ view: viewRef.current, spreads: NEXTGEN_ALBUM, onStatus: setAt, fontReady: fontCss });
                    setIs3d(true);
                } catch {
                    setIs3d(false);
                }
            })
            .catch(() => setIs3d(false));
        return () => {
            alive = false;
            apiRef.current?.destroy();
            apiRef.current = null;
            setIs3d(false);
        };
    }, [near, reduceMotion]);

    const go = (dir) => {
        if (apiRef.current) apiRef.current[dir < 0 ? 'prev' : 'next']();
        else setAt((i) => Math.max(0, Math.min(N - 1, i + dir)));
    };
    const scene = NEXTGEN_ALBUM[at];

    return (
        <section id="people" ref={sectionRef} className={`${styles.chap} ${styles.people}`} aria-labelledby="people-title">
            <div className={`${styles.wrap} ${styles.intro}`}>
                <h2 id="people-title">받은 사랑을,<br />아이들에게 이어 가요.</h2>
                <p className={styles.verse}>너는 배우고 확신한 일에 거하라 너는 네가 누구에게서 배운 것을 알며 또 어려서부터 성경을 알았나니<cite>디모데후서 3:14-15</cite></p>
            </div>

            <div
                ref={viewRef}
                className={styles.album3d}
                hidden={!is3d}
                tabIndex={0}
                role="region"
                aria-roledescription="앨범 넘기기"
                aria-label="다음세대 앨범. 끌거나, 오른쪽·왼쪽을 누르거나, 화살표 키로 넘겨요."
            />
            {!is3d && (
                <div className={styles.flatWrap}>
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={at}
                            className={styles.flat}
                            initial={reduceMotion ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={reduceMotion ? { opacity: 1, transition: { duration: 0 } } : { opacity: 0 }}
                            transition={{ duration: 0.3, ease }}
                        >
                            <img className={styles.flatPhoto} src={scene.a} alt="" />
                            <p className={`${styles.flatMemo} ${at % 2 === 0 ? '' : styles.memoRight}`}>{scene.t}<small>{scene.d}</small></p>
                        </motion.div>
                    </AnimatePresence>
                </div>
            )}

            <div className={styles.albumBar}>
                <button type="button" className={styles.albumBtn} onClick={() => go(-1)} disabled={at === 0} aria-label="이전 쪽"><Chevron dir={-1} /></button>
                <p className={styles.albumNow} aria-live="polite"><b>{scene.t}</b> · {at + 1} / {N}</p>
                <button type="button" className={styles.albumBtn} onClick={() => go(1)} disabled={at === N - 1} aria-label="다음 쪽"><Chevron dir={1} /></button>
            </div>
            <div className={styles.btns}>
                <Link className={styles.btn} to="/photos">사진 더 보기</Link>
                <Link className={`${styles.btn} ${styles.btnWhite}`} to="/nextgen/intro">교육 이야기 보기</Link>
            </div>
        </section>
    );
};

// ---------- 페이지 ----------
const NextGenDeptPage = () => {
    const reduceMotion = useReducedMotion();
    const [current, setCurrent] = useState(SECTIONS[0].id);
    const [headerHidden, setHeaderHidden] = useState(false);
    const [asking, setAsking] = useState(false);
    const askButtonRef = useRef(null);
    const jumpingRef = useRef(false);
    const jumpTimer = useRef(null);
    const navRef = useRef(null);
    const navListRef = useRef(null);

    const closeAsk = useCallback(() => {
        setAsking(false);
        askButtonRef.current?.focus();
    }, []);

    useEffect(() => { window.scrollTo(0, 0); }, []);
    useEffect(() => () => clearTimeout(jumpTimer.current), []);

    // 바로가기 줄은 Header 바로 아래에 붙어 따라오고, Header가 숨으면 맨 위로 올라간다 (교회 안내와 같은 규칙)
    useEffect(() => {
        let lastY = window.scrollY;
        const onScroll = () => {
            const y = window.scrollY;
            if (y <= 0 || y < lastY) setHeaderHidden(false);
            else if (y > 50 && y > lastY) setHeaderHidden(true);
            lastY = y;
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // 지금 보는 섹션 표시
    useEffect(() => {
        const io = new IntersectionObserver((entries) => {
            if (jumpingRef.current) return;
            entries.forEach((e) => { if (e.isIntersecting) setCurrent(e.target.id); });
        }, { rootMargin: '-45% 0px -50% 0px' });
        SECTIONS.forEach(({ id }) => {
            const el = document.getElementById(id);
            if (el) io.observe(el);
        });
        return () => io.disconnect();
    }, []);

    // 좁은 화면: 지금 섹션 글자가 보이도록 줄을 옆으로 민다
    useEffect(() => {
        const list = navListRef.current;
        const btn = list?.querySelector(`[data-section="${current}"]`);
        if (!list || !btn || list.scrollWidth <= list.clientWidth) return;
        const left = list.scrollLeft + btn.getBoundingClientRect().left - list.getBoundingClientRect().left - 16;
        list.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' });
    }, [current, reduceMotion]);

    const scrollToSection = (id) => {
        const el = document.getElementById(id);
        if (!el) return;
        setCurrent(id);
        jumpingRef.current = true;
        clearTimeout(jumpTimer.current);
        jumpTimer.current = setTimeout(() => { jumpingRef.current = false; }, reduceMotion ? 150 : 1400);
        // 위로 올라가면 Header가 다시 나오므로 그만큼 더 띄운다. 섹션 위 여백은 절반만 남긴다
        const goingUp = el.getBoundingClientRect().top < 0;
        const stickyH = (navRef.current?.offsetHeight ?? 52) + (goingUp ? HEADER_H : 0);
        const offset = parseFloat(getComputedStyle(el).paddingTop) / 2 - stickyH;
        if (window.lenis) window.lenis.scrollTo(el, { offset, immediate: reduceMotion });
        else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior: reduceMotion ? 'auto' : 'smooth' });
    };

    const reveal = reduceMotion ? {} : {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.8, ease },
    };

    return (
        <div className={`${styles.page} ${headerHidden ? styles.headerHidden : ''}`}>
            {/* ① 첫 화면: 화면 가득 사진, 아래 어두운 띠 위에 흰 글 */}
            <section className={styles.hero} aria-labelledby="depts-title">
                <div className={styles.heroArt}>
                    <picture>
                        <source media="(max-aspect-ratio: 2/3)" srcSet={heroImgMobile} width={848} height={1424} />
                        <img src={heroImg} width={1920} height={1076} alt="선생님과 아이들이 그림 성경을 보며 함께 웃고 있어요" fetchPriority="high" />
                    </picture>
                </div>
                <motion.div className={`${styles.wrap} ${styles.heroText}`} {...reveal}>
                    <h1 id="depts-title">사랑받고 자란 아이가,<br />이제 사랑으로 가르쳐요.</h1>
                    <p>우리 교회 선생님들은 대부분 이 교회에서 자랐어요. 어릴 때 받은 사랑을 기억하는 청년과, 그 사랑으로 아이를 키우는 부모가 이제 선생님이 되어 아이들 곁에 있어요.</p>
                    <div className={styles.btns}>
                        <button type="button" className={`${styles.btn} ${styles.btnWhite}`} onClick={() => scrollToSection('depts')}>우리 아이 부서 보기</button>
                    </div>
                </motion.div>
            </section>

            {/* ② 바로가기 줄 */}
            <nav ref={navRef} className={styles.chapNav} aria-label="이 페이지 바로가기">
                <ul ref={navListRef}>
                    {SECTIONS.map((s) => (
                        <li key={s.id}>
                            <button
                                type="button"
                                data-section={s.id}
                                aria-current={current === s.id ? 'true' : undefined}
                                onClick={() => scrollToSection(s.id)}
                            >
                                {s.label}
                            </button>
                        </li>
                    ))}
                </ul>
            </nav>

            {/* ③ 우리 아이 부서: 사진 넷 (2×2, 휴대폰은 1열) */}
            <section id="depts" className={styles.chap} aria-labelledby="depts-pick">
                <div className={styles.wrap}>
                    <h2 id="depts-pick" className={styles.secTitle}>우리 아이는 어느 부서일까요?</h2>
                    <ul className={styles.deptGrid} aria-label="부서 넷">
                        {DEPTS.map((d) => (
                            <li key={d.key}>
                                <div className={styles.tile}>
                                    <img src={d.img} width={1600} height={1000} alt={d.alt} loading="lazy" />
                                    <p className={styles.badges}>
                                        <span className={`${styles.bd} ${styles.bdStrong}`}>{d.name}</span>
                                        <span className={styles.bd}>{d.time}</span>
                                        <span className={styles.bd}>{d.place}</span>
                                    </p>
                                </div>
                                <p className={styles.cap}><b>{d.title}</b> {d.text}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* ④ 주일 아침 */}
            <section id="sunday" className={styles.chap} aria-labelledby="sunday-title">
                <div className={`${styles.wrap} ${styles.intro}`}>
                    <h2 id="sunday-title">주일 아침,<br />아이 이름을 부르는 곳.</h2>
                    <p>아이를 처음 맡기는 날, 주일 아침은 이렇게 흘러가요.</p>
                </div>
                <div className={styles.wrap}>
                    <ol className={styles.sunSteps} aria-label="주일 아침 순서">
                        {SUNDAY.map((s) => (
                            <li key={s.title} className={styles.sunStep}>
                                <div className={styles.sunTile}><img src={s.img} width={720} height={900} alt="" loading="lazy" /></div>
                                <div>
                                    <span className={styles.sunWhen}>{s.when}</span>
                                    <h3>{s.title}</h3>
                                    <p>{s.text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* ⑤ 일 년 프로그램: 계절 단추 + 그 계절 목록 */}
            <YearPrograms />

            {/* ⑥ 다가오는 행사 */}
            <Events />

            {/* ⑦ 사진첩 */}
            <Album reduceMotion={reduceMotion} />

            {/* ⑧ 처음 오신다면: 새가족·교육 이야기 문의와 같은 틀, 여기선 흰 바탕 */}
            <section id="visit" className={styles.visit} aria-labelledby="visit-title">
                <div className={`${styles.wrap} ${styles.visitGrid}`}>
                    <div>
                        <h2 id="visit-title" className={styles.secTitle}>이제, 우리 아이가<br />사랑받을 차례예요.</h2>
                        <p>처음이라도 괜찮아요. 등록하지 않으셔도 돼요. 궁금한 점은 편하게 남겨 주시면 확인하고 연락드릴게요.</p>
                        <div className={`${styles.btns} ${styles.btnsStart}`}>
                            <button ref={askButtonRef} type="button" className={styles.btn} aria-haspopup="dialog" onClick={() => setAsking(true)}>문의 남기기</button>
                            <a className={`${styles.btn} ${styles.btnBand}`} href="tel:0429328156">전화하기</a>
                        </div>
                    </div>
                    <img className={styles.visitImg} src={visitMailbox} width={1200} height={800} loading="lazy" alt="" />
                </div>
            </section>

            <Footer />

            {asking && (
                <InquiryDialog
                    onClose={closeAsk}
                    topic="nextgen"
                    title="다음세대 문의"
                    desc="남겨 주시면 확인하고 연락드릴게요."
                    doneDesc="확인하고 곧 연락드릴게요."
                />
            )}
        </div>
    );
};

export default NextGenDeptPage;
