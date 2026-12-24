# 넓은 화면 오른쪽 위의 단추 그림 다섯 장 (투명 배경)
#   blender -b --factory-startup --python menu.py -- <결과 폴더> [이름 …]   →  <결과 폴더>/menu_<이름>.png
#   song 음표(찬양 듣기) · list 목록판(목록) · isle 작은 섬(섬으로) · ask 모은 두 손(기도 부탁) · mine 하트를 붙인 편지(내 기도)
import bpy, bmesh, os, sys, math
from mathutils import Vector, Matrix, Euler
a = sys.argv[sys.argv.index('--') + 1:]; OUT, ONLY = a[0], a[1:]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
from kit import Kit, heart
V = Vector; RAD = math.radians; sc = bpy.context.scene

CORAL = ('#FFA296', '#DE5C57'); WOOD = ('#F0C391', '#CB905D'); GOLD = ('#FFE08E', '#E2A240'); LINE = ('#D9C3A3', '#C4A985'); LEAF = ('#A9DD8E', '#6FB573')
def pose(tilt, yaw): return Euler((RAD(tilt), 0, RAD(yaw))).to_matrix().to_4x4()
def rr(w, h, r, cz, n=9):
    """모서리가 둥근 네모의 둘레"""
    return [(sx * (w / 2 - r) + math.cos(t) * r, cz + sz * (h / 2 - r) + math.sin(t) * r) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for t in [RAD(a0 + 90 * i / (n - 1)) for i in range(n)]]

def make_song():
    k = Kit('song'); k.G = pose(-6, -4)
    for x, dz in ((-.215, 0), (.215, .075)):
        k.ball((x, 0, .13 + dz), (.168, .118, .130), CORAL, rot=(0, -22, 0), seg=44, ring=28); k.tube([(x + .112, 0, .14 + dz), (x + .112, 0, .70 + dz)], .054, CORAL, 22)
    k.prism([(-.157, .640), (.381, .736), (.381, .930), (-.157, .834)], -.062, .062, CORAL, bevel=.028, seg=5); return k.done(auto=60)
def make_list():
    k = Kit('list'); k.G = pose(-9, -5); k.prism(rr(.76, .94, .13, .47), -.045, .045, WOOD, bevel=.024, seg=4)
    k.prism(rr(.60, .72, .065, .425), -.072, -.040, ('#FFFEFA', '#F8ECDC'), bevel=.010, seg=3); k.prism(rr(.30, .125, .050, .855), -.098, -.020, GOLD, bevel=.020, seg=4)
    for i, (dot, end) in enumerate(((CORAL, .205), (('#FFD67C', '#EDAA45'), .150), (LEAF, .205))):      # 점과 글줄
        z = .640 - i * .205; k.ball((-.185, -.078, z), (.052, .030, .052), dot, seg=26, ring=16); k.tube([(-.070, -.078, z), (end, -.078, z)], .0265, LINE, 14)
        for x in (-.070, end): k.ball((x, -.078, z), (.0265, .0265, .0265), LINE, seg=16, ring=10)
    return k.done(auto=50)
def make_mine():
    k = Kit('mine'); k.G = pose(-9, -5); k.prism(rr(1.0, .70, .10, .35), -.055, .055, ('#C4E3F8', '#8FC0E8'), bevel=.030, seg=5)
    for s in (1, -1): k.tube([(.445 * s, -.056, .060), (.200 * s, -.058, .255), (.085 * s, -.058, .330)], .0095, '#77ABD6', 8)      # 접힌 자리
    k.prism([(-.452, .655), *[(math.cos(RAD(t)) * .085, .300 + math.sin(RAD(t)) * .075) for t in range(-140, -39, 10)], (.452, .655)][::-1], -.088, -.050, ('#E6F4FD', '#BFDFF6'), bevel=.015, seg=3)
    heart(k, (0, -.105, .285), .300, (0, 0, 0), ('#FF9C92', '#DC5550')); return k.done(auto=55)
def make_isle():
    k = Kit('isle'); wob = lambda t, z: 1 + .035 * math.sin(3 * t + 1) + .022 * math.sin(5 * t + z * 6)
    k.lathe([(0, -.400), (.085, -.385), (.190, -.310), (.300, -.190), (.400, -.070), (.445, .010)], ('#F6E7D9', '#CBAF9C'), seg=72, wob=wob)
    k.lathe([(.380, -.075), (.455, -.050), (.498, .000), (.492, .048), (.440, .082), (.300, .098), (0, .104)], ('#B4E497', '#78BC7B'), seg=72, wob=wob)
    k.lathe([(.075, .070), (.052, .130), (.046, .330), (0, .340)], ('#B5815E', '#86583F'), loc=(-.04, .05, 0), seg=26)
    bell = [(0, 1), (.20, .985), (.40, .92), (.60, .77), (.77, .56), (.91, .33), (1, .13), (.985, .035), (.88, 0), (.55, .05), (0, .07)]
    for z0, h, r, ph, c in ((.215, .420, .315, .4, ('#FFD6DF', '#F0A0B6')), (.500, .380, .228, 2.1, ('#FFE4E9', '#F4AEC0'))):      # 두 층으로 된 분홍 나무
        k.lathe([(x * r, z0 + y * h) for x, y in bell], c, loc=(-.04, .05, 0), seg=64, wob=lambda t, z: 1 + .040 * math.sin(6 * t + ph))
    for x, y, c in ((.250, -.300, '#FFFFFF'), (.355, -.120, '#FFD9E0'), (-.215, -.350, '#FFFFFF'), (-.365, -.140, '#FFE9A8'), (.050, -.400, '#FFD9E0')):      # 풀밭의 작은 꽃
        k.ball((x, y, .118), (.038, .038, .027), c, seg=18, ring=12); k.ball((x, y - .004, .140), (.015, .015, .010), '#F4B84E', seg=12, ring=8)
    return k.done(auto=55)

def clay(k, make, color, mats, vox=.011, it=7):
    """여러 덩어리를 찰흙처럼 이어 붙이고 문질러 한 덩어리로 (손가락 사이의 골은 부드럽게 남아요)"""
    q = Kit('raw'); make(q); o = q.done(auto=180); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = it
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    for M in mats: t = bmesh.new(); t.from_mesh(me); k._add(t, M, color, 'none')
    bpy.data.objects.remove(o)
def bone(q, p0, p1, r0, r1, n=7):
    a, b = V(p0), V(p1); q.tube([a.lerp(b, i / (n - 1)) for i in range(n)], lambda u: r0 + (r1 - r0) * u, '#FFFFFF', 18)
    for p, r in ((a, r0), (b, r1)): q.ball(p, (r, r, r), '#FFFFFF', seg=20, ring=14)
def make_ask():
    k = Kit('ask'); k.G = pose(-6, -30); arc = lambda x, z, r, a0, a1: [(x + math.cos(RAD(d)) * r, z + math.sin(RAD(d)) * r) for d in range(a0, a1 + 1, 15)]
    def hand(q):      # 손바닥 · 손목 · 손가락 넷 · 엄지
        q.ball((.104, .010, .215), (.110, .222, .205), '#FFFFFF', seg=36, ring=24); bone(q, (.104, .015, .08), (.165, .015, -.10), .125, .120)
        for y, z, lean in ((-.158, .610, .016), (-.053, .705, .005), (.054, .725, -.005), (.160, .655, -.018)): bone(q, (.092, y, .30), (.064, y + lean, z), .0720, .0610)
        bone(q, (.096, -.188, .165), (.072, -.262, .405), .0720, .0640)
    clay(k, hand, ('#FFD8B9', '#E9A37E'), (Matrix.Identity(4), Matrix.Diagonal((-1, 1, 1, 1))))
    for s in (1, -1):      # 소매
        at = dict(loc=(.142 * s, .015, -.010), rot=(0, -26 * s, 0), seg=56); k.lathe([(0, -.092), *arc(.152, -.040, .052, -90, 0), *arc(.152, -.018, .052, 0, 90), (0, .034)], ('#F1EAFF', '#D6C5F5'), **at)
        k.lathe([(0, -.335), *arc(.176, -.289, .046, -90, 0), (.208, -.200), (.188, -.080), (0, -.080)], ('#C3ABEF', '#9678D3'), **at)
    return k.done(auto=60)

m = bpy.data.materials.new('clay'); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .55; bs.inputs['Specular'].default_value = .30
vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs['Color'], bs.inputs['Base Color'])
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
def light(energy, color, rot, angle): l = bpy.data.objects.new('light', bpy.data.lights.new('light', 'SUN')); l.data.energy = energy; l.data.color = color; l.data.angle = angle; l.rotation_euler = [RAD(r) for r in rot]; sc.collection.objects.link(l)
light(2.05, (1, .955, .89), (46, -30, 0), .50); light(.45, (.92, .95, 1), (62, 48, 0), 1.2)      # 오르골 그림(songs.py)과 같은 빛
w = bpy.data.worlds.new('w'); w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.90, .94, 1, 1); bg.inputs[1].default_value = .52; sc.world = w
r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 96; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.view_settings.view_transform = 'Standard'; r.film_transparent = True; r.resolution_x = r.resolution_y = 288; r.resolution_percentage = 100
DIR = V((-.85, -4, 1.10)); SEE = DIR.to_track_quat('Z', 'Y'); RIGHT, UP = SEE @ V((1, 0, 0)), SEE @ V((0, 1, 0))
for name, make in (('song', make_song), ('list', make_list), ('isle', make_isle), ('ask', make_ask), ('mine', make_mine)):
    if ONLY and name not in ONLY: continue
    o = make(); o.data.materials.append(m); bpy.context.view_layer.update(); q = [(RIGHT.dot(p), UP.dot(p)) for p in (o.matrix_world @ v.co for v in o.data.vertices)]
    x0, x1, y0, y1 = min(x for x, _ in q), max(x for x, _ in q), min(y for _, y in q), max(y for _, y in q); cam.data.ortho_scale = max(x1 - x0, y1 - y0) * 1.06
    cam.location = RIGHT * (x0 + x1) / 2 + UP * (y0 + y1) / 2 + DIR; cam.rotation_euler = SEE.to_euler(); r.filepath = os.path.join(OUT, f'menu_{name}.png'); bpy.ops.render.render(write_still=True); print('MENU', name, len(o.data.polygons)); o.hide_render = True
