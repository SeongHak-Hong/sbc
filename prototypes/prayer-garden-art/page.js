// 기도 정원 · 그림 시안 화면 (2026-12-16)
// 주소 뒤에 ?bg=white 를 붙이면 흰 바탕, ?tulips=off 를 붙이면 앞쪽 꽃 덤불을 뺀 모습이에요.
// ?open=sheet 를 붙이면 화분을 누를 때 손에 든 편지 대신 예전 아래 시트가 열려요 (2026-12-22).
(() => {
  const root = document.documentElement;
  const query = new URLSearchParams(location.search);
  if (query.get('bg') === 'white') root.dataset.bg = 'white';
  if (query.get('tulips') === 'off') root.dataset.tulips = 'off';
  let openMode = query.get('open') === 'sheet' ? 'sheet' : 'letters';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const ART = '../../src/assets/prayer/shintanjin-baptist-church-prayer-garden-';
  const STAGE_FILES = ['0-seed', '1-sprout', '2-seedling', '3-leafy', '4-bud', '5-bloom'];
  const plantSrc = (stage) => `${ART}plant-${STAGE_FILES[stage]}.webp`;
  // src/lib/prayers.js 의 stageOf 와 같은 기준: 0 씨앗 · 1 새싹(1~2) · 2 잎(3~5) · 3 무성(6~11) · 4 꽃봉오리(12~) · 5 꽃(응답)
  const stageOf = (p) => (p.answered ? 5 : p.count >= 12 ? 4 : p.count >= 6 ? 3 : p.count >= 3 ? 2 : p.count >= 1 ? 1 : 0);
  const whoOf = (p) => (p.mine ? '내 기도' : p.name || '익명');
  // 카드는 폭이 좁아서 한 줄로 짧게, 시트에서는 누가 부탁했는지도
  const metaOf = (p) => (p.answered ? '응답됐어요' : `${whoOf(p)} · 물 ${p.count}번`);
  const sheetMetaOf = (p) => (p.answered ? `${whoOf(p)} · 응답됐어요` : metaOf(p));

  // 물을 적게 받은 기도부터 (지금 페이지와 같은 순서)
  const OPEN = [
    { id: 'a', title: '남편 건강 검진 결과가 좋도록', text: '남편이 건강 검진에서 다시 검사를 받으라는 말을 들었어요. 결과가 좋게 나오도록 기도해 주세요.', count: 0 },
    { id: 'b', title: '오래 다투던 동생과 화해하도록', text: '몇 년째 연락하지 않던 동생과 이번 겨울에는 마음을 열고 만나고 싶어요. 용기를 주시도록 기도해 주세요.', name: '한 집사', count: 1 },
    { id: 'c', title: '오랜 불면이 나아지도록', text: '몇 달째 밤에 잠을 잘 못 자요. 몸과 마음이 쉬고, 다시 푹 잘 수 있도록 기도해 주세요.', count: 2 },
    { id: 'd', title: '고3 아들이 진로를 잘 정하도록', text: '수능을 마친 아들이 어느 학과로 갈지 고민하고 있어요. 하고 싶은 일을 찾고 마음에 확신을 얻도록 기도해 주세요.', mine: true, count: 3 },
    { id: 'e', title: '조카가 자격증 시험을 잘 치르도록', text: '조카가 다음 주에 자격증 시험을 봐요. 떨지 않고 준비한 만큼 풀 수 있도록 기도해 주세요.', name: '이모', count: 4 },
    { id: 'f', title: '옮긴 회사에 잘 적응하도록', text: '이번 달에 회사를 옮겼어요. 새 일을 잘 배우고 좋은 동료들을 만나도록 기도 부탁드려요.', name: '김○○ 성도', count: 5 },
    { id: 'g', title: '가게 형편이 나아지도록', text: '작은 가게를 하는데 요즘 손님이 많이 줄었어요. 버틸 힘과 지혜를 주시도록 기도해 주세요.', count: 6 },
    { id: 'h', title: '첫 아이를 건강하게 만나도록', text: '다음 달에 첫 아이가 태어나요. 엄마와 아기 모두 건강하게 만날 수 있도록 기도해 주세요.', count: 7 },
    { id: 'i', title: '아버지 심장수술이 잘 끝나고 회복도 빠르도록', text: '아버지가 다음 주에 심장 수술을 받으세요. 수술이 잘 끝나고 회복도 빠르시도록 기도해 주세요.', name: '김 집사', count: 8 },
    { id: 'j', title: '이사 온 동네에서 좋은 이웃을 만나도록', text: '지난달 신탄진으로 이사 왔어요. 아이들과 함께 마음 나눌 이웃을 만나고, 교회에도 잘 스며들고 싶어요.', name: '은혜 엄마', count: 9 },
    { id: 'k', title: '항암 치료를 잘 견디도록', text: '친구가 항암 치료를 시작했어요. 몸이 잘 견디고 마음도 지치지 않도록 함께 기도해 주세요.', count: 11 },
    { id: 'l', title: '군대 간 아들이 건강하게 지내도록', text: '아들이 지난달 입대했어요. 추운 겨울 훈련을 건강하게 마치도록 기도해 주세요.', name: '정 권사', count: 12 },
    { id: 'm', title: '허리 수술 뒤 다시 잘 걷도록', text: '허리 수술을 받고 걷는 연습을 하고 있어요. 잘 회복해서 다시 예배당까지 걸어가고 싶어요.', count: 13 },
    { id: 'n', title: '어머니 무릎 수술이 잘 끝나도록', text: '다음 주 화요일에 어머니가 무릎 수술을 받으세요. 수술이 잘 끝나고, 회복하시는 동안 덜 아프시도록 기도해 주세요.', mine: true, count: 14 },
  ];
  const ANSWERED = [
    { id: 'x', answered: true, title: '아버지가 무사히 퇴원하시도록', text: '아버지가 폐렴으로 입원하셨어요. 숨쉬기 편해지고 무사히 퇴원하시도록 기도해 주세요.', name: '박 권사', count: 21, note: '아버지가 어제 퇴원하셨어요. 함께 기도해 주셔서 정말 고마워요.' },
    { id: 'y', answered: true, title: '딸이 일할 곳을 찾도록', text: '졸업한 딸이 반년째 일자리를 찾고 있어요. 지치지 않고 맞는 곳을 만나도록 기도해 주세요.', count: 32, note: '딸이 12월부터 새 직장에 출근해요. 함께 기도해 주셔서 고마워요.' },
  ];
  // 물을 적게 받은 기도부터 놓고, 응답의 꽃(최근 것부터)은 따로 빼지 않고 네 개마다 하나씩 사이에 놓아요
  const GARDEN = [];
  const blooms = [...ANSWERED];
  OPEN.forEach((p, i) => { GARDEN.push(p); if ((i + 1) % 4 === 0 && blooms.length) GARDEN.push(blooms.shift()); });
  GARDEN.push(...blooms);
  const FIRST = 10; // 처음에는 기도 10개만
  const byId = new Map(GARDEN.map((p) => [p.id, p]));

  /* ── 카드 ── */
  const cardHTML = (p, hidden) => `
    <li class="item"${hidden ? ' hidden' : ''}>
      <button type="button" class="card" data-id="${p.id}" aria-label="${p.title}. ${metaOf(p)}">
        <span class="plantBox" aria-hidden="true"><img class="plant" src="${plantSrc(stageOf(p))}" width="324" height="486" alt="" loading="lazy" decoding="async"></span>
        <span class="box"><span class="cardTitle">${p.title}</span><span class="cardMeta">${metaOf(p)}</span></span>
      </button>
    </li>`;
  const openList = document.getElementById('openList');
  openList.innerHTML = GARDEN.map((p, i) => cardHTML(p, i >= FIRST)).join('');

  const more = document.getElementById('more');
  const rest = GARDEN.length - FIRST;
  if (rest > 0) {
    more.innerHTML = `<button type="button" class="btn btnSecondary">기도 ${rest}개 더 보기</button>`;
    more.firstElementChild.addEventListener('click', () => {
      const hiddenItems = [...openList.querySelectorAll('.item[hidden]')];
      hiddenItems.forEach((li, i) => { li.hidden = false; li.style.setProperty('--d', `${i * 60}ms`); watch(li); });
      more.remove();
      hiddenItems[0]?.querySelector('.card').focus({ preventScroll: true });
    });
  }

  // 화면에 들어올 때 한 번 떠오르기 (같이 들어오는 카드끼리 60ms씩)
  const io = new IntersectionObserver((entries) => {
    let n = 0;
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.style.setProperty('--d', `${(n++) * 60}ms`);
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  const watch = (li) => io.observe(li);
  document.querySelectorAll('.item:not([hidden])').forEach(watch);

  /* ── 오늘 물 준 화분 ── */
  const DROP = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.6c2.4 3 4.2 5.4 4.2 7.6A4.2 4.2 0 0 1 3.8 9.2C3.8 7 5.6 4.6 8 1.6z"/></svg>';
  const slots = document.getElementById('slots');
  slots.innerHTML = [0, 1, 2].map(() => `<span class="slot">${DROP}</span>`).join('');
  const watered = new Set();
  const renderToday = () => {
    [...slots.children].forEach((s, i) => s.classList.toggle('slotOn', i < watered.size));
    document.getElementById('slotsText').textContent = `${watered.size}개`;
    document.getElementById('todayMsg').textContent = watered.size >= 3 ? `오늘 ${watered.size}분을 위해 기도했어요. 고마워요.` : '';
  };

  // 물 주기 (시트와 편지가 같이 써요): 물 준 횟수를 올리고, 오늘 물 준 화분과 목록 카드를 고쳐요
  const water = (p) => {
    const before = stageOf(p);
    p.count += 1;
    watered.add(p.id);
    const after = stageOf(p);
    renderToday();
    const card = document.querySelector(`.card[data-id="${p.id}"]`);
    card.setAttribute('aria-label', `${p.title}. ${metaOf(p)}`);
    card.querySelector('.cardMeta').textContent = metaOf(p);
    if (after !== before) card.querySelector('.plant').src = plantSrc(after);
    return { before, after };
  };

  /* ── 시트 ── */
  const sheet = document.getElementById('sheet');
  const backdrop = document.getElementById('backdrop');
  const closeBtn = document.getElementById('close');
  const waterBtn = document.getElementById('water');
  const joyBtn = document.getElementById('joy');
  const joyed = new Set();
  const img = document.getElementById('sheetImg');
  const next = document.getElementById('sheetNext');
  let current = null;
  let opener = null;

  const setWaterButton = () => {
    // 응답된 기도는 물 대신 '함께 기뻐해요' (실제로 세려면 서버에 물 준 횟수 같은 칸이 하나 더 필요해요)
    joyBtn.hidden = !current.answered;
    joyBtn.disabled = joyed.has(current.id);
    joyBtn.textContent = joyed.has(current.id) ? '함께 기뻐했어요' : '함께 기뻐해요';
    waterBtn.hidden = current.answered;
    const done = watered.has(current.id);
    waterBtn.disabled = done;
    waterBtn.textContent = done ? '오늘 물을 줬어요' : '물 주며 기도했어요';
  };

  const openSheet = (p, from) => {
    current = p;
    opener = from;
    img.src = plantSrc(stageOf(p));
    next.classList.remove('show');
    document.getElementById('sheetTitle').textContent = p.title;
    document.getElementById('sheetMeta').textContent = sheetMetaOf(p);
    document.getElementById('sheetText').textContent = p.text;
    const note = document.getElementById('sheetNote');
    note.hidden = !p.note;
    note.textContent = p.note || '';
    setWaterButton();
    backdrop.hidden = false;
    sheet.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => { backdrop.classList.add('on'); sheet.classList.add('on'); }));
    closeBtn.focus({ preventScroll: true });
  };

  const closeSheet = () => {
    backdrop.classList.remove('on');
    sheet.classList.remove('on');
    const done = () => { sheet.hidden = true; backdrop.hidden = true; };
    if (reduce.matches) done(); else setTimeout(done, 420);
    opener?.focus({ preventScroll: true });
    current = null;
  };

  document.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const p = byId.get(card.dataset.id);
    if (openMode === 'letters') openLetters(p, card);
    else openSheet(p, card);
  });
  closeBtn.addEventListener('click', closeSheet);
  backdrop.addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => {
    if (sheet.hidden) return;
    if (e.key === 'Escape') closeSheet();
    if (e.key === 'Tab') { // 시트 안에서만 돌기
      const items = [closeBtn, waterBtn, joyBtn].filter((el) => !el.hidden && !el.disabled);
      const i = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
    }
  });

  joyBtn.addEventListener('click', () => {
    if (!current || !current.answered) return;
    joyed.add(current.id);
    setWaterButton();
  });

  // 물 주기: 한 단계 넘어가면 식물이 바닥에서부터 살짝 자라며 바뀐다
  waterBtn.addEventListener('click', () => {
    if (!current || current.answered || watered.has(current.id)) return;
    const { before, after } = water(current);
    setWaterButton();
    document.getElementById('sheetMeta').textContent = sheetMetaOf(current);
    if (after !== before) {
      next.src = plantSrc(after);
      next.decode().catch(() => {}).then(() => {
        next.classList.add('show');
        setTimeout(() => { img.src = next.src; next.classList.remove('show'); }, reduce.matches ? 320 : 950);
      });
    }
  });

  /* ── 손에 든 기도 편지 (2026-12-22) ──
     화분 상자를 누르면 그 기도부터 정원 순서대로 편지 묶음이 손에 들려 열려요.
     옆으로 밀거나 '다음 기도'를 누르면 오른손이 맨 앞 종이를 묶음 밖까지 빼서 뒤로 넣어요 (한 번에 0.5초 안쪽).
     '이전'은 맨 뒤 종이를 옆으로 빼서 앞으로 가져와요. 종이는 세 장만 두고 글만 바꿔 끼워요.
     움직임은 스프링이라 도중에 잡아도 끊기지 않고, 손을 뗀 속도를 그대로 이어 받아요. */
  const letters = document.getElementById('letters');
  const hold = document.getElementById('hold');
  const stage = document.getElementById('lettersStage');
  const lettersClose = document.getElementById('lettersClose');
  const prevBtn = document.getElementById('lettersPrev');
  const nextBtn = document.getElementById('lettersNext');
  const countEl = document.getElementById('lettersCount');
  const hintEl = document.getElementById('lettersHint');
  const liveEl = document.getElementById('lettersLive');
  const SEQ = [...GARDEN, { id: 'end', end: true }]; // 마지막 기도 다음에 '다 둘러봤어요' 종이
  const LAST = SEQ.length - 1;

  // 스프링은 반응 시간(초)과 감쇠비(1이면 출렁이지 않음) 두 값으로 정해요
  const TAU = Math.PI * 2;
  class Spring {
    constructor(v, eps) { this.v = v; this.to = v; this.vel = 0; this.eps = eps; this.tune(0.35, 1); }
    tune(response, damping) { this.k = (TAU / response) ** 2; this.c = (4 * Math.PI * damping) / response; }
    go(to, response = 0.35, damping = 1) { this.to = to; this.tune(response, damping); }
    set(v) { this.v = v; this.to = v; this.vel = 0; }
    get still() { return Math.abs(this.v - this.to) < this.eps && Math.abs(this.vel) < this.eps * 10; }
    step(h) {
      this.vel += (-this.k * (this.v - this.to) - this.c * this.vel) * h;
      this.v += this.vel * h;
      if (this.still) { this.v = this.to; this.vel = 0; }
    }
  }
  class Body {
    constructor(el) {
      this.el = el;
      this.x = new Spring(0, 0.3);
      this.y = new Spring(0, 0.3);
      this.r = new Spring(0, 0.02);
      this.s = new Spring(1, 0.0005);
      this.held = false; // 손가락이 잡고 있으면 자리와 기울기는 손가락이 정해요
    }
    to(t, response, damping) { this.x.go(t.x, response, damping); this.y.go(t.y, response, damping); this.r.go(t.r, response, damping); this.s.go(t.s, response, damping); }
    put(t) { this.x.set(t.x); this.y.set(t.y); this.r.set(t.r); this.s.set(t.s); }
    step(h) { if (!this.held) { this.x.step(h); this.y.step(h); this.r.step(h); } this.s.step(h); }
    get still() { return !this.held && this.x.still && this.y.still && this.r.still && this.s.still; }
    paint() { this.el.style.transform = `translate3d(${this.x.v.toFixed(2)}px, ${this.y.v.toFixed(2)}px, 0) rotate(${this.r.v.toFixed(3)}deg) scale(${this.s.v.toFixed(4)})`; }
  }

  const REST = { x: 0, y: 0, r: 0, s: 1 };
  const papers = [...hold.querySelectorAll('.paper')].map((el, k) => ({ el, k, body: new Body(el), shown: -1, phase: 'idle' }));
  const holdBody = new Body(hold);
  const hand = new Body(document.getElementById('handR'));
  const bodies = [...papers.map((p) => p.body), holdBody, hand];
  let order = [...papers]; // 묶음 순서: 0 = 맨 앞
  let idx = 0; // 맨 앞 종이가 SEQ 의 몇 번째인지
  let W = 0;
  let H = 0;
  let follow = null; // 오른손이 잡은 종이 (없으면 맨 앞 종이)
  let handLooseUntil = 0;
  let lettersOpener = null;
  let flipped = false;
  let drag = null;
  let eatClick = false;

  // 묶음 안 자리: 맨 앞, 둘째, 셋째. 뒤 종이는 위로 조금 보이고 좌우로 살짝 기울어요
  const slot = (i) => (i === 0 ? REST
    : i === 1 ? { x: 0.012 * W, y: -0.05 * W, r: -2.2, s: 0.985 }
      : { x: -0.012 * W, y: -0.095 * W, r: 1.7, s: 0.97 });
  const Z = [30, 20, 10];
  const measure = () => { W = hold.offsetWidth; H = hold.offsetHeight; };

  // 오른손은 잡은 종이의 오른쪽 가장자리(위에서 64%)를 따라가요. 종이가 왼쪽으로 가면 조금만 따라가요
  const GRIP = 0.64;
  const followHand = () => {
    const p = follow || order[0];
    if (!W || !p) return;
    const b = p.body;
    const ox = W / 2;
    const oy = 0.85 * H; // 종이의 transform-origin (page.css)
    const ax = W - ox;
    const ay = GRIP * H - oy;
    const t = (b.r.v * Math.PI) / 180;
    let dx = ox + b.s.v * (ax * Math.cos(t) - ay * Math.sin(t)) + b.x.v - W;
    const dy = oy + b.s.v * (ax * Math.sin(t) + ay * Math.cos(t)) + b.y.v - GRIP * H;
    if (dx < 0) dx *= 0.35;
    const resp = performance.now() < handLooseUntil ? 0.3 : 0.09;
    hand.x.go(dx, resp);
    hand.y.go(dy, resp);
    hand.r.go(b.r.v, resp);
  };

  const watchers = new Set(); // 매 장면마다 살피는 일 (종이가 묶음 밖까지 나갔는지 등)
  let raf = 0;
  let last = 0;
  const frame = (now) => {
    const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000));
    last = now;
    followHand();
    const n = Math.ceil(dt * 240);
    for (let i = 0; i < n; i += 1) bodies.forEach((b) => b.step(dt / n));
    bodies.forEach((b) => b.paint());
    watchers.forEach((w) => { if (!w()) watchers.delete(w); });
    raf = watchers.size || bodies.some((b) => !b.still) ? requestAnimationFrame(frame) : 0;
  };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const paperHTML = (item, k) => {
    if (item.end) {
      const n = watered.size;
      return `
        <div class="paperPlant paperCan" aria-hidden="true"><img class="paperImg" src="${ART}watering-can.webp" width="674" height="492" alt=""></div>
        <h3 class="paperTitle" id="paperTitle${k}">기도 정원을 다 둘러봤어요</h3>
        <div class="paperBody"><p class="paperText">${n ? `오늘 화분 ${n}개에 물을 주었어요. ` : ''}함께 기도해 주셔서 고마워요.</p></div>
        <div class="paperActs">
          <button type="button" class="btn btnSecondary paperBtn" data-act="again">처음부터 다시 보기</button>
          <button type="button" class="btn btnPrimary paperBtn" data-act="close">정원으로 돌아가기</button>
        </div>`;
    }
    const done = item.answered ? joyed.has(item.id) : watered.has(item.id);
    const label = item.answered ? (done ? '함께 기뻐했어요' : '함께 기뻐해요') : (done ? '오늘 물을 줬어요' : '물 주며 기도했어요');
    return `
      <div class="paperPlant" aria-hidden="true">
        <img class="paperImg" src="${plantSrc(stageOf(item))}" width="324" height="486" alt="">
        <img class="paperImg next" width="324" height="486" alt="">
      </div>
      <h3 class="paperTitle" id="paperTitle${k}">${item.title}</h3>
      <p class="paperMeta">${sheetMetaOf(item)}</p>
      <div class="paperBody">
        <p class="paperText">${item.text}</p>${item.note ? `
        <p class="paperNote">${item.note}</p>` : ''}
      </div>
      <button type="button" class="btn btnPrimary paperBtn" data-act="${item.answered ? 'joy' : 'water'}"${done ? ' disabled' : ''}>${label}</button>`;
  };

  // 글이 종이보다 길어 아래에 더 있으면 끝을 흐리게 해서 알려요 (끝까지 내리면 걷혀요)
  const markMore = (b) => b.classList.toggle('hasMore', b.scrollTop + b.clientHeight < b.scrollHeight - 2);
  const markAll = () => papers.forEach((p) => {
    const b = !p.el.hidden && p.el.querySelector('.paperBody');
    if (b) markMore(b);
  });

  // 종이 p 에 지금 자리의 기도를 써 넣어요. 묶음이 얇아지면(끝 무렵) 남는 종이는 감춰요
  const fill = (p, force) => {
    const want = idx + order.indexOf(p);
    if (p.shown === want && !force) return;
    p.shown = want;
    const item = SEQ[want];
    p.el.hidden = !item;
    if (!item) return;
    p.el.innerHTML = paperHTML(item, p.k);
    p.el.setAttribute('aria-labelledby', `paperTitle${p.k}`);
    markMore(p.el.querySelector('.paperBody'));
  };

  // 겹친 순서와 누를 수 있는 종이 (맨 앞 한 장만)
  const arrange = () => order.forEach((p, i) => {
    if (p.phase === 'idle') p.el.style.zIndex = Z[i];
    p.el.inert = !(i === 0 && p.phase === 'idle');
  });

  const sayWhere = () => {
    const cur = SEQ[idx];
    countEl.textContent = cur.end ? '다 둘러봤어요' : `기도 ${GARDEN.length}개 중 ${idx + 1}번째`;
    prevBtn.disabled = idx <= 0;
    nextBtn.disabled = idx >= LAST;
    liveEl.textContent = cur.end ? '기도 정원을 다 둘러봤어요' : `${countEl.textContent}. ${cur.title}`;
  };

  // 누르던 단추가 막히거나 뒤로 간 종이 안에 있었으면 초점을 옮겨요
  const keepFocus = (wasInPaper) => {
    const a = document.activeElement;
    if (!wasInPaper && !(a && a.disabled)) return;
    const t = !nextBtn.disabled ? nextBtn : order[0].el.querySelector('.paperBtn:not(:disabled)') || prevBtn;
    t.focus({ preventScroll: true });
  };

  const flippedOnce = () => {
    if (flipped) return;
    flipped = true;
    hintEl.classList.add('gone');
  };

  // 움직임 줄이기: 종이는 제자리에 두고 맨 앞 종이만 살짝 나타나요
  const jump = () => {
    order.forEach((p, i) => { p.phase = 'idle'; p.body.held = false; fill(p); p.body.put(slot(i)); });
    follow = null;
    hand.put(REST);
    arrange();
    order[0].el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    kick();
  };

  // 묶음 밖까지 나간 종이를 들여보내요: 다음이면 묶음 뒤로, 이전이면 맨 앞으로 (나가던 속도는 이어 받아요)
  const land = (p) => {
    const toBack = p.phase === 'next';
    p.phase = 'idle';
    p.body.to(slot(order.indexOf(p)), 0.32);
    if (toBack) {
      if (follow === p) { follow = null; handLooseUntil = performance.now() + 320; }
      // 묶음 뒤에 숨은 다음에 새 기도를 써 넣어요
      watchers.add(() => {
        if (p.phase !== 'idle') return false;
        if (Math.abs(p.body.x.v - p.body.x.to) > 0.12 * W) return true;
        fill(p);
        return false;
      });
    }
    arrange();
    kick();
  };

  // 빠르게 연달아 넘길 때: 날던 종이는 바로 들여보내고, 손가락으로 잡던 종이는 놓아요
  const finishFlights = () => {
    if (drag) {
      drag.p.body.held = false;
      drag = null;
      stage.classList.remove('dragging');
    }
    papers.forEach((p) => { if (p.phase !== 'idle') land(p); });
    papers.forEach((p) => fill(p));
  };

  // 다음: dir = 빼는 쪽 (1 오른쪽, -1 왼쪽), vx · vy = 손을 뗀 속도 (px/초)
  const flipNext = (dir = 1, vx = 0, vy = 0) => {
    finishFlights();
    if (idx >= LAST) return false;
    const wasIn = order[0].el.contains(document.activeElement);
    const out = order.shift();
    order.push(out);
    idx += 1;
    if (reduce.matches) jump();
    else {
      const b = out.body;
      out.phase = 'next';
      out.el.style.zIndex = 40;
      b.x.go(dir * 1.12 * W, 0.2);
      b.y.go(0.06 * H, 0.26);
      b.r.go(dir * 12, 0.26);
      b.s.go(0.98, 0.26);
      if (vx) b.x.vel = vx;
      if (vy) b.y.vel = vy;
      order[0].body.to(slot(0), 0.34);
      order[1].body.to(slot(1), 0.4);
      follow = out;
      watchers.add(() => {
        if (out.phase !== 'next') return false;
        if (Math.abs(b.x.v) < 1.04 * W) return true;
        land(out);
        return false;
      });
      arrange();
      kick();
    }
    flippedOnce();
    sayWhere();
    keepFocus(wasIn);
    return true;
  };

  // 이전: 맨 뒤 종이에 앞 기도를 써서, 오른쪽으로 빼낸 다음 맨 앞으로 가져와요
  const flipPrev = () => {
    finishFlights();
    if (idx <= 0) return false;
    const wasIn = order[0].el.contains(document.activeElement);
    const back = order.pop();
    order.unshift(back);
    idx -= 1;
    fill(back);
    if (reduce.matches) jump();
    else {
      const b = back.body;
      back.phase = 'prev';
      back.el.style.zIndex = 5;
      b.x.go(1.12 * W, 0.2);
      b.y.go(-0.02 * H, 0.26);
      b.r.go(10, 0.26);
      b.s.go(0.99, 0.26);
      order[1].body.to(slot(1), 0.34);
      order[2].body.to(slot(2), 0.38);
      follow = back;
      watchers.add(() => {
        if (back.phase !== 'prev') return false;
        if (Math.abs(b.x.v) < 1.04 * W) return true;
        land(back);
        return false;
      });
      arrange();
      kick();
    }
    flippedOnce();
    sayWhere();
    keepFocus(wasIn);
    return true;
  };

  // i 번째 기도부터 묶음을 새로 쥐어요. spread 면 세 장이 맨 앞 자리에서 제자리로 살짝 퍼져요
  const deal = (i, spread) => {
    watchers.clear();
    idx = i;
    order = [...papers];
    papers.forEach((p) => { p.phase = 'idle'; p.body.held = false; fill(p, true); });
    follow = null;
    arrange();
    if (spread && !reduce.matches) {
      order.forEach((p) => p.body.put(REST));
      const [, second, third] = order;
      setTimeout(() => { if (second.phase === 'idle') second.body.to(slot(order.indexOf(second)), 0.4, 0.9); kick(); }, 90);
      setTimeout(() => { if (third.phase === 'idle') third.body.to(slot(order.indexOf(third)), 0.4, 0.9); kick(); }, 150);
    } else order.forEach((p, k) => p.body.put(slot(k)));
    hand.put(REST);
    sayWhere();
  };

  const openLetters = (p, from) => {
    lettersOpener = from;
    letters.hidden = false;
    root.classList.add('lock');
    measure();
    deal(Math.max(0, SEQ.indexOf(p)), true);
    // 묶음을 아래에서 들어 올려 읽는 자리로 (닫을 때는 같은 길로 내려가요)
    if (reduce.matches) holdBody.put(REST);
    else { holdBody.put({ x: 0, y: 0.32 * H, r: 0, s: 0.96 }); holdBody.to(REST, 0.5, 0.92); }
    hintEl.classList.toggle('gone', flipped);
    bodies.forEach((b) => b.paint());
    requestAnimationFrame(() => requestAnimationFrame(() => letters.classList.add('on')));
    lettersClose.focus({ preventScroll: true });
    kick();
  };

  const closeLetters = () => {
    if (letters.hidden || !letters.classList.contains('on')) return;
    finishFlights();
    letters.classList.remove('on');
    if (!reduce.matches) { holdBody.to({ x: 0, y: 0.22 * H, r: 0, s: 0.97 }, 0.36); kick(); }
    // 마지막으로 본 기도의 화분으로 돌아가요 (목록에 아직 안 보이는 기도면 처음 누른 화분으로)
    const cur = SEQ[idx];
    const card = !cur.end && document.querySelector(`.card[data-id="${cur.id}"]`);
    const back = card && !card.closest('.item').hidden ? card : lettersOpener;
    setTimeout(() => {
      letters.hidden = true;
      root.classList.remove('lock');
      watchers.clear();
      back?.focus({ preventScroll: true });
      if (back && back !== lettersOpener) back.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'auto' : 'smooth' });
    }, reduce.matches ? 200 : 320);
  };

  const again = () => {
    deal(0, true);
    if (!reduce.matches) { holdBody.put({ x: 0, y: 0.06 * H, r: 0, s: 0.98 }); holdBody.to(REST, 0.45, 0.9); }
    bodies.forEach((b) => b.paint());
    nextBtn.focus({ preventScroll: true });
    kick();
  };

  // 종이 위 식물이 한 단계 자라요 (시트와 같은 움직임)
  const grow = (el, step) => {
    const [cur, nxt] = el.querySelectorAll('.paperImg');
    nxt.src = plantSrc(step);
    nxt.decode().catch(() => {}).then(() => {
      nxt.classList.add('show');
      setTimeout(() => { cur.src = nxt.src; nxt.classList.remove('show'); }, reduce.matches ? 320 : 950);
    });
  };

  hold.addEventListener('click', (e) => {
    const btn = e.target.closest('.paperBtn');
    if (!btn || eatClick) return;
    const act = btn.dataset.act;
    if (act === 'close') { closeLetters(); return; }
    if (act === 'again') { again(); return; }
    const p = SEQ[idx];
    const had = document.activeElement === btn;
    if (act === 'joy' && p.answered && !joyed.has(p.id)) {
      joyed.add(p.id);
      btn.disabled = true;
      btn.textContent = '함께 기뻐했어요';
    } else if (act === 'water' && !p.answered && !watered.has(p.id)) {
      const { before, after } = water(p);
      order[0].el.querySelector('.paperMeta').textContent = sheetMetaOf(p);
      btn.disabled = true;
      btn.textContent = '오늘 물을 줬어요';
      if (after !== before) grow(order[0].el, after);
    } else return;
    if (had && !nextBtn.disabled) nextBtn.focus({ preventScroll: true });
  });

  // 손가락으로 맨 앞 종이를 잡아 옆으로 밀어요. 10px 넘게 움직이면 잡고, 그다음부터 손가락과 같이 움직여요
  const rubber = (d, dim) => (d * dim * 0.55) / (dim + 0.55 * Math.abs(d)); // 끝에서는 갈수록 덜 따라와요
  stage.addEventListener('pointerdown', (e) => {
    if (drag || !letters.classList.contains('on') || e.button !== 0) return;
    const p = order[0];
    if (p.phase !== 'idle') return;
    drag = { id: e.pointerId, p, sx: e.clientX, sy: e.clientY, on: false, pts: [] };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const b = drag.p.body;
    if (!drag.on) {
      const dx = e.clientX - drag.sx;
      const dy = e.clientY - drag.sy;
      if (Math.hypot(dx, dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // 위아래는 종이 안 글 내리기에 양보해요
      drag.on = true;
      drag.sx = e.clientX;
      drag.sy = e.clientY;
      drag.bx = b.x.v;
      drag.by = b.y.v;
      b.held = true;
      b.s.go(1.015, 0.2); // 묶음에서 살짝 들려요
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('dragging');
    }
    drag.pts.push([e.timeStamp, e.clientX, e.clientY]);
    while (drag.pts.length > 2 && e.timeStamp - drag.pts[0][0] > 100) drag.pts.shift();
    let x = drag.bx + (e.clientX - drag.sx);
    if (idx >= LAST) x = rubber(x, W); // 마지막 종이는 더 넘어가지 않아요
    const y = drag.by + rubber(e.clientY - drag.sy, H * 0.4);
    b.x.set(x);
    b.y.set(y);
    b.r.set(Math.max(-12, Math.min(12, (x / W) * 10)));
    kick();
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { p, on, pts } = drag;
    drag = null;
    if (!on) return;
    stage.classList.remove('dragging');
    eatClick = true;
    setTimeout(() => { eatClick = false; }, 0);
    let vx = 0;
    let vy = 0;
    const recent = pts.filter(([t]) => e.timeStamp - t < 90);
    if (recent.length > 1) {
      const [t0, x0, y0] = recent[0];
      const [t1, x1, y1] = recent[recent.length - 1];
      if (t1 > t0) { vx = ((x1 - x0) / (t1 - t0)) * 1000; vy = ((y1 - y0) / (t1 - t0)) * 1000; }
    }
    const b = p.body;
    b.held = false;
    // 손을 뗀 속도로 어디까지 갈지 미리 보고 정해요 (빨리 튕기면 조금만 밀어도 넘어가요)
    const proj = b.x.v + vx * 0.2;
    if (e.type === 'pointerup' && Math.abs(proj) > 0.4 * W && flipNext(Math.sign(proj), vx, vy)) return;
    b.to(slot(0), 0.42, 0.8); // 제자리로 (튕긴 손짓이라 살짝 출렁)
    b.x.vel = vx;
    b.y.vel = vy;
    kick();
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  nextBtn.addEventListener('click', () => flipNext(1));
  prevBtn.addEventListener('click', () => flipPrev());
  lettersClose.addEventListener('click', closeLetters);
  document.addEventListener('keydown', (e) => {
    if (letters.hidden) return;
    if (e.key === 'Escape') closeLetters();
    else if (e.key === 'ArrowRight') { e.preventDefault(); flipNext(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); flipPrev(); }
    else if (e.key === 'Tab') { // 편지 안에서만 돌기
      const items = [...letters.querySelectorAll('button')].filter((el) => !el.disabled && !el.closest('[inert], [hidden]'));
      const i = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
    }
  });
  window.addEventListener('resize', () => {
    if (letters.hidden) return;
    measure();
    order.forEach((p, i) => { if (p.phase === 'idle' && !p.body.held) p.body.put(slot(i)); });
    bodies.forEach((b) => b.paint());
    markAll();
  });

  // scroll 은 위로 전해지지 않아서 잡는 단계에서 들어요
  hold.addEventListener('scroll', (e) => {
    if (e.target.classList && e.target.classList.contains('paperBody')) markMore(e.target);
  }, true);

  /* ── 머리 · 아래 단추 줄 · 내릴 때 움직임 ── */
  const header = document.getElementById('header');
  const dock = document.getElementById('dock');
  let actionsGone = false;
  let restIn = false;
  const syncDock = () => dock.classList.toggle('on', actionsGone && !restIn);
  new IntersectionObserver(([e]) => { actionsGone = !e.isIntersecting && e.boundingClientRect.top < 0; syncDock(); })
    .observe(document.getElementById('gateActions'));
  new IntersectionObserver(([e]) => { restIn = e.isIntersecting; syncDock(); }, { rootMargin: '0px 0px -30% 0px' })
    .observe(document.getElementById('restText'));

  const gate = document.getElementById('gate');
  const gateImg = document.getElementById('gateImg');
  const tulips = [...document.querySelectorAll('.tulip')];
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    header.classList.toggle('solid', y > 8);
    if (reduce.matches || y > gate.offsetHeight) return;
    gateImg.style.transform = `translate3d(0, ${(y * 0.1).toFixed(1)}px, 0)`; // 먼 그림은 천천히
    tulips.forEach((t) => { t.style.transform = `translate3d(0, ${(-y * 0.22).toFixed(1)}px, 0)`; }); // 가까운 꽃은 빨리
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  reduce.addEventListener('change', () => { gateImg.style.transform = ''; tulips.forEach((t) => { t.style.transform = ''; }); onScroll(); });
  onScroll();

  // 시안판에서 바탕 · 꽃 덤불을 바꿀 때
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data || e.data.type !== 'garden-option') return;
    if (e.data.bg) root.dataset.bg = e.data.bg;
    if (e.data.tulips) root.dataset.tulips = e.data.tulips;
    if (e.data.open) openMode = e.data.open;
  });
})();
