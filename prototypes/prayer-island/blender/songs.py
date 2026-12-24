# 찬양 고르는 창의 오르골 그림 다섯 장 (투명 배경). 곡마다 위에 올린 것이 달라요.
#   blender -b --factory-startup --python songs.py -- <결과 폴더> [이름 …]   →  <결과 폴더>/song_<이름>.png
#   all 모두 이어 듣기(뚜껑 열린 상자) · hour 성경과 촛불 · world 꽃나무와 파랑새 · love 하트를 안은 어린양 · friend 십자가 아래 내려놓은 보따리
import bpy, os, sys, math, random
from mathutils import Vector, Matrix, Euler
a = sys.argv[sys.argv.index('--') + 1:]; OUT, ONLY = a[0], a[1:]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
from kit import Kit, Surf, hexc, mix, smooth
import garden
V = Vector; RAD = math.radians; sc = bpy.context.scene

WOOD = ('#EFC08E', '#C68B5C'); RIM = ('#F7D2A4', '#D49C6A'); GOLD = ('#FFDF8C', '#E0A03F'); CREAM = ('#FFFDF6', '#F1E3D2'); GRASS = ('#A9DD8E', '#74B878'); TOP = .322      # 윗판의 높이

# ───────── 오르골 통 ─────────
def key(k, x, y, z, deg):
    """태엽 손잡이: 짧은 축 끝에 고리 둘"""
    o = V((math.cos(RAD(deg)), math.sin(RAD(deg)), 0)); p = V((x, y, z)); k.tube([p - o * .04, p + o * .085], .021, GOLD, 14)
    k.ball(p + o * .012, (.036, .036, .036), GOLD, seg=20, ring=12)
    for s in (1, -1):
        c = p + o * .125 + V((0, 0, .066 * s)); k.tube([c + o * math.cos(t) * .046 + V((0, 0, math.sin(t) * .052)) for t in [i / 28 * math.tau for i in range(31)]], .0205, GOLD, 12, cap=False)      # 이음매가 벌어지지 않게 조금 겹친다
def drum(k, plate):
    k.lathe([(0, 0), (.455, 0), (.492, .010), (.502, .030), (.492, .052), (.462, .064)], RIM, seg=88)
    k.lathe([(.462, .064), (.452, .078), (.450, .205), (.462, .222)], WOOD, seg=88)
    k.lathe([(.462, .222), (.494, .234), (.506, .258), (.494, .284), (.462, .294), (0, .294)], RIM, seg=88)
    n = 26      # 통을 두른 진주 띠
    for i in range(n): t = i / n * math.tau; k.ball((math.cos(t) * .455, math.sin(t) * .455, .142), (.026, .026, .026), CREAM, seg=14, ring=9)
    k.lathe([(0, .290), (.446, .290), (.448, .304), (.432, .318), (.400, TOP), (0, TOP)], plate, seg=88); key(k, .455 * math.cos(RAD(-24)), .455 * math.sin(RAD(-24)), .142, -24)

# ───────── 위에 올리는 것 ─────────
def flame(p, h):
    k = Kit('flame'); k.lathe([(0, 0), (.30 * h, .10 * h), (.36 * h, .26 * h), (.29 * h, .48 * h), (.15 * h, .74 * h), (.05 * h, .92 * h), (0, h)], lambda co, n: mix(hexc('#FFF2B8'), hexc('#FF9F43'), smooth((co.z - p[2] - .18 * h) / (.66 * h))), loc=p, seg=28); return k.done(auto=180)
def book(k):
    """펼친 성경: 방석 위에 비스듬히 놓여 있다"""
    k.lathe([(0, 0), (.27, 0), (.335, .022), (.350, .055), (.325, .090), (.24, .112), (0, .118)], ('#D9C7F2', '#AE97D6'), loc=(.06, -.05, TOP), seg=64, wob=lambda t, z: 1 + .018 * math.cos(8 * t), scale=(1.0, .84, 1))
    B = Matrix.Translation((.065, -.075, TOP + .150)) @ Euler((RAD(30), 0, RAD(-7))).to_matrix().to_4x4(); k.G = B; D = .235      # 책의 세로 길이의 반
    arc = [(0, .036), (.030, .068), (.075, .090), (.140, .096), (.210, .086), (.275, .068), (.318, .052)]
    for s in (1, -1):
        k.prism([(x * s, z) for x, z in arc] + [(.322 * s, .016), (0, .004)], -D, D, lambda co, n: mix(hexc('#EADCC4'), hexc('#FFFCF2'), smooth((n.z + .15) / .7)), bevel=.007, seg=2)
        for j in range(6):      # 글줄
            y = D - .070 - j * .062; q = arc[2:] if j else arc[3:]; k.tube([(x * s, y, z + .0005) for x, z in q][: (len(q) - 1 if j in (2, 5) else None)], .0062, '#C9B79A', 6)
        k.prism([(0, -.020), (.09 * s, -.012), (.24 * s, .000), (.350 * s, .020), (.350 * s, .036), (.24 * s, .016), (.09 * s, .004), (0, -.002)], -D - .022, D + .022, ('#6FA9D6', '#4A86BC'), bevel=.006, seg=2)
    k.tube([(0, D + .01, .050), (.004, .06, .046), (0, -D + .02, .044), (.004, -D - .030, .030), (.012, -D - .050, -.030), (.030, -D - .056, -.085)], .0135, ('#F08A7C', '#DB6558'), 8); k.G = Matrix.Identity(4)
def candle(k, x, y, h):
    k.lathe([(0, 0), (.085, 0), (.112, .012), (.120, .034), (.108, .040), (.090, .026), (0, .024)], GOLD, loc=(x, y, TOP), seg=40)
    k.lathe([(0, .02), (.056, .02), (.056, h - .02), (.050, h - .004), (.040, h), (.020, h - .010), (0, h - .012)], ('#FFFBEF', '#F3E2C8'), loc=(x, y, TOP), seg=36)
    for t, dz, r in ((200, .030, .017), (262, .055, .020), (318, .024, .015)): k.ball((x + math.cos(RAD(t)) * .054, y + math.sin(RAD(t)) * .054, TOP + h - dz), (r, r, r * 2.1), ('#FFFBEF', '#F6E7D0'), seg=14, ring=9)
    k.tube([(x, y, TOP + h - .02), (x + .003, y, TOP + h + .030)], .007, '#6B5548', 8)
def heart(k, p, w, rot, color):
    pts = []
    for i in range(72): t = i / 72 * math.tau; pts.append((16 * math.sin(t) ** 3 / 32 * w, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 32 * w))
    n = 9      # 가운데로 갈수록 볼록하게 부푼 하트
    import bmesh
    t = bmesh.new(); rings = []
    for s in (-1, 1):
        for i in range(n):
            u = i / n; g = math.cos(u * math.pi / 2) ** .62; y = s * math.sin(u * math.pi / 2) * w * .235
            if s == 1 and i == 0: rings.append(rings[0]); continue
            b = smooth(u * 1.25); rings.append([t.verts.new((mix((x,) * 3, (math.sin(i / 72 * math.tau) * .43 * w,) * 3, b)[0] * g, y, (mix((z,) * 3, (math.cos(i / 72 * math.tau) * .40 * w,) * 3, b)[0] - .02 * w) * g + .02 * w)) for i, (x, z) in enumerate(pts)])
        c = t.verts.new((0, s * w * .235, .02 * w)); R = rings[-n:]
        for A, B in zip(R, R[1:]):
            for i in range(72): j = (i + 1) % 72; t.faces.new((A[i], A[j], B[j], B[i]))
        for i in range(72): t.faces.new((R[-1][i], R[-1][(i + 1) % 72], c))
    bmesh.ops.recalc_face_normals(t, faces=t.faces); k._add(t, k.M(p, rot), color, 'heart')
def bird(k, p, s, deg):
    k.G = Matrix.Translation(p) @ Euler((0, 0, RAD(deg))).to_matrix().to_4x4() @ Matrix.Scale(s, 4); BLUE, DEEP = ('#9CCBF0', '#5E9FD8'), ('#6FAEE2', '#3F7FBE')
    body = Surf((0, 0, .30), [((0, .04, .26), (.235, .27, .235)), ((0, -.07, .50), (.195, .195, .185))], .16)
    I = k.G.inverted()
    def coat(co, n):
        q = I @ co; back = mix(hexc('#5E9FD8'), hexc('#A4D1F3'), smooth((q.z - .22) / .42)); chest = mix(hexc('#FFF4E4'), hexc('#FFC79C'), smooth((q.z - .10) / .22)); return mix(chest, back, max(smooth((q.y + .115) / .06), smooth((q.z - .375 + .5 * q.x * q.x) / .035)))
    k.blob(body, coat, 64, 46)
    for q in (1, -1): k.ball((.215 * q, .07, .28), (.050, .175, .125), DEEP, rot=(24, 0, 10 * q), seg=24, ring=14); k.ball((.082 * q, -.238, .535), (.021, .016, .024), '#2B2A33', seg=14, ring=9); k.ball((.077 * q, -.252, .545), (.006, .005, .006), '#FFFFFF', seg=8, ring=6); k.ball((.132 * q, -.206, .468), (.036, .014, .022), '#F9B7AE', seg=14, ring=8)
    k.lathe([(.046, 0), (.038, .030), (.018, .066), (0, .080)], ('#F6A94A', '#FFC768'), loc=(0, -.242, .490), rot=(100, 0, 0), seg=18); k.box((0, .335, .33), (.13, .22, .040), DEEP, bevel=.016, seg=3, rot=(28, 0, 0), taper=.8)
    for q in (1, -1): k.tube([(.07 * q, -.01, .07), (.07 * q, -.03, .0)], .018, '#F0A24A', 8); k.ball((.07 * q, -.055, .006), (.038, .052, .014), '#F6B05A', seg=14, ring=8)
    k.G = Matrix.Identity(4)
BELL = [(0, 1), (.20, .985), (.40, .92), (.60, .77), (.77, .56), (.91, .33), (1, .13), (.985, .035)]      # 나뭇잎 덩이의 옆모습 (반지름, 높이)
def tier(k, S, x, y, z0, h, R, ph, color, rows, rnd):
    """나뭇잎 한 덩이와 그 겉에 핀 꽃. rows: [(높이, 꽃 수, 펼친 각, 돌린 각)]"""
    wob = lambda t, z: 1 + .045 * math.sin(6 * t + ph) * (1 - .8 * max(0, (z - z0) / h)); k.lathe([(r * R, z0 + q * h) for r, q in BELL] + [(.88 * R, z0), (.55 * R, z0 + .05 * h), (0, z0 + .07 * h)], color, loc=(x, y, 0), seg=72, wob=wob)
    def at(q):
        for (r1, q1), (r0, q0) in zip(BELL, BELL[1:]):
            if q0 <= q <= q1: u = (q - q0) / (q1 - q0); return (r0 + (r1 - r0) * u) * R, (r0 - r1) * R / ((q1 - q0) * h)
    for q, n, fan, turn_ in rows:
        for i in range(n):
            t = RAD(-90 + turn_ + (i - (n - 1) / 2) * fan / max(1, n - 1) + rnd.uniform(-5, 5)); r, up = at(q); z = z0 + q * h; r *= wob(t, z); o = V((math.cos(t), math.sin(t), up)).normalized()
            garden.blossom(S, V((x + math.cos(t) * r, y + math.sin(t) * r, z)) + o * .006, o, rnd.uniform(.048, .060), rnd.choice(('white', 'cream', 'white')), rnd)
def lawn(k, top, spots, seed, r=(.050, .072), hues=('pink', 'white', 'peach', 'cream', 'rose')):
    """윗판에 핀 작은 꽃. top: 높이, 또는 자리마다 높이를 돌려주는 함수"""
    S = garden.Sheets(); rnd = random.Random(seed)
    for i, (x, y) in enumerate(spots):
        z = top(x, y) if callable(top) else top; q = V((x, y, z + rnd.uniform(.045, .075))); k.tube([(x, y, z - .01), tuple(q)], .010, ('#A5D490', '#6FB071'), 8); garden.blossom(S, q, (rnd.uniform(-.2, .2), -.8, 1), rnd.uniform(*r), hues[i % len(hues)], rnd); q0 = rnd.uniform(0, 360)
        for e in range(3): t = RAD(q0 + e * 120); garden.leaf(S, V((x, y, z)), (math.cos(t), math.sin(t), .55), (-math.cos(t), -math.sin(t), .8), rnd.uniform(.07, .10), .024, garden.GREENS[(i + e) % 4], -.2, .3, 3)
    S.into(k)

# ───────── 다섯 장 ─────────
def make_hour():
    k = Kit('hour'); drum(k, ('#FFF3DC', '#F3D9B4')); book(k); candle(k, -.285, .155, .520); lawn(k, TOP, [(-.345, -.135), (-.245, -.265), (.30, .24)], 4, hues=('pink', 'white', 'peach')); return [k.done(auto=48), flame((-.282, .155, TOP + .533), .200)]
def make_world():
    k = Kit('world'); drum(k, GRASS); x, y = -.05, .08; BARK = ('#B5815E', '#86583F')
    k.lathe([(.115, TOP - .01), (.080, TOP + .035), (.062, TOP + .11), (.056, TOP + .30), (.0, TOP + .32)], BARK, loc=(x, y, 0), seg=28)
    S = garden.Sheets(); rnd = random.Random(8)
    tier(k, S, x, y, TOP + .185, .46, .355, .4, ('#FFD6DF', '#F0A0B6'), [(.20, 6, 190, 8), (.50, 4, 150, -12)], rnd); tier(k, S, x, y, TOP + .495, .43, .262, 2.1, ('#FFE4E9', '#F4AEC0'), [(.22, 5, 180, -6), (.60, 3, 130, 16)], rnd)
    S.into(k); bird(k, (.235, -.205, TOP - .004), .415, -28); lawn(k, TOP, [(-.30, -.18), (-.17, -.30), (.02, -.345), (-.385, .02), (.36, .13)], 11); return [k.done(auto=50)]
def make_love():
    import friends
    k = Kit('love'); drum(k, ('#FFE9EC', '#F6C3CC')); lawn(k, TOP, [(-.33, -.17), (.335, -.15), (-.36, .10), (.31, .20)], 6, hues=('white', 'cream', 'peach')); heart(k, (0, -.222, TOP + .268), .262, (-10, 0, 0), ('#F79A92', '#DD5F57')); base = k.done(auto=60)
    P = friends.MADE['lamb'](); bpy.context.view_layer.update(); lo = min((o.matrix_world @ V(c)).z for o in P.values() for c in o.bound_box); hi = max((o.matrix_world @ V(c)).z for o in P.values() for c in o.bound_box); s = .86 / (hi - lo)
    for n, q in (('armL', 1), ('armR', -1)): P[n].rotation_euler = (RAD(-74), 0, RAD(9 * q))      # 두 팔로 하트를 안게
    e = bpy.data.objects.new('lamb', None); sc.collection.objects.link(e)
    for o in P.values(): o.parent = e
    e.scale = (s, s, s); e.location = (0, .03, TOP - lo * s); return [base, *P.values()]
def make_friend():
    k = Kit('friend'); drum(k, GRASS); T = TOP - .004; hill = lambda x, y: T + .115 * smooth(1 - math.hypot((x + .02) / .40, (y - .06) / .34)); import bmesh
    t = bmesh.new(); rings = [[t.verts.new((0, 0, hill(0, 0)))]]      # 낮은 언덕
    for i in range(1, 15): r = i / 14 * .405; rings.append([t.verts.new((math.cos(q) * r, math.sin(q) * r, hill(math.cos(q) * r, math.sin(q) * r))) for q in [j / 64 * math.tau for j in range(64)]])
    for A, B in zip(rings, rings[1:]):
        for i in range(64): j = (i + 1) % 64; t.faces.new((A[0], B[i], B[j]) if len(A) == 1 else (A[i], B[i], B[j], A[j]))
    k._add(t, Matrix.Identity(4), ('#B6E59A', '#86C983'), 'grass'); W = ('#DDA878', '#AF7750'); cx, cy, cz = -.05, .07, hill(-.05, .07); k.G = Matrix.Translation((cx, cy, cz)) @ Euler((0, 0, RAD(-7))).to_matrix().to_4x4()
    k.box((0, 0, .370), (.124, .100, .80), W, bevel=.028, seg=4); k.box((0, -.004, .520), (.470, .108, .122), W, bevel=.028, seg=4); S = garden.Sheets(); rnd = random.Random(3)
    for u, z, s in ((-.052, .085, 1), (.050, .155, -1), (-.050, .235, 1), (.046, .315, -1)):      # 기둥을 타고 오르는 잎과 꽃
        garden.sprig(S, V((u, -.052, z)), V((s * .5, -.2, .8)), V((0, -1, .15)), .105, rnd, garden.GREENS[int(z * 100) % 4])
    for u, z, r, h in ((-.050, .075, .066, 'pink'), (.052, .170, .056, 'white'), (-.040, .262, .050, 'peach')): garden.rose(S, V((u, -.060, z)), V((u * 3, -1, .35)), r, h, rnd)
    k.G = Matrix.Identity(4); M = Matrix.Translation((cx, cy, cz)) @ Euler((0, 0, RAD(-7))).to_matrix().to_4x4(); S.P = [tuple(M @ V(p)) for p in S.P]; S.into(k)
    bx, by = .205, -.215; bz = hill(bx, by) - .012; C = ('#B9C6F0', '#8395D2'); fold = lambda t, z: 1 + .05 * math.sin(9 * t) * smooth((z - .10) / .10)      # 보따리: 매듭 쪽으로 주름이 모인다
    k.lathe([(0, 0), (.095, .002), (.142, .030), (.160, .078), (.150, .128), (.115, .170), (.070, .196), (.044, .208), (.036, .222), (0, .226)], C, loc=(bx, by, bz), seg=54, wob=fold)
    k.ball((bx, by - .004, bz + .228), (.046, .042, .034), C, seg=22, ring=14)
    for q in (1, -1): k.ball((bx + .078 * q, by - .006, bz + .262), (.072, .026, .036), C, rot=(0, -30 * q, 8 * q), seg=24, ring=14)
    for t, z, r in ((-112, .060, .158), (-78, .108, .156), (-46, .054, .157), (-150, .100, .156), (-20, .110, .155), (-95, .150, .134)): k.ball((bx + math.cos(RAD(t)) * r, by + math.sin(RAD(t)) * r, bz + z), (.0155, .0155, .0155), '#FFFFFF', seg=12, ring=8)
    lawn(k, hill, [(-.27, -.22), (-.14, -.32), (-.37, -.03), (.36, .02)], 15, hues=('white', 'pink', 'cream')); return [k.done(auto=50)]
def make_all():
    k = Kit('all'); w, d, h = .86, .58, .285; k.box((0, 0, .035), (w + .05, d + .05, .07), RIM, bevel=.026, seg=4); k.box((0, 0, .065 + h / 2), (w, d, h), WOOD, bevel=.034, seg=4); z = .065 + h
    k.box((0, 0, z - .004), (w + .034, d + .034, .046), RIM, bevel=.019, seg=4); k.box((0, 0, z + .010), (w - .085, d - .085, .036), ('#FFFDF6', '#F6E6D3'), bevel=.012, seg=3)
    for i in range(9): k.ball((-.36 + i * .09, -d / 2 - .004, .065 + h * .46), (.0245, .0245, .0245), CREAM, seg=14, ring=9)      # 앞면의 진주 띠
    k.G = Matrix.Translation((0, d / 2 + .004, z + .016)) @ Euler((RAD(-14), 0, 0)).to_matrix().to_4x4()      # 뒤로 젖힌 뚜껑
    k.box((0, .010, .262), (w + .030, .062, .52), WOOD, bevel=.028, seg=4); k.box((0, -.016, .262), (w - .085, .038, .405), ('#F9B3A9', '#EC8D84'), bevel=.018, seg=3); k.G = Matrix.Identity(4)
    k.G = Matrix.Translation((0, -.03, z + .026)) @ Euler((0, 0, RAD(-10))).to_matrix().to_4x4(); k.lathe([(0, 0), (.155, 0), (.170, .014), (.155, .030), (0, .034)], GOLD, seg=48)      # 금빛 음표
    for x, dz in ((-.105, 0), (.120, .046)): k.ball((x, 0, .100 + dz), (.082, .056, .062), GOLD, rot=(0, -20, 0), seg=28, ring=18); k.tube([(x + .066, 0, .105 + dz), (x + .066, 0, .395 + dz)], .0190, GOLD, 14)
    k.prism([(-.058, .352), (.205, .398), (.205, .470), (-.058, .424)], -.026, .026, GOLD, bevel=.013, seg=3); k.G = Matrix.Identity(4); key(k, w / 2, -.07, .065 + h * .48, 0); return [k.done(auto=50)]

# ───────── 빛과 카메라 ─────────
def mat(name, glow=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .62; bs.inputs['Specular'].default_value = .28
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs['Color'], bs.inputs['Base Color'])
    if glow: nt.links.new(vc.outputs['Color'], bs.inputs['Emission']); bs.inputs['Emission Strength'].default_value = glow
    return m
CLAY, FIRE = mat('clay'), mat('fire', .55)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
def light(kind, energy, color, rot, angle): l = bpy.data.objects.new(kind, bpy.data.lights.new(kind, 'SUN')); l.data.energy = energy; l.data.color = color; l.data.angle = angle; l.rotation_euler = [RAD(r) for r in rot]; sc.collection.objects.link(l)
light('key', 2.05, (1, .955, .89), (46, -30, 0), .50); light('fill', .45, (.92, .95, 1), (62, 48, 0), 1.2)
w = bpy.data.worlds.new('w'); w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.90, .94, 1, 1); bg.inputs[1].default_value = .52; sc.world = w
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 96; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 448; sc.render.image_settings.color_mode = 'RGBA'
DIR = V((-1.05, -4, 1.85)); SEE = DIR.to_track_quat('Z', 'Y'); RIGHT, UP = SEE @ V((1, 0, 0)), SEE @ V((0, 1, 0))
def frame(on):
    """그림이 차지하는 자리: 가로·세로의 끝에서 끝까지"""
    bpy.context.view_layer.update(); q = [(RIGHT.dot(p), UP.dot(p)) for o in on for p in (o.matrix_world @ v.co for v in o.data.vertices)]; return min(x for x, _ in q), max(x for x, _ in q), min(y for _, y in q), max(y for _, y in q)
for name, make in (('all', make_all), ('hour', make_hour), ('world', make_world), ('love', make_love), ('friend', make_friend)):
    if ONLY and name not in ONLY: continue
    on = make()
    for o in on:
        m = FIRE if o.name.startswith('flame') else CLAY
        if o.data.materials: o.data.materials[0] = m
        else: o.data.materials.append(m)
    x0, x1, y0, y1 = frame(on); print('자리', name, *[round(v, 3) for v in (x0, x1, y0, y1)]); s = 1.46 if name != 'all' else max(x1 - x0, y1 - y0) * 1.13; x = (x0 + x1) / 2; y = y0 - .03 * s + s / 2 if name != 'all' else (y0 + y1) / 2      # 네 통은 바닥을 맞춘다
    cam.location = RIGHT * x + UP * y + DIR; cam.rotation_euler = SEE.to_euler(); cam.data.ortho_scale = s
    sc.render.filepath = os.path.join(OUT, f'song_{name}.png'); bpy.ops.render.render(write_still=True); print('SONG', name, sum(len(o.data.polygons) for o in on))
    for o in on: o.hide_render = True
