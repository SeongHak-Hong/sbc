# 나무 · 덤불 · 풀꽃: 잎을 한 장씩 겹쳐 쌓는다 (크기는 Tiny Treats 의 나무와 같게 맞췄다)
#   점마다 자리 · 결 · 색을 직접 적어 glb.py 의 CACHE 에 넣는다. 결은 잎 한 장이 아니라 덩어리를 따라가서 빛이 부드럽다
import math, random
from types import SimpleNamespace
import numpy as np
from mathutils import Vector as V, Matrix
from kit import IDS, hexc, mix, smooth
from glb import CACHE

RAD = math.radians
SH = dict(leaf=(.40, .62, .56), pine=(.36, .60, .60), bark=(.68, .54, .56), pink=(.93, .60, .69), blue=(.66, .62, .86), white=(.95, .84, .84))   # 그늘 빛깔: 잿빛 대신 제 빛깔이 돌게
def turn(v, n, deg): return Matrix.Rotation(RAD(deg), 3, n) @ v
def around(n): t = n.orthogonal().normalized(); return t, n.cross(t).normalized()

class Mass:
    """세모 모음 하나 = 소품 하나"""
    def __init__(s): s.P, s.N, s.C, s.I, s.S, s.T = [], [], [], [], [], []
    def v(s, p, n, c, pid, sh): s.P.append(tuple(p)); s.N.append(tuple(n)); s.C.append(tuple(c)); s.I.append(IDS[pid]); s.S.append(SH[sh]); return len(s.P) - 1
    def t(s, *f): s.T.append(f)
    def done(s, name):
        P, N, C, I, S, T = np.array(s.P, np.float32), np.array(s.N, np.float32), np.array(s.C, np.float32), np.array(s.I, np.int32), np.array(s.S, np.float32), np.array(s.T, np.int32)
        N /= np.maximum(1e-6, np.linalg.norm(N, axis=1, keepdims=True)); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); bad = (g * N[T].sum(1)).sum(1) < 0; T[bad] = T[bad][:, [0, 2, 1]]      # 겉이 보는 쪽으로 면을 맞춘다
        CACHE[name] = (P, N, C, I, T, S, np.ones(len(T), bool)); return SimpleNamespace(name=name)

    # ── 잎 한 장 (세모 여섯) ──
    def blade(s, p, d, n, l, w, cols, lift=24, fold=.26, droop=.12, ball=None, soft=.72, pid='leaf', sh='leaf', full=.40):
        """p 뿌리, d 뻗는 쪽(겉면을 따라), n 겉이 보는 쪽, lift 겉면에서 들린 각, ball 덩어리 가운데, soft 덩어리의 결을 따르는 정도, full 가장 넓은 자리"""
        r = d.cross(n).normalized(); a = RAD(lift); D = d * math.cos(a) + n * math.sin(a); U = n * math.cos(a) - d * math.sin(a); c0, c1, c2 = cols
        at = lambda u, x, h=0: p + D * l * u + r * x * w + U * (l * (.10 * math.sin(math.pi * u) - droop * u * u) + h * w)
        def put(u, x, h, c, side):
            q = at(u, x, h); m = (q - ball).normalized() if ball is not None else n; return s.v(q, m * soft + (U + r * side * fold * 1.6) * (1 - soft), c, pid, sh)
        o = put(0, 0, 0, c0, 0); L1, M, R1 = put(full, -1, fold, mix(c0, c1, .62), -1), put(full + .04, 0, 0, mix(c0, c1, .80), 0), put(full, 1, fold, mix(c0, c1, .62), 1); L2, R2 = put(.76, -.66, fold * .6, c1, -1), put(.76, .66, fold * .6, c1, 1); e = put(1, 0, 0, c2, 0)
        s.t(o, L1, M); s.t(o, M, R1); s.t(L1, L2, M); s.t(M, L2, R2); s.t(M, R2, R1); s.t(L2, e, R2)

    # ── 다섯 잎 꽃 (세모 열다섯) ──
    def flower(s, p, up, r, cols, rnd, eye=('#FFE59A', '#F2B95A'), n=5, cup=.30, sh='pink', ball=None):
        up = up.normalized(); t, _ = around(up); q = rnd.uniform(0, 360); c0, c1 = cols; m = up if ball is None else (up + (p - ball).normalized()).normalized()
        for j in range(n):
            d = turn(t, up, q + j * 360 / n); x = d.cross(up); w = math.tan(math.pi / n) * .80
            at = lambda u, v, h, c, k: s.v(p + d * r * u + x * r * v * w + up * r * cup * h, m + x * v * .22 + d * k, c, 'bloom', sh)
            a, L, R_, TL, TR = at(.10, 0, 0, c0, 0), at(.64, -.62, .5, mix(c0, c1, .72), 0), at(.64, .62, .5, mix(c0, c1, .72), 0), at(.97, -.34, .95, c1, .2), at(.97, .34, .95, c1, .2); s.t(a, L, R_); s.t(L, TL, TR); s.t(L, TR, R_)
        c = s.v(p + up * r * .26, up, hexc(eye[0]), 'none', 'white'); ring = [s.v(p + turn(t, up, q + 36 + i * 72) * r * .25 + up * r * .06, up + turn(t, up, q + 36 + i * 72) * .8, hexc(eye[1]), 'none', 'white') for i in range(5)]
        for i in range(5): s.t(c, ring[i], ring[(i + 1) % 5])

    # ── 덩어리 속 (잎 사이로 하늘이 비치지 않게) ──
    def core(s, puffs, i, col, q=.90, seg=11, ring=7, pid='leaf', sh='leaf'):
        c, r = puffs[i]; g = []
        for j in range(ring + 1):
            f = math.pi * j / ring; g.append([V((math.sin(f) * math.cos(a), math.sin(f) * math.sin(a), math.cos(f))) for a in [(k + .5 * (j % 2)) / seg * math.tau for k in range(seg)]])
        hid = lambda p: any((p - c2).length < r2 * q * .96 for k, (c2, r2) in enumerate(puffs) if k != i); idx = {}
        def at(j, k):
            k %= seg; k = 0 if j in (0, ring) else k;
            if (j, k) not in idx: n = g[j][k]; p = c + n * r * q; idx[j, k] = (s.v(p, n, col(p), pid, sh), hid(p))
            return idx[j, k]
        for j in range(ring):
            for k in range(seg):
                o = j % 2; A, B, C_, D = at(j, k), at(j, k + 1), at(j + 1, k), at(j + 1, k + 1)
                for tri in (((A, C_, D), (A, D, B)) if not o else ((A, C_, B), (B, C_, D))):
                    if len({x[0] for x in tri}) == 3 and not all(x[1] for x in tri): s.t(*(x[0] for x in tri))

    # ── 줄기 ──
    def pipe(s, pts, rad, seg, col, pid='none', sh='bark', groove=.0):
        P = [V(p) for p in pts]; n = len(P); rows = []; ax = None
        for i, p in enumerate(P):
            d = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized(); ax = (d.orthogonal() if ax is None else ax - d * ax.dot(d)).normalized(); b = d.cross(ax); r = rad[i]
            rows.append([s.v(p + (ax * math.cos(a) + b * math.sin(a)) * r * (1 + groove * (1 if k % 2 else -1)), ax * math.cos(a) + b * math.sin(a), mix(col(i / (n - 1)), (.45, .30, .24) if k % 2 == 0 else (1, .93, .84), .16 if groove else 0), pid, sh) for k, a in enumerate([k / seg * math.tau for k in range(seg)])])
        for a, b in zip(rows, rows[1:]):
            for k in range(seg): s.t(a[k], a[(k + 1) % seg], b[(k + 1) % seg]); s.t(a[k], b[(k + 1) % seg], b[k])

# ───────── 우듬지: 둥근 덩어리마다 잎을 기와처럼 위에서 아래로 겹친다 ─────────
def crown(m, puffs, rnd, l, w, dens, tone, base, *, zmin, lift=(16, 34), swing=34, pid='leaf', sh='leaf', skip=.0, full=.40, fold=.26, inside=.92):
    lo = min(c.z - r for c, r in puffs); hi = max(c.z + r for c, r in puffs); spots = []
    for i in range(len(puffs)): m.core(puffs, i, lambda p: mix(base[0], base[1], smooth((p.z - lo) / (hi - lo))), pid=pid, sh=sh)
    for i, (c, r) in enumerate(puffs):
        N = max(6, int(dens * 4 * math.pi * r * r)); ph = rnd.uniform(0, 6.283)
        for j in range(N):
            z = 1 - 2 * (j + .5) / N; a = j * 2.39996 + ph; q = math.sqrt(1 - z * z); n = V((q * math.cos(a), q * math.sin(a), z)); p = c + n * r * .93
            if p.z < zmin or rnd.random() < skip or any((p + n * r * .05 - c2).length < r2 * inside for k, (c2, r2) in enumerate(puffs) if k != i): continue
            d = V((0, 0, -1)) - n * -z
            if d.length < .22: d = around(n)[0]; d = turn(d, n, rnd.uniform(0, 360))
            d = turn(d.normalized(), n, rnd.uniform(-swing, swing)); g = rnd.uniform(.84, 1.16); t = max(0, min(1, (p.z - lo) / (hi - lo) + rnd.uniform(-.13, .13)))
            m.blade(p - d * l * .30, d, n, l * g, w * g * rnd.uniform(.92, 1.08), tone(t, rnd), rnd.uniform(*lift), fold=fold, ball=c, pid=pid, sh=sh, full=full); spots.append((p, n, c, r, i))
    return spots
def shades(root, low, top, tipup=.34):
    root, low, top = hexc(root), hexc(low), hexc(top)
    def tone(t, rnd): c = mix(low, top, smooth(t)); k = rnd.uniform(-.045, .045); c = (min(1, c[0] + k), min(1, c[1] + k * .35), max(0, c[2] - k * .4)); return mix(root, c, .30 * smooth(t)), c, mix(c, (1, 1, .86), tipup)
    return tone
BARK = lambda q: mix(hexc('#A9795C'), hexc('#CFA383'), q)
def trunk(m, h, r, rnd, lean=.06, arms=()):
    m.pipe([(0, 0, -.14), (0, 0, .03), (lean * .2, 0, .20), (lean * .7, .01, h * .45), (lean, 0, h)], [r * 1.75, r * 1.42, r * 1.06, r * .90, r * .78], 10, BARK, groove=.055)
    for a in range(4): t = RAD(a * 90 + 35 + rnd.uniform(-16, 16)); o = V((math.cos(t), math.sin(t), 0)); m.pipe([o * r * .7 + V((0, 0, .15)), o * r * 1.7 + V((0, 0, .03)), o * r * 2.5 + V((0, 0, -.07))], [r * .46, r * .34, r * .10], 6, BARK)      # 땅을 움켜쥔 뿌리
    for a, z, e, up in arms: t = RAD(a); o = V((math.cos(t), math.sin(t), 0)); m.pipe([V((lean * .7, 0, z)), V((lean * .7, 0, z)) + o * e * .5 + V((0, 0, up * .62)), V((lean * .7, 0, z)) + o * e + V((0, 0, up))], [r * .50, r * .42, r * .30], 7, BARK)
def puff(*a): return [(V(p[:3]), p[3]) for p in a]
P_TREE = puff((0, 0, 2.28, .98), (-.64, -.20, 1.88, .64), (.66, -.14, 1.94, .62), (.06, -.66, 1.82, .60), (-.10, .62, 1.98, .60), (.24, -.02, 2.88, .60), (-.40, .06, 2.70, .54))
P_LARGE = puff((0, 0, 3.02, 1.08), (-.72, -.16, 2.52, .70), (.74, -.08, 2.64, .68), (.02, -.74, 2.42, .66), (-.06, .70, 2.66, .66), (.26, -.02, 3.84, .74), (-.42, .02, 3.58, .62), (.56, .30, 3.36, .52))
ARMS = ((195, .95, .50, .62), (-20, 1.10, .48, .58)); ARMS_L = ((195, 1.45, .56, .78), (-15, 1.62, .54, .74))
def sprinkle(m, spots, rnd, n, r, cols, zmin, gap, rise, sh='pink', face=.35, eye=('#FFE59A', '#F2B95A')):
    """우듬지 겉에 꽃을 고르게 흩는다"""
    out = []; S = [s for s in spots if s[0].z > zmin]; rnd.shuffle(S)
    for p, nn, c, R, i in S:
        if len(out) >= n: break
        q = c + nn * (R + rise)
        if any((q - o).length < gap for o in out): continue
        out.append(q); g = rnd.choice(cols); m.flower(q, nn + V((0, -face, .25)), r * rnd.uniform(.84, 1.14), g, rnd, eye, sh=sh, ball=c)
    return out
WHITEF = (hexc('#FBE3E6'), hexc('#FFFFFF')); PINKF = (hexc('#F39DB6'), hexc('#FFE1E9')); ROSEF = (hexc('#EC86A4'), hexc('#FFC7D5')); PEACHF = (hexc('#F9B592'), hexc('#FFE9D6'))

def tree(large=False, seed=1, kind='green'):
    m = Mass(); rnd = random.Random(seed); puffs = P_LARGE if large else P_TREE; zmin = (2.02 if large else 1.42); trunk(m, 2.3 if large else 1.7, .155 if large else .150, rnd, arms=ARMS_L if large else ARMS)
    if kind == 'green':
        spots = crown(m, puffs, rnd, .47, .150, 15.5, shades('#4C9E72', '#83CC86', '#C6EC9E'), (hexc('#3F8F6C'), hexc('#74BE7C')), zmin=zmin)
        sprinkle(m, spots, rnd, 24 if large else 18, .135, [WHITEF, WHITEF, PINKF], zmin + .35, .44, .13)
    else:
        spots = crown(m, puffs, rnd, .40, .132, 16.5, shades('#E98BA9', '#F7B0C5', '#FFD9E3', .45), (hexc('#DF84A2'), hexc('#F4AEC2')), zmin=zmin, pid='bloom', sh='pink', full=.44, lift=(12, 34), fold=.22)
        sprinkle(m, spots, rnd, 96 if large else 76, .150, [WHITEF, PINKF, WHITEF, WHITEF, ROSEF], zmin + .05, .235, .085)
    return m
# ───────── 전나무: 가지를 우산처럼 돌려 층층이 ─────────
def pine(H, R, tiers, seed=1):
    m = Mass(); rnd = random.Random(seed); m.pipe([(0, 0, -.14), (0, 0, .04), (0, 0, .9)], [.25, .19, .14], 9, BARK, groove=.05); zb = .46; step = (H - zb) / (tiers + .15); deep, low, top = hexc('#3B8C72'), hexc('#6CBD8B'), hexc('#B6E49F')
    for i in range(tiers):
        q = i / (tiers - 1); rad = R * ((1 - i / tiers) ** .88) * (1 if i else .97) + .05; rim = zb + step * i * (1 - .03 * i); rise = step * (1.62 if i < tiers - 1 else 1.18); apex = rim + rise; n = round(12 - 4.5 * q); off = rnd.uniform(0, 6.28); c = mix(low, top, .15 + .85 * q); ball = V((0, 0, rim - rad * .55))
        seg = 14; cone = [m.v((math.cos(a) * rad * .74, math.sin(a) * rad * .74, rim + rise * .16), V((math.cos(a), math.sin(a), .55)), mix(deep, c, .10), 'leaf', 'pine') for a in [k / seg * math.tau for k in range(seg)]]; e = m.v((0, 0, apex), (0, 0, 1), mix(deep, c, .55), 'leaf', 'pine')
        for k in range(seg): m.t(cone[k], cone[(k + 1) % seg], e)
        under = m.v((0, 0, rim + rise * .30), (0, 0, -1), deep, 'leaf', 'pine'); cu = [m.v((math.cos(a) * rad * .74, math.sin(a) * rad * .74, rim + rise * .16), (0, 0, -1), mix(deep, c, .05), 'leaf', 'pine') for a in [k / seg * math.tau for k in range(seg)]]
        for k in range(seg): m.t(cu[(k + 1) % seg], cu[k], under)
        for ring in (0, 1):
            for j in range(n):
                a = off + (j + .5 * ring) / n * math.tau + rnd.uniform(-.05, .05); o = V((math.cos(a), math.sin(a), 0)); x = V((-o.y, o.x, 0)); g = rnd.uniform(.94, 1.06) * (1 - .15 * ring); w = math.pi * rad / n * (1.22 if ring == 0 else 1.05); lift = .035 * ring; k_ = rnd.uniform(-.05, .05); cc = (min(1, c[0] + k_), min(1, c[1] + k_ * .3), c[2])
                def at(u, v, h=0): return o * (rad * u * g) + x * (v * w) + V((0, 0, apex - rise * (u ** .80) * 1.0 + rise * .30 * smooth((u - .66) / .40) + h * w + lift * u))
                def put(u, v, h, col, side): p = at(u, v, h); f = (V((o.x, o.y, .62)).normalized() * .62 + (p - ball).normalized() * .38 + x * side * .34); return m.v(p, f, col, 'leaf', 'pine')
                r0 = put(.10, 0, .10, mix(deep, cc, .30), 0); L1, M1, R1 = put(.52, -.66, -.10, mix(deep, cc, .42), -1), put(.52, 0, .26, mix(deep, cc, .72), 0), put(.52, .66, -.10, mix(deep, cc, .42), 1); L2, M2, R2 = put(.76, -.92, -.16, mix(deep, cc, .74), -1), put(.80, 0, .24, cc, 0), put(.76, .92, -.16, mix(deep, cc, .74), 1); t_ = put(1.13, 0, .02, mix(cc, (1, 1, .88), .48), 0)
                m.t(r0, L1, M1); m.t(r0, M1, R1); m.t(L1, L2, M2); m.t(L1, M2, M1); m.t(M1, M2, R2); m.t(M1, R2, R1); m.t(L2, t_, M2); m.t(M2, t_, R2)
    return m
# ───────── 덤불 ─────────
P_BUSH = puff((0, .03, .17, .34), (-.26, 0, .12, .25), (.27, -.02, .13, .24), (.02, -.22, .10, .23), (.05, .20, .14, .24))
def bush(seed=1, cols=(WHITEF, PINKF, WHITEF)):
    m = Mass(); rnd = random.Random(seed); spots = crown(m, P_BUSH, rnd, .235, .078, 66, shades('#4F9F70', '#86CC86', '#C4EA9C'), (hexc('#3F8F6C'), hexc('#6FB97A')), zmin=.0, lift=(18, 42)); sprinkle(m, spots, rnd, 15, .078, list(cols), .12, .15, .075); return m
def hydrangea(seed=1, hues=('blue', 'lilac', 'pink')):
    """수국: 넓은 잎 위에 작은 꽃이 동그랗게 모인 송이들"""
    H = dict(blue=('#8FB4EA', '#C3DAF8', '#EAF3FF'), lilac=('#B49BE4', '#D8C8F5', '#F3ECFF'), pink=('#EE9DBB', '#F9C8DA', '#FFEBF2')); m = Mass(); rnd = random.Random(seed)
    base = puff((0, .02, .20, .44), (-.36, -.02, .15, .30), (.37, .02, .16, .30), (.02, -.28, .12, .30), (-.04, .30, .18, .30)); crown(m, base, rnd, .34, .135, 26, shades('#4C9C70', '#7FC683', '#B4E094'), (hexc('#3F8F6C'), hexc('#62AE76')), zmin=.0, lift=(14, 40), full=.46)
    heads = [(-.02, .00, .60, .255), (-.40, -.12, .43, .225), (.38, -.08, .47, .230), (.06, -.42, .34, .215), (.14, .36, .50, .210), (-.34, .30, .44, .195)]
    for i, (x, y, z, r) in enumerate(heads):
        c = V((x, y, z)); h = [hexc(q) for q in H[hues[i % len(hues)]]]; m.core([(c, r)], 0, lambda p: mix(h[0], h[1], .10 + .50 * smooth((p.z - c.z) / r * .5 + .5)), q=.90, seg=10, ring=6, pid='bloom', sh='blue'); N = 34; ph = rnd.uniform(0, 6)
        for j in range(N):
            zz = 1 - 2 * (j + .5) / N; a = j * 2.39996 + ph; q = math.sqrt(1 - zz * zz); n = V((q * math.cos(a), q * math.sin(a), zz))
            if n.z < -.40: continue
            t, _ = around(n); k0 = rnd.uniform(0, 90); p = c + n * r * .96; g = r * .375 * rnd.uniform(.92, 1.08); cc = mix(h[1], h[2], max(0, min(1, .40 + .5 * n.z + rnd.uniform(-.22, .22)))); o = m.v(p + n * g * .05, n, mix(h[0], h[1], .55), 'bloom', 'blue')
            for e in range(4): d = turn(t, n, k0 + e * 90); b = d.cross(n); L, R_, E = m.v(p + (d * .58 - b * .40) * g + n * g * .20, n - b * .12, cc, 'bloom', 'blue'), m.v(p + (d * .58 + b * .40) * g + n * g * .20, n + b * .12, cc, 'bloom', 'blue'), m.v(p + d * g * 1.02 + n * g * .10, n + d * .15, mix(cc, h[1], .35), 'bloom', 'blue'); m.t(o, L, R_); m.t(L, E, R_)
    return m
def hedge(L, seed=1, corner=False):
    """울타리 덤불: 둥글둥글 다듬은 덩어리가 이어진다"""
    m = Mass(); rnd = random.Random(seed); pts = []; n = max(2, round(L / .52))
    line = [((i + .5) / n * L - L / 2, 0) for i in range(n)] if not corner else [(0, -1.75 + i * .50) for i in range(4)] + [(.50 + i * .50, 0.0) for i in range(3)]
    for x, y in line: pts += [(x + rnd.uniform(-.03, .03), y + rnd.uniform(-.04, .04), .42, .47 * rnd.uniform(.95, 1.05)), (x + rnd.uniform(-.06, .06), y + rnd.uniform(-.05, .05), .86, .42 * rnd.uniform(.94, 1.08))]
    spots = crown(m, puff(*pts), rnd, .34, .112, 27, shades('#4B9B71', '#7CC684', '#B9E497'), (hexc('#3C8B69'), hexc('#66B277')), zmin=.02, lift=(12, 32)); sprinkle(m, spots, rnd, int(11 * L), .098, [WHITEF, WHITEF, PEACHF], .50, .27, .095); return m
# ───────── 풀꽃 ─────────
GR = [(hexc('#5FA86E'), hexc('#8FD08A')), (hexc('#6DB572'), hexc('#A6DB93')), (hexc('#7CBF74'), hexc('#BCE39C'))]
def grass(m, x, y, h, n, rnd):
    q = rnd.uniform(0, 360)
    for j in range(n):
        a = RAD(q + j * 360 / n + rnd.uniform(-20, 20)); o = V((math.cos(a), math.sin(a), 0)); d = (o * rnd.uniform(.35, .75) + V((0, 0, 1))).normalized(); r = V((-o.y, o.x, 0)); l = h * rnd.uniform(.72, 1.1); w = h * .062; g = rnd.choice(GR); p = V((x, y, -.02)) + o * h * .05; mid = p + d * l * .56; tip = p + d * l + o * l * .22; up = V((-o.x * .15, -o.y * .15, 1))
        A, B, C_, D, E = m.v(p - r * w * .7, up, g[0], 'leaf', 'leaf'), m.v(p + r * w * .7, up, g[0], 'leaf', 'leaf'), m.v(mid - r * w, up, mix(*g, .7), 'leaf', 'leaf'), m.v(mid + r * w, up, mix(*g, .7), 'leaf', 'leaf'), m.v(tip, up, mix(g[1], (1, 1, .9), .3), 'leaf', 'leaf')
        for a_, b_, c_ in ((A, B, D), (A, D, C_), (C_, D, E)): m.t(a_, b_, c_); m.T.append((c_, b_, a_))      # 가는 풀잎은 앞뒤로
def posy(seed, cols, n=3, r=.105, h=(.16, .30), tufts=8):
    """풀 한 포기와 작은 꽃 두세 송이"""
    m = Mass(); rnd = random.Random(seed); grass(m, 0, 0, .26, tufts, rnd); q = rnd.uniform(0, 360)
    for i in range(n): a = RAD(q + i * 360 / n + rnd.uniform(-25, 25)); e = rnd.uniform(.08, .17); z = rnd.uniform(*h); x, y = math.cos(a) * e, math.sin(a) * e; m.pipe([(x * .4, y * .4, -.02), (x * .9, y * .9, z * .6), (x, y, z)], [.014, .012, .010], 4, lambda t: mix(hexc('#6FB071'), hexc('#A5D490'), t), 'leaf', 'leaf'); m.flower(V((x, y, z)), V((x * .8, y * .8 - .45, 1)), r * rnd.uniform(.86, 1.12), cols[i % len(cols)], rnd)
    return m

def make():
    A = dict(tree=tree(), tree_large=tree(True, 4), tree_pink=tree(False, 2, 'pink'), tree_large_pink=tree(True, 5, 'pink'), pine=pine(3.22, 1.20, 5, 3), pine_large=pine(4.42, 1.46, 6, 7), bush=bush(), bush_large=hydrangea(), hedge_straight=hedge(2.0), hedge_straight_long=hedge(4.0, 2), hedge_corner=hedge(3.4, 3, True),
             flower_A=posy(1, [WHITEF, PINKF]), flower_B=posy(2, [PEACHF, WHITEF], 2), grass_A=posy(3, [], 0, tufts=12), grass_B=posy(4, [WHITEF], 1, tufts=10), foliage_A=posy(5, [PINKF, WHITEF, ROSEF], 5, .115, (.18, .36), 11), foliage_B=posy(6, [WHITEF, PEACHF, PINKF], 5, .115, (.18, .38), 11))
    return {k: v.done('plant_' + k) for k, v in A.items()}      # 이름 → 모양 (build.py 의 compose 가 이 이름으로 심는다)
