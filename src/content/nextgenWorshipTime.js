// 유치부·초등부·중고등부 주일 예배 시간.
// 2026년 12월부터 오전 9시에서 오전 10시 30분으로 바뀐다 (청년부는 오후 1시 30분 그대로).
// 미리 배포해도 11월에는 9시, 12월 1일(한국 시간)부터는 10시 30분이 보이도록 날짜로 고른다.
// /nextgen 페이지의 시간은 관리자 화면(다음세대 관리)에 적은 값이라 거기서 따로 바꾼다.
const CHANGE_AT = new Date('2026-12-01T00:00:00+09:00');

const BEFORE = { at: '09:00', time: '오전 9:00', say: '오전 9시' };
const AFTER = { at: '10:30', time: '오전 10:30', say: '오전 10시 30분' };

// at: 24시간 (다음 예배 계산), time: 목록에 크게 쓰는 시간, say: 문장에 넣는 시간
export const kidsWorshipTime = (now = new Date()) => (now >= CHANGE_AT ? AFTER : BEFORE);
