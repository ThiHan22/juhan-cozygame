"""Validate the approved village packs and repair candidates while preserving source images."""

from collections import defaultdict
from hashlib import sha256
from pathlib import Path, PurePosixPath
import argparse
import csv
import io
import json
import re
import sys

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[2]
IMPORTS = ROOT / "asset_Imports new"
DEST = ROOT / "assets/packs/village-final"
PREVIEW = ROOT / "dev/village-asset-data.js"
INVENTORY = ROOT / "docs/village-asset-inventory.csv"
REPAIR_PREVIEWS = ROOT / "dev/village-repair-previews"
PACKS = {
    "NPC_V2": ("npc", "NPCs"),
    "SweetHome_Animals": ("animals", "Animals"),
    "SweetHome_Bridges_Docks": ("bridges-docks", "Bridges and docks"),
    "SweetHome_Buildings_V2": ("buildings", "Buildings V2"),
    "SweetHome_Lighting": ("lighting", "Lighting"),
    "SweetHome_Nature": ("nature", "Nature"),
    "SweetHome_Terrain_Roads": ("terrain-roads", "Terrain and roads"),
    "SweetHome_Village_Props": ("village-props", "Village props"),
    "SweetHome_Water_River": ("water-river", "Water and river"),
}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
ID_PATTERN = re.compile(r"[a-z0-9]+(?:[_-][a-z0-9]+)*")
REVIEW = json.loads((Path(__file__).with_name("village-asset-review.json")).read_text(encoding="utf-8"))
REPAIRS = json.loads((Path(__file__).with_name("village-asset-repairs.json")).read_text(encoding="utf-8"))
REPAIR_PACK = IMPORTS / "SweetHome_Asset_Repair_V3"


def relative(path):
    return path.relative_to(ROOT).as_posix()


def source_file(pack, name):
    if not isinstance(name, str):
        raise ValueError(f"Missing source path in {pack.name}")
    part = PurePosixPath(name)
    path = pack / part
    if part.is_absolute() or not path.resolve().is_relative_to(pack.resolve()):
        raise ValueError(f"Source path outside {pack.name}: {name}")
    return path


def inspect_bytes(data):
    with Image.open(io.BytesIO(data)) as image:
        image.verify()
    with Image.open(io.BytesIO(data)) as image:
        image.load()
        rgba = image.convert("RGBA")
        alpha = rgba.getchannel("A")
        histogram = alpha.histogram()
        return {
            "size": list(image.size),
            "format": image.format,
            "alpha": "A" in image.getbands() or "transparency" in image.info,
            "bounds": alpha.point(lambda value: 255 if value >= 128 else 0).getbbox(),
            "clearPixels": histogram[0],
            "opaquePixels": sum(histogram[250:]),
            "encodedBytes": len(data),
            "decodedBytes": image.width * image.height * 4,
            "sha256": sha256(data).hexdigest(),
            "pixelsSha256": sha256(rgba.tobytes()).hexdigest(),
        }


def inspect(path):
    return inspect_bytes(path.read_bytes())


def png_cutout(info):
    return info["format"] == "PNG" and info["alpha"] and info["clearPixels"] and info["bounds"]


def extract_component(path, seed):
    # Keep native RGBA pixels from the connected sprite at a reviewed source point.
    # The extra border is transparent and keeps the silhouette away from atlas edges.
    with Image.open(path) as source:
        image = source.convert("RGBA")
    alpha = image.getchannel("A")
    if not alpha.getpixel(tuple(seed)):
        raise ValueError(f"Repair seed has no artwork: {path.name} {seed}")
    mask = alpha.point(lambda value: 255 if value else 0)
    ImageDraw.floodfill(mask, tuple(seed), 128)
    mask = mask.point(lambda value: 255 if value == 128 else 0)
    left, top, right, bottom = mask.getbbox()
    box = (max(0, left - 4), max(0, top - 4), min(image.width, right + 4), min(image.height, bottom + 4))
    crop = image.crop(box)
    result = Image.composite(crop, Image.new("RGBA", crop.size), mask.crop(box))
    output = io.BytesIO()
    result.save(output, format="PNG")
    return output.getvalue(), list(box)


def repair_rows(rows):
    manifest = json.loads((REPAIR_PACK / "manifest.json").read_text(encoding="utf-8"))
    entries = {entry["id"]: entry for entry in manifest}
    holds = {row["id"].rsplit("/", 1)[-1]: row for row in rows
             if row["status"] == "quarantined" and row["pack"] not in {"SweetHome_Lighting"}}
    if len(entries) != len(manifest) or entries.keys() != REPAIRS["review"].keys() or entries.keys() != holds.keys():
        raise ValueError("Repair manifest, review decisions and eligible quarantine IDs do not match")
    files = {p.stem for p in (REPAIR_PACK / "candidates").glob("*.png")}
    if files != entries.keys():
        raise ValueError("Repair manifest does not match the candidate PNGs")
    comparisons, payloads, previews = [], {}, {}
    layout = source_file(IMPORTS, REPAIRS["layout"])
    inspect(layout)
    for short_id, candidate in entries.items():
        row, review = holds[short_id], REPAIRS["review"][short_id]
        path = source_file(REPAIR_PACK, f"candidates/{short_id}.png")
        data = path.read_bytes()
        raw = inspect_bytes(data)
        if not png_cutout(raw) or candidate["dimensions"] != raw["size"]:
            raise ValueError(f"Invalid repair candidate PNG or dimensions: {short_id}")
        prior = {"path": row["source"], "size": row["size"], "sha256": row["sha256"]}
        provenance = {
            "previous": prior["path"], "candidate": relative(path), "candidateSha256": raw["sha256"],
            "method": "Supplied cutout",
        }
        if "sheet" in review:
            sheet_name = REPAIRS["sheets"][review["sheet"]]
            if candidate["source"] != sheet_name:
                raise ValueError(f"Repair sheet differs from manifest: {short_id}")
            sheet = source_file(REPAIR_PACK, f"source/{sheet_name}")
            data, box = extract_component(sheet, review["seed"])
            provenance.update(sourceSheet=relative(sheet), sourceBox=box,
                              method="Isolated component from supplied source sheet")
        tested = inspect_bytes(data)
        if not png_cutout(tested):
            raise ValueError(f"Invalid reviewed cutout: {short_id}")
        width, height = tested["size"]
        x, y = review["anchor"]
        anchor = [round(x * width), round(y * height)]
        if not (0 <= anchor[0] < width and 0 <= anchor[1] <= height):
            raise ValueError(f"Repair anchor is outside the canvas: {short_id}")
        contacts = {label: [round(x * width), round(y * height)]
                    for label, (x, y) in review.get("contacts", {}).items()}
        if any(not (0 <= x < width and 0 <= y < height) for x, y in contacts.values()):
            raise ValueError(f"Repair contact is outside the canvas: {short_id}")
        if hold := review.get("hold"):
            row["issues"] = [*row["issues"], f"V3 review: {hold}"]
            preview_path = REPAIR_PREVIEWS / f"{short_id}.png"
            previews[preview_path] = data
            reviewed_path = relative(preview_path)
        else:
            row.update(tested, source=relative(path), status="validated", anchor=anchor,
                       anchorSource="V3 visual estimate", notes=[review["note"]])
            row.pop("issues", None)
            # The new market gate is blank. Sign review applies only to artwork with lettering.
            if short_id == "market_gate":
                row.pop("signReview", None)
            if review.get("usage"):
                row["placement"] = review["usage"]
            if contacts:
                row["contacts"] = contacts
            payloads[row["id"]] = data
            reviewed_path = None
        row["repair"] = provenance
        comparisons.append({
            "id": row["id"], "category": row["category"], "status": row["status"],
            "previous": prior,
            "candidate": {"path": relative(path), "size": raw["size"]},
            "reviewed": {"path": reviewed_path, "size": tested["size"], "anchor": anchor,
                         "contacts": contacts, "sha256": tested["sha256"]},
            "note": review["note"], "issue": hold, "provenance": provenance,
        })
    return {"layout": relative(layout), "items": comparisons}, payloads, previews


def registration(metadata, size, bounds):
    width, height = size
    if "anchor" in metadata or "anchor_px" in metadata:
        return list(metadata.get("anchor", metadata.get("anchor_px"))), "Pack pixel hint"
    if "anchor_normalized" in metadata:
        x, y = metadata["anchor_normalized"]
        return [round(x * width), round(y * height)], "Pack normalized hint"
    if bounds:
        left, _, right, bottom = bounds
        return [(left + right) // 2, bottom], "Silhouette base estimate"
    return None, "Unavailable"


def pack_rows(name, slug, category):
    pack = IMPORTS / name
    manifest = json.loads((pack / "manifest.json").read_text(encoding="utf-8"))
    entries = manifest if isinstance(manifest, list) else manifest["assets"]
    paths = set()
    ids = set()
    holds = REVIEW["holds"].get(slug, {})
    for entry in entries:
        short_id = entry["id"]
        path = source_file(pack, entry.get("file", entry.get("asset")))
        if not ID_PATTERN.fullmatch(short_id) or short_id in ids or path in paths:
            raise ValueError(f"Invalid or duplicate identifier or path in {name}: {short_id}")
        ids.add(short_id)
        paths.add(path)
        row = {
            "id": f"village-final/{slug}/{short_id}",
            "pack": name, "category": category, "source": relative(path),
            "status": "validated", "notes": [REVIEW["notes"][slug]],
        }
        try:
            info = inspect(path)
        except (OSError, SyntaxError, ValueError) as error:
            yield dict(row, status="quarantined", issues=[f"PNG validation failed: {error}"])
            continue
        row.update(info)
        size, bounds = row["size"], row["bounds"]
        anchor, anchor_source = registration(entry, size, bounds)
        row.update(anchor=anchor, anchorSource=anchor_source)
        expected_size = entry.get("size")
        if expected_size is None and ("width" in entry or "height" in entry):
            expected_size = [entry.get("width"), entry.get("height")]
        issues = []
        if expected_size is not None and expected_size != size:
            issues.append(f"Manifest reports {expected_size}, PNG reports {size}.")
        if row["format"] != "PNG" or not row["alpha"] or not row["clearPixels"] or not bounds:
            issues.append("The candidate lacks a valid PNG alpha cutout.")
        if anchor is None or not (0 <= anchor[0] < size[0] and 0 <= anchor[1] <= size[1]):
            issues.append("The provisional ground anchor is outside the canvas.")
        hold = holds.get(short_id)
        if hold:
            issues.append(hold)
        if issues:
            row.update(status="quarantined", issues=issues)
        if bounds and (bounds[0] == 0 or bounds[1] == 0 or bounds[2] == size[0] or bounds[3] == size[1]):
            row["notes"].append("Visible alpha touches a crop edge.")
        if anchor and bounds and abs(anchor[1] - bounds[3]) > size[1] * .04:
            row["notes"].append(f"Ground hint and silhouette bottom differ by {abs(anchor[1] - bounds[3])} px.")
        if entry.get("sign_review"):
            row["notes"].append("Pack flags the Burmese sign for review.")
            row["signReview"] = True
        if "suggested_height_relative_to_player" in entry:
            row["relativeHeight"] = entry["suggested_height_relative_to_player"]
        for key in ("name", "name_mm", "name_my", "role", "animation"):
            if key in entry:
                row[key] = entry[key]
        yield row

    unknown_holds = holds.keys() - ids
    if unknown_holds:
        raise ValueError(f"Quarantine review refers to missing IDs in {name}: {sorted(unknown_holds)}")

    for path in sorted(pack.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in IMAGE_EXTENSIONS or path in paths:
            continue
        reference_roots = {"originals", "reference", "references", "source_sheets"}
        known_reference = path.name == "preview.jpg" or path.relative_to(pack).parts[0] in reference_roots
        row = {
            "id": f"reference/{slug}/{path.stem}", "pack": name, "category": category,
            "source": relative(path), "status": "reference" if known_reference else "quarantined",
            "notes": ["Source sheet or contact preview." if known_reference else "Standalone image absent from the manifest."],
        }
        try:
            row.update(inspect(path))
        except (OSError, SyntaxError, ValueError) as error:
            row.update(status="quarantined", issues=[f"Image validation failed: {error}"])
        yield row


def legacy_assets(rows):
    sizes = {tuple(row["size"]) for row in rows if "size" in row}
    paths = defaultdict(list)
    pixels = defaultdict(list)
    for path in sorted((ROOT / "assets").rglob("*")):
        if not path.is_file() or path.suffix.lower() not in IMAGE_EXTENSIONS or path.is_relative_to(DEST):
            continue
        try:
            with Image.open(path) as image:
                if image.size not in sizes:
                    continue
            info = inspect(path)
        except (OSError, SyntaxError, ValueError):
            continue
        paths[info["sha256"]].append(relative(path))
        pixels[(tuple(info["size"]), info["pixelsSha256"])].append(relative(path))
    return paths, pixels


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def process():
    rows = [row for name, (slug, category) in PACKS.items() for row in pack_rows(name, slug, category)]
    if len({row["id"] for row in rows}) != len(rows):
        raise ValueError("Duplicate audit identifiers")
    repairs, payloads, previews = repair_rows(rows)
    legacy_bytes, legacy_pixels = legacy_assets(rows)
    byte_groups, pixel_groups = defaultdict(list), defaultdict(list)
    runtime = {}
    copies = {}
    for row in rows:
        if "size" not in row:
            continue
        byte_groups[row["sha256"]].append(row["source"])
        pixel_groups[(tuple(row["size"]), row["pixelsSha256"])].append(row["source"])

    for row in rows:
        if "size" not in row:
            continue
        digest, key = row["sha256"], (tuple(row["size"]), row["pixelsSha256"])
        row["duplicates"] = sorted(set(byte_groups[digest] + legacy_bytes[digest]) - {row["source"]})
        row["pixelMatches"] = sorted(set(pixel_groups[key] + legacy_pixels[key]) - {row["source"], *row["duplicates"]})
        if row["status"] != "validated":
            continue
        art_id = row["id"]
        path = copies.get(digest)
        if not path:
            existing = legacy_bytes[digest]
            path = existing[0] if existing else f"assets/packs/{art_id}.png"
            copies[digest] = path
        row["runtime"] = path
        runtime[art_id] = {
            "path": path, "kind": "sprite", "category": row["category"],
            "size": row["size"], "bounds": row["bounds"], "anchor": row["anchor"],
            "anchorStatus": "provisional",
            **{key: row[key] for key in ("animation", "relativeHeight", "signReview", "contacts", "placement", "repair") if key in row},
        }
    return rows, runtime, repairs, payloads, previews


def preview_data(rows):
    fields = ("id", "pack", "category", "source", "status", "size", "bounds", "anchor", "anchorSource",
              "encodedBytes", "decodedBytes", "runtime", "notes", "issues", "duplicates", "pixelMatches",
              "name", "name_my", "name_mm", "role", "animation", "relativeHeight", "repair", "sha256", "contacts", "placement")
    return [{key: row[key] for key in fields if key in row} for row in rows]


def inventory_data(rows):
    output = io.StringIO(newline="")
    fields = ["id", "pack", "category", "source", "status", "format", "size", "bounds", "alpha", "clearPixels",
              "opaquePixels", "anchor", "anchorSource", "relativeHeight", "encodedBytes", "decodedBytes",
              "runtime", "sha256", "pixelsSha256", "issues", "notes", "duplicates", "pixelMatches", "placement", "repair"]
    writer = csv.DictWriter(output, fieldnames=fields, extrasaction="ignore", lineterminator="\n")
    writer.writeheader()
    for row in rows:
        writer.writerow({key: " | ".join(map(str, value)) if isinstance(value, (list, tuple)) else compact(value) if isinstance(value, dict) else value
                         for key, value in row.items()})
    return output.getvalue()


def generated(rows, runtime, repairs, payloads, previews):
    header = "// Generated by dev/tools/validate-village-assets.py.\n'use strict';\n\n"
    registry_entries = ",\n".join(f"  {compact(key)}: {compact(value)}" for key, value in sorted(runtime.items()))
    return {
        DEST / "catalog.js": (header + "Object.assign(SweetHomePackData.assets, {\n" + registry_entries + "\n});\n").encode(),
        PREVIEW: (header + "const VillageAssetValidation = [\n" + ",\n".join(
            f"  {compact(row)}" for row in preview_data(rows)) + "\n];\n"
            + "const VillageAssetRepairs = " + compact(repairs) + ";\n").encode(),
        INVENTORY: inventory_data(rows).encode(),
        **previews,
        **{ROOT / row["runtime"]: (payloads[row["id"]] if row["id"] in payloads else (ROOT / row["source"]).read_bytes())
           for row in rows if row.get("runtime", "").startswith("assets/packs/village-final/")},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify outputs without writing files")
    args = parser.parse_args()
    rows, runtime, repairs, payloads, previews = process()
    outputs = generated(rows, runtime, repairs, payloads, previews)
    unexpected = sorted(path for folder in (DEST, REPAIR_PREVIEWS) for path in folder.rglob("*.png") if path not in outputs)
    if unexpected:
        sys.exit("Unexpected staged PNGs. Review these files before moving them out of the staging directory:\n"
                 + "\n".join(map(relative, unexpected)))
    for path, data in outputs.items():
        matches = path.is_file() and path.read_bytes() == data
        if args.check and not matches:
            sys.exit(f"Generated output is missing or stale: {relative(path)}")
        if not args.check and not matches:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    for pack in PACKS:
        pack_rows = [row for row in rows if row["pack"] == pack]
        print(pack, {status: sum(row["status"] == status for row in pack_rows)
                     for status in ("validated", "quarantined", "reference")})
    print(f"{len(repairs['items'])} V3 candidates, {len(payloads)} validated, {len(previews)} held")
    print(f"{len(rows)} registry audit rows, {len(runtime)} staged, {len({art['path'] for art in runtime.values()})} unique runtime paths")


if __name__ == "__main__":
    main()
