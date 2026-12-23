# 친구들이 함께 쓰는 것: 크기, 그늘 빛깔, 얼굴 겉면에 얹는 판과 줄, 팔다리, 뜨개
#   길이 단위는 그림의 점(px). 앞이 -y, 위가 +z, 그림의 오른쪽이 +x, 발바닥이 z = 0
#   조각: body head armL armR footL footR + 표정 eyeL eyeR(뜬 눈) browL browR(눈썹) mouth(평소 입) / shut(감은 눈) joy(기쁠 때 눈) smile(잔잔한 입)
import math
import numpy as np
from soft import Clay, bone, both, brick, carve, col, grad, lump, melt, mixc, settle, step

TALL = 1.28                           # 화면에서의 키. 그림 속 키(귀는 빼고) 몇 점을 이 길이로 줄일지는 동물마다 정한다
EXTRA = ('shut', 'joy', 'smile')      # 평소에는 숨겨 두는 표정
AO = .16                              # 그늘이 번지는 거리: 작은 찰흙 인형처럼 맞닿은 곳에만 또렷하게
CLEAR = (1.0, .94, .90)               # 골에 도는 빛깔: 눈은 그늘에서도 맑게, 털은 살구, 살은 분홍, 실은 옅은 겨자
WOOLY, FLESH, YARN, LEATHER, CLOTH = (.90, .44, .24), (.96, .60, .50), (.84, .76, .48), (.82, .70, .44), (.78, .62, .56)
SIDES = ((-1, 'L'), (1, 'R'))         # 그림에서 본 왼쪽·오른쪽

# ───────── 얼굴에 얹기 ─────────
def facing(f, y0=-330.0, y1=60.0, el=0.0):
    """앞에서 들어가 겉면 f 를 만나는 자리. 돌려주는 on(uv, 높이) 는 앞 그림에서 잰 (x, z) 를 겉면 위의 점으로 바꾼다. el = 그림을 그린 눈높이(도): 앞으로 나온 곳일수록 그림에서는 낮게 보인 만큼 올려 준다"""
    k = math.tan(math.radians(el))
    def on(uv, h=0.0):
        uv = np.asarray(uv, float); n = len(uv); ys = np.arange(y0, y1, 3.0); V = f(np.stack([np.repeat(uv[:, 0], len(ys)), np.tile(ys, n), np.repeat(uv[:, 1], len(ys)) - np.tile(ys, n) * k], 1)).reshape(n, -1); miss = ~(V < 0).any(1); i = np.maximum(np.argmax(V < 0, 1), 1); near = ys[np.argmin(V, 1)]
        a, b = ys[i - 1], ys[i]
        for _ in range(12): m = (a + b) / 2; inn = f(np.stack([uv[:, 0], m, uv[:, 1] - m * k], 1)) < 0; a, b = np.where(inn, a, m), np.where(inn, m, b)
        b = np.where(miss, near, b)      # 비껴간 곳은 가장 가까이 지나간 자리로
        p = np.stack([uv[:, 0], b, uv[:, 1] - b * k], 1); g = grad(f, p, .6); g /= np.linalg.norm(g, axis=1)[:, None]; return p + g * np.broadcast_to(np.asarray(h, float), n)[:, None]
    return on
def turn(o, deg, c=(0, 0)):
    """(x, z) 점들을 c 둘레로 돌린다 (+ 는 시계 반대쪽)"""
    a = math.radians(deg); q = np.asarray(o, float) - c; return np.stack([q[:, 0] * math.cos(a) - q[:, 1] * math.sin(a), q[:, 0] * math.sin(a) + q[:, 1] * math.cos(a)], 1) + c
def oval(cx, cz, w, h, p=2.0, n=36, deg=0, low=None):
    """둥근 테두리 (반너비 w, 반높이 h). p 가 크면 네모에 가깝고, low 를 주면 아래쪽 반높이가 달라진다"""
    a = np.arange(n) / n * math.tau; c, s = np.cos(a), np.sin(a); e = 2 / p; o = np.stack([cx + np.sign(c) * np.abs(c) ** e * w, cz + np.sign(s) * np.abs(s) ** e * np.where(s < 0, low or h, h)], 1); return turn(o, deg, (cx, cz)) if deg else o
def arc(cx, cz, w, h, n=17, p=2.0, deg=0):
    """가운데가 h 만큼 솟은(음수면 처진) 활. 양 끝은 cz 높이"""
    x = np.linspace(-1, 1, n); o = np.stack([cx + x * w, cz + h * (1 - np.abs(x) ** p)], 1); return turn(o, deg, (cx, cz)) if deg else o
def taper(r, tip=.6, p=3):
    """가운데 굵기 r, 양 끝은 tip 배로 가늘어지는 줄"""
    return lambda t: r * (1 - (1 - tip) * abs(t * 2 - 1) ** p)
def patch(k, on, outline, color, lift=1.4, dome=0.0, rings=(.35, .62, .82, .93, 1.0), pid='none', wall=None):
    """겉면에 붙는 얇은 무늬. 가장자리는 겉면 속으로 살짝 묻혀 또렷하게 끊긴다. wall 을 주면 가장자리가 그 높이의 턱이 된다 (다른 무늬 위에 얹을 때)"""
    if wall: k.plate(on, outline, lambda t: -1.6 if t > 1.001 else wall + (lift + dome * (1 - t * t) - wall) * (1 - t ** 8), color, rings=(*rings, 1.02), pid=pid); return
    k.plate(on, outline, lambda t: lift + dome * (1 - t * t) - (lift + 1.6) * t ** 14, color, rings=rings, pid=pid)
def curve(pts, n=40, turns=4):
    """듬성듬성 적은 자리들을 부드러운 길로"""
    pts = np.asarray(pts, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); d /= d[-1]; t = np.linspace(0, 1, n); q = np.stack([np.interp(t, d, pts[:, i]) for i in range(pts.shape[1])], 1)
    for _ in range(turns): q[1:-1] = (q[:-2] + q[1:-1] * 2 + q[2:]) / 4
    return q
def tips(p, nn, r, a=True, b=True, k=5):
    """띠의 끝을 둥글게: 길 p 의 앞(a)·뒤(b) 끝을 반지름 r 의 반원으로 잇는다. (길, 방향, 굵기) 를 돌려준다"""
    f = np.linspace(0, math.radians(84), k + 1)[1:, None]; R = np.full(len(p), float(r))
    if a: d = p[0] - p[1]; d /= np.linalg.norm(d); p = np.concatenate([(p[0] + d * np.sin(f) * r)[::-1], p]); nn = np.concatenate([np.repeat(nn[:1], k, 0), nn]); R = np.concatenate([np.cos(f[::-1, 0]) * r, R])
    if b: d = p[-1] - p[-2]; d /= np.linalg.norm(d); p = np.concatenate([p, p[-1] + d * np.sin(f) * r]); nn = np.concatenate([nn, np.repeat(nn[-1:], k, 0)]); R = np.concatenate([R, np.cos(f[:, 0]) * r])
    return p, nn, R
def lay(f, pts, lift=0.0, n=40, turns=4):
    """길을 겉면 f 위에 눕힌다. (길, 겉면이 보는 방향) 을 돌려준다"""
    g = lambda P: f(P) - lift; q = settle(g, curve(pts, n, turns), .6, it=14, far=6.0); nn = grad(f, q, .6); return q, nn / np.linalg.norm(nn, axis=1)[:, None]
def frame(n):
    """n 쪽을 바라보는 판의 세 방향: 가로(그림의 오른쪽), 뒤, 위"""
    n = np.asarray(n, float); n = n / np.linalg.norm(n); u = np.cross(-n, [0, 0, 1.0]); u /= np.linalg.norm(u); return np.stack([u, -n, np.cross(u, -n)])
def round_box(a, b, e):
    """두 거리(가로, 두께)를 e 만큼 둥글게 겹친 모서리"""
    a, b = a + e, b + e; return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - e
def limb(P, pts, rad, k=6.0):
    """굵기가 달라지는 둥근 막대를 이어 붙인 팔다리"""
    d = bone(P, pts[0], pts[1], rad[0], rad[1])
    for i in range(1, len(pts) - 1): d = np.minimum(d, bone(P, pts[i], pts[i + 1], rad[i], rad[i + 1])) if k is None else melt(d, bone(P, pts[i], pts[i + 1], rad[i], rad[i + 1]), k)
    return d
def hose(P, pts, n=9, turns=2):
    """굵기가 달라지는 부드러운 관. pts 의 줄마다 (x, y, z, 굵기). 촘촘히 나눠 이어서 마디가 불거지지 않는다"""
    q = curve(pts, n, turns); return np.minimum.reduce([bone(P, a[:3], b[:3], a[3], b[3]) for a, b in zip(q[:-1], q[1:])])
def loop(pts, n=48, turns=2):
    """듬성듬성 적은 닫힌 테두리를 부드럽게 (점 n 개)"""
    p = np.asarray(pts, float); p = np.concatenate([p, p[:1]]); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); t = np.arange(n) / n * d[-1]; q = np.stack([np.interp(t, d, p[:, i]) for i in range(p.shape[1])], 1)
    for _ in range(turns): q = (np.roll(q, 1, 0) + q * 2 + np.roll(q, -1, 0)) / 4
    return q
def leg(k, f, c, top, skin, far=False):
    """곧은 다리와 발. 발끝처럼 굽은 곳은 촘촘히, 기둥은 성기게"""
    k.wrap(f, c, [.4, 1.7, 4, 7.5, 12, 17, 22, 28, 36, *np.linspace(48, top, 3 if far else 5)], skin, 24 if far else 46)
def seat(on, x, z):
    """(x, z) 자리의 겉면과 그곳이 보는 방향. done() 에 그대로 넘긴다"""
    p = on([[x, z]])[0]; return p, on([[x, z]], 1.0)[0] - p
FIT = (.15, .3, .45, .58, .7, .81, .91, 1.0)      # 넓은 무늬가 굽은 겉면을 잘 따라가게 하는 촘촘한 줄
def rows(zs, *cols, turns=6, every=2.0):
    """높이마다 잰 값들을 부드러운 곡선으로 잇는다: rows(높이들, a들, b들)(z) → [a, b]"""
    T = [smooth_table(zs, c, every, turns) for c in cols]; return lambda z: [np.interp(z, *t) for t in T]
def loft(P, cx, cy, hx, hf, hb=None, p=2.0, pb=None):
    """높이마다 가운데(cx, cy)와 반지름(좌우 hx, 앞 hf, 뒤 hb)이 달라지는 기둥의 옆면. 위아래는 따로 막는다"""
    x, y = P[:, 0] - cx + 1e-5, P[:, 1] - cy; ry = np.where(y < 0, hf, hf if hb is None else hb); e = p if pb is None else np.where(y < 0, p, pb)
    r = ((np.abs(x) / np.maximum(hx, .5)) ** e + (np.abs(y) / np.maximum(ry, .5)) ** e) ** (1 / e); return np.hypot(x, y) * (1 - 1 / np.maximum(r, 1e-4))
def hoop(z, cy, hx, hf, hb, n=48, p=2.0):
    """loft 와 같은 둘레를 점 n 개로 (skin 의 줄 하나)"""
    a = np.arange(n) / n * math.tau; c, s = np.cos(a), np.sin(a); e = 2 / p; return np.stack([np.sign(c) * np.abs(c) ** e * hx, cy + np.sign(s) * np.abs(s) ** e * np.where(s < 0, hf, hb), np.full(n, float(z))], 1)
def cloak(at, z0, zs, edge, under=34.0, n=48, cy=0.0, p=2.0):
    """치마처럼 퍼지는 옷: 밑은 막고, 밑단 z0 를 edge 만큼 둥글리고, 높이 zs 마다 at(z) → (좌우, 앞, 뒤) 반지름으로 두른다"""
    v = lambda z, i: [float(max(1.0, h - i)) for h in at(np.array([z]))]; b = np.linspace(0, math.pi / 2, 5); low = [(z0 + 2, 999), (z0 + .5, under), (z0, under * .55), (z0, edge * 1.35)] + [(z0 + edge * (1 - math.cos(a)), edge * (1 - math.sin(a))) for a in b[1:]]
    return np.stack([hoop(z, cy, *v(max(z, z0 + edge * .5), i), n, p) for z, i in low] + [hoop(z, cy, *v(z, 0), n, p) for z in zs])
def tube(P, c, r, z0, z1, edge=6.0, p=2.0, ry=None):
    """위아래가 평평한 기둥. edge 는 모서리의 둥글기"""
    q = P - np.array([c[0], c[1], 0]); d = lump(np.stack([q[:, 0], q[:, 1], q[:, 2] * 0], 1), (0, 0, 0), (r, ry or r, 1), p=p); m, h = (z0 + z1) / 2, (z1 - z0) / 2; a, b = d + edge, np.abs(q[:, 2] - m) - h + edge
    return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - edge
def turned(r, z0, z1, edge, n=5, r0=0.0, r1=None):
    """물레 모양의 옆선: 반지름 r 기둥. 모서리는 edge 만큼 둥글고, 위아래 뚜껑은 r0·r1 까지 덮는다"""
    a = np.linspace(0, math.pi / 2, n); lo = np.stack([r - edge + np.sin(a) * edge, z0 + edge - np.cos(a) * edge], 1); hi = np.stack([r - edge + np.cos(a) * edge, z1 - edge + np.sin(a) * edge], 1); return np.concatenate([[[r0, z0], [(r0 + r - edge) / 2, z0]], lo, [[r, z0 + (z1 - z0) * .36], [r, z0 + (z1 - z0) * .64]], hi, [[(r0 if r1 is None else r1), z1]]])

# ───────── 뜨개 ─────────
def stitch(s, v, rows, pitch, La, Lb, lean, tilt=.5):
    """뜨개 결의 높이. s = 길이 방향, v = 폭 방향, rows = 이랑의 가운데들. 이랑마다 쌀알이 번갈아 기울고, 한쪽 끝이 다음 알 밑으로 들어간다"""
    out = np.zeros_like(s); i0 = np.round(s / pitch - .5); c, k = math.cos(lean), .07
    for r, vr in enumerate(rows):
        n = math.sin(lean) * (-1 if r % 2 else 1)
        for j in (-1, 0, 1):
            ds = s - (i0 + j + .5) * pitch; dv = v - vr; a = (ds * c + dv * n) / La; b = (dv * c - ds * n) / Lb; q = 1 - np.minimum(np.abs(a), 2) ** 1.8 - np.minimum(np.abs(b), 2) ** 2
            h = np.sqrt(np.maximum(q, 0)) * (1 - tilt * (a + 1) / 2); m = np.maximum(k - np.abs(out - h), 0) / k; out = np.maximum(out, h) + m * m * k * .25
    return np.maximum(out, .16)
def smooth_table(xs, ys, step_=2.0, turns=8):
    """꺾인 표를 부드러운 곡선으로"""
    x = np.arange(xs[0], xs[-1] + step_, step_); y = np.interp(x, xs, ys)
    for _ in range(turns): y[1:-1] = (y[:-2] + y[1:-1] * 2 + y[2:]) / 4
    return x, y
