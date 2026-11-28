import numpy as np, sys
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src)).astype(np.float32) / 255
rgb, a = im[..., :3], im[..., 3]
L = 0.3 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2]
op = a > 0.6
trunk = (rgb[..., 0] > rgb[..., 1] + 0.03) & (np.arange(a.shape[0])[:, None] > a.shape[0] * 0.8)
op_t = op & ~trunk
def shift_down(m, k):  # value of pixel k rows above
    r = np.zeros_like(m); r[k:] = m[:-k]; return r
for lvl, (pct, edge) in enumerate([(94, 3), (87, 5), (78, 8)], 1):
    thr = np.percentile(L[op], pct)
    hi = (L >= thr) & op_t
    # 가지 윗면: 몇 px 위가 투명한 곳
    up = np.zeros_like(op)
    for k in range(1, edge + 1):
        up |= op_t & (shift_down(a, k) < 0.3)
    m = (hi | up).astype(np.float32)
    mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.3))
    m = np.asarray(mi).astype(np.float32) / 255 * a * (~trunk)
    # 눈 색: 밝은 곳은 흰색, 아랫면은 푸른 회색
    shade = np.clip((L - np.percentile(L[op], 40)) / 0.25, 0, 1)[..., None]
    c = np.array([0xD6, 0xDC, 0xE0]) * (1 - shade) + np.array([0xFB, 0xF8, 0xF2]) * shade
    img = np.dstack([c, np.clip(m * 1.15, 0, 1) * 255]).astype(np.uint8)
    Image.fromarray(img, 'RGBA').save(f'{out}/snow-{lvl}.webp', quality=88)
    Image.fromarray(img, 'RGBA').save(f'{out}/snow-{lvl}.png')
print('ok')
