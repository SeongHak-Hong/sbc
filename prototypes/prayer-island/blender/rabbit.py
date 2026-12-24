# 토끼: 잘 놀란다. 가운데로 몰린 동그란 눈, 동그란 입, 귀 옆에 꽂은 꽃, 분홍 앞치마
from parts import *

PX = TALL / 560; EL = 2.5

def rabbit(q=1.0, name='rabbit', droop=0.0):
    FUR, FUR_LOW, EAR, BLUSH, WHITE, WHITE_LOW, PLUM, PLUM_UP = col('#F2EFEA'), col('#EDE7DD'), col('#F0D8D0'), col('#EFA9B8'), col('#F1E9DF'), col('#D9C3B0'), col('#62454D'), col('#805D64')
    NOSE, MOUTH, TONGUE, PINK, PINK_LOW, STRAP, CREAM, PETAL, SEED = col('#EDB08A'), col('#7C3A2F'), col('#CB7E70'), col('#E8CCC2'), col('#E2BDB0'), col('#E3BFAF'), col('#EFE6D2'), col('#F3DDD5'), col('#EDBB62')
    DUSK = (.90, .78, .68);      # 털 골에 도는 빛깔 (2026-12-24 사용자: 토끼는 좀 더 하얗게)
    n = lambda t: max(60, int(t * q)); far = q < .6; fine = lambda c: c * 1.35 if far else c; out = {}

    # ── 머리: 둥근 머리, 곧게 선 넓적한 귀(앞이 움푹하다), 귀 옆의 꽃
    def skull(P): return lump(P, (0, 0, 366), (163, 156, 98), up=158, p=2.05, pz=np.where(P[:, 2] > 366, 2.0, 2.75))
    ZS = [470, 492, 520, 548, 576, 604, 632, 646]; CX, HW = [56, 62, 69, 76, 82, 87.5, 92, 93.5], [36, 41, 46, 52, 57, 61.5, 63, 63]
    def ears(P):
        x, y, z = np.abs(P[:, 0]), P[:, 1] - 31 - (P[:, 2] - 548) * .112, P[:, 2]; top = lump(np.stack([x - 93.5, z * 0, z - 640], 1), (0, 0, 0), (63, 1, 76), p=2.05)
        f = round_box(np.where(z > 640, top, (np.abs(x - np.interp(z, ZS, CX)) - np.interp(z, ZS, HW)) * .97), np.abs(y) - 25 + np.where(y < 0, 7.5 * step(2.5, -4, inner(P)), 13 * np.minimum(1, np.where(z > 640, np.hypot((x - 93.5) / 63, (z - 640) / 76), np.abs(x - np.interp(z, ZS, CX)) / np.interp(z, ZS, HW))) ** 2 * step(0, 12, y)), 20); return f      # 앞은 움푹하고 뒤는 볼록하다
    def inner(P): return bone(np.stack([np.abs(P[:, 0]), P[:, 2]], 1), (91, 646), (72.5, 545), 29.5, 15.5)
    def fur_c(P, N): r2 = ((np.abs(P[:, 0]) - 113) / 31) ** 2 + ((P[:, 2] - 321) / 22) ** 2 + np.maximum(0, P[:, 1] + 30) ** 2 / 1500; return mixc(mixc(FUR_LOW, FUR, step(272, 380, P[:, 2])), BLUSH, .78 * np.exp(-r2))
    def ear_c(P, N): i, f = inner(P), step(5, -5, P[:, 1] - 31 - (P[:, 2] - 548) * .112); return mixc(mixc(FUR, EAR, step(1.5, -3.5, i) * f), col('#D8AFA0'), .42 * np.exp(-((i + .6) / 1.9) ** 2) * f)
    k = Clay(f'{name}_head', PX, DUSK)
    k.solid(skull, (-171, -164, 260), (171, 164, 532), fine(6.0), fur_c, n(5000), hide=lambda P: ears(P), deep=6)
    k.solid(ears, (-166, -14, 470), (166, 82, 724), fine(3.2), ear_c, n(6600), hide=skull, deep=6)
    # 꽃: 여섯 꽃잎이 앞으로 조금 기울어 귀 옆에 꽂혀 있다
    A = frame((.48, -.77, .42)); FC = np.array([121, -38, 499]); spin = [math.radians(-8 + 60 * i) for i in range(6)]
    def petals(P):
        q = (P - FC) @ A.T; d = np.full(len(P), 1e3)
        for a in spin: c, s_ = math.cos(a), math.sin(a); d = melt(d, lump(q, (33.5 * c, -1, 33.5 * s_), (23.5, 9, 16.2), back=7, p=2.15, axes=[[c, 0, s_], [0, 1, 0], [-s_, 0, c]]), 1.6)
        return melt(d, lump(q, (0, 2.5, 0), (18, 4, 16), back=5.5), 1.6)      # 뒤에서도 꽃잎이 가운데로 모여 보이게
    def seed(P): return lump((P - FC) @ A.T, (0, -4, 0), (17.5, 9, 15.5), back=5)
    k.solid(petals, FC - 62, FC + 62, fine(3.0), lambda P, N: mixc(PETAL, col('#F6DFC4'), step(0, -.5, N @ A[1] * -1)), n(3000), hide=lambda P: np.minimum(skull(P), seed(P)), deep=3, shade=(.96, .76, .68))
    k.solid(seed, FC - 24, FC + 24, fine(3.4), SEED, n(320), shade=(.80, .46, .16))
    face = facing(skull, el=EL); AT = (0, 0, 278); out['head'] = k.done(AT)

    # ── 얼굴: 동그란 흰자 안쪽 끝에 까만 눈이 몰려 있다
    ks, kj = (Clay(f'{name}_{p}', PX, CLEAR) for p in ('shut', 'joy'))
    for s, nm in SIDES:
        k = Clay(f'{name}_eye{nm}', PX, CLEAR); cx = s * 82.5; o = oval(cx, 366.8, 36.8, 42.5, p=2.12, n=24 if far else 44); rr = lambda uv: np.hypot((uv[:, 0] - cx) / 36.8, (uv[:, 1] - 366.8) / 42.5)
        patch(k, face, o, lambda uv: mixc(WHITE, WHITE_LOW, step(.78, 1.0, rr(uv))), .3, 2.4)
        k.rope(face(np.concatenate([o, o[:2]]), -.5), 1.7, lambda Q, N: fur_c(Q, N) * .97, seg=6, cast=False)      # 눈가의 도톰한 테
        patch(k, face, oval(s * 61, 370.5, 19.2, 32.2, p=2.12, n=18 if far else 34), lambda uv: mixc(PLUM, PLUM_UP, np.exp(-((uv[:, 0] - s * 61 + 4) / 11) ** 2 - ((uv[:, 1] - 380) / 17) ** 2) * .9), 3.4, 3.4, wall=2.4)
        for (x0, z0), (x1, z1) in (((104.5, 412.5), (98.2, 403)), ((74.5, 419), (75.6, 408.5))): k.rope(face(np.array([[s * (x0 + (x1 - x0) * t), z0 + (z1 - z0) * t] for t in np.linspace(0, 1, 5)]), 1.0), 1.75, PLUM, seg=6)
        out['eye' + nm] = k.done(face([[cx, 366.8]])[0])
        a = arc(s * 78, 366, 27, -11, 19); ks.rope(face(a, .9), taper(2.7, .55), PLUM, seg=7); kj.rope(face(arc(s * 78, 355, 27, 17, 19, p=2.2), .9), taper(3.1, .55), PLUM, seg=7)
        for i, (dx, dz) in ((15, (6.5, -8)), (11, (1.5, -10))): b = a[i] if s > 0 else a[len(a) - 1 - i]; ks.rope(face(np.array([b, b + [s * dx * .5, dz * .5], b + [s * dx, dz]]), .9), 1.6, PLUM, seg=5)
    out['shut'], out['joy'] = ks.done(AT), kj.done(AT)
    k = Clay(f'{name}_mouth', PX, CLEAR); o = oval(0, 331.8, 12.6, 12.8, p=2.5, n=28); patch(k, face, o, MOUTH, .2); patch(k, face, oval(0, 326.6, 9.6, 7.6, p=2.3, n=22), TONGUE, .8, 1.0); k.rope(face(np.concatenate([o, o[:2]]), -.3), 1.5, lambda Q, N: fur_c(Q, N) * .97, seg=6, cast=False)
    patch(k, face, oval(0, 372.7, 8.7, 5.8, p=2.2, n=20), NOSE, 1.2, 3.0); out['mouth'] = k.done(AT)
    k = Clay(f'{name}_smile', PX, CLEAR); k.rope(face(arc(0, 337, 10.5, -5.5), .7), taper(2.0, .7), MOUTH, seg=6); patch(k, face, oval(0, 372.7, 8.7, 5.8, p=2.2, n=20), NOSE, 1.2, 3.0); out['smile'] = k.done(AT)

    # ── 몸: 아래로 퍼지는 앞치마 원피스, 어깨끈과 단추, 동그란 꼬리
    R = smooth_table([80, 93, 100, 112, 160, 196, 229, 262], [111, 110.4, 109.6, 107, 90.3, 77, 66, 57], 2.0, 6)
    def cone(P): return (np.hypot(P[:, 0], P[:, 1]) - np.interp(P[:, 2], *R)) * .94
    def dress(P): top = np.where(P[:, 1] < 0, 229.5, 220); a = np.clip((74 - np.abs(P[:, 0])) / 21, 0, 1); return both(both(cone(P), P[:, 2] - 191 - (top - 191) * a ** .9, 2.6), 93 - P[:, 2], 7)
    def back(P): return np.hypot(P[:, 0], P[:, 1]) - np.interp(P[:, 2], [192, 214, 238, 256, 272, 280], [75, 66, 59.5, 55.5, 52, 50])
    k = Clay(f'{name}_body', PX)
    k.lathe((0, 0), [(76.5, 176), (75, 192), (66, 214), (59.5, 238), (55.5, 256), (52, 272), (40, 280)], lambda P, N: mixc(FUR_LOW, FUR, step(180, 260, P[:, 2]) * .5), 28 if far else 48, shade=DUSK)
    k.solid(dress, (-118, -118, 86), (118, 118, 238), fine(3.8), lambda P, N: mixc(PINK_LOW, PINK, step(88, 150, P[:, 2])), n(5200), shade=(.93, .60, .50))
    k.solid(lambda P: np.linalg.norm(P - np.array([0, 93, 157.7]), axis=1) - 30.5, (-34, 60, 124), (34, 127, 192), 5.0, FUR, n(560), hide=cone, deep=4, shade=DUSK)
    for s, _ in SIDES:
        for pts in ([(s * 45, -58, 219), (s * 42.8, -50, 240), (s * 41.8, -40, 262), (s * 41.8, -39, 284)], [(s * 44.6, 54, 210), (s * 44.6, 46, 240), (s * 44, 37, 262), (s * 44, 36, 284)]):      # 앞뒤 어깨끈. 앞 끝은 둥글고 단추가 달렸고, 뒤 끝은 옷 속으로 들어간다
            p, nn = lay(cone, pts, 2.4, 14, 2) if pts[0][1] < 0 else lay(back, pts, 2.2, 14, 2); p, nn, r = tips(p, nn, 12.8, pts[0][1] < 0, False); k.rope(p, r, STRAP, seg=10, flat=.30, side=nn, sq=3.2, shade=(.92, .55, .42))
        c = facing(cone, el=EL)([[s * 42.4, 222.5]], 5.4)[0]; k.solid(lambda P: lump(P, c, (9.2, 3.6, 9.2), axes=frame((s * .5, -.8, .28)), pz=2.0, p=2.4), c - 13, c + 13, 2.2, CREAM, n(260), shade=(.80, .62, .40), cast=False)
    out['body'] = k.done()

    # ── 팔: 끝이 도톰하고, 엄지가 안쪽에 붙어 있다
    for s, nm in SIDES:
        def slit(P): return limb(P, [(s * 127.5, -31, 150), (s * 126.5, -30, 130), (s * 125.5, -17, 108)], [.6, 2.8, 4.0], 2)
        def arm(P): return carve(melt(limb(P, [(s * 66, -2, 231), (s * 128, -7, 157), (s * 137, -9, 135)], [21, 24.5, 24.3], 10), bone(P, (s * 115, -13, 156), (s * 117, -20, 128.5), 11.5, 11.3), 3), slit(P), 3)
        k = Clay(f'{name}_arm{nm}', PX, DUSK); k.solid(arm, np.array([s * 104. - 62, -44, 104]), np.array([s * 104. + 62, 24, 258]), fine(3.2), lambda P, N: mixc(mixc(FUR_LOW, FUR, step(108, 190, P[:, 2]) * .8 + .2), col('#D3AE94'), step(4.5, -.5, slit(P)) * .55), n(3400)); out['arm' + nm] = k.done((s * 66, -2, 231))

    # ── 다리: 곧은 기둥, 발끝이 살짝 나와 있다
    for s, nm in SIDES:
        c = (s * 43.5, 0); k = Clay(f'{name}_foot{nm}', PX, DUSK); skin = lambda P, N: mixc(FUR_LOW, FUR, step(0, 44, P[:, 2]) * .5 + .3); leg(k, lambda P: melt(tube(P, c, 30.6, 0, 150, 9), lump(P, (c[0], -8.5, 12), (30.2, 29.5, 12), up=17, back=20, p=2.2, pz=2.6), 9), c, 119, skin, far); out['foot' + nm] = k.done((*c, 112))
    return out
