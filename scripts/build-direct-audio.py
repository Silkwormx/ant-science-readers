#!/usr/bin/env python3
"""Generate Direct Instruction audio. Isolated sounds reuse existing audio/ph_*.mp3 clips.
Run: python3 scripts/build-direct-audio.py [--check]
"""
import asyncio
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VOICE = "en-US-AndrewNeural"
MANIFEST = ROOT / "data/direct-audio.json"
JS = ROOT / "js/direct-audio-data.js"


def norm(w):
    return re.sub(r"[^a-z]", "", str(w or "").lower())


def available():
    return {p.stem[3:] for p in (ROOT / "audio").glob("ph_*.mp3")}


# Existing clips that better match a spelling with another sound in this lesson.
CONTEXT = {
    "13.1": {"oo": None},  # The existing ph_oo clip is the long oo in "food".
    "14.2": {"ea": "e"},
    "15.3": {"ow": "ou"},
    "17.1": {"c": "s"},
    "17.2": {"g": "j"},
}
PHONEME_ALIAS = {"shun": "tion", "cher": "ture"}
NO_ISOLATED_SOUND = {"5.1", "5.2", "7.1", "7.2", "7.3", "8.3", "20.1", "20.2", "20.3"}


def sound_plan(scope, lesson):
    d = lesson["direct"]
    clips = available()
    teams = list(dict.fromkeys(b["team"] for b in d["build"]))
    focus = list(scope.get("focus") or [])
    unit = lesson["unit"]
    display = teams
    if unit == 4:
        display = focus
    elif unit == 5:
        display = [f for f in focus if any(
            b["word"].endswith("e") and f[0] == b["word"][-3] for b in d["build"])]
    elif lesson["id"] in {"7.1", "7.2", "20.1"}:
        # Show the split pattern of the keyword rather than every word part.
        first = next((b for b in d["build"] if b["word"] == d["keyword"]), d["build"][0])
        display = ["-".join(x for x in [first["pre"], first["team"], first["post"]] if x)]
    if lesson["id"] in NO_ISOLATED_SOUND:
        return display, []

    if unit == 2:
        # No blend clip exists. Play the component sounds of the blend in the keyword.
        first = next((b for b in d["build"] if b["word"] == d["keyword"]), d["build"][0])
        return display, [c for c in norm(first["team"]) if c in clips]

    result = []
    for t in display:
        key = norm(t)
        if unit == 4:
            key = norm(scope["skill"])
        key = CONTEXT.get(lesson["id"], {}).get(key, key)
        if key and key in clips and key not in result:
            result.append(key)
    return display, result


def collect():
    scope = json.loads((ROOT / "data/scope-and-sequence.json").read_text())
    scoped = {l["id"]: l for u in scope["units"] for l in u["lessons"]}
    topics = json.loads((ROOT / "data/topics.json").read_text())["topics"]
    art = {}
    for topic in topics:
        for lid, cfg in (topic.get("lessonArt") or {}).items():
            if cfg.get("hook"):
                art[lid] = cfg["hook"]
    clips = available()
    plans, jobs, words = {}, {}, {}
    for p in sorted((ROOT / "data/units").glob("unit*.json")):
        for l in json.loads(p.read_text())["lessons"]:
            d = l.get("direct")
            if not d:
                continue
            display, sounds = sound_plan(scoped[l["id"]], l)
            prefix = f"u{l['unit']}_{l['lesson']}_direct"
            parts = re.split(r"(/[^/]+/)", d["caption"])
            sequence = []
            for i, part in enumerate(parts):
                if re.fullmatch(r"/[^/]+/", part):
                    ph = part[1:-1].lower()
                    key = CONTEXT.get(l["id"], {}).get(ph, PHONEME_ALIAS.get(ph, ph))
                    if key and key in clips:
                        sequence.append(f"audio/ph_{key}.mp3")
                    else:
                        FLAGS.append([l["id"], part])
                    continue
                text = part.strip(" ,;:.")
                if not re.search(r"[A-Za-z]", text):
                    continue
                fn = f"{prefix}_{i}.mp3" if len(parts) > 1 else f"{prefix}.mp3"
                jobs[fn] = text + "."
                sequence.append("audio/" + fn)

            plans[l["id"]] = {
                "image": art.get(l["id"]),
                "display": display,
                "sounds": [f"audio/ph_{c}.mp3" for c in dict.fromkeys(sounds)],
                "caption": sequence,
            }
            ws = [d["keyword"], *d["examples"], *[b["word"] for b in d["build"]]]
            for c in d["checks"]:
                ws.extend([c["answer"], *c["choices"]])
            for w in ws:
                n = norm(w)
                if n:
                    spoken = "I." if n == "i" else ("uh." if n == "a" else n + ".")
                    words[f"w_{n}.mp3"] = (l.get("say_as") or {}).get(w, spoken)
    return plans, jobs, words


FLAGS = []


async def main():
    plans, jobs, words = collect()
    previous = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    old = previous.get("text", {})
    pending = dict(words)
    pending.update(jobs)
    missing = [
        (fn, text) for fn, text in sorted(pending.items())
        if not (ROOT / "audio" / fn).exists() or
        (fn in jobs and old.get(fn) != text)
    ]
    if "--check" in sys.argv:
        if missing:
            raise SystemExit(f"Missing or stale direct audio: {[f for f, _ in missing]}")
        if previous.get("lessons") != plans or not JS.exists():
            raise SystemExit("Direct audio data is out of sync")
        print(f"OK: direct audio for {len(plans)} lessons.")
        return
    import edge_tts
    sem = asyncio.Semaphore(4)
    failures = []

    async def run(fn, text):
        async with sem:
            out = ROOT / "audio" / fn
            tmp = out.with_suffix(".tmp")
            for attempt in range(4):
                try:
                    await edge_tts.Communicate(text, VOICE).save(str(tmp))
                    if tmp.stat().st_size <= 400:
                        raise RuntimeError("empty audio")
                    tmp.replace(out)
                    return
                except Exception as e:
                    if tmp.exists():
                        tmp.unlink()
                    if attempt == 3:
                        failures.append((fn, str(e)))
                    else:
                        await asyncio.sleep(1 + attempt)

    await asyncio.gather(*(run(fn, text) for fn, text in missing))
    if failures:
        raise SystemExit(f"Audio generation failed: {failures}")
    data = {"lessons": plans, "text": dict(sorted(jobs.items()))}
    MANIFEST.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    JS.write_text("/* Generated by scripts/build-direct-audio.py. */\nwindow.ASR_DIRECT_AUDIO = " +
                  json.dumps(plans, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"Direct audio ready: {len(plans)} lessons, {len(missing)} clips generated.")
    if FLAGS:
        print("No existing clip for caption sounds:", FLAGS)


if __name__ == "__main__":
    asyncio.run(main())
