#!/usr/bin/env python3
"""Generate missing audio clips for data/units/unit*.json using free edge-tts.
Run: python3 scripts/build_unit_audio.py
"""
import asyncio
import functools
import hashlib
import json
import re
import shutil
from pathlib import Path

from tts_voice import communicate, copy_record, current, process_existing, record, save
ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "audio"
UNITS_DIR = ROOT / "data" / "units"


def norm(w: str) -> str:
    return re.sub(r"[^a-z]", "", str(w or "").lower())


def passage_key(w):
    s = str(w or "").lower()
    return norm(s) or re.sub(r"[^0-9]", "", s)


def hint_for(lesson, word):
    """Optional lesson.say_as changes only spoken audio, never displayed text."""
    key = passage_key(word)
    for original, hint in (lesson.get("say_as") or {}).items():
        if key and passage_key(original) == key:
            if not isinstance(hint, str) or not hint.strip():
                raise ValueError(f"Invalid say_as for {original!r} in lesson {lesson.get('id')}")
            return hint
    return None


def spoken_passage(lesson):
    original = " ".join((lesson.get("passage") or {}).get("paragraphs") or [])
    if not lesson.get("say_as"):
        return original

    def replace(match):
        token = match.group(0)
        hint = hint_for(lesson, token)
        if hint is None:
            return token
        parts = re.match(r"^(\W*)(.*?)(\W*)$", token, re.S)
        return parts.group(1) + hint + parts.group(3)

    return re.sub(r"\S+", replace, original)


def teaser_text(lesson):
    custom = lesson.get("teaser")
    if isinstance(custom, str) and custom.strip():
        return custom.strip()
    paras = (lesson.get("passage") or {}).get("paragraphs") or []
    text = " ".join(paras)
    m = re.search(r"[.?!](?=\s|$)", text)
    return (text[:m.end()] if m else text).strip()


def spoken_teaser(lesson):
    text = teaser_text(lesson)
    def replace(match):
        token = match.group(0)
        hint = hint_for(lesson, token)
        if hint is None:
            return token
        parts = re.match(r"^(\W*)(.*?)(\W*)$", token, re.S)
        return parts.group(1) + hint + parts.group(3)
    return re.sub(r"\S+", replace, text)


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
                jobs[f"{prefix}_passage.mp3"] = spoken_passage(l)
            teaser = teaser_text(l)
            if teaser:
                jobs[f"{prefix}_teaser.mp3"] = spoken_teaser(l)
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
            keyword = (l.get("teaching") or {}).get("keyword")
            if keyword:
                nw = norm(keyword)
                if nw:
                    jobs[f"w_{nw}.mp3"] = nw + "." if not any(c in keyword for c in ", ") else keyword + "."
            for para in paras:
                words.update(re.findall(r"[A-Za-z]+", para))
            for para in paras:
                words.update(w for w in (passage_key(t) for t in para.split()) if w.isdigit())
            for hw in l.get("heart_words_cumulative") or []:
                words.add(hw)
            for w in sorted(words):
                nw = passage_key(w) if isinstance(w, str) and w.isdigit() else norm(w)
                if nw:
                    spoken = "I." if nw == "i" else ("uh." if nw == "a" else nw + ".")
                    jobs[f"w_{nw}.mp3"] = spoken

    for path in sorted(UNITS_DIR.glob("unit*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        story = data.get("intro_story")
        if not story:
            continue
        u = data["unit"]
        for i, page_text in enumerate(story["pages"], 1):
            jobs[f"u{u}_intro_{i}_passage.mp3"] = page_text
        patterns = list(dict.fromkeys(f["pattern"].strip("-") for f in story["focus_words"]))
        sound = patterns[0] if len(patterns) == 1 else ", ".join(patterns[:-1]) + " or " + patterns[-1]
        custom = story["tap_check"].get("prompt")
        jobs[f"u{u}_intro_check.mp3"] = (custom.strip() if isinstance(custom, str) and custom.strip()
                                       else "Tap the words with " + sound + ".")
        for word in story["tap_check"]["targets"] + story["tap_check"]["distractors"]:
            nw = norm(word)
            if nw and f"w_{nw}.mp3" not in jobs:
                jobs[f"w_{nw}.mp3"] = nw + "."

    hints = {}
    for path in sorted(UNITS_DIR.glob("unit*.json")):
        for l in json.loads(path.read_text(encoding="utf-8")).get("lessons", []):
            for word in l.get("say_as") or {}:
                key = passage_key(word)
                hint = hint_for(l, word)
                if not key:
                    raise ValueError(f"Invalid say_as word {word!r} in lesson {l.get('id')}")
                fn = f"w_{key}.mp3"
                if fn in hints and hints[fn] != hint:
                    raise ValueError(f"Conflicting say_as hints for {word!r}: {hints[fn]!r} and {hint!r}")
                hints[fn] = hint
    jobs.update(hints)
    intro_path = ROOT / "data/intro.json"
    if intro_path.exists():
        intro = json.loads(intro_path.read_text(encoding="utf-8"))
        jobs["intro_headline.mp3"] = intro["headline"]
        for section in intro["sections"]:
            jobs[f"intro_{section['id']}.mp3"] = section["title"] + ". " + section["body"]
    return jobs


def hinted_words(jobs=None):
    result = set()
    for path in sorted(UNITS_DIR.glob("unit*.json")):
        for l in json.loads(path.read_text(encoding="utf-8")).get("lessons", []):
            for word in l.get("say_as") or {}:
                result.add(f"w_{passage_key(word)}.mp3")
    return result


MANIFEST = ROOT / "data" / "unit-audio-text.json"


TIMINGS = ROOT / "js" / "passage-timings-data.js"
TIMINGS_PREFIX = "/* Generated by scripts/build_unit_audio.py from edge-tts WordBoundary events.\n   words: [displayed word index, start seconds, end seconds, optional last index for a grouped boundary]. */\nwindow.ASR_PASSAGE_TIMINGS = "


def load_timings():
    if not TIMINGS.exists():
        return {}
    raw = TIMINGS.read_text(encoding="utf-8")
    return json.JSONDecoder().raw_decode(raw.split("window.ASR_PASSAGE_TIMINGS = ", 1)[1])[0]


def letters(text):
    return "".join(c.lower() for c in str(text) if c.isalnum())


@functools.lru_cache(maxsize=1)
def passages():
    result = {}
    for path in sorted(UNITS_DIR.glob("unit*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        for l in data.get("lessons", []):
            paras = (l.get("passage") or {}).get("paragraphs") or []
            if paras:
                result[f"u{data['unit']}_{l['lesson']}_passage.mp3"] = l
        for i, page_text in enumerate((data.get("intro_story") or {}).get("pages") or [], 1):
            result[f"u{data['unit']}_intro_{i}_passage.mp3"] = {"passage": {"paragraphs": [page_text]}}
    return result


def align_boundaries(tokens, events):
    """Map each actual WordBoundary event to the displayed word it speaks."""
    chars = []
    for i, token in enumerate(tokens):
        chars.extend([i] * len(letters(token)))
    spoken = "".join(letters(t) for t in tokens)
    cursor = 0
    words = []
    for event in events:
        text = letters(event["text"])
        if not text:
            continue
        if spoken[cursor:cursor + len(text)] != text:
            raise ValueError(f"WordBoundary {event['text']!r} does not match {spoken[cursor:cursor + len(text) + 12]!r}")
        indices = sorted(set(chars[cursor:cursor + len(text)]))
        i, last_i = indices[0], indices[-1]
        start = event["offset"] / 1e7
        end = (event["offset"] + event["duration"]) / 1e7
        if words and (words[-1][3] if len(words[-1]) > 3 else words[-1][0]) == i:
            words[-1][2] = end
            first = words[-1][0]
            if last_i != first:
                words[-1][3:] = [last_i]
        else:
            # A boundary covering several words highlights that whole group.
            words.append([i, start, end, last_i] if last_i != i else [i, start, end])
        cursor += len(text)
    expected = [i for i, t in enumerate(tokens) if letters(t)]
    covered = [i for w in words for i in range(w[0], (w[3] if len(w) > 3 else w[0]) + 1)]
    if covered != expected:
        raise ValueError("WordBoundary events do not cover every passage word")
    return words


async def synth(sem, text, out_path):
    async with sem:
        lesson = passages().get(out_path.name)
        comm = communicate(text, **({"boundary": "WordBoundary"} if lesson else {}))
        tmp = out_path.with_suffix(".tmp")
        try:
            if lesson:
                audio = bytearray()
                events = []
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        audio.extend(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        events.append(chunk)
                tokens = [
                    hint_for(lesson, w) or w
                    for para in lesson["passage"]["paragraphs"] for w in para.split() if passage_key(w)
                ]
                words = align_boundaries(tokens, events)
                tmp.write_bytes(audio)
            else:
                await comm.save(str(tmp))
            if tmp.exists() and tmp.stat().st_size > 400:
                tmp.replace(out_path)
                record(out_path, text)
                if lesson:
                    entry = {
                        "text": " ".join(lesson["passage"]["paragraphs"]),
                        "sha256": hashlib.sha256(out_path.read_bytes()).hexdigest(),
                        "words": words,
                    }
                    if text != entry["text"]:
                        entry["spoken"] = text
                    PENDING_TIMINGS[out_path.name] = entry
                return True
            return False
        finally:
            if tmp.exists():
                tmp.unlink()


PENDING_TIMINGS = {}


def sentence_clips(jobs):
    return {fn: txt for fn, txt in sorted(jobs.items()) if not fn.startswith("w_")}


async def main():
    process_existing()
    passages.cache_clear()
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    jobs = collect_jobs()
    previous = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    hints = hinted_words()
    tracked = set(sentence_clips(jobs)) | hints | {
        fn for fn in previous if fn.startswith("w_") and fn in jobs
    }
    stale = {fn for fn in tracked if previous.get(fn) != jobs[fn] and
             (not fn.startswith("w_") or fn in previous or fn in hints)}
    timings = load_timings()
    for fn, l in passages().items():
        entry = timings.get(fn) or {}
        out = AUDIO_DIR / fn
        if (entry.get("text") != " ".join(l["passage"]["paragraphs"]) or not entry.get("words")
                or entry.get("spoken", entry.get("text")) != spoken_passage(l)
                or not out.exists() or entry.get("sha256") != hashlib.sha256(out.read_bytes()).hexdigest()):
            stale.add(fn)
    reused = 0
    def ready(fn):
        out = AUDIO_DIR / fn
        return fn not in stale and current(out)

    def save_manifest():
        save()
        # Keep old entries for clips that still failed, so the next run retries.
        saved = dict(previous)
        for fn in sorted(tracked):
            if ready(fn):
                saved[fn] = jobs[fn]
        MANIFEST.write_text(json.dumps(dict(sorted(saved.items())), indent=2, ensure_ascii=False) + "\n")
        timings.update(PENDING_TIMINGS)
        TIMINGS.write_text(TIMINGS_PREFIX + json.dumps(dict(sorted(timings.items())), separators=(",", ":"), ensure_ascii=False) + ";\n", encoding="utf-8")

    for fn in list(jobs.keys()):
        out = AUDIO_DIR / fn
        if ready(fn):
            continue
        if fn.startswith("w_"):
            alt = AUDIO_DIR / ("l1w_" + fn[2:])
            if fn not in tracked and current(alt):
                shutil.copyfile(alt, out)
                copy_record(alt, out)
                reused += 1

    sem = asyncio.Semaphore(3)
    created = 0
    for round_num in range(1, 5):
        todo = [(fn, txt) for fn, txt in sorted(jobs.items())
                if not ready(fn)]
        if not todo:
            break
        failed = []
        async def run_one(fn, txt):
            nonlocal created
            try:
                if await synth(sem, txt, AUDIO_DIR / fn):
                    stale.discard(fn)
                    created += 1
            except Exception as e:
                failed.append((fn, str(e)))
        for i in range(0, len(todo), 20):
            chunk = todo[i:i+20]
            await asyncio.gather(*(run_one(fn, txt) for fn, txt in chunk))
            if i + 20 < len(todo):
                await asyncio.sleep(0.8)
        print(f"Round {round_num}: todo={len(todo)}, failed={len(failed)}", flush=True)
        for fn, error in failed:
            if "WordBoundary" in error or "Invalid say_as" in error:
                print(f"  {fn}: {error}", flush=True)
        if failed:
            await asyncio.sleep(3.0)

    save_manifest()

    missing = [fn for fn in sorted(jobs.keys()) if not ready(fn)]
    if missing:
        raise RuntimeError(f"Still missing {len(missing)} clips: {missing[:10]}")
    print(f"Unit audio ready: {len(jobs)} total clips ({reused} reused from l1w_, {created} newly generated).")


if __name__ == "__main__":
    asyncio.run(main())
