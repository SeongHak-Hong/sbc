// 다음세대 부서 소개 '사진첩' 장면. 한 장면 = 펼친 두 쪽에 깔린 큰 사진(a) + 손글씨 메모(t 제목, d 부서나 때)
// 폴라로이드는 사진을 가려 거슬려서 뺐다 (2026-11-27).
// 지금 사진은 시안용 미드저니 사진(2026-11-27). 게시하기 전에 교회에서 찍은 실제 사진(공개 동의 받은 것)으로 바꾼다.
// 12번 '그때 그 아이가'(이 교회에서 자라 선생님이 된 청년의 지금과 어릴 적)는 실제 사진이 오면 끝에 넣는다. 받을 사진 목록: docs/nextgen-story.md '⑥ 사진첩'
import a01 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-01-welcome.webp';
import a02 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-02-class.webp';
import a03 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-03-singing.webp';
import a04 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-04-new-friend.webp';
import a05 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-05-picnic.webp';
import a06 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-06-bible-school.webp';
import a07 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-07-retreat.webp';
import a08 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-08-talent-market.webp';
import a09 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-09-tteokbokki.webp';
import a10 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-10-exam-cheer.webp';
import a11 from '../assets/nextgen/shintanjin-baptist-church-nextgen-album-11-christmas.webp';

export const NEXTGEN_ALBUM = [
    { t: '이름부터 불러요', d: '주일 아침', a: a01 },
    { t: '반 모임', d: '초등부', a: a02 },
    { t: '함께 찬양해요', d: '유치부', a: a03 },
    { t: '새 친구를 맞던 날', d: '새 학년', a: a04 },
    { t: '소풍', d: '봄', a: a05 },
    { t: '성경학교', d: '여름', a: a06 },
    { t: '수련회', d: '청소년부·청년부', a: a07 },
    { t: '달란트 잔치', d: '초등부', a: a08 },
    { t: '떡볶이데이', d: '매주 목요일', a: a09 },
    { t: '수능 응원', d: '11월', a: a10 },
    { t: '성탄절', d: '12월', a: a11 },
];
