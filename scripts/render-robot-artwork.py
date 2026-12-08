#!/usr/bin/env python3
"""Export the card stills and their LitterHopper variants in both finishes.

Requires Pillow with AVIF decoding, rsvg-convert and avifenc.
"""

import argparse
import io
import subprocess
import tempfile
from pathlib import Path
from xml.etree import ElementTree

from PIL import Image

ASSETS = Path(__file__).resolve().parents[1] / "src" / "assets"
SIZE = (560, 702)


def rasterize(svg, dark=False):
    # The drawing uses named material classes. One root attribute selects the finish.
    root = ElementTree.parse(svg).getroot()
    if dark:
        root.set("class", "dark")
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
            cameras = rasterize(masters / "lr5-pro-cameras.svg")
            for finish in ("white", "black"):
                for model in ("lr3", "lr4", "lre"):
                    image = rasterize(masters / (model + ".svg"), dark=finish == "black")
                    exports.append(encode(image, f"{model}-{finish}", work))
                with Image.open(args.assets / f"lr5-{finish}.avif") as base:
                    if base.size != SIZE:
                        raise ValueError(f"LR5 {finish} is {base.size}. The camera overlay is registered to {SIZE}.")
                    pro = Image.alpha_composite(base.convert("RGBA"), cameras)
                exports.append(encode(pro, f"lr5-pro-{finish}", work))
        exports.extend(hopper_variants(args.assets, work))
        for target in exports:
            target.replace(output / target.name)


if __name__ == "__main__":
    main()
