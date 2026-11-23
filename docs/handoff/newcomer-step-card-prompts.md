# 새가족 '이렇게 함께해요' 그림카드 프롬프트

새가족 페이지(`/newcomer`) "마음이 정해지셨을 때, 이렇게 함께해요." 섹션의 그림카드 5장에 쓴 Midjourney 프롬프트다.
원본 PNG(`src/assets/nurture/renanah_*.png`)에 들어 있는 메타데이터(Description)에서 그대로 옮겼다. 2026-10-23에 만들었고 `--v 8.2`이다.
다음세대 리뉴얼에서 같은 그림카드를 만들 때 이 틀을 쓴다. (`NextGenIntroPage` ② 소개, `NextGenDeptPage` 주일 예배 카드)

## 공통 틀

```
minimal flat vector illustration of [사물 하나 + 작은 움직임], on a [옅은 배경색] background, soft rounded shapes, gentle frosted gradients with subtle blur, matte pastel palette of sky blue, apricot and cream, plenty of empty space in the upper third, centered composition, clean modern app illustration style, no outlines, no text --ar 4:5 --exp 30 --raw --sref https://s.mj.run/f-YB1fTsMWA --v 8.2
```

- **사물은 하나만** 둔다. 문, 책, 집, 컵처럼 단순한 것에 따뜻한 움직임을 하나 붙인다 (빛이 새어 나옴, 싹이 남, 김이 맞닿음).
- **카드마다 배경색만 바꾼다**: pale sky blue, pale lavender, pale mint, pale apricot, soft apricot. 팔레트 문구(sky blue, apricot and cream)는 그대로 둔다.
- 위쪽 1/3을 비워 둔다. 그림이 카드 안에서 아래쪽에 앉는다.
- 비율은 4:5가 기본이다. 사람 손처럼 세로로 긴 것만 3:4로 했다.
- 빛은 해·빛나는 원으로 그리지 않고, 새어 나오는 빛이나 창문 불빛으로만 표현한다.

## 다섯 장

| 순서 | 카드 제목 | 쓰는 파일 |
|---|---|---|
| 1 | 반가운 첫 만남 | `shintanjin-baptist-church-newcomer-step-01-open-door.webp` |
| 2 | 8주간의 동행 | `…-step-02-bible-sprout.webp` |
| 3 | 가까운 이웃과의 만남 | `…-step-03-neighbor-houses.webp` |
| 4 | 함께 나누는 일상 | `…-step-04-two-cups.webp` |
| 5 | 한 가족이 되는 날 | `…-step-05-hands.webp` |

### 1. 열린 문 — 반가운 첫 만남
```
minimal flat vector illustration of a slightly open rounded wooden door with soft warm light spilling out onto the floor, on a pale sky blue background, soft rounded shapes, gentle frosted gradients with subtle blur, matte pastel palette of sky blue, apricot and cream, plenty of empty space in the upper third, centered composition, clean modern app illustration style, no outlines, no text --ar 4:5 --exp 30 --raw --sref https://s.mj.run/P1FzENrUJNA --v 8.2
```
이 카드만 sref가 다르다(`P1FzENrUJNA`). 나머지 넷은 이 문 그림의 느낌에 맞추려고 `f-YB1fTsMWA`를 썼다.

### 2. 책과 싹 — 8주간의 동행
```
minimal flat vector illustration of an open book with a small fresh green sprout growing from between its pages, on a pale lavender background, soft rounded shapes, gentle frosted gradients with subtle blur, matte pastel palette of sky blue, apricot and cream, plenty of empty space in the upper third, centered composition, clean modern app illustration style, no outlines, no text --ar 4:5 --exp 30 --raw --sref https://s.mj.run/f-YB1fTsMWA --v 8.2
```

### 3. 모여 있는 작은 집 — 가까운 이웃과의 만남
```
minimal flat vector illustration of three small rounded houses with soft roofs nestled closely together, their little windows glowing warmly, on a pale mint background, soft rounded shapes, gentle frosted gradients with subtle blur, matte pastel palette of sky blue, apricot and cream, plenty of empty space in the upper third, centered composition, clean modern app illustration style, no outlines, no text --ar 4:5 --exp 30 --raw --sref https://s.mj.run/f-YB1fTsMWA --v 8.2
```

### 4. 두 잔의 컵 — 함께 나누는 일상
```
minimal flat vector illustration of two cream ceramic mugs side by side with gentle curls of steam rising and softly touching, on a pale apricot background, soft rounded shapes, gentle frosted gradients with subtle blur, matte pastel palette of sky blue, apricot and cream, plenty of empty space in the upper third, centered composition, clean modern app illustration style, no outlines, no text --ar 4:5 --exp 30 --raw --sref https://s.mj.run/f-YB1fTsMWA --v 8.2
```

### 5. 포개진 손 — 한 가족이 되는 날
```
minimal flat vector illustration of several hands of different sizes, an adult's, an elderly person's and a child's, gently stacked on top of one another in a warm gesture of togetherness, soft rounded shapes, gentle frosted gradients with subtle blur, matte pastel palette of apricot, cream and soft rose, on a soft apricot background, plenty of empty space in the upper third, centered composition, clean modern app illustration style, no outlines, no text --ar 3:4 --exp 30 --raw --sref https://s.mj.run/f-YB1fTsMWA --v 8.2
```
이 카드만 팔레트(apricot, cream and soft rose)와 비율(3:4)이 다르다.

## 다음세대에 쓸 때
- 위 공통 틀에서 `[사물 + 움직임]`과 `[배경색]`만 바꾼다. 예: 크레파스와 도화지, 작은 의자들, 물뿌리개와 새싹.
- 사람 얼굴은 넣지 않는다. 사람이 필요하면 5번처럼 손만 쓴다.
- 원본 프롬프트에는 `--no`가 없다. 해나 빛나는 원이 나오면 `--no sun, glowing circle, halo`를 붙인다. 옷·사람 관련 낱말은 `--no`에 넣지 않는다. 예전에 이런 낱말을 넣었을 때 Midjourney 경고가 떴다.
- 그림이 생각과 다르게 나오면 `docs/nextgen-story.md`의 프롬프트를 고친다.
- 받은 PNG는 sharp로 WebP로 바꾸고, `shintanjin-baptist-church-nextgen-*.webp`로 이름을 붙인다. 원본 PNG는 커밋하지 않는다.
