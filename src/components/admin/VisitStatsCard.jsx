import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { fetchVisitStats, fmt, md, mdw, summarizeVisits } from '../../lib/visitStats';
import styles from './VisitStatsCard.module.css';

// 관리자 첫 화면 '홈페이지 소식' — 방문 통계 B안 (시안: prototypes/admin-stats-options/#b)
// 숫자는 functions/api/stats.js 가 Cloudflare Web Analytics 에서 읽어 온다. 기간은 한국 시간 어제까지.
const PERIODS = [
    [7, '최근 7일'],
    [30, '최근 30일'],
];
const FOOT =
    '방문은 검색·카톡 링크·주소 입력으로 홈페이지에 들어온 횟수예요. 같은 분이 두 번 들어오시면 2번으로 세요. 관리자 화면은 세지 않아요.';
const NOTE_DIRECT = '‘바로 들어옴’은 카톡으로 받은 링크, 즐겨찾기, 주소를 직접 친 경우예요.';
const EASE = [0.16, 1, 0.3, 1];
const MotionSection = motion.section;

// 한 기간의 숫자를 받아 정리한다. 실패해도 던지지 않고 { error } 로 돌려준다
const loadSummary = (period) =>
    fetchVisitStats(period).then(
        (raw) => ({ data: summarizeVisits(raw) }),
        (error) => {
            // 아직 켜지 않은 상태는 오류가 아니라 안내만 한다
            if (error.code !== 'not_configured') console.error('방문 통계를 불러오지 못했어요', error);
            return { error };
        }
    );

/* ── 막대그래프 ── */
const MARGIN = { t: 28, r: 4, b: 34, l: 40 };

// 눈금 칸이 2~5개인 것 중 위쪽 빈자리가 가장 적은 것. 같으면 4칸에 가까운 것
const niceTop = (max) => {
    let best = null;
    for (const step of [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000]) {
        const top = Math.ceil(max / step) * step;
        const n = top / step;
        if (n < 2 || n > 5) continue;
        if (!best || top < best.top || (top === best.top && Math.abs(n - 4) < Math.abs(best.top / best.step - 4))) {
            best = { top, step };
        }
    }
    return best || { top: Math.ceil(max / 10000) * 10000, step: 10000 };
};

// 위쪽만 둥근 막대 (바닥은 각지게)
const barPath = (x, y, w, h, r) => {
    if (h <= 0) return '';
    const rr = Math.min(r, w / 2, h);
    return `M${x},${y + h}V${y + rr}A${rr},${rr} 0 0 1 ${x + rr},${y}H${x + w - rr}A${rr},${rr} 0 0 1 ${x + w},${y + rr}V${y + h}Z`;
};

const useWidth = (ref) => {
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
        observer.observe(el);
        return () => observer.disconnect();
    }, [ref]);
    return width;
};

const ColumnChart = ({ rows, label, height = 190 }) => {
    const wrapRef = useRef(null);
    const tipRef = useRef(null);
    const hitRefs = useRef([]);
    const width = useWidth(wrapRef);
    const [active, setActive] = useState(null);
    const [focusIndex, setFocusIndex] = useState(rows.length - 1);

    const m = MARGIN;
    const plotH = height - m.t - m.b;
    const band = Math.max(0, width - m.l - m.r) / rows.length;
    const center = (i) => m.l + i * band + band / 2;

    // 말풍선이 그래프 밖으로 나가지 않게 양 끝에서 안쪽으로 당긴다
    useLayoutEffect(() => {
        const tip = tipRef.current;
        if (active == null || !tip) return;
        const half = tip.offsetWidth / 2;
        const x = MARGIN.l + active * band + band / 2;
        tip.style.left = `${Math.max(half, Math.min(width - half, x))}px`;
    }, [active, band, width]);

    // 휴대폰: 막대를 누르면 숫자가 남아 있다가 다른 곳을 누르면 닫힌다
    useEffect(() => {
        if (active == null) return undefined;
        const onDown = (e) => {
            if (!wrapRef.current?.contains(e.target)) setActive(null);
        };
        document.addEventListener('pointerdown', onDown);
        return () => document.removeEventListener('pointerdown', onDown);
    }, [active]);

    const scale = niceTop(Math.max(1, ...rows.map((r) => r.value)));
    const y = (v) => m.t + plotH - (v / scale.top) * plotH;
    const barW = Math.max(3, Math.min(24, band - Math.max(2, band * 0.28)));
    const best = rows.reduce((a, r, i) => (r.value > rows[a].value ? i : a), 0);
    const ticks = [];
    for (let v = 0; v <= scale.top; v += scale.step) ticks.push(v);

    const move = (from, step) => {
        const to = Math.max(0, Math.min(rows.length - 1, from + step));
        setFocusIndex(to);
        hitRefs.current[to]?.focus();
    };

    return (
        <div ref={wrapRef} className={styles.chart} style={{ height }}>
            {width > 0 && (
                <svg
                    width={width}
                    height={height}
                    viewBox={`0 0 ${width} ${height}`}
                    role="group"
                    aria-label={`${label}. 가장 많은 때 ${rows[best].tip}, ${fmt(rows[best].value)}번.`}
                >
                    {ticks.map((v) => {
                        const ty = Math.round(y(v)) + 0.5;
                        return (
                            <g key={v} aria-hidden="true">
                                <line className={v === 0 ? styles.baseLine : styles.gridLine} x1={m.l} x2={width - m.r} y1={ty} y2={ty} />
                                <text className={styles.num} x={m.l - 8} y={ty + 5} textAnchor="end">
                                    {fmt(v)}
                                </text>
                            </g>
                        );
                    })}
                    {rows.map((r, i) => {
                        const top = y(r.value);
                        return (
                            <path
                                key={i}
                                aria-hidden="true"
                                className={i === active ? `${styles.bar} ${styles.barHot}` : styles.bar}
                                d={barPath(m.l + i * band + (band - barW) / 2, top, barW, m.t + plotH - top, 4)}
                            />
                        );
                    })}
                    {/* 가장 많은 날 하나에만 숫자를 단다 */}
                    {rows[best].value > 0 && (
                        <text aria-hidden="true" className={`${styles.dl} ${styles.num}`} x={center(best)} y={y(rows[best].value) - 8} textAnchor="middle">
                            {fmt(rows[best].value)}
                        </text>
                    )}
                    {rows.map((r, i) => (
                        <text key={`x${i}`} aria-hidden="true" x={center(i)} y={height - 8} textAnchor="middle">
                            {r.tick}
                        </text>
                    ))}
                    {/* 막대마다 넉넉한 누름 자리. 키보드는 ← → 로 옮긴다 */}
                    {rows.map((r, i) => (
                        <rect
                            key={`h${i}`}
                            ref={(el) => {
                                hitRefs.current[i] = el;
                            }}
                            className={styles.hit}
                            x={m.l + i * band}
                            y={m.t - 20}
                            width={band}
                            height={plotH + 20}
                            tabIndex={i === focusIndex ? 0 : -1}
                            role="img"
                            aria-label={`${r.tip} ${fmt(r.value)}번`}
                            onPointerEnter={(e) => {
                                if (e.pointerType === 'mouse') setActive(i);
                            }}
                            onPointerLeave={(e) => {
                                if (e.pointerType === 'mouse') setActive((a) => (a === i ? null : a));
                            }}
                            onClick={() => setActive(i)}
                            onFocus={() => {
                                setActive(i);
                                setFocusIndex(i);
                            }}
                            onBlur={() => setActive((a) => (a === i ? null : a))}
                            onKeyDown={(e) => {
                                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                                    e.preventDefault();
                                    move(i, e.key === 'ArrowRight' ? 1 : -1);
                                } else if (e.key === 'Escape') {
                                    setActive(null);
                                }
                            }}
                        />
                    ))}
                </svg>
            )}
            {active != null && width > 0 && (
                <div ref={tipRef} className={styles.tip} style={{ left: center(active), top: y(rows[active].value) }} aria-hidden="true">
                    <strong>{fmt(rows[active].value)}번</strong>
                    <span>{rows[active].tip}</span>
                </div>
            )}
        </div>
    );
};

/* ── 조각들 ── */
const NumberTable = ({ head, rows }) => (
    <details className={styles.tbl}>
        <summary>
            숫자로 보기
            <span className={`material-symbols-outlined ${styles.chev}`} aria-hidden="true" translate="no">
                expand_more
            </span>
        </summary>
        <table>
            <thead>
                <tr>
                    <th scope="col">{head[0]}</th>
                    <th scope="col">{head[1]}</th>
                </tr>
            </thead>
            <tbody>
                {rows.map(([a, b]) => (
                    <tr key={a}>
                        <td>{a}</td>
                        <td>{b}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </details>
);

const MeterList = ({ rows }) => {
    const max = Math.max(1, ...rows.map((r) => r.value));
    return (
        <ol className={styles.meters}>
            {rows.map((r) => (
                <li key={r.id}>
                    <span className={styles.mName}>{r.name}</span>
                    <span className={styles.mBar} aria-hidden="true">
                        <i style={{ width: `${(r.value / max) * 100}%` }} />
                    </span>
                    <span className={styles.mVal}>{fmt(r.value)}</span>
                </li>
            ))}
        </ol>
    );
};

const DeviceBlock = ({ list }) => {
    const total = list.reduce((t, d) => t + d.value, 0) || 1;
    const pct = (d) => `${Math.round((d.value / total) * 100)}%`;
    return (
        <div>
            <div className={styles.seg} role="img" aria-label={list.map((d) => `${d.name} ${pct(d)}`).join(', ')}>
                {list.map((d) => (
                    <i key={d.id} style={{ flexGrow: d.value, background: d.color }} />
                ))}
            </div>
            <ul className={styles.legend}>
                {list.map((d) => (
                    <li key={d.id}>
                        <span className={styles.sw} style={{ background: d.color }} aria-hidden="true" />
                        <span>{d.name}</span>
                        <span className={styles.pct}>{pct(d)}</span>
                        <span className={styles.cnt}>{fmt(d.value)}번</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

const Insight = ({ title, children }) => (
    <div className={styles.ins}>
        <h3 className={styles.insTitle}>{title}</h3>
        {children}
    </div>
);

const Delta = ({ data }) => {
    if (data.since) return <p className={styles.delta}>{md(data.since)}부터 세기 시작했어요</p>;
    if (data.prevTotal == null) return null;
    const diff = data.total - data.prevTotal;
    if (diff === 0) return <p className={styles.delta}>{data.prevLabel}과 같아요</p>;
    const up = diff > 0;
    return (
        <p className={styles.delta}>
            {data.prevLabel}보다{' '}
            <span className={up ? styles.up : styles.down}>
                <span aria-hidden="true">{up ? '▲' : '▼'} </span>
                {fmt(Math.abs(diff))}번 {up ? '늘었어요' : '줄었어요'}
            </span>
        </p>
    );
};

const Letter = ({ data }) => (
    <>
        <p className={styles.range}>
            {mdw(data.start)}부터 {mdw(data.end)}까지
        </p>
        <div aria-live="polite" aria-atomic="true">
            <p className={styles.lead}>{data.label} 동안</p>
            <p className={styles.big}>
                {fmt(data.total)}
                <small>번</small>
            </p>
            <p className={styles.lead}>홈페이지에 들어왔어요.</p>
        </div>
        <Delta data={data} />
        <div className={styles.insights}>
            <Insight title={data.when.title}>
                <ColumnChart key={data.days} rows={data.when.rows} label={data.when.label} />
                <NumberTable head={data.when.table.head} rows={data.when.table.rows} />
            </Insight>
            {data.pages.title && (
                <Insight title={data.pages.title}>
                    <MeterList rows={data.pages.rows} />
                    <p className={styles.note}>첫 화면은 빼고 셌어요.</p>
                </Insight>
            )}
            {data.sources.title && (
                <Insight title={data.sources.title}>
                    <MeterList rows={data.sources.rows} />
                    {data.sources.hasDirect && <p className={styles.note}>{NOTE_DIRECT}</p>}
                </Insight>
            )}
            {data.devices.title && (
                <Insight title={data.devices.title}>
                    <DeviceBlock list={data.devices.list} />
                </Insight>
            )}
        </div>
        <p className={styles.foot}>{FOOT}</p>
    </>
);

/* ── 카드 ── */
const VisitStatsCard = () => {
    const reduceMotion = useReducedMotion();
    const titleId = useId();
    const [days, setDays] = useState(7);
    const [results, setResults] = useState({}); // { 7: { data } | { error } }
    const [pending, setPending] = useState({ 7: true });
    const inflight = useRef(new Set());

    // 같은 기간을 두 번 부르지 않는다 (개발 모드에서 effect 가 두 번 돌 때도)
    const fetchPeriod = useCallback((period) => {
        if (inflight.current.has(period)) return false;
        inflight.current.add(period);
        loadSummary(period).then((entry) => {
            inflight.current.delete(period);
            setResults((r) => ({ ...r, [period]: entry }));
            setPending((p) => ({ ...p, [period]: false }));
        });
        return true;
    }, []);

    useEffect(() => {
        fetchPeriod(7);
    }, [fetchPeriod]);

    const load = (period) => {
        if (fetchPeriod(period)) setPending((p) => ({ ...p, [period]: true }));
    };
    const choose = (period) => {
        setDays(period);
        if (!results[period]?.data) load(period);
    };

    const entry = results[days];
    const busy = !!pending[days];
    // 새 기간을 불러오는 동안에는 보던 숫자를 흐리게 남겨 둔다 (화면이 갑자기 비지 않게)
    const previous = results[days === 7 ? 30 : 7]?.data;
    const data = entry?.data ?? (busy ? previous : null);
    const stale = !entry?.data && busy && !!previous;
    const showSwitch = Object.values(results).some((r) => r?.data?.hasData);

    let content;
    if (data?.hasData) {
        content = <Letter data={data} />;
    } else if (data) {
        content = <p className={styles.message}>아직 센 방문이 없어요. 하루가 지나면 어제까지 센 숫자가 여기에 보여요.</p>;
    } else if (busy || !entry) {
        content = <p className={`${styles.message} ${styles.waiting}`}>숫자를 불러오고 있어요…</p>;
    } else if (entry.error?.code === 'not_configured') {
        content = <p className={styles.message}>아직 방문 숫자를 모으기 전이에요. 준비가 끝나면 여기에 보여 드려요.</p>;
    } else {
        content = (
            <div>
                <p className={styles.message}>{entry.error?.message || '방문 숫자를 불러오지 못했어요.'}</p>
                <button type="button" className={styles.retry} onClick={() => load(days)}>
                    다시 불러오기
                </button>
            </div>
        );
    }

    return (
        <MotionSection
            className={styles.root}
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE, delay: 0.1 }}
        >
            <div className={styles.card}>
                <div className={styles.top}>
                    <h2 id={titleId} className={styles.title}>
                        홈페이지 소식
                    </h2>
                    {showSwitch && (
                        <div className={styles.switch} role="group" aria-label="기간">
                            {PERIODS.map(([period, label]) => (
                                <button key={period} type="button" aria-pressed={days === period} onClick={() => choose(period)}>
                                    {label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <div className={styles.body} data-stale={stale ? '' : undefined}>
                    {content}
                </div>
            </div>
        </MotionSection>
    );
};

export default VisitStatsCard;
