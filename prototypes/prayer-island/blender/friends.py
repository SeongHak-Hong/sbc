# 기도 섬의 친구들: 사용자가 미드저니로 뽑은 그림을 보고 빚은 동물. 한 마리가 파일 하나이고, 여기서는 이름을 붙여 내보내기만 한다
import numpy as np
from glb import CACHE, Glb, Soup
from parts import AO, EXTRA
from lamb import lamb
from bear import bear
from rabbit import rabbit
from cat import cat
from dog import dog
from fox import fox

MADE = {'lamb': lamb, 'bear': bear, 'rabbit': rabbit, 'cat': cat, 'dog': dog, 'fox': fox}      # 이름 → 만드는 함수 (촘촘함, 조각 이름의 머리말, 눈꼬리를 더 내리는 각)

def look(o):
    """눈과 눈썹이 바라보는 방향 (화면 좌표: 오른쪽, 위, 앞). 내려다볼 때 눈매가 달라 보이지 않게 돌리는 축으로 쓴다"""
    v = np.array(o['n']) if 'n' in o else CACHE[o.name][1].sum(0); v = v / np.linalg.norm(v); return {'n': [round(float(x), 4) for x in (v[0], v[2], -v[1])]}

def export(parts, path):
    """동물 한 마리 = 파일 하나. 조각마다, 제자리에 서 있는 다른 조각에 가려지는 그늘까지 굽는다"""
    G = Glb(); at = {p: np.array(o.location) for p, o in parts.items()}
    for p, o in parts.items():
        Q, T, n = [], [], 0
        for r, v in parts.items():
            if r == p or r in EXTRA or r[:3] in ('eye', 'bro', 'mou') or (p[:3] != 'arm' and r[:3] == 'arm'): continue      # 팔은 자주 움직이니 몸과 다리에 그늘 자국을 남기지 않는다
            c = CACHE[v.name]; Q.append(c[0] + at[r] - at[p]); T.append(c[4][c[6]] + n); n += len(Q[-1])
        G.export(p, Soup(p).add(o), loc=o.location, ao=AO * o.get('ao', 1.0), clay=3, loose=.35 if p[:3] == 'arm' else None, floor=-at[p][2] - .004, near=(np.concatenate(Q), np.concatenate(T)), extras=look(o) if p[:3] in ('eye', 'bro') else None)
    size = G.save(path, 'SBC'); print('PET', path.replace('\\', '/').split('/')[-1], size, 'verts', sum(s[1] for s in G.stat), 'tris', sum(s[2] for s in G.stat)); return G
