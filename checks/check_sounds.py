#!/usr/bin/env python3
"""Check every Code Lab sound key and report its audio source.
Run: python3 checks/check_sounds.py [--quiet]
"""
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def source(src):
    if src.startswith("audio/sounds/"):
        return "IR-recorded"
    if src.startswith("audio/ph_"):
        return "TTS fallback"
    return "unknown"


def run(quiet=False):
    errors = []
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    assets = set(json.JSONDecoder().raw_decode(sw.split("const ASSETS = ", 1)[1])[0])
    index = (ROOT / "index.html").read_text(encoding="utf-8")
    if 'src="js/sound-map.js"' not in index:
        errors.append("index.html does not load js/sound-map.js")
    for script in ["js/lesson-engine.js", "js/spelling-games.js"]:
        if 'src="js/sound-map.js"' in index and index.index('src="js/sound-map.js"') > index.index(f'src="{script}"'):
            errors.append(f"js/sound-map.js must load before {script}")
    if "js/sound-map.js" not in assets:
        errors.append("Not precached: js/sound-map.js")

    # Execute the same resolver the browser uses.
    node = r"""
const fs = require('fs'), vm = require('vm');
const root = process.argv[1];
const ctx = { window: {} };
for (const f of ['js/sound-map.js', 'js/spelling-data.js'])
  vm.runInNewContext(fs.readFileSync(root + '/' + f, 'utf8'), ctx);
const sound = ctx.window.ASR_SOUND;
const defaults = {};
for (const k of Object.keys(sound.data.defaults)) defaults[k] = sound(k);
const words = [];
for (const u of ctx.window.ASR_SPELLING.units)
  for (const w of u.words)
    words.push({word:w.word, map:w.map, reviewed:sound.data.reviewed[w.word] === w.map.join('-'),
                files:w.map.map((g,i)=>sound(g,w,i))});
for (const [word, map] of Object.entries(sound.data.reviewed)) {
  if (!words.some(w=>w.word===word)) {
    const entry={word,map:map.split('-')};
    words.push({...entry,reviewed:true,files:entry.map.map((g,i)=>sound(g,entry,i))});
  }
}
process.stdout.write(JSON.stringify({defaults,words}));
"""
    result = json.loads(subprocess.check_output(["node", "-e", node, str(ROOT)], text=True))
    defaults = result["defaults"]

    def verify(label, src):
        kind = source(src)
        if kind == "unknown":
            errors.append(f"{label}: unknown sound source {src}")
        if not (ROOT / src).is_file():
            errors.append(f"{label}: missing file {src}")
        elif (ROOT / src).stat().st_size <= 400:
            errors.append(f"{label}: empty or invalid file {src}")
        if src not in assets:
            errors.append(f"{label}: not precached {src}")
        return kind

    for p in sorted((ROOT / "audio").glob("ph_*.mp3")):
        if p.stem[3:] not in defaults:
            errors.append(f"Sound key has no mapping: {p.stem[3:]}")
    for copied in sorted((ROOT / "audio/sounds").rglob("*.mp3")):
        rel = str(copied.relative_to(ROOT))
        if rel not in assets:
            errors.append(f"Not precached: {rel}")

    if not quiet:
        print("key\tsource\tfile")
    for k, src in sorted(defaults.items()):
        kind = verify(f"key {k}", src)
        if not quiet:
            print(f"{k}\t{kind}\t{src}")

    spec = importlib.util.spec_from_file_location("build_direct_audio", ROOT / "scripts/build-direct-audio.py")
    builder = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(builder)
    generated, _, _ = builder.collect()
    stored = json.loads((ROOT / "data/direct-audio.json").read_text(encoding="utf-8"))["lessons"]
    if generated != stored:
        errors.append("data/direct-audio.json is out of sync with js/sound-map.js")
    js = (ROOT / "js/direct-audio-data.js").read_text(encoding="utf-8")
    runtime = json.loads(js.split("window.ASR_DIRECT_AUDIO = ", 1)[1].strip().rstrip(";"))
    if runtime != stored:
        errors.append("js/direct-audio-data.js is out of sync with data/direct-audio.json")

    counts = {"IR-recorded": 0, "TTS fallback": 0}
    def count(kind):
        if kind in counts:
            counts[kind] += 1

    for lid, plan in stored.items():
        sounds = list(plan.get("sounds", []))
        sounds += [x for x in plan.get("caption", []) if x.startswith("audio/ph_") or x.startswith("audio/sounds/")]
        for src in dict.fromkeys(sounds):
            kind = verify(f"lesson {lid}", src)
            count(kind)
            if not quiet:
                print(f"lesson {lid}\t{kind}\t{src}")

    contextual = []
    for w in result["words"]:
        if not w["reviewed"]:
            errors.append(f"Spelling word needs a reviewed sound mapping: {w['word']} {w['map']}")
        for i, (g, src) in enumerate(zip(w["map"], w["files"])):
            if g not in defaults:
                errors.append(f"Spelling word {w['word']}: unmapped key {g}")
            kind = verify(f"{w['word']} box {i + 1} ({g})", src)
            count(kind)
            if src != defaults.get(g):
                contextual.append((f"{w['word']} box {i + 1}: {g}", kind, src))
    if not quiet:
        print("\nSpelling sounds that differ from the default key:")
        for label, kind, src in contextual:
            print(f"{label}\t{kind}\t{src}")

    ir = [k for k, v in sorted(defaults.items()) if source(v) == "IR-recorded"]
    tts = [k for k, v in sorted(defaults.items()) if source(v) == "TTS fallback"]
    print(f"Sound keys: {len(defaults)}; IR-recorded: {len(ir)}; TTS fallback: {len(tts)}")
    print("TTS fallback keys: " + ", ".join(tts))
    print(f"Uses in {len(stored)} direct lessons and {len(result['words'])} spelling maps: "
          f"{counts['IR-recorded']} IR-recorded, {counts['TTS fallback']} TTS fallback")
    if errors:
        for e in errors:
            print("FAIL", e)
        raise SystemExit(1)
    print("PASS sounds: every sound resolves to an existing, precached file.")

    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import check_audio_levels
    check_audio_levels.run()


if __name__ == "__main__":
    sys.dont_write_bytecode = True
    run("--quiet" in sys.argv)
