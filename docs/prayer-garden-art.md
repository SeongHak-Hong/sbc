# 기도 정원: 미드저니 그림 목록과 프롬프트

중보기도 페이지(`/prayer`) A안 '정원 길 따라'에 쓸 그림이에요. 첫 화면부터 길, 꽃밭, 자라는 식물까지 모두 미드저니로 그려요. 코드는 그림을 이어 붙이고, 기도 칸과 식물을 제자리에 얹는 일만 해요. 코드로 그린 길과 꽃밭은 쓰지 않기로 했어요(2026-12-15).

## 그림이 늘어나는 방법

- 길은 첫 화면 그림을 미드저니 에디터에서 아래로 늘려 이어 그려요. 새가족 페이지처럼 맨 위부터 맨 아래까지 한 장의 긴 그림이 돼요(2026-12-15). 한 번 늘려서 새로 생긴 부분을 '구간'이라고 불러요.
- 구간 한 장에는 굽이가 둘이고, 굽이 안쪽 빈 풀밭마다 기도가 하나씩 놓여요. 구간은 세 장이고, 맨 끝에 길 끝 쉼터가 붙어요.
- 기도가 여섯 개보다 많으면 구간 2·3을 좌우로 뒤집어 구간 3 아래에 다시 이어 붙여요. 모든 구간은 길이 아래 가장자리 한가운데로 나가고 그 둘레가 빈 풀밭이라, 이음매를 살짝 겹쳐 섞으면 이어져요.
- 기도 칸(흰 카드)과 식물은 빈 풀밭에 얹어요. 자리는 그림을 받은 뒤 제가 재서 맞춰요.
- 기도가 홀수면 마지막 빈 풀밭에는 '기도 부탁하기' 칸을 놓아요.
- 처음에는 기도 10~12개만 보여요. 더 있으면 '더 보기'를 눌렀을 때 그 자리에서 구간이 이어 붙어요.

## 그림 목록

| 그림 | 비율 | 장 수 | 쓰는 곳 | 비워 둘 곳 |
|---|---|---|---|---|
| ① 첫 화면 | PC `16:9` (나왔어요) | 1장 | 맨 위 | 위쪽 35% (제목) |
| ② 길 이어 그리기 | 휴대폰 첫 화면 `3:5`, 구간 `1:2` / PC 구간 `4:3` | 휴대폰 4장, PC 3장 | 첫 화면 아래로 이어 붙임 | 굽이 안쪽 빈 풀밭 |
| ③ 길 끝 쉼터 | 휴대폰 `1:2`, PC `4:3` | 각 1장 | 맨 아래 (구간 3에서 이어 그림) | 아래쪽 45% 구름 (화요 기도회·말씀) |
| ④ 자라는 식물 | `3:1`, `3:2` | 2장 | 기도 칸 옆 | 흰 바탕 (오려 냄) |
| ⑤ 물뿌리개 | `1:1` | 1장 | '오늘 물 준 화분' 옆 | 흰 바탕 (오려 냄) |
| ⑥ 앞쪽 꽃 덤불 (고르면) | `2:3` | 2장 | 첫 화면 양옆 아래, 내릴 때 움직임 | 흰 바탕 (오려 냄) |

## 뽑기 전에

- **그림체**: ①의 스타일 참조 칸에는 새가족 첫 화면(천국 초대장)을 넣었어요. ②③은 ①을 늘려 그리는 거라 위에 걸친 앞 그림이 그림체를 잡아 줘요. 스타일 참조 칸은 ①과 같이 두고, 에디터에서 넣을 수 없으면 비워도 돼요. 보내 주신 정원 그림은 다른 작가의 작품이라 참조로 넣지 않아요.
- **색**: 정원 전체가 흰빛이에요(2026-12-15). ②③은 ①과 똑같은 색 문장을 쓰고, ⑥도 같은 흰빛이에요. 풀밭은 연초록으로 남겨서 흰 기도 칸이 묻히지 않게 해요. ④ 자라는 식물은 일부러 색을 남겨요. 흰 정원에서 기도의 꽃만 색이 있어서 눈에 잘 띄어요.
- **순서**: 휴대폰부터 만들어요(②-0 → ②-1 → ②-2 → ②-3 → ③). 교회 분들 대부분이 휴대폰으로 봐요. PC는 휴대폰 시안을 확인한 뒤 ①에서 같은 방법으로 늘려요.
- **크기**: 고른 그림은 업스케일(Subtle)해서 받아요. 업스케일하면 `1:2` 구간은 가로 1,400px쯤, `4:3` 구간은 2,400px쯤이라 넉넉해요.
- **고칠 때**: 빈 풀밭에 뭔가 생기면 에디터에서 그 부분만 지우고 다시 그려요.
- **받은 그림**: 원본 PNG를 그대로 `docs/prayer-art/originals/`에 넣어 주세요. 파일 이름 앞에 단계 번호를 붙여 주세요(예: `2-0-phone.png`, `2-1-phone.png`, `3-phone.png`, `2-1-pc.png`). ① 원본도 `1-pc.png`로 함께 넣어 주세요. PNG 안에 프롬프트가 남아 있어서 다시 뽑을 때 써요. WebP로 바꾸는 건 제가 해요.

## ① 첫 화면

정원을 조금 높은 곳에서 내려다본 구도예요. 그래야 아래쪽의 지도 같은 길 구간과 자연스럽게 이어져요. 길은 아래 가장자리 한가운데에서 시작해서 진주빛 장미 아치(열린 문)까지 올라가요. 화면 아래쪽 길 위에는 '기도 부탁하기'·'내 기도' 단추가 얹혀요.

**나온 그림 (2026-12-15)**: PC 프롬프트로 뽑은 그림을 그대로 써요(16:9로 나왔어요). 휴대폰 첫 화면은 따로 뽑지 않고, 이 그림을 세로 틀로 늘려서 만들어요(②-0). 그래야 두 화면의 아치와 성이 같아요. 오른쪽 성 탑 위에 작은 둥근 지붕이 몇 개 있는데, 작아서 그대로 둬요. 다른 종교 건물처럼 보인다는 말이 나오면 그 부분만 에디터에서 고쳐요.

**천국답게 (2026-12-15 두 번 고침)**: 첫 결과는 따뜻하고 예뻤지만, 천국보다는 예쁜 정원에 가까웠어요. 천국은 꽃이나 빛을 더해서가 아니라, 땅에서는 볼 수 없는 장면이 있어야 떠올라요. 화풍 문장(색 다음 문장)과 `--sw 35 --stylize 130`은 첫 결과 그대로 두고, 색과 장면을 바꿨어요.

- **흰빛**: 진주빛 흰색과 상아색이 바탕이에요. 옅은 하늘색·연초록·연분홍·옅은 금빛은 조금만 써요. 꽃과 나무 꽃도 흰색과 연분홍이에요.
- **아치 너머 구름 바다**: 정원이 아치에서 끝나고, 그 너머는 구름뿐이에요. 아치는 '하늘에 열린 문'(요한계시록 4:1)이에요. 흰 장미를 감은 진주빛이에요(진주 문, 21:21).
- **언뜻 보이는 거룩한 성**: 멀리 구름 사이로 진주빛 성의 높은 탑과 아치 문이 조각조각 보여요. 성전 한 채보다 '거룩한 성'(새 예루살렘)으로 그렸어요. 요한계시록에는 그 성 안에 성전이 따로 없다고 나와요(21:22).
- **판타지 요소**: 구름 사이에 작은 섬들이 낮게 떠 있고, 섬 끝에서 가는 물줄기가 구름으로 떨어져요. 높은 곳에서 옅은 빛줄기가 멀리 있는 성으로 내려와요. 빛이 나오는 곳은 보이지 않아요.
- 양옆 풀밭 끝은 구름으로 녹아들고, 아치 곁에 흰 비둘기 두 마리가 날아요.
- 화면 아래쪽은 그대로 길과 꽃과 풀밭이에요. 여기서 아래로 늘려 ② 길을 이어 그려요.
- **넣지 않은 것**: 해·후광·빛나는 원(사이트 규칙), 천사(사람 모습), luminous·glowing 같은 빛 표현(구름과 함께 쓰면 실사처럼 나와요). 그리스 신전, 둥근 지붕, 미나렛(뾰족한 탑), 파고다, 동화 속 성은 다른 종교 건물이나 놀이공원처럼 보여서 `--no`에 넣었어요. 실사로 기울지 않게 `photorealistic, 3d render`도 넣었어요.
- **스타일 참조**: 그대로 새가족 첫 화면이에요.

너무 복잡하게 나오면 떠 있는 섬 문장(`A few small floating grassy islands ...`)을 지워요. 성이 너무 크거나 또렷하면 `half hidden by drifting clouds`를 `mostly hidden by drifting clouds`로 바꿔요.

PC
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, wide landscape composition. A holy and mysterious garden of heaven resting above a soft sea of white clouds, seen from a gently raised viewpoint, looking down a garden path: a pearly-white stone path begins at the center of the bottom edge and winds softly up through the garden to a small rounded pearly-white archway covered in white climbing roses, standing open in the middle distance at the far edge of the garden. Through the open archway there is no more land, only a soft sea of rounded white clouds. Far away across the clouds, a pearly-white heavenly city is glimpsed in pieces: tall slender towers, rounded arches and great arched gateways with pale gold trim, half hidden by drifting clouds. A few small floating grassy islands with round white blossoming trees drift low among the clouds, with thin flat ribbons of water falling from their edges into the clouds below. Both sides of the path are lined with soft drifts of small flowers in white, ivory, blush pink and pale butter yellow, with low rounded pale sage hedges behind them, and two soft rounded trees with white blossoms frame the left and right edges. The far edges of the lawn melt into soft clouds on both sides. Two small white doves flutter beside the top of the archway. Soft misty white light with gentle dappled leaf shadows on the path, and a few faint pale beams slanting down from high above onto the distant city, with no light source visible, holy, peaceful and quietly mysterious mood. The upper 35% of the frame is a smooth, uncluttered misty white and pale sky-blue sky, empty negative space for text overlay --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, greek temple, dome, minaret, pagoda, castle --ar 16:10 --sw 35 --stylize 130
```

휴대폰 (따로 뽑을 때만: 보통은 ②-0처럼 PC 그림을 세로 틀로 늘려요)
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. A holy and mysterious garden of heaven resting above a soft sea of white clouds, seen from a gently raised viewpoint, looking down a garden path: a pearly-white stone path begins at the center of the bottom edge and winds softly up through the garden to a small rounded pearly-white archway covered in white climbing roses, standing open just below the middle of the frame at the far edge of the garden. Through the open archway there is no more land, only a soft sea of rounded white clouds. Far away across the clouds, a pearly-white heavenly city is glimpsed in pieces: tall slender towers, rounded arches and great arched gateways with pale gold trim, half hidden by drifting clouds. A few small floating grassy islands with round white blossoming trees drift low among the clouds, with thin flat ribbons of water falling from their edges into the clouds below. Both sides of the path are lined with soft drifts of small flowers in white, ivory, blush pink and pale butter yellow, with low rounded pale sage hedges behind them, and two soft rounded trees with white blossoms frame the left and right edges. The far edges of the lawn melt into soft clouds on both sides. Two small white doves flutter beside the top of the archway. Soft misty white light with gentle dappled leaf shadows on the path, and a few faint pale beams slanting down from high above onto the distant city, with no light source visible, holy, peaceful and quietly mysterious mood. The upper 40% of the frame is a smooth, uncluttered misty white and pale sky-blue sky, empty negative space for text overlay --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, greek temple, dome, minaret, pagoda, castle --ar 3:5 --sw 35 --stylize 130
```

## ② 길 이어 그리기 (첫 화면을 아래로 늘려서)

따로 뽑은 길 그림은 첫 화면의 아래 가장자리를 몰라서 길 폭, 꽃 크기, 빛이 어긋나요. 에디터에서 틀을 아래로 늘리면 미드저니가 앞 그림을 보면서 이어 그려요. 그래서 새가족 페이지처럼 한 장으로 이어져요(2026-12-15).

### 늘리는 법 (모든 단계 같아요)

1. 앞 단계에서 고른 그림을 에디터로 열어요.
2. 틀 비율을 바꿔요. 휴대폰 구간은 `1:2`, PC 구간은 `4:3`이에요.
3. 그림 크기는 틀 폭에 맞춘 그대로 두고 위로 끌어올려요. 앞 그림의 아랫부분이 새 틀의 **위쪽 1/4**에만 걸치게 해요. 틀 밖으로 나간 위쪽은 잘려 나가고, 나머지 3/4이 새로 그려져요.
4. 프롬프트 칸을 그 단계의 프롬프트로 바꿔요. 비율은 틀이 정하니 `--ar`는 넣지 않았어요.
5. 네 장 가운데 이음매가 안 보이고 길이 아래 가장자리 한가운데로 나가는 그림을 골라 업스케일(Subtle)해요. 그 그림이 다음 단계의 앞 그림이에요.

- **한 번에 길게 늘리지 않는 까닭**: 미드저니는 틀을 늘려도 결과를 보통 크기로 다시 그려요. 첫 화면을 `1:3` 틀로 한 번에 늘리면 업스케일해도 가로가 1,200px쯤이라 첫 화면이 흐려져요. 1/4씩 겹치며 내려가면 폭이 그대로예요. 겹친 부분은 제가 찾아 맞추고 부드럽게 섞어서 한 장으로 이어요.
- **새로 그릴 것만 써요**: 아치·성·하늘처럼 위에 이미 있는 것을 프롬프트에 쓰면 새로 그리는 칸에 또 그려요. 그래서 구간 프롬프트에는 길과 꽃밭만 쓰고, `--no`에 `archway, buildings, sky`를 넣었어요. 색 문장, 화풍 문장, `--sw 35 --stylize 130`은 ①과 똑같아요.
- **보는 방향 바꾸기**: ①은 길을 따라 아치 쪽을 바라보는 그림이에요. 그대로 아래로 늘리면 길이 점점 넓어지고 꽃이 커져서, 발밑을 내려다보는 것처럼 돼요. 그래서 구간 1에서 낮은 안개가 정원을 한 번 가로지르게 하고, 안개 아래부터는 위에서 내려다본 이야기책 지도처럼 그려요. 구름 위 정원과도 어울리고, 보는 방향이 바뀌는 자리를 안개가 가려 줘요. 안개 없이 길이 이어지는 안도 적어 뒀어요.
- **아래 가장자리는 늘 같게**: 모든 구간은 길이 아래 가장자리 한가운데로 나가고 그 둘레는 빈 풀밭이에요. 그래야 구간 2·3을 다시 이어 붙일 수 있어요.

| 단계 | 앞 그림 | 틀 | 놓이는 것 |
|---|---|---|---|
| ②-0 휴대폰 첫 화면 | ① | `3:5` | 제목, '기도 부탁하기'·'내 기도' 단추 |
| ②-1 구간 1: 안개를 지나 | ②-0 | `1:2` | 기도 둘 |
| ②-2 구간 2: 벤치 | ②-1 | `1:2` | 기도 둘 |
| ②-3 구간 3: 떠 있는 섬 | ②-2 | `1:2` | 기도 둘 |
| ③ 길 끝 쉼터 | ②-3 | `1:2` | 화요 기도회, 말씀 |

PC는 ②-0 없이 ①에서 바로 ②-1로 늘려요. 틀만 `4:3`이고 순서는 같아요.

### ②-0 휴대폰 첫 화면 (①을 세로 틀로)

이 단계만 그림을 키워요. 틀을 `3:5`로 바꾸고, 그림 폭을 틀 폭의 1.4배쯤으로 키워서 양옆을 조금 잘라요. 오른쪽 금빛 아치 문이 잘리지 않을 만큼이에요. 그림 위쪽 끝은 틀 높이의 1/4쯤 내려오게 둬요. 위로는 제목이 놓일 하늘이, 아래로는 다가오는 길이 새로 그려져요.

```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. A holy and mysterious garden of heaven resting above a soft sea of white clouds. The upper 40% of the frame is a smooth, uncluttered misty white and pale sky-blue sky, empty negative space for text overlay, with a few faint pale beams slanting down from high above, with no light source visible. Below the sky, a small rounded pearly-white archway covered in white climbing roses stands open with only a soft sea of clouds beyond it, and a pearly-white heavenly city is glimpsed in pieces far away across the clouds on both sides. In the lower part of the frame, the pearly-white stone path comes toward the viewer between soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges, and reaches the center of the bottom edge. Soft misty white light with gentle dappled leaf shadows on the path, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, greek temple, dome, minaret, pagoda, castle --sw 35 --stylize 130
```

### ②-1 구간 1: 안개를 지나

앞 그림의 길이 낮은 안개 속으로 들어갔다가, 위에서 내려다본 길로 다시 나와요. 길은 오른쪽으로 휘었다가 왼쪽으로 휘어서 아래 가장자리 한가운데로 나가요. 첫 굽이 안쪽(왼쪽)과 둘째 굽이 안쪽(오른쪽)이 기도 칸을 얹을 빈 풀밭이에요. 양옆 끝은 첫 화면처럼 구름으로 녹아들어요.

휴대폰
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. The same holy garden of heaven continues downward like a tall storybook scroll painting. Just below the top quarter of the frame, a soft drift of low white mist floats across the whole garden, and the path runs into it. Below the mist, the garden is seen from high above like a gentle storybook map: the pearly-white stone path comes out of the mist at the center, narrower now, winds out toward the right side, swings back toward the left side, and leaves at the exact center of the bottom edge. Inside each curve lies a large calm clearing of plain soft pale green lawn with nothing in it: one on the left inside the first curve, one on the right inside the second curve. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges line both sides of the path, with a few round trees with white blossoms near the outer edges, all small and evenly sized. The left and right edges of the garden melt into soft white clouds. Near the bottom edge there is only plain soft lawn and the path. Soft misty white light with gentle dappled leaf shadows on the path, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, sky, horizon --sw 35 --stylize 130
```

휴대폰, 안개 없이 (길이 끊기지 않고 이어지게 하고 싶을 때)
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. The same holy garden of heaven continues downward like a tall storybook scroll painting, seen from higher and higher above until it looks like a gentle storybook map: the pearly-white stone path coming from the top edge narrows gently, winds out toward the right side, swings back toward the left side, and leaves at the exact center of the bottom edge. Inside each curve lies a large calm clearing of plain soft pale green lawn with nothing in it: one on the left inside the first curve, one on the right inside the second curve. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges line both sides of the path, with a few round trees with white blossoms near the outer edges, all small and evenly sized. The left and right edges of the garden melt into soft white clouds. Near the bottom edge there is only plain soft lawn and the path. Soft misty white light with gentle dappled leaf shadows on the path, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, sky, horizon --sw 35 --stylize 130
```

### ②-2 구간 2: 벤치

길과 빈 풀밭은 구간 1과 같아요. 첫 굽이 바깥쪽에 작은 흰 벤치가 있어요.

```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. The same holy garden of heaven continues downward like a tall storybook scroll painting, seen from high above like a gentle storybook map: the pearly-white stone path comes down from the top edge at the center, winds out toward the right side, swings back toward the left side, and leaves at the exact center of the bottom edge. Inside each curve lies a large calm clearing of plain soft pale green lawn with nothing in it: one on the left inside the first curve, one on the right inside the second curve. A small simple white bench with two round pots of white flowers beside it stands on the lawn at the outer side of the first curve, near the right edge. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges line both sides of the path, with a few round trees with white blossoms near the outer edges, all small and evenly sized. The left and right edges of the garden melt into soft white clouds. Near the bottom edge there is only plain soft lawn and the path. Soft misty white light with gentle dappled leaf shadows on the path, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, sky, horizon --sw 35 --stylize 130
```

### ②-3 구간 3: 떠 있는 섬

첫 화면의 떠 있는 섬이 정원 가장자리 구름 속에 하나 더 보여요. 아래로 내려와도 하늘 위 정원이라는 걸 잊지 않게 해요.

```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. The same holy garden of heaven continues downward like a tall storybook scroll painting, seen from high above like a gentle storybook map: the pearly-white stone path comes down from the top edge at the center, winds out toward the right side, swings back toward the left side, and leaves at the exact center of the bottom edge. Inside each curve lies a large calm clearing of plain soft pale green lawn with nothing in it: one on the left inside the first curve, one on the right inside the second curve. Beyond the left edge of the garden, beside the second curve, a small floating grassy island with one round white blossoming tree drifts low in the clouds, with a thin flat ribbon of water falling from its edge into the clouds below. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges line both sides of the path, with a few round trees with white blossoms near the outer edges, all small and evenly sized. The left and right edges of the garden melt into soft white clouds. Near the bottom edge there is only plain soft lawn and the path. Soft misty white light with gentle dappled leaf shadows on the path, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, sky, horizon --sw 35 --stylize 130
```

### PC 구간 (틀 `4:3`)

길이 가운데로 내려가고, 길 양옆에 빈 풀밭이 하나씩 마주 보고 있어요. 기도 둘이 나란히 놓여요. 휴대폰에서 프롬프트를 고치게 되면 여기도 같이 고쳐 둘게요.

②-1 구간 1: 안개를 지나
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, wide landscape composition. The same holy garden of heaven continues downward like a storybook scroll painting. Just below the top quarter of the frame, a soft drift of low white mist floats across the whole garden, and the path runs into it. Below the mist, the garden is seen from high above like a gentle storybook map: the pearly-white stone path comes out of the mist at the center, narrower now, runs down the middle of the frame with a few gentle bends, and leaves at the exact center of the bottom edge. On each side of the path lies one large calm clearing of plain soft pale green lawn with nothing in it, the two facing each other across the path. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges line the path and frame the clearings, with a few round trees with white blossoms near the outer edges, all small and evenly sized. The far left and right edges of the garden melt into soft white clouds. Near the bottom edge there is only plain soft lawn and the path. Soft misty white light with gentle dappled leaf shadows on the path, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, sky, horizon --sw 35 --stylize 130
```

②-1, 안개 없이
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, wide landscape composition. The same holy garden of heaven continues downward like a storybook scroll painting, seen from higher and higher above until it looks like a gentle storybook map: the pearly-white stone path coming from the top edge narrows gently, runs down the middle of the frame with a few gentle bends, and leaves at the exact center of the bottom edge. On each side of the path lies one large calm clearing of plain soft pale green lawn with nothing in it, the two facing each other across the path. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges line the path and frame the clearings, with a few round trees with white blossoms near the outer edges, all small and evenly sized. The far left and right edges of the garden melt into soft white clouds. Near the bottom edge there is only plain soft lawn and the path. Soft misty white light with gentle dappled leaf shadows on the path, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, sky, horizon --sw 35 --stylize 130
```

②-2 구간 2: 벤치
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, wide landscape composition. The same holy garden of heaven continues downward like a storybook scroll painting, seen from high above like a gentle storybook map: the pearly-white stone path comes down from the top edge at the center, runs down the middle of the frame with a few gentle bends, and leaves at the exact center of the bottom edge. On each side of the path lies one large calm clearing of plain soft pale green lawn with nothing in it, the two facing each other across the path. A small simple white bench with two round pots of white flowers beside it stands near the left edge, just outside the left clearing. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges line the path and frame the clearings, with a few round trees with white blossoms near the outer edges, all small and evenly sized. The far left and right edges of the garden melt into soft white clouds. Near the bottom edge there is only plain soft lawn and the path. Soft misty white light with gentle dappled leaf shadows on the path, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, sky, horizon --sw 35 --stylize 130
```

②-3 구간 3: 떠 있는 섬
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, wide landscape composition. The same holy garden of heaven continues downward like a storybook scroll painting, seen from high above like a gentle storybook map: the pearly-white stone path comes down from the top edge at the center, runs down the middle of the frame with a few gentle bends, and leaves at the exact center of the bottom edge. On each side of the path lies one large calm clearing of plain soft pale green lawn with nothing in it, the two facing each other across the path. Beyond the right edge of the garden, a small floating grassy island with one round white blossoming tree drifts low in the clouds, with a thin flat ribbon of water falling from its edge into the clouds below. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges line the path and frame the clearings, with a few round trees with white blossoms near the outer edges, all small and evenly sized. The far left and right edges of the garden melt into soft white clouds. Near the bottom edge there is only plain soft lawn and the path. Soft misty white light with gentle dappled leaf shadows on the path, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, sky, horizon --sw 35 --stylize 130
```

## ③ 길 끝 쉼터 (구간 3에서 이어서)

②와 같은 방법으로 구간 3 아래에 이어 그려요. 길이 작은 둥근 마당에서 끝나고, 마당 곁에 작은 시냇물이 흘러요. 요한계시록 22장 1–2절의 생명수 강이에요. 그 강가 나무의 잎사귀가 만국을 치료한다는 말씀이, 서로를 위해 기도하는 정원과 맞아요. 기도를 '물 주기'로 그린 것과도 이어져요. 마당 아래에서 정원이 끝나고 구름으로 녹아들어요. 아래쪽 45% 구름 위에 화요 기도회 안내와 말씀이 얹혀요.

휴대폰 (틀 `1:2`)
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. The same holy garden of heaven continues downward like a tall storybook scroll painting, seen from high above like a gentle storybook map: the pearly-white stone path comes down from the top edge at the center and ends at a small round pearly-white paved plaza just below the top quarter of the frame, with two simple white benches facing each other and a few round pots of white flowers around its rim. Beside the plaza, a narrow calm stream flows across the garden as a flat ribbon of pale sky-blue water, with one round tree with white blossoms on its bank. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges surround the plaza. Below the plaza the garden comes to an end, and its lower edge melts into a soft sea of white clouds. The lower 45% of the frame is calm, plain soft white clouds with nothing in them, empty negative space for text overlay. Soft misty white light with gentle dappled leaf shadows, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, horizon --sw 35 --stylize 130
```

PC (틀 `4:3`)
```
pearl white, warm ivory, misty pale sky-blue, pale sage-green, soft blush-pink and a touch of pale gold color palette only, mostly white and airy. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, wide landscape composition. The same holy garden of heaven continues downward like a storybook scroll painting, seen from high above like a gentle storybook map: the pearly-white stone path comes down from the top edge at the center and ends at a small round pearly-white paved plaza just below the top quarter of the frame, with two simple white benches facing each other and a few round pots of white flowers around its rim. Beside the plaza, a narrow calm stream flows across the garden as a flat ribbon of pale sky-blue water, with round trees with white blossoms on its banks. Soft drifts of small flowers in white, ivory, blush pink and pale butter yellow and low rounded pale sage hedges surround the plaza. Below the plaza the garden comes to an end, and its lower edge melts into a soft sea of white clouds. The lower 45% of the frame is calm, plain soft white clouds with nothing in them, empty negative space for text overlay. Soft misty white light with gentle dappled leaf shadows, holy, peaceful and quietly mysterious mood --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines, photorealistic, 3d render, archway, buildings, horizon --sw 35 --stylize 130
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

- 겹친 부분을 찾아 맞추고 섞어서, 휴대폰과 PC를 각각 한 장의 긴 그림으로 이어요. 페이지에서는 이걸 알맞은 높이로 잘라 차례로 불러와요.
- 빈 풀밭 자리를 재서 기도 칸과 식물을 얹어요.
- 기도 칸은 가장 긴 제목(24자)이 세 줄로 들어가는 높이로 고정해요. 응답 소식 글은 누르면 열리는 시트에서 보여요.
- 기도가 많으면 구간 2·3을 좌우로 뒤집어 구간 3 아래에 다시 잇고, 이음매는 길 가운데 빈 풀밭에서 섞어요. 쉼터는 늘 맨 끝이에요.
- 휴대폰 시안을 지금 화면과 나란히 보여 드린 뒤, PC를 만들어요.
