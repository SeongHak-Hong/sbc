// 기도 섬 · 화면 동작 (2026-12-23 시안)
// 주소 뒤에 붙여 볼 수 있는 것: ?perf=1 (초당 화면 수), ?time=eve (저녁), ?view=list (목록), ?pet=lamb (내 동물)
import { PRAYERS, TODAY, GARDEN, GOAL, VERSE, TUESDAY, PET_NAMES, GIFTS, HELLO } from './data.js';
import { soundOn, setSound, hush, play, buzz } from './sound.js';

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
if (window.self !== window.top) root.classList.add('framed'); // 시안 판 안에서는 휴대폰처럼 스크롤 막대를 숨겨요
const BRIDGE = 12;
const THANKS = '감사 편지가 왔어요';
const whoOf = (p) => (p.mine ? '내 기도' : p.name || '익명');
const petSrc = (k) => `./models/pets/${k}.webp`;
const PAW = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="12" cy="16.2" rx="5.1" ry="4.3"/><ellipse cx="5.2" cy="10.9" rx="2" ry="2.6" transform="rotate(-18 5.2 10.9)"/><ellipse cx="9.6" cy="7.2" rx="2.05" ry="2.75" transform="rotate(-6 9.6 7.2)"/><ellipse cx="14.4" cy="7.2" rx="2.05" ry="2.75" transform="rotate(6 14.4 7.2)"/><ellipse cx="18.8" cy="10.9" rx="2" ry="2.6" transform="rotate(18 18.8 10.9)"/></svg>';
// 기도가 응답됐는지는 하나님과 부탁한 분만 아세요. 그래서 화면은 '함께 기도했다'까지만 말하고, 소식은 부탁한 분이 직접 보낸 편지(thanks)로만 전해요
const metaOf = (p) => { if (p.thanks) return THANKS; if (p.count > BRIDGE) return `${p.count}명이 함께 기도해요`; if (p.count === BRIDGE) return '다리가 이어졌어요'; return `다리 ${p.count}칸`; };
const barOf = (p) => (p.thanks || p.count >= BRIDGE ? '' : `<span class="bar" aria-hidden="true">${Array.from({ length: BRIDGE }, (_, i) => `<i${i < p.count ? ' class="on"' : ''}></i>`).join('')}</span>`);
const labelOf = (p) => (p.mine ? '내 기도. ' : '') + (p.thanks ? `${p.title}. ${THANKS}` : `${p.title}. 다리 12칸 중 ${Math.min(p.count, BRIDGE)}칸`);
const card = (p) => `${p.mine ? '<span class="tagMine">내 기도</span>' : ''}<span class="tagTitle">${p.title}</span>${p.thanks ? `<span class="tagMeta joy">${THANKS}</span>` : p.count >= BRIDGE ? `<span class="tagMeta">${metaOf(p)}</span>` : barOf(p)}<span class="tagPaw">${PAW}</span>`;

const did = new Set();   // 오늘 기도한 섬
let pet = PET_NAMES[query.get('pet')] ? query.get('pet') : 'lamb';
let world = null; let open = null; let cur = -1; let busy = false; let rang = false; let listMode = false; let lastFocus = null;
const say = (t) => { $('live').textContent = ''; requestAnimationFrame(() => { $('live').textContent = t; }); };
// 아래에서 잠깐 올라오는 알림 (시안에서 아직 열리지 않는 단추)
let toastT = 0; const toast = (...t) => { const el = $('toast'); el.innerHTML = t.map((s) => `<span>${s}</span>`).join(' '); el.classList.add('on'); say(t.join(' ')); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); };

/* ── 이름표 ── */
const tags = $('tags');
tags.innerHTML = PRAYERS.map((p, i) => `<li class="tag hid" data-i="${i}"><button type="button" class="tagBtn" data-i="${i}" aria-label="${labelOf(p)}">${card(p)}</button></li>`).join('') + '<li class="meTag" id="meTag" aria-hidden="true"><span>나</span></li><li class="meTag hello" id="hello" aria-hidden="true"><span></span></li>';
const tagEl = [...tags.querySelectorAll('.tag')]; const meTag = $('meTag');
const refresh = (i) => { const p = PRAYERS[i]; const b = tagEl[i].firstElementChild; b.innerHTML = card(p); b.setAttribute('aria-label', labelOf(p) + (did.has(i) ? '. 오늘 기도했어요' : '')); tagEl[i].classList.toggle('did', did.has(i)); measure(i); drawList(); };

/* ── 오늘 걸은 섬 ── */
$('paws').innerHTML = PAW.repeat(GOAL);
const drawToday = () => { [...$('paws').children].forEach((s, i) => s.classList.toggle('on', i < did.size)); $('pawsText').textContent = `오늘 걸은 섬 ${did.size}곳. 내 동물은 ${PET_NAMES[pet]}. 누르면 동물을 바꿀 수 있어요.`; $('todayPet').src = petSrc(`${pet}-face`); };
$('plaza').textContent = `오늘 ${['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][TODAY]} 명이 먼저 다녀갔어요`;
$('tuesday').innerHTML = TUESDAY.map((s) => `<span>${s}</span>`).join(' '); [['verseText', VERSE.text], ['verseFrom', VERSE.from], ['bellVerse', VERSE.text], ['bellFrom', VERSE.from]].forEach(([k, v]) => { $(k).textContent = v; });

/* ── 스크롤 ↔ 섬길 ── */
const view = { w: 0, h: 0, hero: 0, turn: 0, px: 45, z0: 0, z1: 0 };
const zAt = (y) => (y <= view.hero ? view.z0 : view.z0 + (y - view.hero) / view.px);
const yAt = (z) => view.hero + (z - view.z0) * view.px;
const size = []; const measure = (i) => { const b = tagEl[i].firstElementChild; size[i] = [b.offsetWidth, b.offsetHeight]; };
function onScroll() { if (!world || !view.w) return; const y = Math.max(0, window.scrollY); root.dataset.moved = y > 12 ? '1' : '0'; root.dataset.at = y < view.turn ? 'hero' : 'trail'; world.scroll(Math.min(1, y / view.hero), Math.min(view.z1, zAt(y))); }
const textEnd = () => $('hero').querySelector('.heroText').getBoundingClientRect().bottom + window.scrollY;
// 섬이 들어갈 자리가 시작되는 높이: 휴대폰은 첫 화면 단추 아래, 넓은 화면은 머리말 아래
const heroTop = () => (root.dataset.wide === '1' ? $('header').offsetHeight : textEnd());
function layout() {
  const c = $('stage'); const w = root.clientWidth; const h = c.clientHeight; if (!world || !w || !h || (w === view.w && h === view.h)) return; const first = !view.w; view.w = w; view.h = h; // 숨겨진 채 열리면 보일 때까지 기다려요
  const wide = w / h >= 1.1; root.dataset.wide = wide ? '1' : '0'; world.resize(w, h, heroTop()); view.hero = window.innerHeight * (wide ? .9 : .92); view.turn = Math.max(view.hero * .5, textEnd() - $('hud').offsetTop + 8); /* 위쪽 도구는 첫 화면 글이 다 지나간 뒤에 나와요 */ view.px = (w / world.L.W) * Math.sin(41 * Math.PI / 180);
  view.z0 = world.isleZ(0) - (wide ? 1.2 : 1.7);
  // 끝까지 내렸을 때 섬길의 마지막 디딤돌이 마무리 글 바로 위에 오도록 페이지 길이를 맞춰요
  const room = view.h - $('closing').offsetHeight - (wide ? 44 : 46); view.z1 = world.L.zEnd + (wide ? 4.2 : 5.4) - (room - view.h * (wide ? .53 : .54)) / view.px;
  $('trail').style.height = `${Math.max(0, yAt(view.z1) + view.h - $('hero').offsetHeight - $('closing').offsetHeight)}px`; tagEl.forEach((_, i) => measure(i)); onScroll(); if (first && !listMode) world.start();
}
const goIsle = (i, smooth) => window.scrollTo({ top: yAt(world.isleZ(i)), behavior: smooth && !reduced ? 'smooth' : 'auto' });

let hello = null; let helloT = 0; let helloN = 0;
function greet(c) { hello = c; const el = $('hello'); el.firstElementChild.textContent = HELLO[helloN++ % HELLO.length]; el.classList.add('on'); play.step(); buzz(8); clearTimeout(helloT); helloT = setTimeout(() => { el.classList.remove('on'); }, 1500); }
/* 이름표를 매 프레임 섬 지붕 위에 붙여요. 멀거나 위쪽 도구에 닿으면 통째로 숨겨요 (흐릿하게 걸쳐 남지 않게) */
const shown = [];
function pinTags() {
  const { node, project, me, L } = world; const top = 116; const walking = world.mode === 'walk';
  if (!walking && open) return;
  node.forEach((n, i) => {
    const q = project(n.top.x, n.top.y + .12, n.top.z); const el = tagEl[i]; const [w, h] = size[i]; const half = w / 2; const x = Math.min(view.w - half - 10, Math.max(half + 10, q.x));
    const on = -q.d < (L.wide ? 6.8 : 8.4) && q.y - h - top > 16 && q.y < view.h + h + 20; if (on !== shown[i]) { shown[i] = on; el.classList.toggle('hid', !on); } if (q.y < -200 || q.y > view.h + 300) return;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0)`; el.style.setProperty('--tail', `${Math.max(-half + 22, Math.min(half - 22, q.x - x)).toFixed(0)}px`);
  });
  const m = project(me.pos.x, me.pos.y + world.petTop, me.pos.z); meTag.style.transform = `translate3d(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px, 0)`; 
  if (hello) { const q = project(hello.x, hello.y + .80, hello.z); if (Math.abs(q.d) > 7) $('hello').classList.remove('on'); $('hello').style.transform = `translate3d(${Math.min(view.w - 70, Math.max(70, q.x)).toFixed(1)}px, ${q.y.toFixed(1)}px, 0)`; }
}

/* ── 종이 열고 닫기 ── */
const sheets = ['letter', 'done', 'bell', 'pets'].map($);
const scene = (v) => { root.classList.toggle('inScene', v); tags.classList.toggle('off', v); $('hud').classList.toggle('off', v); };
function show(el) { sheets.forEach((s) => { if (s !== el) s.classList.remove('open'); }); el.hidden = false; el.getBoundingClientRect(); el.classList.add('open'); open = el; root.classList.add('locked'); if (el.id !== 'pets') root.classList.add('inScene'); tags.classList.add('off'); $('hud').classList.add('off'); hush(el.id === 'letter'); el.querySelector('[tabindex="-1"]')?.focus({ preventScroll: true }); }
// 종이가 화면을 얼마나 가리는지 재서 3D 카메라에 알려 줘요 (넓은 화면의 편지는 옆에 있어 가리지 않아요)
function measureSheet(el, key) { if (!world) return; el.hidden = false; const h = el.firstElementChild.offsetHeight; const { wide, low } = world.L; const side = wide && (key !== 'bridge' || low); world.setFree(key, low ? 44 : key === 'bell' ? 72 : side ? 60 : view.w < 768 ? 24 : 40, low ? 14 : side ? 60 : h + (wide ? 40 : 0)); }
function hide() { sheets.forEach((s) => s.classList.remove('open')); open = null; hush(false); root.classList.remove('locked', 'bedScene'); scene(false); }

function fillLetter(i) {
  const p = PRAYERS[i]; $('letterWho').textContent = `${whoOf(p)} · ${p.thanks ? p.done : p.date}`; $('letterTitle').textContent = p.title; const b = $('letterBody'); b.querySelectorAll('.note, .old').forEach((e) => e.remove()); $('letterText').hidden = !!p.thanks; $('letterText').textContent = p.text;
  if (p.thanks) { b.insertAdjacentHTML('beforeend', '<p class="note"></p><p class="old"></p>'); b.querySelector('.note').textContent = p.note; b.querySelector('.old').textContent = `부탁했던 기도: ${p.text}`; }
  b.scrollTop = 0; const pray = $('pray'); const done = did.has(i) || p.joyed; pray.disabled = !!done; pray.textContent = p.thanks ? (done ? '함께 기뻐했어요' : '함께 기뻐해요') : done ? '오늘 기도했어요' : '기도했어요'; $('letterHint').textContent = p.thanks ? '' : done ? '내일 다시 와서 한 칸 더 놓을 수 있어요.' : '천천히 읽고, 기도한 다음 눌러 주세요.';
}
function openLetter(i, from) { if (busy) return; cur = i; lastFocus = from || null; fillLetter(i); if (world && !listMode) { measureSheet($('letter'), 'letter'); scene(true); world.openIsle(i); setTimeout(() => { if (cur === i) show($('letter')); }, reduced ? 0 : 420); } else show($('letter')); }
async function close() {
  if (busy) return; const was = open; hide(); if (was?.id === 'pets') { lastFocus?.focus?.({ preventScroll: true }); return; } if (!world || listMode) { lastFocus?.focus?.({ preventScroll: true }); return; }
  if (was?.id === 'bell') { window.scrollTo(0, 0); onScroll(); } else if (cur >= 0) { goIsle(cur); onScroll(); } const i = cur; cur = -1; await world.closeIsle(); if (was?.id !== 'bell' && i >= 0) tagEl[i].firstElementChild.focus({ preventScroll: true });
}

function drawGifts(i) { const p = PRAYERS[i]; const g = $('gifts'); if (p.gave) { g.innerHTML = ''; return; } g.innerHTML = '<p class="giftAsk">문 앞에 선물도 두고 갈까요?</p>' + GIFTS.map((x) => `<button type="button" class="gift" data-gift="${x.kind}"><img src="${petSrc(`gift-${x.kind}`)}" width="60" height="60" alt=""><span>${x.say}</span></button>`).join(''); }
// 문장 단위로만 줄이 바뀌게
const lines = (t) => { $('doneText').innerHTML = t.split(/(?<=\.) /).map((s) => `<span>${s}</span>`).join(' '); };
async function pray() {
  const i = cur; const p = PRAYERS[i]; if (i < 0 || busy || did.has(i)) return; busy = true; buzz(10); $('done').classList.remove('solo');
  if (p.thanks) { p.joyed = true; $('doneTitle').textContent = '함께 기뻐해 주셔서 고마워요'; lines(`${p.count}명이 함께 기도한 섬이에요.`); $('gifts').innerHTML = ''; if (world && !listMode) { measureSheet($('done'), 'bridge'); hide(); scene(true); play.bloom(); await world.rejoice(i); } busy = false; show($('done')); return; }
  did.add(i); p.count += 1; const left = BRIDGE - p.count; let a; let b;
  if (left < 0) { a = '다리 옆에 꽃이 피었어요'; b = `벌써 ${p.count}명이 함께 기도하고 있어요.`; } else if (left === 0) { a = '다리가 집까지 이어졌어요'; b = '열두 번의 기도가 모였어요. 응답은 하나님께 맡기고, 계속 함께 기도해요.'; } else { a = '다리가 한 칸 놓였어요'; b = `이제 ${p.count}칸이에요. ${left}칸 더 놓이면 집까지 이어져요.`; }
  $('doneTitle').textContent = a; lines(b); drawGifts(i);
  if (world && !listMode) { measureSheet($('done'), 'bridge'); sheets.forEach((s) => s.classList.remove('open')); await world.layOne(i, { land: () => { play.plank(); buzz(16); }, step: () => play.step(), light: () => play.light() }); }
  refresh(i); drawToday(); say(`${a}. ${b}`); busy = false; show($('done'));
}
async function next() {
  if (busy) return; if (!rang && did.size >= GOAL && world && !listMode) { rang = true; busy = true; measureSheet($('bell'), 'bell'); hide(); scene(true); await world.ring(() => { play.bell(); buzz(30); }); await new Promise((ok) => setTimeout(ok, reduced ? 200 : 1300)); busy = false; show($('bell')); return; }
  const n = PRAYERS.length; let k = -1; for (let j = 1; j <= n; j++) { const q = (cur + j) % n; if (!did.has(q) && !PRAYERS[q].joyed) { k = q; break; } } if (k < 0) { close(); return; }
  sheets.forEach((s) => s.classList.remove('open')); cur = k; fillLetter(k); if (world && !listMode) { measureSheet($('letter'), 'letter'); goIsle(k); world.openIsle(k); setTimeout(() => { if (cur === k) show($('letter')); }, reduced ? 0 : 640); } else show($('letter'));
}

/* ── 내 동물 ── */
$('petGrid').innerHTML = Object.entries(PET_NAMES).map(([k, v]) => `<button type="button" class="petBtn" data-pet="${k}"><img src="${petSrc(k)}" width="84" height="84" alt="" loading="lazy"><span>${v}</span></button>`).join('');
const drawPets = () => document.querySelectorAll('.petBtn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pet === pet)));
const openPets = () => { lastFocus = $('today'); drawPets(); show($('pets')); };
const choosePet = (k) => { pet = k; world?.setPet(k); drawPets(); drawToday(); play.step(); };

/* ── 목록 ── */
const drawList = () => { $('listCards').innerHTML = PRAYERS.map((p, i) => `<li><button type="button" class="listCard${did.has(i) ? ' did' : ''}" data-i="${i}" aria-label="${labelOf(p)}${did.has(i) ? '. 오늘 기도했어요' : ''}"><span class="tagTitle">${p.title}</span><span class="tagPaw">${PAW}</span>${p.thanks ? `<span class="tagMeta joy">${THANKS}</span>` : `<span class="tagMeta">${whoOf(p)} · ${metaOf(p)}</span>${barOf(p)}`}</button></li>`).join(''); };
function setList(v) { listMode = v; root.dataset.view = v ? 'list' : 'isle'; $('listView').hidden = !v; $('viewList').textContent = v ? '섬으로' : '목록'; $('viewList').setAttribute('aria-pressed', String(v)); root.classList.toggle('locked', v); tags.classList.toggle('off', v); if (v) world?.stop(); else world?.start(); }

/* ── 누르기 ── */
document.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act; const isle = e.target.closest('.tagBtn, .listCard');
  if (act === 'close') close(); else if (act === 'next') next(); else if (act === 'walk') { if (world) goIsle(0, true); } else if (act === 'ask') toast('시안이라 아직 열리지 않아요.', '부탁하기 화면은 지금 것을 그대로 쓸 거예요.');
  else if (isle) openLetter(Number(isle.dataset.i), isle); else if (e.target.closest('#pray')) pray(); else if (e.target.closest('#today')) openPets(); else if (e.target.closest('.petBtn')) { choosePet(e.target.closest('.petBtn').dataset.pet); setTimeout(close, reduced ? 0 : 260); }
  else if (e.target.closest('.gift')) { const g = e.target.closest('.gift').dataset.gift; const p = PRAYERS[cur]; p.gave = g; const x = GIFTS.find((q) => q.kind === g); if (world && !listMode) world.addGift(cur, g); play.bloom(); buzz(10); $('gifts').innerHTML = `<p class="giftDone">문 앞에 ${x.name} 놓았어요. ‘${x.say}’</p>`; }
  else if (e.target.closest('#sound')) { const song = setSound(!soundOn()); if (song) toast(`찬송가 ‘${song}’`, '곡조가 흘러요.'); drawSound(); play.step(); } else if (e.target.closest('#viewList')) setList(!listMode);
  else if (world && !listMode && !busy && (e.target === $('stage') || e.target === document.body || e.target === root || e.target.closest('main'))) {
    if (open) { if (open.id !== 'done') close(); return; } const pal = world.greet(e.clientX, e.clientY); if (pal) { greet(pal); return; } if (world.atBed(e.clientX, e.clientY)) { play.bloom(); buzz(8); toast('끝난 기도가 꽃으로 남은 꽃밭이에요.', '기도 하나에 한 송이씩 피어요.'); return; } const r = world.hit(e.clientX, e.clientY); if (r.me) openPets(); else if (r.isle >= 0 && window.scrollY > view.hero * .35) openLetter(r.isle);
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) close(); });
tags.addEventListener('focusin', (e) => { const b = e.target.closest('.tagBtn'); if (b && b.matches(':focus-visible') && world?.mode === 'walk') goIsle(Number(b.dataset.i), true); });
const drawSound = () => { const v = soundOn(); $('sound').setAttribute('aria-pressed', String(v)); $('sound').setAttribute('aria-label', v ? '찬양과 소리 끄기' : '찬양과 소리 켜기'); $('sound').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5z"/>${v ? '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>' : '<path d="M16 9.8l4.4 4.4M20.4 9.8L16 14.2"/>'}</svg>`; };

/* ── 시작 ── */
drawToday(); drawSound(); drawList(); drawPets();
const setTime = (t) => { root.dataset.time = t; world?.setTime(t); };
(async () => {
  try {
    const { createWorld } = await import('./world.js');
    world = await createWorld({ canvas: $('stage'), isles: PRAYERS, pet, reduced });
  } catch (err) { console.error(err); $('loading').classList.add('gone'); setList(true); $('viewList').hidden = true; return; }
  world.setCrowd(TODAY); world.setBed(GARDEN); if (query.get('time') === 'eve') { root.dataset.time = 'eve'; world.setTime('eve', true); } layout(); window.addEventListener('resize', layout); window.addEventListener('scroll', onScroll, { passive: true }); world.onFrame(pinTags); document.fonts?.ready.then(() => { tagEl.forEach((_, i) => measure(i)); world.heroAt(heroTop()); });
  if (query.get('perf')) { const p = $('perf'); p.hidden = false; setInterval(() => { p.textContent = `${world.stat.fps}fps · ${world.stat.calls} · ${(world.stat.tris / 1000).toFixed(0)}k · q${world.quality}`; }, 500); }
  requestAnimationFrame(() => requestAnimationFrame(() => { $('loading').classList.add('gone'); if (query.get('view') === 'list') setList(true); }));
  window.__island = { world, openLetter, pray, next, close, goIsle, setTime, setList, did, PRAYERS, view };
})();
// 시안 판의 단추에서 오는 부탁
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || !world || busy) return; const { type, v } = e.data || {};
  if (type === 'time') setTime(v); else if (type === 'pet') choosePet(v);
  else if (type === 'go') { if (open) hide(); if (v === 'top') { cur = -1; window.scrollTo({ top: 0, behavior: 'smooth' }); world.closeIsle(); } else if (v === 'letter') { goIsle(0); openLetter(0); } else if (v === 'finish') { const i = PRAYERS.findIndex((p) => p.count === BRIDGE - 1); if (i >= 0) { goIsle(i); openLetter(i); } } else if (v === 'bell') { while (did.size < GOAL) did.add(PRAYERS.findIndex((p, i) => !did.has(i) && !p.thanks)); PRAYERS.forEach((_, i) => refresh(i)); drawToday(); rang = false; cur = 0; next(); } else if (v === 'flower') { cur = -1; busy = true; scene(true); root.classList.add('bedScene'); window.scrollTo(0, 0); onScroll(); $('doneTitle').textContent = '꽃밭에 꽃이 한 송이 피었어요'; lines('기도 기간이 끝난 섬은 길에서 내려가요. 함께한 기도는 이렇게 꽃으로 남아요.'); $('gifts').innerHTML = ''; $('done').classList.add('solo'); measureSheet($('done'), 'bridge'); world.bloomOne(() => { play.bloom(); buzz(10); }).then(() => { busy = false; show($('done')); }); } else if (v === 'rise') { const i = PRAYERS.findIndex((p) => p.mine); busy = true; PRAYERS[i].count = 1; did.delete(i); world.fresh(i); refresh(i); drawToday(); scene(true); goIsle(i); cur = i; $('doneTitle').textContent = '새 섬이 떠올랐어요'; lines('중보기도팀이 첫 칸을 놓았어요. 이제 이웃들이 한 칸씩 이어 갈 거예요.'); $('gifts').innerHTML = ''; measureSheet($('done'), 'bridge'); world.rise(i).then(() => { busy = false; show($('done')); }); } }
});
