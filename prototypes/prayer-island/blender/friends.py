# 기도 섬의 친구들: 사용자가 미드저니로 뽑은 그림을 보고 빚은 동물
#   길이 단위는 그림의 점(px). 그림 속 키 535점을 화면 키 H 로 줄인다. 앞이 -y, 위가 +z, 발바닥이 z = 0
#   조각: body head armL armR footL footR + 표정 eyeL eyeR(뜬 눈) mouth(평소 입) / shut(기도할 때 감은 눈) joy(기쁠 때 눈) smile(잔잔한 입)
import math
import numpy as np
from glb import CACHE, Glb, Soup
from soft import Clay, bone, both, carve, col, lump, melt, mixc, step

H = 1.28; PX = H / 535
EXTRA = ('shut', 'joy', 'smile')      # 평소에는 숨겨 두는 표정
AO = .16                              # 그늘이 번지는 거리: 작은 찰흙 인형처럼 맞닿은 곳에만 또렷하게
CLEAR = (1.0, .94, .90)               # 골에 도는 빛깔: 눈은 그늘에서도 맑게, 털은 살구, 살은 분홍, 실은 옅은 겨자
WOOLY, FLESH, YARN, LEATHER = (.90, .44, .24), (.96, .60, .50), (.84, .76, .48), (.82, .70, .44)

# ───────── 뜨개 ─────────
def stitch(s, v, rows, pitch, La, Lb, lean, tilt=.5):
    """뜨개 결의 높이. s = 길이 방향, v = 폭 방향, rows = 이랑의 가운데들. 이랑마다 쌀알이 번갈아 기울고, 한쪽 끝이 다음 알 밑으로 들어간다"""
    out = np.zeros_like(s); i0 = np.round(s / pitch - .5); c, k = math.cos(lean), .07
    for r, vr in enumerate(rows):
        n = math.sin(lean) * (-1 if r % 2 else 1)
        for j in (-1, 0, 1):
            ds = s - (i0 + j + .5) * pitch; dv = v - vr; a = (ds * c + dv * n) / La; b = (dv * c - ds * n) / Lb; q = 1 - np.minimum(np.abs(a), 2) ** 1.8 - np.minimum(np.abs(b), 2) ** 2
            h = np.sqrt(np.maximum(q, 0)) * (1 - tilt * (a + 1) / 2); m = np.maximum(k - np.abs(out - h), 0) / k; out = np.maximum(out, h) + m * m * k * .25
    return np.maximum(out, .16)
def smooth_table(xs, ys, step_=2.0, turns=8):
    """꺾인 표를 부드러운 곡선으로"""
    x = np.arange(xs[0], xs[-1] + step_, step_); y = np.interp(x, xs, ys)
    for _ in range(turns): y[1:-1] = (y[:-2] + y[1:-1] * 2 + y[2:]) / 4
    return x, y

# ───────── 양: 졸린 눈, 시큰둥한 입, 뜨개 목도리, 작은 가방 ─────────
def lamb(q=1.0, name='lamb', droop=7.6):
    """q: 촘촘함. 내 동물은 1, 멀리 서 있는 이웃은 작게. droop: 눈꺼풀이 바깥으로 처지는 각"""
    WOOL, WOOL_LOW, BELLY, SKIN, SKIN_LOW = col('#E4D0B3'), col('#E4C8AB'), col('#EADABE'), col('#F1E4E0'), col('#EFDCD6'); PINK, EAR_IN, EAR_DEEP = col('#F08EA2'), col('#F07A50'), col('#E2542A')
    KNIT, KNIT_LOW, BAG, BAG_LOW, FLAP, STRAP, DARK = col('#E3E0C2'), col('#C5BF8E'), col('#DAD0A2'), col('#CBBB86'), col('#978E52'), col('#EBD8CF'), col('#2C2222')
    n = lambda t: max(60, int(t * q)); fine = lambda c: c if q > .6 else c * 1.35; out = {}

    # ── 머리: 살(얼굴)과 털(정수리 + 단발처럼 퍼진 옆머리 + 앞머리 세 덩이)
    FZ, FR, FU, FP, FQ = 330, (122, 118.5, 83), 150, 2.15, 2.5       # 얼굴: 가운데 높이, 반지름, 위쪽 반지름, 둥글기
    def half(z): return FR[0] - 9 * step(336, 384, z)                # 이마로 갈수록 조금 좁아져 옆머리 속에 묻힌다
    def skin(P): return lump(P, (0, 0, FZ), (half(P[:, 2]), *FR[1:]), up=FU, back=100, p=FP, pz=FQ)
    LOBE = 25.0, 53.0, 28.0, 50.0       # 앞머리 세 덩이: 가운데 덩이의 반너비, 옆 덩이의 가운데와 안쪽·바깥쪽 너비 (좌우 각). 옆 덩이는 옆머리 위로 겹치며 귀 쪽으로 길게 올라간다
    def bangs(P):
        """앞머리: 물결진 아랫단과, 위로 갈수록 옅어지는 골 두 줄"""
        t = np.degrees(np.arctan2(P[:, 0] / 128, -(P[:, 1] - 16) / 160)); a = np.abs(t); mid = a < LOBE[0]; u = np.where(mid, a / LOBE[0], (a - LOBE[1]) / np.where(a < LOBE[1], LOBE[2], LOBE[3])); u = np.clip(np.abs(u), 0, 1.6)
        w = np.minimum(u, 1); v = (1 - np.sqrt(1 - (.965 * w) ** 2)) / .7378; v = v + (w ** 2.1 - v) * (.5 + .5 * step(415, 470, P[:, 2])); v = 1 - np.sqrt((1 - v) ** 2 + .024); peak = 51 + 27 * step(20, 34, a); down = peak + (np.where(a > LOBE[1], 14, 37) - peak) * v
        r = np.hypot(P[:, 0], P[:, 1] - 16) + 1e-6; deep = 19 * v * step(508, 402, P[:, 2]); k = (r + deep) / r
        return lump(np.stack([P[:, 0] * k, (P[:, 1] - 16) * k + 16, P[:, 2]], 1), (0, 16, 432), (131, 162, down), up=92, back=120, p=2.08, pz=np.where(P[:, 2] > 432, 1.88, 2.2))
    def wool(P):
        z = P[:, 2]; crown = lump(P, (0, 16, 413), (128, 122 + 26 * step(452, 502, z), 120), back=131, p=2.05, pz=2.12); front = 86 + 13 * step(262, 322, z) + 17 * step(318, 372, z)
        bob = lump(P, (0, 8, 316), (153.5, front, 68), up=110, back=160 - 30 * step(410, 250, z), p=2.2, pz=np.where(z > 316, 2.0, 2.8))
        # 얼굴 앞을 비운다: 좌우 56도보다 앞쪽, 앞머리 아래
        open_ = np.maximum(np.abs(P[:, 0]) * .559 + P[:, 1] * .829, z - 404)
        return melt(carve(melt(crown, bob, 34), open_, 7), bangs(P), 6)
    def wool_c(P, N): return mixc(WOOL_LOW, WOOL, step(250, 400, P[:, 2]) * .85 + .15 * step(-.4, .6, N[:, 2])) * (1 - .07 * step(.35, 1, N[:, 2]))[:, None]      # 정수리는 해를 바로 받으니 조금 눌러 둔다
    def skin_c(P, N):
        c = mixc(SKIN_LOW, SKIN, step(250, 330, P[:, 2]))
        for s in (-1, 1): r = np.sqrt(((P[:, 0] - s * 101) / 34) ** 2 + ((P[:, 2] - 304) / 30) ** 2 + np.maximum(0, P[:, 1] + 20) ** 2 / 900); c = mixc(c, PINK, .74 * np.exp(-r * r * 1.1))
        return c
    k = Clay(f'{name}_head', PX)
    k.solid(wool, (-170, -165, 236), (170, 185, 545), fine(3.4), wool_c, n(6800), hide=skin, deep=10, shade=WOOLY)
    k.solid(skin, (-130, -130, 240), (130, 110, 430), fine(6.0), skin_c, n(3600), hide=wool, deep=7, shade=FLESH)
    # 귀: 윗선이 곧고 아래로 불룩한 잎. 옅은 겉이 속을 덮고, 아래로 살굿빛 속이 비어져 나온다
    for s in (-1, 1):
        a = math.radians(32.3); L = np.array([s * math.cos(a), .27, -math.sin(a)]); L /= np.linalg.norm(L); W = np.array([0, 1., 0]) - L * L[1]; W /= np.linalg.norm(W); U = np.cross(L, W); U *= np.sign(U[2]); A = np.array([L, W, U]); C = np.array([s * 167.5, 30., 413.])
        def leaf(P, l, w, down, inset=0.0):
            v = (P - C) @ A.T; t = np.clip(v[:, 0] / 58, -1.4, 1.2); wide = 1 - .20 * t - .13 * t * t; u = v[:, 2] + 21; Q = np.stack([v[:, 0], v[:, 1] / wide, u], 1)
            return np.where(u > 0, lump(Q, (-1, 0, 0), (l, w, down), up=21 - inset, p=2.7, pz=3.1), lump(Q, (-1, 0, 0), (l, w, down), p=2.7, pz=2.5)), v
        RL, RU = smooth_table([-62, -45, -27, -11, 6, 20, 33, 45, 53, 66], [-15, -26, -37.5, -44, -45, -41.7, -35.3, -28, -22, -10], 1.0, 14)
        def shell(P): d, v = leaf(P, 62, 34, 27); return both(d, np.interp(v[:, 0], RL, RU) - v[:, 2], 2.2)
        def pad(P): return leaf(P, 57.5, 30.5, 27, 5)[0]
        k.solid(shell, C - 80, C + 80, fine(3.2), lambda P, N: mixc(SKIN_LOW, SKIN, step(-34, 0, (P - C) @ U)), n(1000), hide=wool, deep=6, shade=FLESH)
        k.solid(pad, C - 80, C + 80, fine(3.2), lambda P, N: mixc(EAR_DEEP, EAR_IN, step(-40, 30, (P - C) @ L)), n(460), hide=lambda P: np.minimum(wool(P), shell(P)), deep=2.6, shade=(1, .86, .80), cast=False)
    # 코와 입: 얼굴 겉면에 얹는다
    def face_y(x, z): h = np.maximum(1 - np.abs((z - FZ) / np.where(z > FZ, FU, FR[2])) ** FQ, 1e-4) ** (FP / FQ); return -FR[1] * np.maximum(h - np.abs(x / half(z)) ** FP, 1e-3) ** (1 / FP)
    def on(uv, h):
        x, z = uv[:, 0], uv[:, 1]; p = np.stack([x, face_y(x, z), z], 1); e = .5; g = np.stack([skin(p + d) - skin(p - d) for d in np.eye(3) * e], 1); g /= np.linalg.norm(g, axis=1)[:, None]; return p + g * np.asarray(h)[:, None]
    NZ = 334.6; ny = float(face_y(np.array([0.]), np.array([NZ]))[0])
    k.solid(lambda P: lump(P, (0, ny - 1.5, NZ), (9.8, 6.4, 6.0), p=2.2), (-14, ny - 12, NZ - 10), (14, ny + 9, NZ + 10), 1.3, lambda P, N: mixc(mixc(DARK, col('#5A4A44'), step(.2, .95, N[:, 2]) * .8), col('#D9CCC6'), step(6.0, 3.0, np.linalg.norm((P - np.array([-3.2, ny - 7, NZ + 3.4])) * [1, .8, 1.5], axis=1))), n(420), cast=False)
    out['head'] = k.done((0, 6, 250)); LIP = col('#B04A45')
    x = np.linspace(-14, 14, 23); z = 322.2 - 7.4 * np.abs(np.sin(np.abs(x) / 14 * math.pi * .5)) ** .8 + 1.6 * step(9, 14, np.abs(x)); k = Clay(f'{name}_mouth', PX, CLEAR); k.rope(on(np.stack([x, z], 1), np.full(23, .6)), 1.7, LIP, seg=6); out['mouth'] = k.done((0, 6, 250))
    x = np.linspace(-15, 15, 19); k = Clay(f'{name}_smile', PX, CLEAR); k.rope(on(np.stack([x, 313.5 + 5.6 * (np.abs(x) / 15) ** 1.9], 1), np.full(19, .6)), lambda t: 1.75 - .5 * abs(t * 2 - 1) ** 2, LIP, seg=6); out['smile'] = k.done((0, 6, 250))

    # ── 눈: 도톰한 흰 판 + 검은 반달 + 눈꺼풀 한 줄. 눈꺼풀이 바깥으로 살짝 처진다
    def halfmoon(w, h, m=30, flat=0.0):
        a = np.linspace(0, math.pi, m); e = 2 / 2.7; low = np.stack([-np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e * w, -np.sin(a) ** e * h], 1); top = np.stack([np.linspace(w, -w, 9)[1:-1], np.full(7, flat)], 1); return np.concatenate([low, top])
    ks, kj = (Clay(f'{name}_{p}', PX, CLEAR) for p in ('shut', 'joy'))
    for s, nm in ((-1, 'L'), (1, 'R')):
        k = Clay(f'{name}_eye{nm}', PX, CLEAR); c, r = math.cos(math.radians(-s * droop)), math.sin(math.radians(-s * droop)); put = lambda o, dx=0: np.stack([s * 58.6 + dx + o[:, 0] * c - o[:, 1] * r * .4, 361.2 + o[:, 0] * r * np.clip(1 + o[:, 1] / 46, 0, 1) + o[:, 1] * c], 1)
        k.plate(on, put(halfmoon(31, 46)), lambda t: 4.4 - 8.4 * t ** 14, col('#FFFDF9'))
        k.plate(on, put(halfmoon(23.8, 36.5), s * 1.9), lambda t: 5.9 - .5 * t ** 3 - 2.6 * t ** 14, lambda uv: mixc(col('#4A3E36'), DARK, step(322, 352, uv[:, 1])))
        x = np.linspace(-28.5, 28.5, 15); k.rope(on(put(np.stack([x, np.full(15, 1.2)], 1)), np.full(15, 5.4)), 2.7, DARK, seg=8); out['eye' + nm] = k.done((s * 58.6, float(face_y(np.array([58.6]), np.array([352.]))[0]), 352))      # 한쪽씩 돌릴 수 있게 가운데를 축으로 둔다
        x = np.linspace(-27, 27, 17); ks.rope(on(np.stack([s * 59 + x, 345 - 13 * (1 - (x / 27) ** 2)], 1), np.full(17, 1.2)), lambda t: 2.9 - 1.1 * abs(t * 2 - 1) ** 3, DARK, seg=7)
        kj.rope(on(np.stack([s * 59 + x, 336 + 19 * (1 - np.abs(x / 27) ** 2.2)], 1), np.full(17, 1.2)), lambda t: 3.3 - 1.2 * abs(t * 2 - 1) ** 3, DARK, seg=7)
    out['shut'] = ks.done((0, 6, 250)); out['joy'] = kj.done((0, 6, 250))

    # ── 몸: 아래가 퍼진 배 모양 + 동그란 꼬리
    def trunk(P): return lump(P, (0, 0, 115), (108.5, 107, 62), up=134, p=2.0, pz=2.35)
    def knob(P): return np.linalg.norm(P - np.array([1.5, 100, 91]), axis=1) - 23.5
    def body(P): return melt(trunk(P), knob(P), 8)
    def body_c(P, N): return mixc(col('#E4BC92'), BELLY, step(50, 150, P[:, 2]) * .9 + .1)
    k = Clay(f'{name}_body', PX); k.solid(body, (-116, -114, 46), (116, 134, 262), fine(5.5), body_c, n(5200), shade=WOOLY)
    # 목도리: 앞 왼쪽 끝에서 시작해 오른쪽 어깨 → 등 → 왼쪽 어깨를 돌아 첫 가닥 밑으로 들어가고, 거기서 끝자락이 배 위로 늘어진다
    G = [-20, -10, 5, 30, 60, 90, 140, 180, 230, 270, 300, 330, 350, 374]
    gx, gz = smooth_table(G, [210, 217, 230, 241, 242, 236, 238, 239, 237, 236, 238, 235, 233, 230]); _, gr = smooth_table(G, [101, 107, 111, 109, 106, 103, 102, 102, 102, 103, 101, 95, 90, 83]); HZ, TR, AMP = 10.5, 13.5, 6.8
    def ring(P):
        x, y = P[:, 0] - 9, (P[:, 1] + 2.5) / .92; r = np.hypot(x, y); ang = np.degrees(np.arctan2(x, -y)); best = np.full(len(P), 1e3); rel = np.zeros(len(P))
        for turn_ in (0, 360):
            g = ang + turn_; gc = np.clip(g, G[0], G[-1]); e = (g - gc) * 1.745; h = r - np.interp(gc, gx, gr); zz = P[:, 2] - np.interp(gc, gx, gz); az = np.abs(zz)
            d = np.sqrt(np.maximum(az - HZ, 0) ** 2 + h * h + e * e) - TR; near = d < 14; b = d.copy(); w = np.zeros(len(P))
            if near.any():
                v = np.sign(zz) * (np.minimum(az, HZ) + (TR + 3) * np.arctan2(np.maximum(az - HZ, 0), np.maximum(h, 1e-3))); w[near] = stitch((gc[near] - G[0]) * 1.745 + e[near], v[near], (-23.4, -7.8, 7.8, 23.4), 31.3, 24, 9.3, math.radians(18)); w *= step(-9, 2, h); b = d - AMP * (w - .30)
            pick = b < best; best = np.where(pick, b, best); rel = np.where(pick, w, rel)
        return best, rel
    T0, T1 = np.array([53., -92., 214.]), np.array([71., -103., 82.]); TL = np.linalg.norm(T1 - T0); ax = (T1 - T0) / TL; ta = math.radians(29); nr = np.array([math.sin(ta), -math.cos(ta), 0]); nr -= ax * (nr @ ax); nr /= np.linalg.norm(nr); sd = np.cross(nr, ax); sd *= np.sign(sd[0])
    def hang(P):
        q_ = P - T0; s, v, h = q_ @ ax, q_ @ sd, q_ @ nr; e = s - np.clip(s, 0, TL); d = np.sqrt(np.maximum(np.abs(v) - 28, 0) ** 2 + h * h + e * e) - 9.5; near = d < 13; w = np.zeros(len(P))
        if near.any(): vv = np.sign(v) * (np.minimum(np.abs(v), 28) + 13 * np.arctan2(np.maximum(np.abs(v) - 28, 0), np.maximum(h, 1e-3))); w[near] = stitch(s[near] - 8, vv[near], (-28.5, -9.5, 9.5, 28.5), 30.5, 24.5, 10.6, math.radians(21)) * step(-7, 2, h[near])
        return d - 6.8 * (w - .30), w
    def knit(P): return np.minimum(ring(P)[0], hang(P)[0])
    def knit_c(P, N): (a, wa), (b, wb) = ring(P), hang(P); return mixc(KNIT_LOW, KNIT, step(.12, .55, np.where(a < b, wa, wb)) * .9 + .1)
    k.solid(knit, (-125, -135, 50), (145, 120, 290), fine(2.5), knit_c, n(9000), hide=trunk, deep=5, shade=YARN)
    k.solid(lambda P: lump(P, (3, -2, 236), (90, 84, 16), p=2, pz=2.4), (-96, -96, 214), (102, 92, 258), 7.0, mixc(KNIT_LOW, KNIT, np.array([.55]))[0], shade=YARN, cast=False)      # 고개를 들 때 턱 밑으로 보이는 목도리 안쪽
    # 가방: 오른쪽 허리 뒤에 비스듬히. 옆판이 뒤를 보고, 덮개가 바깥을 덮는다
    psi = math.radians(34); no = np.array([-math.cos(psi), math.sin(psi), 0]); ng = np.array([math.sin(psi), math.cos(psi), 0]); A2 = np.array([ng, no, [0, 0, 1.]]); BC = np.array([-103., 57., 70.])   # 길이, 바깥, 위
    def loc(P): return (P - BC) @ A2.T
    def side2(u, z, g=0.0):   # 옆판 모양(바깥 u, 높이 z): 아래가 둥글고 위가 조금 좁다
        w = 29 - .045 * (z + 40) + g; a = np.abs(u) - (w - 19); b = np.abs(z) - (39 + g - 19); return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - 19
    def slab(d2, l, half, r): a, b = d2 + r, np.abs(l) - half + r; return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r
    def bag(P): v = loc(P); return slab(side2(v[:, 1], v[:, 2]), v[:, 0], 43, 7)
    def flap(P): v = loc(P); shell_ = np.maximum(slab(side2(v[:, 1], v[:, 2], 4.6), v[:, 0], 45, 5), -slab(side2(v[:, 1], v[:, 2], -2), v[:, 0], 60, 2)); return both(shell_, np.maximum(4 - v[:, 2], -(v[:, 1] + 22)), 3)
    k.solid(bag, BC - 66, BC + 66, fine(3.4), lambda P, N: mixc(BAG_LOW, BAG, step(28, 90, P[:, 2])), n(900), hide=trunk, deep=6, shade=LEATHER)
    k.solid(flap, BC - 66, BC + 66, fine(2.6), lambda P, N: FLAP, n(1100), hide=trunk, deep=6, shade=LEATHER)
    # 가방 끈: 옆판의 고리에서 올라와 등을 가로질러 목도리 밑으로
    back = lambda x, z: 107 * max(1e-3, (1 - abs((z - 115) / (134 if z > 115 else 62)) ** 2.35) ** (2 / 2.35) - (x / 108.5) ** 2) ** .5
    gp = BC + ng * 44.5; k.solid(lambda P: lump((P - gp - np.array([0, 0, 7.])) @ A2.T, (0, 0, 0), (4.6, 8.2, 11), p=2.6), gp - 16, gp + 22, 2.0, STRAP, n(150), shade=FLESH, cast=False)
    pts = [gp + np.array([0, 2.0, 12]), gp + np.array([1, 2.6, 26])]
    for x, z in [(-60, 107), (-47, 121), (-30, 138), (-10, 157), (10, 175), (28, 191), (42, 204), (56, 218), (68, 230)]: pts.append(np.array([x, back(x, z) + 3.0, z]))
    pts = np.array(pts); t = np.linspace(0, 1, len(pts)); tt = np.linspace(0, 1, 40); path = np.stack([np.interp(tt, t, pts[:, i]) for i in range(3)], 1)
    for _ in range(6): path[1:-1] = (path[:-2] + path[1:-1] * 2 + path[2:]) / 4
    k.rope(path, 5.6, STRAP, seg=8, flat=.55, side=np.stack([path[:, 0] * .8, path[:, 1], path[:, 2] * 0 + 10], 1), shade=FLESH, cast=False); out['body'] = k.done()

    # ── 팔과 다리
    for s, nm in ((-1, 'L'), (1, 'R')):
        t = np.linspace(0, 1, 13); B3 = np.stack([np.interp(t, [0, .25, .5, .76, 1], [s * v for v in (90, 105, 116, 125, 129)]), 4 - 2 * t, 206 - 116 * t], 1); R3 = np.interp(t, [0, .5, 1], [15, 18.3, 21.8])
        for _ in range(3): B3[1:-1, 0] = (B3[:-2, 0] + B3[1:-1, 0] * 2 + B3[2:, 0]) / 4
        def arm(P): return np.min([bone(P, a, b, ra, rb) for a, b, ra, rb in zip(B3, B3[1:], R3, R3[1:])], 0)
        k = Clay(f'{name}_arm{nm}', PX, FLESH); mid = np.array([s * 108., 3, 137]); k.solid(arm, mid - (52, 34, 82), mid + (52, 34, 96), fine(6.0), lambda P, N: mixc(SKIN_LOW, SKIN, step(70, 150, P[:, 2]))); out['arm' + nm] = k.done((s * 92, 4, 200))
        def leg(P):
            r = np.hypot(P[:, 0] - s * 43.5, P[:, 1]) - 30; a, b = r + 8, np.abs(P[:, 2] - 48) - 48 + 8; d = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - 8
            return carve(d, lump(P, (s * 43.5, -31, 0), (3.0, 7, 8.5), p=2), 3)
        k = Clay(f'{name}_foot{nm}', PX, FLESH); k.solid(leg, (s * 43.5 - 36, -36, -5), (s * 43.5 + 36, 36, 102), fine(4.4), lambda P, N: mixc(col('#F2DAD2'), SKIN, step(0, 40, P[:, 2])), shade=(.98, .74, .66)); out['foot' + nm] = k.done((s * 43.5, 0, 82))
    return out

# ───────── 이름 → 만드는 함수. 그림이 나오는 대로 한 마리씩 늘린다 ─────────
MADE = {'lamb': lamb}

def export(parts, path):
    """동물 한 마리 = 파일 하나. 조각마다, 제자리에 서 있는 다른 조각에 가려지는 그늘까지 굽는다"""
    G = Glb(); at = {p: np.array(o.location) for p, o in parts.items()}
    for p, o in parts.items():
        Q, T, n = [], [], 0
        for r, v in parts.items():
            if r == p or r in EXTRA or r in ('eyeL', 'eyeR', 'mouth') or (p in ('body', 'head') and r[:3] == 'arm'): continue      # 팔은 자주 움직이니 몸에 그늘 자국을 남기지 않는다
            c = CACHE[v.name]; Q.append(c[0] + at[r] - at[p]); T.append(c[4][c[6]] + n); n += len(Q[-1])
        G.export(p, Soup(p).add(o), loc=o.location, ao=AO * (.5 if p[:4] == 'foot' else 1), clay=3, floor=-at[p][2] - .004, near=(np.concatenate(Q), np.concatenate(T)))
    size = G.save(path, 'SBC'); print('PET', path.replace('\\', '/').split('/')[-1], size, 'verts', sum(s[1] for s in G.stat), 'tris', sum(s[2] for s in G.stat)); return G
