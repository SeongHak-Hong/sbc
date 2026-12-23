# 기도 섬 모델 (Blender)

화면의 3D 모델과 구름 그림을 만드는 파일이에요. Blender 3.2를 명령 줄로 돌려서 만들었고, Blender MCP는 필요 없어요.

## 받은 소품

| 묶음 | 만든 분 | 라이선스 | 쓴 곳 |
| --- | --- | --- | --- |
| [Homely House](https://tinytreats.itch.io/homely-house) | Isa Lousberg (www.isalousberg.com) | CC0 | 집, 우체통, 울타리, 나무 |
| [Pretty Park](https://tinytreats.itch.io/pretty-park) | Isa Lousberg | CC0 | 분수, 가로등, 덤불, 의자, 나무 |

CC0라서 출처를 적지 않아도 되지만, 만든 분은 이름을 적어 주면 고맙다고 해요.
나머지(섬, 다른 집 두 채, 장미 문과 종, 시냇물, 꽃밭, 다리, 등불, 동물 여섯, 선물 셋)는 `kit.py`와 `build.py`로, 멀리 보이는 하늘 마을은 `kit.py`와 `heaven.py`로 직접 만들었어요.

## 다시 만들기

작업 폴더(아래 `W`)는 저장소 밖에 새로 만들고, 받은 압축을 `W/house`와 `W/park`에 각각 풀어요. 명령은 저장소 맨 위 폴더에서 실행해요.

```powershell
$W = "D:/temp/island"; $B = "prototypes/prayer-island/blender"; $M = "prototypes/prayer-island/models"

# 섬·집·다리·동물 (약 15초)
& "D:/Blender/blender.exe" -b --factory-startup --python "$B/build.py" -- $W "$W/island_raw.glb"
node "$B/pack.mjs" "$W/island_raw.glb" "$M/island.glb"

# 동물 얼굴과 선물 그림
& "D:/Blender/blender.exe" -b --factory-startup --python "$B/portrait.py" -- $W $W
node "$B/pets.mjs" $W "$M/pets"

# 하늘 마을: 낮·저녁, 마을·곁섬을 투명 배경으로 찍고 두 장으로 묶기
foreach ($t in "day", "eve") {
  & "D:/Blender/blender.exe" -b --factory-startup --python "$B/heaven.py" -- "$W/town-$t.png" $t 1500 96 town
  & "D:/Blender/blender.exe" -b --factory-startup --python "$B/heaven.py" -- "$W/islets-$t.png" $t 1500 64 islets
}
node "$B/heaven.mjs" $W $M

# 구름: 덩이 네 장 + 바닥 한 장
1..4 | ForEach-Object { & "D:/Blender/blender.exe" -b --factory-startup --python "$B/cloud.py" -- "$W/c_$_.png" $_ puff 20 }
& "D:/Blender/blender.exe" -b --factory-startup --python "$B/cloud.py" -- "$W/sea_1.png" 11 sea
& "D:/Blender/blender.exe" -b --factory-startup --python "$B/cloudpost.py" -- $W
node "$B/tex.mjs" $W $M
```

## 파일

- `kit.py`: 둥근 덩어리, 상자, 원통 같은 모델링 도구. 꼭짓점마다 색과 번호(지붕, 문, 창문 …)를 칠해요. 양털은 `fleece`로 한 겹으로 이어 만들어요 (공을 하나씩 붙이면 사이가 비어요).
- `build.py`: 받은 소품의 색을 맑게 바꾸고, 섬과 집과 동물을 만들어 GLB 하나로 내보내요.
- 꽃밭은 `build.py`의 `flower_bed`(흙과 돌 테두리)와 `bed_bloom`(꽃 한 송이)이에요. 꽃 자리 스물여섯 곳은 `BED`로 함께 내보내고, 몇 송이가 피어 있을지는 화면에서 정해요.
- `heaven.py`, `heaven.mjs`: 멀리 보이는 흰 하늘 마을. 벽·지붕·나무를 모두 흰색 가까이 두고, 금색은 십자가·종·지붕 끝에만 써요. 3D로 만들어 낮과 저녁 모습을 미리 찍어 두고, 화면에는 그 그림만 띄워요 (휴대폰이 가볍게 돌아가요).
- `pack.mjs`: GLB를 휴대폰에서 빨리 받게 줄여요 (약 3.6MB → 1.5MB, 모양은 그대로).
- 지붕·문·목도리 색은 모델이 아니라 화면(`world.js`)에서 섬마다 바꿔요.
