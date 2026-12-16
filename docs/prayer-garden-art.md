# 기도 정원: 미드저니 그림 목록과 프롬프트

중보기도 페이지(`/prayer`) A안 '정원 길 따라'에 쓸 그림이에요. 첫 화면부터 길, 꽃밭, 자라는 식물까지 모두 미드저니로 그려요. 코드는 그림을 이어 붙이고, 기도 카드와 식물을 놓는 일만 해요. 코드로 그린 길과 꽃밭은 쓰지 않기로 했어요(2026-12-15).

## 그림이 이어지는 방법

새가족 페이지처럼 장면 몇 장을 위에서 아래로 쌓아요. 새가족 페이지도 한 장을 늘린 게 아니라, 보는 자리가 다른 세 장면을 쌓았어요. 이음매가 하늘색끼리, 초록끼리 빈 바탕에서 만나서 한 장처럼 보여요. 기도 정원에서는 흰 구름이 그 빈 바탕이에요(2026-12-16).

- **첫 그림**: ① 첫 화면을 미드저니 Reframe(예전 에디터)으로 아래로 한 번만 늘려요. 늘린 아래쪽에서 길이 흰 구름 띠 속으로 들어가며 끝나요. PC는 S자로 휘는 구간 1을 지나 구름으로 들어가요.
- **가운데**: 구름 빛 흰 바탕 위에 기도 카드가 차례로 놓여요. 카드마다 ④ 자라는 식물이 붙어서 정원에 심은 기도처럼 보여요. 굽이마다 기도를 하나씩 놓던 배치 대신이에요. 글자가 그림 위에 얹히지 않아 읽기 편하고, 기도가 늘어도 그림을 더 뽑지 않아요.
- **맨 아래**: ③ 길 끝 쉼터는 따로 새로 뽑아요. 위쪽 구름 속에서 길이 다시 나와 쉼터에 닿아요. 구름으로 들어간 길이 구름에서 나오니 한 길로 읽혀요.
- 처음에는 기도 10~12개만 보여요. 더 있으면 '더 보기'를 누를 때 그 자리에 카드가 더 붙어요.

## 그림 목록

| 그림 | 비율 | 장 수 | 쓰는 곳 | 비워 둘 곳 |
|---|---|---|---|---|
| ① 첫 화면 | PC `16:9` (나왔어요) | 1장 | 맨 위 | 위쪽 35% (제목) |
| ② 첫 그림 아래쪽 | 휴대폰 `3:5` / PC `4:3` | 휴대폰 1장, PC 2장 (구간 1은 나왔어요) | 첫 화면 아래로 이어 붙임 | 아래 구름 띠 (기도 카드가 시작되는 곳) |
| ③ 길 끝 쉼터 | 휴대폰 `1:2`, PC `4:3` | 각 1장 | 맨 아래 (따로 뽑음) | 위쪽 10%, 아래쪽 45% 구름 (화요 기도회·말씀) |
| ④ 자라는 식물 | `3:1`, `3:2` | 2장 | 기도 카드 옆 | 흰 바탕 (오려 냄) |
| ⑤ 물뿌리개 | `1:1` | 1장 | '오늘 물 준 화분' 옆 | 흰 바탕 (오려 냄) |
| ⑥ 앞쪽 꽃 덤불 (고르면) | `2:3` | 2장 | 첫 화면 양옆 아래, 내릴 때 움직임 | 흰 바탕 (오려 냄) |

## 뽑기 전에

- **그림체**: ②③ 모두 ① 첫 화면 그림을 스타일 참조(`--sref`)로 써요. 주소가 프롬프트 끝에 있으니 스타일 참조 칸은 비워 둬요. 늘리는 그림(②)은 V8.2 편집 모델이 그려서, 첫 화면이 결을 잡아 주지 않으면 조금씩 뭉개져요. 따로 뽑는 ③은 ①을 뽑은 프롬프트의 색·화풍 문장을 그대로 써요. ①을 뽑을 때 스타일 참조 칸에 들어간 그림은 다른 분의 작품이라 다시 쓰지 않아요(아래 ①의 '나온 그림'). 보내 주신 정원 그림도 다른 작가의 작품이라 참조로 넣지 않아요.
- **색**: 정원 전체가 흰빛이에요(2026-12-15). ②③은 ①의 색을 그대로 이어 받고, ⑥도 같은 흰빛이에요. 풀밭은 연초록으로 남겨요. ④ 자라는 식물은 일부러 색을 남겨요. 흰 정원에서 기도의 꽃만 색이 있어서 눈에 잘 띄어요.
- **순서**: 남은 그림은 넷이에요. 휴대폰 ②-0과 ③, PC ②-2와 ③이에요. 어느 것부터 뽑아도 돼요. 시안은 휴대폰부터 만들어요. 교회 분들 대부분이 휴대폰으로 봐요.
- **크기**: 고른 그림은 업스케일해서 받아요. PC `4:3` 구간은 늘린 그림이 가로 2,528px이고, 업스케일하면 5,056px이라 넉넉해요.
- **고칠 때**: 길이 끊기거나 길 위에 풀밭이 끼어들면 Select로 그 부분만 골라 다시 그려요.
- **받은 그림**: 원본 PNG를 그대로 `docs/prayer-art/originals/`에 넣어 주세요. 파일 이름 앞에 단계 번호를 붙여 주세요(예: `2-0-phone.png`, `3-phone.png`, `2-1-pc.png`, `2-2-pc.png`, `3-pc.png`). ① 원본도 `1-pc.png`로 함께 넣어 주세요. PNG 안에 프롬프트가 남아 있어서 다시 뽑을 때 써요. WebP로 바꾸는 건 제가 해요.

## ① 첫 화면

정원을 조금 높은 곳에서 내려다본 구도예요. 길은 아래 가장자리 한가운데에서 시작해서 진주빛 장미 아치(열린 문)까지 올라가요. 화면 아래쪽 길 위에는 '기도 부탁하기'·'내 기도' 단추가 얹혀요.

**나온 그림 (2026-12-15)**: PC 프롬프트로 뽑은 그림을 그대로 써요(16:9로 나왔어요). 휴대폰 첫 화면은 따로 뽑지 않고, 이 그림을 세로 틀로 늘려서 만들어요(②-0). 그래야 두 화면의 아치와 성이 같아요. 오른쪽 성 탑 위에 작은 둥근 지붕이 몇 개 있는데, 작아서 그대로 둬요. 다른 종교 건물처럼 보인다는 말이 나오면 그 부분만 에디터에서 고쳐요. PNG에 남은 실제 프롬프트는 아래 PC 프롬프트와 글이 같고, 끝만 `--ar 16:9 --sref https://s.mj.run/Ep95W9RTIOA --sw 35 --stylize 200`이었어요. `--no`는 없었어요. 이 `--sref`는 새가족 첫 화면이 아니라 눈 덮인 마을 그림이고, 오른쪽 아래에 다른 분의 계정 이름(@msgcloverfour)이 있어요(2026-12-16 확인). 그래서 ③에는 이 주소 대신 ① 첫 화면 그림을 참조로 써요.

**천국답게 (2026-12-15 두 번 고침)**: 첫 결과는 따뜻하고 예뻤지만, 천국보다는 예쁜 정원에 가까웠어요. 천국은 꽃이나 빛을 더해서가 아니라, 땅에서는 볼 수 없는 장면이 있어야 떠올라요. 화풍 문장(색 다음 문장)과 `--sw 35 --stylize 130`은 첫 결과 그대로 두고, 색과 장면을 바꿨어요.

- **흰빛**: 진주빛 흰색과 상아색이 바탕이에요. 옅은 하늘색·연초록·연분홍·옅은 금빛은 조금만 써요. 꽃과 나무 꽃도 흰색과 연분홍이에요.
- **아치 너머 구름 바다**: 정원이 아치에서 끝나고, 그 너머는 구름뿐이에요. 아치는 '하늘에 열린 문'(요한계시록 4:1)이에요. 흰 장미를 감은 진주빛이에요(진주 문, 21:21).
- **언뜻 보이는 거룩한 성**: 멀리 구름 사이로 진주빛 성의 높은 탑과 아치 문이 조각조각 보여요. 성전 한 채보다 '거룩한 성'(새 예루살렘)으로 그렸어요. 요한계시록에는 그 성 안에 성전이 따로 없다고 나와요(21:22).
- **판타지 요소**: 구름 사이에 작은 섬들이 낮게 떠 있고, 섬 끝에서 가는 물줄기가 구름으로 떨어져요. 높은 곳에서 옅은 빛줄기가 멀리 있는 성으로 내려와요. 빛이 나오는 곳은 보이지 않아요.
- 양옆 풀밭 끝은 구름으로 녹아들고, 아치 곁에 흰 비둘기 두 마리가 날아요.
- 화면 아래쪽은 그대로 길과 꽃과 풀밭이에요. 여기서 아래로 늘려 ② 길을 이어 그려요.
- **넣지 않은 것**: 해·후광·빛나는 원(사이트 규칙), 천사(사람 모습), luminous·glowing 같은 빛 표현(구름과 함께 쓰면 실사처럼 나와요). 그리스 신전, 둥근 지붕, 미나렛(뾰족한 탑), 파고다, 동화 속 성은 다른 종교 건물이나 놀이공원처럼 보여서 `--no`에 넣었어요. 실사로 기울지 않게 `photorealistic, 3d render`도 넣었어요.
- **스타일 참조**: 새가족 첫 화면을 넣기로 했는데, 실제로는 다른 그림이 들어갔어요(위 '나온 그림').

너무 복잡하게 나오면 떠 있는 섬 문장(`A few small floating grassy islands ...`)을 지워요. 성이 너무 크거나 또렷하면 `half hidden by drifting clouds`를 `mostly hidden by drifting clouds`로 바꿔요.

PC
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, wide landscape composition. A holy and mysterious garden of heaven resting above a soft sea of white clouds, seen from a gently raised viewpoint, looking down a garden path: a pearly-white stone path begins at the center of the bottom edge and winds softly up through the garden to a small rounded pearly-white archway covered in white climbing roses, standing open in the middle distance at the far edge of the garden. Through the open archway there is no more land, only a soft sea of rounded white clouds. Far away across the clouds, a pearly-white heavenly city is glimpsed in pieces: tall slender towers, rounded arches and great arched gateways with pale gold trim, half hidden by drifting clouds. A few small floating grassy islands with round white blossoming trees drift low among the clouds, with thin flat ribbons of water falling from their edges into the clouds below. Both sides of the path are lined with soft drifts of small flowers in white, ivory, blush pink and pale butter yellow, with low rounded pale sage hedges behind them, and two soft rounded trees with white blossoms frame the left and right edges. The far edges of the lawn melt into soft clouds on both sides. Two small white doves flutter beside the top of the archway. Soft misty white light with gentle dappled leaf shadows on the path, and a few faint pale beams slanting down from high above onto the distant city, with no light source visible, holy, peaceful and quietly mysterious mood. The upper 35% of the frame is a smooth, uncluttered misty white and pale sky-blue sky, empty negative space for text overlay --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, greek temple, dome, minaret, pagoda, castle --ar 16:10 --sw 35 --stylize 130
```

휴대폰 (따로 뽑을 때만: 보통은 ②-0처럼 PC 그림을 세로 틀로 늘려요)
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. A holy and mysterious garden of heaven resting above a soft sea of white clouds, seen from a gently raised viewpoint, looking down a garden path: a pearly-white stone path begins at the center of the bottom edge and winds softly up through the garden to a small rounded pearly-white archway covered in white climbing roses, standing open just below the middle of the frame at the far edge of the garden. Through the open archway there is no more land, only a soft sea of rounded white clouds. Far away across the clouds, a pearly-white heavenly city is glimpsed in pieces: tall slender towers, rounded arches and great arched gateways with pale gold trim, half hidden by drifting clouds. A few small floating grassy islands with round white blossoming trees drift low among the clouds, with thin flat ribbons of water falling from their edges into the clouds below. Both sides of the path are lined with soft drifts of small flowers in white, ivory, blush pink and pale butter yellow, with low rounded pale sage hedges behind them, and two soft rounded trees with white blossoms frame the left and right edges. The far edges of the lawn melt into soft clouds on both sides. Two small white doves flutter beside the top of the archway. Soft misty white light with gentle dappled leaf shadows on the path, and a few faint pale beams slanting down from high above onto the distant city, with no light source visible, holy, peaceful and quietly mysterious mood. The upper 40% of the frame is a smooth, uncluttered misty white and pale sky-blue sky, empty negative space for text overlay --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, greek temple, dome, minaret, pagoda, castle --ar 3:5 --sw 35 --stylize 130
```

## ② 첫 그림 아래쪽 (한 번만 늘리고 구름으로 끝내기)

첫 화면은 Reframe으로 한 번만 아래로 늘려요. 늘린 아래쪽에서 길이 흰 구름 띠 속으로 사라지며 첫 그림이 끝나요. 그 아래 흰 바탕에 기도 카드가 놓이고, 맨 아래 ③ 쉼터에서 길이 구름 밖으로 다시 나와요(2026-12-16).

### 늘리는 법

1. 앞 그림을 열어요. PC는 구간 1 `1c3e3e93`, 휴대폰은 ① 첫 화면이에요.
2. 편집 칸('Describe changes to make...') 아래 **Reframe**을 눌러 틀 비율을 바꿔요. PC는 `4:3`, 휴대폰은 `3:5`예요.
3. PC는 그림 크기를 틀 폭에 맞춘 그대로 두고 위로 끌어올려요. 앞 그림의 아랫부분이 새 틀의 **위쪽 1/4**에만 걸치게 해요. 휴대폰은 아래 ②-0에 적은 대로 놓아요.
4. 편집 칸에 그 단계의 프롬프트를 넣어요. 비율은 틀이 정하니 `--ar`는 넣지 않았어요.
5. 네 장 가운데 길이 끊기지 않고 구름 속으로 들어가며, 맨 아래가 흰 구름만 남은 그림을 골라요.
6. 고른 그림을 앞 그림과 같은 크기로 확대해서, 새로 그린 정원의 꽃잎과 풀결이 앞 그림만큼 또렷한지 봐요. 뭉개졌으면 다시 돌려요.
7. 괜찮으면 업스케일해서 받아요.

- **한 번만 늘리는 까닭 (2026-12-16)**: 첫 화면은 멀리 있는 성까지 깊이가 있는 그림이에요. 아래로 늘리면 보는 사람 발밑으로 다가오는 땅만 남아요. 구간 1까지는 잘 이어졌지만, 구간 2부터는 둘 중 하나였어요. '위에서 본' 시점을 쓰면 지도처럼 내려다봐서 꽃이 점이 됐고, 빼면 정면에서 본 새 장면이 나왔어요. 프롬프트로는 풀 수 없는 한계라, 장면끼리는 흰 구름에서 만나게 했어요.
- **그림체가 뭉개진 까닭 (2026-12-15)**: Reframe은 첫 화면을 그린 V9가 아니라 V8.2 편집 모델이 그려요. 편집 모델은 프롬프트를 '이렇게 바꿔라'는 말로 읽어요. 그래서 화풍 문장('부드럽고 둥근 모양, 에어브러시 음영')을 매번 붙이면, 늘릴 때마다 그림이 한 번 더 뭉개져요. 늘리는 프롬프트는 "지금 그림과 같은 결로 이어 그려"로 시작하고 새로 그릴 것만 써요. ① 첫 화면을 스타일 참조(`--sref`)로 붙이고, 편집 모델이 제 멋을 덜 보태게 `--raw`를 넣었어요.
- **새로 그릴 것만 써요**: 아치·성처럼 위에 이미 있는 것을 쓰면 새로 그리는 칸에 또 그려요. 그래서 `--no`에 `archway, buildings`를 넣었어요. 길은 '끊기지 않고 이어진다'고 써요. 빈 풀밭이나 '길이 좁아진다'는 말을 넣으면 길 가운데에 풀밭을 끼워 넣어요(2026-12-15).
- **한 번에 길게 늘리지 않는 까닭**: 미드저니는 틀을 늘려도 결과를 정해진 크기로 다시 그려요. 첫 화면을 `1:3` 틀로 한 번에 늘리면 첫 화면이 가로 1,300px쯤으로 다시 그려져서 흐려져요. 그래서 1/4씩 겹치며 늘려요.

| 단계 | 앞 그림 | 틀 | 놓이는 것 |
|---|---|---|---|
| ②-0 휴대폰 첫 화면 | ① | `3:5` | 제목, '기도 부탁하기'·'내 기도' 단추. 아래 구름 띠에서 기도 카드가 시작돼요 |
| ②-1 PC 구간 1 (나왔어요) | ① | `4:3` | 없음 |
| ②-2 PC 구름 띠 | ②-1 | `4:3` | 아래 구름에서 기도 카드가 시작돼요 |

**지금까지 나온 그림**
- PC 첫 화면은 `b1987db0`(그리드 `f578b723`의 4번째), 구간 1은 `1c3e3e93`(업스케일한 것)을 써요.
- 예전 구간 2 `03876e5f`와 구간 3 `ef5deb9d`는 뭉개져서 쓰지 않아요. 고친 프롬프트로 다시 뽑은 구간 2는 정면에서 본 새 장면으로 나왔어요(2026-12-16). 그래서 구간 2부터는 늘리지 않기로 했어요.

### ②-0 휴대폰 첫 화면 (①을 세로 틀로, 아래는 구름 띠)

이 단계만 그림을 키워요. 틀을 `3:5`로 바꾸고, 그림 폭을 틀 폭의 1.4배쯤으로 키워서 양옆을 조금 잘라요. 오른쪽 금빛 아치 문이 잘리지 않을 만큼이에요. 그림 위쪽 끝은 틀 높이의 1/4쯤 내려오게 둬요. 위로는 제목이 놓일 하늘이 새로 그려져요. 아래로는 다가오는 길과, 그 길이 들어가는 구름 띠가 새로 그려져요.

```
Reframe this image into a tall vertical frame in exactly the same art style, keeping the archway, the sea of clouds, the distant city and the garden as they are. Above them, continue the same smooth, uncluttered misty white and pale sky-blue sky, so that the upper 40% of the frame is empty sky for text, with a few faint pale beams slanting down from high above and no light source visible. Below them, the same pearly-white stone path comes on toward the viewer between the same soft drifts of small flowers and low rounded hedges, and near the bottom it sinks into a wide, soft bank of rounded white clouds that drifts across the whole width, so that the bottom edge is only calm, plain white cloud --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, greek temple, dome, minaret, pagoda, castle --sref https://cdn.midjourney.com/f578b723-081c-4dde-a5ff-38e3075f34d5/0_3.png --sw 100 --raw
```

### ②-1 PC 구간 1 (나왔어요)

첫 화면의 길이 끊기지 않고 S자로 휘며 내려와요. `1c3e3e93`을 그대로 써요. 아래는 이 그림을 뽑은 프롬프트예요. PNG에 남은 그대로 옮겼어요. 다시 뽑을 일이 생기면 이걸 써요. 끝의 `--ar … --edit … --hd --v 8.2`는 에디터가 붙인 거라, 넣을 때는 `--stylize 130`까지만 넣어요.

```
Pearl white, warm ivory, misty pale sky blue, pale sage green, soft blush pink, pale gold palette; mostly white and airy. Minimal flat illustration, soft grainy risograph texture, rounded shapes, frosted gradients, soft airbrush shading, wide landscape composition. Holy heaven garden viewed slightly from above, continuing downward like a storybook scroll. A pearly white stone path enters from the top edge unbroken, winding in soft S curves: bending left below the top quarter, sweeping right, returning to the exact bottom center. One continuous ribbon of pale stone, slightly narrowing as it winds. Both sides filled with low flower beds small white, ivory, blush pink, pale butter yellow blooms soft pale green lawn patches, low rounded sage hedges, small round white blossom trees, all evenly sized. Soft misty white light, gentle dappled leaf shadows on the path. Holy, peaceful, quietly mysterious mood. --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, sky, horizon --ar 77:58 --edit https://s.mj.run/Gx4nnX8fNUQ --stylize 130 --hd --v 8.2
```

### ②-2 PC 구름 띠 (구간 1에서 이어서)

구간 1의 길이 가운데로 내려오다가, 넓고 부드러운 흰 구름 띠 속으로 들어가요. 정원은 구름 앞에서 몇 무더기 꽃으로 잦아들고, 아래 절반은 흰 구름뿐이에요. 새로 그릴 게 거의 구름이라 시점이 문제 되지 않아요.

- 정원이 계속 그려지고 구름이 안 나오면 한 번 더 돌려요. 그래도 안 되면 제가 아래쪽을 흰빛으로 풀어서 끝내요.
- 구름 위로 파란 하늘이나 지평선이 나오면 `--no`에 `sky`를 더해요.

```
Extend this image downward in exactly the same art style as the existing image: the same pale, mostly white colors, the same soft risograph grain, the same misty light and the same fine detail. The same pearly-white stone path continues from the top edge with no break and runs gently on to the center. Just below the top of the new area, the garden on both sides thins out into a few last drifts of small white and blush pink flowers, and the path sinks into a wide, soft bank of rounded white clouds that drifts across the whole width. The lower half of the image is only calm, soft, plain white cloud with nothing else in it, fading to an even pearly white at the bottom edge --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, horizon, rocks, cliff, top-down view, map, blurry --sref https://cdn.midjourney.com/f578b723-081c-4dde-a5ff-38e3075f34d5/0_3.png --sw 100 --raw
```

## ③ 길 끝 쉼터 (따로 새로 뽑아요)

늘리지 않고 새로 뽑아요. 그래서 편집 모델을 거치지 않고, 시점도 자유로워요. 위쪽 구름 속에서 길이 다시 나와 작은 둥근 마당에서 끝나요. ②에서 구름으로 들어간 길이 여기서 나오니 한 길로 읽혀요. 마당 곁에는 작은 시냇물이 흘러요. 요한계시록 22장 1–2절의 생명수 강이에요. 그 강가 나무의 잎사귀가 만국을 치료한다는 말씀이, 서로를 위해 기도하는 정원과 맞아요. 기도를 '물 주기'로 그린 것과도 이어져요. 위쪽 10% 구름은 위의 흰 바탕과 섞을 자리예요. 아래쪽 45% 구름 위에는 화요 기도회 안내와 말씀이 얹혀요.

프롬프트는 ① 첫 화면을 뽑은 프롬프트에서 장면 문장만 바꿨어요. 색 문장, 화풍 문장, `--stylize 200`은 ①을 뽑을 때와 같아요. 첫 화면 PNG에 남은 프롬프트로 확인했어요. 스타일 참조만 바꿨어요. ①을 뽑을 때 쓴 다른 분의 그림 대신 ① 첫 화면 그림을 넣었어요. `--no`는 해·사람·글자가 나오지 않게 더했어요. 휴대폰과 PC는 틀 모양 말과 `--ar`만 달라요.

- 아치나 성이 따라 나오면 `--sw 100`을 `--sw 60`으로 낮춰요.

PC
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, wide landscape composition. The quiet end of a garden path in a holy and mysterious garden of heaven resting above a soft sea of white clouds, seen from a gently raised viewpoint. The upper 10% of the frame is soft, plain white cloud. Out of these clouds, at the center of the top edge, a pearly-white stone path comes into the garden, makes one soft bend and ends at a small round plaza of pearly-white paving in the upper middle of the frame, with two simple white benches facing each other and a few round pots of white flowers around its rim. Beside the plaza a narrow, calm stream of pale sky-blue water flows through the garden, with soft rounded trees with white blossoms on its banks. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges surround the plaza. Below the plaza the garden comes to an end and melts into a soft sea of white clouds. Soft misty white light with gentle dappled leaf shadows on the paving, with no light source visible, holy, peaceful and quietly mysterious mood. The lower 45% of the frame is calm, plain soft white clouds with nothing in them, empty negative space for text overlay --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, horizon --ar 4:3 --sref https://cdn.midjourney.com/f578b723-081c-4dde-a5ff-38e3075f34d5/0_3.png --sw 100 --stylize 200
```

휴대폰
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. The quiet end of a garden path in a holy and mysterious garden of heaven resting above a soft sea of white clouds, seen from a gently raised viewpoint. The upper 10% of the frame is soft, plain white cloud. Out of these clouds, at the center of the top edge, a pearly-white stone path comes into the garden, makes one soft bend and ends at a small round plaza of pearly-white paving in the upper middle of the frame, with two simple white benches facing each other and a few round pots of white flowers around its rim. Beside the plaza a narrow, calm stream of pale sky-blue water flows through the garden, with soft rounded trees with white blossoms on its banks. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges surround the plaza. Below the plaza the garden comes to an end and melts into a soft sea of white clouds. Soft misty white light with gentle dappled leaf shadows on the paving, with no light source visible, holy, peaceful and quietly mysterious mood. The lower 45% of the frame is calm, plain soft white clouds with nothing in them, empty negative space for text overlay --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, horizon --ar 1:2 --sref https://cdn.midjourney.com/f578b723-081c-4dde-a5ff-38e3075f34d5/0_3.png --sw 100 --stylize 200
```

## ④ 자라는 식물

물을 줄 때마다 한 단계씩 바뀌는 그림이에요. 단계끼리 그림체가 맞도록 한 장에 나란히 뽑고, 제가 하나씩 잘라 써요. 새가족 오려 낸 그림의 틀이에요.

여섯 단계
```
soft sage-green, warm cream and soft coral color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded simple shapes, gentle frosted gradients, soft airbrush shading, no outlines. Six growth stages of the same small garden flower standing in one straight row from left to right, evenly spaced, drawn at the same scale on the same baseline, each growing from its own small round mound of warm brown soil: a bare soil mound with one tiny seed peeking out, a tiny sprout with two round seed leaves, a small seedling with four leaves, a bushy leafy young plant, a taller plant with one closed coral flower bud, and the same plant in full bloom with one soft coral tulip-like flower. Isolated stickers on a plain pure white background with wide white space between them, no shadows --no sun, glowing circle, halo, text, letters, numbers, outlines, pots, grass, ground line, scenery --ar 3:1 --exp 30 --raw --sref https://s.mj.run/JI0_GoNcgsI
```

응답의 꽃 세 가지 색
```
soft sage-green, warm cream, soft coral, soft pink and butter-yellow color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded simple shapes, gentle frosted gradients, soft airbrush shading, no outlines. Three of the same small garden flower in full bloom standing side by side in one row, evenly spaced, drawn at the same scale on the same baseline, each growing from its own small round mound of warm brown soil: one with a soft coral tulip-like flower, one with a soft pink one and one with a butter-yellow one. Isolated stickers on a plain pure white background with wide white space between them, no shadows --no sun, glowing circle, halo, text, letters, numbers, outlines, pots, grass, ground line, scenery --ar 3:2 --exp 30 --raw --sref https://s.mj.run/JI0_GoNcgsI
```

꽃 모양이 여섯 단계의 마지막 꽃과 많이 다르면, 여섯 단계 그림에서 마지막 꽃만 Vary Region으로 칠해 색만 바꿔요.

## ⑤ 물뿌리개

```
pale sky-blue, warm cream and soft sage-green color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded simple shapes, gentle frosted gradients, soft airbrush shading, no outlines. One small simple rounded watering can in pale sky blue with a long thin spout, standing on its own, a few tiny water drops falling from the spout. Isolated sticker on a plain pure white background, centered with wide white space around it, no shadow --no sun, glowing circle, halo, text, letters, outlines, ground, grass, scenery --ar 1:1 --exp 30 --raw --sref https://s.mj.run/JI0_GoNcgsI
```

## ⑥ 앞쪽 꽃 덤불 (움직임용, 고르면)

흰 바탕으로 뽑아 배경을 지운 뒤, 첫 화면 양옆 아래에 얹어요. 화면을 내리면 가까운 꽃이 먼저 지나가서 깊이가 생겨요. 첫 화면 그림에도 꽃이 있으니 없어도 돼요. 움직임 줄이기를 켠 휴대폰에서는 움직이지 않아요.

왼쪽
```
pale sage-green, pearl white, warm ivory and soft blush-pink color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded simple shapes, gentle frosted gradients, soft airbrush shading, no outlines. One complete clump of garden flowers with a few tall white and soft blush-pink tulips and broad rounded leaves, leaning gently to the right, centered in the frame and filling only the lower 70% of it, the base of the clump touching the bottom edge, every leaf and flower fully visible with wide empty white margin above and on both sides. Isolated on a plain pure white background, no shadow --no sun, glowing circle, halo, text, letters, outlines, cropped leaves, ground, soil, sky, scenery --ar 2:3 --exp 30 --raw --sref https://s.mj.run/JI0_GoNcgsI
```

오른쪽
```
pale sage-green, pearl white, warm ivory and pale butter-yellow color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded simple shapes, gentle frosted gradients, soft airbrush shading, no outlines. One complete clump of garden flowers with a few tall white flower spikes, small pale butter-yellow blossoms and broad rounded leaves, leaning gently to the left, centered in the frame and filling only the lower 70% of it, the base of the clump touching the bottom edge, every leaf and flower fully visible with wide empty white margin above and on both sides. Isolated on a plain pure white background, no shadow --no sun, glowing circle, halo, text, letters, outlines, cropped leaves, ground, soil, sky, scenery --ar 2:3 --exp 30 --raw --sref https://s.mj.run/JI0_GoNcgsI
```

## 그림을 받은 뒤에 (제가 할 일)

- PC는 ①, 구간 1, 구름 띠(②-2)의 겹친 부분을 찾아 맞추고 섞어서 첫 그림 한 장으로 이어요. 겹친 곳은 앞 그림 원본을 그대로 쓰고, 새로 그린 곳으로 넘어가는 자리에서만 섞어요. 늘린 그림의 겹친 부분은 한 번 더 그려진 거라 원본보다 조금 흐려요. 휴대폰은 ②-0 한 장이 첫 그림이에요.
- 첫 그림 아래 구름과 ③ 위 구름은 페이지 바탕색으로 부드럽게 풀어서, 사이의 흰 바탕과 이음매가 보이지 않게 해요. 구름 띠가 잘 안 나오면 첫 그림 아래쪽도 이렇게 풀어서 끝내요.
- 기도 카드는 두 그림 사이 흰 바탕에 차례로 놓고, 카드마다 ④ 식물을 붙여요. 흰 바탕 위라 카드가 묻히지 않게, 바탕과 카드 색은 시안에서 맞춰요.
- 기도 카드는 가장 긴 제목(24자)이 세 줄로 들어가는 높이로 고정해요. 응답 소식 글은 누르면 열리는 시트에서 보여요.
- 기도가 많아도 그림은 그대로예요. 카드만 늘고, 쉼터는 늘 맨 끝이에요.
- 휴대폰 시안을 지금 화면과 나란히 보여 드린 뒤, PC를 만들어요.
