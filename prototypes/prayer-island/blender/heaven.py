# 멀리 보이는 하늘 마을: 구름 위로 층층이 올라가는 흰 마을을 만들고 투명 배경으로 찍는다
# 색은 흰색 한 가지 분위기: 벽 · 지붕 · 꽃까지 희고, 모양은 연보라 그늘로 읽히게. 금색은 십자가 · 종 · 가는 띠에만
#   blender -b --factory-startup --python heaven.py -- <결과.png> <day|eve> <가로 픽셀> <샘플 수> <town|islets> [eevee]
import bpy, bmesh, sys, os, math, random, time
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.environ.get('KIT', os.path.dirname(os.path.abspath(__file__))))
from kit import Kit, hexc, mix, smooth
a = sys.argv[sys.argv.index('--') + 1:]; OUT, MODE, RX, SPP = a[0], a[1], int(a[2]), int(a[3]); FAST = 'eevee' in a; T0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; rnd = random.Random(11)
WALL, TRIM = ('#FFFEFC', '#F5F1F7'), ('#FFFFFF', '#F8F5F9')
# 지붕: 모두 흰색이지만 눈 · 진주 · 상아 · 옅은 하늘 · 옅은 보라로 아주 조금씩 다르게 (벽과 겹쳐도 지붕이 보이게 벽보다 한 톤 아래)
ROOF = dict(snow=('#FDFCFF', '#E9E9F6'), pearl=('#FFFCF8', '#F1EBEC'), ivory=('#FFFBF2', '#F4EBDD'), mist=('#F8FBFF', '#DFE8F6'), lilac=('#FBF9FE', '#E7E2F3'))
GOLD = ('#FBE3AE', '#EFC582')
GLASS = ('#DCE5F7', '#BECBEA')
BLOOM, LEAF = ('#FFFFFF', '#F1E8F0'), ('#EAF3E4', '#C3D8BE')   # 흰 꽃 · 아주 옅은 잎
K = {n: Kit(n) for n in ('wall', 'roof', 'gold', 'glass', 'leaf', 'water', 'lawn', 'lamp')}
PART = next((v for v in a if v in ('town', 'islets')), 'town')
def G(M):
    for k in K.values(): k.G = M
def loc(x, y, z, yaw=0, s=1.0): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Scale(s, 4)
def arch(w, h, n=10): r = w / 2; return [(-r, 0)] + [(-r * math.cos(math.pi * i / n), h - r + r * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(r, 0)]
def window(x, y, z, w, h, frame=.016):
    o = arch(w, h); K['glass'].prism([(p + x, q + z) for p, q in o], y - .006, y + .03, GLASS)
    K['wall'].tube([(p + x, y - .008, q + z) for p, q in o[1:-1]], frame, TRIM, seg=6); K['wall'].box((x, y - .016, z - .012), (w + .07, .05, .03), TRIM, bevel=.008, seg=1)
WALLS = [('#FFFEFC', '#F4F0F7'), ('#FFFDF8', '#F5EFEF'), ('#FFFCFB', '#F5EEF3'), ('#FCFDFF', '#EDEFF8')]
def lamp(x, y, z, r=.075): K['lamp'].ball((x, y, z), (r, r, r * 1.08), ('#FFFAEC', '#FFEBC2'), seg=14, ring=10)
def pearl(x, y, z, r): K['gold'].ball((x, y, z + r * .8), (r,) * 3, GOLD, seg=14, ring=9)
def dome(x, y, z, r, c, tall=.92, drum=.10, tip=True, ribs=0):
    K['wall'].lathe([(r * 1.00, 0), (r * 1.00, drum), (r * 1.13, drum + .02), (r * 1.15, drum + .055), (r * 1.10, drum + .085), (r * .9, drum + .09)], TRIM, loc=(x, y, z), seg=32)
    top = drum + .07 + r * 1.04 * tall; pr = [(r * 1.04 * math.cos(t), drum + .07 + r * 1.04 * tall * math.sin(t)) for t in [i / 11 * math.pi / 2 for i in range(11)]] + [(0, top)]
    K['roof'].lathe(pr, ROOF[c], loc=(x, y, z), seg=48)
    K['gold'].tube([(x + r * 1.065 * math.cos(t), y + r * 1.065 * math.sin(t), z + drum + .10) for t in [i / 40 * math.tau for i in range(41)]], .010 + r * .012, GOLD, seg=6)
    for j in range(ribs): a = (j + .5) / ribs * math.tau; K['gold'].tube([(x + math.cos(a) * p * 1.006, y + math.sin(a) * p * 1.006, z + q + .004) for p, q in pr[1:-1]], .012, GOLD, seg=5)
    if tip: pearl(x, y, z + top, .030 + r * .07)
def bell_roof(x, y, z, r, h, c):   # 종 모양으로 살짝 휜 지붕
    K['roof'].lathe([(r * 1.0, -.035), (r * 1.12, -.03), (r * 1.16, .01), (r * 1.09, .05), (r * .93, h * .20), (r * .80, h * .42), (r * .62, h * .66), (r * .38, h * .86), (r * .16, h * .97), (0, h)], ROOF[c], loc=(x, y, z), seg=32); pearl(x, y, z + h - .02, .045)
def flowers(x, y, z, w):   # 창 아래 꽃
    for i in range(5): K['leaf'].ball((x + (i / 4 - .5) * w, y - .035, z + rnd.uniform(-.01, .012)), (w * .15, .05, w * .13), BLOOM if i % 2 else LEAF, seg=9, ring=6)
def house(w, d, h, roof, c, wins=1, rows=1, door=False, wall=0, box=True):
    W = WALLS[wall]; K['wall'].box((0, 0, h / 2 - .3), (w, d, h + .6), W, bevel=.075, seg=3); K['wall'].box((0, 0, h + .015), (w + .10, d + .10, .085), TRIM, bevel=.035, seg=2); top = h + .055
    if roof == 'dome': dome(0, 0, top - .02, min(w, d) * .42, c)
    elif roof == 'barrel':
        o = [(-(w * .5 + .035) * math.cos(math.pi * i / 16), (w * .42) * math.sin(math.pi * i / 16)) for i in range(17)]; K['roof'].prism(o, -d / 2 - .045, d / 2 + .045, ROOF[c], bevel=.03, loc=(0, 0, top - .01))
        K['wall'].prism([(p * .80, q * .80) for p, q in o], -d / 2 - .058, -d / 2 - .01, W, bevel=.008, loc=(0, 0, top - .005)); K['glass'].ball((0, -d / 2 - .058, top + w * .15), (w * .085, .012, w * .085), GLASS, seg=18, ring=8); K['wall'].tube([(w * .098 * math.cos(t), -d / 2 - .062, top + w * .15 + w * .098 * math.sin(t)) for t in [i / 16 * math.tau for i in range(17)]], .013, TRIM, seg=6)
    elif roof == 'gable':
        e = w * .5 + .075; hh = w * .54; cv = lambda t: (e * (1 - t) * (1 - .12 * math.sin(math.pi * t)), hh * t); up = [cv(i / 8) for i in range(9)]
        o = [(-x, z) for x, z in up[:-1]] + [(-.05, hh * .985), (0, hh), (.05, hh * .985)] + [(x, z) for x, z in reversed(up[:-1])]
        K['roof'].prism(o, -d / 2 - .06, d / 2 + .06, ROOF[c], bevel=.03, loc=(0, 0, top - .01)); K['wall'].prism([(p * .78, q * .78) for p, q in o], -d / 2 - .072, -d / 2 - .02, W, bevel=.008, loc=(0, 0, top - .002)); K['glass'].ball((0, -d / 2 - .072, top + hh * .30), (w * .085, .012, w * .085), GLASS, seg=18, ring=8); K['wall'].tube([(w * .098 * math.cos(t), -d / 2 - .076, top + hh * .30 + w * .098 * math.sin(t)) for t in [i / 16 * math.tau for i in range(17)]], .013, TRIM, seg=6)
    else:   # 옥상 정원
        for s in (-1, 1): K['wall'].box((s * (w / 2 + .01), 0, top + .06), (.07, d + .10, .14), TRIM, bevel=.028); K['wall'].box((0, s * (d / 2 + .01), top + .06), (w + .10, .07, .14), TRIM, bevel=.028)
        tree(w * .20, 0, top, .46, 'blush'); bush(-w * .22, -d * .15, top, .17); flowers(0, -d / 2 - .02, top + .11, w * .72)
    ww, hw = min(.21, w * .24), .36
    for r in range(rows):
        z = h - .54 - r * .56
        if z < .08: continue
        for i in range(wins):
            x = (i - (wins - 1) / 2) * w / (wins + .10)
            if door and r == rows - 1 and wins == 1: continue
            window(x, -d / 2, z, ww, hw, .021)
            if box and rnd.random() < .6: flowers(x, -d / 2 - .02, z - .015, ww + .05)
    if door: window(0, -d / 2, 0, .30, .52, .028)
    M = K['wall'].G   # 옆 창
    for s in (-1, 1): G(M @ Matrix.Rotation(s * math.pi / 2, 4, 'Z')); window(0, -w / 2, max(.10, h - .54), ww, hw, .021)
    G(M)
def belfry(w, h, c, rows=1):   # 네모난 종탑: 위에는 사방으로 트인 아치와 종
    K['wall'].box((0, 0, h / 2 - .3), (w, w, h + .6), WALLS[0], bevel=.06, seg=3, taper=.94); K['wall'].box((0, 0, h + .02), (w + .10, w + .10, .09), TRIM, bevel=.035, seg=2)
    for q in range(rows): window(0, -w / 2 + .012, h - .62 - q * .62, w * .34, .38, .021)
    bw, bh = w * .92, w * 1.02; K['wall'].box((0, 0, h + .10), (bw, bw, .08), TRIM, bevel=.02)
    for sx in (-1, 1):
        for sy in (-1, 1): K['wall'].box((sx * (bw / 2 - .05), sy * (bw / 2 - .05), h + .10 + bh / 2), (.11, .11, bh), WALLS[0], bevel=.03)
    M = K['wall'].G
    for q in range(4): G(M @ Matrix.Rotation(q * math.pi / 2, 4, 'Z')); r0 = bw / 2 - .09; K['wall'].tube([(-r0 * math.cos(math.pi * i / 14), -bw / 2 + .05, h + .10 + bh - r0 * .98 + r0 * math.sin(math.pi * i / 14)) for i in range(15)], .05, TRIM, seg=8)
    G(M); K['gold'].lathe([(.0, .30), (.05, .29), (.075, .20), (.10, .06), (.135, 0), (.11, -.01), (0, .02)], GOLD, loc=(0, 0, h + .10 + bh * .34), seg=20)
    K['wall'].box((0, 0, h + .13 + bh), (w + .06, w + .06, .10), TRIM, bevel=.035); bell_roof(0, 0, h + .18 + bh, w * .60, w * .84, c)
def tree(x, y, z, s, kind='leaf'):
    c = dict(leaf=('#F0F6EA', '#CDDEC7'), silver=('#EFF6F3', '#C9DCD6'), blush=('#FFFBFA', '#F4E4E7'), white=('#FFFFFF', '#EFE8F2'))[kind]; K['leaf'].lathe([(s * .10, 0), (s * .07, s * .55)], ('#E9DED4', '#D3C5BA'), loc=(x, y, z), seg=8)
    K['leaf'].ball((x, y, z + s * .88), (s * .42, s * .40, s * .40), c, seg=16, ring=11)
    for i in range(6): t = i / 6 * math.tau + s * 7; K['leaf'].ball((x + math.cos(t) * s * .31, y + math.sin(t) * s * .29, z + s * (.72 + .05 * (i % 2))), (s * rnd.uniform(.27, .32),) * 3, c, seg=13, ring=9)
def bush(x, y, z, s, kind='leaf'):
    c = dict(leaf=LEAF, blush=('#FFFBFA', '#F3E1E6'))[kind]
    for i in range(4): t = i * 2.1; K['leaf'].ball((x + math.cos(t) * s * .5, y + math.sin(t) * s * .4, z + s * .25), (s * .46, s * .46, s * .42), c, seg=12, ring=8)

def town():
    # ── 언덕: 네 층 ──
    SY = .74; TIER = [(5.10, .85), (3.86, 1.92), (2.64, 3.02), (1.36, 4.14)]; NT = len(TIER)
    front = lambda i, x=0: -math.sqrt(max(0, 1 - (x / TIER[i][0]) ** 2)) * TIER[i][0] * SY
    MID = [1.36, 1.14, .92, .60]   # 가운데(강과 계단)가 차지하는 반너비
    for i, (R, z) in enumerate(TIER):
        z0 = -2.4 if i == 0 else TIER[i - 1][1] - .3
        K['wall'].lathe([(R * 1.012, z0), (R, z - .20), (R + .06, z - .16), (R + .075, z - .09), (R + .05, z - .02), (R + .01, z)], WALL, seg=120, scale=(1, SY, 1)); K['lawn'].lathe([(R + .01, z), (R * .5, z + .02), (0, z + .02)], ('#F6F9F2', '#E8F0E2'), seg=90, scale=(1, SY, 1))
        n = int(R * 11); arc = math.radians(196)   # 난간
        for j in range(n):
            t = -math.pi / 2 + (j / (n - 1) - .5) * arc; x, y = math.cos(t) * R, math.sin(t) * R * SY
            if abs(x) > MID[i]: K['wall'].lathe([(.024, 0), (.038, .055), (.024, .15)], TRIM, loc=(x, y, z), seg=9)
        pts = [(math.cos(-math.pi / 2 + (j / 100 - .5) * arc) * R, math.sin(-math.pi / 2 + (j / 100 - .5) * arc) * R * SY, z + .17) for j in range(101)]
        for s in (-1, 1): K['wall'].tube([p for p in pts if p[0] * s > MID[i] - .02], .036, TRIM, seg=7)
    # 아래층 벽: 아치 회랑 / 가운데 층 벽: 늘어진 꽃넝쿨
    R = TIER[0][0]; nb = 13
    for j in range(nb):
        th = (j - (nb - 1) / 2) * math.radians(12.6); x, y = math.sin(th) * R, -math.cos(th) * R * SY
        if abs(x) < 1.5: continue
        G(loc(x, y - .02, 0, math.atan2(math.sin(th) * SY, math.cos(th)))); w = .62; K['glass'].prism(arch(w, .92, 14), -.035, .02, ('#EFF1FB', '#D6DCF1'), loc=(0, 0, -.36)); K['wall'].tube([(p, -.045, q - .36) for p, q in arch(w, .92, 14)], .046, TRIM, seg=8)
    G(Matrix.Identity(4))
    for i in range(NT - 1):
        R, z = TIER[i]
        for j in range(int(R * 7)):
            t = -math.pi / 2 + rnd.uniform(-.5, .5) * math.radians(176); x, y = math.cos(t) * (R + .06), math.sin(t) * (R + .06) * SY
            if abs(x) < MID[i] + .25: continue
            for q in range(rnd.randint(2, 5)): K['leaf'].ball((x + rnd.uniform(-.06, .06), y - .02, z - .02 - q * .085), (.075 - q * .008,) * 3, BLOOM if rnd.random() < .5 else LEAF, seg=9, ring=6)

    # ── 가운데: 생명수 강이 층마다 폭포로 내려오고 양옆으로 계단이 오른다 ──
    RW = [.66, .54, .42, .28]; SW = [.52, .46, .40, .26]
    for i in range(NT):
        z = TIER[i][1]; low = TIER[i - 1][1] if i else -1.75; y = front(i); rw = RW[i]; sw = SW[i]; back = front(i + 1) if i < NT - 1 else -.45
        # 물길 (층 위의 얕은 강)
        K['water'].prism([(-rw, 0), (rw, 0), (rw, .05), (-rw, .05)], y - .02, back + .05, ('#E9F7FF', '#BFE4FA'), loc=(0, 0, z + .005))
        for s in (-1, 1): K['wall'].box((s * (rw + .05), (y + back) / 2, z + .05), (.10, abs(back - y) + .10, .16), TRIM, bevel=.035)
        # 폭포: 물 이랑이 부드럽게 휘어 떨어진다
        n = 21
        for q in range(n):
            x = (q / (n - 1) - .5) * 2 * rw * .95; bow = .12 + .05 * math.cos((q / (n - 1) - .5) * math.pi) + rnd.uniform(-.012, .012); r0 = rw * 2 / n * rnd.uniform(.80, 1.05); c = rnd.random()
            path = [(x, y + .22, z + .02), (x, y + .02, z + .035), (x, y - bow * .55, z - .035), (x, y - bow * .92, z - .20), (x, y - bow, (z + low) / 2), (x, y - bow * 1.02, low + .02)]
            K['water'].tube(path, lambda t, r0=r0: r0 * (1 + .18 * t), ('#FFFFFF', '#E9F6FE') if c < .42 else ('#F2FAFF', '#C6E6FA') if c < .78 else ('#DDF1FD', '#A9D8F5'), seg=9)
        if i:
            for q in range(13): t = (q / 12 - .5) * 2; K['water'].ball((t * rw * 1.12, y - .20 - .10 * math.cos(t * 1.5) + rnd.uniform(-.03, .03), low + .07), (rnd.uniform(.085, .13),) * 3, ('#FFFFFF', '#F0F8FF'), seg=11, ring=8)
        # 계단
        ns = 9 if i else 12; dep = .80 if i else 1.0; lo2 = low if i else z - 1.5
        for s in (-1, 1):
            cx = s * (rw + .10 + sw / 2)
            for q in range(ns):
                t = q / ns; h = (z - lo2) * (1 - t); yy = y - dep * (q + .5) / ns
                K['wall'].box((cx, yy, lo2 + h / 2 - .2), (sw, dep / ns + .004, h + .4), ('#FFFFFF', '#FBF9FC') if q % 2 else ('#EDEDF8', '#E0E1F1'), bevel=.012, seg=1)
            for e in (-1, 1): K['wall'].tube([(cx + e * (sw / 2 + .02), y + .05 - dep * t, z + .10 - (z - lo2) * t) for t in [k / 10 for k in range(11)]], .042, TRIM, seg=8)
            for e in (-1, 1): px = cx + e * (sw / 2 + .02); K['wall'].box((px, y - dep - .02, lo2 + .10), (.11, .11, .34), TRIM, bevel=.025); lamp(px, y - dep - .02, lo2 + .33)

    # ── 집들 ──
    def ring(i, items):
        """i층 위에 집을 놓는다. items = [(각도, 만들기 함수, 안쪽으로 들어온 만큼, 크기)]"""
        R, z = TIER[i]
        for deg, fn, inn, sc_ in items: th = math.radians(deg); x, y = math.sin(th) * (R - inn), -math.cos(th) * (R - inn) * SY; G(loc(x, y, z, math.atan2(math.sin(th) * SY, math.cos(th)) * .80, sc_)); fn()
        G(Matrix.Identity(4))
    H = lambda *p, **q: (lambda: house(*p, **q)); B = lambda *p, **q: (lambda: belfry(*p, **q))
    ring(0, [(-79, H(.94, .8, .80, 'barrel', 'mist', wall=3), .62, 1.0), (-60, H(1.00, .8, 1.02, 'gable', 'pearl', door=True, wall=1), .62, 1.0), (-42.5, H(.90, .8, .86, 'dome', 'lilac', wall=0), .60, 1.0), (-26.5, H(.86, .76, 1.10, 'flat', 'pearl', wall=2), .60, .96),
             (26.5, H(.92, .78, .84, 'barrel', 'ivory', wall=1), .60, 1.0), (43, B(.62, 1.45, 'snow'), .56, 1.0), (59, H(.98, .8, .90, 'gable', 'mist', door=True, wall=0), .62, 1.0), (78, H(.92, .8, .84, 'dome', 'pearl', wall=2), .62, 1.0)])
    ring(1, [(-77, H(.84, .7, .92, 'dome', 'ivory', wall=0), .55, 1.0), (-54, B(.58, 1.60, 'mist'), .52, 1.0), (-32, H(.90, .72, .88, 'gable', 'ivory', wall=1), .56, 1.0),
             (32, H(.88, .72, .98, 'dome', 'mist', wall=3), .56, 1.0), (54, H(.88, .7, .92, 'barrel', 'lilac', wall=0), .55, 1.0), (77, H(.82, .7, .90, 'gable', 'pearl', wall=2), .52, 1.0)])
    ring(2, [(-70, H(.74, .62, .94, 'gable', 'lilac', wall=2), .46, 1.0), (-36, H(.76, .62, .84, 'dome', 'pearl', wall=0), .48, 1.0), (38, H(.76, .62, .86, 'barrel', 'pearl', wall=1), .48, 1.0), (72, B(.50, 1.30, 'snow'), .42, 1.0)])
    # 꼭대기: 사방이 트인 둥근 정자와 십자가. 여기서 강이 시작된다
    G(loc(0, .16, TIER[3][1]))
    K['wall'].lathe([(.86, 0), (.86, .07), (.78, .08), (.78, .15), (.70, .16), (.70, .23), (0, .23)], TRIM, seg=56)
    for i in range(8): t = (i + .5) / 8 * math.tau; K['wall'].lathe([(.085, 0), (.062, .07), (.056, .86), (.082, .94)], TRIM, loc=(math.cos(t) * .58, math.sin(t) * .58, .22), seg=18)
    dome(0, 0, 1.13, .64, 'pearl', tall=.98, drum=.13, tip=False, ribs=12)
    K['gold'].box((0, 0, 2.31), (.066, .066, .62), GOLD, bevel=.018); K['gold'].box((0, 0, 2.41), (.35, .058, .070), GOLD, bevel=.018)
    # 열린 문: 아래층 가운데, 진주와 장미를 두른 아치
    G(loc(0, front(0) - 1.02, TIER[0][1] - 1.5)); gw = 1.40
    for s in (-1, 1):
        K['wall'].box((s * gw, 0, .95), (.30, .30, 1.95), WALL, bevel=.05, seg=3); K['wall'].box((s * gw, 0, 1.95), (.42, .40, .12), TRIM, bevel=.04); K['wall'].box((s * gw, 0, .10), (.42, .40, .18), TRIM, bevel=.04); K['wall'].tube([(s * gw, -.15, 1.62), (s * gw, -.27, 1.66), (s * gw, -.30, 1.60)], .016, GOLD, seg=6); lamp(s * gw, -.30, 1.50, .085)
    o = [(-gw * math.cos(math.pi * i / 32), 2.0 + gw * .86 * math.sin(math.pi * i / 32)) for i in range(33)]; K['wall'].tube([(p, 0, q) for p, q in o], .135, WALL, seg=16)
    for i in range(17): t = math.pi * i / 16; K['gold'].ball((-gw * math.cos(t), -.135, 2.0 + gw * .86 * math.sin(t)), (.052,) * 3, ('#FFFDF6', '#FBE9D3'), seg=12, ring=8)
    for i in range(30): t = math.pi * i / 29; q = rnd.uniform(.12, .19); K['leaf'].ball((-(gw + q) * math.cos(t), rnd.uniform(-.09, .02), 2.0 + (gw * .86 + q) * math.sin(t)), (rnd.uniform(.085, .125),) * 3, LEAF if i % 3 == 1 else BLOOM, seg=11, ring=8)
    G(Matrix.Identity(4))
    # 나무와 덤불: 강 양옆에는 나란히 선 나무
    for i, (R, z) in enumerate(TIER[:3]):
        for s in (-1, 1): x = s * (MID[i] + .22); tree(x, front(i, x) + .26, z, .62 - .07 * i, 'white' if i % 2 else 'blush')
        for deg in {0: (-88, -69.5, -51, -34.5, 34.5, 51, 68.5, 88), 1: (-66, -43, 43, 66), 2: (-54, 55)}[i]:
            th = math.radians(deg); q = R - .24; x, y = math.sin(th) * q, -math.cos(th) * q * SY
            if rnd.random() < .7: tree(x, y, z, rnd.uniform(.46, .60) * (1 - .06 * i), rnd.choice(('leaf', 'silver', 'blush')))
            else: bush(x, y, z, rnd.uniform(.26, .32), rnd.choice(('leaf', 'blush')))
    R, z = TIER[3]
    for deg, sz, kd in ((-52, .24, 'blush'), (-74, .20, 'leaf'), (52, .20, 'leaf'), (73, .24, 'blush')): th = math.radians(deg); bush(math.sin(th) * (R - .16), -math.cos(th) * (R - .16) * SY, z, sz, kd)
    for x, y, sz, kd in ((-1.02, .42, .62, 'white'), (1.04, .40, .56, 'blush')): tree(x, y, z, sz, kd)

# 곁에 떠 있는 작은 섬 둘
def islet(x, y, z, s, kind):
    G(loc(x, y, z, 0, s)); K['wall'].lathe([(0, -.98), (.20, -.92), (.46, -.70), (.80, -.42), (1.0, -.18), (1.05, -.06), (1.0, 0)], ('#FDFBFD', '#DAD6EA'), seg=32, wob=lambda a, h: 1 + .05 * math.sin(3 * a + 5 * h) + .03 * math.sin(7 * a)); K['lawn'].lathe([(1.05, -.06), (1.02, .03), (.6, .07), (0, .08)], ('#F6F9F2', '#E3EDDC'), seg=32)
    M = loc(x, y, z, 0, s)
    if kind == 'dome':
        for i in range(6): t = (i + .5) / 6 * math.tau; K['wall'].lathe([(.06, 0), (.045, .05), (.045, .60), (.06, .66)], TRIM, loc=(math.cos(t) * .38 - .12, math.sin(t) * .38, .07), seg=12)
        dome(-.12, 0, .72, .43, 'mist', drum=.08)
    else: G(M @ loc(-.16, .1, .06)); house(.86, .7, .74, 'gable', 'pearl', wall=1); G(M)
    tree(.62, -.1, .06, .74, 'blush'); bush(-.66, -.35, .05, .30); bush(.22, -.66, .05, .26, 'blush'); G(Matrix.Identity(4))
if PART == 'town': town()
else: islet(-6.70, -.6, 2.70, .80, 'dome'); islet(6.60, -.2, 3.75, .70, 'house')

# ── 재질 ──
def material(n):
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; mu = nt.nodes.new('ShaderNodeMixRGB'); mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; mu.inputs[2].default_value = (.88, .88, .893, 1); nt.links.new(v.outputs['Color'], mu.inputs[1]); nt.links.new(mu.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = dict(gold=.38, glass=.25, water=.22).get(n, .62); b.inputs['Specular'].default_value = dict(gold=.55, glass=.5, water=.5).get(n, .22)
    glow = dict(day=dict(lamp=.35, water=.10), eve=dict(lamp=1.5, glass=.62, water=.10))[MODE].get(n, 0)
    if glow: b.inputs['Emission Strength'].default_value = glow; b.inputs['Emission'].default_value = (*[c ** 2.2 for c in hexc('#FFBE66' if n in ('glass', 'lamp') else '#CFE8FF')], 1)
    return m
obs = []
for n, k in K.items():
    if not k.bm.faces: continue
    o = k.done(auto=42); o.data.materials.append(material(n)); obs.append(o)
print('TRIS', sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons), round(time.time() - T0, 1), 's')

# ── 카메라와 빛 ──
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; look = Vector((0, 0, 2.55)); cam.location = Vector((0, -34, 7.6)); cam.rotation_euler = (look - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 78; cam.data.clip_end = 200
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun); sun.rotation_euler = Vector((.62, .74, -1)).to_track_quat('-Z', 'Y').to_euler(); sun.data.angle = math.radians(7)
w = bpy.data.worlds.new('w'); w.use_nodes = True; sc.world = w; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; cr = nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs['Z'], mr.inputs[0]); nt.links.new(mr.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], bg.inputs[0]); e = cr.color_ramp.elements
if MODE == 'day': sun.data.energy = 2.4; sun.data.color = (1, .955, .885); bg.inputs[1].default_value = .75; cols = [(0, (.90, .91, 1)), (.45, (.93, .94, 1)), (.60, (.76, .85, 1)), (1, (.52, .71, 1))]
else: sun.data.energy = 1.62; sun.data.color = (1, .83, .77); bg.inputs[1].default_value = .90; cols = [(0, (.80, .76, .99)), (.47, (1, .84, .88)), (.60, (.76, .74, .99)), (1, (.50, .56, .94))]
e[0].position, e[0].color = cols[0][0], (*cols[0][1], 1); e[1].position, e[1].color = cols[-1][0], (*cols[-1][1], 1)
for q, c in cols[1:-1]: n = e.new(q); n.color = (*c, 1)
if MODE == 'eve' and PART == 'town':   # 정자 안과 문 아래의 따뜻한 빛
    for p, pw, rr in (((0, .16, 4.99), 17, .22), ((0, -4.9, 1.2), 11, .3), ((0, -3.2, 2.7), 7, .3)): l = bpy.data.lights.new('l', 'POINT'); l.energy = pw; l.color = (1, .74, .42); l.shadow_soft_size = rr; o = bpy.data.objects.new('l', l); o.location = p; sc.collection.objects.link(o)
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.resolution_x = RX; sc.render.resolution_y = int(RX * .62); cam.data.shift_y = 0
if FAST: sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.use_gtao = True; sc.eevee.gtao_distance = .5; sc.eevee.taa_render_samples = SPP; sc.eevee.use_soft_shadows = True; sc.eevee.shadow_cascade_size = '4096'
else:
    sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences if 'cycles' in bpy.context.preferences.addons else None
    try:
        pr.compute_device_type = 'CUDA'; pr.get_devices()
        for d in pr.devices: d.use = d.type == 'CUDA'
        sc.cycles.device = 'GPU'
    except Exception as e: print('CPU', e)
    c = sc.cycles; c.samples = SPP; c.use_denoising = True; c.max_bounces = 6; c.diffuse_bounces = 3; c.volume_bounces = 4; c.volume_step_rate = 2.0; c.volume_max_steps = 128; c.use_adaptive_sampling = True
sc.render.filepath = OUT; t = time.time(); bpy.ops.render.render(write_still=True); print('TIME', round(time.time() - t, 1), 'total', round(time.time() - T0, 1))
