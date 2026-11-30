import { useEffect, useLayoutEffect, useRef } from 'react';

// 사진 크게 보기 창에서 사진만 키우고 옮기는 도구. 브라우저의 화면 전체 확대는 이 칸 안에서 막는다.
// 휴대폰: 두 손가락으로 벌리기·오므리기, 키운 뒤 한 손가락으로 옮기기(손을 떼면 조금 미끄러지다 멈춤), 두 번 눌러 키우기·되돌리기
// 마우스: 두 번 누르기, 키운 뒤 끌기, 트랙패드로 벌리기(ctrl+휠 · Safari 제스처), 키운 뒤 휠로 옮기기
//
// 아이폰에서 '브라우저 기본 확대'에 맡기면 안 되는 이유와 여기서 막는 방법
// - 기본 확대는 고정된 팝업까지 화면 전체를 키워서, 닫은 뒤에도 페이지가 커진 채 남는다 → 칸 안에서 사진만 키운다
// - React 의 onTouchMove 는 passive 라 preventDefault 가 듣지 않는다 → touch 이벤트를 { passive: false } 로 직접 단다
// - Safari 는 gesturestart/gesturechange 로 페이지를 따로 확대한다 → 그 이벤트도 막는다
// - touch-action 을 모르는 옛 iOS(12 이하)도 touchmove 를 막으면 페이지가 커지지 않으므로 같은 방식으로 동작한다
// - 움직이는 동안에만 will-change 를 켜고 멈추면 끈다 → 키운 사진을 새 크기로 다시 그려 흐려지지 않는다
//
// 쓰는 법: usePinchZoom(stageRef, { resetKey: photo.id, onSwipe: (dir) => go(index + dir) })
// - areaRef: 손가락을 받는 칸 (CSS overflow: hidden). 키운 사진은 이 칸 안에서만 움직인다
// - 칸 안에서 data-zoom-target 이 붙은 요소를 키운다 (img, 또는 주보 한 면처럼 사진을 감싼 칸)
// - idleTouchAction: 처음 크기일 때 브라우저에 맡길 움직임 ('pan-y' 세로 스크롤, 'pan-x' 가로 넘기기, 'none' 모두 직접)
// - onSwipe(+1 | -1): 처음 크기에서 옆으로 밀었을 때 다음(+1) · 이전(-1)
// - onTap(): 처음 크기에서 한 번 눌렀을 때. 사진 위라면 두 번 누르기인지 0.3초 기다린 뒤 부른다
// - resetKey 가 바뀌면(다른 사진) 처음 크기로

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const ZOOMED = 1.01; // 이보다 크면 키운 상태
const TAP_SLOP = 10; // px. 이보다 덜 움직이면 누르기
const TAP_MS = 500;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_SLOP = 32;
const SWIPE_MIN = 40;
const MAX_FLING = 4000; // px/s
const SPRING = (2 * Math.PI) / 0.4; // 넘치지 않는(임계 감쇠) 스프링, Apple 'move' 값: damping 1, response 0.4초
const DECAY = Math.log(0.998) * 1000; // 손을 뗀 뒤 미끄러짐. 스크롤과 같은 감속 (초 단위)
const IGNORE = 'button, a, input, textarea, select';

// 가장자리 너머로는 갈수록 덜 따라온다 (Apple rubber-band)
const rubber = (over, dim, c = 0.55) => (over * dim * c) / (dim + c * Math.abs(over));
const clamp = (value, [lo, hi]) => Math.min(hi, Math.max(lo, value));
const band = (value, [lo, hi], dim) => {
    if (value < lo) return lo - rubber(lo - value, dim);
    if (value > hi) return hi + rubber(value - hi, dim);
    return value;
};
const bandScale = (s) => {
    if (s > MAX_SCALE) return MAX_SCALE + rubber(s - MAX_SCALE, MAX_SCALE / 2);
    if (s < 1) return 1 - rubber(1 - s, 0.5);
    return s;
};

// 한 축에서 사진이 머물 수 있는 자리. 칸보다 작으면 원래 가운데 한 점, 크면 사진 가장자리가 칸 밖에 남는 범위
const axisRange = (start, size, area, s) => {
    const shown = size * s;
    if (shown <= area) {
        const keep = clamp((size * (1 - s)) / 2, [-start, area - shown - start]);
        return [keep, keep];
    }
    return [area - shown - start, -start];
};

// 지금 값·속도에서 출발해 목표에 넘치지 않고 닿는 스프링 (t: 초)
const spring = (from, to, velocity, t) => {
    const d0 = from - to;
    const k = velocity + SPRING * d0;
    const e = Math.exp(-SPRING * t);
    return { value: to + (d0 + k * t) * e, speed: (k - SPRING * (d0 + k * t)) * e };
};

// 던진 속도로 미끄러지다 서서히 멈춘다 (t: 초)
const decay = (from, velocity, t) => {
    const p = Math.exp(DECAY * t);
    return { value: from + (velocity * (p - 1)) / DECAY, speed: velocity * p };
};

const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export default function usePinchZoom(areaRef, { enabled = true, resetKey, idleTouchAction = 'pan-y', onSwipe, onTap } = {}) {
    const callbacks = useRef({ onSwipe, onTap });
    const resetRef = useRef(null);

    useLayoutEffect(() => {
        callbacks.current = { onSwipe, onTap };
    });

    useEffect(() => {
        const area = areaRef.current;
        if (!enabled || !area) return undefined;

        const view = { s: 1, x: 0, y: 0 }; // 지금 사진: translate(x, y) scale(s)
        let target = null;
        let base = { x: 0, y: 0, w: 0, h: 0 }; // 처음 크기일 때 보이는 사진 자리 (칸 기준)
        let measured = false;
        let box = { left: 0, top: 0, w: 0, h: 0 }; // 칸
        let frame = 0;
        let motions = null;
        let touch = null;
        let mouse = null;
        let safari = null;
        let lastTap = { time: 0, x: 0, y: 0 };
        let tapTimer = 0;
        let wheelTimer = 0;
        let width = area.clientWidth;
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

        const render = () => {
            if (!target) return;
            const { s, x, y } = view;
            target.style.transform = s === 1 && x === 0 && y === 0 ? '' : `translate(${x}px, ${y}px) scale(${s})`;
        };
        const setMoving = (on) => {
            if (target) target.style.willChange = on ? 'transform' : '';
        };
        // 키운 동안에는 브라우저의 스크롤·넘기기 대신 사진 옮기기만
        const markZoomed = (zoomed) => {
            area.dataset.zoomed = zoomed ? 'true' : 'false';
            area.style.touchAction = zoomed ? 'none' : idleTouchAction;
        };
        const findTarget = () => {
            const next = area.querySelector('[data-zoom-target]');
            if (next !== target) {
                // 사진이 바뀌었으면 처음 크기부터
                [target, next].forEach((el) => {
                    if (!el) return;
                    el.style.transform = '';
                    el.style.willChange = '';
                });
                target = next;
                measured = false;
                view.s = 1;
                view.x = 0;
                view.y = 0;
                markZoomed(false);
            }
            return target;
        };

        // 칸과 사진의 자리를 잰다. 사진은 확대를 잠깐 빼고 원래 자리로 잰다 (그리기 전에 되돌리므로 깜빡이지 않는다)
        // 키운 동안에는 처음 잰 사진 자리를 그대로 쓴다 (사진이 늦게 다 받아져도 기준점이 바뀌어 튀지 않게)
        const measure = () => {
            if (!findTarget()) return false;
            const a = area.getBoundingClientRect();
            box = { left: a.left, top: a.top, w: a.width, h: a.height };
            if (measured && view.s !== 1) return true;
            const current = target.style.transform;
            target.style.transform = 'none';
            const r = target.getBoundingClientRect();
            target.style.transform = current;
            let ox = 0;
            let oy = 0;
            let w = r.width;
            let h = r.height;
            if (!w || !h) return false;
            // object-fit: contain 으로 칸 안에 들어간 사진이면 실제로 보이는 사진 자리만 쓴다
            if (target.tagName === 'IMG' && target.naturalWidth && getComputedStyle(target).objectFit === 'contain') {
                const ratio = target.naturalWidth / target.naturalHeight;
                if (w / h > ratio) {
                    ox = (w - h * ratio) / 2;
                    w = h * ratio;
                } else {
                    oy = (h - w / ratio) / 2;
                    h = w / ratio;
                }
            }
            target.style.transformOrigin = `${ox}px ${oy}px`;
            base = { x: r.left - a.left + ox, y: r.top - a.top + oy, w, h };
            measured = true;
            return true;
        };

        const local = (p) => ({ x: p.clientX - box.left, y: p.clientY - box.top });
        // 칸 안에서 시작했고, 버튼(이전·다음·닫기) 위가 아닌 손가락·마우스만 다룬다
        const ours = (node) => {
            const el = node?.nodeType === 1 ? node : node?.parentElement;
            if (!el || !area.contains(el)) return false;
            const control = el.closest(IGNORE);
            return !control || !area.contains(control);
        };
        const fingers = (e) => Array.from(e.touches).filter((t) => ours(t.target)).map(local);
        const rangeX = (s) => axisRange(base.x, base.w, box.w, s);
        const rangeY = (s) => axisRange(base.y, base.h, box.h, s);
        const center = () => ({ x: box.w / 2, y: box.h / 2 });
        // at(칸 기준)에 있던 사진의 한 점이 to 로 오도록 했을 때, 크기 s 의 자리
        const about = (s, at, from = view, to = at) => {
            const cx = (at.x - base.x - from.x) / from.s;
            const cy = (at.y - base.y - from.y) / from.s;
            return { s, x: to.x - base.x - cx * s, y: to.y - base.y - cy * s };
        };
        const onImage = (p) => (
            p.x >= base.x + view.x && p.x <= base.x + view.x + base.w * view.s
            && p.y >= base.y + view.y && p.y <= base.y + view.y + base.h * view.s
        );

        // 손을 뗀 속도를 재려고 최근 0.1초의 자리를 남긴다
        const track = (gesture, p) => {
            const now = performance.now();
            gesture.samples.push({ t: now, x: p.x, y: p.y });
            while (gesture.samples.length > 2 && now - gesture.samples[0].t > 100) gesture.samples.shift();
        };
        const velocityOf = (gesture) => {
            const first = gesture.samples[0];
            const last = gesture.samples[gesture.samples.length - 1];
            const dt = first && last ? (last.t - first.t) / 1000 : 0;
            // 멈췄다가 뗐으면 미끄러지지 않는다
            if (dt <= 0 || performance.now() - last.t > 80) return { x: 0, y: 0 };
            return { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };
        };

        // ---------- 움직임: 스프링 · 미끄러짐. 언제든 손가락이 다시 잡으면 그 자리에서 멈춘다 ----------
        const stop = () => {
            cancelAnimationFrame(frame);
            frame = 0;
            motions = null;
        };
        const run = (plan) => {
            stop();
            // 움직임 줄이기: 바로 그 자리로
            if (reduceMotion?.matches) {
                Object.entries(plan).forEach(([key, m]) => {
                    view[key] = m.type === 'decay' ? clamp(view[key], m.range) : m.to;
                });
                render();
                setMoving(false);
                return;
            }
            const now = performance.now();
            motions = {};
            Object.entries(plan).forEach(([key, m]) => {
                motions[key] = { ...m, from: view[key], t0: now };
            });
            setMoving(true);
            const step = (time) => {
                let active = false;
                Object.entries(motions).forEach(([key, m]) => {
                    if (m.done) return;
                    const t = Math.max(0, (time - m.t0) / 1000);
                    if (m.type === 'decay') {
                        const { value, speed } = decay(m.from, m.velocity, t);
                        view[key] = value;
                        if (value < m.range[0] || value > m.range[1]) {
                            // 가장자리에 닿으면 그 속도를 이어받아 살짝 넘었다가 돌아온다
                            motions[key] = { type: 'spring', from: value, to: clamp(value, m.range), velocity: speed, t0: time };
                            active = true;
                        } else if (Math.abs(speed) > 10) {
                            active = true;
                        } else {
                            m.done = true;
                        }
                        return;
                    }
                    const { value, speed } = spring(m.from, m.to, m.velocity || 0, t);
                    const near = key === 's' ? 0.001 : 0.25;
                    if (Math.abs(value - m.to) < near && Math.abs(speed) < near * 10) {
                        view[key] = m.to;
                        m.done = true;
                    } else {
                        view[key] = value;
                        active = true;
                    }
                });
                render();
                if (active) {
                    frame = requestAnimationFrame(step);
                } else {
                    frame = 0;
                    motions = null;
                    setMoving(false);
                }
            };
            frame = requestAnimationFrame(step);
        };

        // 손을 뗀 뒤: 1~4배 안으로, 칸 밖으로 나간 만큼 되돌린다 (at: 크기를 되돌릴 때 기준이 되는 손가락 자리)
        const settle = (at = center()) => {
            let s = clamp(view.s, [1, MAX_SCALE]);
            if (s < ZOOMED) s = 1;
            const next = s === view.s ? { ...view } : about(s, at);
            markZoomed(s > 1);
            run({
                s: { type: 'spring', to: s },
                x: { type: 'spring', to: s === 1 ? 0 : clamp(next.x, rangeX(s)) },
                y: { type: 'spring', to: s === 1 ? 0 : clamp(next.y, rangeY(s)) },
            });
        };

        // 키운 사진을 밀고 손을 떼면 그 속도로 미끄러지다 멈춘다. 가장자리에서는 돌아온다
        // (두 손가락으로 4배를 넘긴 채 한 손가락씩 뗐다면, 크기부터 4배로 되돌린다)
        const fling = (velocity, at) => {
            if (view.s > MAX_SCALE || view.s < 1) {
                settle(at);
                return;
            }
            const plan = {};
            [['x', rangeX(view.s)], ['y', rangeY(view.s)]].forEach(([key, range]) => {
                const v = clamp(velocity[key], [-MAX_FLING, MAX_FLING]);
                const inside = view[key] >= range[0] && view[key] <= range[1];
                plan[key] = inside && range[0] !== range[1] && Math.abs(v) > 50
                    ? { type: 'decay', velocity: v, range }
                    : { type: 'spring', to: clamp(view[key], range), velocity: inside ? 0 : v };
            });
            markZoomed(view.s > ZOOMED);
            run(plan);
        };

        // 두 번 누르기: 누른 자리를 2.5배로, 키운 상태면 처음 크기로
        const toggle = (p) => {
            if (view.s > ZOOMED) {
                markZoomed(false);
                run({ s: { type: 'spring', to: 1 }, x: { type: 'spring', to: 0 }, y: { type: 'spring', to: 0 } });
                return;
            }
            const next = about(DOUBLE_TAP_SCALE, p);
            markZoomed(true);
            run({
                s: { type: 'spring', to: next.s },
                x: { type: 'spring', to: clamp(next.x, rangeX(next.s)) },
                y: { type: 'spring', to: clamp(next.y, rangeY(next.s)) },
            });
        };

        // 누르기: 두 번째 누름이면 키우기·되돌리기, 첫 누름이면 onTap (사진 위면 두 번째 누름을 기다린 뒤)
        const tap = (e, p) => {
            const now = performance.now();
            if (now - lastTap.time < DOUBLE_TAP_MS && distance(p, lastTap) < DOUBLE_TAP_SLOP) {
                if (e.cancelable) e.preventDefault(); // 두 번째 누름이 click 으로 이어지지 않게
                window.clearTimeout(tapTimer);
                lastTap = { time: 0, x: 0, y: 0 };
                toggle(p);
                return true;
            }
            lastTap = { time: now, x: p.x, y: p.y };
            if (!callbacks.current.onTap || view.s > ZOOMED) return false;
            window.clearTimeout(tapTimer);
            if (onImage(p)) {
                tapTimer = window.setTimeout(() => callbacks.current.onTap?.(), DOUBLE_TAP_MS);
            } else {
                lastTap = { time: 0, x: 0, y: 0 };
                callbacks.current.onTap();
            }
            return false;
        };

        const swipe = (gesture, end) => {
            const dx = end.x - gesture.start.p.x;
            const dy = end.y - gesture.start.p.y;
            if (Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > Math.abs(dy)) callbacks.current.onSwipe?.(dx < 0 ? 1 : -1);
        };
        const isTap = (gesture) => !gesture.moved && performance.now() - gesture.start.time < TAP_MS;

        // ---------- 손가락 ----------
        const startPinch = (list) => {
            const [a, b] = list;
            const mid = midpoint(a, b);
            touch.mode = 'pinch';
            touch.multi = true;
            touch.mid = mid;
            touch.start = { view: { ...view }, mid, dist: Math.max(1, distance(a, b)) };
            setMoving(true);
        };
        const startSingle = (p) => {
            touch.mode = view.s > ZOOMED ? 'pan' : 'single';
            touch.start = { view: { ...view }, p, time: performance.now() };
            touch.moved = false;
            touch.samples = [];
            track(touch, p);
            if (touch.mode === 'pan') setMoving(true);
        };

        const onTouchStart = (e) => {
            if (!Array.from(e.changedTouches).some((t) => ours(t.target))) return;
            stop();
            if (!measure()) return;
            if (!touch || e.touches.length === 1) touch = { mode: null, multi: false, samples: [] };
            const list = fingers(e);
            if (list.length >= 2) startPinch(list);
            else if (list.length === 1) startSingle(list[0]);
        };

        const onTouchMove = (e) => {
            if (!touch) return;
            const list = fingers(e);
            if (touch.mode === 'pinch' && list.length >= 2) {
                if (e.cancelable) e.preventDefault();
                const [a, b] = list;
                const mid = midpoint(a, b);
                const { start } = touch;
                const s = bandScale(start.view.s * (distance(a, b) / start.dist));
                const raw = about(s, start.mid, start.view, mid);
                view.s = s;
                view.x = band(raw.x, rangeX(s), box.w);
                view.y = band(raw.y, rangeY(s), box.h);
                touch.mid = mid;
                render();
                return;
            }
            if ((touch.mode === 'pan' || touch.mode === 'single') && list.length === 1) {
                const p = list[0];
                track(touch, p);
                if (distance(p, touch.start.p) > TAP_SLOP) touch.moved = true;
                if (touch.mode === 'pan') {
                    if (e.cancelable) e.preventDefault();
                    const { view: from, p: origin } = touch.start;
                    view.x = band(from.x + p.x - origin.x, rangeX(view.s), box.w);
                    view.y = band(from.y + p.y - origin.y, rangeY(view.s), box.h);
                    render();
                }
                return;
            }
            // 두 손가락으로 시작한 몸짓은 끝날 때까지 뒤 화면이 스크롤되지 않게
            if (touch.multi && e.cancelable) e.preventDefault();
        };

        const onTouchEnd = (e) => {
            if (!touch) return;
            const list = fingers(e);
            if (e.type === 'touchcancel') {
                const at = touch.mid;
                touch = null;
                settle(at);
                return;
            }
            if (touch.mode === 'pinch') {
                if (list.length >= 2) {
                    startPinch(list);
                    return;
                }
                if (list.length === 1 && view.s > ZOOMED) {
                    // 한 손가락만 떼면 남은 손가락으로 이어서 옮긴다
                    startSingle(list[0]);
                    touch.moved = true;
                    return;
                }
                const at = touch.mid;
                if (list.length === 1) touch.mode = 'hold'; // 처음 크기 이하로 줄였으면 남은 손가락은 쉰다
                else touch = null;
                settle(at);
                return;
            }
            if (list.length) return;
            const gesture = touch;
            touch = null;
            if (gesture.mode !== 'pan' && gesture.mode !== 'single') return;
            const lifted = Array.from(e.changedTouches).find((t) => ours(t.target));
            const end = lifted ? local(lifted) : gesture.samples[gesture.samples.length - 1];
            if (gesture.mode === 'pan') {
                if (!gesture.multi && isTap(gesture) && tap(e, end)) return;
                fling(velocityOf(gesture), end);
                return;
            }
            if (gesture.multi) return;
            if (isTap(gesture)) tap(e, end);
            else if (gesture.moved) swipe(gesture, end);
        };

        // ---------- 마우스 (손가락은 위 touch 이벤트가 맡는다) ----------
        const onPointerDown = (e) => {
            if (e.pointerType !== 'mouse' || e.button !== 0 || !ours(e.target)) return;
            stop();
            if (!measure()) return;
            const p = local(e);
            mouse = {
                id: e.pointerId,
                mode: view.s > ZOOMED ? 'pan' : 'single',
                start: { view: { ...view }, p, time: performance.now() },
                moved: false,
                samples: [],
            };
            track(mouse, p);
            if (mouse.mode === 'pan') {
                e.preventDefault();
                try {
                    area.setPointerCapture(e.pointerId); // 칸 밖으로 끌어도 계속 따라오게
                } catch {
                    // 이미 뗀 포인터면 그냥 둔다
                }
                setMoving(true);
            }
        };
        const onPointerMove = (e) => {
            if (!mouse || e.pointerId !== mouse.id) return;
            const p = local(e);
            track(mouse, p);
            if (distance(p, mouse.start.p) > TAP_SLOP) mouse.moved = true;
            if (mouse.mode !== 'pan') return;
            const { view: from, p: origin } = mouse.start;
            view.x = band(from.x + p.x - origin.x, rangeX(view.s), box.w);
            view.y = band(from.y + p.y - origin.y, rangeY(view.s), box.h);
            render();
        };
        const onPointerUp = (e) => {
            if (!mouse || e.pointerId !== mouse.id) return;
            const gesture = mouse;
            mouse = null;
            if (e.type === 'pointercancel') {
                settle();
                return;
            }
            const end = local(e);
            if (gesture.mode === 'pan') {
                if (isTap(gesture) && tap(e, end)) return;
                fling(velocityOf(gesture), end);
                return;
            }
            if (isTap(gesture)) tap(e, end);
            else if (gesture.moved) swipe(gesture, end);
        };

        // ctrl+휠(트랙패드 벌리기 · Ctrl+마우스 휠)은 사진 키우기, 키운 동안 휠은 사진 옮기기. 처음 크기의 휠은 평소대로
        const onWheel = (e) => {
            if (safari || (!e.ctrlKey && view.s <= ZOOMED) || !ours(e.target)) return;
            e.preventDefault();
            stop();
            if (!measure()) return;
            const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? box.h : 1;
            if (e.ctrlKey) {
                const dy = clamp(e.deltaY * unit, [-50, 50]);
                Object.assign(view, about(clamp(view.s * Math.exp(-dy * 0.01), [1, MAX_SCALE]), local(e)));
            } else {
                view.x -= e.deltaX * unit;
                view.y -= e.deltaY * unit;
            }
            if (view.s < ZOOMED) {
                Object.assign(view, { s: 1, x: 0, y: 0 });
            } else {
                view.x = clamp(view.x, rangeX(view.s));
                view.y = clamp(view.y, rangeY(view.s));
            }
            markZoomed(view.s > 1);
            setMoving(true);
            render();
            window.clearTimeout(wheelTimer);
            wheelTimer = window.setTimeout(() => setMoving(false), 150);
        };

        // Safari 전용 제스처: 아이폰에선 페이지 확대만 막고(손가락은 touch 이벤트가 처리), 맥 트랙패드 벌리기는 사진 키우기로
        const onGestureStart = (e) => {
            e.preventDefault();
            if (touch) return;
            stop();
            if (!measure()) return;
            safari = { view: { ...view }, at: Number.isFinite(e.clientX) ? local(e) : center() };
            setMoving(true);
        };
        const onGestureChange = (e) => {
            e.preventDefault();
            if (touch || !safari) return;
            const s = bandScale(safari.view.s * e.scale);
            const raw = about(s, safari.at, safari.view);
            view.s = s;
            view.x = band(raw.x, rangeX(s), box.w);
            view.y = band(raw.y, rangeY(s), box.h);
            render();
        };
        const onGestureEnd = (e) => {
            e.preventDefault();
            if (touch || !safari) return;
            const { at } = safari;
            safari = null;
            settle(at);
        };

        const reset = () => {
            stop();
            window.clearTimeout(tapTimer);
            window.clearTimeout(wheelTimer);
            touch = null;
            mouse = null;
            safari = null;
            view.s = 1;
            view.x = 0;
            view.y = 0;
            if (target) {
                target.style.transform = '';
                target.style.willChange = '';
            }
            target = null;
            measured = false;
            markZoomed(false);
        };
        resetRef.current = reset;

        // 화면을 돌리거나 창 폭이 바뀌면 처음 크기로 (주소창이 접히며 높이만 바뀔 때는 그대로)
        const onResize = () => {
            if (Math.abs(area.clientWidth - width) < 1) return;
            width = area.clientWidth;
            reset();
        };

        reset();
        const active = { passive: false };
        area.addEventListener('touchstart', onTouchStart, { passive: true });
        area.addEventListener('touchmove', onTouchMove, active);
        area.addEventListener('touchend', onTouchEnd, active);
        area.addEventListener('touchcancel', onTouchEnd, active);
        area.addEventListener('pointerdown', onPointerDown);
        area.addEventListener('pointermove', onPointerMove);
        area.addEventListener('pointerup', onPointerUp);
        area.addEventListener('pointercancel', onPointerUp);
        area.addEventListener('wheel', onWheel, active);
        area.addEventListener('gesturestart', onGestureStart, active);
        area.addEventListener('gesturechange', onGestureChange, active);
        area.addEventListener('gestureend', onGestureEnd, active);
        window.addEventListener('resize', onResize);

        return () => {
            area.removeEventListener('touchstart', onTouchStart, { passive: true });
            area.removeEventListener('touchmove', onTouchMove, active);
            area.removeEventListener('touchend', onTouchEnd, active);
            area.removeEventListener('touchcancel', onTouchEnd, active);
            area.removeEventListener('pointerdown', onPointerDown);
            area.removeEventListener('pointermove', onPointerMove);
            area.removeEventListener('pointerup', onPointerUp);
            area.removeEventListener('pointercancel', onPointerUp);
            area.removeEventListener('wheel', onWheel, active);
            area.removeEventListener('gesturestart', onGestureStart, active);
            area.removeEventListener('gesturechange', onGestureChange, active);
            area.removeEventListener('gestureend', onGestureEnd, active);
            window.removeEventListener('resize', onResize);
            // 닫히는 동안(사라지는 움직임) 키운 모습은 그대로 두고, 움직임과 예약만 멈춘다
            stop();
            window.clearTimeout(tapTimer);
            window.clearTimeout(wheelTimer);
            resetRef.current = null;
        };
    }, [enabled, idleTouchAction, areaRef]);

    useEffect(() => {
        resetRef.current?.();
    }, [resetKey]);
}
