"""Extract runtime cels from the approved locomotion artwork."""

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[2]
REFERENCES = ROOT / "assets/references/characters"
CHARACTERS = ROOT / "assets/characters"


def extract(actor, chin, head_box, head_size, head_position, cell_left):
    output = CHARACTERS / actor
    source = Image.open(REFERENCES / f"{actor}-gentle-smile-approved.png").convert("RGBA")
    # Cut along the supplied chin line to keep the approved head on its own layer.
    mask = Image.new("L", source.size)
    ImageDraw.Draw(mask).polygon(chin, fill=255)
    source.putalpha(ImageChops.multiply(source.getchannel("A"), mask))
    head = source.crop(head_box)
    world_head = head.copy()
    world_head.thumbnail(head_size, Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (256, 256))
    canvas.paste(ImageOps.mirror(world_head) if actor == "thihan" else world_head, head_position)
    canvas.save(output / "idle/head-front.png", optimize=True)

    portrait = Image.new("RGBA", (256, 256))
    head.thumbnail((234, 234), Image.Resampling.LANCZOS)
    portrait.paste(head, ((256 - head.width) // 2, (256 - head.height) // 2))
    portrait.save(output / "emotions/neutral.png", optimize=True)

    sheet = Image.open(REFERENCES / f"{actor}-running-approved.png").convert("RGBA")
    (output / "run").mkdir(exist_ok=True)
    for index in range(8):
        row, col = divmod(index, 4)
        x = col * sheet.width // 4
        y = row * sheet.height // 2
        # Each cel keeps its sampled vertical offset. In airborne frames the
        # soles rise above the common ground line at y=424.
        cell = sheet.crop((x + cell_left, y, x + cell_left + 320, y + 443))
        cell.save(output / "run" / f"{index + 1}.png", optimize=True)


if __name__ == "__main__":
    extract("juju", [(0, 0), (1023, 0), (1023, 692), (607, 692), (559, 698),
                     (510, 696), (465, 686), (442, 677), (0, 677)],
            (181, 243, 801, 702), (174, 130), (28, 96), 88)
    extract("thihan", [(825, 0), (1240, 0), (1240, 448), (1126, 448), (1126, 398),
                       (1097, 423), (1066, 437), (1030, 444), (993, 444), (960, 439),
                       (933, 429), (825, 423)],
            (851, 60, 1239, 447), (125, 125), (73, 101), 70)
