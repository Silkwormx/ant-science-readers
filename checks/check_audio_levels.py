#!/usr/bin/env python3
"""Check TTS loudness and the silence around short clips.
Run: python3 checks/check_audio_levels.py
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import audio_process as audio
import tts_voice


def run():
    manifest = tts_voice.load()
    clips = sorted((ROOT / "audio").glob("*.mp3"))

    def check(path):
        rel = str(path.relative_to(ROOT))
        errors = []
        entry = manifest.get(rel) or {}
        if entry.get("processing") != audio.PROCESSING:
            errors.append(f"{rel}: audio processing is missing or outdated")
        try:
            a = audio.analyze(path)
        except Exception as e:
            return errors + [f"{rel}: {e}"], None
        if not audio.LUFS_RANGE[0] <= a["lufs"] <= audio.LUFS_RANGE[1]:
            errors.append(f"{rel}: loudness {a['lufs']} LUFS, expected {audio.LUFS_RANGE}")
        if a["peak"] > -0.5:
            errors.append(f"{rel}: true peak {a['peak']} dBTP is too high")
        if not audio.is_passage(path):
            if a["trailing"] > audio.MAX_TRAILING:
                errors.append(f"{rel}: trailing silence {a['trailing'] * 1000:.0f} ms > 150 ms")
            if a["leading"] > audio.MAX_TRAILING:
                errors.append(f"{rel}: leading silence {a['leading'] * 1000:.0f} ms > 150 ms")
        return errors, a

    with ThreadPoolExecutor(max_workers=8) as ex:
        results = list(ex.map(check, clips))
    errors = [e for es, _ in results for e in es]
    if errors:
        for e in errors:
            print("FAIL", e)
        raise SystemExit(1)
    values = [a for _, a in results]
    short = [a for p, (_, a) in zip(clips, results) if not audio.is_passage(p)]
    print(f"PASS audio levels: {len(clips)} TTS clips, "
          f"{min(a['lufs'] for a in values):.1f} to {max(a['lufs'] for a in values):.1f} LUFS; "
          f"{len(short)} short clips, max trailing silence "
          f"{max(a['trailing'] for a in short) * 1000:.0f} ms.")


if __name__ == "__main__":
    run()
