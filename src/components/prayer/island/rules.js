// 기도 섬의 약속: 다리 칸 수, 길에 띄우는 섬, 섬의 생김새, 이름표에 적는 말.
// 3D 없이도 쓰는 값이라(목록 · 중보기도팀 화면) three.js 는 여기서 부르지 않는다.
//
// 다리: 첫 칸은 중보기도팀이 놓고, 이웃이 기도할 때마다 한 칸씩 놓인다. 열두 칸이면 집까지 이어지고, 그 뒤로는 다리 옆에 꽃이 핀다.
// 기도가 '응답됐다'고 말하지 않는다. 다리가 이어진 것은 '함께 기도했다'는 뜻까지만이고, 좋은 소식은 부탁한 분의 '감사 편지'로만 전한다.
import { SAMPLE } from '../../../content/prayer';

export const BRIDGE = 12;
export const GOAL = 5; // 하루에 걷는 섬 (발자국 다섯 개)
export const PATH = 12; // 길에 띄우는 섬 수. 더 있으면 목록에서 모두 볼 수 있다
export const PATH_MAX = 16; // 내 기도를 끼워 넣어도 넘지 않는 수 (world.js 가 이만큼 자리를 잡아 둔다)
const HOUSES = 6; // 집 모양 여섯 채
export const LOOKS = HOUSES * 2; // 섬의 생김새 가짓수 (집 여섯 채 × 지붕 · 문 색 두 벌)

// 함께 걷는 동물. 가까이 보는 조각은 models/pet-<이름>.glb, 얼굴 그림은 models/pets
export const PETS = ['lamb', 'bear', 'rabbit', 'cat', 'dog', 'fox'];
export const PET_NAMES = { rabbit: '토끼', bear: '곰', lamb: '어린양', cat: '고양이', dog: '강아지', fox: '여우' };

export const isOpen = (p) => p.status === 'open';
export const isThanks = (p) => p.status === 'answered';
/** 예시 섬 (content/prayer.js SAMPLE_ISLES): 화면에만 있고 어디에도 세지 않는다 */
export const isSample = (p) => Boolean(p.sample);
export const isPending = (p) => p.status === 'pending';
/** 놓인 칸 수 = 중보기도팀의 첫 칸 + 이웃들의 기도 */
export const planksOf = (p) => (isPending(p) ? 0 : (p.count || 0) + 1);

/** 섬의 생김새(0~11): 기도마다 늘 같은 섬이 되도록 id 로 정한다. 내 섬은 언제 와도 같은 모습 */
export const lookOf = (id) => [...String(id)].reduce((acc, ch) => (Math.imul(acc, 31) + ch.charCodeAt(0)) >>> 0, 7) % LOOKS;

const houseOf = (id) => lookOf(id) % HOUSES;

/** 이름표와 목록에 적는 짧은 말 */
export const metaOf = (p) => {
    if (isPending(p)) return '확인 중';
    if (isThanks(p)) return '감사 편지가 왔어요';
    const n = planksOf(p);
    if (n > BRIDGE) return `기도 ${n}번이 모였어요`;
    return n === BRIDGE ? '다리가 이어졌어요' : `다리 ${n}칸`;
};
export const whoOf = (p) => {
    if (isSample(p)) return SAMPLE.who;
    return p.mine ? '내 기도' : p.name || '익명';
};
/** 화면 낭독기가 읽는 말 */
export const labelOf = (p, prayed) => [
    p.mine || isSample(p) ? whoOf(p) : null,
    p.title,
    isOpen(p) && planksOf(p) < BRIDGE ? `다리 열두 칸 가운데 ${planksOf(p)}칸` : metaOf(p),
    prayed ? (isSample(p) ? SAMPLE.tried : '오늘 기도했어요') : null,
].filter(Boolean).join('. ');

/**
 * 줄 세우기 (페이지에 들어왔을 때 한 번만. 기도할 때마다 섬이 자리를 옮기면 누르려던 섬이 달아난다).
 * 기도가 적은 섬부터, 곧 이어질 다리를 사이사이에, 감사 편지가 온 섬은 넷에 하나쯤. 오늘 이미 기도한 섬은 뒤로.
 */
export const walkOrder = (prayers, prayed = new Set()) => {
    const open = prayers.filter(isOpen).sort((a, b) => Number(prayed.has(a.id)) - Number(prayed.has(b.id))
        || planksOf(a) - planksOf(b)
        || String(a.createdAt).localeCompare(String(b.createdAt)));
    const near = open.filter((p) => !prayed.has(p.id) && planksOf(p) >= BRIDGE - 4 && planksOf(p) < BRIDGE).reverse();
    const thanks = prayers.filter(isThanks).sort((a, b) => String(b.answeredAt).localeCompare(String(a.answeredAt)));
    const order = [];
    const used = new Set();
    const take = (list) => {
        const p = list.find((x) => !used.has(x.id));
        if (p) {
            used.add(p.id);
            order.push(p.id);
        }
        return Boolean(p);
    };
    const turns = [open, near, open, thanks];
    for (let i = 0; take(turns[i % 4]) || take(open) || take(thanks); i += 1);
    return order;
};

/**
 * 길에 띄울 섬: 앞에서부터 PATH 개. 거기 들지 못한 내 기도와, 함께 기도한 뒤 감사 편지가 온 섬(letters)은 다섯째 자리에 끼워 넣는다.
 * 똑같은 집이 나란히 서지 않도록, 앞 섬과 집이 같으면 뒤에 있는 다른 집 섬과 자리를 바꾼다.
 */
export const pathOf = (order, mine = new Set(), letters = new Set()) => {
    const path = order.slice(0, PATH);
    const rest = order.slice(PATH);
    const left = [...rest.filter((id) => mine.has(id)), ...rest.filter((id) => letters.has(id) && !mine.has(id))].slice(0, PATH_MAX - PATH);
    path.splice(4, 0, ...left);
    for (let i = 1; i < path.length; i += 1) {
        const before = houseOf(path[i - 1]);
        const j = houseOf(path[i]) === before ? path.findIndex((id, k) => k > i && houseOf(id) !== before) : -1;
        if (j > 0) [path[i], path[j]] = [path[j], path[i]];
    }
    return path;
};
