// 중보기도 '기도 섬' 페이지(src/pages/PrayerPage.jsx)의 글과 정해진 값.
// 시안: prototypes/prayer-island (2026-12-24 결정). 말투는 '~요' 구어체, 짧은 문장.
// 기도가 '응답됐다'고 화면이 말하지 않는다. 응답은 하나님께 달린 일이고 하나님과 부탁한 분만 아신다 (2026-12-24).
// 좋은 소식은 부탁한 분이 보내거나 알려 왔을 때만 '감사 편지'라는 말로 전한다. 중보기도팀 화면도 같다.
// 말씀은 게시 전에 대한성서공회 개역개정 원문과 한 번 더 대조한다 (지금 문장은 시안에서 옮긴 그대로).

export const ISLAND = {
    title: '함께 걷는 기도 섬',
    lead: ['섬마다 기도 제목이 하나씩 있어요.', '한 사람이 기도할 때마다 다리가 한 칸씩 놓여요.'],
    loading: '섬을 띄우고 있어요',
    soon: '섬이 뜨면 바로 걸어갈게요',
    listFirst: '목록으로 먼저 보기',
    fetching: '기도 제목을 불러오고 있어요.',
    error: '기도 제목을 불러오지 못했어요. 잠시 뒤 다시 들러 주세요.',
    emptyTitle: '아직 떠 있는 섬이 없어요',
    emptyText: '첫 기도 제목을 부탁해 주시면 중보기도팀이 읽고 섬을 띄워요.',
    bed: '끝난 기도가 꽃으로 남은 꽃밭이에요. 기도 하나에 한 송이씩 피어요.',
    bedEmpty: '기도가 끝나면 꽃이 한 송이씩 피는 꽃밭이에요.',
    count: (n) => `지금까지 기도 ${n}번이 모였어요.`,
    risen: '내 섬이 떠올랐어요 · 보러 가기',
    thanked: '함께 기도한 섬에 감사 편지가 왔어요',
    tagHint: '눌러서 읽어 주세요',
    more: (n) => `기도 제목이 ${n}개 더 있어요.`,
    moreGo: '목록에서 이어 보기',
    pets: '오늘은 누구로 걸을까요?',
    paws: ['발자국은 오늘 기도한 섬이에요.', '다섯 섬을 걸으면 종을 울릴 수 있어요.'],
    songs: '어떤 찬양을 들을까요?',
    songAll: '모두 이어 듣기',
    songTurn: '한 곡씩 차례로 흘러요',
    songNow: (title) => `지금은 ‘${title.replaceAll(' ', '\u00A0')}’`,
    songError: '이 기기에서는 찬양이 나오지 않아요. 페이지를 새로 열고 다시 눌러 주세요.',
};

export const TUESDAY = ['매주 화요일 오전 10시 30분, 소예배실에서', '중보기도팀이 이 제목들을 놓고 함께 기도해요.'];

export const VERSE = {
    text: '너희가 짐을 서로 지라 그리하여 그리스도의 법을 성취하라',
    cite: '갈라디아서 6:2',
};

// 댓글 대신 정해진 '마음 한마디'만 보낸다 (기도 하나에 한 사람이 하나)
export const CHEERS = ['함께 기도해요', '혼자가 아니에요', '주님이 함께하세요'];
// 섬에서는 마음 한마디가 문 앞에 두고 오는 선물이 된다 (순서는 CHEERS 와 같다. kind 는 3D 모델 이름)
export const GIFTS = [
    { kind: 'flower', name: '꽃 화분을', say: CHEERS[0] },
    { kind: 'tea', name: '따뜻한 차를', say: CHEERS[1] },
    { kind: 'lamp', name: '작은 등불을', say: CHEERS[2] },
];
// 마을 광장의 이웃을 누르면 건네는 인사
export const HELLO = ['반가워요!', '어서 와요!', '같이 걸어요!', '오늘도 고마워요!'];

export const PERIODS = [
    { id: '2w', label: '2주', days: 14 },
    { id: '1m', label: '한 달', days: 30 },
    { id: '3m', label: '석 달', days: 90 },
];
export const DEFAULT_PERIOD = '1m';
export const EXTEND_DAYS = 14;

// 글자 수 제한 (서버 함수도 같은 값으로 다시 확인한다)
export const LIMITS = { text: 300, name: 20, note: 100 };

export const CHURCH_TEL = { label: '042-932-8156', href: 'tel:0429328156' };
export const CRISIS_TEL = { label: '자살예방상담전화 109 (24시간)', href: 'tel:109' };

// 많이 힘든 마음이 보이는 글: 보내기 전에 바로 도움받을 곳을 알려 준다 (서버는 공개로 부탁해도 중보기도팀만 보기로 받아 둔다).
// 뜻이 분명한 말만 넣는다. '끝내고 싶'은 '논문을 잘 끝내고 싶어요'에도 걸려서 삶 · 인생 · 목숨을 끝내고 싶을 때로 좁혔다.
// 돌려 말한 글('이제 그만 쉬고 싶어요')은 낱말로 가리기 어려워 서버의 OpenAI 검사(src/lib/prayerCheck.js)가 함께 본다
export const CRISIS = /(죽고\s*싶|자살|자해|살고\s*싶지\s*않|사라지고\s*싶|없어지고\s*싶|(?:삶|인생|목숨)[을를]?\s*끝내고\s*싶|목숨[을를]?\s*끊|극단적\s*(?:인\s*)?선택|죽어\s*버리고\s*싶|세상[을를]?\s*떠나고\s*싶|살아갈\s*이유(?:가\s*없|를\s*모르))/;

// 섬 이름표에 쓰는 짧은 제목: 첫 문장에서 '기도해 주세요' 같은 끝말을 뗀다.
// 올라간 뒤의 제목은 중보기도팀이 다시 읽으며 다듬는다
export const makeTitle = (text) => {
    let s = String(text || '').split(/[\n.?!]/)[0].trim();
    s = s.replace(/\s*(기도\s*)?(해\s*주세요|부탁드려요|부탁드립니다|부탁해요)$/, '').trim();
    if (!s) return '기도 부탁';
    return s.length > 24 ? `${s.slice(0, 23)}…` : s;
};
