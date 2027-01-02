#!/usr/bin/env python3
import asyncio, json, os, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tts_voice import communicate, current, process_existing, record

AUDIO_DIR = str(Path(__file__).resolve().parents[1] / "audio")
TIMINGS_PATH = str(Path(__file__).resolve().parents[1] / "js/timings.js")
os.makedirs(AUDIO_DIR, exist_ok=True)

HOOKS = {
    "l2_hook": "A shark has no bones, and its skin is packed with tiny, sharp scales that feel like sandpaper. Today you will decode consonant digraphs: s h, c h, t h, and c k.",
    "l3_hook": "When a tornado warning goes out, knowing where to go can save your life. Today you will decode silent e words, where a silent e at the end makes the vowel say its name.",
    "l4_hook": "Right now, a fist-sized muscle inside your chest is pumping blood through your whole body without ever taking a break. Today you will decode r-controlled vowels: a r, e r, i r, o r, and u r.",
    "l5_hook": "Deep on the dark seafloor lives a hunter with three hearts, blue blood, and eight arms that can think on their own. Today you will decode vowel teams and split two-syllable words.",
}

PASSAGES = {
    "ep02": (
        "A shark is a fast fish with no bones at all. Its frame is soft, thick stuff that can bend and flex. "
        "Check its skin, and you will get a shock. Shark skin is not smooth like a wet rock. "
        "It is packed with sharp, tiny scales that point back toward its tail. "
        "Touch that skin from tail to chin, and it feels rough like sandpaper. "
        "Those tiny scales cut drag in the water, so the shark can rush and catch fish fast. "
        "A shark can shed old teeth when they chip or crack. "
        "Fresh, sharp teeth push up from rows in the back to take their spot."
    ),
    "ep03": (
        "A tornado can strike fast, so you need a safe plan before a storm hits. "
        "When a warning goes out, move inside at once. "
        "The best spot at home is a basement. "
        "If you have no basement, go to a small inside room on the lowest floor. "
        "Pick a close space with no glass, like a hall or a tub room. "
        "Stay out of wide rooms like a gym. Stay far from glass that can break. "
        "Do not hide in a shed, a tent, or a mobile home. Go to a strong home if you have time. "
        "If you are stuck in a car, get down low and hide your head, or step into a low ditch."
    ),
    "ep04": (
        "Your heart is a hard worker that never stops beating. "
        "This strong organ is the size of your fist. It sits right inside your chest. "
        "Each beat starts with a tiny spark inside the heart. "
        "That spark sets the rate and tells the heart when to pump. "
        "Each beat pushes blood out through a vast network of tubes. "
        "Those tubes reach your head, your arms, and your legs. "
        "Blood brings fresh air and fuel to each part of your body. "
        "Then it brings waste gas back to your lungs. "
        "Small gates shut firm inside the heart after each beat. "
        "That sharp snap makes the lub-dub sound you hear."
    ),
    "ep05": (
        "Deep on the dark seafloor lives a strange hunter with three hearts and blue blood. "
        "An octopus has no bones at all. "
        "Its soft body can squeeze into a tiny glass bottle or a thin rock crack to stay hidden. "
        "It has eight long arms. Each arm has a small nerve pack that acts like its own brain. "
        "An arm can taste, touch, and reach for food on its own. "
        "At the same time, the main brain guides the hunt. "
        "To catch a meal, it can creep up on a shrimp and tap one side. "
        "The shrimp leaps away and lands right in the waiting arms."
    ),
}

PASSAGE_FILES = {
    "ep02": "l2_passage",
    "ep03": "l3_passage",
    "ep04": "l4_passage",
    "ep05": "l5_passage",
}

CHAINS = {
    "l2_chain_1": "Start with ship. Change s h to c h to make chip.",
    "l2_chain_2": "Now you have chip. Change p to n to make chin.",
    "l2_chain_3": "Now you have chin. Change c h to t h to make thin.",
    "l2_chain_4": "Now you have thin. Change n to c k to make thick.",

    "l3_chain_1": "Start with hid. Add silent e to make hide.",
    "l3_chain_2": "Now you have hide. Change h to w to make wide.",
    "l3_chain_3": "Now you have wide. Change w to s to make side.",
    "l3_chain_4": "Now you have side. Change d to t to make site.",

    "l4_chain_1": "Start with far. Add m at the end to make farm.",
    "l4_chain_2": "Now you have farm. Change a r to i r to make firm.",
    "l4_chain_3": "Now you have firm. Change i r to o r to make form.",
    "l4_chain_4": "Now you have form. Change m to k to make fork.",

    "l5_chain_1": "Start with eat. Add s at the start to make seat.",
    "l5_chain_2": "Now you have seat. Change s to m to make meat.",
    "l5_chain_3": "Now you have meat. Change t to l to make meal.",
    "l5_chain_4": "Now you have meal. Change m to s to make seal.",
}

SPELLS = {
    "l2_spell_fish": "fish. A shark is a fast fish. Spell fish.",
    "l2_spell_thick": "thick. Its frame is soft, thick stuff. Spell thick.",
    "l2_spell_check": "check. Check its skin for tiny scales. Spell check.",
    "l2_spell_shed": "shed. A shark can shed old teeth. Spell shed.",

    "l3_spell_safe": "safe. Make a safe plan before a storm hits. Spell safe.",
    "l3_spell_hide": "hide. Get down low and hide your head. Spell hide.",
    "l3_spell_home": "home. The best spot at home is a basement. Spell home.",
    "l3_spell_wide": "wide. Stay out of wide open rooms. Spell wide.",

    "l4_spell_hard": "hard. Your heart is a hard worker. Spell hard.",
    "l4_spell_part": "part. Blood brings air to each part of you. Spell part.",
    "l4_spell_spark": "spark. Each beat starts with a tiny spark. Spell spark.",
    "l4_spell_firm": "firm. Small gates shut firm inside the heart. Spell firm.",

    "l5_spell_deep": "deep. It lives deep on the dark seafloor. Spell deep.",
    "l5_spell_meal": "meal. It creeps up to catch a meal. Spell meal.",
    "l5_spell_brain": "brain. The main brain guides the hunt. Spell brain.",
    "l5_spell_food": "food. An arm can reach for food on its own. Spell food.",
}

EXTRA_WORDS = [
    # L2 map/chain/syll/power/check
    "fish", "thick", "check", "shock", "chin", "shed", "ship", "chip", "thin",
    "shark", "teeth", "wa", "ter", "ti", "ny", "water", "tiny", "chick", "shop",
    # L3 map/chain/syll/power/check
    "safe", "hide", "home", "wide", "close", "strike", "hid", "side", "site",
    "tornado", "warning", "in", "side", "base", "ment", "inside", "basement",
    "save", "same", "slide", "make", "take", "place", "space", "line",
    # L4 map/chain/syll/power/check
    "hard", "part", "spark", "sharp", "firm", "work", "far", "farm", "form", "fork",
    "heart", "blood", "or", "gan", "net", "work", "organ", "network", "start", "dark", "card", "short",
    # L5 map/chain/syll/power/check
    "deep", "sea", "meal", "brain", "food", "creep", "eat", "seat", "meat", "seal",
    "octopus", "eight", "floor", "hid", "den", "seafloor", "hidden", "rain", "train", "trail", "tail", "leap", "reach", "three", "blue",
    # Games extra words (all Unit 1 patterns)
    "ant", "jam", "fast", "stop", "pack", "track", "trap", "trick", "path", "rush", "catch", "crash", "fresh", "shed", "shell", "snap", "plan", "spin", "step", "spot", "best", "chest", "fist", "vest", "rest", "west", "test", "belt", "melt", "felt", "lamp", "camp", "damp", "ramp", "hand", "land", "sand", "band", "stand",
    "made", "mad", "cap", "cape", "tap", "tape", "bit", "bite", "kit", "kite", "not", "note", "hop", "hope", "cut", "cute", "tub", "tube", "frame", "scale", "gate", "rate", "waste",
    "car", "bar", "jar", "star", "bark", "park", "mark", "arm", "harm", "bird", "dirt", "first", "shirt", "storm", "horn", "born", "corn", "burn", "turn", "hurt", "burst",
    "keep", "speed", "sleep", "feel", "green", "tree", "heat", "beat", "clean", "team", "boat", "coat", "goat", "road", "float", "wait", "main", "pain", "day", "stay", "play", "way", "cool", "pool", "tool", "room", "smooth", "moon", "soon",
]

# Collect all unique normalized words from passages + extras
words = set()
for text in PASSAGES.values():
    for tok in re.findall(r"[A-Za-z'-]+", text):
        w = re.sub(r"[^a-z]", "", tok.lower())
        if w:
            words.add(w)
for w in EXTRA_WORDS:
    nw = re.sub(r"[^a-z]", "", w.lower())
    if nw:
        words.add(nw)

sem = asyncio.Semaphore(4)

async def gen_clip(text, out_path, capture_timings=False):
    if not capture_timings and current(out_path):
        return None
    async with sem:
        for attempt in range(3):
            try:
                kwargs = {"boundary": "WordBoundary"} if capture_timings else {}
                comm = communicate(text, **kwargs)
                timings = []
                audio = bytearray()
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        audio.extend(chunk["data"])
                    elif capture_timings and chunk["type"] == "WordBoundary":
                        st = round(chunk["offset"] / 1e7, 3)
                        en = round((chunk["offset"] + chunk["duration"]) / 1e7, 3)
                        timings.append([chunk["text"], st, en])
                if len(audio) <= 400 or (capture_timings and not timings):
                    raise RuntimeError("empty audio or missing timings")
                Path(out_path).write_bytes(audio)
                record(out_path, text)
                return timings if capture_timings else None
            except Exception as e:
                if attempt == 2:
                    raise RuntimeError(f"FAILED: {out_path} {text}: {e}") from e
                await asyncio.sleep(1.2 * (attempt + 1))

async def main():
    process_existing()
    tasks = []
    # Hooks, chains, spells
    for key, txt in {**HOOKS, **CHAINS, **SPELLS}.items():
        tasks.append(gen_clip(txt, os.path.join(AUDIO_DIR, f"{key}.mp3")))
    # Single words
    for w in sorted(words):
        # Spoken clearly; add period so the voice doesn't clip short words
        tasks.append(gen_clip(w + ".", os.path.join(AUDIO_DIR, f"w_{w}.mp3")))

    await asyncio.gather(*tasks)
    print(f"Generated {len(tasks)} non-passage clips (words={len(words)})")

    # Passages + timings
    with open(TIMINGS_PATH, "r", encoding="utf-8") as f:
        raw = f.read()
    m = re.search(r"window\.ASR_TIMINGS\s*=\s*(\{.*\});", raw, re.S)
    existing = json.loads(m.group(1)) if m else {}

    p_tasks = []
    p_keys = list(PASSAGES.keys())
    for k in p_keys:
        out_p = os.path.join(AUDIO_DIR, f"{PASSAGE_FILES[k]}.mp3")
        p_tasks.append(gen_clip(PASSAGES[k], out_p, capture_timings=True))
    p_res = await asyncio.gather(*p_tasks)
    for k, t in zip(p_keys, p_res):
        existing[k] = t
        print(f"Timing {k}: {len(t)} words")

    out_js = "/* Exact WordBoundary timestamps [word, startSec, endSec] generated by edge-tts. */\nwindow.ASR_TIMINGS = " + json.dumps(existing, separators=(",", ":")) + ";\n"
    with open(TIMINGS_PATH, "w", encoding="utf-8") as f:
        f.write(out_js)
    print("Wrote updated js/timings.js")

asyncio.run(main())
