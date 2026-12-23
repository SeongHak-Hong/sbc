# 기도 섬 친구들: 그림에서 3D로

기도 섬의 동물 여섯을 미드저니 그림을 보고 한 마리씩 3D로 빚었어요. 여섯 마리 모두 섬에 들어갔어요 (2026-12-24).
나란히 놓고 보는 화면: `prototypes/prayer-island/characters.html`

## 여섯 친구의 얼굴

작은 화면에서도 누구인지 알아볼 수 있게 눈 모양, 몸 윤곽, 옷 색을 모두 다르게 잡았어요.
편지 옆에 서 있는 동물이라 소리 내어 웃는 얼굴은 쓰지 않아요. 기도할 때는 여섯 모두 눈을 감고 두 손을 모아요.

| 동물 | 성격 | 평소 얼굴 | 기쁠 때 | 옷과 물건 |
| --- | --- | --- | --- | --- |
| 어린양 | 졸려요 | 반달 눈, 시큰둥한 입 | 눈이 웃어요 | 뜨개 목도리, 작은 가방 |
| 곰 | 느긋해요 | 멀찍이 떨어진 콩알 눈, 잔잔한 미소 | 볼이 볼록해져요 | 물 빠진 파란 멜빵바지, 등에 멘 바구니 |
| 토끼 | 잘 놀라요 | 동그랗게 뜬 큰 눈, 작은 동그라미 입 | 접힌 귀가 쫑긋 서요 | 산호색 앞치마 원피스, 귀 옆 데이지 |
| 고양이 | 새침해요 | 가늘게 뜨고 옆을 보는 눈, 한쪽만 올라간 눈썹 | 안 웃는 척 입꼬리만 올려요 | 보라 줄무늬 스웨터, 비스듬한 베레모 |
| 강아지 | 다정해요 | 초승달처럼 감은 눈웃음 | 꼬리를 흔들어요 | 노란 비옷, 짧은 장화 |
| 여우 | 수줍어요 | 작은 눈, 걱정스러운 눈썹, 빨간 볼 | 볼이 더 빨개져요 | 청록색 집배원 모자, 큰 편지 가방 |

## 고른 그림

원본은 `originals/prototypes/prayer-island/characters/`에 있어요 (저장소에는 올리지 않아요). 3D는 위 표가 아니라 고른 그림을 따랐어요.

| 동물 | 작업 번호 | 문장과 다르게 나온 점 |
| --- | --- | --- |
| 곰 | `d7620deb-6af3-4842-a058-8dbdcf96fa5d` | 멜빵바지가 파랑이 아니라 연한 쑥색 |
| 토끼 | `601e4198-a896-4d7e-b72f-5248c6fc289d` | 두 귀가 모두 서 있음 |
| 고양이 | `531f69a4-36a8-4352-8be7-d0a16760ff32` | 웃는 입 대신 살짝 찡그린 입 |
| 강아지 | `3718c99c-e153-4664-a4c0-0200be2ffe73` | 거의 그대로 |
| 여우 | `24a334b6-8084-47cb-93f4-2a275f664804` | 모자에 편지 대신 음표 |

## 뽑는 법

1. 곰부터 한 번 뽑아 보고, 양과 한 가족처럼 보이면 나머지 넷을 뽑아요.
2. 한 마리에 한 장씩 골라 주세요. 앞·옆·뒤의 옷과 색이 서로 같고, 팔이 몸에서 떨어져 있고, 눈과 입이 또렷한 그림이 3D로 옮기기 좋아요.
3. 양을 너무 닮게 나오면(단발 같은 털, 처진 귀) `--sw 50`으로 낮추고, 그림체가 다르면 `--sw 200`으로 올려요.
4. 손에 든 물건은 넣지 않아요. 기도할 때 두 손을 모아야 해서, 몸에 걸치거나 멘 물건만 써요.

문장은 양을 뽑은 것 그대로예요. 동물, 귀, 표정, 옷, 물건만 바꿨어요.
`--sref`는 양 그림 한 장으로 바꿨어요. 처음 문장에 넣은 세 장(꽃 모자 병아리, 연잎 쓴 개구리, 뿔난 오렌지)은 다른 작가의 캐릭터로 보여서, 교회 홈페이지에 공개로 쓰는 그림에는 쓰지 않는 게 좋아요.

## 곰: 느긋해요

```
character design turnaround sheet of one cute chubby brown bear villager, the same character shown three times: front view, side view, back view, full body, standing straight with arms slightly away from the body, tiny round body with an oversized head, tiny round ears, small dot eyes set far apart, calm little smile, faded blue dungarees with one strap down, small wicker basket on the back, matte clay toy look, simple chunky shapes, soft pastel colors, even studio light, plain white background --ar 3:2 --raw --sref https://cdn.midjourney.com/7d97cfd0-927a-4f2a-bf15-4d910858e328/0_2.png --sw 100 --v 9
```

## 토끼: 잘 놀라요

```
character design turnaround sheet of one cute white rabbit villager, the same character shown three times: front view, side view, back view, full body, standing straight with arms slightly away from the body, tiny round body with an oversized head, one long ear standing up and the other ear folded over, big round wide-open surprised eyes, tiny round open mouth, coral pink pinafore dress, one daisy beside the ear, matte clay toy look, simple chunky shapes, soft pastel colors, even studio light, plain white background --ar 3:2 --raw --sref https://cdn.midjourney.com/7d97cfd0-927a-4f2a-bf15-4d910858e328/0_2.png --sw 100 --v 9
```

## 고양이: 새침해요

```
character design turnaround sheet of one cute grey cat villager, the same character shown three times: front view, side view, back view, full body, standing straight with arms slightly away from the body, tiny round body with an oversized head, pointed ears, long curled tail, narrow eyes glancing to the side, one raised eyebrow, tiny smug mouth, chunky lavender striped sweater, small beret tilted to one side, matte clay toy look, simple chunky shapes, soft pastel colors, even studio light, plain white background --ar 3:2 --raw --sref https://cdn.midjourney.com/7d97cfd0-927a-4f2a-bf15-4d910858e328/0_2.png --sw 100 --v 9
```

## 강아지: 다정해요

```
character design turnaround sheet of one cute cream puppy villager with one brown ear, the same character shown three times: front view, side view, back view, full body, standing straight with arms slightly away from the body, tiny round body with an oversized head, big floppy ears, eyes closed in two happy curved lines, gentle closed-mouth smile, yellow raincoat with the hood down, short rain boots, matte clay toy look, simple chunky shapes, soft pastel colors, even studio light, plain white background --ar 3:2 --raw --sref https://cdn.midjourney.com/7d97cfd0-927a-4f2a-bf15-4d910858e328/0_2.png --sw 100 --v 9
```

## 여우: 수줍어요

```
character design turnaround sheet of one cute orange fox villager, the same character shown three times: front view, side view, back view, full body, standing straight with arms slightly away from the body, tiny round body with an oversized head, large pointed ears, big fluffy tail, small oval eyes with worried slanted eyebrows, small wavy mouth, strong pink blush, teal mail carrier cap, big letter bag across the body, matte clay toy look, simple chunky shapes, soft pastel colors, even studio light, plain white background --ar 3:2 --raw --sref https://cdn.midjourney.com/7d97cfd0-927a-4f2a-bf15-4d910858e328/0_2.png --sw 100 --v 9
```

## 어린양을 뽑은 문장

고른 그림: 작업 번호 `7d97cfd0-927a-4f2a-bf15-4d910858e328`의 세 번째. 원본은 `originals/prototypes/prayer-island/characters/lamb-7d97cfd0.png` (저장소에는 올리지 않아요).

```
character design turnaround sheet of one cute lamb villager, the same character shown three times: front view, side view, back view, full body, standing straight with arms slightly away from the body, tiny round body with an oversized head, drooping ears, sleepy half-closed eyes, chunky cream knitted scarf, small satchel, matte clay toy look, simple chunky shapes, soft pastel colors, even studio light, plain white background --ar 3:2 --raw --sref https://s.mj.run/-l_pxWnD0oM https://s.mj.run/JKCFU7yv0k8 https://s.mj.run/VuME9Fz4aZU --sw 200 --v 9
```

## 그림이 나오면 3D로 만드는 순서

1. 그림에서 앞·옆·뒤의 윤곽과 색을 재요.
2. `blender/friends.py`에 그 동물의 함수를 하나 써요. 눈·입은 표정마다 따로 만들어요.
3. 캐릭터 화면에서 그림과 나란히 놓고 윤곽과 색을 맞춘 뒤 섬에 넣어요.

자세한 방법은 `prototypes/prayer-island/blender/README.md`에 있어요.
