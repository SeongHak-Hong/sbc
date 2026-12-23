# 여우: 걱정이 많고 정이 깊다. 축 처진 굵은 눈썹, 발그레한 볼, 음표 모자, 어깨에 멘 작은 가방, 커다란 꼬리
from parts import *

PX = TALL / 620; EL = 2.5

def fox(q=1.0, name='fox', droop=0.0):
    FUR, FUR_LOW, FUR_UP, INNER, INNER_LOW, CAP, CAP_LOW, NOTE = col('#EDC687'), col('#E6B071'), col('#F2D59F'), col('#EAA097'), col('#DE8378'), col('#A0BAB0'), col('#7C9A91'), col('#F0DFC0')
    WHITE, PURPLE, PURPLE_UP, BROW, CHEEK, STROKE, CREAM, CREAM_LOW, TOE = col('#F6F1F3'), col('#33204A'), col('#523B6B'), col('#2C1B41'), col('#EDA69B'), col('#CB6057'), col('#F1DDBF'), col('#E8CCA6'), col('#EDD5AE')
    BAG, BAG_LOW, GOLD, TIP = col('#E8BCA8'), col('#DBA691'), col('#EBC468'), col('#F0DCBC')
    DUSK, ROSE = (.90, .56, .27), (.88, .54, .46); n = lambda t: max(60, int(t * q)); far = q < .6; fine = lambda c: c * 1.35 if far else c; out = {}

    # ── 머리: 넓고 납작한 머리, 볼 옆으로 뻗친 털 두 갈래, 큰 귀, 챙이 들린 모자
    def skull(P):
        f = lump(P, (0, 6, 355), (184, 127, 90), up=183, back=124, p=2.1, pz=np.where(P[:, 2] > 355, 2.05, 2.95)); x = np.abs(P[:, 0]); Q = np.stack([x, (P[:, 1] - np.interp(x, [136, 214], [12, 36])) / (1 + .5 * step(214, 150, x)), P[:, 2]], 1)      # 볼털은 앞뒤로 넓적하게 붙어 있다가 끝이 모인다
        return melt(f, np.minimum(hose(Q, [(136, 0, 386, 38), (172, 0, 384, 33), (190, 0, 380.5, 26), (205, 0, 380.5, 16.5), (214.5, 0, 379.5, 7)], 22, 1), hose(Q, [(136, 0, 322, 36), (172, 0, 325.5, 31), (190, 0, 331, 23), (202, 0, 335.5, 12.5), (210, 0, 339.5, 4)], 22, 1)), 20)
    E = rows([432, 470, 500, 531, 571, 602, 628, 641, 650, 660], [149, 167.5, 178, 182, 181, 175, 167, 161, 157, 153], [14, 30, 42, 55, 71, 94, 114.5, 126, 131.5, 136])
    I = rows([462, 491, 531, 561, 592, 608, 624], [138, 148, 156, 155.5, 152, 147, 134.5], [12, 35, 55, 72, 99, 115, 134.3])
    def inner(P): o, i = I(P[:, 2]); x = np.abs(P[:, 0]); return np.minimum(o - x, x - i)
    def ears(P): o, i = E(P[:, 2]); t = np.clip((657 - P[:, 2]) / 208, 0, 1.2); f = loft(np.abs(P) * [1, 0, 0] + P * [0, 1, 1], (o + i) / 2, 8, (o - i) / 2, 10, 58 * t ** .85 + 8, 4.5, 2.05) + np.where(P[:, 1] < 8, 4 * step(0, 16, inner(P)), 0); return round_box(f, np.maximum(P[:, 2] - 655.5, 434 - P[:, 2]), 9)
    def fur_c(P, N): return mixc(mixc(FUR_LOW, FUR, step(268, 372, P[:, 2])), FUR_UP, step(400, 500, P[:, 2]) * .7)
    T = math.radians(10); A = np.array([[1, 0, 0], [0, math.cos(T), math.sin(T)], [0, -math.sin(T), math.cos(T)]]); CC = np.array([0.5, -40, 536])
    def cap(P): return lump(P, CC, (88.3, 72, 13), up=75, back=72, p=2.1, pz=2.25, axes=A)
    rise = lambda x, y: 519.5 + 41 * np.clip(-y / 138, 0, 1) ** 1.15      # 챙의 높이: 앞으로 갈수록 들린다
    k = Clay(f'{name}_head', PX, DUSK)
    k.solid(skull, (-228, -130, 258), (228, 138, 544), fine(6.0), fur_c, n(7600), hide=ears, deep=6, by=None if far else lambda P: np.minimum(np.abs(ears(P)), np.maximum(0, cap(P) - 20)))
    k.solid(ears, (-190, -12, 434), (190, 82, 662), fine(4.4), lambda P, N: mixc(FUR, FUR_UP, step(480, 600, P[:, 2]) * .7), n(4200), hide=skull, deep=6); inside = facing(ears, el=EL)
    IN = [(134.5, 622.5), (144, 614), (150.5, 599), (155.5, 574), (157.6, 545), (156, 515), (151, 491), (141, 466), (110, 462), (74, 480), (51, 507), (58, 532), (69, 551), (83, 567.7), (102, 591), (119.5, 612)]
    for s, _ in SIDES: patch(k, inside, loop(np.array(IN) * [s, 1], 26 if far else 60, 1), lambda uv: mixc(INNER, INNER_LOW, step(572, 486, uv[:, 1]) * .8 + step(9, 0, inner(np.stack([uv[:, 0], uv[:, 0], uv[:, 1]], 1))) * .2), 1.3, rings=FIT, wall=1.1)
    k.solid(cap, CC - [96, 82, 46], CC + [96, 84, 92], fine(4.6), lambda P, N: mixc(mixc(CAP_LOW, CAP, step(506, 566, P[:, 2])), col('#5F756B'), step(3, -3, P[:, 2] - rise(P[:, 0], P[:, 1] + 60)) * step(-50, -70, P[:, 1])), n(3200), hide=lambda P: np.minimum(skull(P), ears(P)), deep=6, shade=(.66, .74, .66))
    m = 26 if far else 56; a = np.arange(m) / m * math.tau; X, Y = 77.5 * np.cos(a), -np.where(np.sin(a) > 0, 138, 22) * np.sin(a)      # 챙: 위에서 보면 반달
    k.skin(np.stack([np.stack([X * w + .5, Y * w - 60, rise(X * w, Y * w) + h], 1) for w, h in [(.02, 2.7), (.3, 2.7), (.55, 2.7), (.76, 2.7), (.9, 2.7), (.97, 2.3), (.995, 1.2), (1, 0), (.995, -1.2), (.97, -2.3), (.9, -2.7), (.76, -2.7), (.55, -2.7), (.3, -2.7), (.02, -2.7)]]), lambda P, N: mixc(CAP_LOW, CAP, step(-.6, .6, N[:, 2]) * .4 + .62), hide=cap, deep=5, shade=(.80, .86, .80))
    def note(P):      # 모자 앞의 음표: 들보 하나, 기둥 둘, 머리 둘을 한 덩어리로
        x, z = P[:, 0], P[:, 2] + P[:, 1] * math.tan(math.radians(EL)); bar = lambda a, b, c, d: np.maximum(np.abs(x - (a + b) / 2) - (b - a) / 2, np.abs(z - (c + d) / 2) - (d - c) / 2); dot = lambda a, c, w, h: (np.hypot((x - a) / w, (z - c) / h) - 1) * h
        return round_box(np.minimum.reduce([bar(-16.8, 17.2, 578.6, 592.6), bar(-16.8, -6.4, 566, 590), bar(7.4, 17.2, 568, 590), dot(-14.4, 566.2, 9.2, 6.6), dot(10.6, 568.4, 9.6, 7)]), np.abs(cap(P) - .4) - 1.6, .9)
    k.solid(note, (-28, -122, 550), (24, -60, 604), fine(1.7), NOTE, n(1300), hide=cap, deep=.5, shade=(.75, .72, .60))
    face = facing(skull, el=EL); AT = (0, 4, 280)
    for s, _ in SIDES:
        patch(k, face, oval(s * 122.4, 342.7, 34.5, 44.3, p=2.05, n=26 if far else 48), CHEEK, .9, rings=FIT, wall=.7)
        for x, h in ((113.4, 13.2), (125, 13.4), (136.2, 11.2)): k.rope(face(np.stack([np.full(5, s * x), np.linspace(339.6 - h + 2, 339.6 + h - 2, 5)], 1), 1.2), 2.4, STROKE, seg=8, flat=.6, side=(0, -1, 0))
    def muzzle(P): return lump(P, (0, -121, 345), (45.2, 33, 38.4), p=2.1, pz=2.15)
    k.solid(muzzle, (-52, -160, 300), (52, -84, 390), fine(4.4), lambda P, N: mixc(CREAM_LOW, CREAM, step(312, 352, P[:, 2])), n(1600), hide=skull, deep=4, shade=(.93, .68, .48))
    k.solid(lambda P: lump(np.stack([P[:, 0] / (1 - .22 * step(4, -9, P[:, 2] - 371)), P[:, 1], P[:, 2]], 1), (0, -147, 371), (16.6, 8.8, 9), up=8.4, p=2.2, pz=2.1), (-19, -160, 358), (19, -134, 383), fine(2.2), lambda P, N: mixc(PURPLE, PURPLE_UP, np.exp(-((P[:, 0] + 5) / 5) ** 2 - ((P[:, 2] - 375) / 3.5) ** 2)), n(620), hide=muzzle, deep=2, shade=(.5, .4, .5))
    out['head'] = k.done(AT); out['head']['ao'] = .5

    # ── 얼굴: 세로로 긴 보랏빛 눈, 바깥으로 비치는 흰자, 안쪽이 올라간 걱정 눈썹
    ks, kj = (Clay(f'{name}_{p}', PX, CLEAR) for p in ('shut', 'joy'))
    for s, nm in SIDES:
        k = Clay(f'{name}_eye{nm}', PX, CLEAR); patch(k, face, oval(s * 81.4, 376.2, 24.8, 38, p=2.1, n=22 if far else 42), WHITE, 1.9, .9, rings=(.2, .42, .62, .8, .92, 1.0), wall=1.7)
        patch(k, face, oval(s * 68.7, 382.3, 22.5, 40.4, p=2.12, n=22 if far else 42), lambda uv: mixc(PURPLE, PURPLE_UP, np.exp(-((uv[:, 0] - s * 68.7 + 7) / 13) ** 2 - ((uv[:, 1] - 399) / 20) ** 2) * .8), 3.4, 2.6, wall=2.9); out['eye' + nm] = k.done(face([[s * 74, 380]])[0])
        k = Clay(f'{name}_brow{nm}', PX, CLEAR); t = np.linspace(0, 1, 7); p = np.column_stack([face(np.stack([s * (66 + 33 * t), 428.6 - 14.9 * t + 2.2 * np.sin(t * math.pi)], 1), 3.4), np.full(7, 5.0)]); k.solid(lambda P: hose(P, p, 9, 0), p[:, :3].min(0) - 9, p[:, :3].max(0) + 9, fine(2.0), BROW, n(640)); out['brow' + nm] = k.done(*seat(face, s * 82.5, 421.6))
        ks.rope(face(arc(s * 74, 378, 29, -14, 21, deg=-s * 4), 1.6), taper(4.0, .55), PURPLE, seg=8); kj.rope(face(arc(s * 74, 366, 29, 21, 21, p=2.1), 1.6), taper(4.3, .55), PURPLE, seg=8)
    out['shut'], out['joy'] = ks.done(AT), kj.done(AT); lip = facing(muzzle, el=EL)
    k = Clay(f'{name}_mouth', PX, CLEAR); k.rope(lip(curve([(-16.4, 341), (-13.5, 336), (-9, 333.4), (-4.5, 336.6), (0.2, 340.8), (4.8, 336.6), (9.3, 333.4), (13.8, 336), (16.7, 341.4)], 33, 1), .9), taper(2.9, .8, 5), PURPLE, seg=9); out['mouth'] = k.done(AT)
    k = Clay(f'{name}_smile', PX, CLEAR); k.rope(lip(arc(0, 341.5, 15.5, -8.5, 21), .9), taper(2.8, .75, 5), PURPLE, seg=8); out['smile'] = k.done(AT)

    # ── 몸: 달걀 같은 몸, 크림색 배, 어깨끈과 가방, 커다란 꼬리
    def egg(P): return lump(P, (0, 0, 140), (92, 88, 60), up=154, back=88, p=2.05, pz=np.where(P[:, 2] > 140, 2.0, 2.3))
    k = Clay(f'{name}_body', PX, DUSK); k.solid(egg, (-100, -96, 72), (100, 96, 292), fine(6.0), lambda P, N: mixc(FUR_LOW, FUR, step(90, 200, P[:, 2])), n(3000)); chest = facing(egg, el=EL)
    BL = np.array([(0, 256.7), (-18, 254), (-32.4, 247.7), (-43, 236), (-50.7, 221), (-57, 204), (-60.7, 187.7), (-63.5, 172), (-64, 158), (-62, 145), (-56, 132.5), (-46, 121.5), (-33, 114), (-17, 110.6), (0, 110), (18, 111.4), (34.3, 116), (47, 124.5), (57.6, 137.7), (64, 151), (66, 165), (64.5, 182), (61, 197.7), (56, 213), (49.3, 227.7), (39.6, 240.5), (27.6, 249.3), (14, 255)]); BL = loop(BL, 30 if far else 60, 1)
    patch(k, chest, BL, lambda uv: mixc(CREAM_LOW, CREAM, step(112, 190, uv[:, 1])), 1.4, rings=(.12, .24, .36, .48, .59, .7, .8, .9, 1.0), wall=1.2)
    # 어깨끈: 가방에서 가슴을 가로질러 오른쪽 어깨를 넘어 등으로 돌아온다
    p, nn = lay(egg, [(-60, -60, 158), (-50, -74, 160), (-19, -84, 190), (11, -78, 215), (41, -62, 241), (58, -40, 259), (66, -6, 266), (58, 34, 260), (38, 62, 245), (-5, 78, 219), (-45, 70, 197), (-76, 40, 170), (-88, 2, 148), (-86, -34, 134)], 2.4, 30 if far else 72, 3); k.rope(p, 10.2, lambda Q, N: mixc(BAG_LOW, BAG, step(150, 230, Q[:, 2]) * .6 + .3), seg=8 if far else 12, flat=.26, side=nn, sq=4, shade=ROSE)
    BC, F = np.array([-79.5, -69, 0.0]), frame((-.755, -.656, 0)); at = lambda P: (P - BC) @ F.T      # 가방의 (가로, 안쪽, 위)
    def bag(P): q = at(P); return round_box(round_box(np.abs(q[:, 0]) - 32, np.abs(q[:, 2] - 120) - 33, 9), np.abs(q[:, 1]) - 16.5, 6)
    def flap(P): q = at(P); arch = round_box(np.abs(q[:, 1]) - 20.5, np.abs(q[:, 2] - 122) - 42, 17); return round_box(np.abs(arch + 2.3) - 2.3, round_box(np.abs(q[:, 0]) - 35.5, np.where(q[:, 1] < 6, 124, 106) - q[:, 2], 10), 1.9)
    lo, hi = np.array([-134., -118, 80]), np.array([-28., -24, 170]); k.solid(bag, lo, hi, fine(3.4), BAG_LOW * 1.02, n(1900), shade=ROSE); k.solid(flap, lo, hi, fine(2.5), BAG, n(3400), shade=ROSE)
    def buckle(P): q = at(P); u, z = np.abs(q[:, 0] - 1.5), np.abs(q[:, 2] - 123); return round_box(np.abs(round_box(u - 13.8, z - 13.8, 3.5) + 3.4) - 3.4, np.abs(q[:, 1] + 21.6) - 3.2, 1.8)
    bc = BC + F[0] * 1.5 - F[1] * 21.6 + [0, 0, 123]; k.solid(buckle, bc - [19, 21, 18], bc + [19, 21, 18], fine(2.3), GOLD, n(1300), shade=(.86, .62, .26))
    # 꼬리: 굵어졌다가 끝이 뾰족하게 말려 올라간다. 끝의 크림색은 물결 모양으로 갈린다
    path = curve([(0, 64, 100), (0, 95, 106), (0, 130, 117), (0, 175, 126), (0, 230, 128), (0, 278, 134), (2, 318, 151), (4, 348, 178), (6, 367, 208), (7, 379, 232), (8, 385, 249)], 90, 6); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]); L /= L[-1]; RAD = smooth_table([0, .08, .17, .29, .42, .54, .66, .77, .87, .95, .985, 1.0], [24, 45, 66, 81, 89, 89, 80, 61, 39, 24.5, 14, .8], .01, 2)
    m = 26 if far else 60; a = np.arange(m) / m * math.tau; cut = .54 - .085 * np.sin(a) - .062 * (np.abs(np.sin(a * 3.5 + .6)) - .5)
    def tail(s):
        c = np.stack([np.interp(s, L, path[:, i]) for i in range(3)], 1); d = np.stack([np.interp(np.clip(s + .07, 0, 1), L, path[:, i]) - np.interp(np.clip(s - .07, 0, 1), L, path[:, i]) for i in range(3)], 1); d /= np.linalg.norm(d, axis=1)[:, None]; u = np.cross(d, [1., 0, 0]); u *= np.sign(u[:, 2] + 1e-9)[:, None]; r = np.interp(s, *RAD)[:, None]; return c + np.array([1., 0, 0]) * np.cos(a)[:, None] * r * 1.04 + u * np.sin(a)[:, None] * r
    g0, g1 = (8, 9) if far else (17, 20); R = [tail(cut * w) for w in np.linspace(0, 1, g0 + 1)] + [tail(cut + (1 - cut) * w) for w in (1 - (1 - np.linspace(0, 1, g1 + 1)[1:]) ** 1.6)]; k.skin(np.stack(R), [lambda P, N: mixc(FUR_LOW, FUR, step(40, 170, P[:, 2])), lambda P, N: mixc(CREAM_LOW, TIP, step(50, 160, P[:, 2]))], cuts=(g0,), hide=egg, deep=5)
    out['body'] = k.done()

    # ── 팔: 물방울 같은 팔, 끝에 손가락 금 둘
    for s, nm in SIDES:
        def slit(P): return np.minimum(hose(P, [(s * 137, -34, 122, .4), (s * 137, -32.5, 108, 2.8), (s * 138, -18, 98.5, 5), (s * 138, 0, 95.5, 5.4)], 12, 1), hose(P, [(s * 164, 6, 120, .4), (s * 160, 6, 107, 2.8), (s * 149, 4, 98.5, 5), (s * 138, 0, 95.5, 5.4)], 12, 1))
        def arm(P): return carve(hose(P, [(s * 70, 0, 239, 20.5), (s * 94, 0, 213, 26.5), (s * 112, 0, 187, 31), (s * 123, 0, 162, 33.6), (s * 129, 0, 141, 34.4), (s * 131, -2, 129.5, 33.4)], 28, 3), slit(P), 4)
        k = Clay(f'{name}_arm{nm}', PX, DUSK); k.solid(arm, (min(s * 44, s * 172), -42, 90), (max(s * 44, s * 172), 42, 268), fine(3.4), lambda P, N: mixc(mixc(FUR_LOW, FUR, step(92, 180, P[:, 2]) * .8 + .2), col('#BC8347'), step(3.5, -.5, slit(P)) * .5), n(3400)); out['arm' + nm] = k.done((s * 70, 0, 239))

    # ── 다리: 곧은 기둥, 발끝은 크림색이고 발가락 금이 둘
    for s, nm in SIDES:
        c = (s * 45, -5); w = np.array([s * .28, -.96]); v = np.array([.96, s * .28])
        def foot(P): q = np.stack([(P[:, :2] - c) @ v, -((P[:, :2] - c) @ w), P[:, 2]], 1); return melt(tube(P, c, 33, 0, 140, 9), lump(q, (0, -13, 13), (32.5, 32.5, 13), up=19, back=20, p=2.2, pz=2.5), 9)
        k = Clay(f'{name}_foot{nm}', PX, DUSK); skin = lambda P, N: mixc(TOE, FUR, step(16, 70, P[:, 2]) * .9); leg(k, foot, c, 116, skin, far)
        for x in () if far else (48.4, 65.4): k.rope(facing(foot, el=EL)(np.stack([np.full(15, s * x), np.linspace(18.5, 4, 15)], 1), .15), taper(1.15, .4), col('#D3AC76'), seg=6, cast=False)      # 발가락 금
        o = out['foot' + nm] = k.done((*c, 100)); o['ao'] = .6
    return out
