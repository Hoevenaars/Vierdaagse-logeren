#!/usr/bin/env python3
"""Deterministic image probe and template renderer. Never redraws the official logo."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps


def probe(path: str) -> dict:
    with Image.open(path) as image:
        image = ImageOps.exif_transpose(image)
        width, height = image.size
        return {
            "width": width,
            "height": height,
            "format": (image.format or Path(path).suffix.replace(".", "")).upper(),
            "orientation": "landscape" if width > height else "portrait" if height > width else "square",
        }


def font(size: int):
    for candidate in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ):
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


def wrap(draw, text, face, max_width):
    words = text.split()
    lines, current = [], ""
    for word in words:
        trial = word if not current else current + " " + word
        if draw.textlength(trial, font=face) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines[:4]


def cover_crop(image: Image.Image, width: int, height: int) -> Image.Image:
    image = ImageOps.exif_transpose(image).convert("RGB")
    src_ratio = image.width / image.height
    dst_ratio = width / height
    if src_ratio > dst_ratio:
        new_width = int(image.height * dst_ratio)
        left = (image.width - new_width) // 2
        image = image.crop((left, 0, left + new_width, image.height))
    else:
        new_height = int(image.width / dst_ratio)
        top = (image.height - new_height) // 2
        image = image.crop((0, top, image.width, top + new_height))
    return image.resize((width, height), Image.Resampling.LANCZOS)


def render(payload: dict) -> None:
    width = int(payload["width"])
    height = int(payload["height"])
    photo = cover_crop(Image.open(payload["photo"]), width, height)
    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    band_top = int(height * 0.62)
    draw.rectangle((0, band_top, width, height), fill=(4, 52, 44, 210))
    title_font = font(max(28, width // 22))
    cta_font = font(max(20, width // 36))
    lines = wrap(draw, payload["headline"], title_font, width - 80)
    y = band_top + 28
    for line in lines:
        draw.text((40, y), line, font=title_font, fill=(245, 239, 225, 255))
        y += int(title_font.size * 1.2)
    draw.text((40, min(height - 70, y + 8)), payload["cta"], font=cta_font, fill=(239, 159, 39, 255))
    canvas = photo.convert("RGBA")
    canvas.alpha_composite(overlay)
    logo = Image.open(payload["logo"]).convert("RGBA")
    logo_w = max(140, width // 6)
    logo_h = int(logo.height * (logo_w / logo.width))
    logo = logo.resize((logo_w, logo_h), Image.Resampling.LANCZOS)
    canvas.alpha_composite(logo, (40, 32))
    Path(payload["out"]).parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(payload["out"], "PNG", optimize=True)


def main() -> None:
    command = sys.argv[1]
    if command == "probe":
        print(json.dumps(probe(sys.argv[2])))
        return
    if command == "render":
        render(json.loads(sys.stdin.read()))
        print(json.dumps({"ok": True}))
        return
    raise SystemExit("unknown command")


if __name__ == "__main__":
    main()
