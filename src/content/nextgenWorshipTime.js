// 유치부·초등부·청소년부 주일 예배 시간.
// 2026년 12월부터 오전 9시에서 오전 10시 30분으로 바뀐다 (청년부는 오후 1시 30분 그대로).
// 11월 29일(주일) 9시 예배가 끝난 낮 12시(한국 시간)부터 10시 30분을 보인다. 다음 주일(12월 6일)부터 바뀐 시간이라서.
// 예전 /nextgen 페이지의 시간은 Firestore 'nextgen'에 적힌 값이다 (편집하던 관리자 화면은 부서 소개를 열면서 지웠다).
const CHANGE_AT = new Date('2026-11-29T12:00:00+09:00');

const BEFORE = { at: '09:00', time: '오전 9:00', say: '오전 9시' };
const AFTER = { at: '10:30', time: '오전 10:30', say: '오전 10시 30분' };

// at: 24시간 (다음 예배 계산), time: 목록에 크게 쓰는 시간, say: 문장에 넣는 시간
export const kidsWorshipTime = (now = new Date()) => (now >= CHANGE_AT ? AFTER : BEFORE);
