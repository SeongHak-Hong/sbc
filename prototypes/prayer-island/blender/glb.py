# 꺼내기 · 그늘 굽기 · GLB 쓰기 (build.py 와 friends.py 가 함께 쓴다)
#   꼭짓점 색에 그늘까지 구워 넣고, 색의 네 번째 칸에 조각 번호(지붕, 문, 창문 …)를 적는다
import json, math, os, struct
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from kit import IDS

SHADE = np.array([.60, .55, .74], np.float32)   # 그늘은 회색이 아니라 옅은 보라
CACHE = {}   # 오브젝트 이름 → (자리, 결, 색, 조각 번호, 세모, 그늘 빛깔, 세모마다 그늘을 드리우는지). soft.py 는 여기에 바로 넣는다
def extract(ob):
    if ob.name in CACHE: return CACHE[ob.name]
    me = ob.data; me.use_auto_smooth = True; me.calc_normals_split(); me.calc_loop_triangles(); L = len(me.loops)
    vi = np.zeros(L, np.int32); me.loops.foreach_get('vertex_index', vi); nr = np.zeros(L * 3, np.float32); me.loops.foreach_get('normal', nr)
    co = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co)
    cl = np.zeros(L * 4, np.float32); me.vertex_colors['Col'].data.foreach_get('color', cl)
    pid = np.zeros(len(me.polygons), np.int32); me.attributes['pid'].data.foreach_get('value', pid)
    st = np.zeros(len(me.polygons), np.int32); tt = st.copy(); me.polygons.foreach_get('loop_start', st); me.polygons.foreach_get('loop_total', tt)
    tri = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tri)
    CACHE[ob.name] = (co.reshape(-1, 3)[vi], nr.reshape(-1, 3), cl.reshape(-1, 4)[:, :3], np.repeat(pid, tt)[np.argsort(np.concatenate([np.arange(s, s + n) for s, n in zip(st, tt)]))] if len(st) else pid, tri.reshape(-1, 3), np.broadcast_to(SHADE, (L, 3)), np.ones(len(tri) // 3, bool))
    return CACHE[ob.name]

class Soup:
    def __init__(s, name): s.name = name; s.P, s.N, s.C, s.I, s.T, s.S, s.K = [], [], [], [], [], [], []; s.n = 0; s.extras = {}
    def add(s, ob, M=None, tint=None):
        P, N, C, I, T, S, K = extract(ob)
        if M is not None:
            m = np.array(M); P = P @ m[:3, :3].T + m[:3, 3]; q = m[:3, :3] / np.linalg.norm(m[:3, 0]); N = N @ q.T
        if tint: C = tint(C.copy(), I)
        s.P.append(P); s.N.append(N); s.C.append(C); s.I.append(I); s.T.append(T + s.n); s.n += len(P); s.S.append(S); s.K.append(K); return s
    def flat(s): return [np.concatenate(x) for x in (s.P, s.N, s.C, s.I, s.T)]

DIRS = []
for i in range(36):
    u = (i + .5) / 36; a = i * 2.39996; r = math.sqrt(u); DIRS.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
def bake(P, N, T, dist, floor=None, near=None):
    """꼭짓점마다 36줄기를 쏘아 가려진 만큼 어둡게 (0 가림 ~ 1 트임). near = 함께 서 있는 다른 조각 (자리, 세모). 둘째 값은 다른 덩어리 속에 묻혔는지"""
    verts = [tuple(p) for p in P.tolist()]; polys = [tuple(t) for t in T.tolist()]
    if near is not None: n = len(verts); verts += [tuple(p) for p in near[0].tolist()]; polys += [tuple(t) for t in (near[1] + n).tolist()]
    if floor: z = floor; n = len(verts); verts += [(-50, -50, z), (50, -50, z), (50, 50, z), (-50, 50, z)]; polys += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    tree = BVHTree.FromPolygons(verts, polys, all_triangles=True); ao = np.ones(len(P), np.float32); sunk = np.zeros(len(P), bool)
    for i in range(len(P)):
        n = Vector(N[i]);
        if n.length < .1: continue
        n.normalize(); t = n.orthogonal().normalized(); b = n.cross(t); o = Vector(P[i]) + n * .006; s = 0.0
        ph = (i * .618) % 1 * 6.283; cp, sp = math.cos(ph), math.sin(ph); back = 0
        for x, y, z in DIRS:
            x, y = x * cp - y * sp, x * sp + y * cp
            r = t * x + b * y + n * z; h = tree.ray_cast(o, r, dist)
            if h[0] is not None: s += (1 - h[3] / dist) ** .8; back += h[1].dot(r) > 0
        ao[i] = 1 - s / len(DIRS); sunk[i] = back > len(DIRS) * .55
    return ao, sunk
def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

class Glb:
    def __init__(s): s.nodes, s.meshes, s.accs, s.views, s.blob, s.stat = [], [], [], [], bytearray(), []
    def push(s, data, target, **acc):
        while len(s.blob) % 4: s.blob.append(0)
        s.views.append(dict(buffer=0, byteOffset=len(s.blob), byteLength=len(data), target=target, **({'byteStride': acc.pop('stride')} if 'stride' in acc else {})))
        s.blob.extend(data); s.accs.append(dict(bufferView=len(s.views) - 1, **acc)); return len(s.accs) - 1
    def export(s, name, soup, loc=(0, 0, 0), ao=.35, floor=None, extras=None, Q=2048.0, near=None, clay=0, loose=None):
        """clay: 찰흙 인형용. 그늘을 이웃 꼭짓점과 이만큼 여러 번 고르고, 가장 깊은 골에는 살굿빛을 한 번 더 얹는다. loose: 팔처럼 늘 움직이는 조각에서 다른 조각이 드리운 그늘을 남기는 정도 (다 남기면 팔을 들 때 얼룩으로 보인다)"""
        P, N, C, I, T = soup.flat()
        p16 = np.round(np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1) * Q);
        if np.abs(p16).max() > 32700: Q = Q * 32000 / np.abs(p16).max(); p16 = np.round(np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1) * Q)
        n8 = np.clip(np.round(np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1) * 127), -127, 127); c8 = np.round(np.clip(C, 0, 1) * 255)
        key = np.concatenate([p16.astype(np.int32), n8.astype(np.int32), c8.astype(np.int32), I[:, None].astype(np.int32)], 1)
        uq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); idx = inv[T]; SH = np.concatenate(soup.S)[first]
        ok = (idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2]); idx = idx[ok]; cast = idx[np.concatenate(soup.K)[ok]]
        UP = np.stack([uq[:, 0], -uq[:, 2], uq[:, 1]], 1) / Q; UN = np.stack([uq[:, 3], -uq[:, 5], uq[:, 4]], 1) / 127.0
        col = lin(uq[:, 6:9] / 255.0)
        if ao:
            a, sunk = bake(UP, UN, cast, ao, floor, near)
            if loose is not None: b, own = bake(UP, UN, cast, ao); a = np.where(sunk & ~own, b, b - loose * np.maximum(0, b - a)); sunk = own
            if clay:
                e = np.concatenate([idx[:, [0, 1]], idx[:, [1, 2]], idx[:, [2, 0]]]); m = np.maximum(np.bincount(e.reshape(-1), minlength=len(uq)), 1)
                for _ in range(4):      # 묻힌 꼭짓점은 겉에 드러난 이웃의 그늘을 빌려 온다. 그러지 않으면 검은 줄이 겉으로 번져 나온다
                    w = (~sunk).astype(float); c = np.bincount(e[:, 0], w[e[:, 1]], len(uq)) + np.bincount(e[:, 1], w[e[:, 0]], len(uq)); v = np.bincount(e[:, 0], (a * w)[e[:, 1]], len(uq)) + np.bincount(e[:, 1], (a * w)[e[:, 0]], len(uq)); hit = sunk & (c > 0); a[hit] = v[hit] / c[hit]; sunk = sunk & ~hit
                for _ in range(clay): a = a * .5 + .5 * (np.bincount(e[:, 0], a[e[:, 1]], len(uq)) + np.bincount(e[:, 1], a[e[:, 0]], len(uq))) / m
                col = col * (1 - np.array([0, .42, .62]) * np.clip((.55 - a) / .55, 0, 1)[:, None])
            a = np.clip((a - .12) / .88, 0, 1) ** 1.15; a = np.maximum(a, .16)
            keep = np.isin(uq[:, 9], [IDS['lamp'], IDS['water']]); a = np.where(keep, 1, a); col = col * (SH + (1 - SH) * a[:, None]) * (.80 + .20 * a[:, None])
        nv = len(uq); A = np.zeros((nv, 4), np.int16); A[:, :3] = uq[:, :3]; Bn = np.zeros((nv, 4), np.int8); Bn[:, :3] = uq[:, 3:6]
        Cc = np.zeros((nv, 4), np.uint8); Cc[:, :3] = np.clip(np.round(col * 255), 0, 255); Cc[:, 3] = uq[:, 9]
        ia = s.push(A.tobytes(), 34962, stride=8, componentType=5122, count=nv, type='VEC3', min=[int(x) for x in A[:, :3].min(0)], max=[int(x) for x in A[:, :3].max(0)])
        ib = s.push(Bn.tobytes(), 34962, stride=4, componentType=5120, normalized=True, count=nv, type='VEC3'); ic = s.push(Cc.tobytes(), 34962, stride=4, componentType=5121, normalized=True, count=nv, type='VEC4')
        ii = s.push(idx.astype(np.uint16 if nv < 65536 else np.uint32).tobytes(), 34963, componentType=5123 if nv < 65536 else 5125, count=int(idx.size), type='SCALAR')
        s.meshes.append(dict(name=name, primitives=[dict(attributes=dict(POSITION=ia, NORMAL=ib, COLOR_0=ic), indices=ii, material=0)]))
        s.nodes.append(dict(name=name, mesh=len(s.meshes) - 1, translation=[round(loc[0], 5), round(loc[2], 5), round(-loc[1], 5)], scale=[1 / Q] * 3, extras=extras or {})); s.stat.append((name, nv, len(idx)))
    def save(s, path, copyright):
        js = dict(asset=dict(version='2.0', generator='SBC prayer island (Blender)', copyright=copyright), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(s.nodes))))], nodes=s.nodes, meshes=s.meshes,
                  materials=[dict(name='toy', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.85))], accessors=s.accs, bufferViews=s.views, buffers=[dict(byteLength=len(s.blob))])
        while len(s.blob) % 4: s.blob.append(0)
        js['buffers'][0]['byteLength'] = len(s.blob); jb = json.dumps(js, separators=(',', ':')).encode(); jb += b' ' * (-len(jb) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(jb) + 8 + len(s.blob))); f.write(struct.pack('<I4s', len(jb), b'JSON') + jb); f.write(struct.pack('<I4s', len(s.blob), b'BIN\0') + s.blob)
        return os.path.getsize(path)
