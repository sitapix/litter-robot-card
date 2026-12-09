#!/usr/bin/env python3
"""Export the card stills and their LitterHopper variants in both finishes.

Requires Pillow with AVIF decoding, rsvg-convert and avifenc.
"""

import argparse
import base64
import io
import subprocess
import tempfile
from pathlib import Path
from xml.etree import ElementTree

from PIL import Image

ASSETS = Path(__file__).resolve().parents[1] / "src" / "assets"
SIZE = (560, 702)
SVG = "{http://www.w3.org/2000/svg}"
XLINK = "{http://www.w3.org/1999/xlink}href"
ElementTree.register_namespace("", SVG[1:-1])
ElementTree.register_namespace("xlink", "http://www.w3.org/1999/xlink")


def export_liner(assets, finish, directory):
    """The LR5 opening in the original still, also used by its motion mask."""
    target = directory / f"lr5-liner-{finish}.png"
    with Image.open(assets / f"lr5-{finish}.avif") as robot:
        robot.crop((190, 74, 482, 366)).save(target)
    return target


def rasterize(svg, dark=False, texture_dir=None):
    # The drawing uses named material classes. One root attribute selects the finish.
    root = ElementTree.parse(svg).getroot()
    if dark:
        root.set("class", "dark")
    # Embed referenced artwork because rsvg-convert reads the SVG from stdin.
    # Fresh LR5 crops take precedence over the copies beside the masters.
    for layer in root.iter(SVG + "image"):
        name = layer.attrib[XLINK]
        source = svg.parent / name
        if texture_dir and (texture_dir / name).is_file():
            source = texture_dir / name
        encoded = base64.b64encode(source.read_bytes()).decode("ascii")
        layer.set(XLINK, "data:image/png;base64," + encoded)
    result = subprocess.run(
        ["rsvg-convert", "-w", str(2 * SIZE[0]), "-h", str(2 * SIZE[1])],
        input=ElementTree.tostring(root, encoding="utf-8"),
        capture_output=True,
        check=True,
    )
    with Image.open(io.BytesIO(result.stdout)) as image:
        return image.convert("RGBA").resize(SIZE, Image.Resampling.LANCZOS)


def encode(image, basename, directory):
    raster = directory / (basename + ".png")
    target = directory / (basename + ".avif")
    image.save(raster)
    subprocess.run(
        [
            "avifenc", "-j", "2", "-s", "4", "-q", "70", "--qalpha", "100",
            "-y", "444", "--range", "full", "--cicp", "1/13/6",
            str(raster), str(target),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
    )
    return target


def export_lr3(master, finish, work):
    """Keep the globe, sifter and litter editable in both standalone SVGs."""
    parser = ElementTree.XMLParser(target=ElementTree.TreeBuilder(insert_comments=True))
    robot = ElementTree.parse(master, parser=parser).getroot()
    robot.set("class", "dark" if finish == "black" else "light")
    robot.find(SVG + "title").text = f"Litter-Robot 3, {finish}"
    target = work / f"lr3-{finish}.svg"
    target.write_text(ElementTree.tostring(robot, encoding="unicode") + "\n", encoding="utf-8")
    return target


def export_lr4_ramp(master, finish, work):
    """Export just the ramp from the same camera frame as the drawer step."""
    robot = ElementTree.parse(master).getroot()
    hardware = robot.find(f"{SVG}g[@id='entrance-hardware']")
    ramp = hardware.find(f"{SVG}g[@id='access-ramp']")
    del ramp.attrib["display"]

    overlay = ElementTree.Element(SVG + "svg", {
        "viewBox": "-8 -108 832 1040", "width": "832", "height": "1040",
        "class": "light" if finish == "white" else "dark",
    })
    ElementTree.SubElement(overlay, SVG + "title").text = f"Litter-Robot 4 ramp, {finish}"
    # The card fits the 560 × 702 still inside this 4:5 box. The ramp projects
    # beyond it, so only the outer 720 × 900 canvas clips the result.
    frame = ElementTree.SubElement(overlay, SVG + "svg", {
        "width": "560", "height": "700", "viewBox": robot.attrib["viewBox"],
        "overflow": "visible",
    })
    camera = ElementTree.SubElement(frame, SVG + "g", {"transform": hardware.attrib["transform"]})
    camera.append(ramp)
    target = work / f"lr4-ramp-{finish}.svg"
    ElementTree.indent(overlay, space="  ")
    target.write_text(ElementTree.tostring(overlay, encoding="unicode") + "\n", encoding="utf-8")
    return target


def hopper_variants(assets, work):
    masters = assets / "masters"
    matte = rasterize(masters / "lr5-hopper-matte.svg").getchannel("A")
    exports = []
    for color in ("white", "black"):
        dark = color == "black"
        hopper = rasterize(masters / "lr4-litterhopper.svg", dark)
        bonnet = rasterize(masters / "lr5-bare-bonnet.svg", dark)
        for model in ("lr4", "lr5", "lr5-pro"):
            filename = f"{model}-{color}.avif"
            newly_exported = work / filename
            src = newly_exported if newly_exported.exists() else assets / filename
            with Image.open(src) as image:
                if image.size != SIZE:
                    raise ValueError(f"{filename} is {image.size}; expected {SIZE}.")
                base = image.convert("RGBA")
            if model == "lr4":
                variant = Image.alpha_composite(hopper, base)
                # Keep the source pixels (including hidden RGB) outside the accessory.
                variant = Image.composite(variant, base, hopper.getchannel("A").point(lambda alpha: 255 if alpha else 0))
                suffix = "with-hopper"
            else:
                variant = Image.composite(bonnet, base, matte)
                suffix = "no-hopper"
            target = work / f"{model}-{color}-{suffix}.webp"
            # Keep the visible globe, the Pro cameras and the step pixel-identical.
            variant.save(target, "WEBP", lossless=True, method=6, exact=True)
            exports.append(target)
    return exports


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--assets", type=Path, default=ASSETS,
                        help="Directory containing masters/ and the current LR5 stills.")
    parser.add_argument("--output", type=Path,
                        help="Output directory. Defaults to the input assets directory.")
    parser.add_argument("--hoppers-only", action="store_true",
                        help="Use the existing model stills and export just the six accessory variants.")
    args = parser.parse_args()
    output = args.output or args.assets
    output.mkdir(parents=True, exist_ok=True)
    masters = args.assets / "masters"
    with tempfile.TemporaryDirectory(dir=output) as temp:
        work = Path(temp)
        exports = []
        if not args.hoppers_only:
            texture_dir = work / "masters"
            texture_dir.mkdir()
            exports.extend(export_liner(args.assets, finish, texture_dir) for finish in ("white", "black"))
            cameras = rasterize(masters / "lr5-pro-cameras.svg")
            for finish in ("white", "black"):
                exports.append(export_lr3(masters / "lr3.svg", finish, work))
                exports.append(export_lr4_ramp(masters / "lr4.svg", finish, work))
                for model in ("lr4", "lre"):
                    image = rasterize(masters / (model + ".svg"), dark=finish == "black", texture_dir=texture_dir)
                    exports.append(encode(image, f"{model}-{finish}", work))
                with Image.open(args.assets / f"lr5-{finish}.avif") as base:
                    if base.size != SIZE:
                        raise ValueError(f"LR5 {finish} is {base.size}. The camera overlay is registered to {SIZE}.")
                    pro = Image.alpha_composite(base.convert("RGBA"), cameras)
                exports.append(encode(pro, f"lr5-pro-{finish}", work))
        exports.extend(hopper_variants(args.assets, work))
        for target in exports:
            destination = output / target.relative_to(work)
            destination.parent.mkdir(exist_ok=True)
            target.replace(destination)


if __name__ == "__main__":
    main()
