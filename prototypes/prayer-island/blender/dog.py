# 강아지: 늘 싱글벙글. 눈을 꼭 감고 웃는다. 짝짝이 늘어진 귀, 눈가의 살구 무늬, 노란 비옷과 장화
from parts import *

PX = TALL / 569; EL = 1.5

def dog(q=1.0, name='dog', droop=0.0):
    FUR, FUR_LOW, PLUM, PLUM_UP, SALMON, SALMON_LOW, PATCH, BLUSH = col('#E2C8B1'), col('#D9B69B'), col('#64403F'), col('#7D5654'), col('#E9BDA6'), col('#DBA68E'), col('#DFB297'), col('#E69D8B')
    LINE, NOSE, NOSE_UP, COAT, COAT_LOW, BUTTON, SKIN, SKIN_LOW, BOOT, SHINE = col('#523034'), col('#5A3A3C'), col('#7D5B5A'), col('#E6C894'), col('#DEBB84'), col('#DCC78C'), col('#EBC3B2'), col('#D3A184'), col('#E5C78D'), col('#FFF4DB')
    GOLD, ROSE = (.86, .56, .24), (.90, .58, .46); n = lambda t: max(60, int(t * q)); far = q < .6; fine = lambda c: c * 1.35 if far else c; out = {}

    # ── 머리: 달걀 같은 머리에 도톰한 주둥이, 옆으로 늘어진 두툼한 귀 (왼쪽은 자두색, 오른쪽은 살구색)
    def skull(P):
        Q = P - np.stack([P[:, 0] * 0, P[:, 0] * 0, 26 * step(0, 150, P[:, 1])], 1); y = (12 - P[:, 1]) / 133; w = step(.25, 1, y / np.hypot(P[:, 0] / 147, y + 1e-6))      # 이마는 옆에서 볼 때 더 봉긋하다
        f = lump(Q, (0, 12, 390), (146.7, 133, 79), up=178, back=136, p=2.05, pz=np.where(Q[:, 2] > 390, 2.05 + .55 * w, 2.25)); return melt(f, lump(P, (0, -94, 395), (72, 65, 74), up=50, p=2.05, pz=2.05), 16 + 26 * step(440, 385, P[:, 2]))
    MID = rows([356, 373, 401, 446, 487, 531, 572], [76, 72, 66, 56.5, 48.5, 42, 35])
    def ears(P):      # 옆에서 보면 둥근 부채, 앞에서 보면 바깥으로 벌어져 늘어진 두툼한 귀
        fan = lump(np.stack([P[:, 0] * 0, P[:, 1] - MID(P[:, 2])[0], P[:, 2]], 1), (0, 0, 467), (1, 82.5, 107), up=103, p=2.0, pz=2.0); return round_box(hose(np.stack([np.abs(P[:, 0]), P[:, 0] * 0, P[:, 2]], 1), [(102, 0, 540, 28), (127, 0, 506, 35), (149, 0, 470, 40), (167, 0, 437, 41), (181.5, 0, 404, 39.5)], 25, 3), fan, 20)
    def fur_c(P, N): return mixc(FUR_LOW, FUR, step(312, 420, P[:, 2]))
    def ear_c(P, N): t = step(370, 520, P[:, 2]); return np.where(P[:, :1] < 0, mixc(PLUM, PLUM_UP, t * .8), mixc(SALMON_LOW, SALMON, t * .8 + .2))
    k = Clay(f'{name}_head', PX, ROSE)
    k.solid(skull, (-155, -168, 304), (155, 156, 576), fine(6.0), fur_c, n(5600), hide=ears, deep=6, by=None if far else ears)
    k.solid(ears, (-226, -40, 356), (226, 140, 572), fine(5.4), ear_c, n(5600), hide=skull, deep=6)
    face = facing(skull, el=EL); AT = (0, 0, 322); up = np.array([0, 1.6])
    PT = np.array([(-68.3, 491), (-83.3, 487), (-96.7, 475.3), (-106, 458.7), (-113.3, 442), (-121.7, 425.3), (-130, 408.7), (-134, 393.7), (-131.7, 383.7), (-123.3, 379.6), (-110, 379.8), (-93.3, 384.7), (-76.7, 393.7), (-60, 410.3), (-45, 427), (-35, 443.7), (-32.7, 458.7), (-36.7, 473.7), (-46.7, 485.3), (-56.7, 490.3)]); PT = loop(PT, 26 if far else 52, 1) + [0, 2.5]
    for s, _ in SIDES: patch(k, face, PT * [-s, 1], lambda uv: mixc(mixc(FUR, PATCH, uv[:, 0] * 0 + .92), BLUSH, .86 * np.exp(-(((np.abs(uv[:, 0]) - 118) / 21) ** 2 + ((uv[:, 1] - 400) / 20) ** 2))), .9, rings=FIT, wall=.7)
    def nose(P): z = P[:, 2] - 432; w = 1 - .30 * step(6, -17, z); return lump(np.stack([P[:, 0] / w, P[:, 1] + 153, z], 1), (0, 0, 0), (24.6, 18, 17), up=15.5, p=2.2, pz=2.25) * .95
    k.solid(nose, (-30, -178, 410), (30, -128, 454), fine(3.0), lambda P, N: mixc(NOSE, NOSE_UP, np.exp(-((P[:, 0] + 8) / 9) ** 2 - ((P[:, 2] - 442) / 6) ** 2) * .9), n(1100), hide=skull, deep=3, shade=(.6, .4, .4))
    out['head'] = k.done(AT); out['head']['ao'] = .5

    # ── 얼굴: 웃느라 꼭 감은 눈, 살짝 올라간 입
    EY = [(113.3, 432.4), (106.7, 425), (96.7, 419.8), (85, 417.3), (73.3, 418.7), (60, 425.3), (51.7, 433), (46.7, 439.7)]; ks, kj = (Clay(f'{name}_{p}', PX, CLEAR) for p in ('shut', 'joy'))
    for s, nm in SIDES:
        e = curve(np.array(EY) * [s, 1], 23, 2) + up; k = Clay(f'{name}_eye{nm}', PX, CLEAR); [c.rope(face(e, 1.6), taper(2.9, .3, 2.4), LINE, seg=8) for c in (k, ks)]; out['eye' + nm] = k.done(face([[s * 81, 425]])[0])
        kj.rope(face(arc(s * 85, 416, 29.5, 19, 23, p=2.1, deg=-s * 8), 1.6), taper(3.2, .4), LINE, seg=8)
    out['shut'], out['joy'] = ks.done(AT), kj.done(AT)
    for p, w, h, r in (('mouth', 27, -10.8, 1.45), ('smile', 30, -14, 1.7)): k = Clay(f'{name}_{p}', PX, CLEAR); k.rope(face(arc(-1.2, 398.6, w, h, 21), .7), taper(r, .55), LINE, seg=7); out[p] = k.done(AT)

    # ── 몸: 비옷. 앞섶과 덮개 주머니, 나뭇잎 모양 단추 둘, 뒤로 넘긴 모자, 꼬리
    B = rows([90, 105, 149, 190, 229, 262, 280, 298], [107, 106, 96.7, 85, 73, 60, 50, 42], [109.5, 108.4, 99.5, 90, 79.5, 67.5, 58, 46], [104, 101.7, 91.5, 80.5, 68.5, 57, 50, 42])
    def coat(P): return loft(P, 0, 0, *B(P[:, 2]))
    cloth = lambda P, N: mixc(COAT_LOW, COAT, step(80, 190, P[:, 2])); k = Clay(f'{name}_body', PX, GOLD); front = facing(coat, el=EL)
    k.skin(cloak(B, 95.5, [118, 140, 164, 190, 214, 236, 256, 274, 290, 298], 8, n=26 if far else 56), cloth)
    z = np.linspace(286, 97, 8 if far else 18); k.rope(front(np.stack([z * 0 + 1.3, z], 1)), 13, cloth, seg=9, flat=.3, side=np.tile([0, -1., .25], (len(z), 1)), sq=7, half=True)
    def pocket(cx, hw, cz, hz, r, h): return lambda P: np.where(P[:, 1] < 0, round_box(round_box(np.abs(np.abs(P[:, 0]) - cx) - hw, np.abs(P[:, 2] - cz) - hz, r), coat(P) - h, 5.5), 60)
    lid, pouch = pocket(52.6, 30.8, 183, 13.4, 5.5, 13.5), pocket(57.4, 29.2, 154, 20, 9, 10)      # 주머니의 덮개와 몸통
    for s, _ in SIDES:
        lo, hi = (min(s * 14, s * 94), -128, 126), (max(s * 14, s * 94), -44, 206); k.solid(pouch, lo, hi, fine(3.0), COAT, n(1500), hide=lambda P: np.minimum(coat(P), lid(P)), deep=2); k.solid(lid, lo, hi, fine(3.0), COAT, n(1400), hide=coat, deep=2)
    HP = [(7.5, -66, 284, 8.5), (20, -62, 288, 13.5), (36, -53, 292.5, 17), (50, -34, 294.5, 18.6), (56, -5, 294, 18.8), (54, 25, 292, 19), (44, 50, 289, 19), (23, 66, 286, 19), (0, 70, 285, 19)]; H = rows([214, 222, 232, 243, 263, 285, 300, 312], [24, 39, 50, 59, 70, 77, 77, 76], [87, 85, 82, 79, 72, 65, 62, 60], [9, 16, 23, 29, 38, 43, 44, 44])
    def hood(P): x, c, h = H(P[:, 2]); return melt(hose(np.abs(P) * [1, 0, 0] + P * [0, 1, 1], HP, 34, 3), round_box(loft(P, 0, c, x, h, p=2.25), np.abs(P[:, 2] - 262) - 45, 15), 9)      # 목둘레를 두른 말이와 등에 늘어진 모자
    k.solid(hood, (-84, -90, 212), (84, 116, 318), fine(4.2), lambda P, N: mixc(COAT_LOW, COAT, step(222, 290, P[:, 2]) * .8 + .2), n(4600), hide=coat, deep=5)
    k.lathe((0, 0), [(40, 262), (40, 292), (40, 326)], col('#A87A60'), 16 if far else 30, shade=(.62, .46, .38))
    for s, _ in SIDES: k.solid(lambda P: hose(P, [(s * 16.6, -69, 271, 8.6), (s * 17.4, -73, 263, 9.8), (s * 18.6, -77.5, 252, 7.4), (s * 20.6, -81, 240.5, 1.4)], 9, 1), (s * 18.5 - 14, -96, 234), (s * 18.5 + 14, -54, 286), fine(2.6), BUTTON, n(620))
    k.solid(lambda P: hose(P / [1.36, 1, 1], [(0, 80, 146, 12.5), (0, 106, 146, 14), (0, 127, 156, 14.5), (0, 140, 174, 11)], 16, 2), (-28, 66, 126), (28, 158, 192), fine(3.6), SKIN, n(700), hide=coat, deep=4, shade=ROSE)
    out['body'] = k.done()

    # ── 팔: 끝이 벌어진 소매, 분홍 손 (손가락 네 개와 엄지)
    W = rows([-24, 0, 29, 79, 112, 132], [17, 20, 23, 30.4, 32.8, 35], [22, 26, 30, 36, 39.5, 41.5])
    for s, nm in SIDES:
        ax, sd, S0 = np.array([s * .538, 0, -.843]), np.array([s * .843, 0, .538]), np.array([s * 62, 8, 272])
        def sleeve(P): q = P - S0; t = q @ ax; hu, hv = W(t); f = loft(np.stack([q @ sd, q[:, 1]], 1), 0, 0, hu, hv, p=2.15); return round_box(round_box(f, t - 129, 5), -t - 20, 15)
        def hand(P):
            d = lump(P, (s * 138, 5, 149), (20.5, 28, 26), p=2.3)
            for y, z0 in ((-16, 127), (-1.5, 123), (13, 121.5), (26, 125)): d = melt(d, bone(P, (s * 144, y, 144), (s * 146, y - 1, z0), 11.2, 10.6), 3)
            return melt(d, bone(P, (s * 126, -15, 150), (s * 123, -19, 132.5), 10, 9.4), 3)
        k = Clay(f'{name}_arm{nm}', PX, GOLD); k.solid(sleeve, (min(s * 30, s * 172), -40, 136), (max(s * 30, s * 172), 56, 300), fine(4.4), lambda P, N: cloth(P + [0, 0, 20], N), n(2600)); k.solid(hand, (s * 138 - 30, -36, 104), (s * 138 + 30, 44, 184), fine(3.0), SKIN, n(2200), hide=sleeve, deep=4, shade=ROSE); out['arm' + nm] = k.done((s * 62, 8, 268))

    # ── 다리: 맨다리에 반짝이는 장화 (목의 테, 둥근 코, 밑창)
    for s, nm in SIDES:
        c = (s * 39, 0); k = Clay(f'{name}_foot{nm}', PX, GOLD); shine = lambda P, N: mixc(BOOT, SHINE, .95 * np.exp(-((P[:, 0] - c[0] + 8) / 6.5) ** 2 - ((P[:, 2] - 37) / 4.5) ** 2 - ((P[:, 1] + 58) / 13) ** 2))
        def boot(P): return melt(tube(P, c, 31.3, 4, 78, 3, ry=41), lump(P, (c[0], -39, 12), (31, 42, 8), up=33, back=52, p=2.3, pz=2.35), 13)
        def sole(P): x, y = P[:, 0] - c[0], P[:, 1]; plan = np.minimum(lump(np.stack([x, y, y * 0], 1), (0, 0, 0), (33.6, 43.5, 1), p=2.3), lump(np.stack([x, y + 39, y * 0], 1), (0, 0, 0), (33.6, 45, 1), back=60, p=2.3)); return round_box(plan, np.abs(P[:, 2] - 4.7) - 4.7, 2.6)
        k.solid(boot, (c[0] - 38, -88, 0), (c[0] + 38, 48, 84), fine(4.0), shine, n(2600)); k.wrap(sole, (c[0], -18), [.2, 1.1, 2.6, 6.6, 8.4, 9.2], BOOT * .97, 28 if far else 52)
        a = np.arange(26 if far else 50) / (26 if far else 50) * math.tau; k.skin(np.stack([np.stack([c[0] + r * np.cos(a), (r + 9.2) * np.sin(a), a * 0 + z], 1) for r, z in ((30, 68), (32.6, 68.8), (33.8, 71.2), (33.8, 80.6), (32.9, 82.8), (30.7, 83.6), (28.4, 82.8), (27.5, 80.4), (27.5, 72))]), BOOT)      # 장화 목의 테
        k.lathe((c[0], 2), [(21.7, 74), (21.7, 96), (21.7, 118), (12, 124)], SKIN, 14 if far else 26, shade=ROSE); o = out['foot' + nm] = k.done((*c, 104)); o['ao'] = .7
    return out
