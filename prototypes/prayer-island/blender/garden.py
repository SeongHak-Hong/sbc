# 정원 손질: 장미 넝쿨, 물가의 돌, 연못과 금붕어, 버섯 (build.py 가 쓴다)
#   꽃잎과 잎은 얇은 한 겹(Sheets)으로 빚는다. 화면에서는 양면으로 그린다 (world.js 의 vine)
import math, random
import bpy, bmesh
import numpy as np
from mathutils import Vector as V, Matrix, noise
from kit import IDS, hexc, mix, smooth
from glb import CACHE, SHADE, extract

RAD = math.radians
def frame(p, y, z, s=1.0):
    """y: 잎이 뻗는 쪽, z: 겉면이 보는 쪽 → 자리와 방향"""
    y = V(y).normalized(); x = y.cross(V(z)).normalized(); z = x.cross(y); return Matrix.Translation(p) @ Matrix((x, y, z)).transposed().to_4x4() @ Matrix.Scale(s, 4)
def around(n): t = V(n).orthogonal().normalized(); return t, V(n).cross(t).normalized()
def turn(v, n, deg): return Matrix.Rotation(RAD(deg), 3, V(n)) @ V(v)

class Sheets:
    """얇은 겹을 모아 두었다가 한꺼번에 Kit 에 넣는다 (하나씩 넣으면 느리다)"""
    def __init__(s): s.P, s.C, s.F, s.I = [], [], [], []
    def add(s, M, f, nu, nv, paint, pid, ends=(True, True)):
        """f(u, v): 자리 (u 뿌리 0 → 끝 1, v 왼쪽 -1 → 오른쪽 1) · paint(u, v): 색 · ends: 뿌리와 끝이 한 점으로 모이는지"""
        rows = []
        for i in range(nu + 1):
            u = i / nu; one = (i == 0 and ends[0]) or (i == nu and ends[1]); row = []
            for v in ([0.0] if one else [j / nv * 2 - 1 for j in range(nv + 1)]): row.append(len(s.P)); s.P.append(tuple(M @ V(f(u, v)))); s.C.append(paint(u, v))
            rows.append(row)
        n0 = len(s.F)
        for a, b in zip(rows, rows[1:]):
            for j in range(nv):
                if len(a) == 1: s.F.append((a[0], b[j + 1], b[j]))
                elif len(b) == 1: s.F.append((a[j], a[j + 1], b[0]))
                else: s.F.append((a[j], a[j + 1], b[j + 1], b[j]))
        s.I += [IDS[pid]] * (len(s.F) - n0)
    def dome(s, M, r, h, n, top, rim, pid):
        """납작한 모자 (꽃 가운데)"""
        c = len(s.P); s.P.append(tuple(M @ V((0, 0, h)))); s.C.append(top)
        for i in range(n): a = i / n * math.tau; s.P.append(tuple(M @ V((math.cos(a) * r, math.sin(a) * r, 0)))); s.C.append(rim)
        s.F += [(c, c + 1 + i, c + 1 + (i + 1) % n) for i in range(n)]; s.I += [IDS[pid]] * n
    def into(s, k):
        me = bpy.data.meshes.new('tmp'); me.from_pydata(s.P, [], s.F); n0, v0 = len(k.bm.faces), len(k.bm.verts); k.bm.from_mesh(me); bpy.data.meshes.remove(me)
        k.bm.faces.ensure_lookup_table(); k.bm.verts.index_update()
        for f, i in zip(k.bm.faces[n0:], s.I):
            f[k.idl] = i; f.smooth = True
            for l in f.loops: l[k.col] = (*s.C[l.vert.index - v0], 1.0)

# ───────── 잎 ─────────
GREENS = [(hexc('#5FA86E'), hexc('#8FD08A')), (hexc('#6DB572'), hexc('#A6DB93')), (hexc('#549C6B'), hexc('#7FC588')), (hexc('#7CBF74'), hexc('#BCE39C'))]      # (뿌리, 끝)
def leaf(S, p, d, n, l, w, tone, droop=.22, fold=.44, nu=4, pid='leaf'):
    """뾰족한 잎 한 장: 가운데 잎맥에서 접혀 있다. d: 뻗는 쪽, n: 겉면이 보는 쪽"""
    half = lambda u: w * math.sin(math.pi * u ** .80) ** .85 if 0 < u < 1 else 0; rib = mix(tone[1], (1, 1, 1), .28)
    S.add(frame(p, d, n), lambda u, v: (v * half(u), l * u, l * (.15 * math.sin(math.pi * u) - droop * u * u) + abs(v) * half(u) * fold), nu, 2, lambda u, v: mix(mix(tone[0], tone[1], .15 + .85 * u), rib, .75 if v == 0 and u > .1 else 0), pid)
def sprig(S, p, d, n, l, rnd, tone, side=2, lift=25):
    """장미 잎줄기: 끝에 한 장, 양옆에 한 장씩"""
    d = V(d).normalized(); n = V(n).normalized(); d = (d - n * d.dot(n)).normalized(); r = d.cross(n); a = RAD(lift); D = d * math.cos(a) + n * math.sin(a); N = n * math.cos(a) - d * math.sin(a)
    leaf(S, p + D * l * .40, D, N + r * rnd.uniform(-.25, .25), l, l * .30, tone, rnd.uniform(.12, .34))
    for s in ((-1, 1) if side == 2 else (rnd.choice((-1, 1)),)):
        e = (D * math.cos(RAD(58)) + r * s * math.sin(RAD(58))); leaf(S, p + D * l * .30, e, N + r * s * .25, l * rnd.uniform(.74, .90), l * .26, tone, rnd.uniform(.12, .34))

# ───────── 꽃 ─────────
#          꽃잎 가장자리, 가운데, 속
HUE = dict(pink=('#FFE6EB', '#FFBFCD', '#F08BA5'), rose=('#FFD0DA', '#F99FB4', '#E26C8C'), peach=('#FFEEDF', '#FFCBA9', '#F39A73'), cream=('#FFFFFC', '#FFF4E2', '#F6D2A8'), white=('#FFFFFF', '#FBF3F6', '#F3DCE2'))
HUE = {k: tuple(hexc(c) for c in v) for k, v in HUE.items()}
def petal(S, M, r0, z0, l, th0, th1, wrap, hue, deep, nu, nv, twist=.10, tip=.16):
    """꽃잎 한 장: 꽃의 축에서 th0 만큼 벌어져 나와 끝에서는 th1 만큼 벌어진다 (90 이 넘으면 끝이 뒤로 말린다). wrap: 축을 감싸는 반각, deep: 뿌리에 도는 속빛"""
    a, b = RAD(th0), RAD(th1 - th0)
    def f(u, v):
        s, c = ((math.cos(a) - math.cos(a + b * u)) / b, (math.sin(a + b * u) - math.sin(a)) / b) if abs(b) > 1e-4 else (math.sin(a) * u, math.cos(a) * u)
        g = 1 - tip * v * v * u; rho = (r0 + l * s * g) * (1 + twist * v); w = RAD(wrap) * (math.sin(math.pi * (.16 + .62 * u)) ** .75); return rho * math.sin(v * w), rho * math.cos(v * w), z0 + l * c * g
    S.add(M, f, nu, nv, lambda u, v: mix(mix(hue[2], hue[1], min(1, u * 1.5 + 1 - deep)), hue[0], smooth((u - .45) / .55) * .9 + .10 * abs(v)), 'bloom', (False, False))
def rose(S, p, up, r, hue, rnd, fine=True):
    """겹꽃잎 장미. p: 꽃받침, up: 꽃이 보는 쪽, r: 반지름"""
    up = V(up).normalized(); t, _ = around(up); h = HUE[hue]; q = rnd.uniform(0, 360)
    rings = [(5, .16, .00, .92, 78, 106, 43, .75), (5, .13, .04, .78, 56, 62, 46, .9), (4, .09, .10, .62, 34, 18, 58, 1.0), (3, .035, .16, .50, 20, -26, 74, 1.0)] if fine else [(5, .14, .00, .92, 74, 98, 44, .8), (4, .10, .06, .70, 44, 34, 56, 1.0), (3, .04, .14, .52, 20, -22, 74, 1.0)]
    for i, (n, r0, z0, l, a0, a1, w, deep) in enumerate(rings):
        nu, nv = ((4, 4) if i == 0 else (3, 4)) if fine else (3, 2)
        for j in range(n):
            y = turn(t, up, q + i * 41 + j * 360 / n + rnd.uniform(-5, 5)); petal(S, frame(p, y, up), r * r0, r * z0, r * l * rnd.uniform(.94, 1.05), a0 + rnd.uniform(-5, 5), a1 + rnd.uniform(-6, 6), w, h, deep, nu, nv)
    S.dome(frame(V(p) + up * r * .12, t, up), r * .20, r * .36, 6, mix(h[1], h[2], .55), h[2], 'bloom')      # 속이 뚫려 보이지 않게
def blossom(S, p, up, r, hue, rnd, eye=('#FFE08A', '#F4B84E'), n=5, open_=(66, 84)):
    """잔꽃: 둥근 꽃잎 다섯 장과 노란 가운데"""
    up = V(up).normalized(); t, _ = around(up); h = HUE[hue]; q = rnd.uniform(0, 360)
    for j in range(n): petal(S, frame(p, turn(t, up, q + j * 360 / n), up), r * .10, 0, r * .92, *open_, 180 / n * 1.02, h, .55, 2, 2, 0, .22)
    S.dome(frame(V(p) + up * r * .10, t, up), r * .27, r * .20, 6, hexc(eye[0]), hexc(eye[1]), 'none')
def bud(S, p, d, r, hue, rnd):
    """꽃봉오리: 꽃잎 셋이 말려 있고 아래에 꽃받침"""
    d = V(d).normalized(); t, _ = around(d); h = HUE[hue]; q = rnd.uniform(0, 360)
    for j in range(3): petal(S, frame(p, turn(t, d, q + j * 120), d), r * .12, 0, r * 1.9, 34, -30, 82, h, .9, 3, 2, .12, .10)
    for j in range(3): leaf(S, p - d * r * .15, d * .75 + turn(t, d, q + 60 + j * 120) * .55, turn(t, d, q + 60 + j * 120) * -1 + d * .2, r * 1.2, r * .34, GREENS[0], -.12, .3, 3)
def lotus(S, p, r, hue, rnd):
    q = rnd.uniform(0, 360); up = V((0, 0, 1)); h = HUE[hue]
    for i, (n, l, a0, a1, w) in enumerate(((7, 1.0, 66, 58, 25), (5, .80, 42, 26, 34))):
        for j in range(n): y = turn((1, 0, 0), up, q + i * 26 + j * 360 / n); petal(S, frame(p, y, up), r * .10, 0, r * l, a0, a1, w, h, .7, 3, 2, 0, .55)
    S.dome(frame(V(p) + up * r * .16, (0, 1, 0), up), r * .22, r * .12, 7, hexc('#FFE59A'), hexc('#F2BE5C'), 'none')
def tuft(S, p, h, rnd, n=6, tone=None, spread=.55):
    """풀 한 포기: 가느다란 잎이 바깥으로 휘어진다"""
    q = rnd.uniform(0, 360)
    for j in range(n): a = RAD(q + j * 360 / n + rnd.uniform(-22, 22)); o = V((math.cos(a), math.sin(a), 0)); d = o * spread * rnd.uniform(.5, 1.1) + V((0, 0, 1)); leaf(S, V(p) + o * h * .06, d, V((0, 0, 1)) * .4 - o, h * rnd.uniform(.72, 1.08), h * .105, tone or rnd.choice(GREENS), -.30, .30, 3)

# ───────── 문을 감은 장미 넝쿨 ─────────
ARC, TOP, LEG = .86, 1.95, .86; HALF = math.pi * ARC / 2      # 문의 반지름, 아치 가운데 높이, 기둥 자리, 꼭대기에서 어깨까지의 길이
def rail(d):
    """문틀을 따라 잰 자리 d (꼭대기 0, 왼쪽 -, 오른쪽 +) → (틀 가운데, 나아가는 쪽, 바깥쪽, 틀 두께)"""
    s = 1 if d >= 0 else -1; a = abs(d)
    if a <= HALF: t = d / ARC; o = V((math.sin(t), 0, math.cos(t))); return V((0, 0, TOP)) + o * ARC, V((math.cos(t), 0, -math.sin(t))), o, .165, False
    z = TOP - (a - HALF); return V((s * LEG, 0, z)), V((0, 0, -s)), V((s, 0, 0)), .235 if z > 1.80 else .26 if z < .23 else .165, True
def skin(d, phi):
    """문틀 겉면의 한 점: phi 0 바깥, 90 앞, 180 안쪽"""
    c, t, o, r, leg = rail(d); a = RAD(phi); n = o * math.cos(a) + V((0, -math.sin(a), 0)); return c + n * (r / max(abs(math.cos(a)), abs(math.sin(a))) if leg else r), n, t
ROSES = [      # (자리, 도는 각, 크기, 빛깔): 십자가 아래와 어깨에 모이고 기둥으로 갈수록 드문드문. 좌우가 똑같지 않게
    (.03, 74, .138, 'cream'), (-.19, 88, .098, 'rose'), (.22, 98, .092, 'peach'), (-.50, 84, .090, 'cream'), (.52, 26, .096, 'white'), (-.80, 88, .098, 'pink'), (.86, 84, .100, 'peach'), (-1.14, 40, .094, 'white'), (1.20, 96, .096, 'rose'), (-1.52, 100, .096, 'cream'), (1.50, 20, .100, 'pink'), (-2.06, 96, .094, 'white'), (2.04, 100, .092, 'cream'),
    (-.35, 54, .158, 'pink'), (-.60, 104, .108, 'cream'), (-.66, 22, .118, 'peach'), (-.97, 62, .176, 'rose'), (-1.24, 108, .112, 'pink'), (-1.30, 26, .128, 'cream'), (-1.74, 66, .142, 'peach'), (-2.02, 22, .104, 'pink'), (-2.30, 88, .120, 'cream'), (-2.70, 48, .136, 'pink'), (-2.94, 100, .110, 'rose'), (-2.96, 8, .112, 'cream'),
    (.30, 34, .122, 'cream'), (.38, 96, .118, 'rose'), (.69, 58, .170, 'pink'), (1.00, 104, .116, 'cream'), (1.02, 24, .118, 'pink'), (1.31, 62, .160, 'peach'), (1.66, 96, .112, 'pink'), (1.84, 36, .134, 'cream'), (2.26, 76, .128, 'rose'), (2.62, 28, .108, 'peach'), (2.80, 88, .140, 'pink'), (2.98, 40, .112, 'cream'),
]
def vine(k, seed=7):
    """문을 감고 올라간 장미 넝쿨. 꽃 자리는 ROSES 로 정해 두고 그 사이를 잔꽃과 잎으로 채운다"""
    rnd = random.Random(seed); S = Sheets(); taken = []
    def free(p, r, m=.86): return all((p - q).length > (r + s) * m for q, s in taken)
    # 줄기 두 가닥이 기둥을 감고 올라가 꼭대기에서 만난다
    for ph, pitch in ((20, 175), (200, 175)):
        for s in (-1, 1): pts = [skin(s * (3.02 - i * .075), ph + pitch * i * .075 * 1.0) for i in range(41)]; k.tube([p + n * .012 for p, n, _ in pts], lambda q: .030 - .016 * q, ('#93B37E', '#7D9C6B'), seg=5, pid='leaf', cap=False)
    for d, phi, r, hue in ROSES:
        p, n, t = skin(d, phi); up = (n + V((0, -.30, .16))).normalized(); c = p + n * r * .10; taken.append((c + up * r * .35, r)); rose(S, c, up, r, hue, rnd, r > .115)
        for j in range(4): a = rnd.uniform(0, 360) if j > 2 else j * 120 + rnd.uniform(-20, 20); e = turn(around(up)[0], up, a); leaf(S, c + e * r * .45 - up * r * .12, e + up * .12, up, r * rnd.uniform(.95, 1.25), r * .40, rnd.choice(GREENS), .25)      # 꽃을 받치는 잎
    # 잔꽃과 봉오리
    n_, tries = 0, 0
    while n_ < 42 and tries < 1200:
        tries += 1; d = rnd.uniform(-3.0, 3.0); phi = rnd.uniform(-12, 128); p, n, t = skin(d, phi); r = rnd.uniform(.048, .066)
        if abs(d) < .15 or not free(p + n * .05, r * 1.15): continue
        up = (n + V((0, -.35, .22)) + V([rnd.uniform(-.2, .2) for _ in range(3)])).normalized(); q = p + n * rnd.uniform(.035, .075); taken.append((q, r)); n_ += 1
        if n_ % 5 == 0: bud(S, q, n + t * rnd.uniform(-.6, .6) + V((0, -.2, .35)), r * .72, rnd.choice(['rose', 'pink', 'peach']), rnd)
        else: blossom(S, q, up, r, rnd.choice(['white', 'white', 'cream', 'pink']), rnd)
    # 잎: 밑에는 눌린 잎을 촘촘히, 위에는 들린 잎줄기를 드문드문. 꼭대기에서 어깨까지 가장 우거지고 기둥 가운데는 흰 틀이 조금 비친다
    def thick(d): a = abs(d); return 1.0 if a < 1.46 else .84 if a < 1.95 else .60 if a < 2.62 else .92
    big = [(q, r) for q, r in taken if r > .08]
    for layer, count in ((0, 430), (1, 250)):
        for i in range(count):
            d = (i + rnd.random()) / count * 6.12 - 3.06
            if rnd.random() > thick(d): continue
            phi = rnd.uniform(-78, 150) if layer == 0 else rnd.gauss(56, 44); phi = max(-85 if abs(d) > .16 else 62, min(150, phi)); p, n, t = skin(d, phi); b = around(n)[0]; e = turn(b, n, rnd.uniform(0, 360))
            if e.z < -.55: e = -e                                                              # 잎끝이 아래만 보지 않게
            if layer == 0:
                l = rnd.uniform(.135, .180)
                if all((p + e * l * .55 + n * .06 - q).length > r * .80 for q, r in big): leaf(S, p + n * .010, e + n * rnd.uniform(.08, .28), n, l, l * rnd.uniform(.31, .35), rnd.choice(GREENS[:3]), rnd.uniform(.1, .3))      # 꽃 한가운데로 뚫고 나오지 않게
            elif free(p + n * .07, .055, .92): sprig(S, p + n * .015, e, n, rnd.uniform(.115, .150), rnd, rnd.choice(GREENS), 2, rnd.uniform(18, 42))
    # 바깥으로 살짝 삐져나온 새 가지
    for d, phi, l in ((-1.10, -8, .30), (-.46, 6, .22), (.86, -4, .28), (1.56, 14, .26), (-1.92, 4, .24), (2.42, 6, .22), (-2.62, 10, .20)):
        p, n, t = skin(d, phi); s = 1 if d >= 0 else -1; e = (n + t * s * .35 + V((0, 0, .25))).normalized(); pts = [p + e * l * u + V((0, 0, -.30 * l * u * u)) for u in [i / 6 for i in range(7)]]; k.tube(pts, lambda q: .013 - .008 * q, ('#9CC088', '#86AC78'), seg=5, pid='leaf', cap=False)
        for i in range(1, 7): o = V((0, -1, 0)).cross(e) * (1 if i % 2 else -1); leaf(S, pts[i], (e + o * .9 + V((0, -.2, 0))) if i < 6 else e, V((0, -1, .4)), .092 if i < 6 else .10, .030, GREENS[3 if i > 3 else 1], .15, .35, 3)
    S.into(k); return k
def warm(name, base=SHADE, leaf_=(.42, .62, .50)):
    """꽃과 잎의 골에는 보랏빛 대신 제 빛깔의 그늘이 돌게 한다 (구운 그늘의 빛깔을 조각 번호마다 바꾼다). base: 나머지 조각의 그늘"""
    c = extract(bpy.data.objects[name]); C, I = c[2], c[3]; S = np.array(np.broadcast_to(np.array(base, np.float32), (len(I), 3)), np.float32); m = I == IDS['bloom']
    t = np.clip((1 - C[m].min(1) / C[m].max(1)) * 3.2, 0, 1)[:, None]; S[m] = np.array([.96, .86, .82]) * (1 - t) + np.array([.94, .56, .60]) * t      # 흰 꽃은 옅은 살굿빛, 분홍 꽃은 장밋빛
    S[I == IDS['leaf']] = leaf_; CACHE[name] = (*c[:5], S, c[6])

# ───────── 물가의 돌 ─────────
STONES = [('#FFFEFC', '#D9D0E0'), ('#F3EEF5', '#C2B9D0'), ('#FCF3E9', '#D8C7BC'), ('#EAEFF6', '#B9C2D4'), ('#FFFFFF', '#DAD6E6')]
def stone(k, x, y, z, r, rnd, tint=None, tall=.74, seg=10, ring=7):
    """둥글지만 조금씩 다르게 생긴 돌. 아랫부분은 땅에 묻힌다"""
    t = bmesh.new(); bmesh.ops.create_uvsphere(t, u_segments=seg, v_segments=ring, radius=1.0); o = V((rnd.uniform(0, 60), rnd.uniform(0, 60), 0))
    for v in t.verts: v.co *= 1 + .24 * noise.noise(v.co * 1.15 + o)
    bmesh.ops.delete(t, geom=[f for f in t.faces if max(v.co.z for v in f.verts) < -.42], context='FACES')
    k._add(t, k.M((x, y, z), (rnd.uniform(-9, 9), rnd.uniform(-9, 9), rnd.uniform(0, 360)), (r * rnd.uniform(1.02, 1.30), r * rnd.uniform(.90, 1.04), r * tall * rnd.uniform(.86, 1.12))), tint or rnd.choice(STONES), 'none')
def bank(k, path, zf, rnd, sizes, closed=False, off=.5, keep=lambda x, y: True, extra=.6):
    """물가 한쪽을 따라 크고 작은 돌을 서로 닿게 앉힌다. path: (물 가장자리, 물 바깥쪽) 의 줄, zf: 땅 높이, sizes: 큰 돌과 잔돌이 섞인 차례, extra: 돌 사이 뒤편에 잔돌을 더할 확률"""
    P = [V((*p, 0)) for p, _ in path]; O = [V((*o, 0)).normalized() for _, o in path]
    if closed: P.append(P[0]); O.append(O[0])
    L = [0.0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    def at(s):
        s = max(0, min(L[-1] - 1e-6, s)); i = max(j for j in range(len(L) - 1) if L[j] <= s); u = (s - L[i]) / max(1e-9, L[i + 1] - L[i]); return P[i].lerp(P[i + 1], u), O[i].lerp(O[i + 1], u).normalized()
    s, i, last, spots = 0.0, 0, 0.0, []
    while True:
        r = sizes[i % len(sizes)] * rnd.uniform(.90, 1.12); s += (last + r) * .93 if i else 0; i += 1
        if s > L[-1] - (last * .8 if closed else 0): break
        p, o = at(s); c = p + o * (r * off + rnd.uniform(-.010, .014))
        if keep(c.x, c.y):
            stone(k, c.x, c.y, zf(c.x, c.y) + r * .16, r, rnd, tall=rnd.uniform(.66, .86)); spots.append((c, r, o))
            if last and rnd.random() < extra: q, o2 = at(s - r * .9); e = q + o2 * (r * off + max(r, last) * .95 + .012); rr = rnd.uniform(.020, .036); keep(e.x, e.y) and stone(k, e.x, e.y, zf(e.x, e.y) + rr * .2, rr, rnd, seg=8, ring=5)
        last = r
    return spots

# ───────── 물길 ─────────
def half(q): return (.150 + .062 * smooth(1 - q / .20) + .035 * smooth((q - .72) / .28) + .012 * math.sin(q * 17)) * math.sqrt(max(.02, 1 - max(0, 1 - q / .085) ** 2))      # 물의 반너비: 분수 밑 둥근 웅덩이와 섬 끝에서 넓어진다 (q: 0 분수 → 1 섬 끝)
def stream(k, W, zf, rim, rnd):
    """분수에서 섬 끝까지 가는 물길의 모래 바닥, 양옆의 돌과 풀. 물은 화면에서 흐르게 그린다. W: 가운데 줄, zf: 땅 높이, rim: 섬 끝이 1"""
    n = len(W); D = [(W[min(i + 1, n - 1)] - W[max(0, i - 1)]).normalized() for i in range(n)]; R = [V((-d.y, d.x, 0)) for d in D]; L = [0.0]
    for a, b in zip(W, W[1:]): L.append(L[-1] + (b - a).length)
    H = [half(l / L[-1]) for l in L]
    t = bmesh.new(); rows = []; sand, wet = hexc('#F7ECDC'), hexc('#CFE3DA')
    for p, r, h in zip(W, R, H):
        if rim(p.x, p.y) > .965: break
        rows.append([(t.verts.new((q.x, q.y, zf(q.x, q.y) + z)), c) for q, z, c in ((p + r * (h + .13) * -1, .002, 0), (p - r * (h + .05), .012, 1), (p - r * h * .8, .004, 2), (p + r * h * .8, .004, 2), (p + r * (h + .05), .012, 1), (p + r * (h + .13), .002, 0))])
    tone = {v.co.to_tuple(4): (hexc('#C9DFA4'), sand, wet)[c] for row in rows for v, c in row}
    for a, b in zip(rows, rows[1:]):
        for j in range(5): t.faces.new((a[j][0], a[j + 1][0], b[j + 1][0], b[j][0]))
    bmesh.ops.recalc_face_normals(t, faces=t.faces); t.normal_update()
    if sum(f.normal.z for f in t.faces) < 0: bmesh.ops.reverse_faces(t, faces=t.faces[:])
    k._add(t, Matrix.Identity(4), lambda co, n: tone.get(co.to_tuple(4), sand), 'none')
    S = Sheets(); every = []; clear = lambda q: all((q - c).length > r * 1.12 for c, r, _ in every)      # 돌 위로 풀이 솟지 않게
    for s, sizes in ((-1, (.092, .054, .070, .044, .080, .060, .100, .048, .066)), (1, (.064, .096, .050, .074, .046, .088, .056, .072))):
        edge = [((p.x + r.x * s * h, p.y + r.y * s * h), (r.x * s, r.y * s)) for p, r, h in zip(W, R, H)]; spots = bank(k, edge[1:], zf, rnd, sizes, off=.46, keep=lambda x, y: rim(x, y) < .950 and (W[0] - V((x, y, 0))).length > .175, extra=.5); every += spots
        for i, (c, r, o) in enumerate(spots):
            if i % 4 == 1 and clear(q := c + o * (r + .055)): tuft(S, (q.x, q.y, zf(q.x, q.y) - .004), rnd.uniform(.13, .19), rnd, rnd.choice((5, 6, 7)))
            if i % 4 == 3:
                for e in range(rnd.choice((2, 3))): q = c + o * (r + rnd.uniform(.05, .10)) + V((-o.y, o.x, 0)) * (e - 1) * .075; z = zf(q.x, q.y); g = rnd.uniform(.050, .085); k.tube([(q.x, q.y, z), (q.x + .006, q.y, z + g)], .006, ('#A5D490', '#7CBF74'), seg=4, pid='leaf', cap=False); blossom(S, V((q.x + .006, q.y, z + g)), (0, -.45, 1), rnd.uniform(.034, .042), ('white', 'pink', 'cream')[(i + e) % 3], rnd)
        i = max(j for j in range(n) if rim(W[j].x, W[j].y) < .945); q = W[i] + R[i] * s * (H[i] + .075); stone(k, q.x, q.y, zf(q.x, q.y) + .020, .118, rnd, STONES[0], tall=.80, seg=12, ring=8)      # 폭포 어귀의 큰 돌
    S.into(k); return k

# ───────── 연못 ─────────
def shore(a): return 1 + .085 * math.sin(2 * a + .5) + .055 * math.sin(3 * a + 2.1)      # 물가가 조금 울퉁불퉁한 둥근 연못
POND = (.52, .39)
def pond(k, rnd):
    """둥근 연못: 얕은 가장자리는 밝고 가운데는 깊다. 금붕어는 화면에서 헤엄친다"""
    at = lambda a, q: (math.cos(a) * POND[0] * shore(a) * q, math.sin(a) * POND[1] * shore(a) * q); N = 44
    def disc(qs, zs, paint, pid):
        t = bmesh.new(); rows = [[t.verts.new((*at(i / N * math.tau, q), z)) for i in range(N)] for q, z in zip(qs, zs)]
        for a, b in zip(rows, rows[1:]):
            for i in range(N): j = (i + 1) % N; t.faces.new((a[i], b[i], b[j], a[j]))
        if qs[0] < .3: t.faces.new(rows[0])
        bmesh.ops.recalc_face_normals(t, faces=t.faces); t.normal_update()
        if sum(f.normal.z for f in t.faces) < 0: bmesh.ops.reverse_faces(t, faces=t.faces[:])
        k._add(t, Matrix.Identity(4), lambda co, n: paint(math.hypot(co.x / POND[0], co.y / POND[1]) / shore(math.atan2(co.y / POND[1], co.x / POND[0]))), pid)
    disc((1.0, 1.20), (.010, .001), lambda q: mix(hexc('#F6EADB'), hexc('#DCE3B8'), smooth((q - 1.02) / .18)), 'none')      # 물가의 모래
    c0, c1, c2 = hexc('#CDF1F4'), hexc('#92D8F0'), hexc('#6CC4EA'); disc((.16, .34, .52, .68, .82, .93, 1.03), (.017,) * 7, lambda q: mix(mix(c2, c1, smooth((q - .25) / .50)), c0, smooth((q - .74) / .28)), 'water')
    rim = [(at(a, 1.0), (math.cos(a) / POND[0], math.sin(a) / POND[1])) for a in [i / 60 * math.tau + 2.2 for i in range(60)]]; bank(k, rim, lambda x, y: 0, rnd, (.088, .052, .070, .040, .062, .080, .046, .058), closed=True, off=.55, extra=.45)
    S = Sheets()
    for a, q, r, w in ((.75, .60, .088, 200), (1.45, .66, .062, 330), (3.75, .56, .078, 80), (4.35, .70, .052, 20)):      # 연잎: 한쪽이 갈라진 둥근 잎
        x, y = at(a, q); t = bmesh.new(); c = t.verts.new((0, 0, .003)); R = [t.verts.new((math.cos(RAD(w + 16 + j * 328 / 14)) * r, math.sin(RAD(w + 16 + j * 328 / 14)) * r, .010 + .004 * math.sin(j * 2.1))) for j in range(15)]
        for i in range(14): t.faces.new((c, R[i], R[i + 1]))
        k._add(t, Matrix.Translation((x, y, .019)), lambda co, n, x=x, y=y, r=r: mix(hexc('#7CC47F'), hexc('#B5E3A0'), smooth(math.hypot(co.x - x, co.y - y) / r)), 'none')
    x, y = at(.75, .60); lotus(S, V((x + .010, y + .006, .026)), .066, 'pink', rnd)
    for x, y, h in ((-.40, .33, .30), (-.33, .385, .38), (-.46, .27, .24)):                      # 부들
        top = V((x - .03, y + .02, h)); k.tube([(x, y, 0), (x - .012, y + .006, h * .55), tuple(top)], .0075, ('#A7D190', '#79B374'), seg=5, pid='leaf'); k.ball(top - V((.004, 0, .035)), (.0165, .0165, .046), ('#C08A62', '#A06F4E'), seg=8, ring=6, pid='leaf')
    tuft(S, (-.41, .32, .0), .20, rnd, 7); tuft(S, (.50, .26, .0), .15, rnd, 6); tuft(S, (.40, -.33, .0), .12, rnd, 5); S.into(k); return k

# ───────── 금붕어 ─────────
def fish(k, kind):
    """통통한 금붕어: 머리가 앞(-y)을 본다. 꼬리는 위에서 봐도 보이게 양쪽으로 펼친다"""
    PAL = dict(gold=('#FF8E4A', '#FFC48E', '#FFE2C2'), koi=('#FFFDF9', '#F6E9E4', '#FFE9DC'), sun=('#FFC94D', '#FFE9A6', '#FFF3CF')); up, low, fin = (hexc(c) for c in PAL[kind]); spot = hexc('#FF7F45'); L = .165; S = Sheets()
    prof = [(0, 0), (.017, .012), (.030, .045), (.041, .10), (.048, .18), (.051, .28), (.049, .40), (.042, .54), (.031, .69), (.021, .84), (.016, 1.0)]      # (반지름, 코에서 꼬리까지)
    def skin_(co, n):
        c = mix(low, up, smooth((co.z + .030) / .055))
        if kind == 'koi': s = noise.noise(V((co.x * 11 + 3.1, co.y * 13 + 1.7, 0))) + (.30 if co.y < -L * .32 else 0); c = mix(c, spot, smooth((s - .10) / .06) * smooth((co.z + .012) / .02))
        return c
    k.lathe([(r, z * L) for r, z in prof] + [(0, L * 1.01)], skin_, loc=(0, -L * .5, 0), rot=(-90, 0, 0), seg=14, pid='fish', scale=(1.0, .92, 1))
    tail = lambda u, v: mix(mix(up, fin, .35 + .65 * u), (1, 1, 1), .25 * abs(v))
    for s in (-1, 1):
        S.add(Matrix.Identity(4), lambda u, v, s=s: (s * (.006 + .046 * u ** 1.2 + .024 * v * math.sin(math.pi * min(1, .20 + .68 * u))), L * .42 + .100 * u - .026 * v * math.sin(math.pi * min(1, .20 + .68 * u)), .004 + .012 * u), 5, 3, tail, 'fish', (False, False))      # 꼬리 두 갈래
        S.add(Matrix.Identity(4), lambda u, v, s=s: (s * (.042 + .044 * u), -L * .13 + .030 * u + .019 * v * math.sin(math.pi * (.2 + .7 * u)), -.006 - .010 * u), 3, 2, tail, 'fish', (True, False))      # 가슴지느러미
        k.ball((s * .0335, -L * .365, .020), (.0110, .0115, .0115), '#2E2630', seg=10, ring=7, pid='fish'); k.ball((s * .0380, -L * .385, .0265), (.0038, .0038, .0038), '#FFFFFF', seg=6, ring=4, pid='fish')
    S.add(Matrix.Identity(4), lambda u, v: (.0, -L * .16 + L * .44 * u, .042 - .016 * u + (.026 * math.sin(math.pi * u) ** .8) * (v * .5 + .5)), 5, 1, tail, 'fish')      # 등지느러미
    S.into(k); return k

# ───────── 떠다니는 작은 섬에 쓰는 것들 ─────────
def dangle(k, shape, rx, ry, rnd, n=7, long=.62):
    """섬 가장자리에서 늘어진 담쟁이. shape(각): 섬 둘레의 울퉁불퉁한 정도"""
    S = Sheets(); q = rnd.uniform(0, 360)
    for i in range(n):
        a = RAD(q + i * 360 / n + rnd.uniform(-16, 16)); o = V((math.cos(a), math.sin(a), 0)); c = V((o.x * rx * shape(a), o.y * ry * shape(a), 0)); l = long * rnd.uniform(.45, 1.0); tone = rnd.choice(GREENS[:3]); w = rnd.uniform(-.06, .06); side = V((-o.y, o.x, 0))
        pts = [c * (1.045 - .06 * u) + side * w * math.sin(u * 3) + V((0, 0, -.08 - l * u)) for u in (0, .25, .5, .75, 1)]; k.tube(pts, lambda t: .017 - .009 * t, ('#8DB87C', '#7BA86F'), seg=4, pid='none', cap=False)
        for j in range(5): f = (j - 2) / 2; leaf(S, c * (.985 + .02 * (j % 2)) + side * f * .10 + V((0, 0, -.045)), side * f * 1.1 + o * .8 + V((0, 0, -.35 - .2 * (j % 2))), o * .5 + V((0, 0, 1)), rnd.uniform(.15, .19), .062, GREENS[(i + j) % 4], .30, .35, 3, 'none')      # 가장자리에 소복한 잎
        m = max(3, int(l / .095))
        for j in range(m + 1): u = j / m; p = c * (1.05 - .06 * u) + side * w * math.sin(u * 3) + V((0, 0, -.07 - l * u)); d = (side * (1 if j % 2 else -1) * .9 + V((0, 0, -.8)) + o * .25) if j < m else V((0, 0, -1)); leaf(S, p, d, o + V((0, 0, .35)), rnd.uniform(.14, .17) * (1.1 - .35 * u), .056, tone, .12, .3, 3, 'none')
    S.into(k)
def meadow(k, spots, zf, rnd, r=(.075, .115), hues=('pink', 'white', 'peach', 'cream', 'rose')):
    """둥근 꽃잎 다섯 장짜리 꽃밭. spots: [(x, y), …]"""
    S = Sheets()
    for i, (x, y) in enumerate(spots):
        z = zf(x, y); g = rnd.uniform(.10, .20); q = V((x + rnd.uniform(-.02, .02), y + rnd.uniform(-.02, .02), z + g)); k.tube([(x, y, z - .02), tuple(q)], .011, ('#A5D490', '#6FB071'), seg=4, pid='leaf', cap=False); blossom(S, q, (rnd.uniform(-.25, .25), -.55, 1), rnd.uniform(*r), hues[i % len(hues)], rnd)
        for e in range(2): a = RAD(rnd.uniform(0, 360)); leaf(S, V((x, y, z)), (math.cos(a), math.sin(a), .8), (-math.cos(a), -math.sin(a), .6), rnd.uniform(.10, .15), .030, GREENS[(i + e) % 4], -.25, .3, 3)
    S.into(k)
def rock(k, x, y, z, r, rnd, tint=('#F3EEF5', '#B9AFCB')): stone(k, x, y, z, r, rnd, tint, tall=.95, seg=14, ring=10)
def birdhouse(k, x, y, z, s=1.0):
    """나무 기둥 위의 새집"""
    G = k.G; k.G = G @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(RAD(-14), 4, 'Z') @ Matrix.Scale(s, 4); k.tube([(0, 0, .22), (.02, 0, .70), (0, 0, 1.05)], .060, ('#C99B72', '#9C6E50'), seg=8); k.box((0, 0, 1.28), (.42, .40, .46), ('#FFFDF9', '#EFE3E0'), bevel=.04)
    k.prism([(-.21, 1.50), (.21, 1.50), (0, 1.76)], -.20, .20, '#FFF6EE')
    for t in (-1, 1): k.box((t * .152, 0, 1.612), (.45, .56, .062), ('#F7A9A8', '#E9857F'), bevel=.022, rot=(0, t * 51, 0))
    k.tube([(0, -.285, 1.785), (0, .285, 1.785)], .036, ('#F7A9A8', '#E9857F'), seg=8)
    k.ball((0, -.205, 1.32), (.085, .012, .085), '#7A5B52', seg=14, ring=6); k.tube([(0, -.19, 1.17), (0, -.30, 1.17)], .018, ('#C99B72', '#9C6E50'), seg=6); k.tube([(math.cos(a) * .095, -.21, 1.32 + math.sin(a) * .095) for a in [i / 14 * math.tau for i in range(15)]], .016, ('#FFE3A1', '#E6B25A'), seg=5, cap=False); k.G = G
def swing(k, x, y, z, h, w=.34):
    """나뭇가지에 매단 그네"""
    for s in (-1, 1): k.tube([(x + s * w * .42, y, z + h), (x + s * w * .42, y, z + .01)], .011, '#E9D2B4', seg=5, cap=False)
    k.box((x, y, z), (w, .17, .040), ('#F6D09A', '#C28A5B'), bevel=.014)

# ───────── 버섯 ─────────
def mushroom(k, x, y, z, h, r, cap, rnd):
    lean = rnd.uniform(-7, 7); M = k.M((x, y, z), (lean, rnd.uniform(-7, 7), rnd.uniform(0, 360))); G = k.G; k.G = G @ M
    k.lathe([(0, -.02), (h * .20, -.02), (h * .17, h * .25), (h * .13, h * .72), (h * .13, h * .92)], ('#FFFBF3', '#EADCCF'), seg=12)
    k.lathe([(r * .30, h * .80), (r * .80, h * .76), (r * .99, h * .80), (r * 1.0, h * .88), (r * .90, h * .88 + r * .32), (r * .62, h * .88 + r * .60), (r * .28, h * .88 + r * .72), (0, h * .88 + r * .75)], cap, seg=20)
    for a, e in ((20, .52), (110, .60), (205, .50), (290, .62), (60, .18), (240, .24)):
        t = RAD(a); q = e; rr = r * (.90 if q > .4 else .5) * (.92 if q > .55 else 1); zz = h * .88 + r * (.36 if q > .55 else .42 if q > .4 else .70); k.ball((math.cos(t) * rr * (.88 if q > .4 else .5), math.sin(t) * rr * (.88 if q > .4 else .5), zz), (r * .13, r * .13, r * .07), ('#FFFFFF', '#FFF3EC'), seg=7, ring=5)
    k.G = G
