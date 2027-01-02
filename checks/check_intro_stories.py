#!/usr/bin/env python3
"""Check unit intro stories and lesson-only tap-to-hear words.
Run: python3 checks/check_intro_stories.py [--data-only] [--device phone|desktop] [--screenshots DIR]
"""
import argparse
import functools
import hashlib
import http.server
import json
import re
import shutil
import sys
import threading
from pathlib import Path

sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "checks"))
sys.path.insert(0, str(ROOT / "scripts"))

COMPOUNDS = {
    "inside": ("in", "side"), "eyeball": ("eye", "ball"), "cannot": ("can", "not"),
    "blindspot": ("blind", "spot"), "anthill": ("ant", "hill"), "into": ("in", "to"),
}


def norm(w):
    return re.sub(r"[^a-z]", "", str(w).lower())


def tokens(text):
    return re.findall(r"[a-z]+(?:'[a-z]+)?", text.lower())


def contains(word, pattern):
    w, p = word.lower(), pattern.lower().strip()
    if p == "compound":
        parts = COMPOUNDS.get(w)
        return bool(parts and "".join(parts) == w)
    if p == "double":
        return bool(re.search(r"([b-df-hj-np-tv-z])\1", w))
    if p.startswith("short "):
        return p[6:] in w
    if "_" in p:
        a, b = p.split("_", 1)
        return bool(re.search(re.escape(a) + r".+" + re.escape(b), w))
    if p.startswith("-"):
        return w.endswith(p[1:])
    if p.endswith("-"):
        return w.startswith(p[:-1])
    return p in w


def units():
    return [json.loads(p.read_text(encoding="utf-8")) for p in sorted((ROOT / "data/units").glob("unit*.json"))]


def check_data():
    import build_unit_audio as build
    from tts_voice import TTS_VOICE
    timings = build.load_timings()
    voice = json.loads((ROOT / "data/tts-voice.json").read_text())
    audio_text = json.loads((ROOT / "data/unit-audio-text.json").read_text())
    assets = set(json.JSONDecoder().raw_decode((ROOT / "sw.js").read_text().split("const ASSETS = ", 1)[1])[0])
    us = units()
    assert len(us) == 22
    pages = 0
    errors = []

    def clip(fn):
        path = ROOT / "audio" / fn
        if not path.is_file():
            errors.append(f"Missing audio: {fn}")
            return None
        if "audio/" + fn not in assets:
            errors.append(f"Not precached: {fn}")
        return path

    for u in us:
        n = u["unit"]
        s = u.get("intro_story")
        assert s, f"Unit {n} has no intro story"
        text = " ".join(s["pages"])
        words = set(tokens(text))
        patterns = list(dict.fromkeys(f["pattern"] for f in s["focus_words"]))
        for f in s["focus_words"]:
            if f["word"].lower() not in words:
                errors.append(f"Unit {n}: focus word {f['word']!r} is not in the story")
            if not contains(f["word"], f["pattern"]):
                errors.append(f"Unit {n}: {f['word']!r} does not contain {f['pattern']!r}")
        check = s["tap_check"]
        for w in check["targets"]:
            if not any(contains(w, p) for p in patterns):
                errors.append(f"Unit {n}: target {w!r} has none of {patterns}")
        for w in check["distractors"]:
            found = [p for p in patterns if contains(w, p)]
            if found:
                errors.append(f"Unit {n}: distractor {w!r} contains {found}")
        for w in check["targets"] + check["distractors"]:
            clip(f"w_{norm(w)}.mp3")
        check_clip = clip(f"u{n}_intro_check.mp3")
        custom = check.get("prompt")
        if custom and check_clip:
            if audio_text.get(f"u{n}_intro_check.mp3") != custom.strip():
                errors.append(f"Stale word-check audio: Unit {n}")
        for i, page_text in enumerate(s["pages"], 1):
            pages += 1
            fn = f"u{n}_intro_{i}_passage.mp3"
            path = clip(fn)
            if not path:
                continue
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            t = timings.get(fn) or {}
            if t.get("text") != page_text or t.get("sha256") != digest or not t.get("words"):
                errors.append(f"Missing or stale timings: {fn}")
                continue
            ts = [w for w in page_text.split() if build.passage_key(w)]
            covered = [j for entry in t["words"] for j in range(entry[0], (entry[3] if len(entry) > 3 else entry[0]) + 1)]
            if covered != [j for j, w in enumerate(ts) if build.letters(w)]:
                errors.append(f"Timings do not cover every word: {fn}")
            meta = voice.get("audio/" + fn) or {}
            if meta.get("sha256") != digest or meta.get("text") != page_text or any(meta.get(k) != v for k, v in TTS_VOICE.items()):
                errors.append(f"Wrong voice or audio metadata: {fn}")
            if audio_text.get(fn) != page_text:
                errors.append(f"Stale audio text: {fn}")
        for src in s["sources"]:
            assert src.get("url") and src.get("source_name") and src.get("checked"), (n, src)

    previous = set()
    regular = set()
    tap_count = 0
    for u in us:
        for l in u["lessons"]:
            taps = {norm(h["word"]) for h in l.get("heart_words_new", []) if h.get("tap_to_hear")}
            passage = {norm(w) for p in l["passage"]["paragraphs"] for w in p.split()}
            assert len(taps & passage) <= 3, (l["id"], "more than three tap words in passage", taps)
            for w in taps:
                tap_count += 1
                clip(f"w_{w}.mp3")
            leaked = (previous - regular - taps) & {norm(w) for w in l.get("heart_words_cumulative", [])}
            assert not leaked, (l["id"], "lesson-only words carried into later lesson", leaked)
            previous |= taps
            regular |= {norm(h["word"]) for h in l.get("heart_words_new", []) if not h.get("tap_to_hear")}
    assert not errors, "\n".join(errors)
    print(f"PASS intro data: 22 stories, {pages} pages with audio and timings; {tap_count} lesson-only tap words.", flush=True)


def finish_intro(page, lesson, layout=None, device=""):
    """Pass through a unit's first-time intro in the full lesson playthrough."""
    from check_roadmap import layout as default_layout
    layout = layout or default_layout
    n = int(lesson["unit"])
    story = json.loads((ROOT / f"data/units/unit{n:02d}.json").read_text())["intro_story"]
    intro = page.locator(".intro-story")
    expect(intro).to_be_visible()
    expect(intro).to_have_attribute("data-unit", str(n))
    for i, text in enumerate(story["pages"]):
        expect(intro).to_have_attribute("data-intro-page", str(i))
        expect(page.locator('[data-testid="intro-story-text"]')).to_have_text(text)
        layout(page, f"{device} Unit {n} intro page {i+1}")
        page.locator('[data-action="intro-next"]').click()
    expect(page.locator(".intro-check-grid")).to_be_visible()
    for w in (story["tap_check"]["distractors"][0], story["tap_check"]["targets"][0]):
        tile = page.locator(f'.intro-check-word[data-intro-word="{w}"]')
        tile.click()
        expect(tile).to_have_attribute("aria-pressed", "true")
    if story["tap_check"].get("prompt"):
        expect(page.locator(".intro-check-title")).to_have_text(story["tap_check"]["prompt"])
    layout(page, f"{device} Unit {n} intro word check")
    page.locator('[data-action="intro-next"]').click()
    expect(intro).to_have_count(0)
    expect(page.locator(".lesson-head-card .stop-progress-label")).to_have_text("Step 1 of 10")
    expect(page.locator(".lesson-head-card h1")).to_have_text(lesson["title"])
    assert page.evaluate("n => ASR_INTRO_STORY.seen(n)", n)


def continue_if_intro(page):
    """Move through an intro in checks focused on the lesson that follows it."""
    if not page.locator(".intro-story").count():
        return
    for _ in range(20):
        if not page.locator(".intro-story").count():
            break
        page.locator('[data-action="intro-next"]').click()
        page.wait_for_timeout(20)
    expect(page.locator(".intro-story")).to_have_count(0)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(args):
    check_data()
    if args.data_only:
        return
    from check_fit import MEASURE, OVERFLOW
    from check_roadmap import AUDIO_MONITOR
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/"
    failures = []
    views = 0
    out = Path(args.screenshots) if args.screenshots else None
    if out:
        out.mkdir(parents=True, exist_ok=True)
    try:
        with sync_playwright() as p:
            chrome = shutil.which("google-chrome") or shutil.which("chromium")
            browser = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
            devices = [("phone", 390, 844), ("desktop", 1366, 768)]
            for device, width, height in devices:
                if args.device and args.device != device:
                    continue
                ctx = browser.new_context(viewport={"width": width, "height": height},
                                          is_mobile=device == "phone", has_touch=device == "phone",
                                          reduced_motion="reduce", service_workers="block")
                ctx.add_init_script(AUDIO_MONITOR)
                page = ctx.new_page()
                page.set_default_timeout(10000)
                page.on("pageerror", lambda e, d=device: failures.append(f"{d} page error: {e}"))
                page.on("console", lambda m, d=device: failures.append(f"{d} console: {m.text}") if m.type == "error" else None)
                page.goto(base + "#/home", wait_until="networkidle")

                def settle():
                    page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")

                def go(route):
                    teacher = page.evaluate("() => !!window.__teacher")
                    current_teacher = page.evaluate("() => ASR_NAV.isTeacherMode()")
                    page.evaluate("t => localStorage.setItem('codelab_teacher_mode', t ? '1' : '0')", teacher)
                    if current_teacher != teacher:
                        page.evaluate("t => ASR_NAV.setTeacherMode(t)", teacher)
                    if page.evaluate("location.hash") == route:
                        interim = "#/about"
                        page.evaluate("""async r => {
                          await new Promise(done => {addEventListener('hashchange', done, {once:true}); location.hash=r;});
                        }""", interim)
                    page.evaluate("""async r => {
                      await new Promise(done => {addEventListener('hashchange', done, {once:true}); location.hash=r;});
                    }""", route)
                    settle()

                def measure(name, strict=True):
                    nonlocal views
                    settle()
                    d = page.evaluate(MEASURE)
                    from art_prompt_checks import ART_PROMPTS
                    errors = list(d["errors"]) + page.evaluate(OVERFLOW, width) + page.evaluate(ART_PROMPTS)
                    if strict:
                        if page.locator(".fit-stage").count() and d["fit"]["pages"] != 1:
                            errors.append(f"intro needs {d['fit']['pages']} screens")
                        info = page.evaluate("""() => {
                          const visible=e=>e.getClientRects().length && getComputedStyle(e).visibility!=='hidden' && !e.hidden &&
                            e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
                          const v=document.querySelector('.fit-viewport').getBoundingClientRect();
                          const clipped=[...document.querySelectorAll('.intro-story-body *')].filter(e=>{
                            if(!visible(e))return false;
                            const r=e.getBoundingClientRect();
                            return r.height && (r.top<v.top-1 || r.bottom>v.bottom+1);
                          }).map(e=>e.className || e.tagName);
                          return {
                            exits:[...document.querySelectorAll('[data-action="exit-lesson"]')].filter(visible).length,
                            progress:[...document.querySelectorAll('.stop-progress')].filter(visible).length,
                            speakers:[...document.querySelectorAll('.lesson-direction .speaker-btn')].filter(visible).length,
                            footer:[...document.querySelectorAll('.lesson-footer button')].filter(visible).length,
                            clipped
                          };
                        }""")
                        for k in ("exits", "progress", "speakers", "footer"):
                            if info[k] != 1:
                                errors.append(f"expected one {k}, got {info[k]}")
                        if info["clipped"]:
                            errors.append(f"intro content outside viewport: {info['clipped'][:8]}")
                        if page.evaluate("document.documentElement.scrollHeight > innerHeight + 1"):
                            errors.append("page scrolls")
                    views += 1
                    for e in dict.fromkeys(errors):
                        failures.append(f"{device} {name}: {e}")

                def shot(name):
                    if out:
                        page.screenshot(path=str(out / f"{device}-{name}.png"))

                for u in units():
                    n = u["unit"]
                    s = u["intro_story"]
                    first = u["lessons"][0]
                    page.evaluate("""id => {
                      ASR.resetAll(); ASR_NAV.setTeacherMode(false);
                      for (const l of ASR_NAV.allScopeLessons()) {
                        if (l.id === id) break;
                        ASR_NAV.markLessonDone(l.id);
                        for (let i=0;i<10;i++) ASR_NAV.markStopDone(l.id,i);
                      }
                      ASR.markStarted(); ASR.save();
                    }""", first["id"])
                    go("#/home")
                    page.evaluate("window.__audioPlayed=[]")
                    go("#/lesson/" + first["id"])
                    expect(page.locator(".intro-story")).to_be_visible()
                    page.wait_for_timeout(80)
                    assert page.evaluate("""() => !ASR.Snd.playing && !(window.__audioPlayed||[]).some(s=>s.includes('audio/'))"""), (n, "autoplay on load")

                    for i, text in enumerate(s["pages"]):
                        expect(page.locator('[data-testid="intro-story-text"]')).to_have_text(text)
                        actual = page.locator(".intro-story-text").text_content()
                        assert actual == text, (n, i, actual, text)
                        focus = {f["word"].lower(): f["pattern"] for f in s["focus_words"]}
                        expected = [(t.lower().strip('.,!?;:"()'), focus[t.lower().strip('.,!?;:"()')])
                                    for t in text.split() if t.lower().strip('.,!?;:"()') in focus]
                        rendered = page.locator(".intro-focus").evaluate_all("""els=>els.map(e=>[
                          e.textContent.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,''),
                          e.dataset.pattern,[...e.querySelectorAll('.intro-pattern')].map(m=>m.textContent).join('')])""")
                        assert [(a, b) for a, b, c in rendered] == expected, (n, i, rendered, expected)
                        assert all(c for a, b, c in rendered), (n, rendered)
                        art = page.evaluate("""id => {
                          const t=ASR_NAV.getTopicForLesson(id);
                          const a=t && t.lessonArt && t.lessonArt[id];
                          return a ? (a.hook || a.passage || a.wow || null) : null;
                        }""", first["id"])
                        if n == 1:
                            assert art == "img/hero-scent.jpg"
                        figure = page.locator(".intro-story-art")
                        if art:
                            expect(figure.locator("img")).to_have_attribute("src", art)
                            page.wait_for_function("""() => {
                              const im=document.querySelector('.intro-story-art img');
                              return im && im.complete && im.naturalWidth > 0;
                            }""")
                        else:
                            expect(figure.locator(".home-planned-label")).to_have_text("Planned image")
                        assert s["wow_image_subject"] not in page.locator("body").text_content()
                        measure(f"Unit {n} story page {i+1}")
                        if n == 1 or (n == 14 and i == 0):
                            shot(f"unit-{n}-intro-{i+1}")
                        if n == 1 and i == 0:
                            page.evaluate("window.__audioPlayed=[]")
                            page.locator('[data-action="intro-play"]').click()
                            page.wait_for_function("() => (window.__audioPlayed||[]).some(s=>s.endsWith('/audio/u1_intro_1_passage.mp3'))")
                            page.wait_for_function("() => !!document.querySelector('.intro-word.is-reading')")
                        page.locator('[data-action="intro-next"]').click()
                        if n == 1 and i == 0:
                            page.wait_for_function("() => (window.__audioPlayed||[]).some(s=>s.endsWith('/audio/u1_intro_2_passage.mp3'))")
                            page.locator('[data-action="intro-play"]').click()

                    expected_prompt = s["tap_check"].get("prompt") or page.evaluate(
                        "s => 'Tap the words with ' + ASR_INTRO_STORY.soundFor(s)", s)
                    expect(page.locator(".lesson-direction h1.intro-check-title")).to_have_text(expected_prompt)
                    expect(page.locator(".intro-check-title")).to_have_count(1)
                    assert "Tap each word that fits" not in page.locator("#app").inner_text()
                    choices = page.locator(".intro-check-word").evaluate_all("els=>els.map(e=>e.dataset.introWord)")
                    assert sorted(choices) == sorted(s["tap_check"]["targets"] + s["tap_check"]["distractors"]), (n, choices)
                    measure(f"Unit {n} word check")
                    if n == 1:
                        shot("unit-1-intro-check")
                    before = page.evaluate("() => JSON.stringify([ASR.S().progress,ASR.S().stops])")
                    if n in (7, 20):
                        shot(f"unit-{n}-intro-check")

                    def tap_tile(w, expected):
                        tile = page.locator(f'.intro-check-word[data-intro-word="{w}"]')
                        page.evaluate("window.__audioPlayed=[]")
                        tile.click()
                        page.wait_for_function("f => (window.__audioPlayed||[]).some(s=>s.endsWith(f))",
                                               arg=f"/audio/w_{norm(w)}.mp3")
                        expect(tile).to_have_attribute("aria-pressed", "true" if expected else "false")

                    distractor = s["tap_check"]["distractors"][0]
                    target = s["tap_check"]["targets"][0]
                    tap_tile(distractor, True)
                    tap_tile(distractor, False)
                    tap_tile(target, True)
                    if n == 1:
                        tap_tile(target, False)
                        tap_tile(target, True)
                        page.evaluate("window.__audioPlayed=[]")
                        page.locator(".lesson-direction .speaker-btn").click()
                        page.wait_for_function("() => (window.__audioPlayed||[]).some(s=>s.endsWith('/audio/u1_intro_check.mp3'))")
                    expect(page.locator(".intro-story")).not_to_contain_text("Try another word")
                    measure(f"Unit {n} word check selection")
                    assert page.evaluate("() => JSON.stringify([ASR.S().progress,ASR.S().stops])") == before
                    page.locator('[data-action="intro-next"]').click()
                    expect(page.locator(".intro-story")).to_have_count(0)
                    expect(page.locator(".lesson-head-card .stop-progress-label")).to_have_text("Step 1 of 10")
                    expect(page.locator(".lesson-head-card h1")).to_have_text(first["title"])
                    go("#/lesson/" + first["id"])
                    expect(page.locator(".intro-story")).to_have_count(0)
                    expect(page.locator(".lesson-head-card .stop-progress-label")).to_have_text("Step 1 of 10")

                    # Replay from the unit row.
                    go("#/home")
                    if device == "phone":
                        page.locator("#lessons-toggle").click()
                        scope = page.locator(f"#dropdown-unit-{n}")
                        kind = "dropdown"
                    else:
                        scope = page.locator(f"#sidebar-unit-{n}")
                        kind = "sidebar"
                    if scope.is_hidden():
                        page.locator(f"#{kind}-unit-{n}-button").click()
                    scope.locator(f'[data-testid="{kind}-story"]').click()
                    expect(page.locator(".intro-story")).to_have_attribute("data-unit", str(n))
                    print(f"PASS {device}: Unit {n} intro, word check, Stop 1 and replay", flush=True)

                # Every lesson with tap-to-hear words, at every stop.
                for u in units():
                    for l in u["lessons"]:
                        taps = {norm(h["word"]): h for h in l.get("heart_words_new", []) if h.get("tap_to_hear")}
                        if not taps and l["id"] not in ("2.2",):
                            continue
                        page.evaluate("() => {window.__teacher=true;}")
                        for stop in range(10):
                            if stop != 7 and not any(
                                norm(w) in taps
                                for key in ("hook", "direct", "teaching", "games", "questions", "dictation", "chains")
                                for w in tokens(json.dumps(l.get(key) or "", ensure_ascii=False))
                            ):
                                continue
                            go(f"#/lesson/{l['id']}/{stop}")
                            check_taps = page.evaluate("""() => [...document.querySelectorAll('#app [data-tap-word]')].map(e=>({
                              word:e.dataset.tapWord, text:e.textContent, passage:e.classList.contains('passage-word'),
                              tricky:e.querySelectorAll('.hw-tricky').length, chip:e.classList.contains('tap-to-hear-chip'),
                              decoration:getComputedStyle(e.classList.contains('tap-to-hear-chip')?e.querySelector('.hw-word'):e).textDecorationStyle
                            }))""")
                            for item in check_taps:
                                assert norm(item["word"]) in taps, (device, l["id"], stop, "unexpected tap word", item)
                                hw = taps[norm(item["word"])]
                                tr = hw.get("tricky")
                                specific = isinstance(tr, list) and len(tr) == 2 and (tr[0] > 0 or tr[1] < len(hw["word"]))
                                assert bool(item["tricky"]) == specific, (l["id"], item)
                                assert item["decoration"] == "dotted", (l["id"], item)
                            if stop == 7:
                                clipped_words = page.evaluate("""() => {
                                  const bad = [];
                                  const v = document.querySelector('.fit-viewport');
                                  const original = ASR_FIT.state().page - 1;
                                  for (const e of document.querySelectorAll('.passage-word.tap-to-hear')) {
                                    ASR_FIT.refresh();
                                    ASR_FIT.reveal(e);
                                    const r = e.getBoundingClientRect(), box = v.getBoundingClientRect();
                                    const footer = document.querySelector('.fit-bottom').getBoundingClientRect();
                                    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                                    if (r.top < box.top - 1 || r.bottom > Math.min(box.bottom, footer.top) + 1 ||
                                        !hit || !(hit === e || e.contains(hit))) bad.push(e.textContent);
                                  }
                                  ASR_FIT.go(original);
                                  return bad;
                                }""")
                                assert not clipped_words, (l["id"], "passage words cut off", clipped_words)
                                texts = page.locator(".passage-word").all_text_contents()
                                marked = page.locator(".passage-word.tap-to-hear").all_text_contents()
                                assert [norm(t) for t in marked] == [norm(t) for t in texts if norm(t) in taps], (l["id"], marked)
                                if taps:
                                    for w in sorted(taps):
                                        loc = page.locator(f'.passage-word.tap-to-hear[data-tap-word="{taps[w]["word"]}"]')
                                        if not loc.count():
                                            loc = page.locator(f'.tap-to-hear-chip[data-tap-word="{taps[w]["word"]}"]')
                                        page.evaluate("() => {ASR_FIT.reveal([...document.querySelectorAll('#app [data-tap-word]')].find(e=>e.classList.contains('passage-word')) || document.querySelector('#app [data-tap-word]'));window.__audioPlayed=[];}")
                                        page.evaluate("e=>ASR_FIT.reveal(e)", loc.first.element_handle())
                                        loc.first.click()
                                        page.wait_for_function("f => (window.__audioPlayed||[]).some(s=>s.endsWith(f))", arg=f"/audio/w_{w}.mp3")
                                        expect(page.locator(".word-help-bar, .hw-chip").first).to_be_attached()
                                taught = page.evaluate("id => ASR_LESSON_ENGINE.taughtWords(ASR_LESSON_ENGINE.findUnitLesson(id).lesson)", l["id"])
                                for w, hw in taught.items():
                                    assert not hw.get("tap_to_hear"), (l["id"], w)
                                measure(f"lesson {l['id']} passage tap words", strict=False)
                                if l["id"] == "2.1":
                                    page.evaluate("() => ASR_FIT.reveal(document.querySelector('.passage-word.tap-to-hear'))")
                                    settle()
                                    shot("lesson-2.1-tap-to-hear")

                # Exercise text outside the passage.
                page.evaluate("() => {window.__teacher=true;}")
                found_exercise = False
                for u in units():
                    for l in u["lessons"]:
                        if found_exercise or not any(h.get("tap_to_hear") for h in l.get("heart_words_new", [])):
                            continue
                        for item in (l.get("games") or {}).get("read_and_choose") or []:
                            pass
                        if any(
                            set(tokens(str(q.get("q", "")))) & {norm(h["word"]) for h in l["heart_words_new"] if h.get("tap_to_hear")}
                            for q in (l.get("questions") or [])[:1]
                        ):
                            go(f"#/lesson/{l['id']}/8")
                            loc = page.locator('.q-text .tap-to-hear')
                            expect(loc.first).to_be_attached()
                            w = norm(loc.first.get_attribute("data-tap-word"))
                            page.evaluate("e=>ASR_FIT.reveal(e)", loc.first.element_handle())
                            page.evaluate("window.__audioPlayed=[]")
                            loc.first.click()
                            page.wait_for_function("f => (window.__audioPlayed||[]).some(s=>s.endsWith(f))", arg=f"/audio/w_{w}.mp3")
                            found_exercise = True
                assert found_exercise, "No exercise tap-to-hear word was checked"

                go("#/sources")
                hrefs = page.locator(".sources-list a").evaluate_all("els=>els.map(e=>e.getAttribute('href'))")
                for u in units():
                    for src in u["intro_story"]["sources"]:
                        assert src["url"] in hrefs, (u["unit"], src["url"])
                go("#/story/14")
                expect(page.locator(".intro-story-art")).to_contain_text(units()[13]["intro_story"]["wow_image_subject"])
                measure("Unit 14 teacher story")
                go("#/lesson/14.1/7")
                lesson14 = units()[13]["lessons"][0]
                wow14 = next(a for a in lesson14["art"] if a["kind"] == "wow")
                expect(page.locator(".art-frame.is-wow")).to_contain_text(wow14["prompt"])

                # A missing custom prompt falls back to the original heading.
                page.evaluate("""() => {
                  window.__savedPrompt=ASR_UNITS['14'].intro_story.tap_check.prompt;
                  delete ASR_UNITS['14'].intro_story.tap_check.prompt;
                }""")
                fallback = page.evaluate("""() => [
                  ASR_INTRO_STORY.checkPrompt(ASR_UNITS['14'].intro_story),
                  'Tap the words with ' + ASR_INTRO_STORY.soundFor(ASR_UNITS['14'].intro_story)]""")
                assert fallback[0] == fallback[1], fallback
                go("#/story/14")
                for _ in units()[13]["intro_story"]["pages"]:
                    page.locator('[data-action="intro-next"]').click()
                expect(page.locator(".intro-check-title")).to_have_text(fallback[1])
                page.evaluate("""() => {
                  if (window.__savedPrompt !== undefined)
                    ASR_UNITS['14'].intro_story.tap_check.prompt=window.__savedPrompt;
                }""")

                go("#/story/1")
                expect(page.locator(".intro-teacher-sources a")).to_have_count(1)
                measure("Unit 1 teacher story")
                page.evaluate("() => {window.__teacher=false; ASR_NAV.setTeacherMode(false);}")
                ctx.close()
            browser.close()
    finally:
        server.shutdown()
    for f in failures:
        print("FAIL", f)
    print(f"{views} intro and tap-to-hear views checked; {len(failures)} failures")
    return 1 if failures else 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--data-only", action="store_true")
    ap.add_argument("--device", choices=["phone", "desktop"])
    ap.add_argument("--screenshots")
    sys.exit(run(ap.parse_args()))
