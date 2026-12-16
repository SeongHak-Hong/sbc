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
        <span class="cardText"><span class="cardTitle">${p.title}</span><span class="cardMeta">${metaOf(p)}</span></span>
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
    if (card) openSheet(byId.get(card.dataset.id), card);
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
    const before = stageOf(current);
    current.count += 1;
    watered.add(current.id);
    const after = stageOf(current);
    renderToday();
    setWaterButton();
    document.getElementById('sheetMeta').textContent = sheetMetaOf(current);
    const card = document.querySelector(`.card[data-id="${current.id}"]`);
    card.setAttribute('aria-label', `${current.title}. ${metaOf(current)}`);
    card.querySelector('.cardMeta').textContent = metaOf(current);
    if (after !== before) {
      next.src = plantSrc(after);
      next.decode().catch(() => {}).then(() => {
        next.classList.add('show');
        card.querySelector('.plant').src = plantSrc(after);
        setTimeout(() => { img.src = next.src; next.classList.remove('show'); }, reduce.matches ? 320 : 950);
      });
    }
  });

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
