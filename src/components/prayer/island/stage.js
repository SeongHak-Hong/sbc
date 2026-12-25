// 기도 섬 · 화면과 3D 를 잇는 곳. three.js 가 딸려 오니 PrayerIsland.jsx 에서 import() 로만 불러요.
// 페이지를 내린 만큼 섬길을 걷게 하고, 섬 이름표를 지붕 위에 붙이고, 종이(편지)가 가리는 만큼 카메라를 비켜 줘요.
// 무엇을 보여 줄지는 PrayerIsland.jsx 가 정하고, 여기서는 섬을 기도 id 로만 알아요.
import { jumpPage } from '../pageHold.js';
import { createWorld } from './world.js';

const TILT = (41 * Math.PI) / 180; // 섬길을 내려다보는 각: 페이지를 1px 내리면 섬길을 얼마나 걷는지 셈할 때 써요
const FAR = { wide: 6.8, tall: 8.4 }; // 이름표가 보이고 섬을 누를 수 있는 거리
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/**
 * els: { root 페이지, host 캔버스 자리, hero 첫 화면, heroText 첫 화면 글, heroGo 그 안의 단추 줄, trail 섬길 길이, closing 마무리 글, tags 이름표 목록, menu 위쪽 도구의 단추들 }
 * 불러오는 동안 페이지를 떠나면(signal) null 을 돌려주고, 3D 를 쓸 수 없는 기기면 오류를 던져요.
 */
export async function mountStage({ els, isles, pet, eve, flowers, reduced, signal, onProgress, onLost, onShape }) {
  const { root, host, hero, heroText, heroGo, trail, closing, tags, menu } = els;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); host.append(canvas);
  let world = null;
  try { world = await createWorld({ canvas, isles, pet, reduced, signal, onProgress, onLost }); } finally { if (!world) canvas.remove(); }
  if (!world) return null;
  world.setTime(eve ? 'eve' : 'day', true); world.setBed(flowers);

  /* ── 스크롤 ↔ 섬길 ── */
  const view = { w: 0, h: 0, base: 0, hero: 0, turn: 0, px: 45, z0: 0, z1: 0, lift: 0 }; // lift: 페이지 끝에서 그림이 화면 위로 밀려 올라간 만큼 (0 이하)
  const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const zAt = (y) => (y <= view.hero ? view.z0 : view.z0 + (y - view.hero) / view.px);
  const yAt = (z) => view.hero + (z - view.z0) * view.px;
  const yNow = () => Math.max(0, window.scrollY - view.base);
  const endOf = (el) => el.getBoundingClientRect().bottom + window.scrollY - view.base;
  // 첫 화면을 다 지나 섬길로 들어서는 자리. 글씨를 크게 써서 첫 화면이 길어졌으면 그만큼 더 내려간 뒤에
  const setHero = () => { const h = window.innerHeight; const k = view.w / view.h >= 1.1 ? .9 : .92; view.hero = Math.max(h * k, hero.offsetHeight - h * (1 - k)); };
  const setTurn = () => { view.turn = Math.max(view.hero * .5, endOf(heroText) - 4); }; // 위쪽 도구가 바뀌는 자리: 첫 화면 글이 다 지나간 뒤
  const at = (id) => world.node.findIndex((n) => n.id === id);
  const far = () => (world.L.wide ? FAR.wide : FAR.tall);

  function onScroll() {
    if (!view.w || !host.clientWidth) return; const y = yNow(); const where = y < view.turn ? 'hero' : 'trail'; if (root.dataset.at !== where) root.dataset.at = where;
    view.lift = Math.min(0, host.getBoundingClientRect().top); world.scroll(Math.min(1, y / view.hero), Math.min(view.z1, zAt(y)));
  }
  // 끝까지 내렸을 때 섬길의 마지막 디딤돌이 마무리 글 바로 위에 오도록 페이지 길이를 맞춰요
  function fitPath() {
    const { wide } = world.L; view.z0 = world.isleZ(0) - (wide ? 1.2 : 1.7);
    const end = closing.offsetHeight; const room = view.h - end - (wide ? 92 : 96); /* 디딤돌은 글보다 조금 빨리 움직여서, 올라오는 동안에도 겹치지 않을 만큼 띄워요 */ view.z1 = world.L.zEnd + (wide ? 4.2 : 5.4) - (room - view.h * (wide ? .53 : .54)) / view.px;
    trail.style.height = `${Math.max(0, Math.round(yAt(view.z1) + view.h - hero.offsetHeight - end))}px`;
  }
  function layout(force) {
    const w = host.clientWidth; const h = host.clientHeight; if (!w || !h || (force !== true && w === view.w && h === view.h)) return; // 목록을 보는 동안에는 숨어 있어 크기가 없어요
    const wide = w / h >= 1.1; root.dataset.wide = wide ? '1' : '0'; view.w = w; view.h = h; view.base = hero.getBoundingClientRect().top + window.scrollY;
    // 섬이 들어갈 자리가 시작되는 높이: 휴대폰은 첫 화면 단추 아래 (나중에 오는 '기도 N번' 글은 세지 않아요. 세면 글이 언제 오느냐에 따라 섬 자리가 달라져요), 넓은 화면은 머리말 아래
    world.resize(w, h, wide ? 4 * rem() : endOf(heroGo));
    setHero(); setTurn(); view.px = (w / world.L.W) * Math.sin(TILT);
    fitPath(); syncTags(); onScroll(); onShape?.({ wide, low: world.L.low, w, h });
  }

  /* ── 이름표를 매 프레임 섬 지붕 위에 붙여요. 멀거나 위쪽 도구에 닿으면 통째로 숨겨요 (흐릿하게 걸쳐 남지 않게) ── */
  let list = []; const meTag = tags.querySelector('[data-me]'); const helloTag = tags.querySelector('[data-hello]'); let hello = null; let helloT = 0;
  function syncTags() { list = [...tags.querySelectorAll('[data-isle]')].map((el) => { const b = el.firstElementChild; return { el, id: el.dataset.isle, w: b.offsetWidth, h: b.offsetHeight, hint: Boolean(b.querySelector('[data-hint]')), on: null }; }); }
  const mouse = matchMedia('(hover: hover) and (pointer: fine)'); // 마우스 화면에서는 위쪽 도구가 늘 제자리에 있다 (Island.module.css .hud)
  function pin() {
    if (world.mode !== 'walk' && root.dataset.scene === '1') return; const { node, project, me, L } = world;
    // 오른쪽 위에 세운 그림 단추 곁에서는 이름표가 왼쪽으로 비켜서요 (한 줄일 때는 폭이 0). 단추 아래로 내려오면서 천천히 제자리로 돌아가요
    const box = menu.getBoundingClientRect(); const side = box.width ? view.w - box.left : 0; const below = box.bottom - view.lift; const edge = (y) => view.w - side * (1 - smooth((y - below) / 170));
    const top = (root.dataset.head === '0' && !mouse.matches ? 60 : 116) - view.lift; const away = far();
    list.forEach((t) => {
      const n = node.find((q) => q.id === t.id); if (!n) return; const q = project(n.top.x, n.top.y + .12, n.top.z); const half = t.w / 2; const x = Math.min(edge(q.y - t.h) - half - 10, Math.max(half + 10, q.x));
      const room = q.y - t.h - top; if (t.hint || L.low) q.y += Math.min(Math.max(46, t.h / 2), Math.max(0, 17 - room)); // 누르는 법을 적은 첫 이름표는 키가 크고, 눕힌 휴대폰은 화면이 낮아요. 위쪽 도구에 닿으면 지붕 위로 조금 내려앉아요
      const on = -q.d < away && q.y - t.h - top > 16 && q.y < view.h + t.h + 20; if (on !== t.on) { t.on = on; t.el.toggleAttribute('data-on', on); } if (q.y < -200 || q.y > view.h + 300) return;
      t.el.style.transform = `translate3d(${x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0)`; t.el.style.setProperty('--tail', `${Math.max(-half + 22, Math.min(half - 22, q.x - x)).toFixed(0)}px`);
    });
    const m = project(me.pos.x, me.pos.y + world.petTop, me.pos.z); meTag.style.transform = `translate3d(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px, 0)`; meTag.toggleAttribute('data-off', !L.wide && root.dataset.at === 'trail' && m.y - 30 < top);
    if (hello) { const q = project(hello.x, hello.y + .80, hello.z); if (Math.abs(q.d) > 8.4) helloTag.removeAttribute('data-on'); helloTag.style.transform = `translate3d(${Math.min(view.w - 70, Math.max(70, q.x)).toFixed(1)}px, ${q.y.toFixed(1)}px, 0)`; }
  }
  // 키보드로 이름표를 옮겨 다니면 그 섬으로 걸어가요
  const onFocus = (e) => { const el = e.target.closest?.('[data-isle]'); if (el && e.target.matches(':focus-visible') && world.mode === 'walk') goIsle(el.dataset.isle, true); };

  /* ── 자리로 가기 ── */
  function goIsle(id, smooth) {
    const i = Math.max(0, at(id)); const y = yAt(world.isleZ(i)) + view.base;
    if (smooth && !reduced && window.lenis) { window.lenis.resize(); window.lenis.scrollTo(y, { force: true, duration: 1.5 }); return; }
    jumpPage(y); onScroll();
  }
  const toTop = () => { jumpPage(view.base); onScroll(); };
  // 페이지 끝에서는 그림이 푸터에 밀려 올라가 있어요. 섬 앞으로 가는 동안 다시 화면에 꽉 차게 내려 줘요
  function fill() {
    if (view.lift >= 0) return; const y = window.scrollY + view.lift;
    if (!reduced && window.lenis) window.lenis.scrollTo(y, { force: true, duration: .8 }); else { jumpPage(y); onScroll(); }
  }

  /* ── 섬 바꿔 끼우기: 장면이 펼쳐지는 동안에는 기다렸다가 해요 ── */
  let playing = 0; let waiting = null;
  function apply(next) {
    const same = next.length === world.node.length && next.every((p, i) => world.node[i].id === p.id);
    if (playing || (!same && world.mode !== 'walk')) { waiting = next; return; } waiting = null;
    if (same) { world.setIsles(next); return; }
    // 섬이 늘거나 줄어도 보고 있던 섬 앞에 그대로 있게 해요
    const y = yNow(); const z = zAt(y); const near = y > view.hero * .6 ? world.node.reduce((a, n) => (!a || Math.abs(world.isleZ(n.i) - z) < Math.abs(world.isleZ(a.i) - z) ? n : a), null) : null; const from = near?.i ?? 0;
    world.setIsles(next); syncTags(); if (!view.w || !host.clientWidth) return; /* 목록을 보는 동안에는 잴 수 없으니, 돌아올 때(setActive) 다시 맞춰요 */ fitPath(); const to = near ? at(near.id) : -1;
    if (to >= 0 && to !== from) jumpPage(view.base + y + yAt(world.isleZ(to)) - yAt(world.isleZ(from))); onScroll();
  }
  const flush = () => { if (waiting) apply(waiting); };
  const run = async (scene) => { playing += 1; try { return await scene(); } finally { playing -= 1; flush(); } };

  /* ── 보일 때만 그리기 ── */
  let active = true; let inView = true; const wake = () => { if (active && inView && view.w) world.start(); else world.stop(); }; // 목록을 먼저 열어 둔 채로 받았으면, 섬길이 보여서 크기를 잰 뒤부터
  const seen = new IntersectionObserver(([e]) => { inView = e.isIntersecting; wake(); }); seen.observe(host);
  const grown = new ResizeObserver(() => { if (view.w && host.clientWidth) { setHero(); setTurn(); fitPath(); onScroll(); } }); [closing, heroText, hero].forEach((el) => grown.observe(el));
  let gone = false; const off = world.onFrame(pin); layout(); wake(); document.fonts?.ready.then(() => { if (!gone) layout(true); });
  const onResize = () => layout(); window.addEventListener('resize', onResize); window.addEventListener('scroll', onScroll, { passive: true }); tags.addEventListener('focusin', onFocus);

  return {
    setIsles: apply, syncTags, goIsle, toTop, layout,
    setActive(v) { active = v; if (v) layout(true); wake(); },
    setPet: (name) => world.setPet(name), setBed: (n) => { if (!playing) world.setBed(n); },
    /** 종이가 화면을 얼마나 가리는지 재서 카메라에 알려 줘요 (넓은 화면의 편지는 옆에 있어 가리지 않아요) */
    free(paper, key) {
      const { wide, low } = world.L; const side = wide && (key !== 'bridge' || low); const head = root.dataset.head === '0' && view.lift >= 0 ? 0 : 4 * rem(); /* 올려 보면 머리말이 다시 나와요 */ const under = Math.max(0, view.h - window.innerHeight); // 주소창에 가려진 만큼
      world.setFree(key, low ? 44 : key === 'bell' ? 72 : side ? 60 : head + (view.w < 768 ? 24 : 40), low ? 14 : side ? 60 : paper.offsetHeight + (wide ? 40 : 0) + under);
    },
    openIsle: (id) => { fill(); return world.openIsle(at(id)); },
    closeIsle: () => { const p = world.closeIsle(); flush(); return p; },
    visit: (id) => world.visit(at(id)),
    layOne: (id, hooks) => run(() => world.layOne(at(id), hooks)),
    rejoice: (id) => run(() => world.rejoice(at(id))),
    rise: (id) => run(() => { goIsle(id); return world.rise(at(id)); }),
    ring: (hook) => run(() => world.ring(hook)),
    bloom: (hook) => run(() => { toTop(); return world.bloomOne(hook); }),
    addGift: (id, kind) => world.addGift(at(id), kind),
    has: (id) => at(id) >= 0,
    focusTag: (id) => list.find((t) => t.id === id)?.el.firstElementChild.focus({ preventScroll: true }),
    /** 화면을 누른 자리에 무엇이 있는지: 광장의 이웃 · 꽃밭 · 내 동물 · 섬 */
    tap(x, y) {
      const r = host.getBoundingClientRect(); const px = x - r.left; const py = y - r.top; const pal = world.greet(px, py); if (pal) return { pal };
      if (world.atBed(px, py)) return { bed: true }; const q = world.hit(px, py, far()); if (q.me) return { me: true };
      return q.isle >= 0 && yNow() > view.hero * .35 ? { isle: world.node[q.isle].id } : {};
    },
    /** 광장의 이웃이 머리 위로 인사를 건네요 */
    hello(pal, text) { hello = pal; helloTag.firstElementChild.textContent = text; helloTag.setAttribute('data-on', ''); clearTimeout(helloT); helloT = setTimeout(() => helloTag.removeAttribute('data-on'), 1500); },
    destroy() {
      gone = true; clearTimeout(helloT); off(); seen.disconnect(); grown.disconnect(); window.removeEventListener('resize', onResize); window.removeEventListener('scroll', onScroll); tags.removeEventListener('focusin', onFocus);
      world.dispose(); canvas.remove(); trail.style.height = ''; delete root.dataset.at; delete root.dataset.wide;
    },
    world, view,
  };
}
