#!/usr/bin/env python3
"""Check that every Code Lab TTS clip uses Island Readers' Zip voice.
Run: python3 checks/check_tts_voice.py
"""
import sys
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import tts_voice


def run():
    manifest = tts_voice.load()
    extensions = {".mp3", ".wav", ".ogg", ".m4a", ".webm", ".aac", ".opus", ".flac"}
    recorded = ROOT / "audio" / "sounds"
    clips = {
        str(p.relative_to(ROOT))
        for p in (ROOT / "audio").rglob("*")
        if p.is_file() and p.suffix.lower() in extensions and not p.is_relative_to(recorded)
    }
    errors = []
    if not clips:
        errors.append("No TTS clips found")
    expected = {"voice": "en-US-RogerNeural", "rate": "+0%", "pitch": "+0Hz"}
    if tts_voice.TTS_VOICE != expected:
        errors.append(f"Build voice is {tts_voice.TTS_VOICE}, expected {expected}")
    for rel in sorted(clips):
        entry = manifest.get(rel)
        issue = tts_voice.problem(ROOT / rel, entry or {})
        if issue:
            errors.append(f"{rel}: {issue}")
        elif any(entry.get(k) != v for k, v in expected.items()):
            errors.append(f"{rel}: wrong voice settings")
    for rel in sorted(set(manifest) - clips):
        errors.append(f"{rel}: manifest entry has no TTS clip")
    if errors:
        for e in errors:
            print("FAIL", e)
        raise SystemExit(1)

    import build_unit_audio as unit
    # Every recorded passage timing must refer to the regenerated audio.
    for fn, timing in unit.load_timings().items():
        entry = manifest.get("audio/" + fn)
        if not entry or timing.get("sha256") != entry["sha256"]:
            raise SystemExit(f"FAIL passage timings: {fn} does not match its TTS clip")
    import json
    legacy = json.JSONDecoder().raw_decode(
        (ROOT / "js/timings.js").read_text(encoding="utf-8").split("window.ASR_TIMINGS = ", 1)[1]
    )[0]
    for i in range(1, 6):
        fn = f"l{i}_passage.mp3"
        entry = manifest["audio/" + fn]
        words = legacy.get(f"ep{i:02d}") or []
        spoken = lambda t: "".join(c.lower() for c in t if c.isalnum())
        assert words and spoken(" ".join(w[0] for w in words)) == spoken(entry["text"]), f"Legacy timings: {fn}"
        duration = (ROOT / "audio" / fn).stat().st_size / 6000  # edge-tts: constant 48 kbps
        last = -1
        for _, start, end in words:
            assert 0 <= start <= end and start >= last and end <= duration + 0.1, f"Legacy timings: {fn}"
            last = start
    print(f"PASS TTS voice: all {len(clips)} TTS clips are en-US-RogerNeural, rate +0%, pitch +0Hz.")


if __name__ == "__main__":
    run()
