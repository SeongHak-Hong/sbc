# 동물 얼굴·선물 그림 (투명 배경). 화면의 3D 모델과 같은 것을 블렌더로 찍는다
import bpy, sys, os, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; ROOT, OUT = a[0], a[1]
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'island.blend')); sc = bpy.context.scene
objs = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
for o in objs.values(): o.hide_render = True
mat = bpy.data.materials.new('v'); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .8; bs.inputs['Specular'].default_value = .2
vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs['Color'], bs.inputs['Base Color'])
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 2.4; sun.data.angle = .5; sun.rotation_euler = (math.radians(44), math.radians(-26), 0); sun.data.color = (1, .95, .88); sc.collection.objects.link(sun)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.86, .92, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .85; sc.world = w
sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.use_gtao = True; sc.eevee.gtao_distance = .25; sc.eevee.taa_render_samples = 24; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 360; sc.render.image_settings.color_mode = 'RGBA'
def shot(name, parts, look, scale, pos=(-.9, -4, 1.5), yaw=0):
    on = []
    for n in parts:
        o = objs[n]; o.hide_render = False; on.append(o)
        if not o.data.materials: o.data.materials.append(mat)
        else: o.data.materials[0] = mat
    c = Vector(look); cam.location = c + Vector(pos); cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.ortho_scale = scale
    sc.render.filepath = os.path.join(OUT, f'pet_{name}.png'); bpy.ops.render.render(write_still=True)
    for o in on: o.hide_render = True
PETS = [n for n in ('rabbit', 'bear', 'lamb', 'cat', 'dog', 'fox') if f'{n}_eyeL' not in objs]      # 그림을 보고 빚은 친구는 화면과 같은 빛으로 찍는다 (characters.js 의 snap)
for n in PETS:
    shot(n, [f'{n}_{p}' for p in ('body', 'head', 'armL', 'armR', 'footL', 'footR')] + ['scarf'], (0, 0, .74 if n == 'rabbit' else .60), 1.74 if n == 'rabbit' else 1.44, (-1.0, -4, .8))
shot('gift-flower', ['gift_flower'], (0, 0, .19), .52, (-1, -4, 2.6)); shot('gift-tea', ['gift_tea'], (.02, 0, .10), .54, (-1, -4, 2.8)); shot('gift-lamp', ['gift_lamp'], (0, 0, .17), .46, (-1, -4, 1.7))
for n in PETS:   # 위쪽 동그라미에 넣는 얼굴
    shot(n + '-face', [f'{n}_head', f'{n}_body', f'{n}_armL', f'{n}_armR', 'scarf'], (0, 0, .92 if n == 'rabbit' else .78), 1.14 if n == 'rabbit' else 1.0, (-.6, -4, .55))
print('SHOTS OK')
