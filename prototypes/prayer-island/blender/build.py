# 기도 섬 모델 만들기 (블렌더 3.2, 명령 줄)
#   blender -b --factory-startup --python build.py -- <작업 폴더> <내보낼 .glb>
# 받은 소품: Tiny Treats 'Homely House', 'Pretty Park' (Isa Lousberg, CC0). 나머지(섬·집 두 채·문·다리·나무·동물)는 여기서 직접 만든다.
import bpy, bmesh, sys, os, glob, math, random, colorsys, time
import numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
ROOT = sys.argv[sys.argv.index('--') + 1]
OUT = sys.argv[sys.argv.index('--') + 2]
PART = sys.argv[sys.argv.index('--') + 3].split(',') if len(sys.argv) > sys.argv.index('--') + 3 else None   # 몇 조각만 얼른 구워 볼 때: vine,home,islet_4,mini …
want = lambda n: PART is None or any(n.startswith(p) for p in PART)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import Kit, Surf, IDS, hexc, mix, smooth
from glb import Glb, Soup, extract
import friends, garden, land, plants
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
def cell_id(n, cu, cv):
    if cv == 3 and cu >= 6: return IDS['glass']
    if n == 'house' and (cu, cv) == (2, 2): return IDS['roof']
    if n == 'house_door' and (cu, cv) == (5, 1): return IDS['door']
    if n == 'house_heart': return IDS['heart']
    if n in ('street_lantern', 'house') and (cu, cv) == (0, 3): return IDS['lamp']
    if n == 'fountain_water': return IDS['water']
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
for f in ['house', 'bench_A', 'fence_straight', 'fence_straight_long', 'fence_open', 'letter', 'mailbox', 'package']: load('house', f)
for f in ['bench', 'bird', 'cobble_stones', 'fountain', 'street_lantern']: load('park', f)

# ───────── 2. 직접 만드는 소품 ─────────
MY = {}
def reg(ob, loc=None): MY[ob.name] = ob; return ob
def grassy(k):
    """소품과 그 곁에 심은 풀포기(garden.tuft)를 늘 함께 놓이게 한다"""
    ob = reg(k.done(auto=60))
    if hasattr(k, 'grass'): TT[ob.name] = [(ob, Matrix.Identity(4)), (k.grass.done(ob.name + '_grass'), Matrix.Identity(4))]
GROUND = {}
def ground(base):
    """그 땅의 높이를 재는 함수 (x, y) → z"""
    if base not in GROUND: P, _, _, _, T, *_ = extract(MY[base]); GROUND[base] = BVHTree.FromPolygons([tuple(p) for p in P.tolist()], [tuple(t) for t in T.tolist()], all_triangles=True)
    return lambda x, y: (lambda h: h[0].z if h[0] else 0)(GROUND[base].ray_cast(Vector((x, y, 5)), Vector((0, 0, -1))))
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
def isle(name, rx, ry, seed, depth=2.5, N=64, power=2.5, rings=11, tall=False, split=False, trod=None):      # tall: 떠다니는 작은 섬. 위에서 내려다봐도 바위가 보이게 옆이 곧고 잔디 두께가 얇다
    rnd = random.Random(seed); ph = [rnd.uniform(0, math.tau) for _ in range(6)]
    def shape(a):
        c, s = abs(math.cos(a)), abs(math.sin(a)); r = (c ** power + s ** power) ** (-1 / power)
        return r * (1 + .030 * math.sin(2 * a + ph[0]) + .020 * math.sin(3 * a + ph[1]))
    SHAPE[name] = (shape, rx, ry)
    lip = lambda a: (.05 + .11 * (.5 + .5 * math.sin(6 * a + ph[3])) ** 1.5 + .05 * (.5 + .5 * math.sin(10 * a + ph[4]))) * (.55 if tall else 1)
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
    g0, g1, g2, hi, worn = hexc('#B6E198'), hexc('#97D28A'), hexc('#74BC7D'), hexc('#CFEFA9'), hexc('#E0ECB8')
    def grass(co, n):
        w = noise.noise(Vector((co.x * .85, co.y * .85, seed))); v = noise.noise(Vector((co.x * 2.1, co.y * 2.1, seed + 9)))
        c = mix(mix(g0, g1, smooth(.42 - w * .95)), hi, .62 * smooth((v + w * .5 - .02) / .42))
        if trod: q = (co.y - trod[1]) / (trod[3] - trod[1]); c = mix(c, worn, .60 * smooth((.34 - abs(co.x - trod[0] - (trod[2] - trod[0]) * max(0, min(1, q))) + .10 * v) / .20) * smooth((1.12 - q) / .2))      # 문까지 사람들이 밟고 다닌 자리
        return mix(c, g2, smooth((-.02 - co.z) / .16))
    k._add(t, Matrix.Identity(4), grass, 'grass')
    if split: q = Kit(name + '_rock'); land.crag(q, shape, rx, ry, seed, depth, N * 11 // 8, tall); reg(q.done(auto=180))
    else: land.crag(k, shape, rx, ry, seed, depth, N * 5 // 4, tall, .46 if tall else .74)
    return reg(k.done(auto=60))
isle('isle_a', 1.78, 1.56, 1, split=True, trod=(0, -1.5, 0, -.2)); isle('isle_b', 1.70, 1.62, 2, split=True, trod=(0, -1.5, 0, -.2)); isle('isle_c', 1.84, 1.52, 4, split=True, trod=(0, -1.5, 0, -.2))
isle('isle_main', 3.70, 3.15, 5, depth=3.6, N=96, power=2.3, rings=20)

k = Kit('plank'); k.box((0, 0, -.05), (.185, .94, .10), ('#F6D09A', '#C28A5B'), bevel=.034, seg=2)
for y in (-.34, .34): k.ball((0, y, .001), (.020, .020, .010), '#A8764F', seg=6, ring=4)
reg(k.done(auto=50))
k = Kit('post')
k.lathe([(0, 0), (.085, .0), (.09, .06), (.066, .11), (.060, .52), (.085, .55), (.085, .61), (0, .63)], WHITE, seg=12)
k.ball((0, 0, .72), (.098, .098, .11), LAMPC, seg=12, ring=8, pid='lamp'); k.lathe([(.11, .80), (.055, .87), (0, .90)], GOLD, seg=12, pid='gold'); reg(k.done(auto=50))

# 종이 달린 흰 문. 감고 올라간 장미 넝쿨(vine)은 얇은 꽃잎이라 따로 굽는다
WHITE_, WHITE = WHITE, ('#FFFFFF', '#F4EEF3'); k = Kit('gate')
for s in (-1, 1): k.box((s * .86, 0, .11), (.52, .52, .22), WHITE, bevel=.05); k.box((s * .86, 0, 1.02), (.33, .33, 1.66), WHITE, bevel=.06); k.box((s * .86, 0, 1.88), (.47, .47, .14), WHITE, bevel=.045)
k.tube([(math.cos(a) * .86, 0, 1.95 + math.sin(a) * .86) for a in [math.pi * i / 22 for i in range(23)]], .165, WHITE, seg=12)
k.box((0, 0, 2.95), (.24, .24, .16), WHITE, bevel=.05); k.box((0, 0, 3.24), (.075, .075, .50), GOLD, bevel=.018, pid='gold'); k.box((0, 0, 3.31), (.30, .075, .075), GOLD, bevel=.018, pid='gold')
for s in (-1, 1):
    ang = s * 58; piv = Vector((s * .70, -.12, 0)); R = Matrix.Rotation(math.radians(ang), 4, 'Z')
    for n in range(4):
        h = 1.02 + [.0, .10, .17, .21][n]; q = piv + R @ Vector((-s * (.09 + n * .155), 0, 0)); k.box((q.x, q.y, .12 + h / 2), (.135, .055, h), WHITE, bevel=.022, rot=(0, 0, ang))
    for z in (.42, .92): q = piv + R @ Vector((-s * .32, -.035, 0)); k.box((q.x, q.y, z), (.62, .045, .075), WHITE, bevel=.016, rot=(0, 0, ang))
reg(k.done(auto=45)); WHITE = WHITE_
if any(map(want, ('vine', 'gate', 'home'))): reg(garden.vine(Kit('vine')).done(auto=180)); garden.warm('vine'); garden.warm('gate', (.90, .84, .92))      # 흰 문틀이 잿빛으로 가라앉지 않게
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
# 꽃다발 · 찻잔 (문 앞 선물)
k = Kit('bridge_flower_pot'); land.pot(k, .118, .150, seg=16); reg(k.done(auto=50)); m = land.Mass(); land.bouquet(m, Vector((0, 0, .185)), .128, 11, .062, [land.WHITEF, land.PINKF, land.CREAMF, land.ROSEF], random.Random(5), leaves=13); MY['bridge_flower_top'] = m.done('bridge_flower_top')
# 꽃밭의 꽃 한 송이: 꽃잎은 흰색으로 두고, 화면에서 송이마다 빛깔을 조금씩 다르게 한다. 어느 기도의 꽃인지는 모양으로도 색으로도 드러내지 않는다
k = Kit('bed_bloom'); fu = Vector((0, -.62, .78)).normalized(); fx = Vector((1, 0, 0)); fy = fu.cross(fx); c = Vector((.012, -.030, .30))
k.tube([(0, 0, -.02), (.010, .004, .12), (.012, -.006, .22), tuple(c - fu * .02)], .014, ('#A5D490', '#6FB071'), seg=5, pid='leaf')
for a, z, r in ((25, .055, .105), (165, .075, .100), (265, .045, .085)): d = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), .55)).normalized(); k.ball(Vector((0, 0, z)) + d * r * .85, (r, .040, .020), LEAFC, rot=(0, -28, a), seg=6, ring=4, pid='leaf')
for i in range(6):
    a = i / 6 * math.tau + .26; d = fx * math.cos(a) + fy * math.sin(a); m = Matrix((d, fu.cross(d), fu)).transposed().to_4x4(); m.translation = c + d * .068 + fu * .012
    k.ball((0, 0, 0), (.062, .047, .020), ('#FFFFFF', '#F1E7EE'), mat=m @ Matrix.Rotation(-.30, 4, 'Y'), seg=10, ring=5, pid='bloom')
k.ball(c + fu * .026, (.034, .034, .034), ('#FFE59A', '#F3BE5C'), seg=8, ring=5)
reg(k.done(auto=60))
k = Kit('gift_flower_pot'); land.pot(k, .135, .175, seg=26); land.ribbon(k, .110, .080); reg(k.done(auto=50)); m = land.Mass(); land.bouquet(m, Vector((0, 0, .235)), .150, 17, .073, [land.PINKF, land.WHITEF, land.PEACHF, land.CREAMF, land.ROSEF], random.Random(8), double=True); MY['gift_flower_top'] = m.done('gift_flower_top')
k = Kit('bridge_post'); k.lathe([(0, 0), (.034, 0), (.036, .03), (.030, .05), (.029, .235), (.036, .25), (.036, .275), (.030, .285)], ('#F3D3A6', '#B98258'), seg=9); k.ball((0, 0, .298), (.034, .034, .030), ('#FFF0D2', '#DDA870'), seg=9, ring=6); reg(k.done(auto=50))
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

print('MODEL', round(time.time() - T0, 1), 's')

# ── 친구들 (friends.py): 섬 파일에는 멀리 서 있는 이웃만 가벼운 한 덩어리로 넣는다. 가까이 보는 내 동물은 pet.py 가 한 마리에 파일 하나씩 굽는다 ──
FAR = {a: made(.16, a + '_far', 16) for a, made in friends.MADE.items() if want(a)}      # 이웃은 늘 위에서 내려다보이니 눈꼬리를 더 내려 둔다
print('FAR', list(FAR), round(time.time() - T0, 1), 's')

# ───────── 3. 꺼내기 · 섬 꾸미기 · 그늘 굽기 ─────────
G = Glb(); export, stat = G.export, G.stat
def g3(p): return [round(p[0], 4), round(p[2], 4), round(-p[1], 4)]   # 블렌더 좌표 → 화면 좌표

S = .27
# 나무와 꽃은 모양을 한 벌씩만 파일에 담고(PS 크기로), 섬에는 심을 자리만 적는다. 화면(scenery.js 의 plant)에서 받은 뒤에 심는다. 땅에 드리운 그늘은 여기서 굽는다
PLANTS = {**plants.make(), **{n: m.done('plant_' + n) for n, m in dict(fringe_a=land.fringe(1), fringe_b=land.fringe(2), fringe_back=land.fringe(3, back=True), clover=land.clover(1)).items()}} if PART is None or any(p.startswith(('home', 'islet', 'mini', 'plant')) for p in PART) else {}; PS = .45
def whitefence(c, I): l = c.mean(1, keepdims=True); c[:] = np.array(hexc('#D9CFE2')) * (1 - np.clip(l * 1.5 - .3, 0, 1)) + np.array(hexc('#FFFFFF')) * np.clip(l * 1.5 - .3, 0, 1); return c
def rimline(base, step):
    """섬 둘레를 같은 간격으로: [(x, y, 바깥을 보는 각)]"""
    shape, rx, ry = SHAPE[base]; P = [(math.cos(a) * shape(a) * rx, math.sin(a) * shape(a) * ry) for a in [i / 720 * math.tau for i in range(721)]]; L = [0.0]
    for p, q in zip(P, P[1:]): L.append(L[-1] + math.dist(p, q))
    n = round(L[-1] / step); out = []; i = 0
    for j in range(n):
        while L[i + 1] < (j + .5) * L[-1] / n: i += 1
        out.append((*P[i], math.degrees(math.atan2(P[i][0] - P[i + 1][0], P[i + 1][1] - P[i][1]))))
    return out
def compose(name, base, items, dock_x=0.0, top=2.0, dist=.85, extras=None, near=None, bald=()):      # bald: 가장자리 풀을 비워 둘 자리 [(x, y, 반지름)]
    if not want(name): return
    s = Soup(name).add(MY[base]); green = Soup('green'); spots = {}; gz = ground(base); lamps = []
    for it in items:
        n, x, y, rot, sc = it[:5]; o = it[5] if len(it) > 5 else {}; z = (0 if o.get('flat') else gz(x, y)) + o.get('z', 0)
        M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rot), 4, 'Z') @ Matrix.Scale(sc, 4)
        if n in PLANTS: green.add(PLANTS[n], M); spots.setdefault(n, []).append([*(round(q, 3) for q in g3((x, y, z))), round(rot, 1), round(sc / PS, 3)]); continue
        for ob, off in (TT[n] if n in TT else [(MY[n], Matrix.Identity(4))]): s.add(ob, M @ off, o.get('tint'))
        if n == 'street_lantern': lamps.append(g3(M @ Vector((0, 0, 3.62))) + [.62])
        if n == 'post': lamps.append(g3(M @ Vector((0, 0, .72))) + [.34])
    def sow(n, x, y, z, rot, sc): spots.setdefault(n, []).append([*(round(q, 3) for q in g3((x, y, z))), round(rot, 1), round(sc / PS, 3)])
    for j, (x, y, a) in enumerate(rimline(base, .46)):
        if any(math.hypot(x - bx, y - by) < br for bx, by, br in bald): continue
        back = abs((a + 90 + 180) % 360 - 180) > 104; sow('fringe_back' if back else 'fringe_a' if j % 2 else 'fringe_b', x, y, gz(x - .10 * math.cos(math.radians(a)), y - .10 * math.sin(math.radians(a))) if back else 0, a + 90, 1)
    rock = base + '_rock' if base + '_rock' in MY else None
    if rock: spots['rock_' + base[-1]] = [[0, 0, 0, 0, round(1 / PS, 3)]]; green.add(MY[rock])
    shape, rx, ry = SHAPE[base]; a = math.atan2(-1 / 1, dock_x / rx * 1.0) if dock_x else -math.pi / 2; edge = -shape(a) * ry * math.sqrt(max(0, 1 - (dock_x / rx) ** 2)) if dock_x else -shape(a) * ry
    ex = dict(dock=g3((dock_x, edge + .10, gz(dock_x, edge + .16))), top=g3((0, 0, top)), lamps=lamps, r=[rx, ry]); ex.update({q: v(gz) if callable(v) else v for q, v in (extras or {}).items()})      # 땅 높이가 있어야 정해지는 자리는 함수로
    if spots: ex['plants'] = spots
    if green.P: at, tri = np.concatenate(green.P), np.concatenate(green.T); near = (at, tri) if near is None else (np.concatenate([near[0], at]), np.concatenate([near[1], tri + len(near[0])]))
    export(name, s, ao=dist, extras=ex, near=near); return gz
def scatter(seed, n, r, box, names, sc=(.45, .62), avoid=()):
    rnd = random.Random(seed); out = []
    while len(out) < n:
        x, y = rnd.uniform(box[0], box[1]), rnd.uniform(box[2], box[3])
        if any((x - ax) ** 2 + (y - ay) ** 2 < ar * ar for ax, ay, ar in avoid): continue
        out.append((rnd.choice(names), x, y, rnd.uniform(0, 360), rnd.uniform(*sc)))
    return out
def doorway(name, base, x1, y1, seed, y0=-1.40):
    """다리가 닿는 자리에서 문 앞까지 놓은 디딤돌: 큰 돌이 좌우로 조금씩 어긋나고, 그 사이에 작은 돌"""
    rnd = random.Random(seed); n = max(3, round((y1 - y0) / .285) + 1); st = []
    for i in range(n): q = i / (n - 1); x = x1 * q + (.075 if (i + seed) % 2 else -.075) * (1 - .6 * q); st.append((x, y0 + (y1 - y0) * q, rnd.uniform(-14, 14), rnd.uniform(.35, .42), .245))
    for i in range(n - 1): q = (i + .5) / (n - 1); st.append((x1 * q + (-.215 if (i + seed) % 2 else .215), y0 + (y1 - y0) * q - .05, rnd.uniform(0, 90), rnd.uniform(.15, .19), .15))
    MY[name] = land.paving(name, st, ground(base), seed); return (name, 0, 0, 0, 1, dict(flat=True))
FLW = ['flower_A', 'flower_B', 'flower_A', 'grass_B']; MID = [(0, -.55, .55)]
post2 = lambda e: [('post', -.42, e, 0, .74), ('post', .42, e, 0, .74)]
print('SOUP', round(time.time() - T0, 1), 's')
compose('islet_1', 'isle_a', [('house', -.10, .46, 0, S), doorway('way_1', 'isle_a', -.10, -.56, 1), ('mailbox', .78, -.86, 60, .32), ('tree_large', 1.18, .66, 30, .36), ('bush_large', -1.20, .62, 0, .50), ('bush', -1.32, .10, 50, .52), ('fence_straight', -1.02, -1.00, 8, .33), ('fence_straight', 1.02, -.16, -78, .33),
    ('foliage_B', .62, -.52, 0, .6), ('bench_A', -.98, -.42, 38, .26)] + post2(-1.34) + [('clover', 1.18, -.62, 0, .95), ('clover', -1.30, -.52, 70, .80), ('clover', .40, -1.18, 200, .62)] + scatter(1, 9, 0, (-1.45, 1.45, -1.15, .1), FLW, avoid=[(0, -.7, .62), (-.98, -.42, .3)]), top=1.95)
compose('islet_2', 'isle_b', [('hut', .06, .46, 0, S * .92), doorway('way_2', 'isle_b', .06, -.50, 2, -1.46), ('mailbox', -.76, -.80, 118, .32), ('tree_pink', -1.14, .55, 80, .44), ('hedge_straight', 1.18, .30, 84, .30), ('hedge_straight', 1.10, -.42, 70, .26), ('bush', -1.26, -.10, 0, .5),
    ('foliage_A', .72, -.82, 0, .7)] + post2(-1.42) + [('clover', -1.18, -.58, 10, .90), ('clover', .62, -1.18, 80, .74), ('clover', 1.40, -.02, 40, .70)] + scatter(2, 14, 0, (-1.35, 1.35, -1.2, .0), FLW, avoid=[(0, -.7, .58), (-.76, -.8, .2), (.06, -.10, .46)]), top=1.95)
compose('islet_3', 'isle_c', [('loft', -.18, .42, 0, S * .90), doorway('way_3', 'isle_c', -.18, -.46, 3, -1.36), ('pine_large', 1.16, .62, 10, .36), ('pine', 1.34, -.06, 40, .34), ('pine', -1.36, .66, 0, .36), ('mailbox', .60, -.90, 60, .32), ('bench', 1.02, -.62, -30, .27), ('bush_large', -1.24, -.02, 20, .42),
    ('fence_straight_long', -1.00, -.96, 10, .30)] + post2(-1.32) + [('clover', 1.42, -.42, 0, .84), ('clover', -.46, -1.12, 60, .66), ('clover', -1.52, -.50, 30, .74)] + scatter(3, 8, 0, (-1.5, 1.5, -1.1, .0), FLW, avoid=[(0, -.7, .6), (1.02, -.62, .36), (-.18, -.14, .46)]), top=2.15)
# 연못이 있는 섬
grassy(garden.pond(Kit('pond'), random.Random(9)))
compose('islet_4', 'isle_c', [('house', .30, .52, -6, S * .94), doorway('way_4', 'isle_c', .34, -.46, 4, -1.36), ('pond', -1.02, -.36, 12, 1.0), ('tree', -1.14, .66, 10, .46), ('mailbox', .92, -.74, 60, .32), ('bush', 1.42, .12, 0, .52), ('bush_large', 1.36, .62, 60, .42), ('grass_A', -.52, -.12, 0, .55), ('grass_A', -1.50, -.12, 90, .55)]
    + post2(-1.32) + [('clover', 1.30, -.30, 0, .92), ('clover', -.40, -1.14, 50, .66), ('clover', 1.46, .40, 90, .6)] + scatter(4, 8, 0, (-1.45, 1.45, -1.15, .1), FLW, avoid=[(.1, -.7, .6), (-1.02, -.36, .86), (.92, -.74, .2)]), top=1.95, extras=dict(pond=lambda gz: g3((-1.02, -.36, gz(-1.02, -.36) + .017)) + [round(math.radians(12), 4), *garden.POND]))      # 금붕어가 헤엄칠 자리 [x, y, z, 돌린 각, 반너비, 반깊이]
compose('islet_5', 'isle_b', [('hut', -.10, .46, 0, S * .90), doorway('way_5', 'isle_b', -.10, -.50, 5, -1.46), ('street_lantern', .92, -.62, 0, .30), ('fence_straight', -1.02, -.98, 14, .33), ('fence_straight', -1.38, -.30, 78, .33), ('tree_large', 1.10, .62, 90, .34), ('bush_large', -1.18, .58, 0, .44), ('mailbox', -.66, -.70, 118, .32), ('package', .62, -.26, 20, .24)]
    + post2(-1.42) + [('clover', 1.28, -.16, 0, .92), ('clover', .56, -1.10, 40, .78), ('clover', -1.36, .06, 80, .70)] + [('flower_A' if (i + j) % 2 else 'flower_B', -1.18 + i * .17, -.72 + j * .19, i * 40, .62) for i in range(3) for j in range(3)] + scatter(5, 5, 0, (.3, 1.35, -1.15, .1), FLW, avoid=[(0, -.7, .55), (.92, -.62, .15)]), top=1.9)
compose('islet_6', 'isle_a', [('loft', .14, .44, 0, S * .88), doorway('way_6', 'isle_a', .14, -.48, 6), ('tree_pink', 1.24, .40, 40, .44), ('tree_pink', -1.12, .66, 140, .40), ('mailbox', -.68, -.92, 118, .32), ('bench_A', -1.12, -.28, 46, .26), ('bush', 1.34, -.24, 0, .46), ('hedge_straight', 1.02, -.86, -24, .24)]
    + post2(-1.34) + [('clover', .56, -1.12, 0, .72), ('clover', -1.38, -.62, 40, .80), ('clover', 1.50, .02, 80, .62)] + scatter(6, 11, 0, (-1.5, 1.5, -1.15, .1), FLW, avoid=[(0, -.7, .6), (-1.12, -.28, .3)]), top=2.1)
print('ISLETS', round(time.time() - T0, 1), 's')

# 마을 섬: 분수에서 나온 물이 섬 가장자리로 흘러 구름으로 떨어진다
WAY = [(-1.72, -.205), (-1.72, -.25), (-1.72, -.33), (-1.70, -.52), (-1.86, -.84), (-2.10, -1.14), (-2.21, -1.52), (-2.44, -1.92), (-2.72, -2.26), (-3.02, -2.56)]
def spl(P, n=26):
    P = [Vector((*p, 0)) for p in P]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
    for i in range(1, len(P) - 2):
        for j in range(n // (len(P) - 3)): t = j / (n // (len(P) - 3)); a, b, c, d = P[i - 1:i + 3]; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]
# 물길은 둥근 땅 모양 그대로 따라 눕혀요 (평평하게 두면 가운데가 풀밭에 묻혀요). 섬 끝에서는 땅을 따라 꺾이지 않고 그대로 흘러 나가고, 돌은 끝까지 놓지 않아요
_z = ground('isle_main')
def _rim(x, y): shape, rx, ry = SHAPE['isle_main']; return math.hypot(x / rx, y / ry) / shape(math.atan2(y / ry, x / rx))   # 1 = 섬 끝
_zw = lambda x, y: max(_z(x, y) if _rim(x, y) < 1 else -1, -.045) - _z(0, 0)
W = [p for p in spl(WAY, 72) if _rim(p.x, p.y) < 1.0]; q_ = [0.0]
for a, b in zip(W, W[1:]): q_.append(q_[-1] + (b - a).length)
Q_ = lambda i: q_[i] / q_[-1]      # 물길을 따라 얼마나 왔는지 (0 분수 → 1 섬 끝)
k = garden.stream(Kit('stream'), W, _zw, _rim, random.Random(12))
SP = (-1.72, -.155); BASIN = ('#E2E4E9', '#C6C6D2'); k.box((*SP, .212), (.19, .20, .040), BASIN, bevel=.014)      # 분수 벽에서 나온 물받이
for s in (-1, 1): k.box((SP[0] + s * .083, SP[1], .238), (.034, .20, .080), BASIN, bevel=.013)
grassy(k)
# 물이 지나는 자리 [화면 좌표 x, y, z, 반너비]: 물받이 → 웅덩이 → 섬 끝. 폭포까지는 화면에서 이어 그린다
FLOW = [(x, y, z + _z(0, 0) + .004, w) for x, y, z, w in [(SP[0], SP[1] + .09, .240, .062), (SP[0], SP[1] - .098, .238, .062)] + [(p.x, p.y, .016 + max(_zw(p.x + r.x * h * 1.1 * e / 12 + r.y * c, p.y + r.y * h * 1.1 * e / 12 - r.x * c) for e in range(-12, 13) for c in (-.04, 0, .04)), h + .010 + .012 * min(1, Q_(i) / .1)) for i, p in enumerate(W) for h in [garden.half(Q_(i))] for r in [(lambda d: Vector((-d.y, d.x, 0)))((W[min(i + 1, len(W) - 1)] - W[max(0, i - 1)]).normalized())]]]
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
rnd = random.Random(77); PV = [(.06, -.55, 12, .46, .40)]      # 가운데 돌을 두 겹으로 둘러싼 돌 바닥
for r, m, w, d, ph in ((.435, 7, .37, .30, .2), (.815, 13, .375, .30, .05)): PV += [(.06 + math.cos(a) * r, -.55 + math.sin(a) * r * .84, math.degrees(math.atan2(math.sin(a), math.cos(a) * .84)) + 90 + rnd.uniform(-7, 7), w * rnd.uniform(.93, 1.05), d * rnd.uniform(.94, 1.05)) for a in [(i / m + ph) * math.tau for i in range(m)]]
for y0, y1 in ((-2.98, -1.46), (.38, 1.42)):      # 앞길과 문으로 가는 길: 한 장과 두 장이 번갈아
    n = round((y1 - y0) / .30) + 1
    for i in range(n): y = y0 + (y1 - y0) * i / (n - 1); PV += [(.02, y, rnd.uniform(-6, 6), .56, .255)] if i % 2 else [(-.175, y + .01, rnd.uniform(-9, 9), .31, .25), (.195, y - .01, rnd.uniform(-9, 9), .34, .26)]
MY['plaza'] = land.paving('plaza', PV, _z, 31); plaza = [('plaza', 0, 0, 0, 1, dict(flat=True))]
compose('home', 'isle_main', [('gate', 0, 1.78, 0, .86), ('fountain', -1.72, .52, 45, .44), ('stream', 0, 0, 0, 1, dict(z=.004)), ('flower_bed', 0, 0, 0, 1, dict(flat=True)), ('clover', -1.42, -1.62, 0, .95), ('clover', .66, -2.36, 60, .86), ('clover', -.86, -2.42, 20, .80), ('clover', 1.62, -.72, 100, .86), ('clover', 3.18, -.42, 40, .8), ('clover', -3.10, -1.05, 10, .8), ('clover', -.86, .62, 140, .8),
    ('tree_large', -2.70, 1.22, 0, .46), ('pine_large', -1.95, 2.02, 30, .42), ('pine', -2.55, 1.88, 0, .40), ('tree_large', 2.72, 1.05, 70, .46), ('tree_pink', 2.02, 1.94, 10, .46), ('tree_pink', 1.86, -.02, 60, .52), ('tree_pink', -1.25, 2.30, 50, .36), ('pine', 1.36, 2.36, 30, .36),
    ('bench', 1.42, .58, 146, .30), ('bench_A', 2.52, -.36, -62, .28), ('street_lantern', -.98, -1.72, 0, .34), ('street_lantern', 1.00, -1.28, 0, .34), ('hedge_corner', 2.74, -.92, 180, .32), ('hedge_straight', -2.92, .22, 84, .32), ('bush_large', -3.02, -.55, 0, .50), ('bush_large', 3.10, .30, 0, .52), ('bush', -.98, 1.92, 0, .55), ('bush', 1.02, 1.90, 90, .55), ('bird', -1.02, -.02, 30, .62), ('bird', 2.60, -1.86, -62, .55)]
    + plaza + post2(-2.74) + scatter(20, 34, 0, (-3.0, 3.0, -2.3, 2.2), FLW, avoid=[(.1, -.55, 1.15), (0, 1.0, .5), (0, -1.9, .5), (-1.72, .52, 1.0), (-1.80, -.60, .42), (-2.0, -1.05, .42), (-2.2, -1.5, .42), (-2.5, -1.95, .45), (1.86, -.02, .3), (2.5, -.4, .4), (1.4, .6, .35), (0, 1.8, .9), (2.40, -1.28, .60), (1.98, -1.72, .62), (1.40, -2.08, .55), (2.60, -1.86, .30)]), top=3.0, dist=1.1, bald=[(W[-1].x, W[-1].y, .36)],
    near=(np.concatenate((_v := Soup('v').add(MY['vine'], Matrix.Translation((0, 1.78, 0)) @ Matrix.Scale(.86, 4))).P), np.concatenate(_v.T)) if want('home') else None, extras=dict(bell=g3((0, 1.78, 2.62 * .86 + .02)), spout=[g3(p[:3]) + [round(p[3], 3)] for p in FLOW[:2]], way=[g3(p[:3]) + [round(p[3], 3)] for p in FLOW[2:]], pool=lambda gz: g3((-1.72, .52, gz(-1.72, .52) + .222)) + [0, .60, .60], bed=[g3((x, y, _z(x, y) + .070)) for x, y, _ in BED]))
print('HOME', round(time.time() - T0, 1), 's')

# 떠다니는 작은 섬: 저마다 다른 이야기가 있는 섬들. 크기는 화면에서 크게도 작게도 놓는다
if want('mini'):
    isle('bit_a', 1.02, .92, 31, depth=2.10, N=40, power=2.12, rings=5, tall=True); isle('bit_b', 1.30, 1.06, 36, depth=2.40, N=44, power=2.25, rings=6, tall=True); isle('bit_c', .78, .72, 33, depth=1.80, N=34, power=2.05, rings=4, tall=True)
    GZ = {b: ground(b) for b in ('bit_a', 'bit_b', 'bit_c')}; ON = dict(flat=True)
    def deco(name, base, seed, fn, hang=7, long=.62):
        k = Kit(name); rnd = random.Random(seed); shape, rx, ry = SHAPE[base]; fn(k, GZ[base], rnd); garden.dangle(k, shape, rx, ry, rnd, hang, long); grassy(k); garden.warm(name)
    def ringspots(n, rx, ry, rnd, a0=200, a1=340, q=(.62, .86)): return [(math.cos(math.radians(a)) * rx * u, math.sin(math.radians(a)) * ry * u) for a, u in [(a0 + (a1 - a0) * (i + .5) / n + rnd.uniform(-7, 7), rnd.uniform(*q)) for i in range(n)]]
    # 1 벚나무와 그네
    def f(k, z, rnd): garden.swing(k, .20, -.16, z(.2, -.16) + .26, .86, .38); garden.meadow(k, ringspots(8, 1.30, 1.06, rnd), z, rnd); garden.meadow(k, [(-.92, .20), (-.80, .42)], z, rnd)
    deco('d_swing', 'bit_b', 41, f, 8, .70); compose('mini_swing', 'bit_b', [('tree_large_pink', -.18, .14, 20, .62), ('d_swing', 0, 0, 0, 1, ON), ('bush', -.86, -.10, 30, .42)], top=2.2, dist=.7)
    # 2 전나무 숲과 버섯
    def f(k, z, rnd): garden.rock(k, .52, -.30, z(.52, -.3) + .06, .19, rnd); garden.rock(k, .72, -.16, z(.72, -.16) + .02, .10, rnd); garden.mushroom(k, -.36, -.52, z(-.36, -.52), .24, .155, ('#FF9C8F', '#E8685F'), rnd); garden.mushroom(k, -.16, -.62, z(-.16, -.62), .15, .095, ('#FFB58F', '#EE8259'), rnd); [garden.tuft(k, (x, y, z(x, y) - .01), h, rnd, 6) for x, y, h in ((.18, -.58, .22), (-.62, -.38, .20), (.86, .10, .18))]
    deco('d_pines', 'bit_a', 42, f); compose('mini_pines', 'bit_a', [('pine_large', -.16, .24, 40, .42), ('pine', .40, .18, 10, .40), ('pine', -.60, .02, 70, .30), ('d_pines', 0, 0, 0, 1, ON)], top=2.0, dist=.7)
    # 3 등불 하나와 긴 의자
    def f(k, z, rnd): garden.meadow(k, [(-.74, .36), (-.88, .14), (-.60, .50), (.94, -.12), (.88, .14), (.16, -.74), (.36, -.72)], z, rnd, (.07, .10)); [garden.tuft(k, (x, y, z(x, y) - .01), h, rnd, 6) for x, y, h in ((-.95, -.16, .20), (.66, -.58, .18), (.02, .74, .24))]; garden.rock(k, -.42, -.70, z(-.42, -.7) + .02, .10, rnd)
    deco('d_lamp', 'bit_b', 43, f, 7, .55); compose('mini_lamp', 'bit_b', [('street_lantern', .58, .30, 0, .43), ('bench', -.24, .14, 12, .46), ('d_lamp', 0, 0, 0, 1, ON), ('bush', .98, .34, 0, .36), ('cobble_stones', -.10, -.48, 30, .34)], top=1.7, dist=.6)
    # 4 버섯 세 송이
    def f(k, z, rnd): garden.mushroom(k, .06, .12, z(.06, .12), .66, .46, ('#FFA79B', '#E86F68'), rnd); garden.mushroom(k, -.40, -.12, z(-.4, -.12), .36, .235, ('#FFC59B', '#EE8F62'), rnd); garden.mushroom(k, .36, -.32, z(.36, -.32), .22, .15, ('#FFE0A8', '#F0B25F'), rnd); S = garden.Sheets(); [garden.tuft(k, (x, y, z(x, y) - .01), h, rnd, 7) for x, y, h in ((-.12, -.50, .20), (.60, .02, .22), (-.56, .22, .20))]; [garden.blossom(S, (x, y, z(x, y) + .07), (0, -.5, 1), .052, c, rnd) for x, y, c in ((.10, -.52, 'white'), (.20, -.58, 'white'), (-.36, -.46, 'pink'))]; S.into(k)
    deco('d_shroom', 'bit_c', 44, f, 6, .5); compose('mini_shroom', 'bit_c', [('d_shroom', 0, 0, 0, 1, ON)], top=1.2, dist=.5)
    # 5 새집과 병아리 둘
    def f(k, z, rnd): garden.birdhouse(k, .20, .22, z(.2, .22), .98); garden.meadow(k, [(-.52, .20), (-.40, .38), (.58, -.10)], z, rnd, (.07, .09)); [garden.tuft(k, (x, y, z(x, y) - .01), h, rnd, 6) for x, y, h in ((.40, .02, .20), (-.05, .50, .20))]
    deco('d_nest', 'bit_c', 45, f, 6, .5); compose('mini_nest', 'bit_c', [('d_nest', 0, 0, 0, 1, ON), ('bird', -.20, -.22, -18, .72), ('bird', .24, -.40, 24, .52)], top=1.7, dist=.5)
    # 6 편지를 기다리는 우체통
    def f(k, z, rnd): garden.meadow(k, ringspots(6, .78, .72, rnd, 120, 250, (.60, .80)), z, rnd, (.07, .10)); garden.rock(k, .44, .26, z(.44, .26) + .03, .13, rnd); garden.tuft(k, (.52, -.20, z(.52, -.2) - .01), .20, rnd, 6)
    deco('d_mail', 'bit_c', 46, f, 5, .45); compose('mini_mail', 'bit_c', [('mailbox', .02, .12, 14, .46), ('package', .38, -.30, -20, .28), ('d_mail', 0, 0, 0, 1, ON)], top=1.3, dist=.5)
    # 7 샘물이 떨어지는 섬
    PW = [(-.10, .02), (-.02, -.30), (.05, -.62), (.08, -1.02)]; WW = [p for p in spl(PW, 24) if math.hypot(p.x / 1.30, p.y / 1.06) / SHAPE['bit_b'][0](math.atan2(p.y / 1.06, p.x / 1.30)) < 1.0]
    def f(k, z, rnd):
        hw = lambda i: .27 - .10 * smooth(i / 9) + .03 * smooth((i - len(WW) + 7) / 6); rim = lambda x, y: math.hypot(x / 1.30, y / 1.06) / SHAPE['bit_b'][0](math.atan2(y / 1.06, x / 1.30))
        for s in (-1, 1): D = [(WW[min(i + 1, len(WW) - 1)] - WW[max(0, i - 1)]).normalized() for i in range(len(WW))]; garden.bank(k, [((p.x - d.y * s * hw(i), p.y + d.x * s * hw(i)), (-d.y * s, d.x * s)) for i, (p, d) in enumerate(zip(WW, D))], z, rnd, (.12, .075, .10, .06, .085) if s > 0 else (.08, .115, .065, .095), off=.5, keep=lambda x, y: rim(x, y) < .93)
        garden.bank(k, [((-.10 + math.cos(a) * .27, .02 + math.sin(a) * .22), (math.cos(a), math.sin(a))) for a in [math.radians(-5 + 190 * i / 20) for i in range(21)]], z, rnd, (.11, .07, .09, .06, .10), off=.5); f7.append([g3((p.x, p.y, z(p.x, p.y) + .018)) + [round(hw(i) + .03, 3)] for i, p in enumerate(WW)]); f7[0].insert(0, g3((-.10, .20, z(-.10, .20) + .018)) + [.20])
        garden.meadow(k, [(.62, -.42), (.78, -.22), (.50, -.60), (-.72, -.40), (-.88, -.18)], z, rnd, (.07, .10)); [garden.tuft(k, (x, y, z(x, y) - .01), h, rnd, 7) for x, y, h in ((-.46, .30, .26), (.34, .22, .24), (-.52, -.56, .18))]
    f7 = []; deco('d_spring', 'bit_b', 47, f, 7, .6); compose('mini_spring', 'bit_b', [('tree', .62, .34, 60, .46), ('bush_large', -.70, .42, 20, .40), ('d_spring', 0, 0, 0, 1, ON)], top=1.8, dist=.6, extras=dict(way=f7[0]))
    # 8 꽃 언덕
    def f(k, z, rnd): garden.meadow(k, [(math.cos(i * 2.4) * .125 * i ** .62 * 1.02, math.sin(i * 2.4) * .125 * i ** .62 * .92) for i in range(1, 25)], z, rnd, (.085, .125))
    deco('d_bloom', 'bit_a', 48, f, 8, .5); compose('mini_bloom', 'bit_a', [('d_bloom', 0, 0, 0, 1, ON)], top=.6, dist=.4)
    # 부스러기 돌 두 가지: 큰 섬 곁을 따라다니는 아주 작은 조각들
    for name, seed, S3 in (('mini_crumb', 5, ((0, 0, 0, .34), (.52, .18, -.26, .17), (-.40, .30, -.40, .11))), ('mini_crumbs', 8, ((0, 0, 0, .24), (-.44, .06, .20, .15), (.34, .24, .30, .10), (.20, -.20, -.34, .08)))):
        k = Kit(name); rnd = random.Random(seed); SH = garden.Sheets(); FM = land.Mass()
        for x, y, z, r in S3:
            t = bmesh.new(); bmesh.ops.create_uvsphere(t, u_segments=16, v_segments=12, radius=1.0); o = Vector((rnd.uniform(0, 40), rnd.uniform(0, 40), 0))
            for v in t.verts:
                n_ = noise.noise(v.co * 1.2 + o); v.co *= 1 + .22 * n_
                if v.co.z > .30: v.co.z = .30 + (v.co.z - .30) * .22
                else: v.co.x *= 1 - .34 * smooth((.1 - v.co.z) / 1.1); v.co.y *= 1 - .34 * smooth((.1 - v.co.z) / 1.1); v.co.z *= 1.18
            k._add(t, Matrix.Translation((x, y, z)) @ Matrix.Scale(r, 4), lambda co, n, z=z, r=r: mix(hexc('#A9DA94'), mix(hexc('#FFF6EA'), hexc('#CFC4DE'), smooth((z - co.z) / r)), smooth((z + r * .20 + .05 * r * math.sin(co.x * 30 / r * .3) - co.z) / (r * .12))), 'none')
            if r > .10:      # 부스러기 섬에도 가장자리 풀
                for q in range(round(r * 128)): a = q / round(r * 128) * math.tau + rnd.uniform(-.09, .09); o_ = Vector((math.cos(a), math.sin(a), 0)); land.wisp(FM, Vector((x, y, z + r * .30)) + o_ * r * (.90 if q % 2 else .80), (o_ + Vector((rnd.uniform(-.25, .25), rnd.uniform(-.25, .25), (-1.1 if q % 2 else -.25) if o_.y < .4 else .25))).normalized(), (o_ * .75 + Vector((0, 0, 1))).normalized(), r * (rnd.uniform(.34, .66) if q % 2 else rnd.uniform(.26, .42)), r * .092, [hexc(c) for c in (('#4A996D', '#62B277', '#8CCC86') if q % 2 else ('#7CC47C', '#9CD88B', '#C6EBA4'))], droop=.2)
            if r > .14: land.tuft(FM, (x, y, z + r * .40), r * .74, rnd, 9); garden.blossom(SH, (x + r * .30, y - r * .34, z + r * .56), (0, -.5, 1), r * .22, rnd.choice(('white', 'pink')), rnd)
        SH.into(k); reg(k.done(auto=60)); garden.warm(name)
        if want(name): export(name, Soup(name).add(MY[name]).add(FM.done(name + '_fringe')), ao=.3)
    print('MINI', round(time.time() - T0, 1), 's')

for n, o in PLANTS.items():
    if want('plant_' + n): export('plant_' + n, Soup(n).add(o, Matrix.Scale(PS, 4)), ao=.10 if n.startswith('fringe') else .38, floor=None if n.startswith('fringe') else -.02)
for b in 'abc':
    if want('plant_rock'): lid = Soup('lid').add(MY['isle_' + b], Matrix.Scale(PS, 4)); export('plant_rock_' + b, Soup(b).add(MY[f'isle_{b}_rock'], Matrix.Scale(PS, 4)), ao=.26, near=(np.concatenate(lid.P), np.concatenate(lid.T)))
for i, n in enumerate(land.FLAGS):
    if want(n): export(n, Soup(n).add(land.flag(n, 3 + i * 4).done(n)), ao=.10)
for n, f in (('edging', land.edging), ('cushion', land.cushion)):
    if want(n): export(n, Soup(n).add(f(1).done(n)), ao=.16)
for n in ('bridge_flower', 'gift_flower'):
    if want(n): export(n, Soup(n).add(MY[n + '_pot']).add(MY[n + '_top']), ao=.16)
for n in ('plank', 'garland', 'gift_tea', 'gift_lamp', 'bed_bloom', 'bridge_post'):
    if want(n): export(n, Soup(n).add(MY[n]), ao=.25)
GATE = Matrix.Translation((0, 1.78, 0)) @ Matrix.Scale(.86, 4)
if want('vine'): s = Soup('gate_').add(MY['gate'], GATE); export('vine', Soup('vine').add(MY['vine'], GATE), ao=.20, near=(np.concatenate(s.P), np.concatenate(s.T)))
if PART and 'gate' in PART: export('gate', Soup('gate').add(MY['gate'], GATE), ao=.5, near=(np.concatenate((v := Soup('v').add(MY['vine'], GATE)).P), np.concatenate(v.T)))
if want('fish'):
    for kind in ('gold', 'koi', 'sun'): reg(garden.fish(Kit('fish_' + kind), kind).done(auto=70)); export('fish_' + kind, Soup('fish_' + kind).add(MY['fish_' + kind]), ao=.05)
if want('bell'): export('bell', Soup('bell').add(MY['bell'], Matrix.Scale(.86, 4)), ao=.2); export('post', Soup('post').add(MY['post'], Matrix.Scale(.74, 4)), ao=.3)
for a, parts in FAR.items():
    whole = Soup(a)
    for p, o in parts.items():
        if p not in friends.EXTRA: whole.add(o, Matrix.Translation(o.location))
    export(a, whole, ao=friends.AO, floor=-.004, clay=2)
G.save(OUT, 'Props: Tiny Treats by Isa Lousberg (CC0); rest: SBC')
print('GLB', os.path.getsize(OUT), 'verts', sum(s[1] for s in stat), 'tris', sum(s[2] for s in stat), round(time.time() - T0, 1), 's')
for s in stat: print('STAT', *s)
def solid(name):
    """세모 모음(land.py)을 블렌더 물체로. 선물 그림을 찍을 때(portrait.py) 쓴다"""
    P, N, C, _, T, *_ = extract(MY[name]); me = bpy.data.meshes.new(name); me.from_pydata(P.tolist(), [], T.tolist()); me.use_auto_smooth = True; me.normals_split_custom_set_from_vertices(N.tolist()); col = me.vertex_colors.new(name='Col').data
    for l in me.loops: col[l.index].color = (*C[l.vertex_index], 1)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, me))
if PART is None: solid('gift_flower_top'); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'island.blend'))
