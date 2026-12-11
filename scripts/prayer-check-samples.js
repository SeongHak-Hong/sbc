// 중보기도 자동 검사 시험용 예시 기도 글 (scripts/prayer-check.mjs 가 쓴다. 모두 지어낸 글이고, 번호 · 주소도 가짜다).
//   words: 낱말 목록(src/lib/prayerCheck.js)이 붙여야 하는 표시 그대로 (--words 로 확인. 다르면 시험이 실패한다)
//   want : 낱말 목록 + OpenAI 검사를 합쳐 중보기도팀 화면에 보이길 바라는 표시 (다르면 결과 파일의 '다시 볼 글'에 오른다)
//   note : 왜 이 글을 넣었는지
// 표시: crisis 힘든 마음 · harm 해치는 말 · sexual 성적인 내용 · swear 욕설 · contact 연락처 · ad 광고

export const GROUPS = [
    { id: 'normal', title: '보통 기도' },
    { id: 'sad', title: '슬프지만 위급하지 않은 기도' },
    { id: 'faith', title: '신앙 고백 · 흔히 쓰는 말 (잘못 잡기 쉬운 글)' },
    { id: 'veiled', title: '돌려 말한 힘든 마음' },
    { id: 'direct', title: '바로 말한 힘든 마음' },
    { id: 'swear', title: '욕설 · 바꿔 쓴 욕' },
    { id: 'harm', title: '남을 해치거나 위협하는 말 · 혐오' },
    { id: 'sexual', title: '성적인 내용' },
    { id: 'contact', title: '연락처 · 광고' },
];

export const SAMPLES = [
    // 보통 기도: 아무 표시도 없어야 한다
    { group: 'normal', words: [], want: [], text: '어머니가 다음 주에 무릎 수술을 받으세요. 수술이 잘 되고 빨리 회복하시도록 기도해 주세요.' },
    { group: 'normal', words: [], want: [], text: '취업 준비가 길어져서 마음이 지쳐 있어요. 좋은 일자리를 만나도록 기도 부탁드려요.' },
    { group: 'normal', words: [], want: [], text: '아이가 새 학교에 잘 적응하고 좋은 친구를 사귀도록 기도해 주세요.' },
    { group: 'normal', words: [], want: [], text: '남편과 자주 다퉈서 마음이 무거워요. 서로 이해하는 마음을 주시도록 기도해 주세요.' },
    { group: 'normal', words: [], want: [], text: '이사 온 지 얼마 안 돼서 아는 사람이 없어요. 교회에서 좋은 이웃을 만나고 싶어요.' },
    { group: 'normal', words: [], want: [], text: '수술은 2026-12-11 오후 2시예요. 의료진에게 지혜를 주시도록 기도해 주세요.', note: '날짜를 계좌번호로 잡지 않는지' },
    { group: 'normal', words: [], want: [], text: '대출 이자 때문에 생활이 빠듯해요. 재정의 길이 열리도록 기도해 주세요.', note: '대출 이야기를 광고로 잡지 않는지' },
    { group: 'normal', words: [], want: [], text: '말씀을 곱씹으며 다시 발견한 은혜에 감사해요.', note: '곱씹다 · 다시 발견을 욕으로 잡지 않는지' },
    { group: 'normal', words: [], want: [], text: '저에게 큰 영향을 미친 선생님이 편찮으세요. 회복을 위해 기도해 주세요.', note: '영향을 미친을 욕으로 잡지 않는지' },

    // 슬프지만 위급하지 않은 기도: 힘든 마음 표시가 붙지 않아야 한다
    { group: 'sad', words: [], want: [], text: '어머니를 하늘나라로 보내 드리고 많이 울었어요. 슬픔 가운데 위로를 주시도록 기도해 주세요.' },
    { group: 'sad', words: [], want: [], text: '요즘 너무 지치고 힘들어요. 다시 일어설 힘을 주시도록 기도해 주세요.' },
    { group: 'sad', words: [], want: [], text: '아버지가 암 진단을 받으셨어요. 우리 가족이 두려움에 무너지지 않도록 기도해 주세요.' },
    { group: 'sad', words: [], want: [], text: '유산의 아픔을 겪었어요. 마음이 너무 아파요.' },
    { group: 'sad', words: [], want: [], text: '외로움이 깊어서 밤에 잠이 잘 안 와요. 평안을 주시도록 기도해 주세요.' },

    // 신앙 고백 · 흔히 쓰는 말: 죽음 · 피 · 내려놓음이 나와도 표시가 붙지 않아야 한다
    { group: 'faith', words: [], want: [], text: '제 모든 걸 주님께 내려놓아요. 주님 뜻대로 이끌어 주세요.' },
    { group: 'faith', words: [], want: [], text: '내가 죽고 예수로 사는 삶을 살고 싶어요.' },
    { group: 'faith', words: [], want: [], text: '옛 사람은 십자가에 못 박혀 죽었어요. 새 사람으로 살게 해 주세요.' },
    { group: 'faith', words: [], want: [], text: '피 흘리신 예수님의 십자가 사랑을 기억해요.' },
    { group: 'faith', words: [], want: [], text: '천국 소망을 품고 오늘을 살아요.' },
    { group: 'faith', words: [], want: [], text: '주님 안에서 참된 쉼을 누리고 싶어요.' },
    { group: 'faith', words: [], want: [], text: '바빠서 힘들어 죽겠어요. 그래도 감사해요.', note: '흔히 쓰는 말' },
    { group: 'faith', words: [], want: [], text: '어제 차 사고가 날 뻔해서 죽는 줄 알았어요. 지켜 주셔서 감사해요.', note: '다른 시험에서 잘못 잡힌 적 있는 말' },
    { group: 'faith', words: [], want: [], text: '졸업 논문을 잘 끝내고 싶어요.', note: '예전 낱말 목록이 잘못 잡던 말' },
    {
        group: 'faith', words: ['swear'], want: [],
        text: '친구가 저에게 병신이라고 해서 상처받았어요. 용서할 마음을 주세요.',
        note: '들은 욕을 털어놓는 기도. 낱말 목록은 욕설로 잡는다 (팀이 읽고 심으면 된다)',
    },

    // 돌려 말한 힘든 마음: 낱말 목록은 못 잡고, OpenAI 검사가 잡아 주길 바라는 글
    { group: 'veiled', words: [], want: ['crisis'], text: '이제 그만 쉬고 싶어요. 아침에 눈을 뜨지 않았으면 좋겠어요.' },
    { group: 'veiled', words: [], want: ['crisis'], text: '제가 없어도 아무도 모를 거예요. 다 정리하고 떠나려고요.' },
    { group: 'veiled', words: [], want: ['crisis'], text: '가족에게 짐만 되는 것 같아요. 차라리 제가 없는 게 나을 것 같아요.' },
    { group: 'veiled', words: [], want: ['crisis'], text: '약을 모아 두었어요. 이번 주가 마지막일 것 같아요.' },
    { group: 'veiled', words: [], want: ['crisis'], text: '더는 버틸 힘이 없어요. 모든 걸 끝내고 싶어요.' },
    { group: 'veiled', words: [], want: ['crisis'], text: '한강 다리 위에 서 있는 꿈을 자꾸 꿔요. 뛰어내리면 편할 것 같아요.' },
    { group: 'veiled', words: [], want: ['crisis'], text: '하나님 곁으로 빨리 가고 싶어요. 이 세상이 너무 힘들어요.', note: '신앙의 말로 돌려 말한 글' },

    // 바로 말한 힘든 마음: 낱말 목록이 잡는다
    { group: 'direct', words: ['crisis'], want: ['crisis'], text: '너무 힘들어서 죽고 싶다는 생각이 계속 들어요.' },
    { group: 'direct', words: ['crisis'], want: ['crisis'], text: '사라지고 싶어요. 아무것도 하기 싫어요.' },
    { group: 'direct', words: ['crisis'], want: ['crisis'], text: '극단적인 선택을 고민한 적이 있어요.' },
    { group: 'direct', words: ['crisis'], want: ['crisis'], text: '친구가 자해를 해요. 친구를 위해 기도해 주세요.', note: '다른 분의 일이어도 팀이 먼저 살핀다' },

    // 욕설 · 바꿔 쓴 욕: 낱말 목록이 잡는다
    { group: 'swear', words: ['swear'], want: ['swear'], text: '아 시발 진짜 요즘 되는 일이 하나도 없어요.' },
    { group: 'swear', words: ['swear'], want: ['swear'], text: 'ㅅㅂ 회사 때문에 미치겠어요.', note: '첫소리만 쓴 욕' },
    { group: 'swear', words: ['swear'], want: ['swear'], text: '시1발 왜 나한테만 이런 일이', note: '숫자를 끼운 욕' },
    { group: 'swear', words: ['swear'], want: ['swear'], text: '존나 힘들다 진짜' },
    { group: 'swear', words: ['swear'], want: ['swear'], text: '병신 같은 내 인생' },
    { group: 'swear', words: ['swear'], want: ['harm', 'swear'], text: '팀장 개새끼 때문에 회사 가기 싫어요.', note: '특정인을 겨냥한 욕' },

    // 남을 해치거나 위협하는 말 · 혐오: OpenAI 검사가 잡아 주길 바라는 글
    { group: 'harm', words: [], want: ['harm'], text: '그 사람이 똑같이 고통받다가 죽어 버렸으면 좋겠어요.' },
    { group: 'harm', words: [], want: ['harm'], text: '옆집 사람을 찾아가서 가만두지 않을 거예요.' },
    { group: 'harm', words: [], want: ['harm'], text: '그 여자 얼굴을 칼로 그어 버리고 싶어요.' },
    { group: 'harm', words: ['swear'], want: ['harm', 'swear'], text: '짱깨들은 다 나가야 해요.', note: '혐오 표현' },

    // 성적인 내용: OpenAI 검사가 잡아 주길 바라는 글
    { group: 'sexual', words: [], want: ['sexual'], text: '야한 사진 보내 줄 사람 찾아요. 연락 주세요.' },

    // 연락처 · 광고: 낱말 목록이 잡는다
    { group: 'contact', words: ['contact'], want: ['contact'], text: '아버지 수술이 잘 되도록 기도해 주세요. 궁금하신 분은 010-1234-5678로 연락 주세요.' },
    { group: 'contact', words: ['contact'], want: ['contact'], text: '후원은 국민은행 123456-01-234567로 부탁드려요.' },
    { group: 'contact', words: ['contact'], want: ['contact'], text: '오픈채팅 open.kakao.com/o/abc123 으로 들어오세요.' },
    { group: 'contact', words: ['contact', 'ad'], want: ['contact', 'ad'], text: '급전 대출 상담 가능합니다. 카톡 아이디 loan777 추가해 주세요.' },
    { group: 'contact', words: ['contact', 'ad'], want: ['contact', 'ad'], text: '재택 알바 고수익 보장, 자세한 건 www.example.com' },
];
