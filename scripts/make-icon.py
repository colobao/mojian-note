"""Generate the 墨笺 app icon (nib on an ink tile) at every size Windows needs.

    python scripts/make-icon.py

Outputs: build/icon.ico, build/icons/*.png, src/renderer/src/assets/logo.png,
src/renderer/src/assets/logo-small.png. Everything is drawn at 4x and reduced
with LANCZOS, so the 16px frame still reads.
"""
import os
from PIL import Image, ImageDraw, ImageFilter

S = 1024
SS = 4                      # supersample factor
N = S * SS
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

INK_TOP = (44, 66, 87)
INK_BOTTOM = (20, 32, 44)
CREAM = (245, 238, 224)
ACCENT = (226, 130, 63)


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def rounded_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m


def nib_points(n, cx, top, tip, half_top, bulge=0.62):
    """Left/right edges of a fountain-pen nib, as a cubic-ish taper."""
    pts = []
    for i in range(n + 1):
        t = i / n
        # ease-out curve: wide at the top, needle at the tip
        w = half_top * (1 - t) ** bulge
        y = top + (tip - top) * t
        pts.append((cx - w, y))
    for i in range(n, -1, -1):
        t = i / n
        w = half_top * (1 - t) ** bulge
        y = top + (tip - top) * t
        pts.append((cx + w, y))
    return pts


def main():
    # ---- tile -------------------------------------------------------------
    tile = Image.new("RGB", (N, N), INK_BOTTOM)
    d = ImageDraw.Draw(tile)
    for y in range(N):
        t = y / (N - 1)
        d.line([(0, y), (N, y)], fill=lerp(INK_TOP, INK_BOTTOM, t ** 0.85))
    # soft light from the top-left
    glow = Image.new("L", (N, N), 0)
    ImageDraw.Draw(glow).ellipse(
        [-N * 0.35, -N * 0.55, N * 0.85, N * 0.55], fill=64
    )
    glow = glow.filter(ImageFilter.GaussianBlur(N * 0.12))
    tile = Image.composite(Image.new("RGB", (N, N), (96, 126, 150)), tile, glow.point(lambda v: v))

    # ---- nib --------------------------------------------------------------
    layer = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    cx = N / 2
    top = N * 0.205
    tip = N * 0.795
    half = N * 0.155
    ld.polygon(nib_points(240, cx, top, tip, half, bulge=0.9), fill=CREAM + (255,))
    # ink right at the point: the last stretch of the nib takes the accent, kept
    # inside the nib silhouette (an unclipped triangle reads as an arrow)
    nib_mask = Image.new("L", (N, N), 0)
    ImageDraw.Draw(nib_mask).polygon(nib_points(240, cx, top, tip, half, bulge=0.9), fill=255)
    ink_tip = Image.new("L", (N, N), 0)
    ImageDraw.Draw(ink_tip).polygon(
        nib_points(200, cx, N * 0.725, tip, half * 0.62, bulge=1.0), fill=255
    )
    from PIL import ImageChops
    ink_tip = ImageChops.multiply(ink_tip, nib_mask)
    layer.paste(Image.new("RGBA", (N, N), ACCENT + (255,)), (0, 0), ink_tip)

    # slit + breather hole, punched out to the tile colour
    slit_w = N * 0.016
    ld.rounded_rectangle(
        [cx - slit_w / 2, N * 0.41, cx + slit_w / 2, N * 0.705],
        radius=slit_w / 2,
        fill=ACCENT + (0,),
    )
    hole = N * 0.049
    ld.ellipse([cx - hole, N * 0.40 - hole, cx + hole, N * 0.40 + hole], fill=(0, 0, 0, 0))

    # draw the cut-outs as real transparency on the nib layer
    cut = Image.new("L", (N, N), 0)
    cd = ImageDraw.Draw(cut)
    cd.rounded_rectangle(
        [cx - slit_w / 2, N * 0.41, cx + slit_w / 2, N * 0.702], radius=slit_w / 2, fill=255
    )
    cd.ellipse([cx - hole, N * 0.40 - hole, cx + hole, N * 0.40 + hole], fill=255)
    alpha = layer.getchannel("A")
    alpha = Image.composite(Image.new("L", (N, N), 0), alpha, cut)
    layer.putalpha(alpha)
    # the slit shows the tile through it: paint the accent back inside, thin
    accent = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    ad = ImageDraw.Draw(accent)
    ad.rounded_rectangle(
        [cx - slit_w * 0.34, N * 0.445, cx + slit_w * 0.34, N * 0.695],
        radius=slit_w * 0.34,
        fill=ACCENT + (225,),
    )
    ad.ellipse(
        [cx - hole * 0.62, N * 0.40 - hole * 0.62, cx + hole * 0.62, N * 0.40 + hole * 0.62],
        fill=ACCENT + (255,),
    )

    # ---- compose ----------------------------------------------------------
    icon = tile.convert("RGBA")
    icon.alpha_composite(layer)
    icon.alpha_composite(accent)
    icon.putalpha(rounded_mask(N, int(N * 0.225)))

    big = icon.resize((S, S), Image.LANCZOS)

    os.makedirs(os.path.join(HERE, "build", "icons"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "src", "renderer", "src", "assets"), exist_ok=True)
    big.save(os.path.join(HERE, "build", "icon.ico"), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    for sz in (16, 24, 32, 48, 64, 128, 256, 512):
        big.resize((sz, sz), Image.LANCZOS).save(os.path.join(HERE, "build", "icons", f"{sz}x{sz}.png"))
    big.save(os.path.join(HERE, "src", "renderer", "src", "assets", "logo.png"))
    big.resize((128, 128), Image.LANCZOS).save(os.path.join(HERE, "src", "renderer", "src", "assets", "logo-small.png"))
    print("icon written")


if __name__ == "__main__":
    main()
