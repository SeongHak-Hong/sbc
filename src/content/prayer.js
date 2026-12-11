// 중보기도 '기도 정원' 페이지(src/pages/PrayerPage.jsx)의 글과 정해진 값.
// 시안: prototypes/prayer-options A안 (2026-12-10 결정). 말투는 '~요' 구어체, 짧은 문장.
// 말씀은 게시 전에 대한성서공회 개역개정 원문과 한 번 더 대조한다 (지금 문장은 시안에서 옮긴 그대로).

export const GARDEN = {
    title: ['함께 물 주는', '기도 정원'],
    lead: '기도 제목 하나하나가 작은 씨앗이에요. 기도할 때마다 물을 주고, 자라게 하시는 하나님을 함께 기다려요.',
    today: '오늘 물 준 화분',
    hint: '물을 적게 받은 화분부터 놓았어요.',
    answeredTitle: '응답의 꽃',
    loading: '기도 정원을 불러오고 있어요.',
    error: '기도 정원을 불러오지 못했어요. 잠시 뒤 다시 들러 주세요.',
    emptyTitle: '아직 심은 기도가 없어요.',
    emptyText: '첫 기도 제목을 부탁해 주시면 중보기도팀이 읽고 정원에 심어요.',
};

export const TUESDAY = '매주 화요일 오전 10시 30분, 소예배실에서 중보기도팀이 이 기도 제목들을 들고 함께 기도해요.';

export const VERSE = {
    text: '나는 심었고 아볼로는 물을 주었으되 오직 하나님은 자라나게 하셨나니',
    cite: '고린도전서 3:6',
};

// 댓글 대신 정해진 '마음 한마디'만 보낸다 (기도 하나에 한 사람이 하나)
export const CHEERS = ['함께 기도해요', '혼자가 아니에요', '주님이 함께하세요'];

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

// 화분 이름표에 쓰는 짧은 제목: 첫 문장에서 '기도해 주세요' 같은 끝말을 뗀다.
// 올라간 뒤의 제목은 중보기도팀이 다시 읽으며 다듬는다
export const makeTitle = (text) => {
    let s = String(text || '').split(/[\n.?!]/)[0].trim();
    s = s.replace(/\s*(기도\s*)?(해\s*주세요|부탁드려요|부탁드립니다|부탁해요)$/, '').trim();
    if (!s) return '기도 부탁';
    return s.length > 24 ? `${s.slice(0, 23)}…` : s;
};
