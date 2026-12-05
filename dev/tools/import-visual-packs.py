"""Import the four Sweet Home art packs, preserving the supplied image bytes."""

import argparse
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
DESTINATION = ROOT / "assets" / "packs"
PACKS = ("character", "environment", "farming", "animation")
ASSET_ROOT = "assets/packs"
CATEGORIES = {
    "character": {"Lucky": "animals"},
    "environment": {"interior": "home furniture", "storage": "home furniture",
                    "village": "village buildings", "pet": "animals"},
    "farming": {"crops": "farm crops", "machines": "production machines",
                "livestock": "animals", "animals": "animals", "wildlife": "animals",
                "food": "food and ingredients", "icons": "tools and UI icons",
                "status": "tools and UI icons", "effects": "tools and UI icons"},
}


def members(archive):
    for name in sorted(archive.namelist()):
        path = PurePosixPath(name)
        if path.is_absolute() or ".." in path.parts or "\\" in name:
            raise ValueError(f"Unsafe archive path: {name}")
        if not name.endswith("/") and not any(part.startswith((".", "__MACOSX")) for part in path.parts):
            yield path


def save(name, data):
    path = DESTINATION / name
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists() or path.read_bytes() != data:
        path.write_bytes(data)


def category(pack, path):
    if pack == "character":
        return CATEGORIES[pack].get(path.parts[0], "characters")
    if pack == "animation":
        return "character animations"
    if pack == "farming" and path.parts[0] == "items":
        return "tools and UI icons" if path.stem.endswith("_seed") else "food and ingredients"
    return CATEGORIES[pack].get(path.parts[0], "environment and scenery")


def inspect_image(data, path, metadata):
    with Image.open(io.BytesIO(data)) as source:
        size = list(source.size)
        alpha = source.convert("RGBA").getchannel("A")
        opaque = alpha.getextrema() == (255, 255)
        bounds = alpha.point(lambda value: 255 if value >= 128 else 0).getbbox()
    if not bounds or (metadata.get("size") and metadata["size"] != size):
        raise ValueError(f"Invalid bounds or manifest dimensions: {path}")
    reference = (path.suffix == ".jpg" or ("reference" in path.parts and path.name != "idle_no_bag.png")
                 or "references" in path.parts)
    # The PNG remains intact. Bounds and anchor are sprite-local source pixels.
    anchor = metadata.get("anchor_hint", [(bounds[0] + bounds[2]) // 2, bounds[3]])
    if not (0 <= anchor[0] <= size[0] and 0 <= anchor[1] <= size[1]):
        raise ValueError(f"Out-of-canvas anchor: {path}")
    record = {
        "size": size, "bounds": bounds, "anchor": anchor,
        "kind": "reference" if reference else "scenery" if opaque else "sprite",
    }
    if metadata.get("edge_review") or (not opaque and any(
        margin == 0 for margin in (bounds[0], bounds[1], size[0] - bounds[2], size[1] - bounds[3])
    )):
        record["review"] = True
    for field in ("id", "source", "source_box", "source_cell", "footprint_tiles_hint", "movable", "interaction"):
        if field in metadata:
            record[field] = metadata[field]
    return record


def import_packs(directory):
    catalog = {}
    copies = {}
    clips = {}
    for pack in PACKS:
        with ZipFile(directory / f"Sweet_Home_{pack.title()}_Pack.zip") as archive:
            metadata_file = "animations.json" if pack == "animation" else "manifest.json"
            manifest = json.loads(archive.read(metadata_file))
            by_path = {} if pack == "animation" else {item.get("file", item.get("path")): item for item in manifest}
            for path in members(archive):
                name = path.as_posix()
                data = archive.read(name)
                if path.suffix.lower() in (".md", ".txt", ".json"):
                    save(f"{pack}/{name}", data)
                if path.suffix.lower() not in (".png", ".jpg"):
                    continue
                key = f"{pack}/{name}"
                record = inspect_image(data, path, by_path.get(name, {}))
                digest = hashlib.sha256(data).hexdigest()
                if digest not in copies:
                    save(key, data)
                    copies[digest] = f"{ASSET_ROOT}/{key}"
                catalog[key] = dict(record, path=copies[digest], category=category(pack, path))
            if pack == "animation":
                for actor, animations in manifest.items():
                    clips[actor] = {}
                    for name, clip in animations.items():
                        frames = []
                        for frame in clip["frames"]:
                            key = f"animation/{frame['src']}"
                            record = catalog[key]
                            x, y = frame["anchor"]
                            width, height = record["size"]
                            if not (0 <= x <= width and 0 <= y <= height):
                                raise ValueError(f"Out-of-canvas animation anchor: {key}")
                            frames.append({"id": key, "anchor": [x, y], "review": frame.get("review", False)})
                        clips[actor][name] = dict(clip, frames=frames)
    # The packs have buildings and wildlife. Resident sprites remain in the village atlas.
    catalog["legacy/village-residents"] = {
        "path": "assets/environment/village/manifest.js", "kind": "manifest", "category": "NPCs",
    }
    header = "// Generated by dev/tools/import-visual-packs.py.\n'use strict';\n\n"
    def lines(entries):
        return ",\n".join(f"    {json.dumps(key)}: {json.dumps(value, separators=(',', ':'))}"
                          for key, value in sorted(entries.items()))
    save("catalog.js", (header + "const SweetHomePackData = {\n  assets: {\n" + lines(catalog)
         + "\n  },\n  clips: {\n" + lines(clips) + "\n  }\n};\n").encode())
    print(f"{len(catalog) - 1} artwork entries, {len(copies)} unique images, "
          f"{sum(map(len, clips.values()))} clip definitions")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="directory containing the four original ZIP files")
    import_packs(parser.parse_args().directory)
