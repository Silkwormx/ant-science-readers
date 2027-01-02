#!/usr/bin/env python3
"""Generate spelling game audio clips using free edge-tts (en-US-AndrewNeural).
Generates:
  - audio/w_<word>.mp3       for every unique word in spelling-games.json (skips existing)
  - audio/det_u<n>_<i>.mp3   for every corrected Spelling Detective ant-fact sentence
  - audio/ph_<grapheme>.mp3  for every unique grapheme/sound box in spelling-games.json
  - audio/dict_u<n>_<i>.mp3  for every dictation sentence (regenerated when text changes)
  - audio/prompt_spell.mp3   shared dictation carrier ("Spell this word.")
"""
import asyncio
import json
import os
import re
from pathlib import Path
import edge_tts

VOICE = "en-US-AndrewNeural"
ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "audio"
DATA_PATH = ROOT / "data" / "spelling-games.json"

# Best-effort spoken prompts for isolated graphemes via TTS.
# TTS frequently adds schwas or mispronounces isolated phonemes; see EAR_CHECK_NOTES.
PHONEME_PROMPTS = {
    "a": "ah, as in ant",
    "ai": "ay, as in rain",
    "air": "air, as in hair",
    "ar": "ar, as in car",
    "are": "air, as in care",
    "au": "aw, as in haul",
    "augh": "aw, as in caught",
    "aw": "aw, as in jaw",
    "ay": "ay, as in day",
    "b": "b, as in bat",
    "c": "k, as in cat",
    "ch": "ch, as in chin",
    "ck": "k, as in back",
    "d": "d, as in dig",
    "dge": "j, as in edge",
    "e": "eh, as in egg",
    "ea": "ee, as in leaf",
    "ear": "ear, as in hear",
    "ed": "ed, as in jumped",
    "ee": "ee, as in tree",
    "ei": "ay, as in vein",
    "eigh": "ay, as in eight",
    "er": "er, as in her",
    "es": "ez, as in boxes",
    "est": "est, as in fastest",
    "ew": "oo, as in chew",
    "ey": "ee, as in key",
    "f": "f, as in fast",
    "ff": "f, as in off",
    "g": "g, as in go",
    "gn": "n, as in gnaw",
    "h": "h, as in hill",
    "i": "ih, as in sit",
    "ie": "eye, as in pie",
    "igh": "eye, as in night",
    "ing": "ing, as in king",
    "ir": "er, as in bird",
    "j": "j, as in jam",
    "k": "k, as in kid",
    "kn": "n, as in know",
    "l": "l, as in leg",
    "ll": "l, as in hill",
    "ly": "lee, as in slowly",
    "m": "m, as in mud",
    "mb": "m, as in climb",
    "ment": "ment, as in movement",
    "n": "n, as in nest",
    "ng": "ng, as in ring",
    "nk": "nk, as in sink",
    "o": "ah, as in hot",
    "oa": "oh, as in boat",
    "oe": "oh, as in toe",
    "oi": "oy, as in oil",
    "oo": "oo, as in food",
    "or": "or, as in storm",
    "ou": "ow, as in out",
    "ough": "ough, as in tough",
    "ow": "oh, as in snow",
    "oy": "oy, as in boy",
    "p": "p, as in pass",
    "qu": "kw, as in queen",
    "r": "r, as in run",
    "s": "s, as in six",
    "sh": "sh, as in shark",
    "ss": "s, as in pass",
    "t": "t, as in tap",
    "tch": "ch, as in catch",
    "th": "th, as in thin",
    "tion": "shun, as in action",
    "ture": "cher, as in nature",
    "u": "uh, as in mud",
    "ue": "oo, as in blue",
    "ui": "oo, as in fruit",
    "ur": "er, as in turn",
    "v": "v, as in vast",
    "w": "w, as in wet",
    "wh": "w, as in when",
    "wr": "r, as in wrap",
    "x": "ks, as in six",
    "y": "y, as in yes",
}


def norm_word(w: str) -> str:
    return re.sub(r"[^a-z]", "", w.lower())


def fix_sentence(det: dict) -> str:
    s = det["sentence_with_errors"]
    for err in det["errors"]:
        s = re.sub(r"\b" + re.escape(err["wrong"]) + r"\b", err["right"], s, count=1)
    return s


async def synth(sem: asyncio.Semaphore, text: str, out_path: Path, rate: str = "-6%"):
    if out_path.exists() and out_path.stat().st_size > 400:
        return False
    spoken = text if text.endswith(('.', '!', '?')) else text + '.'
    async with sem:
        for attempt in range(5):
            try:
                use_rate = rate if attempt < 3 else "+0%"
                comm = edge_tts.Communicate(spoken, VOICE, rate=use_rate)
                data = bytearray()
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        data.extend(chunk["data"])
                if len(data) > 400:
                    out_path.write_bytes(data)
                    await asyncio.sleep(0.15)
                    return True
                raise RuntimeError("Empty audio stream")
            except Exception as e:
                if attempt == 4:
                    raise RuntimeError(f"Failed to synthesize {out_path.name} ({spoken!r}): {e}")
                await asyncio.sleep(2.0 * (attempt + 1))
    return False


async def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    words = set()
    graphemes = set()
    det_tasks = []

    for u in data["units"]:
        for w in u.get("words", []):
            words.add(w["word"])
            for g in w.get("map", []):
                graphemes.add(g)
        for c in u.get("choices", []):
            for it in c.get("items", []):
                words.add(it["word"])
        for di, det in enumerate(u.get("detective", [])):
            for err in det.get("errors", []):
                words.add(err["right"])
            det_tasks.append((f"det_u{u['n']}_{di}.mp3", fix_sentence(det)))

    dict_path = ROOT / "data" / "spelling-dictation-audio.json"
    recorded = json.loads(dict_path.read_text(encoding="utf-8")) if dict_path.exists() else {}
    dictation = {}
    for u in data["units"]:
        for i, d in enumerate(u.get("dictation", [])):
            fn = f"dict_u{u['n']}_{i}.mp3"
            dictation[fn] = d["sentence"]
            det_tasks.append((fn, d["sentence"]))
            if recorded.get(fn) != d["sentence"]:
                (AUDIO_DIR / fn).unlink(missing_ok=True)
    dict_path.write_text(json.dumps(dictation, indent=2, ensure_ascii=False) + "\n")

    pending = [("Spell this word.", AUDIO_DIR / "prompt_spell.mp3", "-6%")]
    for w in sorted(words):
        pending.append((w, AUDIO_DIR / f"w_{norm_word(w)}.mp3", "-6%"))
    for fname, sent in det_tasks:
        pending.append((sent, AUDIO_DIR / fname, "-4%"))
    for g in sorted(graphemes):
        prompt = PHONEME_PROMPTS.get(g, g)
        pending.append((prompt, AUDIO_DIR / f"ph_{g}.mp3", "-8%"))

    sem = asyncio.Semaphore(3)
    created = 0
    for round_num in range(1, 5):
        todo = [(t, p, r) for (t, p, r) in pending if not (p.exists() and p.stat().st_size > 400)]
        if not todo:
            break
        failed = []
        async def run_one(t, p, r):
            nonlocal created
            try:
                if await synth(sem, t, p, r):
                    created += 1
            except Exception as e:
                failed.append((t, p, r, str(e)))
        # Run in chunks of 25 with a brief pause between chunks
        for i in range(0, len(todo), 25):
            chunk = todo[i:i+25]
            await asyncio.gather(*(run_one(t, p, r) for (t, p, r) in chunk))
            if i + 25 < len(todo):
                await asyncio.sleep(1.0)
        print(f"Round {round_num}: todo={len(todo)}, failed={len(failed)}", flush=True)
        if failed:
            await asyncio.sleep(5.0)
    missing = [p.name for (_, p, _) in pending if not (p.exists() and p.stat().st_size > 400)]
    if missing:
        raise RuntimeError(f"Still missing {len(missing)} clips: {missing[:10]}")
    print(f"Audio ready: {len(pending)} total spelling clips verified, {created} newly generated.")


if __name__ == "__main__":
    asyncio.run(main())
