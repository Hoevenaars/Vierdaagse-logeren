#!/usr/bin/env python3
"""Deterministic brand exports from the approved raster and traced vector.

The approved PNG is never modified. Vector paths are traced with potrace from
color masks of that PNG. This script does not redraw or reinterpret the logo.
"""
from __future__ import annotations

import hashlib
import json
import math
import re
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageStat

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "brand/master/logo-approved-reference.png"
MASTER_SVG = ROOT / "brand/master/logo-master.svg"
ICON_SVG = ROOT / "brand/master/logo-icon.svg"
WORD_SVG = ROOT / "brand/master/logo-wordmark.svg"
FINAL = ROOT / "brand/exports/final"
PUBLIC = ROOT / "public"
PUBLIC_BRAND = PUBLIC / "brand"
REPORT = ROOT / "brand/VECTOR_FIDELITY.json"

GREEN = (1, 50, 30)
ORANGE = (249, 117, 2)
WHITE = (255, 255, 255)
GREEN_HEX = "#01321E"
ORANGE_HEX = "#F97502"
APPROVED_SHA256 = "186cb8b016c148a09862966856d419cdebac3cabfb0b524a39192fd18a4dd772"

# Content bounds measured on the approved 2172x724 reference.
ICON_BOX = (188, 92, 653, 667)
WORD_BOX = (631, 92, 1974, 667)
LOCKUP_PAD = 28


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def dist(a, b) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def classify(rgb) -> str:
    r, g, b = rgb
    if r >= 242 and g >= 242 and b >= 242:
        return "white"
    nearest = min(
        (dist(rgb, WHITE), "white"),
        (dist(rgb, GREEN), "green"),
        (dist(rgb, ORANGE), "orange"),
    )
    return nearest[1]


def despeckle(mask: Image.Image, min_area: int = 12) -> Image.Image:
    """Drop tiny ink islands that come from PNG compression noise."""
    src = mask.convert("L")
    w, h = src.size
    px = src.load()
    seen = [[False] * w for _ in range(h)]
    out = Image.new("1", (w, h), 1)
    op = out.load()
    for y in range(h):
        for x in range(w):
            if px[x, y] != 0 or seen[y][x]:
                if px[x, y] != 0:
                    op[x, y] = 1
                continue
            stack = [(x, y)]
            seen[y][x] = True
            cells = []
            while stack:
                cx, cy = stack.pop()
                cells.append((cx, cy))
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] and px[nx, ny] == 0:
                        seen[ny][nx] = True
                        stack.append((nx, ny))
            ink = 0 if len(cells) >= min_area else 1
            for cx, cy in cells:
                op[cx, cy] = ink
    return out


def masks_from_image(im: Image.Image):
    rgb = im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    green = Image.new("1", (w, h), 1)
    orange = Image.new("1", (w, h), 1)
    gp, op = green.load(), orange.load()
    for y in range(h):
        for x in range(w):
            kind = classify(px[x, y])
            if kind == "green":
                gp[x, y] = 0
            elif kind == "orange":
                op[x, y] = 0
    return despeckle(green), despeckle(orange)


def content_bbox(im: Image.Image, pad: int = LOCKUP_PAD):
    rgb = im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    minx, miny, maxx, maxy = w, h, 0, 0
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if r < 242 or g < 242 or b < 242:
                minx = min(minx, x)
                miny = min(miny, y)
                maxx = max(maxx, x)
                maxy = max(maxy, y)
    return (
        max(0, minx - pad),
        max(0, miny - pad),
        min(w, maxx + 1 + pad),
        min(h, maxy + 1 + pad),
    )


def potrace(mask: Image.Image, dest: Path):
    pbm = dest.with_suffix(".pbm")
    mask.convert("1").save(pbm)
    subprocess.check_call(
        ["potrace", "-s", "-t", "2", "-a", "0.8", "-O", "0.2", "-o", str(dest), str(pbm)]
    )
    pbm.unlink(missing_ok=True)


def extract_paths(svg_text: str):
    g = re.search(r'<g[^>]*transform="([^"]+)"[^>]*>(.*?)</g>', svg_text, re.S)
    if not g:
        raise RuntimeError("potrace SVG missing transform group")
    paths = re.findall(r'<path[^>]*d="([^"]+)"', g.group(2))
    if not paths:
        raise RuntimeError("potrace SVG missing path data")
    return g.group(1), paths


def trace_image(im: Image.Image, work: Path, stem: str):
    work.mkdir(parents=True, exist_ok=True)
    green, orange = masks_from_image(im)
    gsvg = work / f"{stem}-green.svg"
    osvg = work / f"{stem}-orange.svg"
    potrace(green, gsvg)
    potrace(orange, osvg)
    gt, gp = extract_paths(gsvg.read_text())
    ot, op = extract_paths(osvg.read_text())
    if gt != ot:
        raise RuntimeError("green/orange potrace transforms differ")
    return {"width": im.size[0], "height": im.size[1], "transform": gt, "green": gp, "orange": op}


def svg_document(width, height, traced, green=GREEN_HEX, orange=ORANGE_HEX, extra_groups=None):
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" fill="none" role="img">',
        "  <title>Vierdaagse Logeren</title>",
    ]
    groups = extra_groups or [(traced, 0, 0, 1)]
    for item, tx, ty, scale in groups:
        transform = item["transform"]
        parts.append(f'  <g transform="translate({tx} {ty}) scale({scale})">')
        parts.append(f'    <g transform="{transform}">')
        for d in item["green"]:
            parts.append(f'      <path fill="{green}" d="{d}"/>')
        for d in item["orange"]:
            parts.append(f'      <path fill="{orange}" d="{d}"/>')
        parts.append("    </g>")
        parts.append("  </g>")
    parts.append("</svg>")
    return "\n".join(parts) + "\n"


def render_svg(svg: Path, png: Path, width: int, height: int, background: str | None = "white"):
    cmd = ["rsvg-convert", "-w", str(width), "-h", str(height), "-o", str(png), str(svg)]
    if background:
        cmd[1:1] = ["-b", background]
    subprocess.check_call(cmd)


def compare(ref: Image.Image, traced: Image.Image):
    a = ref.convert("RGB")
    b = traced.convert("RGB")
    if a.size != b.size:
        b = b.resize(a.size, Image.Resampling.LANCZOS)
    diff = ImageChops.difference(a, b)
    stat = ImageStat.Stat(diff)
    px = diff.load()
    w, h = diff.size
    changed = strong = 0
    for y in range(h):
        for x in range(w):
            d = max(px[x, y])
            if d > 18:
                changed += 1
            if d > 48:
                strong += 1
    return {
        "mean_abs": round(sum(stat.mean) / 3, 4),
        "changed_px": changed,
        "strong_px": strong,
        "changed_pct": round(100 * changed / (w * h), 4),
        "strong_pct": round(100 * strong / (w * h), 4),
    }


def transparent_from_white(im: Image.Image) -> Image.Image:
    rgba = im.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if r >= 242 and g >= 242 and b >= 242:
                px[x, y] = (255, 255, 255, 0)
    return rgba


def fit_on_canvas(src: Image.Image, size: int, pad_ratio=0.12, bg=(255, 255, 255, 255)) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), bg)
    inner = int(size * (1 - 2 * pad_ratio))
    fitted = src.copy()
    fitted.thumbnail((inner, inner), Image.Resampling.LANCZOS)
    x = (size - fitted.size[0]) // 2
    y = (size - fitted.size[1]) // 2
    canvas.alpha_composite(fitted, (x, y))
    return canvas


def write_ico(pngs: list[Path], dest: Path):
    subprocess.check_call(["convert", *[str(p) for p in pngs], str(dest)])


def main():
    if sha256(SRC) != APPROVED_SHA256:
        raise SystemExit("Approved reference hash mismatch; refuse to export.")

    FINAL.mkdir(parents=True, exist_ok=True)
    PUBLIC_BRAND.mkdir(parents=True, exist_ok=True)
    work = ROOT / "brand/.trace-work"
    if work.exists():
        shutil.rmtree(work)
    work.mkdir()

    source = Image.open(SRC).convert("RGB")
    lockup = source.crop(content_bbox(source))
    icon = source.crop(ICON_BOX)
    word = source.crop(WORD_BOX)

    traced_lockup = trace_image(lockup, work, "lockup")
    traced_icon = trace_image(icon, work, "icon")
    traced_word = trace_image(word, work, "word")

    MASTER_SVG.write_text(svg_document(lockup.size[0], lockup.size[1], traced_lockup))
    ICON_SVG.write_text(svg_document(icon.size[0], icon.size[1], traced_icon))
    WORD_SVG.write_text(svg_document(word.size[0], word.size[1], traced_word))

    # Light / dark horizontal variants. Dark keeps the orange accent and turns green ink white.
    (FINAL / "logo-horizontal.svg").write_text(MASTER_SVG.read_text())
    (FINAL / "logo-horizontal-light.svg").write_text(MASTER_SVG.read_text())
    (FINAL / "logo-horizontal-dark.svg").write_text(
        svg_document(lockup.size[0], lockup.size[1], traced_lockup, green="#FFFFFF", orange=ORANGE_HEX)
    )
    (FINAL / "logo-icon.svg").write_text(ICON_SVG.read_text())
    (FINAL / "logo-icon-light.svg").write_text(ICON_SVG.read_text())
    (FINAL / "logo-icon-dark.svg").write_text(
        svg_document(icon.size[0], icon.size[1], traced_icon, green="#FFFFFF", orange=ORANGE_HEX)
    )

    # Stacked lockup: icon above the traced wordmark, no redraw.
    stack_w = max(icon.size[0], word.size[0]) + 48
    gap = 28
    stack_h = icon.size[1] + gap + word.size[1] + 24
    icon_x = (stack_w - icon.size[0]) / 2
    word_x = (stack_w - word.size[0]) / 2
    stacked = svg_document(
        stack_w,
        stack_h,
        traced_icon,
        extra_groups=[
            (traced_icon, icon_x, 12, 1),
            (traced_word, word_x, 12 + icon.size[1] + gap, 1),
        ],
    )
    (FINAL / "logo-stacked.svg").write_text(stacked)
    (FINAL / "logo-stacked-dark.svg").write_text(
        svg_document(
            stack_w,
            stack_h,
            traced_icon,
            green="#FFFFFF",
            extra_groups=[
                (traced_icon, icon_x, 12, 1),
                (traced_word, word_x, 12 + icon.size[1] + gap, 1),
            ],
        )
    )

    render_svg(MASTER_SVG, work / "lockup-traced.png", lockup.size[0], lockup.size[1])
    fidelity = compare(lockup, Image.open(work / "lockup-traced.png"))

    # Raster exports from the vector candidate.
    horiz_png = FINAL / "logo-horizontal.png"
    render_svg(MASTER_SVG, horiz_png, lockup.size[0], lockup.size[1], background=None)
    transparent_from_white(Image.open(horiz_png)).save(horiz_png)

    stacked_png = FINAL / "logo-stacked.png"
    render_svg(FINAL / "logo-stacked.svg", stacked_png, int(stack_w), int(stack_h), background=None)
    transparent_from_white(Image.open(stacked_png)).save(stacked_png)

    icon_png = work / "icon-traced.png"
    render_svg(ICON_SVG, icon_png, icon.size[0], icon.size[1], background=None)
    icon_rgba = transparent_from_white(Image.open(icon_png))
    icon_rgba.save(FINAL / "logo-icon.png")

    sizes = {
        "favicon-16.png": 16,
        "favicon-32.png": 32,
        "favicon-48.png": 48,
        "icon-64.png": 64,
        "apple-touch-icon.png": 180,
        "icon-192.png": 192,
        "icon-512.png": 512,
        "instagram-512.png": 512,
    }
    for name, size in sizes.items():
        pad = 0.10 if size >= 64 else 0.06
        fit_on_canvas(icon_rgba, size, pad_ratio=pad).save(FINAL / name)

    write_ico(
        [FINAL / "favicon-16.png", FINAL / "favicon-32.png", FINAL / "favicon-48.png"],
        FINAL / "favicon.ico",
    )

    # Open Graph 1200x630: approved lockup on white, no extra invented artwork.
    og = Image.new("RGB", (1200, 630), WHITE)
    lockup_rgba = Image.open(horiz_png).convert("RGBA")
    max_w, max_h = 980, 360
    fitted = lockup_rgba.copy()
    fitted.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)
    og.paste(fitted, ((1200 - fitted.size[0]) // 2, (630 - fitted.size[1]) // 2), fitted)
    og.save(FINAL / "og-image.png", optimize=True)

    # Small-size legibility renders for review.
    for size in (16, 32, 64):
        fit_on_canvas(icon_rgba, size, pad_ratio=0.06).save(FINAL / f"legibility-{size}.png")

    # Public site copies. Keep stable URLs used by HTML, mail and SEO.
    shutil.copy2(FINAL / "logo-horizontal.svg", PUBLIC_BRAND / "logo-horizontal.svg")
    shutil.copy2(FINAL / "logo-horizontal.png", PUBLIC_BRAND / "logo-horizontal.png")
    shutil.copy2(FINAL / "logo-horizontal-dark.svg", PUBLIC_BRAND / "logo-horizontal-dark.svg")
    shutil.copy2(FINAL / "logo-stacked.svg", PUBLIC_BRAND / "logo-stacked.svg")
    shutil.copy2(FINAL / "logo-icon.svg", PUBLIC_BRAND / "logo-icon.svg")
    shutil.copy2(FINAL / "favicon.ico", PUBLIC / "favicon.ico")
    shutil.copy2(FINAL / "logo-icon.svg", PUBLIC / "favicon.svg")
    shutil.copy2(FINAL / "apple-touch-icon.png", PUBLIC / "apple-touch-icon.png")
    shutil.copy2(FINAL / "icon-192.png", PUBLIC / "icon-192.png")
    shutil.copy2(FINAL / "icon-512.png", PUBLIC / "icon-512.png")
    shutil.copy2(FINAL / "og-image.png", PUBLIC / "og-image.png")
    shutil.copy2(FINAL / "logo-horizontal.svg", PUBLIC / "logos/logo-horizontaal.svg")
    shutil.copy2(FINAL / "logo-horizontal.png", PUBLIC / "logos/logo-horizontaal.png")
    shutil.copy2(FINAL / "logo-icon.svg", PUBLIC / "logos/logo-icon-effen.svg")
    fit_on_canvas(icon_rgba, 512, pad_ratio=0.10).convert("RGB").save(PUBLIC / "logos/logo-icon-effen.png")

    report = {
        "approved_reference_sha256": APPROVED_SHA256,
        "vector_status": "candidate_pending_owner_approval",
        "trace": {"tool": "potrace", "turdsize": 2, "alphamax": 0.8, "opttolerance": 0.2},
        "lockup_size": list(lockup.size),
        "fidelity_vs_approved_crop": fidelity,
        "note": "Differences versus the approved PNG are expected on antialiased edges. Owner approval is required before logo-master.svg becomes source of truth.",
    }
    REPORT.write_text(json.dumps(report, indent=2) + "\n")
    shutil.rmtree(work)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
