# 기도 정원: 미드저니 그림 목록과 프롬프트

중보기도 페이지(`/prayer`) A안 '정원 길 따라'에 쓸 그림이에요. 첫 화면부터 길, 꽃밭, 자라는 식물까지 모두 미드저니로 그려요. 코드는 그림을 이어 붙이고, 기도 칸과 식물을 제자리에 얹는 일만 해요. 코드로 그린 길과 꽃밭은 쓰지 않기로 했어요(2026-12-15).

## 그림이 늘어나는 방법

- 길은 '구간' 그림을 이어 붙여요. 구간 한 장에는 굽이가 둘이고, 기도가 두 개 놓여요. 기도가 많아지면 구간이 아래로 이어 붙어요.
- 구간은 세 장을 뽑아요. 코드로 좌우를 뒤집어 쓰면 여섯 가지가 돼서, 같은 그림이 바로 이어 나오지 않아요.
- 구간끼리 이어지려면 길이 위·아래 가장자리 한가운데에서 같은 폭으로 만나야 해요. 가장자리 가까이에는 길과 풀밭만 두고, 꽃은 안쪽에 둬요. 작은 어긋남은 코드로 위아래를 살짝 겹쳐 섞어요.
- 기도 칸(흰 카드)과 식물은 굽이마다 안쪽 빈 풀밭에 얹어요. 빈 풀밭 자리는 그림을 받은 뒤 제가 재서 맞춰요.
- 기도가 홀수면 마지막 빈 풀밭에는 '기도 부탁하기' 칸을 놓아요.
- 처음에는 기도 10~12개(구간 5~6장)만 보여요. 더 있으면 '더 보기'를 눌렀을 때 그 자리에서 구간이 이어 붙어요.

## 그림 목록

| 그림 | 비율 | 장 수 | 쓰는 곳 | 비워 둘 곳 |
|---|---|---|---|---|
| ① 첫 화면 | PC `16:10`, 휴대폰 `3:5` | 각 1장 | 맨 위 | PC 위쪽 35%, 휴대폰 위쪽 40% (제목) |
| ② 길 구간 | `3:4` | 3장 | 기도 칸 밑그림, 이어 붙임 | 왼쪽 위·오른쪽 아래 빈 풀밭 |
| ③ 길 끝 쉼터 | `3:4` | 1장 | 맨 아래 | 아래쪽 55% (화요 기도회·말씀) |
| ④ 자라는 식물 | `3:1`, `3:2` | 2장 | 기도 칸 옆 | 흰 바탕 (오려 냄) |
| ⑤ 물뿌리개 | `1:1` | 1장 | '오늘 물 준 화분' 옆 | 흰 바탕 (오려 냄) |
| ⑥ 앞쪽 꽃 덤불 (고르면) | `2:3` | 2장 | 첫 화면 양옆 아래, 내릴 때 움직임 | 흰 바탕 (오려 냄) |

PC 구간은 휴대폰 구간이 정해진 다음, 같은 그림을 에디터에서 양옆으로 넓혀서 만들어요.

## 뽑기 전에

- **그림체**: 새가족 첫 화면(천국 초대장)과 같은 틀이에요. ①②③의 스타일 참조 칸에는 새가족 첫 화면 그림을 넣어요. 프롬프트의 `--sw 35`가 그 세기예요. 보내 주신 정원 그림은 다른 작가의 작품이라 참조로 넣지 않아요.
- **순서**: ① 첫 화면을 먼저 뽑아요. 마음에 드는 결과가 나오면 ②③은 스타일 참조를 그 결과로 바꿔서 뽑아요. 그래야 화면끼리 그림체가 맞아요.
- **② 구간 세 장**: 바탕 구간 한 장을 먼저 골라요. 에디터에서 위·아래 띠(각각 높이의 15%쯤)는 남기고 가운데만 칠한 뒤, 구간 2·3 프롬프트로 다시 그려요. 가장자리가 똑같이 남아서 어느 구간끼리도 이어져요.
- **크기**: 업스케일해서 받아요. 휴대폰 그림은 가로 1080px 이상, PC 첫 화면은 가로 1920px 이상이에요.
- **고칠 때**: 빈 풀밭이나 하늘에 뭔가 생기면 Vary Region으로 그 부분만 지워요.
- **받은 그림**: 원본 PNG를 그대로 `docs/prayer-art/originals/`에 넣어 주세요. PNG 안에 프롬프트가 남아 있어서 다시 뽑을 때 써요. WebP로 바꾸는 건 제가 해요.

## ① 첫 화면

정원을 조금 높은 곳에서 내려다본 구도예요. 그래야 아래쪽의 지도 같은 길 구간과 자연스럽게 이어져요. 길은 아래 가장자리 한가운데에서 시작해서 장미 아치(열린 문)까지 올라가요. 화면 아래쪽 길 위에는 '기도 부탁하기'·'내 기도' 단추가 얹혀요.

PC
```
soft sage-green, warm cream, pale sky-blue, soft coral and butter-yellow color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, wide landscape composition. A peaceful flower garden seen from a gently raised viewpoint, looking down a garden path: a pale stone path begins at the center of the bottom edge and winds softly up through the garden to a small rounded archway covered in climbing roses, standing open in the middle distance with more garden visible through it. Both sides of the path are lined with soft drifts of small flowers in coral, soft pink, butter yellow, lavender and cream, with low rounded hedges behind them, and two soft rounded trees frame the left and right edges, one with pale pink blossoms. Clear soft daylight with gentle dappled leaf shadows on the path, warm, welcoming and peaceful mood. The upper 35% of the frame is a smooth, uncluttered pale sky-blue and cream sky, empty negative space for text overlay --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines --ar 16:10 --sw 35 --stylize 130
```

휴대폰
```
soft sage-green, warm cream, pale sky-blue, soft coral and butter-yellow color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. A peaceful flower garden seen from a gently raised viewpoint, looking down a garden path: a pale stone path begins at the center of the bottom edge and winds softly up through the garden to a small rounded archway covered in climbing roses, standing open just below the middle of the frame with more garden visible through it. Both sides of the path are lined with soft drifts of small flowers in coral, soft pink, butter yellow, lavender and cream, with low rounded hedges behind them, and two soft rounded trees frame the left and right edges, one with pale pink blossoms. Clear soft daylight with gentle dappled leaf shadows on the path, warm, welcoming and peaceful mood. The upper 40% of the frame is a smooth, uncluttered pale sky-blue and cream sky, empty negative space for text overlay --no sun, glowing circle, halo, sunburst, lens flare, text, people, outlines --ar 3:5 --sw 35 --stylize 130
```

## ② 길 구간

위에서 내려다본 이야기책 지도 같은 그림이에요. 길은 위 가장자리 한가운데로 들어와서 오른쪽으로 크게 휘고, 다시 왼쪽으로 휜 뒤 아래 가장자리 한가운데로 나가요. 첫 굽이 안쪽(왼쪽 위)과 둘째 굽이 안쪽(오른쪽 아래)은 기도 칸을 얹을 빈 풀밭이에요.

구간 1: 바탕
```
soft sage-green, warm cream, pale sky-blue, soft coral and butter-yellow color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. A storybook garden map seen from high above, looking steeply down at a flower garden: one pale stone path enters at the exact center of the top edge, sweeps in a wide gentle curve over to the right side, swings back across in a wide gentle curve to the left side, and leaves at the exact center of the bottom edge, just as wide where it meets both edges. Low drifts of small flowers in coral, soft pink, butter yellow, lavender and cream line both sides of the path, with a few small round shrubs near the outer edges. Two large calm clearings of plain soft lawn with nothing in them: one in the upper left inside the first curve, one in the lower right inside the second curve. Near the top and bottom edges there is only plain soft lawn and the path, peaceful and gentle mood --no sun, glowing circle, halo, sunburst, lens flare, sky, horizon, text, people, outlines, buildings --ar 3:4 --sw 35 --stylize 130
```

구간 2: 벤치 (구간 1을 에디터에서 가운데만 칠해서)
```
soft sage-green, warm cream, pale sky-blue, soft coral and butter-yellow color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. A storybook garden map seen from high above, looking steeply down at a flower garden: one pale stone path enters at the exact center of the top edge, sweeps in a wide gentle curve over to the right side, swings back across in a wide gentle curve to the left side, and leaves at the exact center of the bottom edge, just as wide where it meets both edges. Low drifts of small flowers in coral, soft pink, butter yellow, lavender and cream line both sides of the path. A small simple wooden bench with two round pots of flowers beside it stands on the lawn outside the first curve, near the right edge in the upper half. Two large calm clearings of plain soft lawn with nothing in them: one in the upper left inside the first curve, one in the lower right inside the second curve. Near the top and bottom edges there is only plain soft lawn and the path, peaceful and gentle mood --no sun, glowing circle, halo, sunburst, lens flare, sky, horizon, text, people, outlines, buildings --ar 3:4 --sw 35 --stylize 130
```

구간 3: 새 물그릇 (같은 방법)
```
soft sage-green, warm cream, pale sky-blue, soft coral and butter-yellow color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. A storybook garden map seen from high above, looking steeply down at a flower garden: one pale stone path enters at the exact center of the top edge, sweeps in a wide gentle curve over to the right side, swings back across in a wide gentle curve to the left side, and leaves at the exact center of the bottom edge, just as wide where it meets both edges. Low drifts of small flowers in coral, soft pink, butter yellow, lavender and cream line both sides of the path. A small round stone birdbath with a little pale blue water stands among the flowers outside the second curve, near the left edge in the lower half. Two large calm clearings of plain soft lawn with nothing in them: one in the upper left inside the first curve, one in the lower right inside the second curve. Near the top and bottom edges there is only plain soft lawn and the path, peaceful and gentle mood --no sun, glowing circle, halo, sunburst, lens flare, sky, horizon, text, people, outlines, buildings --ar 3:4 --sw 35 --stylize 130
```

## ③ 길 끝 쉼터

길이 끝나는 작은 둥근 마당이에요. 아래쪽 빈 풀밭에 화요 기도회 안내와 말씀이 얹혀요.

```
soft sage-green, warm cream, pale sky-blue, soft coral and butter-yellow color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded shapes, gentle frosted gradients, soft airbrush shading, tall vertical composition. A storybook garden map seen from high above, looking steeply down at a flower garden: one pale stone path enters at the exact center of the top edge and ends at a small round paved plaza in the upper part of the frame, with two simple wooden benches facing each other and a few round pots of flowers around its rim, and low drifts of small flowers in coral, soft pink, butter yellow, lavender and cream around the plaza. The lower 55% of the frame is calm, plain soft lawn with nothing in it, empty negative space for text overlay, peaceful and gentle mood --no sun, glowing circle, halo, sunburst, lens flare, sky, horizon, text, people, outlines, buildings --ar 3:4 --sw 35 --stylize 130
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
soft sage-green, warm cream, soft coral and soft pink color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded simple shapes, gentle frosted gradients, soft airbrush shading, no outlines. One complete clump of garden flowers with a few tall coral and soft pink tulips and broad rounded leaves, leaning gently to the right, centered in the frame and filling only the lower 70% of it, the base of the clump touching the bottom edge, every leaf and flower fully visible with wide empty white margin above and on both sides. Isolated on a plain pure white background, no shadow --no sun, glowing circle, halo, text, letters, outlines, cropped leaves, ground, soil, sky, scenery --ar 2:3 --exp 30 --raw --sref https://s.mj.run/JI0_GoNcgsI
```

오른쪽
```
soft sage-green, warm cream, butter-yellow and soft lavender color palette only. minimal flat illustration with soft grainy risograph texture, soft rounded simple shapes, gentle frosted gradients, soft airbrush shading, no outlines. One complete clump of garden flowers with a few tall lavender flower spikes, small butter-yellow blossoms and broad rounded leaves, leaning gently to the left, centered in the frame and filling only the lower 70% of it, the base of the clump touching the bottom edge, every leaf and flower fully visible with wide empty white margin above and on both sides. Isolated on a plain pure white background, no shadow --no sun, glowing circle, halo, text, letters, outlines, cropped leaves, ground, soil, sky, scenery --ar 2:3 --exp 30 --raw --sref https://s.mj.run/JI0_GoNcgsI
```

## 그림을 받은 뒤에 (제가 할 일)

- 구간마다 빈 풀밭 두 곳의 자리를 재서 기도 칸과 식물을 얹어요.
- 기도 칸은 가장 긴 제목(24자)이 세 줄로 들어가는 높이로 고정해요. 응답 소식 글은 누르면 열리는 시트에서 보여요.
- 구간 순서와 좌우 뒤집기를 정하고, 이음매를 섞어요.
- 첫 화면과 첫 구간 사이, 마지막 구간과 길 끝 사이도 길 가운데 자리를 맞춰 섞어요.
- 휴대폰 시안을 지금 화면과 나란히 보여 드린 뒤, PC 구간(양옆으로 넓힌 그림)을 만들어요.
