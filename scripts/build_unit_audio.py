#!/usr/bin/env python3
"""Generate missing audio clips for data/units/unit*.json using free edge-tts (en-US-AndrewNeural).
Run: python3 scripts/build_unit_audio.py
"""
import asyncio
import json
import re
import shutil
from pathlib import Path
import edge_tts

VOICE = "en-US-AndrewNeural"
ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "audio"
UNITS_DIR = ROOT / "data" / "units"


def norm(w: str) -> str:
    return re.sub(r"[^a-z]", "", str(w or "").lower())


def collect_jobs():
    jobs = {}
    for path in sorted(UNITS_DIR.glob("unit*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        u = data["unit"]
        for l in data.get("lessons", []):
            ln = l["lesson"]
            prefix = f"u{u}_{ln}"
            if l.get("hook"):
                jobs[f"{prefix}_hook.mp3"] = l["hook"]
            paras = (l.get("passage") or {}).get("paragraphs") or []
            if paras:
                jobs[f"{prefix}_passage.mp3"] = " ".join(paras)
            dict_sent = (l.get("dictation") or {}).get("sentence")
            if dict_sent:
                jobs[f"{prefix}_dict.mp3"] = dict_sent

            words = set()
            for w in l.get("word_list") or []:
                words.add(w["word"])
            for w in l.get("heart_words_new") or []:
                words.add(w["word"])
            for c in l.get("chains") or []:
                for s in c.get("steps") or []:
                    words.add(s)
            for w in (l.get("dictation") or {}).get("words") or []:
                words.add(w)
            games = l.get("games") or {}
            for it in games.get("hear_and_tap") or []:
                words.add(it["word"])
                for ch in it.get("choices") or []:
                    words.add(ch)
            for it in games.get("build") or []:
                words.add(it["word"])
            for it in games.get("picture_match") or []:
                words.add(it["word"])
            for it in (games.get("sort") or {}).get("items") or []:
                words.add(it["word"])
            for b in (l.get("teaching") or {}).get("beats") or []:
                for it in b.get("items") or []:
                    if it.get("word"):
                        words.add(it["word"])
                    if it.get("answer") and len(it["answer"]) > 1:
                        words.add(it["answer"])
                    for ch in it.get("choices") or []:
                        words.add(ch)
            for w in words:
                nw = norm(w)
                if nw:
                    spoken = "I." if nw == "i" else ("uh." if nw == "a" else nw + ".")
                    jobs[f"w_{nw}.mp3"] = spoken
    return jobs


async def synth(sem, text, out_path):
    async with sem:
        comm = edge_tts.Communicate(text, VOICE)
        await comm.save(str(out_path))
        return out_path.exists() and out_path.stat().st_size > 400


async def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    jobs = collect_jobs()
    reused = 0
    for fn in list(jobs.keys()):
        out = AUDIO_DIR / fn
        if out.exists() and out.stat().st_size > 400:
            continue
        if fn.startswith("w_"):
            alt = AUDIO_DIR / ("l1w_" + fn[2:])
            if alt.exists() and alt.stat().st_size > 400:
                shutil.copyfile(alt, out)
                reused += 1

    sem = asyncio.Semaphore(3)
    created = 0
    for round_num in range(1, 5):
        todo = [(fn, txt) for fn, txt in sorted(jobs.items())
                if not ((AUDIO_DIR / fn).exists() and (AUDIO_DIR / fn).stat().st_size > 400)]
        if not todo:
            break
        failed = []
        async def run_one(fn, txt):
            nonlocal created
            try:
                if await synth(sem, txt, AUDIO_DIR / fn):
                    created += 1
            except Exception as e:
                failed.append((fn, str(e)))
        for i in range(0, len(todo), 20):
            chunk = todo[i:i+20]
            await asyncio.gather(*(run_one(fn, txt) for fn, txt in chunk))
            if i + 20 < len(todo):
                await asyncio.sleep(0.8)
        print(f"Round {round_num}: todo={len(todo)}, failed={len(failed)}", flush=True)
        if failed:
            await asyncio.sleep(3.0)

    missing = [fn for fn in sorted(jobs.keys())
               if not ((AUDIO_DIR / fn).exists() and (AUDIO_DIR / fn).stat().st_size > 400)]
    if missing:
        raise RuntimeError(f"Still missing {len(missing)} clips: {missing[:10]}")
    print(f"Unit audio ready: {len(jobs)} total clips ({reused} reused from l1w_, {created} newly generated).")


if __name__ == "__main__":
    asyncio.run(main())
