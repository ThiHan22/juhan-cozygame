"""Pack the supplied village artwork into bounded, ground-anchored Canvas atlases."""

from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'assets/references/village'
OUT = ROOT / 'assets/environment/village'
OUT.mkdir(parents=True, exist_ok=True)

BUILDINGS = {
    'home1': (55, 13, 488, 334), 'home2': (573, 17, 999, 338), 'home3': (1080, 17, 1470, 337),
    'home4': (54, 343, 498, 658), 'home5': (564, 343, 1003, 665), 'home6': (1071, 341, 1475, 664),
    'workshop': (55, 663, 550, 1006), 'tea': (617, 704, 960, 1001), 'market': (1050, 729, 1479, 1003),
}
SCENERY = {
    'mango': (36, 0, 452, 340), 'palm': (458, 19, 817, 345), 'banana': (837, 0, 1263, 352),
    'bamboo': (1218, 0, 1658, 353), 'hibiscus': (17, 335, 302, 519), 'jasmine': (307, 351, 555, 522),
    'grass': (596, 373, 801, 507), 'stone': (1521, 366, 1741, 500),
    'fence': (19, 522, 285, 710), 'bench': (747, 550, 971, 705), 'jar': (1005, 496, 1155, 699),
    'clothesline': (1183, 500, 1422, 705), 'lantern': (1495, 493, 1617, 707),
    'path': (40, 747, 327, 862),
}
RESIDENTS = {
    'mya-idle': (130, 92, 268, 310), 'mya-walk': (403, 96, 546, 308),
    'mya-sit': (690, 122, 842, 312), 'mya-water': (969, 87, 1179, 322),
    'aung-idle': (128, 368, 264, 588), 'aung-walk': (401, 365, 552, 589),
    'aung-carry': (670, 369, 848, 589), 'aung-sit': (974, 411, 1139, 598),
    'thida-idle': (132, 636, 269, 863), 'thida-pour': (397, 640, 604, 867),
    'thida-walk': (691, 634, 860, 866), 'thida-tea': (978, 645, 1154, 874),
    'htun-idle': (124, 894, 278, 1130), 'htun-hammer': (375, 908, 584, 1147),
    'htun-saw': (652, 921, 882, 1155), 'htun-walk': (985, 899, 1187, 1145),
}
ANIMALS = {
    'cat-idle': (105, 138, 284, 286), 'cat-walk': (386, 143, 581, 286),
    'cat-step': (679, 157, 873, 285), 'cat-sleep': (978, 181, 1143, 287),
    'hen-idle': (105, 385, 274, 562), 'hen-peck': (386, 400, 561, 560),
    'hen-walk': (681, 385, 865, 562), 'chick': (999, 453, 1108, 559),
    'bird-idle': (110, 692, 273, 818), 'bird-hop': (400, 670, 553, 790),
    'bird-up': (678, 658, 838, 796), 'bird-down': (962, 681, 1146, 819),
    'butterfly-open': (120, 948, 282, 1069), 'butterfly-shut': (420, 931, 545, 1070),
    'firefly': (691, 936, 849, 1057),
}


def remove_field(image):
    """Select warm or neutral linework, then fill the enclosed clothing/fur."""
    rgba = np.asarray(image).astype('int16')
    r, g, b, _ = np.moveaxis(rgba, 2, 0)
    foreground = ((r - g >= 10) & (r - b >= 5)) | ((b * 100 >= r * 80) & (r > 42))
    matte = Image.fromarray(np.uint8(foreground) * 255).filter(ImageFilter.MedianFilter(3))
    matte = matte.filter(ImageFilter.MaxFilter(3))
    outside = Image.new('L', (image.width + 2, image.height + 2))
    outside.paste(matte, (1, 1))
    ImageDraw.floodfill(outside, (0, 0), 128)
    silhouette = outside.crop((1, 1, image.width + 1, image.height + 1)).point(
        lambda value: 0 if value == 128 else 255)
    image.putalpha(silhouette.filter(ImageFilter.GaussianBlur(.62)))
    return image


def cutout(source, bounds, field):
    image = source.crop(bounds)
    if field:
        image = remove_field(image)
    else:
        alpha = image.getchannel('A')
        core = alpha.point(lambda value: 255 if value > 98 else 0)
        rim = core.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.4))
        image.putalpha(Image.fromarray(np.uint8(np.asarray(alpha, dtype='float32') * np.asarray(rim) / 255)))
    bounds = image.getchannel('A').point(lambda value: 255 if value >= 18 else 0).getbbox()
    return image.crop(bounds)


def pack(name, sets, cell, columns):
    count = sum(len(entries) for _, entries, _ in sets)
    canvas = Image.new('RGBA', (columns * cell[0], (count + columns - 1) // columns * cell[1]))
    frames = {}
    for src, entries, field in sets:
        source = Image.open(SOURCE / f'{src}.png').convert('RGBA')
        for label, bounds in entries.items():
            image = cutout(source, bounds, field)
            image.thumbnail((cell[0] - 6, cell[1] - 6), Image.Resampling.LANCZOS)
            index = len(frames)
            left, top = index % columns * cell[0] + 3, index // columns * cell[1] + 3
            canvas.paste(image, (left, top))
            frames[label] = [left, top, image.width, image.height]
    canvas.save(OUT / f'{name}.webp', quality=88, method=6)
    return frames


manifest = {
    'environment': pack('environment', [('architecture', BUILDINGS, False), ('scenery', SCENERY, False)], (224, 184), 6),
    'life': pack('life', [('residents', RESIDENTS, True), ('animals', ANIMALS, True)], (124, 124), 8),
}
(OUT / 'manifest.js').write_text('const VillageAtlas = ' + json.dumps(manifest, indent=2) + ';\n')
horizon = Image.open(SOURCE / 'mountains.png')
horizon.thumbnail((1720, 600), Image.Resampling.LANCZOS)
horizon.save(OUT / 'horizon.webp', quality=89, method=6)
