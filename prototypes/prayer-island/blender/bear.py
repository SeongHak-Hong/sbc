# 곰: 느긋하고 듬직하다. 납작한 눈, 작은 미소, 멜빵바지, 등에 멘 바구니
from parts import *

PX = TALL / 614; EL = 3

def bear(q=1.0, name='bear', droop=0.0):
    FUR, FUR_LOW, MUZZLE, EAR, BLUSH, INK = col('#E7CB9F'), col('#DFB680'), col('#EBD7B7'), col('#E9BE90'), col('#EB9C84'), col('#1F181B')
    SAGE, SAGE_LOW, TRIM, CUFF, SEAM, TAN, CANE, CANE_LOW, CREAM = col('#C0BFAE'), col('#B1AE9A'), col('#C8BF9E'), col('#C6BF9F'), col('#8D8A76'), col('#EDD0A0'), col('#E9C292'), col('#96602F'), col('#F1E4CC')
    n = lambda t: max(60, int(t * q)); far = q < .6; fine = lambda c: c * 1.35 if far else c; out = {}

    # ── 머리: 아래가 넓은 둥근 머리, 도톰한 주둥이, 앞이 오목한 동그란 귀
    def skull(P): return lump(P, (0, 4, 433), (167.5, 153, 98), up=181, back=150, p=2.12, pz=np.where(P[:, 2] > 433, 2.3, 2.75))
    def muzzle(P): return lump(P, (0, -139, 423), (51, 41, 45), up=49, p=2.1, pz=2.2)
    def ears(P):
        Q = P * [0, 1, 1] + np.abs(P) * [1, 0, 0]; return carve(lump(Q, (135.4, 12, 574), (53, 45, 53)), lump(Q, (127.5, -44, 575), (28.5, 30, 29), p=2.5, pz=2.3), 6)
    def fur_c(P, N):
        r2 = ((np.abs(P[:, 0]) - 110) / 46) ** 2 + ((P[:, 2] - 402) / 40) ** 2 + np.maximum(0, P[:, 1] + 10) ** 2 / 1200; return mixc(mixc(FUR_LOW, FUR, step(338, 430, P[:, 2])), BLUSH, .55 * np.exp(-r2 * 1.1))
    def ear_c(P, N): return mixc(FUR, EAR, step(25, 22, np.hypot(np.abs(P[:, 0]) - 127.5, P[:, 2] - 575)) * step(4, -4, P[:, 1]))
    k = Clay(f'{name}_head', PX)
    k.solid(skull, (-175, -160, 328), (175, 162, 622), fine(6.0), fur_c, n(5200), hide=lambda P: np.minimum(muzzle(P), ears(P)), deep=7, shade=WOOLY)
    k.solid(muzzle, (-58, -190, 370), (58, -90, 482), fine(4.0), lambda P, N: mixc(mixc(FUR, MUZZLE, np.array([.4]))[0], MUZZLE, step(384, 428, P[:, 2])), n(1300), hide=skull, deep=5, shade=WOOLY)
    k.solid(ears, (-196, -45, 512), (196, 66, 634), fine(3.6), ear_c, n(3400), hide=skull, deep=6, shade=WOOLY)
    face = facing(lambda P: np.minimum(skull(P), muzzle(P)), el=EL); _, ny, nz = face([[0, 446.5]])[0]
    def nose(P): w = 1 + .5 * step(nz + 1, nz - 11, P[:, 2]); return lump(np.stack([P[:, 0] * w, P[:, 1], P[:, 2]], 1), (0, ny - 1, nz), (15.4, 8.5, 10.2), up=6.8, p=2.3, pz=2.1)      # 아래로 갈수록 좁은 세모 코
    k.solid(nose, (-20, ny - 14, nz - 16), (20, ny + 12, nz + 12), 1.7, lambda P, N: mixc(INK, col('#5B5254'), step(.35, .98, N[:, 2]) * .75), n(420), cast=False)
    AT = (0, 6, 345); out['head'] = k.done(AT)
    for p, w, h, r in (('mouth', 10.4, -3.8, 1.65), ('smile', 15.5, -7.2, 1.9)): k = Clay(f'{name}_{p}', PX, CLEAR); k.rope(face(arc(0, 430.6, w, h), .5), taper(r, .75), INK, seg=7); out[p] = k.done(AT)
    ks, kj = (Clay(f'{name}_{p}', PX, CLEAR) for p in ('shut', 'joy'))
    for s, nm in SIDES:
        k = Clay(f'{name}_eye{nm}', PX, CLEAR); patch(k, face, oval(s * 67.2, 454.5, 13, 7.3, p=2.45, n=30, deg=-s * droop), lambda uv: mixc(INK, col('#3A3034'), step(454, 461, uv[:, 1])), 1.6, 1.6); out['eye' + nm] = k.done(face([[s * 67.2, 454.5]])[0])
        ks.rope(face(arc(s * 67.2, 456, 14.5, -6.5), .8), taper(2.6, .5), INK, seg=7); kj.rope(face(arc(s * 67.2, 449.5, 15.5, 11, p=2.2), .8), taper(3.0, .5), INK, seg=7)
    out['shut'], out['joy'] = ks.done(AT), kj.done(AT)

    # ── 몸: 둥근 배에 멜빵바지. 바지통은 엉덩이에서 공처럼 둥글게 끝나고, 그 아래는 다리가 이어받는다
    def trunk(P): return lump(P, (0, -8, 212), (113, 114, 102), up=146, back=106, p=2.2, pz=np.where(P[:, 2] > 212, 3.5, 2.35))
    def cloth(P):
        Q = P * [0, 1, 1] + np.abs(P) * [1, 0, 0]; return melt(melt(trunk(P), lump(P, (0, 2, 176), (118, 100, 60), up=58, back=98, p=2.35, pz=2.6), 12) - 4.6, bone(Q, (64.5, 0, 172), (64.5, 0, 150), 58.8, 56.9), 9)
    def rim(x, front): a = np.clip((np.abs(x) - 80) / 27, 0, 1); return 198 + (62 * (1 - a) ** 1.7 + 2) * front      # 바지 윗선: 앞은 가슴받이, 옆과 뒤는 허리
    def over(P): return np.maximum(P[:, 2] - rim(P[:, 0], step(6, -12, P[:, 1])), 92 - P[:, 2])
    def pants(P): return both(cloth(P), over(P), 3.2)
    def sage(P, N): return mixc(SAGE_LOW, SAGE, np.maximum(step(96, 180, P[:, 2]), step(78, 98, np.abs(P[:, 0]))))
    k = Clay(f'{name}_body', PX)
    k.solid(trunk, (-122, -128, 176), (122, 112, 372), fine(6.0), lambda P, N: mixc(FUR_LOW, FUR, step(190, 330, P[:, 2]) * .7 + .1), n(2600), hide=pants, deep=3.4, shade=WOOLY)
    k.solid(pants, (-134, -134, 82), (134, 122, 272), fine(3.4), sage, n(6400), shade=CLOTH)
    k.solid(lambda P: np.linalg.norm(P - np.array([0, 112, 152]), axis=1) - 21, (-24, 86, 128), (24, 136, 176), 4.5, FUR, n(420), hide=cloth, deep=4, shade=WOOLY)
    on = facing(cloth, el=EL); thread = lambda uv, r, c, lift=.3, **o: k.rope(on(uv, lift), r, c, seg=6, cast=False, shade=CLOTH, **o)
    if not far: x = np.linspace(-103, 103, 41); k.rope(facing(cloth)(np.stack([x, rim(x * 1.03, 1) - 7.5], 1), .3), 1.1, SEAM, seg=6, cast=False, shade=CLOTH)      # 가슴받이 박음질
    a = np.linspace(0, math.pi, 25); bag = np.concatenate([[[0, 211.5], [59.5, 211.5]], np.stack([np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .72 * 59.5, 170 - np.sin(a) ** .9 * 31], 1), [[-59.5, 211.5], [0, 211.5]]]); thread(curve(bag, 28 if far else 64, 3), 4.0, TRIM, .6, flat=.6)      # 가슴 주머니: 아래가 둥글다
    thread(np.stack([np.linspace(-54, 54, 20), np.full(20, 204.0)], 1), 1.3, SEAM)
    if not far: k.rope(lay(cloth, [(s * 119, y, 189) if abs(y) < 60 else (s * 60, 100, 189) for s, y in ((-1, -20), (-1, 40), (-1, 99), (1, 99), (1, 40), (1, -20))], .2, 60, 6)[0], 1.1, SEAM, seg=6, cast=False, shade=CLOTH)      # 허리 박음질
    for s, _ in SIDES:
        k.rope(lay(cloth, [(s * 98, -76, 207), (s * 110, -56, 182), (s * 121, -34, 154)], .3, 16)[0], taper(2.8, .7), TRIM, seg=6, cast=False, shade=CLOTH)      # 옆 주머니 선
        # 멜빵: 가슴받이 단추에서 어깨를 넘어, 등에서는 바구니 뒤로 모인다. 앞 끝에는 고리와 단추
        p, nn = lay(trunk, [(s * 66, -108, 258), (s * 69, -96, 294), (s * 73, -72, 334), (s * 73, -20, 356), (s * 62, 40, 352), (s * 44, 84, 306), (s * 32, 102, 240), (s * 26, 106, 194)], 2.6, 16 if far else 36); k.rope(p, 12.8, SAGE, seg=10, flat=.30, side=nn, sq=3.4, shade=CLOTH)
        t = np.linspace(0, 1, 26) * math.tau; loop = np.stack([s * 63.5 + np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .6 * 13.5, 251 + np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .7 * 11], 1); k.rope(facing(trunk, el=EL)(loop, 6.4), 2.1, TRIM, seg=6, shade=CLOTH, cast=False)
        c = on([[s * 64, 237]], 2.4)[0]; k.solid(lambda P: lump(P, c, (9.8, 5.4, 9.8)), c - 14, c + 14, 2.4, TRIM, n(220), shade=CLOTH, cast=False)
        # 바구니 끈: 등에서 어깨를 넘어와 겨드랑이 밑으로 돌아간다
        p, nn = lay(trunk, [(s * 60, 100, 304), (s * 80, 66, 342), (s * 95, 8, 352), (s * 96, -48, 334), (s * 100, -66, 288), (s * 107, -60, 248), (s * 116, -32, 220), (s * 118, 10, 212), (s * 104, 56, 214), (s * 74, 92, 222)], 3.4, 20 if far else 46, 5); k.rope(p, lambda t: 12.2 - 5.4 * step(.42, .66, np.array([t]))[0], TAN, seg=10, flat=.46, side=nn, sq=3.0, shade=LEATHER)

    # ── 바구니: 둥근 네모 통에 두 가닥씩 엮은 살, 세 줄로 꼰 테, 안에는 접은 담요
    BY, Z0, Z1 = 168.0, 178.0, 322.0; e = 2 / 3.6; th = np.linspace(-math.pi, math.pi, 1441); ring = np.stack([np.sign(np.cos(th)) * np.abs(np.cos(th)) ** e, np.sign(np.sin(th)) * np.abs(np.sin(th)) ** e], 1)
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ring * [79, 54], axis=0), axis=1))]); LEN = run[-1]; COLS, ROWS = 18, 8; PV = (Z1 - Z0 - 14) / ROWS
    def wall(u, z, h):
        """통의 겉면: u = 둘레를 따라 잰 자리, z = 높이, h = 겉면에서 나온 정도"""
        t = np.clip((z - Z0) / (Z1 - Z0), 0, 1); x, y = (np.interp(u % LEN, run, ring[:, i]) for i in (0, 1)); c = np.interp(z, [Z0 - 2, Z0 + 6, Z0 + 18], [.90, .97, 1.0]); nx, ny = np.sign(x) * np.abs(x) ** 2.6 / 79, np.sign(y) * np.abs(y) ** 2.6 / 54; l = np.hypot(nx, ny); return np.stack([x * (75 + 6 * t) * c + nx / l * h, BY + y * (51 + 5 * t) * c + ny / l * h, z], 1), np.stack([nx / l, ny / l, z * 0], 1)
    def tub(P): t = np.clip((P[:, 2] - Z0) / (Z1 - Z0), 0, 1); a, b = lump(np.stack([P[:, 0] / (75 + 6 * t), (P[:, 1] - BY) / (51 + 5 * t), P[:, 2] * 0], 1), (0, 0, 0), (1, 1, 1), p=3.6) * 58 + 14, np.abs(P[:, 2] - (Z0 + Z1) / 2) - (Z1 - Z0) / 2 + 14; return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - 14
    if far: k.solid(tub, (-96, BY - 72, Z0 - 8), (96, BY + 72, Z1 + 4), 7.0, CANE, n(3600), hide=trunk, deep=9, shade=LEATHER)
    else:
        k.solid(lambda P: tub(P) + 3.4, (-96, BY - 72, Z0 - 8), (96, BY + 72, Z1 + 4), 7.0, lambda P, N: mixc(CANE_LOW, CANE, step(-.3, -.9, N[:, 2]) * .7), 900, hide=trunk, deep=9, shade=LEATHER)
        cane = lambda Q, N: mixc(CANE_LOW, CANE, step(-2.2, 4.2, tub(Q)))
        for j in range(ROWS):      # 가로 살: 줄마다 두 가닥, 세로 살을 번갈아 넘고 지난다
            u = np.linspace(0, LEN, COLS * 4 + 1); w = np.cos(math.pi * (u / LEN * COLS + j)) * 2.5
            for dz in (-4.1, 4.1): p, nn = wall(u, u * 0 + Z0 + 11 + PV * (j + .5) + dz, .6 + w); k.rope(p, 4.15, cane, seg=6, flat=1.0, side=nn, half=True, shade=LEATHER, cast=False)
        for f in np.radians([22, 60]):      # 밑동을 두르는 살
            u = np.linspace(0, LEN, COLS * 4 + 1); w = np.cos(math.pi * (u / LEN * COLS - 1)) * 2.2; p, nn = wall(u, u * 0 + Z0 + 14.0, u * 0); h = (14 + .5 + w)[:, None]; dn = np.array([0, 0, -1.0]); k.rope(p + nn * (np.cos(f) * h - 14) + dn * np.sin(f) * h, 5.0, cane, seg=6, side=nn * np.cos(f) + dn * np.sin(f), half=True, shade=LEATHER, cast=False)
        for i in range(COLS):
            c = i / COLS * LEN
            z = np.concatenate([np.full(4, Z0 + 14.0), np.linspace(Z0 + 14, Z1 - 6, 23)]); f = np.concatenate([np.radians([78, 56, 34, 14]), np.zeros(23)])[:, None]; w = np.cos(math.pi * ((z - Z0 - 11) / PV - .5 + i)) * -2.5
            for du in (-4.2, 4.2):      # 밑에서는 통을 감싸며 안으로 돈다
                p, nn = wall(z * 0 + c + du, z, z * 0); h = (14 + .4 + w)[:, None]; dn = np.array([0, 0, -1.0]); p = p + nn * (np.cos(f) * h - 14) + dn * np.sin(f) * h; nn = nn * np.cos(f) + dn * np.sin(f); k.rope(p, 4.0, cane, seg=6, flat=1.0, side=nn, half=True, shade=LEATHER, cast=False)
    for o in (0, 1, 2):      # 테: 세 가닥을 여섯 바퀴 꼰다
        u = np.linspace(0, LEN, 31 if far else 109); f = u / LEN * math.tau * 6 + o * math.tau / 3; p, nn = wall(u, u * 0 + Z1, 4.5 + 8.8 * np.cos(f)); p[:, 2] = Z1 + 1.5 + 9.6 * np.sin(f); k.rope(p, 9.9, lambda Q, N: mixc(col('#C98F58'), col('#EFCDA0'), step(4, 15, np.hypot(tub(np.minimum(Q, [1e3, 1e3, Z1 - 20])) - 4.5, Q[:, 2] - Z1 - 1.5))), seg=6 if far else 8, side=nn, shade=LEATHER)
    k.solid(lambda P: lump(P, (0, BY, 322), (76, 51, 12), up=13, p=3.2, pz=2.4), (-80, BY - 56, 306), (80, BY + 56, 340), 5.0, CREAM, n(500), hide=trunk, deep=4, shade=WOOLY, cast=False)
    out['body'] = k.done()

    # ── 팔: 굵고 둥글다. 엄지를 앞으로 오므린 손
    for s, nm in SIDES:
        A, R = [(s * 95, 0, 304), (s * 133, -4, 240), (s * 163, -8, 179), (s * 166, -9, 171)], [33, 36.5, 39.5, 40]
        def arm(P): return carve(melt(limb(P, A, R), bone(P, (s * 143, -31, 193), (s * 141.5, -37, 160), 11, 10), 3.0), bone(P, (s * 157, -51, 178), (s * 155, -46, 158), 5.5, 5.5), 6)
        k = Clay(f'{name}_arm{nm}', PX, WOOLY); k.solid(arm, np.array([s * 135. - 78, -70, 120]), np.array([s * 135. + 78, 48, 346]), fine(4.0), lambda P, N: mixc(FUR_LOW, FUR, step(130, 230, P[:, 2]) * .85 + .1), n(3200)); patch(k, facing(arm), oval(s * 155.8, 169, 4.0, 8.0, n=18, deg=-s * 8), col('#93582F'), .5, .2) if not far else None; out['arm' + nm] = k.done((s * 95, 0, 304))

    # ── 다리: 접어 올린 바짓단과 뭉툭한 발
    for s, nm in SIDES:
        c = (s * 64.5, 0); k = Clay(f'{name}_foot{nm}', PX, CLOTH)
        k.lathe(c, turned(62.8, 43.5, 78.5, 4.5, 4, 48, 54), CUFF, 24 if far else 48)
        k.lathe(c, [(57.3, z) for z in np.linspace(70, 158, 8)] + [(54, 172), (44, 184), (24, 192), (1, 195)], sage, 20 if far else 40)
        if not far: t = np.linspace(0, math.tau, 49); k.rope(np.stack([c[0] + np.cos(t) * 62.7, np.sin(t) * 62.7, t * 0 + 71.5], 1), 1.0, SEAM, seg=5, cast=False)
        def foot(P): return melt(tube(P, (c[0], 4), 50.6, 0, 60, 9), lump(P, (c[0], -20, 18), (50.6, 62, 18), up=32, back=40, p=2.35, pz=2.7), 8)
        leg(k, foot, c, 58, lambda P, N: mixc(FUR_LOW, FUR, step(2, 34, P[:, 2])), far); out['foot' + nm] = k.done((*c, 150))
    return out
