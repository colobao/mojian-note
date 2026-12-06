"""墨笺图标生成器（Windows / 无 mac 也能跑）

从一张 1024 母版派生所有用得到的图标：
  icon.png                  仓库展示 / 文档
  build/icon.ico            Windows exe 图标（16–256 多尺寸）
  build/icons/*.png         Linux / 通用尺寸
  assets/logo.png           移动端素材源
  src/renderer/src/assets/logo.png, logo-small.png   欢迎页 / 活动栏
  website/assets/icon.png, guide/public/icon.png, guide/public/favicon.ico

用法：python scripts/icon/make-linjian-icon.py
设计：暖纸底 + 楷体「墨」+ 朱印。全部几何绘制，可重复生成。
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
S = 2048                      # 超采样画布
PAPER = (247, 243, 233, 255)  # 暖纸
PAPER_EDGE = (233, 226, 210, 255)
INK = (26, 30, 38, 255)       # 墨色
SEAL = (190, 50, 42, 255)     # 朱印
FONT = r'C:\Windows\Fonts\simkai.ttf'
GLYPH = '墨'
SEAL_GLYPH = '笺'


def rounded_mask(size, radius):
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def draw_master():
    canvas = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    radius = int(S * 0.22)
    d.rounded_rectangle((0, 0, S - 1, S - 1), radius=radius, fill=PAPER, outline=PAPER_EDGE, width=int(S * 0.006))

    # 「墨」占纸面中上部，右下留出印章位
    font = ImageFont.truetype(FONT, int(S * 0.56))
    box = d.textbbox((0, 0), GLYPH, font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    d.text(((S - tw) / 2 - box[0], int(S * 0.40) - th / 2 - box[1]), GLYPH, font=font, fill=INK)

    # 右下角朱印：小方块 + 白字「笺」
    seal_size = int(S * 0.19)
    sx, sy = int(S * 0.645), int(S * 0.645)
    d.rounded_rectangle((sx, sy, sx + seal_size, sy + seal_size), radius=int(seal_size * 0.18), fill=SEAL)
    sfont = ImageFont.truetype(FONT, int(seal_size * 0.62))
    sb = d.textbbox((0, 0), SEAL_GLYPH, font=sfont)
    sw, sh = sb[2] - sb[0], sb[3] - sb[1]
    d.text((sx + (seal_size - sw) / 2 - sb[0], sy + (seal_size - sh) / 2 - sb[1]), SEAL_GLYPH, font=sfont, fill=(255, 252, 245, 255))
    return canvas


def flatten(img, size, bg=(255, 255, 255)):
    out = Image.new('RGB', (size, size), bg)
    small = img.resize((size, size), Image.LANCZOS)
    out.paste(small, mask=small.split()[3])
    return out


def save(img, rel, size, rgb=False):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    small = img.resize((size, size), Image.LANCZOS)
    if rgb:
        small = flatten(img, size)
    small.save(path)
    print(rel, size)


def main():
    master = draw_master()
    save(master, 'icon.png', 1024)
    save(master, 'assets/logo.png', 1024, rgb=True)
    save(master, 'src/renderer/src/assets/logo.png', 512, rgb=True)
    save(master, 'src/renderer/src/assets/logo-small.png', 96, rgb=True)
    save(master, 'website/assets/icon.png', 128)
    save(master, 'guide/public/icon.png', 256)

    ico_sizes = [16, 24, 32, 48, 64, 128, 256]
    frames = [master.resize((n, n), Image.LANCZOS) for n in ico_sizes]
    ico_path = os.path.join(ROOT, 'build/icon.ico')
    os.makedirs(os.path.dirname(ico_path), exist_ok=True)
    frames[-1].save(ico_path, sizes=[(n, n) for n in ico_sizes], append_images=frames[:-1])
    print('build/icon.ico', ico_sizes)

    fav = [master.resize((n, n), Image.LANCZOS) for n in ico_sizes]
    fav_path = os.path.join(ROOT, 'guide/public/favicon.ico')
    fav[-1].save(fav_path, sizes=[(n, n) for n in ico_sizes], append_images=fav[:-1])
    print('guide/public/favicon.ico')

    for n in (16, 24, 32, 48, 64, 128, 256, 512):
        save(master, f'build/icons/{n}x{n}.png', n)
    save(master, 'build/icons/icon.png', 256)

    webp_dir = os.path.join(ROOT, 'icons')
    if os.path.isdir(webp_dir):
        for n in (48, 72, 96, 128, 192, 256, 512):
            master.resize((n, n), Image.LANCZOS).save(os.path.join(webp_dir, f'icon-{n}.webp'), quality=92)
        print('icons/*.webp')


if __name__ == '__main__':
    sys.exit(main())
