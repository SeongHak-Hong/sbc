# 작은 모델링 도구: 도형을 만들어 한 오브젝트에 모으고, 꼭짓점마다 색(sRGB)과 번호(pid)를 칠한다
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix, Euler, noise

IDS = dict(none=0, roof=1, door=2, glass=3, lamp=4, water=5, heart=6, grass=7, scarf=8, bell=9, gold=10, leaf=11, bloom=12)

def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
def mix(a, b, t):
    t = max(0.0, min(1.0, t)); return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def smooth(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)

class Surf:
    """둥근 덩어리 여러 개를 부드럽게 이어 붙인 겉면 (가운데 점에서 바깥으로 본 별 모양)"""
    def __init__(self, center, ells, k=.10):
        self.c = Vector(center); self.k = k
        self.e = [(Vector(c), Vector(r)) for c, r in ells]
    def f(self, p):
        d = None
        for c, r in self.e:
            q = p - c
            k0 = math.sqrt((q.x / r.x) ** 2 + (q.y / r.y) ** 2 + (q.z / r.z) ** 2)
            k1 = math.sqrt((q.x / r.x ** 2) ** 2 + (q.y / r.y ** 2) ** 2 + (q.z / r.z ** 2) ** 2)
            v = k0 * (k0 - 1) / k1 if k1 > 1e-9 else -min(r)
            if d is None: d = v
            else:
                h = max(self.k - abs(d - v), 0) / self.k; d = min(d, v) - h * h * self.k * .25
        return d
    def at(self, d, off=0.0):
        d = d.normalized(); hi = 1.2; n = 48
        t = hi
        while t > 0 and self.f(self.c + d * t) > 0: t -= hi / n
        lo, up = t, t + hi / n
        for _ in range(14):
            m = (lo + up) / 2
            if self.f(self.c + d * m) > 0: up = m
            else: lo = m
        return self.c + d * (lo + off)
    def normal(self, p):
        e = 1e-3; g = Vector([self.f(p + Vector(v)) - self.f(p - Vector(v)) for v in ((e, 0, 0), (0, e, 0), (0, 0, e))])
        return g.normalized()

def direc(az, el):
    """앞(-y)을 0도로 본 좌우 각(az, 오른쪽 +)과 위아래 각(el)"""
    a, e = math.radians(az), math.radians(el)
    return Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))

def spread(fixed, count, ok=lambda d: True, seed=3, steps=260):
    """이미 자리 잡은 방향들(fixed) 둘레에 나머지를 서로 밀어내며 고르게 편다. ok(d)가 거짓인 곳은 비워 둔다"""
    rng = np.random.default_rng(seed); P = []
    while len(P) < count:
        d = rng.normal(size=3); d /= np.linalg.norm(d)
        if ok(d): P.append(d)
    P = np.array(P); F = np.array([np.array(f) / np.linalg.norm(f) for f in fixed]) if len(fixed) else np.zeros((0, 3)); i = np.arange(len(P))
    for s in range(steps):
        A = np.vstack([P, F]); D = P[:, None] - A[None]; q = np.linalg.norm(D, axis=2) + 1e-6
        f = D / q[..., None] ** 4; f[i, i] = 0; f = f.sum(1); f -= (f * P).sum(1)[:, None] * P
        n = np.linalg.norm(f, axis=1)[:, None]; Q = P + f / np.maximum(n, 1e-6) * np.minimum(n * .004, .06 * (1 - s / steps) + .004); Q /= np.linalg.norm(Q, axis=1)[:, None]
        for j, v in enumerate(Q):
            if ok(v): P[j] = v
    return [tuple(v) for v in P]

class Kit:
    """도형 모음 하나 = 오브젝트 하나"""
    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.color.new('Col')
        self.idl = self.bm.faces.layers.int.new('pid')
        self.G = Matrix.Identity(4)

    def _paint(self, faces, color, pid, axis=2):
        faces = [f for f in faces if f.is_valid]
        verts = {v for f in faces for v in f.verts}
        lo = min(v.co[axis] for v in verts); hi = max(v.co[axis] for v in verts)
        if isinstance(color, str): color = (color, color)
        fn = color if callable(color) else None
        if not fn: top, bot = hexc(color[0]), hexc(color[1])
        for f in faces:
            f[self.idl] = IDS[pid]; f.smooth = True
            for l in f.loops:
                c = fn(l.vert.co, f.normal) if fn else mix(bot, top, (l.vert.co[axis] - lo) / max(1e-6, hi - lo))
                l[self.col] = (c[0], c[1], c[2], 1.0)

    def _add(self, tmp, mat, color, pid, axis=2):
        bmesh.ops.transform(tmp, matrix=self.G @ mat, verts=tmp.verts)
        if (self.G @ mat).to_3x3().determinant() < 0: bmesh.ops.reverse_faces(tmp, faces=tmp.faces[:])   # 거울처럼 뒤집힌 자리에 놓으면 면도 뒤집어 줘요 (안 그러면 웹에서 속만 보여요)
        me = bpy.data.meshes.new('tmp'); tmp.to_mesh(me); tmp.free()
        n0 = len(self.bm.faces); self.bm.from_mesh(me); bpy.data.meshes.remove(me)
        self.bm.faces.ensure_lookup_table(); faces = self.bm.faces[n0:]
        self.bm.normal_update(); self._paint(faces, color, pid, axis)
        return faces

    @staticmethod
    def M(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        return Matrix.Translation(loc) @ Euler([math.radians(r) for r in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*scale, 1))

    def ball(self, loc, size, color, rot=(0, 0, 0), seg=16, ring=10, pid='none', mat=None):
        t = bmesh.new(); bmesh.ops.create_uvsphere(t, u_segments=seg, v_segments=ring, radius=1.0)
        return self._add(t, (mat @ Matrix.Diagonal((*size, 1))) if mat else self.M(loc, rot, size), color, pid)

    def blob(self, surf, color, seg=26, ring=18, pid='none'):
        t = bmesh.new(); top = t.verts.new(surf.at(Vector((0, 0, 1)))); rings = []
        for j in range(1, ring):
            ph = math.pi * j / ring
            rings.append([t.verts.new(surf.at(Vector((math.cos(a) * math.sin(ph), math.sin(a) * math.sin(ph), math.cos(ph))))) for a in [i / seg * math.tau for i in range(seg)]])
        bot = t.verts.new(surf.at(Vector((0, 0, -1))))
        for i in range(seg):
            j = (i + 1) % seg
            t.faces.new((top, rings[0][i], rings[0][j])); t.faces.new((rings[-1][j], rings[-1][i], bot))
            for a, b in zip(rings, rings[1:]): t.faces.new((a[i], b[i], b[j], a[j]))
        bmesh.ops.recalc_face_normals(t, faces=t.faces)
        return self._add(t, Matrix.Identity(4), color, pid)

    def fleece(self, center, core, tufts, color, sub=5, soft=.010, hide=None, shrink=None, valley='#DCD1E2', pid='none'):
        """양털: 속심 타원과 둥근 털뭉치들의 '바깥 겉면 하나'. 공을 따로 붙이지 않아서 사이로 속이 비치지 않는다.
        tufts = [(방향, 속심에서 앉는 깊이 0~1, 반지름)], hide = 살 겉면(그 속에 묻힌 면은 지운다), shrink = 속심을 살 아래로 낮출 곳"""
        t = bmesh.new(); bmesh.ops.create_icosphere(t, subdivisions=sub, radius=1.0); t.verts.ensure_lookup_table()
        R = np.array(core); q = np.array([v.co[:] for v in t.verts]) * R; t0 = np.linalg.norm(q, axis=1); d = q / t0[:, None]; L = [t0 * (shrink(d) if shrink else 1.0)]
        for v, a, s in tufts:
            v = np.array(v) / np.linalg.norm(v); p = v * R * a; b = d @ p; k = b * b - (p @ p - s * s); L.append(np.where((k > 0) & (b > 0), b + np.sqrt(np.maximum(k, 0)), 0.0))
        L = np.array(L); m = L.max(0); T = m + soft * np.log(np.exp((L - m) / soft).sum(0)); hmax = float((T - t0).max()); c = Vector(center)
        for v, di, r in zip(t.verts, d, T): v.co = c + Vector(di) * float(r)
        if hide:
            gone = {v for v in t.verts if hide.f(v.co) < -.030}; bmesh.ops.delete(t, geom=[f for f in t.faces if all(v in gone for v in f.verts)], context='FACES')
        zs = [v.co.z for v in t.verts]; z0, z1 = min(zs), max(zs); lo, hi, va = hexc(color[1]), hexc(color[0]), hexc(valley)
        def paint(co, n):   # 털뭉치 사이 골은 아주 옅은 보랏빛
            r = np.array(co) - np.array(center); u = r / R; u = u / np.linalg.norm(u); h = (np.linalg.norm(r) - np.linalg.norm(u * R)) / hmax
            return mix(va, mix(lo, hi, smooth((co.z - z0) / (z1 - z0) * 1.6)), smooth(h * 1.25 + .10))
        return self._add(t, Matrix.Identity(4), paint, pid)

    def patch(self, surf, az, el, w, h, color, roll=0, seg=22, off=.006, pid='none', shape=None):
        """겉면에 얹는 둥근 무늬. w·h 는 반너비(각도). 가장자리는 겉면 속으로 살짝 들어가 매끈하다"""
        t = bmesh.new(); d = direc(az, el); R = direc(az + 90, 0); U = R.cross(d) * -1
        U = d.cross(R) if d.cross(R).z > 0 else -d.cross(R)
        cr, sr = math.cos(math.radians(roll)), math.sin(math.radians(roll))
        def P(q, a):
            k = shape(a) if shape else 1.0
            x, y = math.cos(a) * math.radians(w) * q * k, math.sin(a) * math.radians(h) * q * k
            x, y = x * cr - y * sr, x * sr + y * cr
            o = off if q < .9 else -.004
            return surf.at(d + R * math.tan(x) + U * math.tan(y), o)
        c = t.verts.new(P(0, 0)); prev = None
        for q in (.34, .66, .88, 1.0):
            ring = [t.verts.new(P(q, i / seg * math.tau)) for i in range(seg)]
            for i in range(seg):
                j = (i + 1) % seg
                if prev is None: t.faces.new((c, ring[i], ring[j]))
                else: t.faces.new((prev[i], ring[i], ring[j], prev[j]))
            prev = ring
        # 방향을 바깥으로
        t.normal_update()
        s = sum(f.normal.dot(f.calc_center_median() - surf.c) for f in t.faces)
        if s < 0: bmesh.ops.reverse_faces(t, faces=t.faces)
        return self._add(t, Matrix.Identity(4), color, pid)

    def box(self, loc, size, color, bevel=0.04, seg=2, rot=(0, 0, 0), pid='none', taper=1.0):
        t = bmesh.new(); bmesh.ops.create_cube(t, size=1.0)
        for v in t.verts:
            if v.co.z > 0: v.co.x *= taper; v.co.y *= taper
            v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
        if bevel > 0: bmesh.ops.bevel(t, geom=t.edges[:] + t.verts[:], offset=bevel, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
        return self._add(t, self.M(loc, rot), color, pid)

    def lathe(self, prof, color, loc=(0, 0, 0), rot=(0, 0, 0), seg=20, pid='none', wob=None, scale=(1, 1, 1)):
        t = bmesh.new(); rings = []
        for r, z in prof:
            if r < 1e-5: rings.append([t.verts.new((0, 0, z))]); continue
            rings.append([t.verts.new((math.cos(a) * r * (wob(a, z) if wob else 1), math.sin(a) * r * (wob(a, z) if wob else 1), z)) for a in [i / seg * math.tau for i in range(seg)]])
        for a, b in zip(rings, rings[1:]):
            if len(a) == 1 and len(b) == 1: continue
            for i in range(seg):
                j = (i + 1) % seg
                if len(a) == 1: t.faces.new((a[0], b[j], b[i]))
                elif len(b) == 1: t.faces.new((a[i], a[j], b[0]))
                else: t.faces.new((a[i], a[j], b[j], b[i]))
        bmesh.ops.recalc_face_normals(t, faces=t.faces)
        return self._add(t, self.M(loc, rot, scale), color, pid)

    def tube(self, pts, rad, color, seg=10, pid='none', cap=True):
        t = bmesh.new(); P = [Vector(p) for p in pts]; n = len(P); rings = []
        T = [(P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized() for i in range(n)]
        s = T[0].cross(Vector((0, 0, 1)))
        if s.length < 1e-3: s = T[0].cross(Vector((1, 0, 0)))
        s.normalize()
        for i, p in enumerate(P):
            if i: s = (T[i - 1].rotation_difference(T[i]) @ s); s = (s - T[i] * s.dot(T[i])).normalized()
            u = T[i].cross(s); r = rad(i / (n - 1)) if callable(rad) else rad
            rings.append([t.verts.new(p + s * math.cos(a) * r + u * math.sin(a) * r) for a in [k / seg * math.tau for k in range(seg)]])
        for a, b in zip(rings, rings[1:]):
            for i in range(seg): j = (i + 1) % seg; t.faces.new((a[i], a[j], b[j], b[i]))
        if cap: t.faces.new(list(reversed(rings[0]))); t.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(t, faces=t.faces)
        return self._add(t, Matrix.Identity(4), color, pid)

    def prism(self, outline, y0, y1, color, bevel=0.0, seg=2, loc=(0, 0, 0), rot=(0, 0, 0), pid='none'):
        t = bmesh.new(); f = t.faces.new([t.verts.new((x, y0, z)) for x, z in outline])
        r = bmesh.ops.extrude_face_region(t, geom=[f])
        bmesh.ops.translate(t, vec=(0, y1 - y0, 0), verts=[g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(t, faces=t.faces)
        if bevel > 0:
            caps = [e for e in t.edges if len({round(v.co.y, 4) for v in e.verts}) == 1]
            bmesh.ops.bevel(t, geom=caps, offset=bevel, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
        return self._add(t, self.M(loc, rot), color, pid)

    def done(self, pivot=None, auto=40):
        me = bpy.data.meshes.new(self.name)
        self.bm.normal_update(); self.bm.to_mesh(me); self.bm.free()
        me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(auto)
        ob = bpy.data.objects.new(self.name, me); bpy.context.scene.collection.objects.link(ob)
        if pivot:
            p = Vector(pivot); me.transform(Matrix.Translation(-p)); ob.location = p
        return ob
