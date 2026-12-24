# 기도 섬 모델 (Blender)

화면의 3D 모델과 구름 그림을 만드는 파일이에요. 모델은 Blender 3.2를 명령 줄로 돌려서 만들었고(Blender MCP는 필요 없어요), 구름은 브라우저에서 구웠어요.

## 받은 소품

| 묶음 | 만든 분 | 라이선스 | 쓴 곳 |
| --- | --- | --- | --- |
| [Homely House](https://tinytreats.itch.io/homely-house) | Isa Lousberg (www.isalousberg.com) | CC0 | 집, 우체통, 울타리 |
| [Pretty Park](https://tinytreats.itch.io/pretty-park) | Isa Lousberg | CC0 | 분수, 가로등, 의자, 새 |

CC0라서 출처를 적지 않아도 되지만, 만든 분은 이름을 적어 주면 고맙다고 해요.
나머지(섬, 다른 집 두 채, 장미 문과 종, 시냇물, 꽃밭, 다리, 등불, 선물 셋)와 오르골 그림, 단추 그림은 `kit.py`, `build.py`, `songs.py`, `menu.py`로 직접 만들었어요.
나무와 덤불, 풀꽃도 `plants.py`로 잎을 한 장씩 겹쳐 만들었어요. 크기만 받은 소품의 나무에 맞췄어요.
섬 가장자리에 드리운 풀, 바위 밑동, 디딤돌, 꽃 화분은 `land.py`로 만들었어요.
동물 여섯은 미드저니 그림을 보고 `soft.py`로 한 마리씩 빚었어요. 기본 캐릭터 모음은 쓰지 않았어요.

## 다시 만들기

작업 폴더(아래 `W`)는 저장소 밖에 새로 만들고, 받은 압축을 `W/house`와 `W/park`에 각각 풀어요. 명령은 저장소 맨 위 폴더에서 실행해요.

```powershell
$W = "D:/temp/island"; $B = "prototypes/prayer-island/blender"; $M = "prototypes/prayer-island/models"

# 섬·집·다리, 그리고 멀리 서 있는 가벼운 동물 여섯 (약 35초)
& "D:/Blender/blender.exe" -b --factory-startup --python "$B/build.py" -- $W "$W/island_raw.glb"
node "$B/pack.mjs" "$W/island_raw.glb" "$M/island.glb"

# 가까이 보는 촘촘한 동물: 한 마리에 파일 하나 (한 마리 5~17초)
foreach ($n in "lamb", "bear", "rabbit", "cat", "dog", "fox") {
  & "D:/Blender/blender.exe" -b --factory-startup --python "$B/pet.py" -- $W $n
  node "$B/pack.mjs" "$W/pet_${n}_raw.glb" "$M/pet-$n.glb"
}

# 선물 그림 (동물 그림은 여기서 찍지 않아요. 아래 '새 친구 만들기' 5번)
& "D:/Blender/blender.exe" -b --factory-startup --python "$B/portrait.py" -- $W $W
node "$B/pets.mjs" $W "$M/pets"

# 찬양 고르는 창의 오르골 그림 다섯 장 (한 장 약 10초). 시안에는 이 창이 없어서 홈페이지 폴더에만 넣어요
& "D:/Blender/blender.exe" -b --factory-startup --python "$B/songs.py" -- $W
node "$B/songs.mjs" $W "src/components/prayer/island/models/songs"

# PC 오른쪽 위의 단추 그림 다섯 장. 이것도 홈페이지 폴더에만 넣어요
& "D:/Blender/blender.exe" -b --factory-startup --python "$B/menu.py" -- $W
node "$B/menu.mjs" $W "src/components/prayer/island/models/menu"

# 구름: 개발 서버에서 blender/clouds.html 을 열고 그림 열한 장을 $W/clouds 에 받은 뒤
node "$B/tex.mjs" "$W/clouds" $M

# 풀밭과 돌에 덧칠하는 붓 자국 무늬 (1초). 시안과 홈페이지 폴더에 같은 것을 하나씩 넣어요
foreach ($d in $M, "src/components/prayer/island/models") { node "$B/grain.mjs" $d }

# 3D 를 받는 동안 먼저 보여 주는 첫 화면 그림 네 장 (약 20초). 개발 서버를 켜 두고 찍어요. 홈페이지 폴더에만 넣어요
node "$B/still.mjs" "src/components/prayer/island/models"
```

## 파일

- `kit.py`: 둥근 덩어리, 상자, 원통 같은 모델링 도구. 꼭짓점마다 색과 번호(지붕, 문, 창문 …)를 칠해요.
- `build.py`: 받은 소품의 색을 맑게 바꾸고, 섬과 집을 만들고, 멀리 서 있는 가벼운 동물까지 GLB 하나로 내보내요.
- `plants.py`: 나무 여섯, 덤불과 울타리 다섯, 풀꽃 여섯. 파일에는 모양을 한 벌씩만 담고(`plant_…`), 섬에는 심을 자리만 적어요(`extras.plants`). 화면에서 받은 뒤에 `scenery.js`의 `plant`가 그 자리에 심어요. 땅에 드리운 그늘은 `build.py`의 `compose`가 미리 구워요.
- `land.py`: 땅과 길. 섬 가장자리에 드리운 풀(`fringe`)과 둥근 바위 밑동(`crag`), 저마다 다르게 닳은 디딤돌 네 가지(`FLAGS`)와 그 틈의 풀·이끼, 꽃 화분(`pot`, `bouquet`)이에요. 디딤돌을 길에 놓는 일과 다리 난간(통나무와 밧줄)은 길이가 화면마다 달라서 `scenery.js`의 `trail`과 `railing`이 해요.
- `glb.py`: 구석마다 그늘을 구워 색에 섞고 GLB로 써요. `build.py`와 `friends.py`가 함께 써요.
- `soft.py`: 찰흙 도구. 덩어리를 부드럽게 녹여 붙이고 겉면 하나로 뽑아요. 겉면이 하나라 털 사이가 비지 않아요.
- `lamb.py`, `bear.py`, `rabbit.py`, `cat.py`, `dog.py`, `fox.py`: 그림을 보고 빚은 친구들. 한 마리가 파일 하나예요.
- `parts.py`: 여섯 친구가 함께 쓰는 손질 도구 (다리, 옷자락, 끈, 뜨개 무늬 …).
- `friends.py`: 친구 이름표(`MADE`)와 내보내기.
- `pet.py`: 친구 한 마리만 구워요. 모양과 색을 다듬을 때 써요.
- `songs.py`: 찬양 고르는 창의 오르골 그림. 통과 태엽은 같고 위에 올린 것만 곡마다 달라요 (성경과 촛불, 꽃나무와 파랑새, 하트를 안은 어린양, 십자가 아래 내려놓은 보따리). 화면에는 그림만 쓰고 모델은 넣지 않아요.
- `menu.py`: PC 오른쪽 위의 단추 그림. 음표(찬양 듣기), 목록판(목록), 작은 섬(섬으로), 모은 두 손(기도 부탁), 하트를 붙인 편지(내 기도).
- 꽃밭은 `build.py`의 `flower_bed`(흙과 돌 테두리)와 `bed_bloom`(꽃 한 송이)이에요. 꽃 자리 스물여섯 곳은 `BED`로 함께 내보내고, 몇 송이가 피어 있을지는 화면에서 정해요.
- `clouds.js`, `clouds.html`: 구름 굽기. 크고 작은 덩이를 쌓아 부피를 만들고 햇빛이 스며드는 정도를 계산해요. 색은 넣지 않고 빛의 세기만 담아서, 낮과 저녁을 그림 한 벌로 써요.
- `tex.mjs`: 구운 구름을 화면용 세 장으로 묶어요. `horizon.webp`(지평선에 솟은 먼 구름), `puffs.webp`(섬을 받치는 구름), `sea.webp`(구름바다).
- `grain.mjs`: `grain.webp`를 그려요. 빨강은 빛 받은 풀끝, 초록은 그늘진 풀포기, 파랑은 넓고 옅은 얼룩이에요. 풀밭은 셋 다, 돌은 얼룩만 써요 (`toy.js`).
- `pack.mjs`: GLB를 휴대폰에서 빨리 받게 줄여요 (약 5.2MB → 2.2MB, 모양은 그대로).
- `still.mjs`: 3D가 뜨기 전에 그 자리에 놓는 그림(`still-tall`, `still-wide`의 낮과 저녁). 실제 화면을 그대로 찍어서 3D가 그 위로 떠도 섬이 움직이지 않아요. 섬 모델이나 첫 화면의 섬 자리(`frame.js`)를 바꾸면 다시 찍어요. 다리는 기도마다 달라서 치우고 찍는데, 이름이 `bridge`인 것을 찾아 치워요.
- 지붕·문 색은 모델이 아니라 화면(`world.js`)에서 섬마다 바꿔요.
- 기도 부탁을 보낸 뒤에 보이는 그림(`isle-rising.webp`)은 실제 화면에서 섬이 구름 위로 떠오르는 순간(`__stage.rise`)을 찍은 거예요. 집이나 나무, 땅을 바꾸면 다시 찍어요. 난간은 섬이 다 떠오른 뒤에 길에서 뻗어 나와서 이 그림에는 없어요.

## 새 친구 만들기

그림과 프롬프트는 `docs/prayer-island-characters.md`에 있어요. 원본 그림은 `originals/`에 두고 저장소에는 올리지 않아요.

1. 그림에서 앞·옆·뒤의 윤곽을 재서 `lamb.py` 같은 파일을 하나 써요. 단위는 그림의 점이고, 키 535점이 화면 키가 돼요. 다 쓰면 `friends.py`의 `MADE`에 이름을 넣어요.
   - 조각 이름은 `head body armL armR footL footR`이에요. 팔은 어깨, 다리는 엉덩이가 축이에요.
   - 표정은 `eyeL eyeR mouth`(평소), `shut`(감은 눈), `joy`(웃는 눈), `smile`(웃는 입)으로 나눠 만들어요. 눈썹이 있으면 `browL browR`도 만들어요.
   - 함수의 첫 숫자는 촘촘함이에요. 0.6보다 작으면 멀리서 안 보이는 박음질과 무늬를 빼요.
2. 한 마리만 구워서 넣어 봐요.

   ```powershell
   & "D:/Blender/blender.exe" -b --factory-startup --python "$B/pet.py" -- $W lamb
   node "$B/pack.mjs" "$W/pet_lamb_raw.glb" "$M/pet-lamb.glb"
   ```

3. `characters.html`에서 그림과 나란히 놓고 윤곽과 색을 맞춰요. 색은 이 화면(섬의 낮 빛)에서 맞춰야 섬에서도 같아요.
4. 화면 쪽 `pets.js`의 `PETS`에 이름을, `TRAIT`에 눈 깜박임과 기도할 때 팔 각도를 적고, `build.py`를 한 번 더 돌려요. 멀리 서 있는 가벼운 모양이 섬 파일에 들어가요.
5. 고르는 창의 그림은 `characters.html?act=still`을 연 브라우저에서 친구를 고르고 `__pets.snap(false)`(온몸)과 `__pets.snap(true)`(얼굴)로 뽑아 `$W/pet_lamb.png`, `$W/pet_lamb-face.png`로 저장한 뒤 `pets.mjs`를 돌려요. 블렌더로 찍으면 섬에서 보이는 색과 달라져요.

한 마리 파일은 160~390KB이고 내 동물로 고를 때만 받아요. 못 받으면 섬 파일에 있는 가벼운 모양이 대신 걸어요.
