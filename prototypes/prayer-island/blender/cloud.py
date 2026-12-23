# 부피가 있는 구름 한 덩이를 투명 배경으로 렌더 (Cycles)
import bpy, sys, math, random
a = sys.argv[sys.argv.index('--') + 1:]; OUT, SEED, MODE = a[0], int(a[1]), a[2]
SPP = int(a[3]) if len(a) > 3 else 64
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; rnd = random.Random(SEED)
import bmesh
bm = bmesh.new()
def s(x, y, z, r):
    from mathutils import Matrix
    bmesh.ops.create_icosphere(bm, subdivisions=3 if MODE == 'sea' else 2, radius=r, matrix=Matrix.Translation((x, y, z)))
if MODE == 'puff':
    W = rnd.uniform(1.35, 1.75)
    for i in range(13):
        t = (i + .5) / 13 * 2 - 1; env = max(0, 1 - abs(t) ** 1.8); r = .30 + .42 * env * rnd.uniform(.7, 1.1)
        s(t * W, rnd.uniform(-.3, .3), r * .5 + env * rnd.uniform(0, .34) - .40, r)
    for i in range(6): t = rnd.uniform(-.5, .5); s(t * W, rnd.uniform(-.2, .2), rnd.uniform(.2, .75) * (1 - abs(t)), rnd.uniform(.30, .50))
else:
    from mathutils import Matrix, Vector
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((0, 0, -.75)) @ Matrix.Diagonal((7, 7, 1.0, 1)))
    for i in range(58):
        x, y = rnd.uniform(-2, 2), rnd.uniform(-2, 2); r = rnd.choice([.34, .46, .60, .78, .95]) * rnd.uniform(.85, 1.15); z = -.30 + rnd.uniform(-.12, .10)
        for dx in (-4, 0, 4):
            for dy in (-4, 0, 4):
                if abs(x + dx) < 2.9 and abs(y + dy) < 2.9: s(x + dx, y + dy, z, r)
me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); mo = bpy.data.objects.new('m', me); sc.collection.objects.link(mo); mo.hide_render = True
vol = bpy.data.volumes.new('v'); vo = bpy.data.objects.new('v', vol); sc.collection.objects.link(vo)
m = vo.modifiers.new('m', 'MESH_TO_VOLUME'); m.object = mo; m.resolution_mode = 'VOXEL_AMOUNT'; m.voxel_amount = 90; m.density = 1.0; m.interior_band_width = .42 if MODE == 'puff' else .30; m.voxel_amount = 90 if MODE == 'puff' else 150
for size, st in (((.60, .30), (.22, .12)) if MODE == 'puff' else ()):
    tx = bpy.data.textures.new('t', 'CLOUDS'); tx.noise_scale = size; tx.noise_depth = 2
    d = vo.modifiers.new('d', 'VOLUME_DISPLACE'); d.texture = tx; d.strength = st; d.texture_map_mode = 'GLOBAL'; d.texture_mid_level = (.5, .5, .5)
mat = bpy.data.materials.new('c'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear()
pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (.985, .985, .985, 1); pv.inputs['Density'].default_value = 5.2 if MODE == 'puff' else 7.0; pv.inputs['Anisotropy'].default_value = .25
o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs['Volume'], o.inputs['Volume']); vo.data.materials.append(mat)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
if MODE == 'puff': cam.location = (0, -8, 5.2); cam.rotation_euler = (math.radians(57), 0, 0); cam.data.ortho_scale = 5.6; sc.render.resolution_x, sc.render.resolution_y = 512, 288
else: cam.location = (0, 0, 9); cam.data.ortho_scale = 4; sc.render.resolution_x = sc.render.resolution_y = 512
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 4.3 if MODE == 'puff' else 4.4; sun.data.angle = .5; sun.rotation_euler = (math.radians(35), math.radians(-28), 0); sun.data.color = (1, .945, .87); sc.collection.objects.link(sun)
w = bpy.data.worlds.new('w'); w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.76, .84, 1, 1); bg.inputs[1].default_value = .80; sc.world = w
sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences if 'cycles' in bpy.context.preferences.addons else None
if pr:
    try:
        pr.compute_device_type = 'CUDA'; pr.get_devices()
        for d in pr.devices: d.use = d.type == 'CUDA'
        sc.cycles.device = 'GPU'
    except Exception as e: print('CPU', e)
c = sc.cycles; c.samples = SPP; c.use_denoising = True; c.volume_bounces = 5; c.max_bounces = 6; c.volume_step_rate = 2.0; c.volume_max_steps = 128; c.use_adaptive_sampling = True
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = OUT
import time; t = time.time(); bpy.ops.render.render(write_still=True); print('TIME', round(time.time() - t, 1), sc.cycles.device)
