# 찰흙 도구: 덩어리들을 부드럽게 녹여 붙이고, 겉면 하나로 뽑아 꼭짓점마다 색을 칠한다
#   모양은 '이 점이 겉에서 얼마나 떨어졌나(안쪽은 음수)'를 돌려주는 함수로 적는다. P 는 (개수, 3) 배열
#   좌표: 앞이 -y, 위가 +z, 화면 오른쪽이 +x
import bpy, math
import numpy as np
from glb import CACHE
from kit import IDS, hexc

WARM = (.93, .50, .34)      # 골이 진 곳에 도는 빛깔: 찰흙은 그늘이 회색이 아니라 따뜻한 살굿빛이다

def col(h): return np.array(hexc(h))
def mixc(a, b, t): t = np.clip(t, 0, 1)[:, None]; return a * (1 - t) + b * t
def step(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ───────── 모양 ─────────
def lump(P, c, r, up=None, back=None, p=2.0, pz=None, axes=None):
    """둥근 덩어리. r = (좌우, 앞, 아래) 반지름(자리마다 다른 값이면 배열), up·back 을 주면 위쪽·뒤쪽 반지름이 달라진다.
    p 는 위에서 본 둥글기, pz 는 옆에서 본 둥글기: 2 면 타원, 클수록 네모에 가깝다"""
    q = P - np.asarray(c, float); pz = p if pz is None else pz
    if axes is not None: q = q @ np.asarray(axes, float).T      # axes 의 줄 = 이 덩어리의 가로·세로·높이 방향
    rx = r[0]; ry = np.where(q[:, 1] > 0, back if back is not None else r[1], r[1]); rz = np.where(q[:, 2] > 0, up if up is not None else r[2], r[2])
    x, y, z = np.abs(q[:, 0]) / rx + 1e-9, np.abs(q[:, 1]) / ry + 1e-9, np.abs(q[:, 2]) / rz + 1e-9
    h = (x ** p + y ** p) ** (1 / p); f = (h ** pz + z ** pz) ** (1 / pz); k = (h / f) ** (pz - 1); g = np.sqrt((k * (x / h) ** (p - 1) / rx) ** 2 + (k * (y / h) ** (p - 1) / ry) ** 2 + ((z / f) ** (pz - 1) / rz) ** 2)
    return (f - 1) / np.maximum(g, 1e-4)
def bone(P, a, b, ra, rb):
    """양 끝 굵기가 다른 둥근 막대"""
    a = np.asarray(a, float); d = np.asarray(b, float) - a; q = P - a; t = np.clip(q @ d / (d @ d), 0, 1)
    return np.linalg.norm(q - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
def brick(P, c, half, round_=0.0, axes=None):
    q = P - np.asarray(c, float)
    if axes is not None: q = q @ np.asarray(axes, float).T
    q = np.abs(q) - (np.asarray(half, float) - round_); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - round_
def melt(a, b, k):
    """둘을 합치면서 이음매를 k 만큼 녹인다 (k 가 작으면 골이 또렷하다)"""
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def carve(a, b, k): return -melt(-a, b, k)          # a 에서 b 를 도려낸다
def both(a, b, k): return -melt(-a, -b, k)          # a 와 b 가 겹친 곳만

# ───────── 겉면 뽑기 ─────────
def grad(f, P, e):
    return np.stack([f(P + d) - f(P - d) for d in np.eye(3) * e], 1) / (2 * e)
def settle(f, P, e, it=6, far=1.0):
    for _ in range(it):
        g = grad(f, P, e); n = np.maximum((g * g).sum(1), 1e-6); s = f(P) / n; m = np.linalg.norm(g, axis=1) * np.abs(s); s *= np.minimum(1, far / np.maximum(m, 1e-9)); P = P - g * s[:, None]
    return P
def nets(f, lo, hi, cell):
    lo = np.asarray(lo, float); n = np.ceil((np.asarray(hi, float) - lo) / cell).astype(int) + 1; m = n - 1
    G = np.stack(np.meshgrid(*[lo[i] + cell * np.arange(n[i]) for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    V = np.concatenate([f(g) for g in np.array_split(G, max(1, len(G) // 150000))]).reshape(n); s = V < 0
    sub = lambda A, c: A[c[0]:c[0] + m[0], c[1]:c[1] + m[1], c[2]:c[2] + m[2]]
    acc = np.zeros((*m, 3)); cnt = np.zeros(m)
    for a in [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]:
        for d in range(3):
            if a[d]: continue
            b = tuple(a[i] + (i == d) for i in range(3)); va, vb = sub(V, a), sub(V, b); x = (va < 0) != (vb < 0); t = np.where(x, va / np.where(x, va - vb, 1), 0)
            for i in range(3): acc[..., i] += (a[i] + (t if i == d else 0)) * x
            cnt += x
    act = cnt > 0; ids = -np.ones(m, int); ids[act] = np.arange(act.sum()); P = lo + cell * (np.argwhere(act) + acc[act] / cnt[act][:, None]); F = []
    for d in range(3):
        u, v = (d + 1) % 3, (d + 2) % 3; sl = [slice(None)] * 3; sl[d] = slice(0, -1); lo_ = s[tuple(sl)]; sl[d] = slice(1, None); hi_ = s[tuple(sl)]
        x = lo_ != hi_; k = np.argwhere(x); k = k[(k[:, u] > 0) & (k[:, v] > 0) & (k[:, u] < n[u] - 1) & (k[:, v] < n[v] - 1)]; eu, ev = np.eye(3, dtype=int)[u], np.eye(3, dtype=int)[v]
        q = np.stack([ids[tuple((k - o).T)] for o in (eu + ev, ev, 0 * eu, eu)], 1); inn = lo_[tuple(k.T)]; F.append(np.where(inn[:, None], q, q[:, ::-1]))
    return P, np.concatenate(F)
def thin(P, F, tris):
    """면 수를 tris 가까이로 줄인다 (굽은 곳은 촘촘히, 평평한 곳은 성기게)"""
    me = bpy.data.meshes.new('thin'); me.from_pydata(P.tolist(), [], F.tolist()); ob = bpy.data.objects.new('thin', me); bpy.context.scene.collection.objects.link(ob)
    md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1.0, tris / (len(F) * 2)); md.use_collapse_triangulate = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2 = ev.to_mesh(); m2.calc_loop_triangles()
    Q = np.zeros(len(m2.vertices) * 3); m2.vertices.foreach_get('co', Q); T = np.zeros(len(m2.loop_triangles) * 3, np.int32); m2.loop_triangles.foreach_get('vertices', T)
    ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return Q.reshape(-1, 3), T.reshape(-1, 3).astype(int)
def tidy(P, T, *more):
    used = np.unique(T); re = -np.ones(len(P), int); re[used] = np.arange(len(used)); return (P[used], re[T], *[m[used] for m in more])
def smooth_n(P, T):
    a = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for i in range(3): np.add.at(N, T[:, i], a)
    return N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]

class Clay:
    """덩어리 모음 하나 = 오브젝트 하나. S 를 곱해 화면 크기로 바꾼다"""
    def __init__(self, name, S, shade=WARM): self.name, self.S, self.shade = name, S, shade; self.P, self.N, self.C, self.I, self.T, self.H, self.K = [], [], [], [], [], [], []; self.n = 0
    def add(self, P, N, C, T, pid='none', shade=None, cast=True):
        """shade: 골에 도는 빛깔(없으면 오브젝트의 것), cast: 다른 덩어리에 그늘을 드리우는지"""
        self.H.append(np.broadcast_to(np.asarray(shade or self.shade, np.float32), P.shape)); self.K.append(np.full(len(T), cast)); C = np.broadcast_to(C, P.shape); self.P.append(P); self.N.append(N); self.C.append(C); self.I.append(np.full(len(P), IDS[pid])); self.T.append(T + self.n); self.n += len(P)
    def solid(self, f, lo, hi, cell, color, tris=None, hide=None, deep=3.0, pid='none', shade=None, cast=True):
        """모양 함수 f 의 겉면. hide(P) < -deep 인 곳(다른 덩어리 속)은 뺀다"""
        P, F = nets(f, lo, hi, cell); P = settle(f, P, cell * .12, far=cell * .5)
        T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
        if tris and tris < len(T): P, T = thin(P, F, tris); P = settle(f, P, cell * .12, far=cell * .5)
        if hide is not None: gone = hide(P) < -deep; T = T[~gone[T].all(1)]; P, T = tidy(P, T)
        N = grad(f, P, cell * .12); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
        self.add(P, N, color(P, N) if callable(color) else color, T, pid, shade, cast); return len(T)
    def plate(self, at, outline, lift, color, rings=(.35, .62, .82, .93, 1.0), pid='none'):
        """겉면에 올리는 도톰한 판. outline = (개수, 2) 닫힌 테두리, at(uv, 높이) → 자리, lift(q) = 가운데 0 ~ 가장자리 1 에서의 높이"""
        o = np.asarray(outline, float); c = o.mean(0); n = len(o); P = [at(c[None], np.array([lift(0)]))]; uv = [c[None]]
        for q in rings: u = c + (o - c) * q; P.append(at(u, np.full(n, float(lift(q))))); uv.append(u)
        P = np.concatenate(P); uv = np.concatenate(uv); i = np.arange(n); j = (i + 1) % n; T = [np.stack([i * 0, 1 + i, 1 + j], 1)]
        for r in range(len(rings) - 1): a, b = 1 + r * n, 1 + (r + 1) * n; T += [np.stack([a + i, b + i, b + j], 1), np.stack([a + i, b + j, a + j], 1)]
        T = np.concatenate(T); N = smooth_n(P, T)
        if N[0, 1] > 0 and P[0, 1] < 0: T = T[:, ::-1]; N = -N
        self.add(P, N, color(uv) if callable(color) else color, T, pid)
    def rope(self, pts, rad, color, seg=10, flat=1.0, side=None, pid='none', shade=None, cast=True):
        """길을 따라가는 둥근 줄. flat < 1 이면 납작하다 (side = 납작한 면이 보는 방향)"""
        P = np.asarray(pts, float); n = len(P); t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; r = np.array([rad(i / (n - 1)) if callable(rad) else rad for i in range(n)])
        nn = np.asarray(side, float) if side is not None else np.tile([0., 0., 1.], (n, 1)); nn = np.broadcast_to(nn, P.shape); nn = nn - t * (nn * t).sum(1)[:, None]; nn = nn / np.linalg.norm(nn, axis=1)[:, None]; bb = np.cross(t, nn)
        a = np.arange(seg) / seg * math.tau; R = (P[:, None] + (bb[:, None] * np.cos(a)[None, :, None] + nn[:, None] * np.sin(a)[None, :, None] * flat) * r[:, None, None]).reshape(-1, 3)
        caps = np.stack([P[0] - t[0] * r[0] * .5, P[-1] + t[-1] * r[-1] * .5]); Q = np.concatenate([R, caps]); i = np.arange(seg); j = (i + 1) % seg; T = []
        for k in range(n - 1): p, q = k * seg, (k + 1) * seg; T += [np.stack([p + i, p + j, q + j], 1), np.stack([p + i, q + j, q + i], 1)]
        T += [np.stack([i * 0 + n * seg, j, i], 1), np.stack([i * 0 + n * seg + 1, (n - 1) * seg + i, (n - 1) * seg + j], 1)]; T = np.concatenate(T); N = smooth_n(Q, T)
        if ((Q[:seg] - P[0]) * N[:seg]).sum() < 0: T = T[:, ::-1]; N = -N
        self.add(Q, N, color, T, pid, shade, cast)
    def done(self, pivot=(0, 0, 0)):
        P, N, C = (np.concatenate(x) for x in (self.P, self.N, self.C)); T, I = np.concatenate(self.T), np.concatenate(self.I); pv = np.asarray(pivot, float); P = (P - pv) * self.S
        me = bpy.data.meshes.new(self.name); me.from_pydata(P.tolist(), [], T.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool))
        vc = me.vertex_colors.new(name='Col'); vc.data.foreach_set('color', np.concatenate([np.clip(C, 0, 1)[T].reshape(-1, 3), np.ones((len(T) * 3, 1))], 1).reshape(-1).astype(np.float32))
        at = me.attributes.new('pid', 'INT', 'FACE'); at.data.foreach_set('value', I[T[:, 0]].astype(np.int32)); me.update(); me.use_auto_smooth = True; me.normals_split_custom_set_from_vertices(N.tolist())
        ob = bpy.data.objects.new(self.name, me); bpy.context.scene.collection.objects.link(ob); ob.location = pv * self.S
        CACHE[ob.name] = (P, N, np.clip(C, 0, 1), I, T, np.concatenate(self.H), np.concatenate(self.K)); return ob      # 꺼낼 때 블렌더를 거치지 않고 이 값을 그대로 쓴다
