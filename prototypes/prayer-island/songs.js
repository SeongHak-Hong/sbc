// 기도 섬에 흐르는 찬송가의 목록. 여기 적힌 차례로 이어지고, 고르는 창에도 이 차례로 보여요.
// 곡을 빼거나 차례를 바꾸려면 여기만 고치면 돼요. 악보는 music.js 에 이름표(id)로, 저작권 이야기는 docs/prayer-setup.md 에 있어요.
export const SONGS = [
  { id: 'hour', title: '내 기도하는 그 시간' },
  { id: 'world', title: '참 아름다워라' },
  { id: 'love', title: '예수 사랑하심을' },
  { id: 'friend', title: '죄짐 맡은 우리 구주' },
];
/** 오늘 처음 흐를 곡: 날마다 하나씩 넘어가요 */
export const songOfDay = () => SONGS[Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) % SONGS.length].id;
