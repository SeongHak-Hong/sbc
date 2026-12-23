# 렌더한 구름 → 가장자리를 스르르 풀고, 밝기를 구름 색(흰빛·옅은 하늘·옅은 보라)으로 옮긴다 (블렌더 안 numpy)
import bpy, sys, os
import numpy as np
W = sys.argv[sys.argv.index('--') + 1]
def rd(f):
    im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1]; return a.copy()
def wr(a, f):
    h, w = a.shape[:2]; im = bpy.data.images.new('o', w, h, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'STRAIGHT'; im.pixels = np.clip(a[::-1], 0, 1).astype(np.float32).ravel(); im.filepath_raw = f; im.file_format = 'PNG'; im.save()
def blur(a, s, wrap=False):
    r = int(s * 3); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    for ax in (0, 1):
        p = [(0, 0)] * a.ndim; p[ax] = (r, r); b = np.pad(a, p, mode='wrap' if wrap else 'constant'); a = sum(k[i] * np.take(b, np.arange(i, i + a.shape[ax]), axis=ax) for i in range(2 * r + 1))
    return a
hx = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
def pal(L, stops):
    out = np.zeros(L.shape + (3,), np.float32); xs = [s[0] for s in stops]
    for c in range(3): out[..., c] = np.interp(L, xs, [hx(s[1])[c] for s in stops])
    return out
ST = [(0, '#C9D6F0'), (.35, '#DDE6F8'), (.65, '#F1F4FC'), (.88, '#FFFDFB'), (1, '#FFFFFF')]
def puff(i):
    a = rd(f'{W}/c_{i}.png'); A = a[..., 3]; L = a[..., :3].mean(-1)
    P = 40; A = np.pad(A, P); L = np.pad(L, P)
    s = 9; La = blur(L * A, s) / np.maximum(blur(A, s), 1e-3); Ls = np.where(A > .6, .45 * L + .55 * La, La); Ls = blur(Ls * (A + .02), 3) / blur(A + .02, 3)
    m = A > .7; lo, hi = np.percentile(Ls[m], 3), np.percentile(Ls[m], 93); t = np.clip((Ls - lo) / (hi - lo), 0, 1)
    al = .55 * blur(A, 15) + .45 * blur(A, 26); al = np.clip((al - .10) / .78, 0, 1); al = al * al * (3 - 2 * al)
    return np.dstack([pal(.25 + .75 * t, ST), al])
ps = [puff(i) for i in (1, 2, 3, 4)]
h, w = ps[0].shape[:2]; sheet = np.zeros((h * 2, w * 2, 4), np.float32); sheet[..., :3] = 1
for n, p in enumerate(ps): sheet[(n // 2) * h:(n // 2 + 1) * h, (n % 2) * w:(n % 2 + 1) * w] = p
wr(sheet, f'{W}/puffs.png'); print('PUFFS', sheet.shape)
a = rd(f'{W}/sea_1.png'); L = a[..., :3].mean(-1); n = L.shape[0]
# 이음매: 반 칸 민 그림과 가장자리에서 섞는다
x = np.abs(np.linspace(-1, 1, n)); e = np.clip((x - .80) / .20, 0, 1); e = e * e * (3 - 2 * e); E = np.maximum(e[None, :], e[:, None]); L = L * (1 - E) + np.roll(L, (n // 2, n // 2), (0, 1)) * E
L = blur(L, 2.5, True); L = L - .80 * blur(L, 62, True); L = .70 * L + .30 * blur(L, 12, True); lo, hi = np.percentile(L, 1.5), np.percentile(L, 98.5); t = np.clip((L - lo) / (hi - lo), 0, 1)
wr(np.dstack([t, t, t, np.ones_like(t)]), f'{W}/sea.png'); print('SEA', t.shape)
