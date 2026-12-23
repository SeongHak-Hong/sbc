# 고양이: 새침하고 까칠하다. 반쯤 감은 노란 눈으로 옆을 흘겨보고 입은 삐죽. 보라 베레모, 줄무늬 스웨터, 길게 말린 꼬리
from parts import *

PX = TALL / 560; EL = 2.5

def cat(q=1.0, name='cat', droop=0.0):
    FUR, FUR_LOW, CORAL, PEACH, BERET, BERET_LOW = col('#C1B3AA'), col('#B9A89C'), col('#DF9A81'), col('#EFCAB5'), col('#BFAFC1'), col('#8B778E')
    YEL, YEL_UP, YEL_DARK, INK, CHEEK, LAV, LAV_LOW, STRIPE, CREAM, CREAM_LOW = col('#EBC475'), col('#F9E6AE'), col('#CF9743'), col('#231D20'), col('#F0C1AE'), col('#C4B4BE'), col('#B9A8B2'), col('#E4CDC2'), col('#DCCAB0'), col('#CFBA9B')
    DUSK, PLUM = (.84, .68, .56), (.72, .56, .62); n = lambda t: max(60, int(t * q)); far = q < .6; fine = lambda c: c * 1.35 if far else c; out = {}

    # ── 머리: 옆으로 넓은 머리, 앞이 납작하고 뒤가 둥근 뾰족귀, 앞으로 눌러쓴 베레모
    def skull(P): return lump(P, (0, 0, 316), (169, 147, 91), up=154, back=151, p=2.05, pz=np.where(P[:, 2] > 316, 2.1, 2.75))
    E = rows([390, 420, 450, 480, 504, 528, 552, 576, 590, 600, 608], [144, 143.5, 139.5, 134.5, 129.5, 122.5, 114, 103.5, 96.5, 90, 87], [-6, -2, 3, 11, 19, 27.5, 38.5, 52, 60, 68, 71])
    I = rows([430, 470, 504, 552, 580], [116, 111, 106.3, 93.7, 77.6], [22, 31, 36.5, 60, 77.4])
    def inner(P): o, i = I(P[:, 2]); x = np.abs(P[:, 0]); return np.minimum(o - x, x - i)      # 귀 속이면 +
    def ears(P): o, i = E(P[:, 2]); t = np.clip((605 - P[:, 2]) / 171, 0, 1.3); f = loft(np.abs(P) * [1, 0, 0] + P * [0, 1, 1], (o + i) / 2, 0, (o - i) / 2, 41 * t + 6, 58 * t ** .8 + 6, 3.4, 2.0) + np.where(P[:, 1] < 0, 6.5 * step(0, 9, inner(P)), 0); return round_box(f, np.maximum(P[:, 2] - 603, 394 - P[:, 2]), 9)
    def fur_c(P, N): return mixc(FUR_LOW, FUR, step(232, 372, P[:, 2]))
    T = math.radians(25); A = np.array([[1, 0, 0], [0, math.cos(T), math.sin(T)], [0, -math.sin(T), math.cos(T)]]); BC = np.array([2, -64, 469.5])
    def beret(P): return lump(P, BC, (61, 60, 21), up=27, p=2.05, pz=2.25, axes=A)
    k = Clay(f'{name}_head', PX, DUSK)
    k.solid(skull, (-177, -155, 219), (177, 159, 476), fine(6.0), fur_c, n(5000), hide=ears, deep=6, by=None if far else beret)
    k.solid(ears, (-152, -64, 392), (152, 74, 610), fine(4.0), FUR, n(4200), hide=skull, deep=6); on = facing(ears, el=EL)
    IN = [(79.5, 577.5), (87, 567), (93.7, 552), (100.5, 530), (106.3, 504), (111, 470), (114, 440), (95, 420), (60, 420), (31, 438), (31, 470), (36.5, 504), (47, 530), (60, 552), (72, 569)]
    for s, _ in SIDES: patch(k, on, loop(np.array(IN) * [s, 1], 26 if far else 56, 1), lambda uv: mixc(CORAL, PEACH, step(-1, 24, inner(np.stack([uv[:, 0], uv[:, 0], uv[:, 1]], 1)))), 1.3, rings=FIT, wall=1.1)
    k.solid(beret, BC - 74, BC + 74, fine(4.0), lambda P, N: mixc(BERET_LOW, BERET, step(-16, 16, (P - BC) @ A[2])), n(2600), hide=skull, deep=6, shade=PLUM)
    k.solid(lambda P: limb(P, [(0, -73, 487), (-1.5, -78, 504.5)], [4.8, 6.4]), (-12, -94, 474), (12, -60, 516), 3.0, (BERET + BERET_LOW) / 2, n(300), hide=beret, deep=3, shade=PLUM)
    face = facing(skull, el=EL); AT = (0, 0, 236)
    for s, _ in SIDES: patch(k, face, oval(s * 120, 269.8, 15.4, 10.8, p=2.2, deg=s * 14, n=16 if far else 30), CHEEK, .9, .8, wall=.7)
    out['head'] = k.done(AT); out['head']['ao'] = .7

    # ── 얼굴: 눈꺼풀이 안쪽으로 내려온 반달눈. 눈동자는 둘 다 오른쪽으로 쏠려 있다
    lidz = lambda x: 325.3 + .1226 * (np.abs(x) - 29); a = np.linspace(math.pi, math.tau, 13 if far else 25); low = np.stack([73.5 + 39.7 * np.cos(a), 326 + 45.3 * np.sin(a)], 1); top = np.linspace(112.8, 34.0, 9 if far else 15)
    for s, nm in SIDES:
        k = Clay(f'{name}_eye{nm}', PX, CLEAR); o = np.concatenate([low, np.stack([top, lidz(top)], 1)]) * [s, 1]
        patch(k, face, o, lambda uv: mixc(mixc(YEL_UP, YEL, step(-34, 34, uv[:, 0] - s * 73.5)), YEL_DARK, step(-11, 1, uv[:, 1] - lidz(uv[:, 0])) * .5 + step(31, 41, np.hypot(uv[:, 0] - s * 73.5, (uv[:, 1] - 326) * .88)) * .35), .4, 1.9, rings=FIT)
        e = face(low * [s, 1], -.9); g = e - face(low * [s, 1], -1.9); k.rope(e, taper(5.2, .3), lambda Q, N: fur_c(Q, N) * 1.02, seg=9, flat=.5, side=g, cast=False)      # 눈 밑의 도톰한 살
        c, w = (-54, 10.9) if s < 0 else (90.5, 12.3); u = oval(c, 311, w, 60, p=2.6, low=23.2, n=20 if far else 48); u[:, 1] = np.minimum(u[:, 1], lidz(u[:, 0]) + .5); u[:, 0] = c + (u[:, 0] - c) * (1 - .12 * np.clip((322 - u[:, 1]) / 34, 0, 1)); patch(k, face, u, INK, 3.4, .3, wall=2.9)
        x = np.linspace(122, 29, 15); k.rope(face(np.stack([x * s, lidz(x)], 1), 2.4), taper(2.8, .72, 5), INK, seg=8)
        out['eye' + nm] = k.done(face([[s * 73.5, 318]])[0])
    k = Clay(f'{name}_browL', PX, CLEAR); k.rope(face(np.array([[-50.5, 353.2], [-44, 349.6], [-37, 344.9], [-30.3, 340]]), .5), taper(1.15, .5), INK, seg=6); out['browL'] = k.done(*seat(face, -40, 347))
    k = Clay(f'{name}_mouth', PX, CLEAR); k.rope(face(curve([(-15.6, 279.4), (-3, 286), (0, 287), (3, 286), (15.8, 279.4)], 21, 2), .7), taper(1.7, .7), INK, seg=7); out['mouth'] = k.done(AT)
    k = Clay(f'{name}_smile', PX, CLEAR); k.rope(face(curve([(-15, 288.5), (-12.5, 283.5), (-7, 280.6), (-2, 283), (0, 287.4), (2, 283), (7, 280.6), (12.5, 283.5), (15, 288.5)], 33, 1), .7), taper(1.7, .7), INK, seg=7); out['smile'] = k.done(AT)
    ks, kj = (Clay(f'{name}_{p}', PX, CLEAR) for p in ('shut', 'joy'))
    for s, _ in SIDES:
        ks.rope(face(arc(s * 75, 318, 38, -12.5, 21, deg=s * 5), 1.2), taper(2.6, .5), INK, seg=8); kj.rope(face(arc(s * 75, 304, 34, 21, 21, p=2.1), 1.2), taper(3.0, .55), INK, seg=8)
    out['shut'], out['joy'] = ks.done(AT), kj.done(AT)

    # ── 몸: 아래로 퍼지는 스웨터에 살구빛 줄 하나, 엉덩이에서 뒤로 뻗어 끝이 말린 꼬리
    B = rows([60, 74, 100, 120, 140, 160, 180, 200, 220, 238], [86, 87, 79, 73, 68, 63.5, 59, 54.5, 49, 42], [91, 92, 93, 91, 87, 82, 76, 68, 57, 46], [85, 86, 80, 75, 70, 65, 60, 55, 49, 42])
    k = Clay(f'{name}_body', PX, PLUM); zs = [92, 108, 125.3, 138, 151, 164.3, 180, 198, 214, 228, 238]; g = 26 if far else 52; wool = lambda P, N: mixc(mixc(LAV_LOW, LAV, step(60, 130, P[:, 2])), LAV_LOW * .8, step(188, 234, P[:, 2])); R = cloak(B, 65, zs, 13, n=g, cy=-4); c0 = len(R) - len(zs); k.skin(R, [wool, STRIPE, wool], cuts=(c0 + 2, c0 + 5))
    p = curve([(1, 70, 95), (2, 100, 64), (2, 134, 41), (3, 170, 27), (3, 211, 20), (2, 254, 28), (1, 284, 50), (1, 297, 80), (3, 281, 107), (3, 254, 117), (3, 227, 110), (2, 214, 95)], 22 if far else 52, 3); p, nn, r = tips(p, np.tile([1., 0, 0], (len(p), 1)), 14.5, False, True); r[:-5] = np.interp(np.linspace(0, 1, len(r) - 5), [0, .1, .6, 1], [17.5, 17, 17, 14.5]); k.rope(p, r, lambda Q, N: mixc(FUR_LOW, FUR, step(10, 90, Q[:, 2]) * .7 + .15), seg=9 if far else 18, side=nn, shade=DUSK)
    out['body'] = k.done()

    # ── 팔: 넓은 종 모양 소매, 끝에 살짝 나온 크림색 발
    SL = rows([66, 84, 96, 108, 120, 144, 168, 192, 210, 222, 234], [126, 131, 134.5, 135.8, 134.5, 124, 110.5, 94, 79.5, 70, 58], [70, 68, 67, 65, 62, 57, 52, 47, 43, 42, 41], [43, 46, 47, 47, 46, 40, 34.5, 29, 25, 21, 16])
    for s, nm in SIDES:
        def sleeve(P): o, i, h = SL(P[:, 2]); return round_box(loft(P * [s, 1, 1], (o + i) / 2, -11, (o - i) / 2, h, p=2.3), np.abs(P[:, 2] - 153) - 74, 14)
        def slit(P): return bone(P, (s * 97, -46, 79), (s * 97, -36, 62), 1.0, 1.9)
        def paw(P): return carve(lump(P, (s * 103.5, -14, 81), (16.6, 31, 18), p=2.5, pz=2.3), slit(P), 3)
        k = Clay(f'{name}_arm{nm}', PX, PLUM); k.solid(sleeve, (min(s * 34, s * 142), -64, 74), (max(s * 34, s * 142), 42, 232), fine(4.4), wool, n(2600)); k.solid(paw, (s * 103.5 - 22, -50, 58), (s * 103.5 + 22, 22, 104), fine(2.8), lambda P, N: mixc(CREAM, CREAM_LOW, step(2, -1, slit(P)) * .8), n(1200), hide=sleeve, deep=4, shade=DUSK); out['arm' + nm] = k.done((s * 57, -8, 212))

    # ── 다리: 짧고 곧은 기둥, 발끝이 살짝 나와 있다
    for s, nm in SIDES:
        c = (s * 33.6, -7); k = Clay(f'{name}_foot{nm}', PX, DUSK); leg(k, lambda P: melt(tube(P, c, 32.4, 0, 120, 9), lump(P, (c[0], c[1] - 7, 12), (32, 29.5, 12), up=17, back=20, p=2.2, pz=2.6), 9), c, 92, lambda P, N: mixc(CREAM_LOW, CREAM, step(80, 30, P[:, 2])), far); o = out['foot' + nm] = k.done((*c, 74)); o['ao'] = .6
    return out
