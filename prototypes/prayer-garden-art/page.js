// 기도 정원 · 그림 시안 화면 (2026-12-16)
// 주소 뒤에 ?bg=white 를 붙이면 흰 바탕, ?tulips=off 를 붙이면 앞쪽 꽃 덤불을 뺀 모습이에요.
(() => {
  const root = document.documentElement;
  const query = new URLSearchParams(location.search);
  if (query.get('bg') === 'white') root.dataset.bg = 'white';
  if (query.get('tulips') === 'off') root.dataset.tulips = 'off';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const ART = '../../src/assets/prayer/shintanjin-baptist-church-prayer-garden-';
  const STAGE_FILES = ['0-seed', '1-sprout', '2-seedling', '3-leafy', '4-bud', '5-bloom'];
  const plantSrc = (stage) => `${ART}plant-${STAGE_FILES[stage]}.webp`;
  // src/lib/prayers.js 의 stageOf 와 같은 기준: 0 씨앗 · 1 새싹(1~2) · 2 잎(3~5) · 3 무성(6~11) · 4 꽃봉오리(12~) · 5 꽃(응답)
  const stageOf = (p) => (p.answered ? 5 : p.count >= 12 ? 4 : p.count >= 6 ? 3 : p.count >= 3 ? 2 : p.count >= 1 ? 1 : 0);
  const whoOf = (p) => (p.mine ? '내 기도' : p.name || '익명');
  // 목록 카드는 폭이 좁아서 한 줄로 짧게
  const metaOf = (p) => (p.answered ? '응답됐어요' : `${whoOf(p)} · 물 ${p.count}번`);

  // 물을 적게 받은 기도부터 (지금 페이지와 같은 순서)
  const OPEN = [
    { id: 'a', sown: '12월 22일', title: '남편 건강 검진 결과가 좋도록', text: '남편이 건강 검진에서 다시 검사를 받으라는 말을 들었어요. 결과가 좋게 나오도록 기도해 주세요.', count: 0 },
    { id: 'b', sown: '12월 20일', title: '오래 다투던 동생과 화해하도록', text: '몇 년째 연락하지 않던 동생과 이번 겨울에는 마음을 열고 만나고 싶어요. 용기를 주시도록 기도해 주세요.', name: '한 집사', count: 1 },
    { id: 'c', sown: '12월 19일', title: '오랜 불면이 나아지도록', text: '몇 달째 밤에 잠을 잘 못 자요. 몸과 마음이 쉬고, 다시 푹 잘 수 있도록 기도해 주세요.', count: 2 },
    { id: 'd', sown: '12월 18일', title: '고3 아들이 진로를 잘 정하도록', text: '수능을 마친 아들이 어느 학과로 갈지 고민하고 있어요. 하고 싶은 일을 찾고 마음에 확신을 얻도록 기도해 주세요.', mine: true, count: 3 },
    { id: 'e', sown: '12월 17일', title: '조카가 자격증 시험을 잘 치르도록', text: '조카가 다음 주에 자격증 시험을 봐요. 떨지 않고 준비한 만큼 풀 수 있도록 기도해 주세요.', name: '이모', count: 4 },
    { id: 'f', sown: '12월 15일', title: '옮긴 회사에 잘 적응하도록', text: '이번 달에 회사를 옮겼어요. 새 일을 잘 배우고 좋은 동료들을 만나도록 기도 부탁드려요.', name: '김○○ 성도', count: 5 },
    { id: 'g', sown: '12월 14일', title: '가게 형편이 나아지도록', text: '작은 가게를 하는데 요즘 손님이 많이 줄었어요. 버틸 힘과 지혜를 주시도록 기도해 주세요.', count: 6 },
    { id: 'h', sown: '12월 12일', title: '첫 아이를 건강하게 만나도록', text: '다음 달에 첫 아이가 태어나요. 엄마와 아기 모두 건강하게 만날 수 있도록 기도해 주세요.', count: 7 },
    { id: 'i', sown: '12월 11일', title: '아버지 심장수술이 잘 끝나고 회복도 빠르도록', text: '아버지가 다음 주에 심장 수술을 받으세요. 수술이 잘 끝나고 회복도 빠르시도록 기도해 주세요.', name: '김 집사', count: 8 },
    { id: 'j', sown: '12월 9일', title: '이사 온 동네에서 좋은 이웃을 만나도록', text: '지난달 신탄진으로 이사 왔어요. 아이들과 함께 마음 나눌 이웃을 만나고, 교회에도 잘 스며들고 싶어요.', name: '은혜 엄마', count: 9 },
    { id: 'k', sown: '12월 7일', title: '항암 치료를 잘 견디도록', text: '친구가 항암 치료를 시작했어요. 몸이 잘 견디고 마음도 지치지 않도록 함께 기도해 주세요.', count: 11 },
    { id: 'l', sown: '12월 5일', title: '군대 간 아들이 건강하게 지내도록', text: '아들이 지난달 입대했어요. 추운 겨울 훈련을 건강하게 마치도록 기도해 주세요.', name: '정 권사', count: 12 },
    { id: 'm', sown: '12월 3일', title: '허리 수술 뒤 다시 잘 걷도록', text: '허리 수술을 받고 걷는 연습을 하고 있어요. 잘 회복해서 다시 예배당까지 걸어가고 싶어요.', count: 13 },
    { id: 'n', sown: '12월 2일', title: '어머니 무릎 수술이 잘 끝나도록', text: '다음 주 화요일에 어머니가 무릎 수술을 받으세요. 수술이 잘 끝나고, 회복하시는 동안 덜 아프시도록 기도해 주세요.', mine: true, count: 14 },
  ];
  const ANSWERED = [
    { id: 'x', answered: true, sown: '12월 1일', bloomed: '12월 21일', title: '아버지가 무사히 퇴원하시도록', text: '아버지가 폐렴으로 입원하셨어요. 숨쉬기 편해지고 무사히 퇴원하시도록 기도해 주세요.', name: '박 권사', count: 21, note: '아버지가 어제 퇴원하셨어요. 함께 기도해 주셔서 정말 고마워요.' },
    { id: 'y', answered: true, sown: '11월 3일', bloomed: '11월 28일', title: '딸이 일할 곳을 찾도록', text: '졸업한 딸이 반년째 일자리를 찾고 있어요. 지치지 않고 맞는 곳을 만나도록 기도해 주세요.', count: 32, note: '딸이 12월부터 새 직장에 출근해요. 함께 기도해 주셔서 고마워요.' },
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
  // 남은 기도를 마저 펼쳐요 ('더 보기'를 누르거나, 봉투로 뒤쪽 기도까지 보고 닫았을 때)
  const showRest = () => {
    const items = [...openList.querySelectorAll('.item[hidden]')];
    items.forEach((li, i) => { li.hidden = false; li.style.setProperty('--d', `${i * 60}ms`); watch(li); });
    more.remove();
    return items;
  };
  if (rest > 0) {
    more.innerHTML = `<button type="button" class="btn btnSecondary">기도 ${rest}개 더 보기</button>`;
    more.firstElementChild.addEventListener('click', () => showRest()[0]?.querySelector('.card').focus({ preventScroll: true }));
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
  // 아직 떠오르지 않은 카드를 바로 제자리에 (봉투를 닫을 때 빈 목록이 보이지 않게)
  const settleList = () => {
    const items = [...openList.querySelectorAll('.item:not(.in):not([hidden])')];
    items.forEach((li) => { li.style.transition = 'none'; li.classList.add('in'); io.unobserve(li); });
    openList.getBoundingClientRect();
    items.forEach((li) => { li.style.transition = ''; });
  };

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

  // 물 주기: 물 준 횟수를 올리고, 오늘 물 준 화분과 목록 카드를 고쳐요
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

  /* ── 꽃씨 봉투 (2026-12-23) ──
     화분 상자를 누르면 그 기도부터 정원 순서대로 꽃씨 봉투 묶음이 그 상자에서 올라와 손에 들려요.
     옆으로 밀거나 '다음 기도'를 누르면 오른손이 맨 앞 봉투를 묶음 밖까지 빼서 뒤로 넣어요 (한 번에 0.5초쯤).
     '이전'은 맨 뒤 봉투를 옆으로 빼서 앞으로 가져와요. 봉투는 세 장만 두고 기도와 색만 바꿔 끼워요.
     닫으면 묶음이 마지막으로 본 기도의 화분 상자로 돌아가요.
     움직임은 스프링이라 도중에 잡아도 끊기지 않고, 손을 뗀 속도를 그대로 이어 받아요. */
  const seeds = document.getElementById('seeds');
  const hold = document.getElementById('hold');
  const stage = document.getElementById('seedsStage');
  const closeBtn = document.getElementById('seedsClose');
  const prevBtn = document.getElementById('seedsPrev');
  const nextBtn = document.getElementById('seedsNext');
  const countEl = document.getElementById('seedsCount');
  const hintEl = document.getElementById('seedsHint');
  const liveEl = document.getElementById('seedsLive');
  const joyed = new Set(); // '함께 기뻐해요'를 누른 응답 (실제로 세려면 서버에 물 준 횟수 같은 칸이 하나 더 필요해요)
  const SEQ = [...GARDEN, { id: 'end', end: true }]; // 마지막 기도 다음에 '다 둘러봤어요' 봉투
  const LAST = SEQ.length - 1;
  const TINTS = 4; // 봉투 색 (page.css 의 data-tint): 이웃한 봉투끼리 늘 다른 색이라 넘어간 게 바로 보여요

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
  const packets = [...hold.querySelectorAll('.packet')].map((el, k) => ({ el, k, body: new Body(el), shown: -1, phase: 'idle' }));
  const holdBody = new Body(hold);
  const hand = new Body(document.getElementById('handR'));
  const bodies = [...packets.map((p) => p.body), holdBody, hand];
  let order = [...packets]; // 묶음 순서: 0 = 맨 앞
  let idx = 0; // 맨 앞 봉투가 SEQ 의 몇 번째인지
  let W = 0;
  let H = 0;
  let follow = null; // 오른손이 잡은 봉투 (없으면 맨 앞 봉투)
  let handLooseUntil = 0;
  let opener = null; // 처음 누른 화분 상자
  let flipped = false;
  let drag = null;
  let eatClick = false;

  // 묶음 안 자리: 맨 앞, 둘째, 셋째. 뒤 봉투는 위로 조금 보이고 좌우로 살짝 기울어요
  const slot = (i) => {
    const u = Math.min(W, 0.6 * H); // 세운 봉투는 폭 그대로, 눕힌 봉투(낮은 화면)는 높이에 맞춰
    return i === 0 ? REST
      : i === 1 ? { x: 0.012 * u, y: -0.05 * u, r: -2.2 * (u / W), s: 0.985 }
        : { x: -0.012 * u, y: -0.095 * u, r: 1.7 * (u / W), s: 0.97 };
  };
  const Z = [30, 20, 10];
  const measure = () => { W = hold.offsetWidth; H = hold.offsetHeight; };

  // 화분 상자 위 가운데: 묶음이 작아진 채로 상자 흙에 서 있는 자리 (여기서 올라오고 여기로 돌아가요)
  const seat = (card) => {
    const box = card.querySelector('.box').getBoundingClientRect();
    const st = stage.getBoundingClientRect();
    const s = (box.width * 0.24) / W;
    return {
      x: box.left + box.width / 2 - (st.left + hold.offsetLeft + W / 2),
      y: box.top + box.height * 0.08 - (H * s) / 2 - (st.top + hold.offsetTop + H / 2),
      r: 0,
      s,
    };
  };

  // 오른손은 잡은 봉투의 오른쪽 가장자리(위에서 69%)를 따라가요. 봉투가 왼쪽으로 가면 조금만 따라가요
  const GRIP = 0.69;
  const followHand = () => {
    const p = follow || order[0];
    if (!W || !p) return;
    const b = p.body;
    const ox = W / 2;
    const oy = 0.85 * H; // 봉투의 transform-origin (page.css)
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

  const watchers = new Set(); // 매 장면마다 살피는 일 (봉투가 묶음 밖까지 나갔는지 등)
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

  // 봉투 한 장: 접힌 띠 아래로 기도 제목, 부탁한 분, 식물(양옆에 심은 날과 받은 물), 이름표 칸(기도 글과 단추)
  const factHTML = (label, value, key) => `<p class="packetFact">${label}<b data-fact="${key}">${value}</b></p>`;
  const packetHTML = (item, k) => {
    if (item.end) {
      const n = watered.size;
      return `
        <div class="packetPaper" aria-hidden="true"></div>
        <div class="packetHead">
          <h3 class="packetTitle" id="packetTitle${k}">기도 정원을 다 둘러봤어요</h3>
          <div class="packetMid"><div class="packetPlant packetCan" aria-hidden="true"><img class="packetImg" src="${ART}watering-can.webp" width="674" height="492" alt=""></div></div>
        </div>
        <div class="packetLabel">
          <div class="packetBody"><p class="packetText">${n ? `오늘 화분 ${n}개에 물을 주었어요. ` : ''}함께 기도해 주셔서 고마워요.</p></div>
          <div class="packetActs">
            <button type="button" class="btn btnSecondary packetBtn" data-act="again">처음부터 다시 보기</button>
            <button type="button" class="btn btnPrimary packetBtn" data-act="close">정원으로 돌아가기</button>
          </div>
        </div>`;
    }
    const done = item.answered ? joyed.has(item.id) : watered.has(item.id);
    const label = item.answered ? (done ? '함께 기뻐했어요' : '함께 기뻐해요') : (done ? '오늘 물을 줬어요' : '물 주며 기도했어요');
    return `
      <div class="packetPaper" aria-hidden="true"></div>
      <div class="packetHead">
        <h3 class="packetTitle" id="packetTitle${k}">${item.title}</h3>
        <p class="packetMeta">${item.answered ? `${whoOf(item)} · 응답됐어요` : whoOf(item)}</p>
        <div class="packetMid">
          ${factHTML('심은 날', item.sown, 'sown')}
          <div class="packetPlant" aria-hidden="true">
            <img class="packetImg" src="${plantSrc(stageOf(item))}" width="324" height="486" alt="">
            <img class="packetImg next" width="324" height="486" alt="">
          </div>
          ${item.answered ? factHTML('꽃 핀 날', item.bloomed, 'bloomed') : factHTML('받은 물', `${item.count}번`, 'water')}
        </div>
      </div>
      <div class="packetLabel">
        <div class="packetBody">
          <p class="packetText">${item.text}</p>${item.note ? `
          <p class="packetNote">${item.note}</p>` : ''}
        </div>
        <button type="button" class="btn btnPrimary packetBtn" data-act="${item.answered ? 'joy' : 'water'}"${done ? ' disabled' : ''}>${label}</button>
      </div>`;
  };

  // 글이 이름표 칸보다 길어 아래에 더 있으면 끝을 흐리게 해서 알려요 (끝까지 내리면 걷혀요)
  const markMore = (b) => b.classList.toggle('hasMore', b.scrollTop + b.clientHeight < b.scrollHeight - 2);
  const markAll = () => packets.forEach((p) => {
    const b = !p.el.hidden && p.el.querySelector('.packetBody');
    if (b) markMore(b);
  });

  // 봉투 p 에 지금 자리의 기도를 써 넣어요. 묶음이 얇아지면(끝 무렵) 남는 봉투는 감춰요
  const fill = (p, force) => {
    const want = idx + order.indexOf(p);
    if (p.shown === want && !force) return;
    p.shown = want;
    const item = SEQ[want];
    p.el.hidden = !item;
    if (!item) return;
    p.el.dataset.tint = item.end ? 'end' : want % TINTS;
    p.el.innerHTML = packetHTML(item, p.k);
    p.el.setAttribute('aria-labelledby', `packetTitle${p.k}`);
    markMore(p.el.querySelector('.packetBody'));
  };

  // 겹친 순서와 누를 수 있는 봉투 (맨 앞 한 장만)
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

  // 누르던 단추가 막히거나 뒤로 간 봉투 안에 있었으면 초점을 옮겨요
  const keepFocus = (wasInPacket) => {
    const a = document.activeElement;
    if (!wasInPacket && !(a && a.disabled)) return;
    const t = !nextBtn.disabled ? nextBtn : order[0].el.querySelector('.packetBtn:not(:disabled)') || prevBtn;
    t.focus({ preventScroll: true });
  };

  const flippedOnce = () => {
    if (flipped) return;
    flipped = true;
    hintEl.classList.add('gone');
  };

  // 움직임 줄이기: 봉투는 제자리에 두고 맨 앞 봉투만 살짝 나타나요
  const jump = () => {
    order.forEach((p, i) => { p.phase = 'idle'; p.body.held = false; fill(p); p.body.put(slot(i)); });
    follow = null;
    hand.put(REST);
    arrange();
    order[0].el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    kick();
  };

  // 묶음 밖까지 나간 봉투를 들여보내요: 다음이면 묶음 뒤로, 이전이면 맨 앞으로 (나가던 속도는 이어 받아요)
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

  // 빠르게 연달아 넘길 때: 날던 봉투는 바로 들여보내고, 손가락으로 잡던 봉투는 놓아요
  const finishFlights = () => {
    if (drag) {
      drag.p.body.held = false;
      drag = null;
      stage.classList.remove('dragging');
    }
    packets.forEach((p) => { if (p.phase !== 'idle') land(p); });
    packets.forEach((p) => fill(p));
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

  // 이전: 맨 뒤 봉투에 앞 기도를 써서, 오른쪽으로 빼낸 다음 맨 앞으로 가져와요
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

  // i 번째 기도부터 묶음을 새로 쥐어요. 세 장이 맨 앞 자리에 모여 있다가 wait(ms) 뒤에 제자리로 살짝 퍼져요
  const deal = (i, wait) => {
    watchers.clear();
    idx = i;
    order = [...packets];
    packets.forEach((p) => { p.phase = 'idle'; p.body.held = false; fill(p, true); });
    follow = null;
    arrange();
    if (reduce.matches) order.forEach((p, k) => p.body.put(slot(k)));
    else {
      order.forEach((p) => p.body.put(REST));
      order.slice(1).forEach((p, k) => setTimeout(() => {
        if (p.phase === 'idle' && seeds.classList.contains('on')) { p.body.to(slot(order.indexOf(p)), 0.4, 0.9); kick(); }
      }, wait + k * 60));
    }
    hand.put(REST);
    sayWhere();
  };

  const openSeeds = (p, from) => {
    opener = from;
    seeds.hidden = false;
    root.style.setProperty('--sbw', `${window.innerWidth - root.clientWidth}px`); // PC 스크롤 막대 폭
    root.classList.add('lock');
    measure();
    deal(Math.max(0, SEQ.indexOf(p)), 260);
    if (reduce.matches) holdBody.put(REST);
    else {
      // 누른 화분 상자에서 작은 묶음이 올라오며 커져요. 손은 아래에서 올라와 받아 들어요
      holdBody.put(seat(from));
      holdBody.x.go(0, 0.52, 1);
      holdBody.y.go(0, 0.52, 0.86);
      holdBody.s.go(1, 0.52, 0.94);
      hand.put({ x: 0.06 * W, y: 0.34 * H, r: 5, s: 1 });
      handLooseUntil = performance.now() + 560;
    }
    hintEl.classList.toggle('gone', flipped);
    bodies.forEach((b) => b.paint());
    requestAnimationFrame(() => requestAnimationFrame(() => seeds.classList.add('on')));
    closeBtn.focus({ preventScroll: true });
    kick();
  };

  const closeSeeds = () => {
    if (seeds.hidden || !seeds.classList.contains('on')) return;
    finishFlights();
    // 마지막으로 본 기도의 화분 상자로 돌아가요 (다 둘러봤으면 처음 누른 상자로).
    // 정원 그림이 화면을 덮고 있는 동안 목록을 그 상자가 보이는 곳으로 옮겨 둬요
    const cur = SEQ[idx];
    const card = cur.end ? opener : openList.querySelector(`.card[data-id="${cur.id}"]`);
    if (card !== opener) {
      if (card.closest('.item').hidden) showRest();
      settleList();
      card.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    seeds.classList.remove('on');
    if (!reduce.matches) {
      order.forEach((p) => p.body.to(REST, 0.28));
      holdBody.to(seat(card), 0.4);
      kick();
    }
    setTimeout(() => {
      seeds.hidden = true;
      root.classList.remove('lock');
      watchers.clear();
      card.focus({ preventScroll: true });
    }, reduce.matches ? 220 : 400);
  };

  const again = () => {
    deal(0, 90);
    if (!reduce.matches) { holdBody.put({ x: 0, y: 0.06 * H, r: 0, s: 0.98 }); holdBody.to(REST, 0.45, 0.9); }
    bodies.forEach((b) => b.paint());
    nextBtn.focus({ preventScroll: true });
    kick();
  };

  // 봉투 그림 칸의 식물이 한 단계 자라요 (자라는 영상 ④가 오면 여기서 영상을 틀어요)
  const grow = (el, step) => {
    const [cur, nxt] = el.querySelectorAll('.packetImg');
    nxt.src = plantSrc(step);
    nxt.decode().catch(() => {}).then(() => {
      nxt.classList.add('show');
      setTimeout(() => { cur.src = nxt.src; nxt.classList.remove('show'); }, reduce.matches ? 320 : 950);
    });
  };

  document.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (card) openSeeds(byId.get(card.dataset.id), card);
  });

  hold.addEventListener('click', (e) => {
    const btn = e.target.closest('.packetBtn');
    if (!btn || eatClick) return;
    const act = btn.dataset.act;
    if (act === 'close') { closeSeeds(); return; }
    if (act === 'again') { again(); return; }
    const p = SEQ[idx];
    const had = document.activeElement === btn;
    if (act === 'joy' && p.answered && !joyed.has(p.id)) {
      joyed.add(p.id);
      btn.disabled = true;
      btn.textContent = '함께 기뻐했어요';
    } else if (act === 'water' && !p.answered && !watered.has(p.id)) {
      const { before, after } = water(p);
      order[0].el.querySelector('[data-fact="water"]').textContent = `${p.count}번`;
      btn.disabled = true;
      btn.textContent = '오늘 물을 줬어요';
      if (after !== before) grow(order[0].el, after);
    } else return;
    if (had && !nextBtn.disabled) nextBtn.focus({ preventScroll: true });
  });

  // 손가락으로 맨 앞 봉투를 잡아 옆으로 밀어요. 10px 넘게 움직이면 잡고, 그다음부터 손가락과 같이 움직여요
  const rubber = (d, dim) => (d * dim * 0.55) / (dim + 0.55 * Math.abs(d)); // 끝에서는 갈수록 덜 따라와요
  stage.addEventListener('pointerdown', (e) => {
    if (drag || !seeds.classList.contains('on') || e.button !== 0) return;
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
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // 위아래는 봉투 안 글 내리기에 양보해요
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
    if (idx >= LAST) x = rubber(x, W); // 마지막 봉투는 더 넘어가지 않아요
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
  closeBtn.addEventListener('click', closeSeeds);
  document.addEventListener('keydown', (e) => {
    if (seeds.hidden) return;
    if (e.key === 'Escape') closeSeeds();
    else if (e.key === 'ArrowRight') { e.preventDefault(); flipNext(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); flipPrev(); }
    else if (e.key === 'Tab') { // 봉투 화면 안에서만 돌기
      const items = [...seeds.querySelectorAll('button')].filter((el) => !el.disabled && !el.closest('[inert], [hidden]'));
      const i = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
    }
  });
  window.addEventListener('resize', () => {
    if (seeds.hidden) return;
    measure();
    order.forEach((p, i) => { if (p.phase === 'idle' && !p.body.held) p.body.put(slot(i)); });
    bodies.forEach((b) => b.paint());
    markAll();
  });

  // scroll 은 위로 전해지지 않아서 잡는 단계에서 들어요
  hold.addEventListener('scroll', (e) => {
    if (e.target.classList && e.target.classList.contains('packetBody')) markMore(e.target);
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
  });
})();
