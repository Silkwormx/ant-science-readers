#!/usr/bin/env python3
"""The one Code Lab TTS voice, and the manifest recording each clip's voice.
The copied Island Readers sounds in audio/sounds/ are not managed here.

Run: python3 scripts/tts_voice.py
Regenerates any TTS clip whose voice settings or audio no longer match this manifest,
using the spoken text stored for that clip, including legacy clips.
"""
import asyncio
import atexit
import hashlib
import json
import re
from pathlib import Path

import audio_process

# Island Readers' Zip voice.
TTS_VOICE = {"voice": "en-US-RogerNeural", "rate": "+0%", "pitch": "+0Hz"}

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "data/tts-voice.json"
_manifest = None
_dirty = False


def load():
    global _manifest
    if _manifest is None:
        _manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    return _manifest


def key(path):
    p = Path(path).resolve()
    if p.parent != (ROOT / "audio").resolve():
        raise ValueError(f"Not a Code Lab TTS clip: {path}")
    return "audio/" + p.name


def communicate(text, **kwargs):
    import edge_tts
    return edge_tts.Communicate(text, TTS_VOICE["voice"], rate=TTS_VOICE["rate"], pitch=TTS_VOICE["pitch"], **kwargs)


def make_entry(path, text):
    return {
        "text": text,
        **TTS_VOICE,
        "sha256": hashlib.sha256(Path(path).read_bytes()).hexdigest(),
    }


def problem(path, entry=None):
    p = Path(path)
    if not p.is_file() or p.stat().st_size <= 400:
        return "missing or empty audio"
    if entry is None:
        entry = load().get(key(p))
    if not entry:
        return "no voice metadata"
    for field, value in TTS_VOICE.items():
        if entry.get(field) != value:
            return f"{field} is {entry.get(field)!r}, expected {value!r}"
    if not entry.get("text"):
        return "no spoken text"
    if entry.get("sha256") != hashlib.sha256(p.read_bytes()).hexdigest():
        return "audio does not match voice metadata"
    return None


def current(path):
    return problem(path) is None


def record(path, text):
    """Process a newly generated clip before recording its voice and hash."""
    global _dirty
    k = key(path)
    audio_process.process(Path(path))
    entry = make_entry(path, text)
    entry["processing"] = audio_process.PROCESSING
    load()[k] = entry
    _dirty = True


def copy_record(source, dest):
    global _dirty
    load()[key(dest)] = dict(load()[key(source)])
    _dirty = True


def process_existing():
    """Process clips generated before the current audio processing was added.
    Already processed clips are left byte-for-byte unchanged.
    """
    from concurrent.futures import ThreadPoolExecutor
    import build_unit_audio as unit

    todo = [(rel, entry) for rel, entry in load().items()
            if entry.get("processing") != audio_process.PROCESSING
            and not problem(ROOT / rel, entry)]
    if not todo:
        return 0
    timings = unit.load_timings()

    # Commit manifests together, including when an individual clip fails.
    failures = []
    processed = 0

    def one(item):
        rel, entry = item
        try:
            audio_process.process(ROOT / rel)
            return rel, None
        except Exception as e:
            return rel, str(e)

    global _dirty
    try:
        with ThreadPoolExecutor(max_workers=8) as ex:
            for rel, error in ex.map(one, todo):
                if error:
                    failures.append((rel, error))
                    continue
                entry = load()[rel]
                entry["sha256"] = hashlib.sha256((ROOT / rel).read_bytes()).hexdigest()
                entry["processing"] = audio_process.PROCESSING
                fn = Path(rel).name
                if fn in timings:
                    # Passages keep their entire timeline; only gain and limiting change.
                    timings[fn]["sha256"] = entry["sha256"]
                processed += 1
                _dirty = True
    finally:
        if any(Path(rel).name in timings for rel, _ in todo):
            unit.TIMINGS.write_text(
                unit.TIMINGS_PREFIX + json.dumps(dict(sorted(timings.items())),
                separators=(",", ":"), ensure_ascii=False) + ";\n", encoding="utf-8")
        save()
    if failures:
        raise RuntimeError(f"Audio processing failed: {failures}")
    print(f"Processed audio: {processed} TTS clips.")
    return processed


def save():
    global _dirty
    if not _dirty:
        return
    lines = [
        f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}"
        for k, v in sorted(load().items())
    ]
    tmp = MANIFEST.with_suffix(".tmp")
    tmp.write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf-8")
    tmp.replace(MANIFEST)
    _dirty = False


atexit.register(save)


async def regenerate_stale():
    import build_unit_audio as unit

    sem = asyncio.Semaphore(4)
    failures = []
    legacy_path = ROOT / "js/timings.js"
    legacy = json.JSONDecoder().raw_decode(legacy_path.read_text(encoding="utf-8").split("window.ASR_TIMINGS = ", 1)[1])[0]
    legacy_changed = False
    unit_timings = unit.load_timings()

    async def run(rel, entry):
        nonlocal legacy_changed
        out = ROOT / rel
        fn = out.name
        legacy_match = re.fullmatch(r"l([1-5])_passage\.mp3", fn)
        async with sem:
            for attempt in range(4):
                try:
                    if fn in unit.passages():
                        if not await unit.synth(asyncio.Semaphore(1), entry["text"], out):
                            raise RuntimeError("empty audio")
                        return
                    timed = bool(legacy_match or re.fullmatch(r"ep0[1-5]_passage\.mp3", fn))
                    audio = bytearray()
                    events = []
                    kwargs = {"boundary": "WordBoundary"} if timed else {}
                    async for chunk in communicate(entry["text"], **kwargs).stream():
                        if chunk["type"] == "audio":
                            audio.extend(chunk["data"])
                        elif chunk["type"] == "WordBoundary":
                            events.append([chunk["text"], round(chunk["offset"] / 1e7, 3),
                                           round((chunk["offset"] + chunk["duration"]) / 1e7, 3)])
                    if len(audio) <= 400 or (timed and not events):
                        raise RuntimeError("empty audio or missing timings")
                    out.write_bytes(audio)
                    record(out, entry["text"])
                    if legacy_match:
                        legacy[f"ep{int(legacy_match.group(1)):02d}"] = events
                        legacy_changed = True
                    return
                except Exception as e:
                    if attempt == 3:
                        failures.append((rel, str(e)))
                    else:
                        await asyncio.sleep(1 + attempt)

    if process_existing():
        unit_timings = unit.load_timings()
    todo = [(rel, entry) for rel, entry in load().items() if problem(ROOT / rel, entry)]
    await asyncio.gather(*(run(rel, entry) for rel, entry in todo))
    if unit.PENDING_TIMINGS:
        unit_timings.update(unit.PENDING_TIMINGS)
        unit.TIMINGS.write_text(unit.TIMINGS_PREFIX + json.dumps(dict(sorted(unit_timings.items())),
                                separators=(",", ":"), ensure_ascii=False) + ";\n", encoding="utf-8")
    if legacy_changed:
        legacy_path.write_text("/* Exact WordBoundary timestamps [word, startSec, endSec] generated by edge-tts. */\nwindow.ASR_TIMINGS = "
                               + json.dumps(legacy, separators=(",", ":")) + ";\n", encoding="utf-8")
    save()
    if failures:
        raise SystemExit(f"TTS generation failed: {failures}")
    print(f"TTS voice: {len(todo)} stale clips regenerated.")


if __name__ == "__main__":
    asyncio.run(regenerate_stale())
