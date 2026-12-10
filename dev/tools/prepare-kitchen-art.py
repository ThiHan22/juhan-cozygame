"""Derive the unlit kitchen stove from the supplied environment artwork."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

INTERIOR = Path(__file__).resolve().parents[2] / "assets/packs/environment/interior"
with Image.open(INTERIOR / "clay_stove.png") as source:
    stove = source.convert("RGBA")

embers = Image.new("L", stove.size)
draw = ImageDraw.Draw(embers)
# The glow under the lid and the fire between the two front logs.
draw.polygon(((101, 112), (138, 119), (178, 121), (225, 111), (211, 134), (164, 142), (112, 134)), fill=248)
draw.polygon(((106, 180), (123, 161), (155, 160), (170, 176), (160, 204), (126, 216), (109, 208)), fill=242)
stove.paste((67, 51, 40), (0, 0, *stove.size), embers.filter(ImageFilter.GaussianBlur(3)))
with Image.open(INTERIOR / "clay_stove.png") as source:
    stove.putalpha(source.convert("RGBA").getchannel("A"))
stove.save(INTERIOR / "clay_stove_cold.png", optimize=True)
