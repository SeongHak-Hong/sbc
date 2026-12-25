// 중보기도 글 자동 검사: 중보기도팀이 먼저 살펴볼 글에 표시를 붙인다. 글을 막지는 않는다 (모든 글은 팀이 읽은 뒤 섬으로 떠오른다).
//
//   · 낱말 목록 wordFlags(...글) — 서버 · 개발 화면 · 시험 파일(scripts/prayer-check.mjs)이 같이 쓴다.
//       저장하지 않고 팀 화면을 열 때마다 지금 글로 다시 본다 (팀이 글을 고치면 표시도 따라 바뀐다).
//   · OpenAI 검사 moderate(글) — 서버에서만, Cloudflare 비밀 값 OPENAI_API_KEY 가 있을 때 (docs/prayer-setup.md ⑦).
//       돌려받은 표시 이름만 기도에 적어 둔다 (aiFlags. 점수와 글은 남기지 않는다). 이름 · 열쇠 · 접속 정보는 보내지 않는다.
//       OpenAI 안내: 검사(/v1/moderations)는 무료이고, 보낸 글은 학습에 쓰지 않고 저장하지 않는다.
//       한국 개발자들의 실측(2026년 10월)에서 특정인을 겨냥한 욕은 잘 잡았지만 혼자 내뱉는 욕 · 바꿔 쓴 욕은 거의 놓쳐서
//       낱말 목록과 함께 쓴다. 3초 안에 답이 없거나 실패하면 낱말 목록만으로 받는다 (기도 부탁이 막히지 않게).
//
// 표시 (늘 이 순서로)
//   crisis  많이 힘든 마음 (content/prayer.js CRISIS · OpenAI 자해) — 공개로 부탁해도 팀만 보기로 받아 두고 109 를 안내한다
//   harm    남을 해치거나 위협하는 말 (OpenAI 괴롭힘 · 혐오 · 폭력 · 불법)
//   sexual  성적인 내용 (OpenAI)
//   swear   욕설 (낱말 목록)
//   contact 전화번호 · 계좌번호 · 주민번호 · 이메일 · 링크 · 메신저 아이디 (낱말 목록)
//   ad      광고 (낱말 목록)
import { CRISIS } from '../content/prayer.js';

export const FLAG_ORDER = ['crisis', 'harm', 'sexual', 'swear', 'contact', 'ad'];
// 여러 표시 목록을 하나로 (겹친 것은 한 번, 늘 같은 순서. null · undefined 는 건너뛴다)
export const mergeFlags = (...lists) => {
    const found = new Set(lists.flat().filter(Boolean));
    return FLAG_ORDER.filter((flag) => found.has(flag));
};

/* ── 낱말 목록 ── */
// 글자 사이에 끼운 숫자 · 영문 · 기호를 빼고 본다 (시1발 · 씨.발 · ㅅ*ㅂ).
// 띄어쓰기는 남긴다: '다시 발견했어요'가 '시발'로 걸리지 않게
const squeeze = (text) => text.replace(/[^가-힣ㄱ-ㅣ\s]/g, '');

// 욕설. 보통 글에도 나오는 말은 넣지 않거나 좁혔다:
//   시발점 · 시발역 / 영향을 미친 (미친놈만) / 위기가 닥쳐 (닥쳐는 뺌) / 불이 꺼져 (꺼져는 뺌) /
//   예수님을 좇아 (좇은 뺌, 좆만) / 껌을 씹어 (씹새 · 씹할만) / 아이가 졸라서 (졸라는 뺌) / 우리 새끼들 (새끼만으로는 안 봄)
const SWEAR = new RegExp([
    '씨[발빨팔벌뻘]', '시[발빨팔](?![점역택])', '쓰[벌빨]', '씹[새쌔색할]', '좆',
    '개[새쌔세섀][끼기키]', '개[색섹][기끼히]', '개[쉐쇄][이리끼]',
    '[병븅빙]신', '등신(?!대)', '미[친쳤]\\s?(?:놈|년|넘|새끼|개새)',
    '지랄', '존[나내니]', '염병', '썅', '쌍[놈년]', '느금', '니애미', '니미럴', '또라이', '똘아이',
    '짱깨', '쪽바리', '틀딱', '맘충', '급식충', '한남충', '김치녀', '똥남아',
    // 첫소리만 쓴 욕 (ㅠㅠ · ㅋㅋ · ㄱㅅ 같은 말은 넣지 않았다)
    'ㅅㅂ', 'ㅆㅂ', 'ㅂㅅ', 'ㅄ', 'ㅈㄹ', 'ㅈㄴ', 'ㅁㅊ', 'ㄲㅈ', 'ㅅㄲ',
].join('|'));
const ENGLISH_SWEAR = /\b(?:fuck|shit|bitch|asshole)/i;

const CONTACT = [
    // 휴대폰 · 일반 전화 · 안심번호 (010-1234-5678 · 02 123 4567 · 0505-123-4567 · +82 10 …)
    /(?:\+82[\s.-]?|(?<!\d)0)(?:1[016789]|2|[3-6][1-5]|50\d|70)[\s.-]?\d{3,4}[\s.-]?\d{4}(?!\d)/,
    // 대표번호 (1588-1234)
    /(?<!\d)1[5-8]\d{2}-\d{4}(?!\d)/,
    // 주민등록번호 모양
    /(?<!\d)\d{6}\s?-\s?[1-8]\d{6}(?!\d)/,
    // 이메일
    /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/,
    // 링크
    /(?:https?:\/\/|www\.)\S+/i,
    /[\w-]+\.(?:com|net|org|kr|io|me|ly|gl|link|site|xyz)(?![\w-])/i,
    // 메신저 아이디 ('카톡방에서 함께 기도해요'는 걸리지 않게 뒤에 오는 말까지 본다)
    /(?:카톡|카카오톡|텔레그램|텔레|오픈\s?채팅|오픈톡|라인|인스타|디엠|DM)\s*(?:아이디|ID|:|으로\s*연락|주세요|문의|추가)/i,
];
// 계좌번호: '-'로 이은 열 자리 넘는 번호 (날짜 2026-12-11 은 여덟 자리라 걸리지 않는다) · 붙여 쓴 열 자리 넘는 숫자
const longNumber = (text) => (text.match(/\d+(?:-\d+)+|\d{10,}/g) ?? []).some((run) => run.replace(/-/g, '').length >= 10);

// 광고 ('대출 이자 때문에 힘들어요' · '교회에서 무료 상담을 받았어요' 같은 기도는 걸리지 않게 뒤에 오는 말까지 본다)
const AD = /카지노|바카라|토토\s?사이트|슬롯\s?사이트|리딩방|급전\s?(?:대출|문의)|대출\s?(?:상담|문의|가능|승인)|부업\s?(?:모집|문의)|수익\s?보장|고수익|재택\s?알바|홍보\s?문의|광고\s?문의/;

// 글 여럿(기도 글 · 이름 등)을 함께 보고 표시 목록을 돌려준다
export const wordFlags = (...texts) => {
    const text = texts.filter((t) => typeof t === 'string' && t).join('\n');
    if (!text) return [];
    const squeezed = squeeze(text);
    const found = new Set();
    if (CRISIS.test(text) || CRISIS.test(squeezed)) found.add('crisis');
    if (SWEAR.test(squeezed) || ENGLISH_SWEAR.test(text)) found.add('swear');
    if (CONTACT.some((re) => re.test(text)) || longNumber(text)) found.add('contact');
    if (AD.test(text)) found.add('ad');
    return mergeFlags([...found]);
};

/* ── OpenAI 검사 ── */
const MODERATIONS = 'https://api.openai.com/v1/moderations';
export const OPENAI_MODEL = 'omni-moderation-latest';
export const CHECK_TIMEOUT_MS = 3000;
// OpenAI 검사를 시작하는 때: 처리방침(src/content/legal.js)에 알린 날. 그 전에는 글을 밖으로 보내지 않고 낱말 목록으로만 살핀다
export const AI_CHECK_FROM = Date.parse('2027-01-01T00:00:00+09:00');
export const aiCheckOn = (now = Date.now()) => now >= AI_CHECK_FROM;
// OpenAI 검사 항목 → 표시
const AI_FLAG = {
    'self-harm': 'crisis',
    'self-harm/intent': 'crisis',
    'self-harm/instructions': 'crisis',
    harassment: 'harm',
    'harassment/threatening': 'harm',
    hate: 'harm',
    'hate/threatening': 'harm',
    violence: 'harm',
    'violence/graphic': 'harm',
    illicit: 'harm',
    'illicit/violent': 'harm',
    sexual: 'sexual',
    'sexual/minors': 'sexual',
};

// 글 하나를 OpenAI 에 묻는다 → { flags, categories, scores, model }. 실패하면 오류를 던진다
// (오류 말에는 글이나 키를 넣지 않는다: OpenAI 가 돌려주는 설명에 키 일부가 들어 있을 수 있어 code · type 만 쓴다)
export const moderate = async (text, { apiKey, fetch: send = (...args) => globalThis.fetch(...args), timeoutMs = CHECK_TIMEOUT_MS } = {}) => {
    if (!apiKey) throw new Error('OpenAI 키가 없어요');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await send(MODERATIONS, {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: OPENAI_MODEL, input: String(text) }),
            signal: controller.signal,
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) {
            throw new Error(`OpenAI 검사 ${response.status} ${data?.error?.code ?? data?.error?.type ?? ''}`.trim());
        }
        const result = data?.results?.[0];
        if (!result?.categories) throw new Error('OpenAI 검사 결과를 읽지 못했어요');
        const flags = mergeFlags(Object.entries(result.categories).filter(([, on]) => on === true).map(([name]) => AI_FLAG[name]));
        return { flags, categories: result.categories, scores: result.category_scores ?? {}, model: data.model ?? OPENAI_MODEL };
    } catch (error) {
        if (error?.name === 'AbortError') throw new Error(`OpenAI 검사가 ${timeoutMs / 1000}초 안에 끝나지 않았어요`);
        throw error;
    } finally {
        clearTimeout(timer);
    }
};
