# Firefly 눈 이미지에서 눈만 뽑아 현재 트리(600×740 배치)에 맞춘 투명 레이어로 만든다
import sys, numpy as np
from PIL import Image, ImageFilter
base_src, snow_src, out = sys.argv[1], sys.argv[2], sys.argv[3]
grow = int(sys.argv[4]) if len(sys.argv) > 4 else 0  # 눈을 두껍게 (임시 중간·수북용)
base = np.asarray(Image.open(base_src).convert('RGB')).astype(np.float32)
sn = np.asarray(Image.open(snow_src).convert('RGB')).astype(np.float32)
# 현재 트리 실루엣 (recolor.py와 같은 식) + 위로 6px 여유 (가지 위로 솟은 눈)
a = np.clip((250 - base.min(axis=2)) / 70, 0, 1)
tree = Image.fromarray(((a > 0.3) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
tree = np.asarray(tree) > 0
R, G, B = sn[..., 0], sn[..., 1], sn[..., 2]
mx, mnn = sn.max(axis=2), sn.min(axis=2)
L = 0.3 * R + 0.59 * G + 0.11 * B
sat = (mx - mnn) / np.maximum(mx, 1)
# 눈: 밝고 채도 낮고 노랗지 않음 (노란 점 제외)
m = np.clip((L - 150) / 50, 0, 1) * np.clip((0.22 - sat) / 0.1, 0, 1) * (B >= R - 6)
# 배경 종이(밝은 회백)는 트리 바깥이라 실루엣으로 자른다. 줄기 쪽(아래 15%)도 제외
near = (G > R + 12) & (G > B)
near = np.asarray(Image.fromarray((near * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
m *= tree * near
m[int(base.shape[0] * 0.83):] = 0
mi = Image.fromarray((m * 255).astype(np.uint8))
if grow: mi = mi.filter(ImageFilter.MaxFilter(grow * 2 + 1))
m = np.asarray(mi.filter(ImageFilter.GaussianBlur(0.8 + grow * 0.4))).astype(np.float32) / 255
m *= tree
# 색: 원본 눈 색을 살리되 살짝 밝게
col = np.clip(sn * 1.04 + 6, 0, 255)
if grow:  # 두껍게 만든 부분은 원본 색이 초록이라 눈 색으로 채운다
    snowc = np.array([0xF3, 0xF4, 0xF2], np.float32)
    isw = (np.clip((L - 150) / 50, 0, 1) * np.clip((0.22 - sat) / 0.1, 0, 1))[..., None]
    col = col * isw + snowc * (1 - isw)
rgba = np.dstack([col, m * 255]).astype(np.uint8)
img = Image.fromarray(rgba, 'RGBA')
# recolor.py와 같은 자르기·배치 (base 알파 bbox 기준)
ys, xs = np.where(a > 0.05); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
img = img.crop((x0, y0, x1 + 1, y1 + 1)); w, h = img.size; s = min(560 / w, 700 / h)
img = img.resize((round(w * s), round(h * s)), Image.LANCZOS)
cv = Image.new('RGBA', (600, 740), (0, 0, 0, 0)); cv.paste(img, ((600 - img.width) // 2, 740 - 20 - img.height), img)
cv.save(out)
print('ok', round(float(m.mean()), 4))
