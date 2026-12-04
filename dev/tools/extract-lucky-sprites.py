"""Pack the authored pet PNGs into reusable, ground-aligned atlas cells."""

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SOURCES = ROOT / "assets/references/pets"
OUTPUT = ROOT / "assets/pets"
# Foreground bounds and anchors were measured in each original, in source pixels.
LUCKY = [
    ((56, 35, 283, 277), (172, 276)),
    ((369, 34, 592, 270), (480, 272)),
    ((679, 49, 912, 281), (795, 281)),
    ((999, 55, 1230, 282), (1118, 282)),
    ((44, 328, 265, 574), (160, 573)),
    ((356, 325, 583, 571), (476, 573)),
    ((667, 333, 899, 573), (787, 575)),
    ((983, 326, 1213, 572), (1099, 574)),
    ((65, 629, 277, 876), (172, 875)),
    ((377, 619, 562, 876), (481, 875)),
    ((662, 687, 906, 848), (786, 845)),
    ((988, 635, 1227, 872), (1108, 845)),
    ((37, 939, 310, 1159), (175, 1175)),
    ((364, 932, 601, 1185), (475, 1184)),
    ((666, 975, 910, 1172), (789, 1171)),
    ((986, 937, 1207, 1182), (1093, 1180)),
]
STRAY = [
    ((60, 76, 393, 402), (228, 402)),
    ((476, 64, 828, 387), (656, 399)),
    ((902, 51, 1276, 353), (1095, 385)),
    ((1368, 62, 1717, 399), (1544, 399)),
    ((54, 493, 375, 831), (217, 830)),
    ((486, 483, 858, 829), (645, 830)),
    ((943, 480, 1283, 828), (1117, 829)),
    ((1383, 469, 1698, 816), (1541, 828)),
]
DOGHOUSE = [
    ((76, 109, 499, 470), (289, 470)),
    ((553, 114, 999, 471), (773, 471)),
]
ACCESSORIES = [
    ((1081, 227, 1434, 438), (1258, 437)),
    ((106, 641, 458, 868), (282, 867)),
    ((592, 646, 956, 869), (774, 868)),
    ((1142, 633, 1374, 868), (1258, 867)),
]


def pack(source, objects, *, columns, cell, anchor, factor, name, matte=15):
    rows = (len(objects) + columns - 1) // columns
    atlas = Image.new("RGBA", (columns * cell[0], rows * cell[1]))
    # Fade out the low-opacity matte without keying on the color of the fur.
    alpha_table = [max(0, min(255, round((value - matte) * 255 / (250 - matte))))
                   for value in range(256)]
    for index, (bounds, feet) in enumerate(objects):
        left, top, right, bottom = bounds
        left, top, right, bottom = left - 6, top - 6, right + 6, bottom + 6
        sprite = source.crop((left, top, right, bottom))
        source_alpha = sprite.getchannel("A")
        # Retain the soft silhouette around opaque detail. Unconnected, low-alpha
        # matte can otherwise leave a visible rectangle around the white dog.
        silhouette = source_alpha.point(lambda value: 255 if value >= 64 else 0)
        feather = silhouette.filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1))
        alpha = ImageChops.multiply(source_alpha.point(alpha_table), feather)
        if name.startswith("lucky/") and index == len(LUCKY):
            # Clear the baked-in filled bowl for the drinking variant. In-game drawing
            # places the matching water bowl at the same point beneath Lucky's muzzle.
            mask = ImageDraw.Draw(alpha)
            bowl = [(987, 817), (1028, 822), (1084, 817), (1097, 816),
                    (1112, 823), (1120, 845), (1165, 849), (1165, 876), (987, 876)]
            mask.polygon([(x - left, y - top) for x, y in bowl], fill=0)
        sprite.putalpha(alpha)
        sprite = sprite.resize((round(sprite.width * factor), round(sprite.height * factor)),
                               Image.Resampling.LANCZOS)
        x = anchor[0] - round((feet[0] - left) * factor)
        y = anchor[1] - round((feet[1] - top) * factor)
        assert x >= 0 and y >= 0 and x + sprite.width <= cell[0] and y + sprite.height <= cell[1], (name, index)
        atlas.alpha_composite(sprite, (index % columns * cell[0] + x, index // columns * cell[1] + y))
    atlas.save(OUTPUT / name, optimize=True)


def main():
    lucky = Image.open(SOURCES / "lucky-sheet.png")
    stray = Image.open(SOURCES / "stray-dog-sheet.png")
    props = Image.open(SOURCES / "doghouse-accessories-sheet.png")
    pack(lucky, LUCKY + [LUCKY[11]], columns=4, cell=(168, 168), anchor=(84, 144),
         factor=.5, name="lucky/sprites.png", matte=20)
    pack(stray, STRAY, columns=4, cell=(192, 176), anchor=(96, 160),
         factor=.43, name="stray-dog/sprites.png")
    pack(props, DOGHOUSE, columns=2, cell=(240, 208), anchor=(120, 192),
         factor=.48, name="doghouse/sprites.png")
    pack(props, ACCESSORIES, columns=4, cell=(168, 120), anchor=(84, 108),
         factor=.43, name="accessories/sprites.png")


if __name__ == "__main__":
    main()
