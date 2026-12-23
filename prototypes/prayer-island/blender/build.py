# 기도 섬 모델 만들기 (블렌더 3.2, 명령 줄)
#   blender -b --factory-startup --python build.py -- <작업 폴더> <내보낼 .glb>
# 받은 소품: Tiny Treats 'Homely House', 'Pretty Park' (Isa Lousberg, CC0). 나머지(섬·집 두 채·문·다리·동물·성)는 여기서 직접 만든다.
import bpy, bmesh, sys, os, glob, json, math, random, struct, colorsys, time
import numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
ROOT = sys.argv[sys.argv.index('--') + 1]
OUT = sys.argv[sys.argv.index('--') + 2]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import Kit, Surf, IDS, hexc, mix, smooth, direc, spread
bpy.ops.wm.read_factory_settings(use_empty=True)
T0 = time.time()

# ───────── 1. 받은 소품: 색표 그림을 꼭짓점 색으로 굽고, 색을 조금 맑게 ─────────
def grade(c):
    h, l, s = colorsys.rgb_to_hls(*c)
    if 0.17 < h < 0.5 and s > 0.15: h = h + (0.315 - h) * 0.42; s *= 0.66; l = min(0.93, l * 0.88 + 0.17)
    elif s > 0.35: s *= 0.90; l = min(0.95, l * 0.92 + 0.07)
    else: l = min(0.985, l * 0.88 + 0.12)
    return colorsys.hls_to_rgb(h, l, s)
PIX = {}
def pixels(img):
    if img.name not in PIX:
        w, h = img.size; PIX[img.name] = (np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4), w, h)
    return PIX[img.name]
PLANT = ('tree', 'pine', 'bush', 'hedge', 'grass', 'foliage', 'flower')
def cell_id(n, cu, cv):
    if cv == 3 and cu >= 6: return IDS['glass']
    if n == 'house' and (cu, cv) == (2, 2): return IDS['roof']
    if n == 'house_door' and (cu, cv) == (5, 1): return IDS['door']
    if n == 'house_heart': return IDS['heart']
    if n in ('street_lantern', 'house') and (cu, cv) == (0, 3): return IDS['lamp']
    if n == 'fountain_water': return IDS['water']
    if n.startswith('flower') and not (cv == 1 and cu <= 1): return IDS['bloom']
    if n.startswith(PLANT) and cv == 1 and cu <= 2: return IDS['leaf']
    return 0
TT = {}   # 이름 → [(오브젝트, 놓인 자리)]
def load(pack, file, rename=None):
    f = glob.glob(os.path.join(ROOT, pack, '*', 'Assets', 'gltf', file + '.gltf'))[0]
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]; top = rename or file; TT[top] = []
    for o in new:
        if o.type != 'MESH': continue
        base = o.name.split('.')[0]; nm = base.replace(file, top, 1) if base.startswith(file) else base
        me = o.data; img = next(n.image for n in me.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE')
        a, w, h = pixels(img); uv = me.uv_layers.active.data
        col = me.vertex_colors.new(name='Col').data; pid = me.attributes.new('pid', 'INT', 'FACE').data
        for p in me.polygons:
            ids = []
            for li in p.loop_indices:
                u, v = uv[li].uv; u %= 1.0; v %= 1.0
                px = a[min(h - 1, int(v * h)), min(w - 1, int(u * w))]
                c = grade((float(px[0]), float(px[1]), float(px[2]))); col[li].color = (c[0], c[1], c[2], 1)
                ids.append(cell_id(nm, min(7, int(u * 8)), min(3, int((1 - v) * 4))))
            pid[p.index].value = max(set(ids), key=ids.count)
        mw = o.matrix_world.copy(); loc = mw.to_translation(); rot = mw.copy(); rot.translation = (0, 0, 0); me.transform(rot)
        o.parent = None; o.matrix_world = Matrix.Translation(loc); o.name = nm
        TT[top].append((o, Matrix.Translation(loc)))
for f in ['house', 'bench_A', 'cobblestones', 'fence_straight', 'fence_straight_long', 'fence_open', 'foliage_A', 'foliage_B', 'letter', 'mailbox', 'package']: load('house', f)
load('house', 'tree', 'pine'); load('house', 'tree_large', 'pine_large')
for f in ['bench', 'bird', 'bush', 'bush_large', 'cobble_stones', 'cobble_stones_large', 'flower_A', 'flower_B', 'fountain', 'grass_A', 'grass_B', 'hedge_corner', 'hedge_straight', 'hedge_straight_long', 'street_lantern', 'tree', 'tree_large']: load('park', f)

# ───────── 2. 직접 만드는 소품 ─────────
MY = {}
def reg(ob, loc=None): MY[ob.name] = ob; return ob
STONE = ('#DAD6E4', '#A7A2BC'); PLASTER = ('#FFFDF9', '#EFE3E4'); WHITE = ('#FFFFFF', '#E2DBEA'); WOOD = ('#CF9A6E', '#A06E4E')
ROOF = ('#F09A5C', '#D8532A'); DOOR = ('#5CBFEA', '#2B86C9'); GLASS = ('#CFEAF6', '#8FBFDB'); LAMPC = ('#FFF3C9', '#FFDD96'); GOLD = ('#FFE3A1', '#E6B25A')
PINK, PEACH, CREAM = ('#FFD3DA', '#F2A3B2'), ('#FFE3CC', '#F6BC97'), ('#FFFDF8', '#F1E2DC'); LEAFC = ('#A9D79A', '#6FB57C')

def arch(w, h, n=11):
    r = w / 2; zc = h - r
    return [(-r, 0)] + [(-r * math.cos(t), zc + r * math.sin(t)) for t in [math.pi * i / (n - 1) for i in range(n)]] + [(r, 0)]
def door(k, y, z, w=1.5, h=2.35, knob=1):
    k.prism([(x, q + z) for x, q in arch(w, h)], y - .10, y + .30, DOOR, bevel=.03, seg=1, pid='door')
    k.tube([(x * 1.10, y - .07, q * 1.03 + z) for x, q in arch(w, h)], .165, WHITE, seg=8)
    k.ball((0, y - .10, z + h * .70), (.33, .07, .33), GLASS, seg=14, ring=8, pid='glass')
    k.tube([(math.cos(a) * .34, y - .13, z + h * .70 + math.sin(a) * .34) for a in [math.tau * i / 16 for i in range(17)]], .06, WHITE, seg=6, cap=False)
    k.ball((knob * w * .33, y - .17, z + h * .42), (.10, .10, .10), GOLD, seg=8, ring=6, pid='gold')
def round_window(k, y, z, r, box=True, rnd=None):
    k.ball((0, y - .01, z), (r, .07, r), GLASS, seg=16, ring=8, pid='glass')
    k.tube([(math.cos(a) * r, y - .05, z + math.sin(a) * r) for a in [math.tau * i / 18 for i in range(19)]], .105, WHITE, seg=7, cap=False)
    k.box((0, y - .08, z), (.075, .07, r * 1.9), WHITE, bevel=.012, seg=1); k.box((0, y - .08, z), (r * 1.9, .07, .075), WHITE, bevel=.012, seg=1)
    if box: flower_box(k, y, z - r - .28, r * 2.1, rnd)
def flower_box(k, y, z, w, rnd):
    k.box((0, y - .20, z), (w, .36, .30), WOOD, bevel=.05)
    n = max(3, int(w / .30))
    for i in range(n):
        x = (i + .5) / n * w - w / 2; k.ball((x, y - .22, z + .20), (.17, .16, .14), LEAFC, seg=8, ring=5, pid='leaf')
        k.ball((x + rnd.uniform(-.04, .04), y - .30, z + .30 + rnd.uniform(0, .05)), (.12, .11, .11), rnd.choice([PINK, PEACH, CREAM]), seg=8, ring=5, pid='bloom')
def steps(k, y):
    for r, h in ((1.30, .20), (.95, .40)): k.lathe([(0, 0), (r, 0), (r + .04, .05), (r, h), (0, h)], STONE, loc=(0, y, 0), seg=22)
def chimney(k, x, y, z, h):
    k.box((x, y, z + h / 2), (.66, .66, h), STONE, bevel=.05); k.box((x, y, z + h), (.92, .92, .24), WHITE, bevel=.06)

# 둥근 오두막
k = Kit('hut'); rnd = random.Random(3)
k.lathe([(0, 0), (2.62, 0), (2.68, .08), (2.68, .30), (2.58, .42), (0, .42)], STONE, seg=30)
k.lathe([(2.30, .38), (2.36, .9), (2.37, 1.7), (2.32, 2.5), (2.24, 3.1)], PLASTER, seg=32)
for az in (-86, -26, 26, 86, 140, 180, 220):
    k.G = Matrix.Rotation(math.radians(az), 4, 'Z'); k.box((0, -2.34, 1.72), (.34, .26, 2.66), WHITE, bevel=.07)
k.G = Matrix.Identity(4)
k.lathe([(2.18, 2.92), (2.46, 2.95), (2.50, 3.06), (2.46, 3.18), (2.2, 3.22)], WHITE, seg=32)
for n, (r0, z0, r1, z1) in enumerate([(3.12, 2.92, 2.40, 3.86), (2.58, 3.56, 1.86, 4.52), (2.02, 4.24, 1.26, 5.18), (1.42, 4.92, .10, 6.20)]):
    m = (15, 12, 9, 7)[n]; w = lambda a, z, m=m, z0=z0, ph=n * .4: 1 + (.030 * math.cos(m * a + ph) if z < z0 + .2 else 0)
    k.lathe([(r0 * .80, z0 + .10), (r0 * .985, z0 - .06), (r0 + .03, z0 + .02), (r0, z0 + .15), (r1 + (r0 - r1) * .45, z0 + .15 + (z1 - z0) * .45), (r1, z1)], ROOF, seg=m * 4, pid='roof', wob=w)
k.ball((0, 0, 6.26), (.22, .22, .22), WHITE, seg=12, ring=8)
steps(k, -2.62); door(k, -2.42, .42)
for az in (-56, 56):
    k.G = Matrix.Rotation(math.radians(az), 4, 'Z'); round_window(k, -2.36, 2.02, .52, True, rnd)
k.G = Matrix.Identity(4); chimney(k, 1.22, .95, 3.8, 1.75)
reg(k.done(auto=48))

# 다락집
k = Kit('loft'); rnd = random.Random(8); UP = ('#FFF6EC', '#F6DFD3')
k.box((0, 0, .2), (3.95, 3.7, .42), STONE, bevel=.13); k.box((0, 0, 1.55), (3.30, 3.05, 2.4), ('#E9E4F1', '#C9C2DA'), bevel=.06)
for sx in (-1, 1):
    for sy in (-1, 1):
        k.box((sx * 1.62, sy * 1.50, 1.55), (.36, .36, 2.45), WHITE, bevel=.07); k.box((sx * 1.74, sy * 1.62, 3.80), (.32, .32, 1.9), WHITE, bevel=.06)
k.box((0, 0, 2.80), (3.92, 3.66, .30), WHITE, bevel=.09); k.box((0, 0, 3.80), (3.50, 3.26, 1.85), UP, bevel=.05)
k.box((0, 0, 4.78), (3.86, 3.62, .24), WHITE, bevel=.07)
k.prism([(-1.80, 4.84), (1.80, 4.84), (0, 6.95)], -1.58, 1.58, UP, bevel=.0)
th = math.degrees(math.atan2(2.80, 2.40))
for s in (-1, 1):
    for i in range(4):
        t = (i + .5) / 4; cx, cz = s * 2.42 * t, 7.18 - 2.82 * t; n = Vector((s * math.sin(math.radians(th)), 0, math.cos(math.radians(th)))) * (.02 + .025 * i)
        k.box((cx + n.x, 0, cz + n.z), (1.12, 4.25, .19), ROOF, bevel=.06, rot=(0, s * (th - 5), 0), pid='roof')
    k.box((s * 1.22, -2.02, 5.86), (3.60, .20, .24), WHITE, bevel=.05, rot=(0, s * th, 0))
k.tube([(0, -2.16, 7.20), (0, 2.16, 7.20)], .20, ROOF, seg=10, pid='roof')
round_window(k, -1.62, 5.62, .44, False)
steps(k, -1.85); door(k, -1.60, .40, 1.45, 2.2)
for x in (-.82, .82):
    k.G = Matrix.Translation((x, 0, 0))
    k.prism([(a, z + 3.20) for a, z in arch(.86, 1.22)], -1.70, -1.55, GLASS, pid='glass'); k.tube([(a, -1.72, z + 3.20) for a, z in arch(.90, 1.26)], .085, WHITE, seg=6)
    k.box((0, -1.74, 3.75), (.06, .06, 1.12), WHITE, bevel=.012, seg=1); k.box((0, -1.74, 3.72), (.84, .06, .06), WHITE, bevel=.012, seg=1)
k.G = Matrix.Identity(4); flower_box(k, -1.66, 3.02, 2.7, rnd)
for s in (-1, 1):
    k.G = Matrix.Rotation(math.radians(s * 90), 4, 'Z'); round_window(k, -1.68, 1.72, .46, False); round_window(k, -1.78, 3.86, .42, False)
k.G = Matrix.Identity(4); chimney(k, 1.02, .85, 5.3, 1.75)
for s in (-1, 1): k.ball((s * 1.12, -1.74, 2.16), (.15, .15, .18), LAMPC, seg=10, ring=7, pid='lamp'); k.lathe([(.20, .17), (.10, .28), (0, .33)], GOLD, loc=(s * 1.12, -1.74, 2.14), seg=10, pid='gold')
reg(k.done(auto=46))

# 섬 바탕
SHAPE = {}
def isle(name, rx, ry, seed, depth=2.5, N=64, power=2.5, rings=11):
    rnd = random.Random(seed); ph = [rnd.uniform(0, math.tau) for _ in range(6)]
    def shape(a):
        c, s = abs(math.cos(a)), abs(math.sin(a)); r = (c ** power + s ** power) ** (-1 / power)
        return r * (1 + .030 * math.sin(2 * a + ph[0]) + .020 * math.sin(3 * a + ph[1]))
    SHAPE[name] = (shape, rx, ry)
    lip = lambda a: .05 + .11 * (.5 + .5 * math.sin(6 * a + ph[3])) ** 1.5 + .05 * (.5 + .5 * math.sin(10 * a + ph[4]))
    k = Kit(name)
    def ring(t, r, z): return [t.verts.new((math.cos(a) * shape(a) * r * rx, math.sin(a) * shape(a) * r * ry, z(a) if callable(z) else z)) for a in [i / N * math.tau for i in range(N)]]
    t = bmesh.new(); R = []
    for i in range(1, rings + 1): q = i / rings; R.append(ring(t, .93 * q ** .9, .05 - .055 * q ** 3))
    R += [ring(t, .975, -.035), ring(t, .998, -.10), ring(t, 1.0, lambda a: -.15 - lip(a) * .5), ring(t, .985, lambda a: -.20 - lip(a)), ring(t, .94, lambda a: -.19 - lip(a) * .85)]
    c = t.verts.new((0, 0, .05))
    for i in range(N): t.faces.new((c, R[0][i], R[0][(i + 1) % N]))
    for a, b in zip(R, R[1:]):
        for i in range(N): j = (i + 1) % N; t.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.recalc_face_normals(t, faces=t.faces)
    g0, g1, g2 = hexc('#B9E19F'), hexc('#A0D58C'), hexc('#79BE7C')
    def grass(co, n):
        d = math.hypot(co.x / rx, co.y / ry); w = noise.noise(Vector((co.x * .8, co.y * .8, seed))) * .5 + .5
        return mix(mix(mix(g0, g1, smooth(d)), g0, .4 * w), g2, smooth((-.03 - co.z) / .22))
    k._add(t, Matrix.Identity(4), grass, 'grass')
    # 바위: 아래로 갈수록 좁아지는 뭉툭한 층
    t = bmesh.new(); M = N * 3 // 4
    def jag(a, z, amt): return 1 + amt * noise.noise(Vector((math.cos(a) * 1.7, math.sin(a) * 1.7, z * 1.1 + seed * 3.1)))
    prof = [(.95, -.10, 0), (.965, -.36, .03), (.955, -.60, .07), (.89, -.72, .10), (.87, -1.00, .13), (.74, -1.22, .16), (.68, -1.52, .19), (.49, -1.78, .22), (.38, -2.06, .24), (.18, -2.34, .26)]
    RR = []
    for r, z, amt in prof: RR.append([t.verts.new((math.cos(a) * shape(a) * r * jag(a, z, amt) * rx, math.sin(a) * shape(a) * r * jag(a, z, amt) * ry, z * depth / 2.5 + .35 * amt * noise.noise(Vector((math.cos(a) * 2.2, math.sin(a) * 2.2, z + seed))))) for a in [i / M * math.tau for i in range(M)]])
    tip = t.verts.new((0, 0, -depth))
    for a, b in zip(RR, RR[1:]):
        for i in range(M): j = (i + 1) % M; t.faces.new((a[i], b[i], b[j], a[j]))
    for i in range(M): t.faces.new((RR[-1][i], tip, RR[-1][(i + 1) % M]))
    bmesh.ops.recalc_face_normals(t, faces=t.faces); r0, r1, r2 = hexc('#FFF6EA'), hexc('#F0E1D6'), hexc('#D9D0E6')
    def rock(co, n):
        band = .5 + .5 * math.sin(co.z * 8 / (depth / 2.5) + 2.0 * noise.noise(co * .7 + Vector((seed, 0, 0))))
        return mix(mix(r0, r1, .15 + .55 * band), r2, smooth((-co.z - .35) / 1.5))
    k._add(t, Matrix.Identity(4), rock, 'none'); return reg(k.done(auto=60))
isle('isle_a', 1.78, 1.56, 1); isle('isle_b', 1.70, 1.62, 2); isle('isle_c', 1.84, 1.52, 4)
isle('isle_main', 3.70, 3.15, 5, depth=3.6, N=96, power=2.3, rings=20)

k = Kit('slab'); k.box((0, 0, -.09), (1.24, .50, .18), ('#FFFDF7', '#DCD0D8'), bevel=.085, seg=3); reg(k.done(auto=50))
k = Kit('plank'); k.box((0, 0, -.05), (.185, .94, .10), ('#F6D09A', '#C28A5B'), bevel=.034, seg=2)
for y in (-.34, .34): k.ball((0, y, .001), (.020, .020, .010), '#A8764F', seg=6, ring=4)
reg(k.done(auto=50))
k = Kit('post')
k.lathe([(0, 0), (.085, .0), (.09, .06), (.066, .11), (.060, .52), (.085, .55), (.085, .61), (0, .63)], WHITE, seg=12)
k.ball((0, 0, .72), (.098, .098, .11), LAMPC, seg=12, ring=8, pid='lamp'); k.lathe([(.11, .80), (.055, .87), (0, .90)], GOLD, seg=12, pid='gold'); reg(k.done(auto=50))

# 종이 달린 흰 문
k = Kit('gate'); rnd = random.Random(11)
for s in (-1, 1): k.box((s * .86, 0, .11), (.52, .52, .22), WHITE, bevel=.05); k.box((s * .86, 0, 1.02), (.33, .33, 1.66), WHITE, bevel=.06); k.box((s * .86, 0, 1.88), (.47, .47, .14), WHITE, bevel=.045)
k.tube([(math.cos(a) * .86, 0, 1.95 + math.sin(a) * .86) for a in [math.pi * i / 22 for i in range(23)]], .165, WHITE, seg=12)
k.box((0, 0, 2.95), (.24, .24, .16), WHITE, bevel=.05); k.box((0, 0, 3.24), (.075, .075, .50), GOLD, bevel=.018, pid='gold'); k.box((0, 0, 3.31), (.30, .075, .075), GOLD, bevel=.018, pid='gold')
def rose(p, r, c): k.ball(p, (r, r * .92, r * .9), c, seg=9, ring=6, pid='bloom'); k.ball((p[0], p[1] - r * .45, p[2] + r * .12), (r * .55, r * .6, r * .55), (c[0], c[0]), seg=7, ring=4, pid='bloom')
for i in range(34):
    if i < 22: a = math.pi * (i + .5) / 22; c = Vector((math.cos(a) * .86, 0, 1.95 + math.sin(a) * .86)); out = Vector((math.cos(a), 0, math.sin(a)))
    else: s = -1 if i % 2 else 1; c = Vector((s * .86, 0, 1.86 - (i - 22) // 2 * .27)); out = Vector((s, 0, 0))
    p = c + out * .10 + Vector((rnd.uniform(-.05, .05), -.17 - rnd.uniform(0, .04), rnd.uniform(-.05, .05)))
    k.ball(p + Vector((rnd.uniform(-.09, .09), .05, rnd.uniform(-.09, .09))), (.135, .07, .105), LEAFC, rot=(0, rnd.uniform(-60, 60), 0), seg=8, ring=5, pid='leaf')
    if rnd.random() < .86: rose(p, rnd.uniform(.066, .110), rnd.choice([PINK, PINK, PEACH, CREAM, CREAM]))
for s in (-1, 1):
    ang = s * 58; piv = Vector((s * .70, -.12, 0)); R = Matrix.Rotation(math.radians(ang), 4, 'Z')
    for n in range(4):
        h = 1.02 + [.0, .10, .17, .21][n]; q = piv + R @ Vector((-s * (.09 + n * .155), 0, 0)); k.box((q.x, q.y, .12 + h / 2), (.135, .055, h), WHITE, bevel=.022, rot=(0, 0, ang))
    for z in (.42, .92): q = piv + R @ Vector((-s * .32, -.035, 0)); k.box((q.x, q.y, z), (.62, .045, .075), WHITE, bevel=.016, rot=(0, 0, ang))
reg(k.done(auto=45))
k = Kit('bell')
k.lathe([(0, -.03), (.03, -.03), (.035, -.07), (.10, -.10), (.135, -.17), (.150, -.29), (.185, -.37), (.215, -.40), (.205, -.42), (.15, -.40), (0, -.36)], ('#FFE6A6', '#E2A84B'), seg=20, pid='bell')
k.ball((0, 0, -.43), (.045, .045, .05), ('#F5CB7A', '#C98F3C'), seg=10, ring=6, pid='bell'); k.tube([(0, 0, .06), (0, 0, -.04)], .022, '#D9A24A', seg=8, pid='bell'); reg(k.done(auto=50))

k = Kit('garland')
for s in (-1, 1): k.lathe([(0, 0), (.055, 0), (.05, 1.75), (.075, 1.78), (.075, 1.85), (0, 1.90)], WHITE, loc=(s * 1.30, 0, 0), seg=10)
sag = lambda x: 1.74 - .42 * (1 - (x / 1.30) ** 2)
k.tube([(x, 0, sag(x)) for x in [(-1.30 + 2.60 * i / 24) for i in range(25)]], .014, '#EADFD2', seg=6)
FL = [('#FFC9C2', '#F28F87'), ('#FFE9A8', '#F6C255'), ('#BFE6F7', '#7DBFE3'), ('#CDEBBF', '#8CCB86'), ('#E2D3F5', '#B79BDD')]
for i in range(9): x = -1.04 + 2.08 * i / 8; z = sag(x); w = .125; k.prism([(x - w, z), (x + w, z), (x + .012, z - .27), (x - .012, z - .27)], -.012, .012, FL[i % 5])
reg(k.done(auto=40))
# 떠다니는 작은 돌
k = Kit('pebble'); s = Surf((0, 0, 0), [((0, 0, 0), (.24, .20, .15)), ((.07, .03, -.09), (.13, .12, .13))], .12)
k.blob(s, lambda co, n: mix(hexc('#A6D891'), mix(hexc('#FFF6EA'), hexc('#D9D0E6'), smooth(-co.z / .2)), smooth((.075 - co.z) / .05)), seg=14, ring=10); reg(k.done(auto=60))
# 꽃다발 · 찻잔 (문 앞 선물)
k = Kit('bridge_flower'); rnd = random.Random(5)
k.lathe([(0, 0), (.10, 0), (.13, .06), (.15, .20), (.12, .22), (0, .20)], ('#FFF3E4', '#EBCDB4'), seg=14)
for i in range(9): a = i * 2.4; r = .05 + .028 * i ** .7; k.ball((math.cos(a) * r, math.sin(a) * r, .25), (.075, .075, .05), LEAFC, seg=7, ring=4, pid='leaf'); k.ball((math.cos(a) * r, math.sin(a) * r, .31 + rnd.uniform(-.02, .03)), (.062, .062, .055), [PINK, CREAM, PEACH][i % 3], seg=8, ring=5, pid='bloom')
reg(k.done(auto=50))
# 꽃밭의 꽃 한 송이: 꽃잎은 흰색으로 두고, 화면에서 송이마다 빛깔을 조금씩 다르게 한다. 어느 기도의 꽃인지는 모양으로도 색으로도 드러내지 않는다
k = Kit('bed_bloom'); fu = Vector((0, -.62, .78)).normalized(); fx = Vector((1, 0, 0)); fy = fu.cross(fx); c = Vector((.012, -.030, .30))
k.tube([(0, 0, -.02), (.010, .004, .12), (.012, -.006, .22), tuple(c - fu * .02)], .014, ('#A5D490', '#6FB071'), seg=5, pid='leaf')
for a, z, r in ((25, .055, .105), (165, .075, .100), (265, .045, .085)): d = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), .55)).normalized(); k.ball(Vector((0, 0, z)) + d * r * .85, (r, .040, .020), LEAFC, rot=(0, -28, a), seg=6, ring=4, pid='leaf')
for i in range(6):
    a = i / 6 * math.tau + .26; d = fx * math.cos(a) + fy * math.sin(a); m = Matrix((d, fu.cross(d), fu)).transposed().to_4x4(); m.translation = c + d * .068 + fu * .012
    k.ball((0, 0, 0), (.062, .047, .020), ('#FFFFFF', '#F1E7EE'), mat=m @ Matrix.Rotation(-.30, 4, 'Y'), seg=10, ring=5, pid='bloom')
k.ball(c + fu * .026, (.034, .034, .034), ('#FFE59A', '#F3BE5C'), seg=8, ring=5)
reg(k.done(auto=60))
k = Kit('gift_flower'); rnd = random.Random(5)
k.lathe([(0, 0), (.10, 0), (.13, .06), (.15, .20), (.12, .22), (0, .20)], ('#FFF3E4', '#EBCDB4'), seg=24)
for i in range(9): a = i * 2.4; r = .05 + .028 * i ** .7; k.ball((math.cos(a) * r, math.sin(a) * r, .25), (.075, .075, .05), LEAFC, seg=14, ring=8, pid='leaf'); k.ball((math.cos(a) * r, math.sin(a) * r, .31 + rnd.uniform(-.02, .03)), (.062, .062, .055), [PINK, CREAM, PEACH][i % 3], seg=16, ring=10, pid='bloom')
reg(k.done(auto=50))
k = Kit('gift_tea')
k.lathe([(0, 0), (.20, .0), (.22, .02), (.20, .035), (0, .03)], WHITE, seg=30); k.lathe([(0, .03), (.07, .035), (.12, .09), (.135, .19), (.12, .19), (.11, .165), (0, .165)], ('#FFFFFF', '#DCE8F4'), seg=28)
k.lathe([(0, .166), (.112, .166)], '#D79A62', seg=28); k.tube([(.12, 0, .16), (.19, 0, .15), (.195, 0, .10), (.12, 0, .075)], .017, WHITE, seg=9); reg(k.done(auto=50))
k = Kit('gift_lamp')   # 작은 등불: 주님이 함께하세요
BLUE = ('#7FB3D6', '#A9D0E8')
k.lathe([(0, 0), (.118, 0), (.128, .012), (.128, .036), (.104, .048), (.082, .054)], BLUE, seg=24)
k.lathe([(.078, .052), (.096, .085), (.100, .135), (.092, .185), (.072, .214)], ('#FFD98C', '#FFF1C4'), seg=20, pid='lamp')
for a in range(4):
    t = math.radians(45 + a * 90); k.tube([(math.cos(t) * r, math.sin(t) * r, z) for r, z in ((.086, .046), (.106, .09), (.110, .135), (.101, .188), (.076, .220))], .0105, '#8FBEDC', seg=7)
k.lathe([(.104, .208), (.116, .218), (.100, .240), (.054, .272), (.022, .284), (0, .286)], BLUE, seg=24)
k.tube([(math.cos(math.radians(d)) * .052, 0, .300 + math.sin(math.radians(d)) * .052) for d in range(-30, 211, 20)], .0105, '#F2C879', seg=8, pid='gold')
reg(k.done(auto=50))

# ── 동물 ──
HEADC = (0, 0, .795)
def head_surf(cheek=.030, r=(.392, .340, .325)): return Surf(HEADC, [(HEADC, r), ((-.170, -.135, .700), (.205, .178, .165)), ((.170, -.135, .700), (.205, .178, .165))], .16)
def body_surf(r=(.272, .238, .30)): return Surf((0, 0, .305), [((0, 0, .305), r), ((0, -.03, .20), (.268, .235, .19))], .12)
def on(surf, k, az, el, size, color, seg=12, ring=8, lift=0.0, tilt=0, pid='none'):
    d = direc(az, el); p = surf.at(d, lift); n = surf.normal(p); x = Vector((0, 0, 1)).cross(-n).normalized() * -1; z = x.cross(n); 
    if z.z < 0: z = -z; x = -x
    M = Matrix((x, -n, z)).transposed().to_4x4(); M = Matrix.Translation(p) @ M @ Matrix.Rotation(math.radians(tilt), 4, 'Y')
    k.ball(None, size, color, seg=seg, ring=ring, pid=pid, mat=M); return p, M
def face(k, H, muzzle, nose='#3A3340', eye='#2B2934', mz=.712, my=-.300, blush='#FFB3AE', eaz=25, eel=3.5):
    MZ = (.142, .086, .100)
    if muzzle: k.ball((0, my, mz), MZ, muzzle, seg=18, ring=11)
    fy = lambda x, z: my - MZ[1] * math.sqrt(max(.02, 1 - (x / MZ[0]) ** 2 - ((z - mz) / MZ[2]) ** 2))
    k.ball((0, fy(0, mz + .045) - .004, mz + .046), (.046, .028, .031), nose, seg=12, ring=7)
    pts = []
    for i in range(17): x = -.052 + .104 * i / 16; z = mz - .012 - .026 * abs(math.sin(math.pi * x / .052)); pts.append((x, fy(x, z) - .001, z))
    k.tube(pts, .0085, '#5B4A52', seg=5)
    for s in (-1, 1):
        p, M = on(H, k, s * eaz, eel, (.047, .026, .070), eye, seg=12, ring=9, lift=-.004, tilt=s * 3)
        k.ball(None, (.0155, .008, .020), '#FFFFFF', seg=8, ring=5, mat=M @ Matrix.Translation((.013, -.022, .028))); k.ball(None, (.008, .005, .010), '#D9E6F5', seg=6, ring=4, mat=M @ Matrix.Translation((-.014, -.0235, -.026)))
        if blush: k.patch(H, s * 43, -11, 8.5, 5.2, blush, seg=16, off=.004)
def limbs(name, c, feet, arm=(.068, .076, .132)):
    for s, n in ((-1, 'L'), (1, 'R')):
        k = Kit(name + '_arm' + n); k.ball((s * .262, -.035, .355), arm, c, rot=(0, -s * 24, 0), seg=10, ring=8); reg(k.done(pivot=(s * .215, -.01, .46), auto=60))
        k = Kit(name + '_foot' + n); k.ball((s * .125, -.065, .060), (.096, .138, .064), feet, seg=12, ring=7); reg(k.done(pivot=(s * .125, 0, .10), auto=60))
def headdone(k): return reg(k.done(pivot=(0, 0, .56), auto=60))
def belly(k, B, c, w=33, h=38): k.patch(B, 0, -9, w, h, c, seg=26, off=.007)
B = body_surf(); H = head_surf()
# 토끼
C = ('#FFFDFB', '#F1E4E6'); n = 'rabbit'
k = Kit(n + '_body'); k.blob(B, C, seg=22, ring=14); k.ball((0, .245, .24), (.095, .085, .09), '#FFFFFF', seg=10, ring=7); reg(k.done(auto=60)); limbs(n, C, ('#FFFDFA', '#EBDDDF'))
k = Kit(n + '_head'); k.blob(H, C); face(k, H, '#FFFFFF', nose='#F08C99')
for s in (-1, 1): k.ball((s * .135, .02, 1.250), (.088, .058, .265), C, rot=(0, s * 9, 0), seg=14, ring=11); k.ball((s * .137, -.024, 1.257), (.052, .040, .200), ('#FFC7CB', '#FFB1BA'), rot=(0, s * 9, 0), seg=12, ring=9)
headdone(k)
# 곰
C = ('#DBA97D', '#B57F58'); n = 'bear'
k = Kit(n + '_body'); k.blob(B, C, seg=22, ring=14); belly(k, B, '#F6DFC2'); k.ball((0, .235, .22), (.065, .06, .06), C, seg=10, ring=6); reg(k.done(auto=60)); limbs(n, C, ('#C98F64', '#A36E48'))
k = Kit(n + '_head'); k.blob(H, C); face(k, H, '#F8E3C8', blush='#F09C86')
for s in (-1, 1): k.ball((s * .262, .02, 1.055), (.118, .070, .115), C, rot=(0, s * 20, 0)); k.ball((s * .260, -.030, 1.053), (.070, .046, .068), '#F5CDAE', rot=(0, s * 20, 0), seg=12, ring=8)
headdone(k)
# 어린양
C = ('#FFFFFE', '#F1EAF1'); F = ('#FCE6D4', '#F1CDB4'); n = 'lamb'; rnd = random.Random(5); dv = lambda az, el: tuple(direc(az, el)); ang = lambda a, b: math.degrees(math.acos(max(-1, min(1, sum(p * q for p, q in zip(a, b))))))
# 몸: 고르게 편 털뭉치 서른 개를 한 겹으로
fb = spread([], 30, seed=8); k = Kit(n + '_body'); k.fleece((0, .008, .322), (.238, .208, .252), [(p, .86, .104 * rnd.uniform(.93, 1.09)) for p in fb], C); k.ball((0, .262, .27), (.080, .074, .078), C, seg=12, ring=8); reg(k.done(auto=60)); limbs(n, F, ('#8E7C86', '#6C5C68'))
LH = Surf(HEADC, [((0, 0, .785), (.352, .325, .305)), ((-.150, -.130, .700), (.185, .175, .155)), ((.150, -.130, .700), (.185, .175, .155))], .15)
# 머리: 이마를 따라 아치로 일곱 뭉치, 나머지는 뒤통수까지 고르게. 얼굴 쪽 속심은 살 아래로 낮춘다
ARC = [(0, 44, .138), (31, 37, .126), (-31, 37, .126), (57, 20, .120), (-57, 20, .120), (76, -4, .112), (-76, -4, .112)]; arc = [dv(a, e) for a, e, r in ARC]
def woolly(d):
    az = abs(math.degrees(math.atan2(d[0], -d[1]))); el = math.degrees(math.asin(max(-1, min(1, d[2]))))
    return min(ang(d, a) for a in arc) >= 30 and not (az < 82 and el < 52 - (az / 82) ** 2 * 50) and el > -44
def brow(d):
    az = np.degrees(np.arctan2(d[:, 0], -d[:, 1])); el = np.degrees(np.arcsin(np.clip(d[:, 2], -1, 1))); x = np.clip((np.abs(az / 74) ** 2 + (np.clip(el + 6, 0, 90) / 40) ** 2 - .75) / .55, 0, 1); return .70 + .30 * x * x * (3 - 2 * x)
k = Kit(n + '_head'); k.blob(LH, F, seg=24, ring=16); face(k, LH, '#FFF3E8', nose='#C98585'); rnd = random.Random(5)
k.fleece((0, .032, .852), (.338, .308, .256), [(a, .86, r) for a, (_, _, r) in zip(arc, ARC)] + [(p, .84, .134 * rnd.uniform(.93, 1.09)) for p in spread(arc, 19, woolly)], C, hide=LH, shrink=brow)
for s in (-1, 1): k.ball((s * .418, -.015, .782), (.128, .054, .072), F, rot=(0, s * 27, 0), seg=14, ring=9); k.ball((s * .418, -.043, .778), (.084, .036, .043), '#FFBDB9', rot=(0, s * 27, 0), seg=12, ring=8)
headdone(k)
# 고양이
C = ('#FFD7A2', '#F2AF6C'); n = 'cat'
k = Kit(n + '_body'); k.blob(B, C, seg=22, ring=14); belly(k, B, '#FFF6E6')
P = [(0, .18, .14), (.02, .28, .13), (.05, .37, .17), (.08, .42, .26), (.09, .43, .37), (.07, .41, .47), (.04, .37, .54)]; k.tube(P, lambda t: .060 - .010 * t, C, seg=10); k.ball(P[-1], (.055, .055, .055), '#FFF3DF', seg=10, ring=7); reg(k.done(auto=60)); limbs(n, C, ('#FFF3DF', '#F1DCC0'))
k = Kit(n + '_head'); k.blob(H, C); face(k, H, '#FFF8EC', nose='#F08C99', blush='#FFA08C')
for s in (-1, 1):
    k.lathe([(.150, -.04), (.122, .085), (.060, .190), (.018, .232), (0, .236)], C, loc=(s * .240, .005, 1.00), rot=(0, s * 20, 0), seg=14, scale=(1, .55, 1)); k.lathe([(.098, -.02), (.074, .070), (.034, .138), (0, .162)], '#FFC3BE', loc=(s * .238, -.040, 1.02), rot=(-4, s * 20, 0), seg=12, scale=(1, .52, 1))
for az in (-11, 0, 11): k.patch(H, az, 50 - abs(az) * .35, 2.6, 7.5, '#E39654', seg=12, off=.005)
headdone(k)
# 강아지
C = ('#FFF7EC', '#EDDCC8'); D = ('#C9956B', '#A2704A'); n = 'dog'
k = Kit(n + '_body'); k.blob(B, C, seg=22, ring=14); belly(k, B, '#FFFFFF'); k.tube([(0, .20, .24), (0, .28, .29), (0, .33, .36), (0, .345, .44)], lambda t: .056 - .016 * t, D, seg=10); k.ball((0, .345, .445), (.040, .040, .040), D, seg=8, ring=6); reg(k.done(auto=60)); limbs(n, C, ('#FFF6E9', '#E2CDB4'))
k = Kit(n + '_head'); k.blob(H, C); k.patch(H, 27, 6, 15, 17, D, roll=-12, seg=24, off=.004); face(k, H, '#FFFFFF')
for s in (-1, 1): k.ball((s * .378, .005, .800), (.082, .108, .205), D, rot=(0, -s * 12, 0), seg=14, ring=10)
headdone(k)
# 여우
C = ('#FFB27A', '#EC834C'); n = 'fox'
k = Kit(n + '_body'); k.blob(B, C, seg=22, ring=14); belly(k, B, '#FFF7EC'); k.ball((0, .345, .30), (.125, .205, .140), C, rot=(38, 0, 0), seg=14, ring=9); k.ball((0, .470, .435), (.094, .118, .102), '#FFF7EC', rot=(38, 0, 0), seg=12, ring=8); reg(k.done(auto=60)); limbs(n, C, ('#7A5148', '#5C3B37'))
k = Kit(n + '_head'); k.blob(H, C)
for s in (-1, 1): k.patch(H, s * 36, -14, 21, 13.5, '#FFF8EE', roll=s * 16, seg=26, off=.0035)
face(k, H, '#FFF9F0')
for s in (-1, 1):
    k.lathe([(.165, -.04), (.130, .105), (.062, .235), (.018, .288), (0, .294)], C, loc=(s * .232, .01, .985), rot=(0, s * 17, 0), seg=14, scale=(1, .55, 1)); k.lathe([(.102, -.02), (.078, .080), (.034, .170), (0, .205)], '#5C3B37', loc=(s * .230, -.044, 1.01), rot=(-4, s * 17, 0), seg=12, scale=(1, .50, 1))
headdone(k)
k = Kit('scarf'); k.tube([(math.cos(a) * .232, math.sin(a) * .208, .548 + .012 * math.sin(2 * a)) for a in [math.tau * i / 26 for i in range(27)]], .058, ('#FF9C8C', '#EE6F63'), seg=10, pid='scarf', cap=False)
k.box((.115, -.240, .43), (.105, .05, .20), ('#FF9C8C', '#EE6F63'), bevel=.022, rot=(6, 12, 0), pid='scarf'); reg(k.done(auto=60))
print('MODEL', round(time.time() - T0, 1), 's')

# ───────── 3. 꺼내기 · 섬 꾸미기 · 그늘 굽기 ─────────
CACHE = {}
def extract(ob):
    if ob.name in CACHE: return CACHE[ob.name]
    me = ob.data; me.use_auto_smooth = True; me.calc_normals_split(); me.calc_loop_triangles(); L = len(me.loops)
    vi = np.zeros(L, np.int32); me.loops.foreach_get('vertex_index', vi); nr = np.zeros(L * 3, np.float32); me.loops.foreach_get('normal', nr)
    co = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co)
    cl = np.zeros(L * 4, np.float32); me.vertex_colors['Col'].data.foreach_get('color', cl)
    pid = np.zeros(len(me.polygons), np.int32); me.attributes['pid'].data.foreach_get('value', pid)
    st = np.zeros(len(me.polygons), np.int32); tt = st.copy(); me.polygons.foreach_get('loop_start', st); me.polygons.foreach_get('loop_total', tt)
    tri = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tri)
    CACHE[ob.name] = (co.reshape(-1, 3)[vi], nr.reshape(-1, 3), cl.reshape(-1, 4)[:, :3], np.repeat(pid, tt)[np.argsort(np.concatenate([np.arange(s, s + n) for s, n in zip(st, tt)]))] if len(st) else pid, tri.reshape(-1, 3))
    return CACHE[ob.name]

class Soup:
    def __init__(s, name): s.name = name; s.P, s.N, s.C, s.I, s.T = [], [], [], [], []; s.n = 0; s.extras = {}
    def add(s, ob, M=None, tint=None):
        P, N, C, I, T = extract(ob)
        if M is not None:
            m = np.array(M); P = P @ m[:3, :3].T + m[:3, 3]; q = m[:3, :3] / np.linalg.norm(m[:3, 0]); N = N @ q.T
        if tint: C = tint(C.copy(), I)
        s.P.append(P); s.N.append(N); s.C.append(C); s.I.append(I); s.T.append(T + s.n); s.n += len(P); return s
    def flat(s): return [np.concatenate(x) for x in (s.P, s.N, s.C, s.I, s.T)]

DIRS = []
for i in range(36):
    u = (i + .5) / 36; a = i * 2.39996; r = math.sqrt(u); DIRS.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
def bake(P, N, T, dist, floor=None):
    """꼭짓점마다 36줄기를 쏘아 가려진 만큼 어둡게 (0 가림 ~ 1 트임)"""
    verts = [tuple(p) for p in P.tolist()]; polys = [tuple(t) for t in T.tolist()]
    if floor: z = floor; n = len(verts); verts += [(-50, -50, z), (50, -50, z), (50, 50, z), (-50, 50, z)]; polys += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    tree = BVHTree.FromPolygons(verts, polys, all_triangles=True); ao = np.ones(len(P), np.float32)
    for i in range(len(P)):
        n = Vector(N[i]); 
        if n.length < .1: continue
        n.normalize(); t = n.orthogonal().normalized(); b = n.cross(t); o = Vector(P[i]) + n * .006; s = 0.0
        ph = (i * .618) % 1 * 6.283; cp, sp = math.cos(ph), math.sin(ph)
        for x, y, z in DIRS:
            x, y = x * cp - y * sp, x * sp + y * cp
            h = tree.ray_cast(o, t * x + b * y + n * z, dist)
            if h[0] is not None: s += (1 - h[3] / dist) ** .8 if h[1].dot(n) < .999 or True else 0
        ao[i] = 1 - s / len(DIRS)
    return ao
def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
SHADE = np.array([.60, .55, .74], np.float32)   # 그늘은 회색이 아니라 옅은 보라

nodes, meshes, accs, views, blob, stat = [], [], [], [], bytearray(), []
def push(data, target, **acc):
    while len(blob) % 4: blob.append(0)
    views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(data), target=target, **({'byteStride': acc.pop('stride')} if 'stride' in acc else {})))
    blob.extend(data); accs.append(dict(bufferView=len(views) - 1, **acc)); return len(accs) - 1
def export(name, soup, loc=(0, 0, 0), ao=.35, floor=None, extras=None, Q=2048.0):
    P, N, C, I, T = soup.flat()
    p16 = np.round(np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1) * Q); 
    if np.abs(p16).max() > 32700: Q = Q * 32000 / np.abs(p16).max(); p16 = np.round(np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1) * Q)
    n8 = np.clip(np.round(np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1) * 127), -127, 127); c8 = np.round(np.clip(C, 0, 1) * 255)
    key = np.concatenate([p16.astype(np.int32), n8.astype(np.int32), c8.astype(np.int32), I[:, None].astype(np.int32)], 1)
    uq, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1); idx = inv[T]
    idx = idx[(idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])]
    UP = np.stack([uq[:, 0], -uq[:, 2], uq[:, 1]], 1) / Q; UN = np.stack([uq[:, 3], -uq[:, 5], uq[:, 4]], 1) / 127.0
    col = lin(uq[:, 6:9] / 255.0)
    if ao:
        a = bake(UP, UN, idx, ao, floor); a = np.clip((a - .12) / .88, 0, 1) ** 1.15; a = np.maximum(a, .16)
        keep = np.isin(uq[:, 9], [IDS['lamp']]); a = np.where(keep, 1, a); col = col * (SHADE + (1 - SHADE) * a[:, None]) * (.80 + .20 * a[:, None])
    nv = len(uq); A = np.zeros((nv, 4), np.int16); A[:, :3] = uq[:, :3]; Bn = np.zeros((nv, 4), np.int8); Bn[:, :3] = uq[:, 3:6]
    Cc = np.zeros((nv, 4), np.uint8); Cc[:, :3] = np.clip(np.round(col * 255), 0, 255); Cc[:, 3] = uq[:, 9]
    ia = push(A.tobytes(), 34962, stride=8, componentType=5122, count=nv, type='VEC3', min=[int(x) for x in A[:, :3].min(0)], max=[int(x) for x in A[:, :3].max(0)])
    ib = push(Bn.tobytes(), 34962, stride=4, componentType=5120, normalized=True, count=nv, type='VEC3'); ic = push(Cc.tobytes(), 34962, stride=4, componentType=5121, normalized=True, count=nv, type='VEC4')
    ii = push(idx.astype(np.uint16 if nv < 65536 else np.uint32).tobytes(), 34963, componentType=5123 if nv < 65536 else 5125, count=int(idx.size), type='SCALAR')
    meshes.append(dict(name=name, primitives=[dict(attributes=dict(POSITION=ia, NORMAL=ib, COLOR_0=ic), indices=ii, material=0)]))
    nodes.append(dict(name=name, mesh=len(meshes) - 1, translation=[round(loc[0], 5), round(loc[2], 5), round(-loc[1], 5)], scale=[1 / Q] * 3, extras=extras or {})); stat.append((name, nv, len(idx)))
def g3(p): return [round(p[0], 4), round(p[2], 4), round(-p[1], 4)]   # 블렌더 좌표 → 화면 좌표

S = .27
def blossom(c, I):
    m = I == IDS['leaf']; lum = c[m].mean(1, keepdims=True); t = np.clip((lum - .35) / .5, 0, 1); c[m] = np.array(hexc('#EFA3B8')) * (1 - t) + np.array(hexc('#FFDDE4')) * t; return c
def whitefence(c, I): l = c.mean(1, keepdims=True); c[:] = np.array(hexc('#D9CFE2')) * (1 - np.clip(l * 1.5 - .3, 0, 1)) + np.array(hexc('#FFFFFF')) * np.clip(l * 1.5 - .3, 0, 1); return c
def compose(name, base, items, dock_x=0.0, top=2.0, dist=.85, extras=None):
    s = Soup(name); isl = MY[base]; s.add(isl); P, N, C, I, T = extract(isl)
    tree = BVHTree.FromPolygons([tuple(p) for p in P.tolist()], [tuple(t) for t in T.tolist()], all_triangles=True)
    def gz(x, y): h = tree.ray_cast(Vector((x, y, 5)), Vector((0, 0, -1))); return h[0].z if h[0] else 0
    lamps = []
    for it in items:
        n, x, y, rot, sc = it[:5]; o = it[5] if len(it) > 5 else {}
        M = Matrix.Translation((x, y, (0 if o.get('flat') else gz(x, y)) + o.get('z', 0))) @ Matrix.Rotation(math.radians(rot), 4, 'Z') @ Matrix.Scale(sc, 4)
        for ob, off in (TT[n] if n in TT else [(MY[n], Matrix.Identity(4))]): s.add(ob, M @ off, o.get('tint'))
        if n == 'street_lantern': lamps.append(g3(M @ Vector((0, 0, 3.62))) + [.62])
        if n == 'post': lamps.append(g3(M @ Vector((0, 0, .72))) + [.34])
    shape, rx, ry = SHAPE[base]; a = math.atan2(-1 / 1, dock_x / rx * 1.0) if dock_x else -math.pi / 2; edge = -shape(a) * ry * math.sqrt(max(0, 1 - (dock_x / rx) ** 2)) if dock_x else -shape(a) * ry
    ex = dict(dock=g3((dock_x, edge + .10, gz(dock_x, edge + .16))), top=g3((0, 0, top)), lamps=lamps, r=[rx, ry]); ex.update(extras or {})
    export(name, s, ao=dist, extras=ex); return gz
def scatter(seed, n, r, box, names, sc=(.45, .62), avoid=()):
    rnd = random.Random(seed); out = []
    while len(out) < n:
        x, y = rnd.uniform(box[0], box[1]), rnd.uniform(box[2], box[3])
        if any((x - ax) ** 2 + (y - ay) ** 2 < ar * ar for ax, ay, ar in avoid): continue
        out.append((rnd.choice(names), x, y, rnd.uniform(0, 360), rnd.uniform(*sc)))
    return out
FLW = ['flower_A', 'flower_B', 'flower_A', 'grass_B']; MID = [(0, -.55, .55)]
post2 = lambda e: [('post', -.42, e, 0, .74), ('post', .42, e, 0, .74)]
print('SOUP', round(time.time() - T0, 1), 's')
compose('islet_1', 'isle_a', [('house', -.10, .46, 0, S), ('cobblestones', 0, -1.02, 20, .30), ('mailbox', .78, -.86, 60, .32), ('tree_large', 1.18, .66, 30, .36), ('bush_large', -1.20, .62, 0, .50), ('bush', -1.32, .10, 50, .52), ('fence_straight', -1.02, -1.00, 8, .33), ('fence_straight', 1.02, -.16, -78, .33),
    ('foliage_B', .62, -.52, 0, .6), ('bench_A', -.98, -.42, 38, .26)] + post2(-1.34) + scatter(1, 9, 0, (-1.45, 1.45, -1.15, .1), FLW, avoid=[(0, -.7, .62), (-.98, -.42, .3)]), top=1.95)
compose('islet_2', 'isle_b', [('hut', .06, .46, 0, S * .92), ('cobble_stones', 0, -.86, 0, .46), ('mailbox', -.76, -.80, 118, .32), ('tree', -1.14, .55, 80, .44, dict(tint=blossom)), ('hedge_straight', 1.18, .30, 84, .30), ('hedge_straight', 1.10, -.42, 70, .26), ('bush', -1.26, -.10, 0, .5),
    ('foliage_A', .72, -.82, 0, .7)] + post2(-1.42) + scatter(2, 14, 0, (-1.35, 1.35, -1.2, .0), FLW, avoid=[(0, -.7, .58), (-.76, -.8, .2)]), top=1.95)
compose('islet_3', 'isle_c', [('loft', -.18, .42, 0, S * .90), ('cobblestones', -.10, -.90, 200, .30), ('pine_large', 1.16, .62, 10, .36), ('pine', 1.34, -.06, 40, .34), ('pine', -1.36, .66, 0, .36), ('mailbox', .60, -.90, 60, .32), ('bench', 1.02, -.62, -30, .27), ('bush_large', -1.24, -.02, 20, .42),
    ('fence_straight_long', -1.00, -.96, 10, .30)] + post2(-1.32) + scatter(3, 8, 0, (-1.5, 1.5, -1.1, .0), FLW, avoid=[(0, -.7, .6), (1.02, -.62, .36)]), top=2.15)
# 연못이 있는 섬
k = Kit('pond'); rnd = random.Random(9)
k.lathe([(0, .012), (.40, .012), (.46, .0)], ('#8FD6F2', '#6EC2EA'), seg=26, pid='water', scale=(1.12, .84, 1))
for i in range(17): a = i / 17 * math.tau + rnd.uniform(-.08, .08); r = rnd.uniform(.05, .085); k.ball((math.cos(a) * .53, math.sin(a) * .40, .010), (r * 1.15, r, r * .72), ('#FFFFFF', '#CFC9DC'), rot=(0, 0, rnd.uniform(0, 180)), seg=8, ring=5)
for x, y in ((.12, .08), (-.18, -.09), (-.04, .16)): k.ball((x, y, .016), (.065, .06, .008), ('#A6DB92', '#7CC47F'), seg=9, ring=4, pid='leaf')
k.ball((.13, .085, .045), (.034, .034, .026), PINK, seg=8, ring=5, pid='bloom'); reg(k.done(auto=50))
compose('islet_4', 'isle_c', [('house', .30, .52, -6, S * .94), ('cobblestones', .16, -.94, 60, .30), ('pond', -1.02, -.36, 12, 1.0), ('tree', -1.14, .66, 10, .46), ('mailbox', .92, -.74, 60, .32), ('bush', 1.42, .12, 0, .52), ('bush_large', 1.36, .62, 60, .42), ('grass_A', -.52, -.12, 0, .55), ('grass_A', -1.50, -.12, 90, .55)]
    + post2(-1.32) + scatter(4, 8, 0, (-1.45, 1.45, -1.15, .1), FLW, avoid=[(.1, -.7, .6), (-1.02, -.36, .66), (.92, -.74, .2)]), top=1.95)
compose('islet_5', 'isle_b', [('hut', -.10, .46, 0, S * .90), ('cobble_stones', 0, -.86, 90, .46), ('street_lantern', .92, -.62, 0, .30), ('fence_straight', -1.02, -.98, 14, .33), ('fence_straight', -1.38, -.30, 78, .33), ('tree_large', 1.10, .62, 90, .34), ('bush_large', -1.18, .58, 0, .44), ('mailbox', -.66, -.70, 118, .32), ('package', .62, -.26, 20, .24)]
    + post2(-1.42) + [('flower_A' if (i + j) % 2 else 'flower_B', -1.18 + i * .17, -.72 + j * .19, i * 40, .62) for i in range(3) for j in range(3)] + scatter(5, 5, 0, (.3, 1.35, -1.15, .1), FLW, avoid=[(0, -.7, .55), (.92, -.62, .15)]), top=1.9)
compose('islet_6', 'isle_a', [('loft', .14, .44, 0, S * .88), ('cobblestones', .06, -.92, 120, .30), ('tree', 1.24, .40, 40, .44, dict(tint=blossom)), ('tree', -1.12, .66, 140, .40, dict(tint=blossom)), ('mailbox', -.68, -.92, 118, .32), ('bench_A', -1.12, -.28, 46, .26), ('bush', 1.34, -.24, 0, .46), ('hedge_straight', 1.02, -.86, -24, .24)]
    + post2(-1.34) + scatter(6, 11, 0, (-1.5, 1.5, -1.15, .1), FLW, avoid=[(0, -.7, .6), (-1.12, -.28, .3)]), top=2.1)
print('ISLETS', round(time.time() - T0, 1), 's')

# 마을 섬: 분수에서 나온 물이 섬 가장자리로 흘러 구름으로 떨어진다
WAY = [(-1.42, .02), (-1.74, -.34), (-2.05, -.90), (-2.36, -1.55), (-2.68, -2.24)]
def spl(P, n=26):
    P = [Vector((*p, 0)) for p in P]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
    for i in range(1, len(P) - 2):
        for j in range(n // (len(P) - 3)): t = j / (n // (len(P) - 3)); a, b, c, d = P[i - 1:i + 3]; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]
# 물길은 둥근 땅 모양 그대로 따라 눕혀요 (평평하게 두면 가운데가 풀밭에 묻혀요). 섬 끝에서는 땅을 따라 꺾이지 않고 그대로 흘러 나가고, 돌은 끝까지 놓지 않아요
_P, _, _, _, _T = extract(MY['isle_main']); _g = BVHTree.FromPolygons([tuple(p) for p in _P.tolist()], [tuple(t) for t in _T.tolist()], all_triangles=True)
_z = lambda x, y: (lambda h: h[0].z if h[0] else 0)(_g.ray_cast(Vector((x, y, 5)), Vector((0, 0, -1))))
def _rim(x, y): shape, rx, ry = SHAPE['isle_main']; return math.hypot(x / rx, y / ry) / shape(math.atan2(y / ry, x / rx))   # 1 = 섬 끝
_zw = lambda x, y: max(_z(x, y) if _rim(x, y) < 1 else -1, -.045) - _z(0, 0)
k = Kit('stream'); W = spl(WAY); t = bmesh.new(); L, Rr = [], []; rnd = random.Random(12)
for i, p in enumerate(W):
    d = (W[min(i + 1, len(W) - 1)] - W[max(0, i - 1)]).normalized(); s = Vector((-d.y, d.x, 0)); w = .17 + .02 * math.sin(i * .7); a, b = p + s * w, p - s * w; L.append(t.verts.new(a + Vector((0, 0, .014 + _zw(a.x, a.y))))); Rr.append(t.verts.new(b + Vector((0, 0, .014 + _zw(b.x, b.y)))))
    if i % 2 == 0:
        for sg in (-1, 1):
            r = rnd.uniform(.05, .085); tw = rnd.uniform(0, 180); c = p + s * sg * (w + .035)
            if _rim(c.x, c.y) < .962: k.ball(c + Vector((0, 0, .008 + _zw(c.x, c.y))), (r * 1.2, r, r * .75), ('#FFFFFF', '#CFC9DC'), rot=(0, 0, tw), seg=8, ring=5)
for i in range(len(W) - 1): t.faces.new((L[i], Rr[i], Rr[i + 1], L[i + 1]))
bmesh.ops.recalc_face_normals(t, faces=t.faces); t.normal_update()
if sum(f.normal.z for f in t.faces) < 0: bmesh.ops.reverse_faces(t, faces=t.faces[:])   # 물 표면은 늘 위를 보게
k._add(t, Matrix.Identity(4), '#7FCBEE', 'water'); reg(k.done(auto=60))
# 광장 꽃밭: 앞쪽 오른편 가장자리를 따라 휘어진 꽃밭. 자리(BED)는 화면에서 끝난 기도마다 한 송이씩 채운다
BR, BW, BL = .770, .335, 1.74   # 섬 가운데에서 얼마나 바깥인지, 반너비, 길이
def bedp(l, w): a = math.radians(48.5 + l / BL * 37); k = BR + w / 3.40; return 3.70 * k * math.cos(a), -3.15 * k * math.sin(a)   # l: 오른쪽 끝 - ~ 길 쪽 끝 +, w: 안팎
CAP = BL / 2 - BW
def bedw(l): e = max(0, abs(l) - CAP) / BW; return BW * math.sqrt(max(0, 1 - e * e))   # 양 끝은 반원
k = Kit('flower_bed'); rnd = random.Random(21); t = bmesh.new(); rows = []; NQ, NW = 46, 9
for i in range(NQ + 1):
    l = -BL / 2 * math.cos(math.pi * i / NQ); w = max(.004, bedw(l)); rows.append([t.verts.new((*bedp(l, w * (j / (NW - 1) * 2 - 1)), 0)) for j in range(NW)])
for i, r in enumerate(rows):
    for j, v in enumerate(r): l = -BL / 2 * math.cos(math.pi * i / NQ); e = min(1, math.hypot(max(0, abs(l) - CAP) / BW, abs(j / (NW - 1) * 2 - 1) * bedw(l) / BW)); v.co.z = _z(v.co.x, v.co.y) + .010 + .085 * (1 - e ** 2.4)
for a, b in zip(rows, rows[1:]):
    for j in range(NW - 1): t.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
bmesh.ops.recalc_face_normals(t, faces=t.faces); t.normal_update()
if sum(f.normal.z for f in t.faces) < 0: bmesh.ops.reverse_faces(t, faces=t.faces[:])
k._add(t, Matrix.Identity(4), lambda co, n: mix(hexc('#C4A88F'), hexc('#DAC3AC'), .5 + .5 * noise.noise(co * 5)), 'none')
# 테두리 돌: 바깥 줄을 한 바퀴 돌며 같은 간격으로, 크기는 조금씩 다르게
ring = [bedp(l * (BL / 2 + .035), e * (max(0, bedw(l * BL / 2)) + .035)) for l, e in [(-math.cos(math.pi * i / 90), 1) for i in range(91)] + [(math.cos(math.pi * i / 90), -1) for i in range(1, 90)]]
seg = [math.dist(ring[i], ring[(i + 1) % len(ring)]) for i in range(len(ring))]; NS = round(sum(seg) / .152); step = sum(seg) / NS
for i in range(NS):
    d = (i + rnd.uniform(-.10, .10)) * step % sum(seg); j = 0
    while d > seg[j]: d -= seg[j]; j += 1
    p, q = ring[j], ring[(j + 1) % len(ring)]; u = d / max(1e-6, seg[j]); x, y = p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u; r = rnd.uniform(.064, .082)
    k.ball((x, y, _z(x, y) + .016), (r * 1.08, r * .96, r * rnd.uniform(.78, .95)), ('#FFFFFF', '#D3CCDF'), rot=(0, 0, math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))), seg=9, ring=6)
BED = []   # 꽃 자리: 네 줄로 엇갈려서, 가운데부터 바깥으로
for j, e in enumerate((-.225, -.075, .075, .225)):
    for i in range(-4, 5):
        l = (i + (.25 if j % 2 else -.25)) * .212
        if abs(l) > BL / 2 - .10 or abs(e) > bedw(l) - .075: continue
        x, y = bedp(l + rnd.uniform(-.018, .018), e + rnd.uniform(-.014, .014)); BED.append((x, y, abs(l) + (.05 if e > 0 else 0) + rnd.uniform(0, .20)))
BED.sort(key=lambda b: b[2]); print('BED', len(BED), 'stones', NS)
for i in range(40):   # 아직 꽃이 없는 자리에도 새순이 옅게 돋아 있다
    l = rnd.uniform(-.92, .92) * BL / 2; x, y = bedp(l, bedw(l) * rnd.uniform(-.74, .74)); z = _z(x, y) + .072; a = rnd.uniform(0, 360)
    for q in (0, 150): k.ball((x + math.cos(math.radians(a + q)) * .028, y + math.sin(math.radians(a + q)) * .028, z + .020), (.036, .017, .010), LEAFC, rot=(0, -32, a + q), seg=6, ring=4, pid='leaf')
reg(k.done(auto=60))
plaza = [('cobble_stones_large', math.cos(a) * r + .10, math.sin(a) * r * .8 - .55, a * 57 + 20, .46) for r, m in ((.0, 1), (.82, 6)) for a in [i / m * math.tau for i in range(m)]]
compose('home', 'isle_main', [('gate', 0, 1.78, 0, .86), ('fountain', -1.72, .52, 45, .44), ('stream', 0, 0, 0, 1, dict(z=.004)), ('flower_bed', 0, 0, 0, 1, dict(flat=True)), ('cobble_stones', 0, 1.18, 0, .5), ('cobble_stones', .03, .72, 40, .5), ('cobble_stones', 0, -2.12, 10, .5), ('cobble_stones', .02, -1.72, 80, .5),
    ('tree_large', -2.70, 1.22, 0, .46), ('pine_large', -1.95, 2.02, 30, .42), ('pine', -2.55, 1.88, 0, .40), ('tree_large', 2.72, 1.05, 70, .46), ('tree', 2.02, 1.94, 10, .46, dict(tint=blossom)), ('tree', 1.86, -.02, 60, .52, dict(tint=blossom)), ('tree', -1.25, 2.30, 50, .36, dict(tint=blossom)), ('pine', 1.36, 2.36, 30, .36),
    ('bench', 1.42, .58, 146, .30), ('bench_A', 2.52, -.36, -62, .28), ('street_lantern', -.98, -1.72, 0, .34), ('street_lantern', 1.00, -1.28, 0, .34), ('hedge_corner', 2.74, -.92, 180, .32), ('hedge_straight', -2.92, .22, 84, .32), ('bush_large', -3.02, -.55, 0, .50), ('bush_large', 3.10, .30, 0, .52), ('bush', -.98, 1.92, 0, .55), ('bush', 1.02, 1.90, 90, .55), ('bird', -1.02, -.02, 30, .62), ('bird', 2.60, -1.86, -62, .55)]
    + plaza + post2(-2.74) + scatter(20, 34, 0, (-3.0, 3.0, -2.3, 2.2), FLW, avoid=[(.1, -.55, 1.15), (0, 1.0, .5), (0, -1.9, .5), (-1.72, .52, 1.0), (-2.1, -1.1, .55), (-2.5, -1.9, .5), (1.86, -.02, .3), (2.5, -.4, .4), (1.4, .6, .35), (0, 1.8, .9), (2.40, -1.28, .60), (1.98, -1.72, .62), (1.40, -2.08, .55), (2.60, -1.86, .30)]), top=3.0, dist=1.1,
    extras=dict(bell=g3((0, 1.78, 2.62 * .86 + .02)), fall=[g3((*WAY[-2], 0)), g3((*WAY[-1], 0))], fountain=g3((-1.72, .52, 0)), bed=[g3((x, y, _z(x, y) + .070)) for x, y, _ in BED]))
print('HOME', round(time.time() - T0, 1), 's')

for n in ('slab', 'plank', 'garland', 'pebble', 'gift_flower', 'gift_tea', 'gift_lamp', 'bridge_flower', 'bed_bloom'): export(n, Soup(n).add(MY[n]), ao=.25)
export('bell', Soup('bell').add(MY['bell'], Matrix.Scale(.86, 4)), ao=.2); export('post', Soup('post').add(MY['post'], Matrix.Scale(.74, 4)), ao=.3)
for a in ('rabbit', 'bear', 'lamb', 'cat', 'dog', 'fox'):
    # 몸·머리·팔·발을 제자리에 놓고 그늘을 함께 구운 뒤, 움직이는 조각은 따로 / 구경하는 동물은 한 덩어리로
    whole = Soup(a)
    for p in ('body', 'head', 'armL', 'armR', 'footL', 'footR'): o = MY[f'{a}_{p}']; whole.add(o, Matrix.Translation(o.location))
    export(a, whole, ao=.34, floor=-.004)
    for p in ('body', 'head', 'armL', 'armR', 'footL', 'footR'): o = MY[f'{a}_{p}']; export(f'{a}_{p}', Soup(p).add(o), loc=o.location, ao=.30)
export('scarf', Soup('scarf').add(MY['scarf']), ao=.12)
js = dict(asset=dict(version='2.0', generator='SBC prayer island (Blender)', copyright='Props: Tiny Treats by Isa Lousberg (CC0); rest: SBC'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes,
          materials=[dict(name='toy', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.85))], accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(blob))])
while len(blob) % 4: blob.append(0)
js['buffers'][0]['byteLength'] = len(blob); jb = json.dumps(js, separators=(',', ':')).encode(); jb += b' ' * (-len(jb) % 4)
with open(OUT, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(jb) + 8 + len(blob))); f.write(struct.pack('<I4s', len(jb), b'JSON') + jb); f.write(struct.pack('<I4s', len(blob), b'BIN\0') + blob)
print('GLB', os.path.getsize(OUT), 'verts', sum(s[1] for s in stat), 'tris', sum(s[2] for s in stat), round(time.time() - T0, 1), 's')
for s in stat: print('STAT', *s)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'island.blend'))
