# 땅 · 디딤돌 · 화분: 풀이 드리운 섬 가장자리, 둥근 바위가 모인 밑동, 저마다 다르게 닳은 디딤돌, 꽃이 소복한 화분 (build.py 가 쓴다)
import math, random
import bmesh
from mathutils import Vector as V, Matrix, noise
from kit import hexc, mix, smooth
from plants import Mass, SH, RAD, around, turn, WHITEF, PINKF, ROSEF, PEACHF, grass

SH.update(stone=(.70, .64, .78), clay=(.72, .50, .50))
UP = V((0, 0, 1))
CREAMF = (hexc('#FFE7B8'), hexc('#FFFDF4'))

# ───────── 섬 가장자리에 드리운 풀 ─────────
def wisp(m, p, d, n, l, w, cols, droop=.12, fold=.22, soft=.62, side=0.0, lit=None):
    """가는 풀잎 한 장 (세모 넷). side: 끝이 옆으로 휘는 정도, lit: 빛을 받는 쪽 (비우면 겉이 보는 쪽)"""
    r = d.cross(n).normalized(); at = lambda u, x, h=0: p + d * l * u + r * (x * w + side * l * u * u) + n * (l * (.12 * math.sin(math.pi * u) - droop * u * u) + h * w); c0, c1, c2 = cols
    def put(u, x, h, c, k): return m.v(at(u, x, h), (lit or n) + r * k * fold * 1.5 * (1 - soft), c, 'leaf', 'leaf')
    o, L, M, R, e = put(0, 0, 0, c0, 0), put(.40, -1, fold, mix(c0, c1, .60), -1), put(.46, 0, 0, mix(c0, c1, .85), 0), put(.40, 1, fold, mix(c0, c1, .60), 1), put(1, 0, 0, c2, 0); m.t(o, L, M); m.t(o, M, R); m.t(L, e, M); m.t(M, e, R)
#   한 토막(.5)을 섬 둘레에 이어 심는다. -y 가 섬 바깥, 자리는 섬 끝(1.0). back 은 위에서 뿌리까지 보이는 뒤쪽이라 .10 안쪽의 땅 높이에 심는다. 길고 짧은 풀이 몇 가닥씩 모여 끝이 들쭉날쭉하다
def fringe(seed, L=.50, back=False):
    m = Mass(); rnd = random.Random(seed); f1, f2, f3 = rnd.uniform(0, 6.28), rnd.uniform(0, 6.28), rnd.uniform(0, 6.28)
    #        안쪽으로, 높이, 드리운 각, 처짐, 짧은 것~긴 것, 반너비, 간격, (뿌리, 가운데, 끝)
    rows = [(.115, -.018, -66, .15, .08, .20, .026, .036, ('#8ECC86', '#A2D88D', '#C9EDA6')), (.055, -.055, -44, .22, .10, .22, .027, .044, ('#7CC081', '#97D08A', '#BDE69C'))] if back else \
           [(.030, -.100, 80, -.05, .15, .38, .034, .050, ('#4A996D', '#5DAE76', '#7BC384')), (.045, -.045, 52, .10, .12, .31, .034, .052, ('#5DAE75', '#7CC680', '#9DD88B')), (.115, .008, 14, .34, .10, .25, .032, .055, ('#85C97F', '#A2DB8C', '#CDEFA8'))]
    for i, (y, z, phi, droop, l0, l1, w, step, cols) in enumerate(rows):
        c = [hexc(q) for q in cols]; n = round(L / step); a = RAD(phi); d0 = V((0, -math.cos(a), -math.sin(a))); n0 = V((0, -math.sin(a), math.cos(a)))
        for j in range(n):
            x = ((j + .5 + (.5 if i % 2 else 0) + rnd.uniform(-.25, .25)) / n - .5) * L; q = x / L * math.tau; wave = .5 + .34 * math.sin(2 * q + f1 + i * 1.9) + .22 * math.sin(3 * q + f2 + i); lean = -13 * math.cos(2 * q + f1 + i * 1.9) - 8 * math.cos(3 * q + f2 + i)      # 긴 가닥 쪽으로 이웃이 모인다
            k = rnd.uniform(-.05, .05); tone = [(min(1, e[0] + k), min(1, e[1] + k * .4), e[2]) for e in c]; dd = turn(d0, n0, lean + rnd.uniform(-9, 9))
            wisp(m, V((x, y + rnd.uniform(-.012, .012), z + rnd.uniform(-.012, .012))), dd, n0, (l0 + (l1 - l0) * max(0, min(1, wave))) * rnd.uniform(.88, 1.12), w * rnd.uniform(.84, 1.16), tone, droop=droop, side=rnd.uniform(-.10, .10), lit=(n0 * .30 + UP * .90) if back else None)      # 뒤쪽 풀은 땅과 같은 빛을 받아야 어둡게 떠 보이지 않는다
    return m
BLADES = [[hexc(c) for c in q] for q in (('#63B177', '#8CCC86', '#C0E8A0'), ('#5BAA74', '#7DC381', '#A9DC93'), ('#74BC7A', '#9FD98C', '#D2F0AC'))]
def tuft(m, p, h, rnd, n=9):
    """풀 한 포기: 가운데는 곧게, 바깥은 활처럼 휘어 활짝 벌어진 풀잎"""
    p = V(p); q = rnd.uniform(0, 6.28)
    for j in range(n):
        out = j >= n // 3; a = q + j * 2.39996 + rnd.uniform(-.25, .25); o = V((math.cos(a), math.sin(a), 0)); d = (o * (rnd.uniform(.75, 1.15) if out else rnd.uniform(.15, .40)) + UP).normalized(); u = (UP * d.dot(o) * 1.6 - o * .55 + V((0, -.25, .55))).normalized(); u = (u - d * u.dot(d)).normalized()
        wisp(m, p + o * h * (.10 if out else .03), d, u, h * (rnd.uniform(.80, 1.12) if out else rnd.uniform(1.0, 1.25)), h * .085, rnd.choice(BLADES), droop=.34 if out else .10, soft=.80, side=rnd.uniform(-.12, .12))
def trefoil(m, c, up, s, G, k, rnd):
    """토끼풀 잎 하나: 동그란 잎 셋"""
    t, _ = around(up); q = rnd.uniform(0, 360)
    for j in range(3):
        d = turn(t, up, q + j * 120); b = d.cross(up); o = m.v(c, up, G[0], 'leaf', 'leaf'); e = [m.v(c + d * s * u + b * s * v + up * s * h, up + d * .2 * u + b * .3 * v, mix(G[1], G[2], k), 'leaf', 'leaf') for u, v, h in ((.55, -.50, .10), (1.05, -.30, .12), (.96, 0, .04), (1.05, .30, .12), (.55, .50, .10))]
        for f, g in zip(e, e[1:]): m.t(o, f, g)
CLOVER = [hexc('#6FB97A'), hexc('#8FD089'), hexc('#B6E59C')]
def clover(seed):
    """땅에 납작하게 깔린 토끼풀과 그 사이에 핀 잔꽃"""
    m = Mass(); rnd = random.Random(seed)
    for i in range(12): a = i * 2.39996 + rnd.uniform(-.3, .3); r = .066 * (i + .4) ** .60; o = V((math.cos(a), math.sin(a), 0)); trefoil(m, o * r + V((0, 0, .026 + .016 * rnd.random())), (UP + o * r * 1.5).normalized(), rnd.uniform(.040, .054), CLOVER, rnd.random(), rnd)
    for a, r, c in ((.6, .10, WHITEF), (2.9, .16, WHITEF), (4.6, .07, PINKF)): m.flower(V((math.cos(a) * r, math.sin(a) * r, .058)), V((0, -.35, 1)), .046, c, rnd)
    return m
def cushion(seed):
    """디딤돌 틈을 메운 이끼 방석: 낮은 둔덕 위에 토끼풀과 잔꽃"""
    m = Mass(); rnd = random.Random(seed); lo, hi = hexc('#6DB77A'), hexc('#A3D88F')
    for x, y, r, h in ((0, 0, .100, .046), (.092, .024, .070, .034), (-.084, -.020, .075, .036)):
        rows = [[m.v(V((x + math.cos(t) * r * math.sin(f), y + math.sin(t) * r * math.sin(f), -.030 + (h + .030) * math.cos(f) if f < 1.5 else -.050)), V((math.cos(t) * math.sin(f), math.sin(t) * math.sin(f), .35 + math.cos(f))), mix(lo, hi, smooth(math.cos(f) * 1.1)), 'leaf', 'leaf') for t in [i / 9 * math.tau for i in range(9)]] for f in (.55, 1.05, 1.52)]; c = m.v(V((x, y, h)), UP, hi, 'leaf', 'leaf')
        for i in range(9): m.t(c, rows[0][i], rows[0][(i + 1) % 9])
        for a, b in zip(rows, rows[1:]):
            for i in range(9): j = (i + 1) % 9; m.t(a[i], b[i], b[j]); m.t(a[i], b[j], a[j])
    for i in range(17):      # 둔덕을 덮은 토끼풀: 가장자리로 갈수록 바깥을 본다
        a = i * 2.39996 + rnd.uniform(-.2, .2); r = math.sqrt((i + .4) / 17); x, y = math.cos(a) * r * .150, math.sin(a) * r * .088; trefoil(m, V((x, y, .056 - .040 * r * r + rnd.uniform(0, .008))), V((x * 7, y * 7 - .15, 1)).normalized(), rnd.uniform(.030, .040), CLOVER, rnd.uniform(.25, 1) * (1 - .45 * r) + .15, rnd)
    m.flower(V((.040, -.010, .078)), V((0, -.4, 1)), .040, WHITEF, rnd); m.flower(V((-.075, .010, .064)), V((-.2, -.4, 1)), .034, CREAMF, rnd); m.flower(V((-.015, -.055, .062)), V((0, -.6, 1)), .030, PINKF, rnd); return m

# ───────── 섬 밑동: 크고 작은 둥근 바위가 서로 물려 있다 ─────────
CRAG = [(.86, -.02), (.945, -.14), (.970, -.32), (.968, -.52), (.945, -.74), (.900, -.96), (.838, -1.18), (.760, -1.40), (.662, -1.62), (.544, -1.84), (.404, -2.05), (.246, -2.24), (.100, -2.38)]
TALL = [(.86, -.02), (.950, -.14), (.972, -.34), (.972, -.58), (.955, -.82), (.915, -1.05), (.850, -1.27), (.768, -1.49), (.664, -1.70), (.542, -1.90), (.400, -2.08), (.244, -2.25), (.100, -2.38)]
ROCKS = [hexc(c) for c in ('#FFF7EA', '#F7E9DA', '#F6E4DD', '#ECE4EF', '#FBF0E2')]; CREASE, DEEP, MOSS = hexc('#B49DB6'), hexc('#CFC6E3'), hexc('#A5D08E')
def frac(x): return x - math.floor(x)
def crag(k, shape, rx, ry, seed, depth, M, tall=False, cell=.66, back=48):
    """back: 화면에서 볼 일이 없는 뒤쪽을 이 각만큼 비운다"""
    t = bmesh.new(); prof = TALL if tall else CRAG; P = []
    for a, b in zip(prof, prof[1:]): P += [a, ((a[0] + b[0]) / 2 + .004, (a[1] + b[1]) / 2)] if a[1] > -1.5 else [a]
    P.append(prof[-1]); o = V((seed * 7.31, seed * 3.17, seed * 1.73)); tone = {}; rows = []; ang = [i / M * math.tau for i in range(M)]
    for r, z in P:
        row = []
        for a in ang:
            c, s = math.cos(a), math.sin(a); p = V((c * shape(a) * r * rx, s * shape(a) * r * ry, z * depth / 2.5)); q = V((p.x / cell, p.y / cell, p.z / (cell * .74))) + o; q += V((noise.noise(q * .9), noise.noise(q * .9 + V((9, 0, 0))), noise.noise(q * .9 + V((0, 9, 0))))) * .30
            D, C = noise.voronoi(q); f = min(1, (D[1] - D[0]) / .55); bul = 1 - (1 - f) ** 2.3; h = frac(math.sin(C[0].dot(V((12.9898, 78.233, 37.719)))) * 43758.5453); free = smooth((-p.z - .12) / .34)
            p += V((c, s, -.22)).normalized() * free * cell * (.21 * bul - .11 + .15 * (h - .5)); v = t.verts.new(p); row.append(v)
            col = mix(ROCKS[int(h * 4.99)], CREASE, (1 - bul) ** 1.4 * .62); col = mix(col, DEEP, .72 * smooth((-p.z - .50) / 1.7)); col = mix(col, MOSS, .60 * smooth((p.z + .40 + .16 * noise.noise(p * 2.1 + o)) / .16)); tone[p.to_tuple(4)] = col
        rows.append(row)
    tip = t.verts.new((0, 0, -depth)); gone = lambda i: abs((math.degrees(ang[i]) + 180 / M - 90 + 180) % 360 - 180) < back
    for a, b in zip(rows, rows[1:]):
        for i in range(M):
            if not gone(i): j = (i + 1) % M; t.faces.new((a[i], b[i], b[j], a[j]))
    for i in range(M):
        if not gone(i): t.faces.new((rows[-1][i], tip, rows[-1][(i + 1) % M]))
    bmesh.ops.delete(t, geom=[v for v in t.verts if not v.link_faces], context='VERTS'); bmesh.ops.recalc_face_normals(t, faces=t.faces); t.normal_update()
    if sum(f.normal.dot(V((f.calc_center_median().x, f.calc_center_median().y, 0))) for f in t.faces) < 0: bmesh.ops.reverse_faces(t, faces=t.faces[:])
    k._add(t, Matrix.Identity(4), lambda co, n: tone.get(co.to_tuple(4), DEEP), 'stone')

# ───────── 디딤돌: 모서리가 닳은 납작한 돌 ─────────
def outline(w, d, n, rnd, q=.25, power=.80):
    a0 = rnd.uniform(0, math.tau); P = []
    for i in range(n):
        a = a0 + (i + rnd.uniform(-.22, .22)) / n * math.tau; c, s = math.cos(a), math.sin(a); r = rnd.uniform(.94, 1.10); P.append(V((math.copysign(abs(c) ** power, c) * w / 2 * r, math.copysign(abs(s) ** power, s) * d / 2 * r, 0)))
    out = []
    for a, b in zip(P, P[1:] + P[:1]): out += [a.lerp(b, q), a.lerp(b, 1 - q)]
    return out
def slab(m, pts, at, cols, rnd, h=.165, dome=.014):
    """pts: 가운데를 0 으로 둔 둘레, at: 놓을 자리 (Matrix), cols: (윗면, 옆면, 밑), 색은 화면에서 돌마다 조금씩 다르게 물들인다 (pid 13)"""
    top, side, low = (hexc(c) for c in cols); n = len(pts); R = at.to_3x3(); o = V((rnd.uniform(0, 50), rnd.uniform(0, 50), 0)); pid = 'stone'
    def ring(inset, z, up, col):
        out = []
        for p in pts:
            r = p.length; d = p / r; k = .05 * noise.noise(p * 5 + o + V((0, 0, inset * 9))); c = tuple(min(1, e + k) for e in col); out.append(m.v(at @ (d * (r - inset) + V((0, 0, z))), R @ (d * (1 - up) + UP * up), c, pid, 'stone'))
        return out
    A = ring(.105, dome * .72, 1, mix(top, side, .14)); B = ring(.036, 0, .92, top); C = ring(.006, -.026, .50, mix(top, (1, 1, 1), .5)); D = ring(0, -.075, .02, side); E = ring(.050, -h, -.45, low); c = m.v(at @ V((0, 0, dome)), R @ UP, mix(top, side, .16), pid, 'stone')
    for i in range(n): m.t(c, A[i], A[(i + 1) % n])
    for a, b in ((A, B), (B, C), (C, D), (D, E)):
        for i in range(n): j = (i + 1) % n; m.t(a[i], b[i], b[j]); m.t(a[i], b[j], a[j])
STEP = ('#FFFFFF', '#EADFE2', '#CFC3DA')
FLAGS = dict(flag_a=(.80, .39, 8), flag_b=(.52, .39, 7), flag_c=(.31, .34, 6), flag_d=(.43, .37, 7))      # 이름: 너비, 깊이, 모서리 수
def flag(name, seed):
    w, d, n = FLAGS[name]; m = Mass(); rnd = random.Random(seed); slab(m, outline(w, d, n, rnd), Matrix.Identity(4), STEP, rnd); return m
def paving(name, stones, zf, seed, tints=('#FFF9EE', '#FBEFE2', '#F6EEF4', '#FFF4EA', '#F1EEF6')):
    """땅에 박힌 디딤돌 여러 개. stones: [(x, y, 돌린 각, 너비, 깊이)], zf: 땅 높이"""
    m = Mass(); rnd = random.Random(seed)
    for i, (x, y, rot, w, d) in enumerate(stones):
        c = hexc(tints[(i * 2 + i // 3) % len(tints)]); e = .06; nx, ny = zf(x - e, y) - zf(x + e, y), zf(x, y - e) - zf(x, y + e); up = V((nx, ny, 2 * e)).normalized(); q = UP.rotation_difference(up).to_matrix().to_4x4()
        shade = lambda k: '#%02X%02X%02X' % tuple(round(255 * min(1, a * b)) for a, b in zip(c, k)); slab(m, outline(w, d, 7 if w > .26 else 6, rnd), Matrix.Translation((x, y, zf(x, y) + .030)) @ q @ Matrix.Rotation(RAD(rot), 4, 'Z'), (shade((1, 1, 1)), shade((.93, .89, .92)), shade((.80, .76, .84))), rnd, h=.075, dome=.010)
    return m.done(name)
def edging(seed):
    """디딤돌 틈에 난 풀과 잔꽃"""
    m = Mass(); rnd = random.Random(seed); grass(m, 0, 0, .19, 8, rnd); grass(m, .07, .03, .14, 5, rnd)
    for i in range(5): a = rnd.uniform(0, 6.28); d = V((math.cos(a), math.sin(a), 0)); m.blade(d * .02, d, UP, rnd.uniform(.10, .15), .034, [hexc('#5DAE75'), hexc('#86CB82'), hexc('#B6E49A')], lift=rnd.uniform(10, 34), fold=.3)
    for x, y, z, c in ((-.05, -.03, .115, WHITEF), (.06, -.05, .085, PINKF if seed % 2 else CREAMF)): m.pipe([(x * .3, y * .3, 0), (x, y, z)], [.008, .007], 4, lambda t: hexc('#9BD08B'), 'leaf', 'leaf'); m.flower(V((x, y, z)), V((x, y - .5, 1)), .048, c, rnd)
    return m

# ───────── 화분 ─────────
def bloom(m, p, up, r, hue, rnd, ball):
    """둥근 꽃잎 두 겹이 살짝 오므린 꽃. 꽃잎은 한쪽이 들려서 바람개비처럼 차례로 겹친다"""
    up = up.normalized(); t, _ = around(up); q = rnd.uniform(0, 360); c0, c1 = hue; soft = (up + (p - ball).normalized()).normalized()
    for l, cup, wide, tone, off in ((1.0, .20, .60, 0, 0), (.64, .50, .56, .40, 36)):
        for j in range(5):
            d = turn(t, up, q + off + j * 72 + rnd.uniform(-4, 4)); x = d.cross(up); rows = []
            for u, w in ((.05, .20), (.36, .80), (.66, 1.0), (.88, .80), (.99, .40)): rows.append([m.v(p + (d * (u - .07 * v * v) + x * v * w * wide) * r * l + up * r * (cup * u * u + .055 * v + .05 * (l < 1)), soft + x * v * .34 + d * (.34 * u - .16), mix(mix(c0, c1, tone), c1, smooth(u * 1.12)), 'bloom', 'pink') for v in (-1, 0, 1)])
            for a, b in zip(rows, rows[1:]):
                for i in (0, 1): m.t(a[i], b[i], b[i + 1]); m.t(a[i], b[i + 1], a[i + 1])
    e = m.v(p + up * r * .30, up, hexc('#FFE59A'), 'none', 'white'); ring = [m.v(p + turn(t, up, i * 60) * r * .20 + up * r * .13, up + turn(t, up, i * 60) * .9, hexc('#F2B95A'), 'none', 'white') for i in range(6)]
    for i in range(6): m.t(e, ring[i], ring[(i + 1) % 6])
def bouquet(m, c, R, n, r, hues, rnd, *, leaves=14, flat=.80, double=False, low=.02):
    """둥글게 소복한 꽃다발. c: 다발 가운데, R: 다발 반지름, r: 꽃 크기, double: 꽃잎이 둥근 겹꽃으로 빽빽하게"""
    g = [hexc('#57A671'), hexc('#7FC881'), hexc('#B4E39A')]
    m.core([(c, R)], 0, lambda p: mix(hexc('#4B9A6D'), hexc('#79C181'), smooth((p.z - c.z) / R * .5 + .5)), q=.80, seg=9, ring=6)
    if double:      # 겹꽃은 빽빽해서, 맨 아랫줄 꽃과 꽃 사이로만 잎이 내민다
        leaves = 0; A = sorted((i * 2.39996 + .4) % math.tau for i in range(n) if 1 - (1 - low) * (i + .5) / n < .36)
        for a0, a1 in zip(A, A[1:] + [A[0] + math.tau]):
            for j in range(k := int((a1 - a0) / RAD(34))): a = a0 + (a1 - a0) * (j + 1) / (k + 1); o = V((math.cos(a), math.sin(a), 0)); d = (o + V((0, 0, -.30))).normalized(); m.blade(c + o * R * .50 - V((0, 0, R * .10)), d, (o * .30 + V((0, 0, 1))).normalized(), R * rnd.uniform(.84, .98), R * .30, g, lift=0, fold=.22, droop=.20)
    for i in range(leaves):
        a = i * 2.39996 + rnd.uniform(-.2, .2); z = rnd.uniform(-.10, .62) if i % 2 else rnd.uniform(-.34, .06); q = math.sqrt(1 - z * z); nn = V((q * math.cos(a), q * math.sin(a), z)); d = V((math.cos(a), math.sin(a), 0)); d = (d - nn * d.dot(nn)); d = (d.normalized() if d.length > .1 else around(nn)[0]) * (1 if z > .1 else .5) + V((0, 0, -.25)); m.blade(c + nn * R * .74, d.normalized(), nn, R * rnd.uniform(.74, 1.0), R * .27, g, lift=rnd.uniform(12, 38), fold=.26, ball=c)
    for i in range(n):
        z = 1 - (1 - low) * (i + .5) / n; a = i * 2.39996 + .4; q = math.sqrt(1 - z * z); nn = V((q * math.cos(a), q * math.sin(a), z)); p = c + V((nn.x, nn.y, nn.z * flat)) * R * rnd.uniform(.98, 1.08); up = (nn + V((0, -.22, .10))).normalized(); h = hues[i % len(hues)]; s = r * rnd.uniform(.88, 1.12)
        if double: bloom(m, p, up, s, h, rnd, c)
        else: m.flower(p, up, s, h, rnd, cup=.16, ball=c)
CLAY = ('#F2B497', '#D98A70')
def pot(k, r, h, col=CLAY, seg=20, rim='#F8C6AC'):
    k.lathe([(0, 0), (r * .66, 0), (r * .70, h * .04), (r * .86, h * .62), (r * .90, h * .72)], col, seg=seg); k.lathe([(r * .90, h * .70), (r * 1.02, h * .72), (r * 1.05, h * .80), (r * 1.04, h * .95), (r * .98, h), (r * .88, h * .98), (r * .84, h * .86)], (rim, col[1]), seg=seg); k.lathe([(r * .86, h * .87), (0, h * .92)], ('#9C7663', '#85614F'), seg=seg)
def ribbon(k, r, z, col=('#FFFFFF', '#F1DCE3')):
    """화분에 맨 리본과 나비 매듭. r: 그 높이에서 화분의 반지름"""
    k.lathe([(r * .97, z - .019), (r * 1.022, z - .014), (r * 1.05, z + .014), (r * 1.00, z + .019)], col, seg=26); y = -r * 1.05
    for s in (-1, 1): k.ball((s * .037, y - .011, z + .011), (.037, .015, .022), col, rot=(0, s * -20, s * -14), seg=16, ring=9); k.ball((s * .021, y - .006, z - .037), (.0135, .007, .034), col, rot=(0, s * 27, 0), seg=10, ring=8)
    k.ball((0, y - .017, z), (.0165, .014, .0185), col, seg=12, ring=8)
