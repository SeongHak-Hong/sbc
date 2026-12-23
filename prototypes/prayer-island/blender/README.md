# 기도 섬 모델 (Blender)

화면의 3D 모델과 구름 그림을 만드는 파일이에요. Blender 3.2를 명령 줄로 돌려서 만들었고, Blender MCP는 필요 없어요.

## 받은 소품

| 묶음 | 만든 분 | 라이선스 | 쓴 곳 |
| --- | --- | --- | --- |
| [Homely House](https://tinytreats.itch.io/homely-house) | Isa Lousberg (www.isalousberg.com) | CC0 | 집, 우체통, 울타리, 나무 |
| [Pretty Park](https://tinytreats.itch.io/pretty-park) | Isa Lousberg | CC0 | 분수, 가로등, 덤불, 의자, 나무 |

CC0라서 출처를 적지 않아도 되지만, 만든 분은 이름을 적어 주면 고맙다고 해요.
나머지(섬, 다른 집 두 채, 장미 문과 종, 시냇물, 꽃밭, 다리, 등불, 동물 다섯, 선물 셋)는 `kit.py`와 `build.py`로, 멀리 보이는 하늘 마을은 `kit.py`와 `heaven.py`로 직접 만들었어요.
어린양은 미드저니 그림을 보고 `soft.py`와 `friends.py`로 빚었어요. 나머지 동물도 그림이 나오는 대로 이렇게 바꿔요.

## 다시 만들기

작업 폴더(아래 `W`)는 저장소 밖에 새로 만들고, 받은 압축을 `W/house`와 `W/park`에 각각 풀어요. 명령은 저장소 맨 위 폴더에서 실행해요.

```powershell
$W = "D:/temp/island"; $B = "prototypes/prayer-island/blender"; $M = "prototypes/prayer-island/models"

# 섬·집·다리·동물 (약 25초)
& "D:/Blender/blender.exe" -b --factory-startup --python "$B/build.py" -- $W "$W/island_raw.glb"
node "$B/pack.mjs" "$W/island_raw.glb" "$M/island.glb"

# 그림을 보고 빚은 친구: 가까이 보는 조각은 한 마리에 파일 하나 (build.py 가 함께 만들어 둬요)
node "$B/pack.mjs" "$W/pet_lamb_raw.glb" "$M/pet-lamb.glb"

# 동물 얼굴과 선물 그림 (빚은 친구는 여기서 찍지 않아요. 아래 '새 친구 만들기' 5번)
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

- `kit.py`: 둥근 덩어리, 상자, 원통 같은 모델링 도구. 꼭짓점마다 색과 번호(지붕, 문, 창문 …)를 칠해요.
- `build.py`: 받은 소품의 색을 맑게 바꾸고, 섬과 집과 동물을 만들어 GLB 하나로 내보내요.
- `glb.py`: 구석마다 그늘을 구워 색에 섞고 GLB로 써요. `build.py`와 `friends.py`가 함께 써요.
- `soft.py`: 찰흙 도구. 덩어리를 부드럽게 녹여 붙이고 겉면 하나로 뽑아요. 겉면이 하나라 털 사이가 비지 않아요.
- `friends.py`: 그림을 보고 빚은 친구들. 지금은 어린양 하나예요.
- `pet.py`: 친구 한 마리만 빨리 구워요 (약 7초). 모양과 색을 다듬을 때 써요.
- 꽃밭은 `build.py`의 `flower_bed`(흙과 돌 테두리)와 `bed_bloom`(꽃 한 송이)이에요. 꽃 자리 스물여섯 곳은 `BED`로 함께 내보내고, 몇 송이가 피어 있을지는 화면에서 정해요.
- `heaven.py`, `heaven.mjs`: 멀리 보이는 흰 하늘 마을. 벽·지붕·나무를 모두 흰색 가까이 두고, 금색은 십자가·종·지붕 끝에만 써요. 3D로 만들어 낮과 저녁 모습을 미리 찍어 두고, 화면에는 그 그림만 띄워요 (휴대폰이 가볍게 돌아가요).
- `pack.mjs`: GLB를 휴대폰에서 빨리 받게 줄여요 (약 3.6MB → 1.4MB, 모양은 그대로).
- 지붕·문·목도리 색은 모델이 아니라 화면(`world.js`)에서 섬마다 바꿔요.

## 새 친구 만들기

그림과 프롬프트는 `docs/prayer-island-characters.md`에 있어요. 원본 그림은 `originals/`에 두고 저장소에는 올리지 않아요.

1. 그림에서 앞·옆·뒤의 윤곽을 재서 `friends.py`에 함수를 하나 써요. 단위는 그림의 점이고, 키 535점이 화면 키가 돼요. 다 쓰면 `MADE`에 이름을 넣어요.
   - 조각 이름은 `head body armL armR footL footR`이에요. 팔은 어깨, 다리는 엉덩이가 축이에요.
   - 표정은 `eyeL eyeR mouth`(평소), `shut`(감은 눈), `joy`(웃는 눈), `smile`(웃는 입)으로 나눠 만들어요.
2. 한 마리만 구워서 넣어 봐요.

   ```powershell
   & "D:/Blender/blender.exe" -b --factory-startup --python "$B/pet.py" -- $W lamb
   node "$B/pack.mjs" "$W/pet_lamb_raw.glb" "$M/pet-lamb.glb"
   ```

3. `characters.html`에서 그림과 나란히 놓고 윤곽과 색을 맞춰요. 색은 이 화면(섬의 낮 빛)에서 맞춰야 섬에서도 같아요.
4. 화면 쪽 `pets.js`의 `FRIENDS`에 이름을, `TRAIT`에 눈 깜박임과 기도할 때 팔 각도를 적고, `build.py`를 한 번 더 돌려요. 멀리 서 있는 가벼운 모양이 섬 파일에 들어가요.
5. 고르는 창의 그림은 `characters.html`을 연 브라우저에서 `__pets.snap(false)`(온몸)과 `__pets.snap(true)`(얼굴)로 뽑아 `$W/pet_lamb.png`, `$W/pet_lamb-face.png`로 저장한 뒤 `pets.mjs`를 돌려요. 블렌더로 찍으면 섬에서 보이는 색과 달라져요.

한 마리 파일은 약 220KB이고 내 동물로 고를 때만 받아요. 못 받으면 섬 파일에 있는 가벼운 모양이 대신 걸어요.
