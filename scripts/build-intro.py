#!/usr/bin/env python3
"""Import Ant Colony's intro copy and optional web-sized welcome art.
Run: python3 scripts/build-intro.py
Then: python3 scripts/build_unit_audio.py
"""
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path("/workspace/ant-colony/code-lab/intro.json")
ART = Path("/workspace/intro-art")
NAMES = ["intro-hero.jpg", "intro-what.jpg", "intro-how.jpg", "intro-who.jpg", "intro-science.jpg"]

raw = SOURCE.read_bytes() if SOURCE.exists() else (ROOT / "data/intro.json").read_bytes()
intro = json.loads(raw)
if intro.get("schema") != "code-lab-intro/1":
    raise SystemExit("Unsupported intro schema")
(ROOT / "data/intro.json").write_bytes(raw + (b"" if raw.endswith(b"\n") else b"\n"))
(ROOT / "js/intro-data.js").write_text(
    "/* Generated from data/intro.json by scripts/build-intro.py */\nwindow.ASR_INTRO = "
    + json.dumps(intro, indent=2, ensure_ascii=False) + ";\n", encoding="utf-8")

ART_TEXT = {
    "hero": ["intro-hero.jpg", "Ants walking in a line along a mossy log in morning sunlight"],
    "what": ["intro-what.jpg", "A tardigrade on a wet green leaf"],
    "how": ["intro-how.jpg", "Stepping stones along a stream in a sunlit forest"],
    "who": ["intro-who.jpg", "A path along a mountain ridge at sunrise"],
    "science": ["intro-science.jpg", "Illustration of the brain's reading network"],
}
with (ROOT / "js/intro-data.js").open("a", encoding="utf-8") as f:
    f.write("window.ASR_INTRO_ART = " + json.dumps(ART_TEXT, indent=2, ensure_ascii=False) + ";\n")

out = ROOT / "art/intro"
out.mkdir(parents=True, exist_ok=True)
for i, name in enumerate(NAMES):
    src = ART / name
    dst = out / name
    if src.exists():
        with Image.open(src) as image:
            image = ImageOps.exif_transpose(image).convert("RGB")
            bounds = (1280, 720) if i == 0 else (800, 600)
            if i == 0:
                image = ImageOps.fit(image, bounds, method=Image.Resampling.LANCZOS)
            else:
                image.thumbnail(bounds, Image.Resampling.LANCZOS)
            image.save(dst, "JPEG", quality=80, optimize=True, progressive=True)
    if not dst.exists():
        raise SystemExit(f"Missing intro art: {name}")
    print(f"{dst.relative_to(ROOT)}: {dst.stat().st_size} bytes")
