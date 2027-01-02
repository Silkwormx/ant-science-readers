#!/usr/bin/env python3
"""Verify Code Lab older-reader rebuild on phone (390x844) and desktop (1366x768):
- Data sync (--check for scope, topics, units, spelling)
- Hard-coded topic guard (fails if any topic name from data/topics.json appears in non-data code)
- 22 units (1..22), 59 lessons, zero Foundations entries
- Student Mode sequential locking (lesson & stop order)
- Teacher Mode direct access (any unit, lesson, stop)
- Full 10-stop playthrough of all four Unit 1 lessons
- Service worker precache (asr-20270102-v33) & offline load
- 0 console errors, 0 failed requests, 0 layout cutoffs/overlap

Run: python3 checks/check_roadmap.py [--screenshots review-shots-v8]
"""
import argparse
import functools
import http.server
import json
import re
import shutil
import sys
import subprocess
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright, expect
import sys as _paged_sys
from pathlib import Path as _PagedPath
_paged_sys.path.insert(0, str(_PagedPath(__file__).resolve().parent))
from paged_checks import install as _install_paged_checks
_install_paged_checks()
sys.path.insert(0, str(Path(__file__).resolve().parent))
from passage_audio_checks import check_passage_data, check_passage
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import check_tts_voice
from build_unit_audio import spoken_passage, spoken_teaser

ROOT = Path(__file__).resolve().parents[1]
NON_DATA_JS = {
    "config.js", "core.js", "nav-mode.js", "lesson-engine.js",
    "screens.js", "games.js", "soundcheck.js", "spelling-games.js"
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


RETIRED_TOPICS = [
    "Sharks", "Human Body", "Tornado", "Tornadoes", "Octopus", "Octopuses",
    "Weird Facts", "Weird Animals", "Survival"
]


def topic_patterns():
    topics = json.loads((ROOT / "data/topics.json").read_text(encoding="utf-8"))["topics"]

    def expr(name):
        return r"[\s_-]+".join(re.escape(part) for part in name.split())

    # Current topic names are matched as labels; lowercase "ant" remains a valid decoding word.
    current = re.compile(r"(?<!\w)(" + "|".join(expr(t["name"]) for t in topics) + r")(?!\w)")
    retired = re.compile(r"(?<!\w)(" + "|".join(expr(n) for n in RETIRED_TOPICS) + r")(?!\w)", re.IGNORECASE)
    return current, retired


def find_topic(line, patterns):
    for pat in patterns:
        m = pat.search(line)
        if m:
            return m.group(0)
    return None


def check_no_hardcoded_topics():
    patterns = topic_patterns()
    for name in RETIRED_TOPICS:
        assert find_topic(name, patterns), f"Topic guard does not detect retired topic: {name}"
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    loaded = re.findall(r'<script\s+src="(js/[^"]+)"', html)
    files = [ROOT / "index.html", ROOT / "manifest.webmanifest", ROOT / "styles.css"]
    for rel in loaded:
        if rel.endswith("-data.js"):
            continue
        files.append(ROOT / rel)
    hits = []
    for path in files:
        txt = path.read_text(encoding="utf-8")
        # js/data.js retains legacy decoding practice sentences about ants.
        # It must still contain no retired topic labels.
        file_patterns = patterns[1:] if path == ROOT / "js/data.js" else patterns
        for lineno, line in enumerate(txt.splitlines(), 1):
            m = find_topic(line, file_patterns)
            if m:
                hits.append(f"{path.relative_to(ROOT)}:{lineno}: {m}")
    assert not hits, "Hard-coded topic names found outside data files:\n" + "\n".join(hits)
    print(f"PASS topic guard: 0 current or retired topic names across {len(files)} code files.")


def expected_topic_label(sl):
    topics = json.loads((ROOT / "data/topics.json").read_text(encoding="utf-8"))["topics"]
    name = next(t["name"] for t in topics if t["id"] == sl["topicId"])
    c = sl.get("cluster")
    if c:
        return f"{name} · part {c['position']} of {c.get('total', c.get('of'))}"
    return name


def assert_home_structure(page):
    children = page.locator(".home-wrap").evaluate("el => [...el.children].map(c => c.className)")
    assert len(children) == 2 and children[0] == "home-sidebar" and children[1] in {"home-main", "home-main has-selection"}, children
    main = page.locator(".home-main").evaluate("el => [...el.children].map(c => c.className)")
    assert set(main) <= {"card next-story", "card next-story locked-story", "up-next", "home-about", "welcome", "welcome is-detail", "home-panel"}, main


def layout(page, label):
    problems = page.evaluate(r"""() => {
      const out = [];
      const width = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > width + 1) out.push('horizontal page overflow');
      const root = document.querySelector('#app');
      if (!root) return ['missing #app'];
      const brand = /island[\s_-]*readers?/i;
      const content = document.body.textContent || '';
      if (brand.test(content) || brand.test(document.title)) out.push('old program name in rendered text');
      for (const el of document.body.querySelectorAll('*')) {
        for (const name of ['aria-label', 'aria-description', 'title', 'alt', 'placeholder', 'href']) {
          if (brand.test(el.getAttribute(name) || '')) out.push('old program name in ' + name);
        }
      }
      if (/\bundefined\b/i.test(root.innerText || '')) out.push('literal undefined in UI');
      for (const el of root.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < -1 || r.right > width + 1)
          out.push('outside viewport: ' + el.className + ' ' + el.textContent.trim().slice(0, 50));
      }
      for (const img of document.images) {
        if (img.complete && img.currentSrc && !img.naturalWidth)
          out.push('broken image: ' + img.currentSrc);
      }
      return [...new Set(out)];
    }""")
    from art_prompt_checks import ART_PROMPTS
    problems.extend(page.evaluate(ART_PROMPTS))
    assert not problems, label + ": " + "; ".join(problems)
    small = page.evaluate(r"""() => [...document.querySelectorAll('#app button:not(.passage-word), #app a, #app summary')]
      .filter(el => {
        const r = el.getBoundingClientRect();
        return r.width && r.height && (r.width < 43.5 || r.height < 43.5);
      })
      .map(el => el.className + ': ' + el.textContent.trim().slice(0, 40))""")
    assert not small, label + ": tap targets under 44px: " + "; ".join(small)
    if page.locator(".home-wrap").count():
        assert_home_structure(page)
    if page.locator(".intro-story").count():
        intro = page.locator(".intro-story")
        n = intro.get_attribute("data-unit")
        index = int(intro.get_attribute("data-intro-page"))
        expected = page.evaluate("""n => {
          const u=ASR_UNITS[n];
          return {position:'Unit '+n+' · '+u.name, sound:'Sound focus: '+ASR_INTRO_STORY.soundFor(u.intro_story),
                  pages:u.intro_story.pages.length};
        }""", n)
        head = page.locator(".lesson-head-card")
        expect(head.locator(".sound-focus-chip")).to_have_text(expected["sound"])
        expect(head.locator(".lesson-position")).to_have_text(expected["position"])
        label = "Word check" if index == expected["pages"] else f"Story {index+1} of {expected['pages']}"
        expect(head.locator(".stop-progress")).to_be_visible()
        expect(head.locator(".stop-progress-label")).to_have_text(label)
        expect(head.locator(".lesson-jump")).to_have_count(0)
        expect(head.locator('[data-action="exit-lesson"]')).to_be_visible()
        expect(page.locator("#app .site-nav")).to_have_count(0)
        expect(page.locator(".lesson-footer button:visible")).to_have_count(1)
        return
    if page.locator(".lesson-head-card").count():
        chip = page.locator(".lesson-head-card .sound-focus-chip")
        expect(chip).to_be_visible()
        expected = page.evaluate(r"""() => {
          const parts = location.hash.split('/');
          const id = parts[2];
          const l = ASR_NAV.allScopeLessons().find(x => x.id === id);
          return {
            teacher: ASR_NAV.isTeacherMode(),
            position: 'Unit ' + l.unit + ' · ' + l.skill + ' · Lesson ' +
              (ASR_NAV.getScopeUnit(l.unit).lessons.findIndex(x => x.id === l.id) + 1) +
              ' of ' + ASR_NAV.getScopeUnit(l.unit).lessons.length,
            unit: 'Unit ' + l.unit + ' · ' + l.unitName,
            lesson: 'Lesson ' + id,
            sound: 'Sound focus: ' + l.skill
          };
        }""")
        expect(chip).to_contain_text(expected["sound"])
        expect(page.locator('.lesson-head-card [data-testid="lesson-position"]')).to_have_text(expected["position"])
        expect(page.locator(".lesson-head-card .stop-progress")).to_be_visible()
        expect(page.locator(".lesson-head-card .stop-progress-label")).to_contain_text(re.compile(r"Step \d+ of 10"))
        expect(page.locator(".lesson-head-card .lesson-jump")).to_have_count(1 if expected["teacher"] else 0)
        expect(page.locator('.lesson-head-card [data-action="exit-lesson"]')).to_be_visible()
        expect(page.locator("#app .site-nav")).to_have_count(0)
        expect(page.locator('[data-action="do-again"]')).to_have_count(0)
        if not expected["teacher"]:
            text = page.locator(".lesson-wrap").inner_text()
            assert not re.search(r"\bBeat [123]\b|Continue to Beat", text), (label, text)


def scroll_to(page, selector):
    page.locator(selector).first.evaluate("""el => {
      const unit = el.closest('.unit-accordion');
      if (unit) {
        const toggle = unit.querySelector('.unit-accordion-toggle');
        const panel = unit.querySelector('.unit-accordion-panel');
        if (panel && panel.contains(el) && panel.hidden) toggle.click();
      }
      if (window.ASR_FIT && el.closest('.fit-content')) {
        ASR_FIT.refresh();
        ASR_FIT.reveal(el);
      }
      const box = el.closest('#lessons-dropdown .lessons-dropdown-scroll, .home-sidebar');
      if (box) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
    }""")


def verify_audio(page, files, selector):
    page.evaluate("window.__audioPlayed = []")
    page.locator(selector).first.click()
    for f in files:
        page.wait_for_function(
            "f => (window.__audioPlayed || []).some(src => src.endsWith('/' + f))",
            arg=f, timeout=10000)


AUDIO_MONITOR = """
window.__audioPlayed = [];
document.addEventListener('playing', e => {
  const src = e.target && (e.target.currentSrc || e.target.src);
  if (src) window.__audioPlayed.push(src);
}, true);
HTMLMediaElement.prototype.play = ((original) => function(...args) {
  this.addEventListener('playing', () => {
    const src = this.currentSrc || this.src;
    if (src) window.__audioPlayed.push(src);
  });
  return original.apply(this, args);
})(HTMLMediaElement.prototype.play);
"""


RETIRED_ART = ['hero-codelab.jpg', 'hero-codelab-multi.jpg', 'hero-colony-b.jpg', 'dive-sensillum.jpg', 'hook-l2-sharks.jpg', 'hook-l3-tornado.jpg', 'hook-l4-heart.jpg', 'hook-l5-octopus.jpg', 'topic-human-body.jpg', 'topic-sharks.jpg', 'topic-survival.jpg', 'topic-weird-animals.jpg', 'topic-weird-facts.jpg']


def check_build_tiles(units):
    """Every Build a Word target must be spellable with the tiles the app presents."""
    def norm(value):
        return re.sub(r"[^a-z]", "", str(value or "").lower())

    def tiles_for_word(word, tiles):
        candidates = sorted(set(t for t in tiles if t), key=len, reverse=True)

        def solve(rest):
            if not rest:
                return []
            for tile in candidates:
                if rest.startswith(tile):
                    tail = solve(rest[len(tile):])
                    if tail is not None:
                        return [tile] + tail
            return None
        return solve(word) or None

    failures = []
    lessons = 0
    count = 0
    for unit in units:
        unit_lessons = unit.get("lessons") or []
        for lesson in unit_lessons:
            lessons += 1
            word_map = {norm(w["word"]): (w.get("map") if w.get("map") is not None else list(w["word"]))
                        for w in lesson.get("word_list") or []}
            for it in (lesson.get("games") or {}).get("build") or []:
                count += 1
                word = it.get("word") or ""
                tiles = it.get("tiles") or []
                known = None
                if word_map.get(norm(word)) is None:
                    known = next((w["map"] for other in unit_lessons for w in other.get("word_list") or []
                                  if norm(w["word"]) == norm(word) and w.get("map") is not None), None)
                expected = word_map.get(norm(word))
                if expected is None:
                    expected = known
                if expected is None:
                    expected = tiles_for_word(norm(word), tiles) or list(word)
                if "tiles" in it and it["tiles"] is not None and any(g not in tiles for g in expected):
                    expected = tiles_for_word(norm(word), tiles) or expected
                supplied = {norm(t) for t in tiles}
                spelled = "".join(norm(g) for g in expected)
                if (not word or not expected or spelled != norm(word)
                        or any(norm(g) not in supplied for g in expected)
                        or not tiles_for_word(norm(word), [norm(t) for t in tiles])):
                    failures.append(f'{lesson["id"]}: cannot spell "{word}" from tiles {tiles}')
    for failure in failures:
        print(failure)
    assert not failures, str(len(failures)) + ' Build a Word targets cannot be spelled'
    print(f"PASS Build a Word: all {count} targets in {lessons} lessons can be spelled from their tiles.")


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()

    subprocess.run(["node", str(ROOT / "scripts/build-scope.js"), "--check"], check=True)
    subprocess.run(["node", str(ROOT / "scripts/build-topics.js"), "--check"], check=True)
    subprocess.run(["node", str(ROOT / "scripts/build-units.js"), "--check"], check=True)
    subprocess.run(["node", str(ROOT / "scripts/build-spelling.js"), "--check"], check=True)
    subprocess.run([sys.executable, str(ROOT / "scripts/build-direct-audio.py"), "--check"], check=True)
    check_no_hardcoded_topics()
    retired_art = RETIRED_ART
    for rel in ["index.html", "styles.css", "sw.js", "manifest.webmanifest"] + [
        str(p.relative_to(ROOT)) for p in (ROOT / "js").glob("*.js")
    ] + ["data/topics.json"]:
        content = (ROOT / rel).read_text(encoding="utf-8")
        for image in retired_art:
            assert "img/" + image not in content, f"Retired dark image still used in {rel}: {image}"

    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    assets = set(json.JSONDecoder().raw_decode(sw.split("const ASSETS = ", 1)[1])[0])
    missing_assets = [a for a in sorted(assets) if a != "./" and not (ROOT / a).is_file()]
    assert not missing_assets, f"Missing cached assets: {missing_assets}"
    unit_audio = json.loads((ROOT / "data/unit-audio-text.json").read_text(encoding="utf-8"))
    dict_audio = json.loads((ROOT / "data/spelling-dictation-audio.json").read_text(encoding="utf-8"))
    all_lessons = [
        l for f in sorted((ROOT / "data/units").glob("unit*.json"))
        for l in json.loads(f.read_text(encoding="utf-8"))["lessons"]
    ]
    check_build_tiles([
        json.loads(f.read_text(encoding="utf-8"))
        for f in sorted((ROOT / "data/units").glob("unit*.json"))
    ])
    missing_teasers = [
        l["id"] for l in all_lessons
        if not isinstance(l.get("teaser"), str) or not l["teaser"].strip()
    ]
    assert not missing_teasers, "Missing or empty teasers: " + ", ".join(missing_teasers)
    print(f"PASS teasers: all {len(all_lessons)} lessons have a non-empty teaser.", flush=True)

    for l in all_lessons:
        prefix = f"u{l['unit']}_{l['lesson']}"
        expected = {
            f"{prefix}_hook.mp3": l["hook"],
            f"{prefix}_passage.mp3": spoken_passage(l),
            f"{prefix}_dict.mp3": l["dictation"]["sentence"],
        }
        if spoken_teaser(l):
            expected[f"{prefix}_teaser.mp3"] = spoken_teaser(l)
        for fn, text in expected.items():
            assert unit_audio.get(fn) == text, f"Stale audio: {fn}"
        for para in l["passage"]["paragraphs"]:
            for word in re.findall(r"[A-Za-z]+", para):
                assert (ROOT / f"audio/w_{word.lower()}.mp3").is_file(), f"Missing passage audio: {word}"
    for fn in list(unit_audio) + list(dict_audio):
        assert (ROOT / "audio" / fn).is_file(), fn
        assert "audio/" + fn in assets, f"Not precached: {fn}"
    check_passage_data(ROOT, assets)
    check_tts_voice.run()
    for lesson in all_lessons:
        for word, hint in (lesson.get("say_as") or {}).items():
            fn = "w_" + (re.sub(r"[^a-z]", "", word.lower()) or re.sub(r"[^0-9]", "", word)) + ".mp3"
            assert unit_audio.get(fn) == hint, f"Stale pronunciation audio: {lesson['id']} {word}"

    heart_words = {}
    for lesson in all_lessons:
        for hw in lesson.get("heart_words_new", []):
            if not hw.get("tap_to_hear"):
                heart_words[re.sub(r"[^a-z]", "", hw["word"].lower())] = hw


    scope = json.loads((ROOT / "data/scope-and-sequence.json").read_text(encoding="utf-8"))
    topics = json.loads((ROOT / "data/topics.json").read_text(encoding="utf-8"))["topics"]
    unit1 = json.loads((ROOT / "data/units/unit01.json").read_text(encoding="utf-8"))
    colony = json.loads((ROOT / "data/ant-colony-scope.json").read_text(encoding="utf-8"))
    app_ids = [l["id"] for u in scope["units"] for l in u["lessons"]]
    colony_lessons = [dict(l, unit=u["n"]) for u in colony["units"] for l in u["lessons"]]
    assert app_ids == [l["id"] for l in colony_lessons], "Scope lesson IDs differ"
    spelling = json.loads((ROOT / "data/spelling-games.json").read_text(encoding="utf-8"))
    assert app_ids == [d["lesson"] for u in spelling["units"] for d in u["dictation"]], "Spelling dictation IDs differ"
    assert all(d.get("source") for u in spelling["units"] for d in u["dictation"])
    for u, cu in zip(scope["units"], colony["units"]):
        assert u["n"] == cu["n"]
        for l, cl in zip(u["lessons"], cu["lessons"]):
            assert l["title"] == cl["title"] and not l.get("titleDraft"), l["id"]
            assert l.get("cluster") == cl.get("cluster"), l["id"]
            imported = json.loads((ROOT / "data/imported-units.json").read_text(encoding="utf-8"))["units"]
            assert cl["status"] in ("written", "planned"), l["id"]
            if u["n"] in imported:
                assert cl["status"] == "written", l["id"]
            assert l["status"] == ("built" if u["n"] in imported else "upcoming"), l["id"]
    assert len(scope["units"]) == 22, len(scope["units"])
    assert scope["totalLessons"] == 59, scope["totalLessons"]

    server = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/"

    try:
        with sync_playwright() as p:
            try:
                browser = p.chromium.launch()
            except Exception:
                chrome = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
                browser = p.chromium.launch(executable_path=chrome)

            for device, width, height in [("phone", 390, 844), ("desktop", 1366, 768)]:
                mobile = device == "phone"
                ctx = browser.new_context(
                    viewport={"width": width, "height": height},
                    is_mobile=mobile, has_touch=mobile,
                    reduced_motion="reduce", service_workers="block"
                )
                ctx.add_init_script(AUDIO_MONITOR)
                page = ctx.new_page()
                errors = []
                page.on("console", lambda m: errors.append(f"console {m.type}: {m.text}") if m.type == "error" else None)
                page.on("pageerror", lambda e: errors.append(f"page error: {e}"))
                page.on("requestfailed", lambda r: errors.append(f"failed: {r.url} {r.failure}")
                        if not (r.failure and "ERR_ABORTED" in r.failure and r.resource_type == "media") else None)
                page.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)

                def shot(name):
                    if not args.screenshots:
                        return
                    folder = ROOT / args.screenshots
                    folder.mkdir(parents=True, exist_ok=True)
                    page.evaluate("document.fonts.ready")
                    page.mouse.move(0, 0)
                    page.wait_for_timeout(200)
                    page.screenshot(path=str(folder / f"{device}-{name}.png"), full_page=False)

                def check_home(expected_id, done, screenshot=None):
                    page.goto(base + "#/home", wait_until="networkidle")
                    page.reload(wait_until="networkidle")
                    page.evaluate("window.scrollTo(0, 0)")
                    unit = next(u for u in scope["units"] if any(l["id"] == expected_id for l in u["lessons"]))
                    lesson = next(l for l in unit["lessons"] if l["id"] == expected_id)
                    card = page.locator('[data-testid="current-lesson"]')
                    expect(card).to_be_visible()
                    expect(card).to_have_attribute("data-lesson", expected_id)
                    expect(card).to_contain_text("Next story")
                    expect(card.locator(".next-story-sound")).to_contain_text(lesson["skill"])
                    expect(card).to_contain_text("About 15–20 min · 10 short steps")
                    expect(card).not_to_contain_text(lesson["title"])
                    if teacher_mode():
                        expect(card.locator(".teacher-id")).to_have_text(f"Lesson {expected_id}")
                    else:
                        expect(card.locator(".teacher-id")).to_have_count(0)
                        text = card.inner_text()
                        assert f"Lesson {expected_id}" not in text, text
                    position = next(i for i, l in enumerate(unit["lessons"]) if l["id"] == expected_id) + 1
                    expect(card.locator('[data-testid="lesson-position"]')).to_have_text(
                        f"Unit {unit['n']} · {lesson['skill']} · Lesson {position} of {len(unit['lessons'])}")
                    bounds = card.bounding_box()
                    assert bounds and bounds["y"] >= 0 and bounds["y"] + bounds["height"] <= height, (device, expected_id, bounds)
                    layout(page, f"{device} Home current lesson {expected_id}")
                    if screenshot:
                        shot(screenshot)

                def teacher_mode():
                    return page.evaluate("ASR_NAV.isTeacherMode()")

                # 1. Home (Student Mode)
                page.goto(base, wait_until="networkidle")
                expect(page.locator('[data-testid="welcome"]')).to_be_visible()
                layout(page, f"{device} welcome")
                page.evaluate("() => { ASR.markStarted(); window.dispatchEvent(new Event('codelab:modechange')); }")
                expect(page.locator('[data-testid="current-lesson"]')).to_be_visible()
                assert "Foundations" not in page.locator("#app").inner_text()
                expect(page.locator('[data-testid="topic-picker"]')).to_have_count(0)
                assert_home_structure(page)
                nav_text = page.locator(".site-nav").inner_text()
                assert "Lessons" in nav_text and "Find My Start" in nav_text, nav_text
                assert "Units" not in nav_text and "Sound Check" not in nav_text, nav_text
                check_home("1.1", 0, "home-fresh")
                expect(page.locator(".next-story-start-label")).to_have_text("Start: Today's Mission")
                expect(page.locator(".next-story-start-sub")).to_have_text("Step 1 of 10 · Stop any time. We save your spot.")
                if page.evaluate("innerWidth") >= 1024:
                    expect(page.locator('[data-testid="home-sidebar"]')).to_be_visible()
                    expect(page.locator('[data-testid="sidebar-tile"]')).to_have_count(len(all_lessons))
                    expect(page.locator('[data-testid="up-next"]')).to_be_hidden()
                else:
                    expect(page.locator('[data-testid="home-sidebar"]')).to_be_hidden()
                    expect(page.locator('[data-testid="up-next"] h2')).to_have_text("Up next")
                    expect(page.locator('[data-testid="up-next-box"]')).to_have_count(3)
                home_text = page.locator("#app").inner_text()
                assert "Pick a topic" not in home_text
                assert "ART PLACEHOLDER" not in home_text.upper()
                assert "Read a story again" not in home_text
                dark = page.locator("#app img").evaluate_all("els => els.map(e => e.getAttribute('src') || '')")
                assert not any(any(bad in src for bad in ["hero-codelab", "topic-", "hook-l", "dive-antenna", "dive-pullback", "dive-sensillum"]) for src in dark), dark
                layout(page, f"{device} Home")
                shot("01-home")


                # 2. 22-Unit Map (Student Mode: 1.1 unlocked, 1.2 locked)
                page.goto(base + "#/units", wait_until="networkidle")
                unit_nums = page.locator("#units-map .unit-accordion").evaluate_all("els => els.map(e => Number(e.dataset.unit))")
                assert unit_nums == list(range(1, 23)), unit_nums
                assert "Foundations" not in page.locator("#app").inner_text()
                for u in scope["units"]:
                    for sl in u["lessons"]:
                        pill = page.locator(f'#units-map .accordion-tile[data-lesson="{sl["id"]}"]')
                        expect(pill.locator(".title-draft")).to_have_count(0)
                        if sl.get("title"):
                            expect(pill.locator(".up-next-teaser")).not_to_be_empty()
                        expect(pill.locator(".dropdown-lesson-skill")).to_contain_text(sl["skill"])
                        map_cluster = pill.locator(".mini-lesson-topic")
                        if sl.get("cluster"):
                            expect(map_cluster).to_have_text(expected_topic_label(sl))
                        else:
                            expect(map_cluster).to_have_count(0)
                layout(page, f"{device} Unit Map")
                expect(page.locator("#lessons-dropdown .btn-primary")).to_have_count(1)
                expect(page.locator(".map-current .btn-primary")).to_have_text("Continue →")
                expect(page.locator("#lessons-toggle")).to_have_attribute("aria-expanded", "true")
                expect(page.locator('#units-map .unit-accordion-toggle[aria-expanded="true"]')).to_have_count(1)
                page.evaluate("window.scrollTo(0, 0)")
                shot("02-unit-map")
                scroll_to(page, '#units-map .unit-accordion[data-unit="2"]')
                shot("02-unit-map-draft-titles")


                # Unit 2 exists but remains locked until Unit 1 is finished.
                expect(page.locator('#units-map .unit-accordion[data-unit="2"]')).to_have_class(re.compile(r"\bis-locked\b"))
                page.goto(base + "#/unit/2", wait_until="networkidle")
                for ul in [x for x in all_lessons if x["unit"] == 2]:
                    expect(page.locator(f'.lesson-card[data-lesson="{ul["id"]}"]')).to_have_attribute("data-unlocked", "false")
                page.goto(base + "#/lesson/2.1", wait_until="networkidle")
                expect(page.locator(".lesson-head-card")).to_have_count(0)
                page.goto(base + "#/units", wait_until="networkidle")

                imported = json.loads((ROOT / "data/imported-units.json").read_text(encoding="utf-8"))["units"]
                assert page.evaluate("Object.keys(ASR_UNITS).map(Number).sort((a,b)=>a-b)") == imported
                assert not page.evaluate("ASR_NAV.isLessonUnlocked('4.1')")
                assert not page.evaluate("ASR_NAV.isLessonUnlocked('5.1')")

                # Student Mode enforcement: clicking 1.2 shows locked overview on Home.
                page.locator('#units-map .accordion-tile[data-lesson="1.2"]').click()
                expect(page.locator('[data-testid="locked-overview"] .lock-notice')).to_be_visible()
                assert "#/home" in page.url, page.url
                page.goto(base + "#/units", wait_until="networkidle")

                # 3. Toggle Teacher Mode ON -> opens any unit/lesson directly!
                page.locator('[data-testid="teacher-mode-toggle"]').click()
                expect(page.locator(".teacher-banner")).to_be_visible()
                layout(page, f"{device} Teacher Mode Map")
                shot("03-teacher-mode")

                check_home("1.1", 0, "home-teacher")

                # Jump directly to Unit 14 in Teacher Mode, then Unit 1 Landing
                page.goto(base + "#/unit/14", wait_until="networkidle")
                expect(page.locator(".unit-banner-title")).to_contain_text("Unit 14")
                page.goto(base + "#/unit/1", wait_until="networkidle")
                expect(page.locator(".unit-banner-title")).to_contain_text("Unit 1: Short Vowels & Floss")
                layout(page, f"{device} Unit 1 Landing")
                shot("04-unit1-landing")

                # Verify final topics in Teacher Mode and draft titles after Unit 1
                for final_lesson in unit1["lessons"][1:]:
                    final_id = final_lesson["id"]
                    page.goto(base + f"#/lesson/{final_id}/7", wait_until="networkidle")
                    expect(page.locator(".passage-title")).to_have_text(final_lesson["passage"].get("title") or final_lesson["title"])
                    expect(page.locator(".lesson-head-card .topic-pill")).to_have_text(final_lesson["topic"])
                    assert "Draft topic" not in page.locator("#app").inner_text()
                    layout(page, f"{device} Lesson {final_id} Passage")
                page.goto(base + "#/unit/2", wait_until="networkidle")
                expect(page.locator('.lesson-card[data-lesson="2.1"] .title-draft')).to_have_count(0)
                page.goto(base + "#/unit/13", wait_until="networkidle")
                expect(page.locator('.lesson-card[data-lesson="13.3"] .title-draft')).to_have_count(0)
                expect(page.locator('.lesson-card[data-lesson="13.1"] .title-draft')).to_have_count(0)


                # Switch back to Student Mode and play ALL 10 stops of Lesson 1.1 end-to-end!
                page.locator('[data-testid="teacher-mode-toggle"]').click()
                expect(page.locator(".teacher-banner")).to_have_count(0)
                page.goto(base + "#/lesson/1.1", wait_until="networkidle")
                from check_intro_stories import finish_intro
                finish_intro(page, all_lessons[0], layout, device)
                shot("lesson-1.1-header")

                # Student Mode stop locking: Next stays disabled until Stop 1 is done
                expect(page.locator('[data-action="next-stop"]')).to_be_disabled()
                expect(page.locator('.lesson-jump')).to_have_count(0)

                units_for_intro = [json.loads(p.read_text(encoding="utf-8")) for p in sorted((ROOT / "data/units").glob("unit*.json"))]
                for lesson_index, l1 in enumerate(all_lessons):
                    lesson_id = l1["id"]
                    audio_prefix = "audio/u" + lesson_id.replace(".", "_")
                    if lesson_index > 0:
                        page.goto(base + f"#/unit/{l1['unit']}", wait_until="networkidle")
                        card = page.locator(f'.lesson-card[data-lesson="{lesson_id}"]')
                        expect(card).to_have_attribute("data-unlocked", "true")
                        scoped_lesson = next(x for u in scope["units"] for x in u["lessons"] if x["id"] == lesson_id)
                        expect(card.locator(".topic-pill")).to_have_text(expected_topic_label(scoped_lesson))
                        if lesson_id == "15.2":
                            card.scroll_into_view_if_needed()
                            layout(page, f"{device} clustered lesson card")
                            shot("cluster-lesson-card")
                            page.goto(base + "#/home", wait_until="networkidle")
                            expect(page.locator('[data-testid="current-lesson"] .next-story-kicker')).to_contain_text(expected_topic_label(scoped_lesson))
                            layout(page, f"{device} clustered home")
                            shot("cluster-home")
                            page.goto(base + "#/units", wait_until="networkidle")
                            scroll_to(page, '#units-map .accordion-tile[data-lesson="15.1"]')
                            layout(page, f"{device} clustered unit map")
                            shot("cluster-unit-map")
                            page.goto(base + f"#/unit/{l1['unit']}", wait_until="networkidle")
                        card.click()
                        if l1["id"] == next(u for u in units_for_intro if u["unit"] == l1["unit"])["lessons"][0]["id"]:
                            from check_intro_stories import finish_intro
                            finish_intro(page, l1, layout, device)
                        else:
                            expect(page.locator(".intro-story")).to_have_count(0)
                        expect(page.locator(".lesson-head-card h1")).to_have_text(l1["title"])
                    scoped_lesson = next(x for u in scope["units"] for x in u["lessons"] if x["id"] == lesson_id)
                    source_lesson = next(x for x in colony_lessons if x["id"] == lesson_id)
                    assert source_lesson["topic"] == l1["topic"], lesson_id
                    expect(page.locator(".lesson-head-card .topic-pill")).to_have_text(expected_topic_label(scoped_lesson))
                    if lesson_id == "15.2":
                        page.evaluate("window.scrollTo(0, 0)")
                        shot("cluster-lesson-header")
                    # Stop 1: audio-led Direct Instruction
                    direct = l1["direct"]
                    direct_plan = json.loads((ROOT / "data/direct-audio.json").read_text(encoding="utf-8"))["lessons"][lesson_id]
                    wa = lambda w: "audio/w_" + re.sub(r"[^a-z]", "", w.lower()) + ".mp3"

                    def direct_next():
                        page.evaluate("ASR_FIT.refresh()")
                        page.locator('.lesson-footer [data-action="direct-next"]').click()
                        page.evaluate("ASR_FIT.refresh()")

                    layout(page, f"{device} {lesson_id} Stop 1")
                    expect(page.locator(".direct-body")).to_have_attribute("data-direct", "meet")
                    expect(page.locator(".rule-text, .rule-why, .direct-teacher")).to_have_count(0)
                    verify_audio(page, [direct_plan["caption"][0]], '[data-action="hear-again"]')
                    if lesson_id in ("1.1", "14.1"):
                        verify_audio(page, [x for x in direct_plan["caption"] if "/ph_" in x or x.startswith("audio/sounds/")][:1], '[data-action="hear-again"]')
                    if lesson_id == "1.1":
                        shot("05-stop01-mission")
                    direct_next()
                    expect(page.locator(".direct-word")).to_have_count(4)
                    for word in direct["examples"]:
                        verify_audio(page, [wa(word)], f'.direct-word[data-word="{word}"]')
                    for item in direct["build"]:
                        direct_next()
                        expect(page.locator(".direct-frame")).to_have_attribute("data-word", item["word"])
                        page.locator(f'.direct-tile[data-team="{item["team"]}"]').click()
                        expect(page.locator(".direct-frame")).to_have_text(item["word"])
                    for item in direct["checks"]:
                        direct_next()
                        expect(page.locator(".direct-body")).to_have_attribute("data-direct", "check")
                        page.locator(f'.direct-choice[data-choice="{item["answer"]}"]').click()
                        expect(page.locator(f'.direct-choice[data-choice="{item["answer"]}"]')).to_have_class(re.compile(r"\bis-ok\b"))
                    page.evaluate("ASR_FIT.refresh()")
                    assert page.evaluate("id => ASR_NAV.getStopProgress(id).has(0)", lesson_id)
                    expect(page.locator('[data-action="next-stop"]')).to_be_enabled()
                    assert "Draft topic" not in page.locator("#app").inner_text()
                    layout(page, f"{device} {lesson_id} before next stop")
                    page.locator('[data-action="next-stop"]').click()

                    # Stop 2: Hear and Tap
                    layout(page, f"{device} {lesson_id} Stop 2")
                    if lesson_id == "1.1":
                        shot("06-stop02-hear")
                    for it in l1["games"]["hear_and_tap"]:
                        page.locator(f'.choice-btn[data-choice="{it["word"]}"]').first.click()
                        page.wait_for_timeout(340)
                    assert "Draft topic" not in page.locator("#app").inner_text()
                    layout(page, f"{device} {lesson_id} before next stop")
                    page.locator('[data-action="next-stop"]').click()

                    # Stop 3: Picture Match
                    layout(page, f"{device} {lesson_id} Stop 3")
                    if lesson_id == "1.1":
                        shot("07-stop03-match")
                    for it in l1["games"]["picture_match"]:
                        page.locator(f'.choice-btn[data-choice="{it["word"]}"]').first.click()
                        page.wait_for_timeout(360)
                    assert "Draft topic" not in page.locator("#app").inner_text()
                    layout(page, f"{device} {lesson_id} before next stop")
                    page.locator('[data-action="next-stop"]').click()

                    # Stop 4: Sort
                    layout(page, f"{device} {lesson_id} Stop 4")
                    if lesson_id == "1.1":
                        shot("08-stop04-sort")
                    for it in l1["games"]["sort"]["items"]:
                        page.locator(f'.choice-btn[data-bin="{it["bin"]}"]').click()
                        page.wait_for_timeout(310)
                    assert "Draft topic" not in page.locator("#app").inner_text()
                    layout(page, f"{device} {lesson_id} before next stop")
                    page.locator('[data-action="next-stop"]').click()

                    # Stop 5: Build a Word
                    layout(page, f"{device} {lesson_id} Stop 5")
                    if lesson_id == "1.1":
                        shot("09-stop05-build")
                    wmap = {w["word"]: w["map"] for w in l1["word_list"]}
                    for it in l1["games"]["build"]:
                        expected = wmap.get(it["word"])
                        if expected is None or any(g not in it["tiles"] for g in expected):
                            # Derive the spelling from the tiles supplied by this activity.
                            choices = sorted(set(it["tiles"]), key=len, reverse=True)
                            def segment(rest):
                                if not rest:
                                    return []
                                for tile in choices:
                                    if rest.startswith(tile):
                                        tail = segment(rest[len(tile):])
                                        if tail is not None:
                                            return [tile] + tail
                                return None
                            expected = segment(it["word"])
                            assert expected, (lesson_id, it)
                        assert len(page.locator(".sbf-boxes .sbf-box").all()) == len(expected), (lesson_id, it["word"], expected)
                        for g in expected:
                            page.locator(f'.sbf-tiles .letter-tile[data-tile="{g}"]').first.click()
                        page.get_by_role("button", name="Check word").click()
                        page.wait_for_timeout(380)
                    assert "Draft topic" not in page.locator("#app").inner_text()
                    layout(page, f"{device} {lesson_id} before next stop")
                    page.locator('[data-action="next-stop"]').click()

                    # Stop 6: Change One Sound
                    layout(page, f"{device} {lesson_id} Stop 6")
                    if lesson_id == "1.1":
                        shot("10-stop06-chain")
                    total_steps = sum(len(c["steps"]) for c in l1["chains"])
                    for _ in range(total_steps):
                        page.locator(".lesson-action-slot .btn-primary").click()
                    assert "Draft topic" not in page.locator("#app").inner_text()
                    layout(page, f"{device} {lesson_id} before next stop")
                    page.locator('[data-action="next-stop"]').click()

                    # Stop 7: Read and Choose
                    layout(page, f"{device} {lesson_id} Stop 7")
                    if lesson_id == "1.1":
                        shot("11-stop07-read-choose")
                    for it in l1["games"]["read_and_choose"]:
                        page.locator(f'.choice-btn[data-choice="{it["answer"]}"]').first.click()
                        page.wait_for_timeout(380)
                    assert "Draft topic" not in page.locator("#app").inner_text()
                    layout(page, f"{device} {lesson_id} before next stop")
                    page.locator('[data-action="next-stop"]').click()

                    # Stop 8: Passage (Heart words + sunny photo + bright documentary close-up)
                    if l1["heart_words_new"]:
                        expect(page.locator(".heart-box")).to_be_visible()
                    else:
                        expect(page.locator(".heart-box")).to_have_count(0)
                    expect(page.locator(".art-frame.is-wow")).to_be_visible()
                    wow = page.locator(".art-frame.is-wow")
                    expect(wow).to_contain_text("Close-up")
                    if not page.evaluate("() => ASR_NAV.isTeacherMode()") and "art-planned" in (wow.get_attribute("class") or "").split():
                        expect(wow.locator(".home-planned-label")).to_have_text("Planned image")
                        assert "linear-gradient" in wow.evaluate("el => getComputedStyle(el).backgroundImage"), lesson_id
                    else:
                        assert wow.evaluate("el => { const s=getComputedStyle(el); return s.backgroundColor }") in ("rgb(255, 252, 244)",), lesson_id
                    actual_heart = page.locator(".hw-chip .hw-word").all_text_contents()
                    assert actual_heart == [w["word"] for w in l1["heart_words_new"]], (lesson_id, actual_heart)
                    layout(page, f"{device} {lesson_id} Stop 8")
                    scroll_to(page, ".passage-card")
                    shot("12-stop08-passage" if lesson_id == "1.1" else f"lesson-{lesson_id}-passage")
                    scroll_to(page, ".art-frame.is-wow")
                    shot("lesson-" + lesson_id + "-wow")
                    check_passage(page, l1, heart_words, audio_prefix, device, shot, layout)
                    if lesson_id != "1.1":
                        for chip in page.locator(".hw-chip").all():
                            chip.click()
                            page.wait_for_timeout(80)
                    layout(page, f"{device} {lesson_id} Stop 8")
                    page.locator('[data-action="finish-passage"]').click()

                    # Stop 9: Questions
                    layout(page, f"{device} {lesson_id} Stop 9")
                    if lesson_id == "1.1":
                        shot("13-stop09-questions")
                    for qi in range(len(l1["questions"])):
                        expect(page.locator(".q-card")).to_have_count(1)
                        page.locator(".q-reveal").first.click()
                        if qi + 1 < len(l1["questions"]):
                            page.get_by_role("button", name="Next question →").click()
                    assert "Draft topic" not in page.locator("#app").inner_text()
                    layout(page, f"{device} {lesson_id} before next stop")
                    page.locator('[data-action="next-stop"]').click()

                    # Stop 10: Lesson Check (Dictation -> completes 1.1 and unlocks 1.2!)
                    layout(page, f"{device} {lesson_id} Stop 10")
                    if lesson_id == "1.1":
                        shot("14-stop10-check")
                    for w in l1["dictation"]["words"]:
                        page.locator(".check-input").fill(w)
                        page.locator(".check-submit").click()
                        page.wait_for_timeout(310)
                    expect(page.locator(".done-card")).to_be_visible()
                    expect(page.locator(".done-card")).to_contain_text(l1["title"])
                    verify_audio(page, [audio_prefix + "_dict.mp3"], ".dict-sent-box button")
                    layout(page, f"{device} {lesson_id} complete")
                    page.wait_for_timeout(100)
                    assert page.evaluate("id => ASR_NAV.isLessonDone(id)", lesson_id), lesson_id
                    done_stops = page.evaluate("id => [...ASR_NAV.getStopProgress(id)]", lesson_id)
                    assert sorted(done_stops) == list(range(10)), (lesson_id, done_stops)
                    if lesson_id in ["1.1", "1.4"]:
                        if lesson_id == "1.1":
                            check_home("1.2", 1, "home-after-1.1")
                        else:
                            check_home("2.1", 0, "home-after-unit-1")
                        page.locator('[data-testid="current-lesson"] .next-story-start').click()
                        expected_next = "1.2" if lesson_id == "1.1" else "2.1"
                        expect(page.locator(".lesson-head-card")).to_be_visible()
                        assert f"#/lesson/{expected_next}" in page.url, page.url
                        if expected_next == "2.1":
                            expect(page.locator(".intro-story")).to_have_attribute("data-unit", "2")
                    if lesson_id == "1.4":
                        assert page.evaluate("ASR_NAV.isUnitUnlocked(2)")
                    if lesson_id == "3.2":
                        assert page.evaluate("ASR_NAV.isUnitUnlocked(4)")
                        assert not page.evaluate("ASR_NAV.isUnitUnlocked(5)")
                        expect(page.locator(".done-card")).to_contain_text("The next lesson is now unlocked.")
                    if lesson_id == "4.2":
                        assert page.evaluate("ASR_NAV.isUnitUnlocked(5)")
                        assert not page.evaluate("ASR_NAV.isLessonUnlocked('5.2')")
                        assert page.evaluate("ASR_NAV.nextStudentLesson().id") == "5.1"
                        expect(page.locator(".done-card")).to_contain_text("The next lesson is now unlocked.")
                    print(f"PASS {device}: lesson {lesson_id}, all 10 stops", flush=True)


                # Teacher Mode can listen immediately; students cannot read ahead by switching modes.
                page.evaluate("ASR_NAV.setTeacherMode(true)")
                page.evaluate("delete ASR.S().reads['passage_1.2']; ASR.S().stops['1.2'] = [0,1,2,3,4,5,6]; ASR.save()")
                page.goto(base + "#/lesson/1.2/7", wait_until="networkidle")
                page.reload(wait_until="networkidle")
                expect(page.locator('[data-action="passage-hear"]')).to_be_visible()
                verify_audio(page, ["audio/u1_2_passage.mp3"], '[data-action="passage-hear"]')
                expect(page.locator('[data-action="passage-hear"]')).to_have_attribute("aria-label", "Pause reading")

                page.evaluate("ASR_NAV.setTeacherMode(false)")
                expect(page.locator('[data-action="passage-hear"]')).to_be_hidden()
                page.evaluate("ASR_FIT.refresh(); ASR_FIT.go(ASR_FIT.state().pages - 1)")
                expect(page.locator('[data-action="passage-read"]')).to_be_visible()
                assert page.locator("audio[data-passage-reader]").count() == 0

                # Only a missing runtime clip may use browser speech.
                page.evaluate("""() => {
                  window.__speech = [];
                  speechSynthesis.speak = u => window.__speech.push(u.text);
                }""")
                first = page.locator(".passage-word").first
                first_word = re.sub(r"[^a-z]", "", first.inner_text().lower())
                verify_audio(page, [f"audio/w_{first_word}.mp3"], ".passage-word")
                assert page.evaluate("window.__speech.length") == 0
                fallback_page = ctx.new_page()
                fallback_page.goto(base + "#/lesson/1.2/7", wait_until="networkidle")
                fallback_page.route(f"**/audio/w_{first_word}.mp3", lambda route: route.fulfill(status=404, body=""))
                fallback_page.evaluate("""() => {
                  window.__speech = [];
                  speechSynthesis.speak = u => window.__speech.push(u.text);
                }""")
                fallback_page.locator(".passage-word").first.click()
                fallback_page.wait_for_function("window.__speech.length === 1", timeout=10000)
                fallback_page.close()
                page.evaluate("ASR_NAV.markStopDone('1.2', 7)")
                print(f"PASS {device}: passage word help, first-read gate, highlighting, teacher access, and missing-clip fallback.", flush=True)

                # Moving a lesson to another world in data is enough to change its displayed world.
                mapping = page.evaluate("""() => {
                  const lessons = ASR_SCOPE.units.flatMap(u => u.lessons);
                  const l = lessons.find(x => x.id === '1.1');
                  const old = l.topicId;
                  const target = ASR_TOPICS.topics.find(t => t.id !== old);
                  try {
                    l.topicId = target.id;
                    return ASR_NAV.getTopicForLesson(l.id).id === target.id;
                  } finally {
                    l.topicId = old;
                  }
                }""")
                assert mapping, "World mapping must follow scope data"

                # Confirm 1.2 is now unlocked in Student Mode!
                page.goto(base + "#/unit/1", wait_until="networkidle")
                expect(page.locator('.lesson-card[data-lesson="1.2"]')).to_have_attribute("data-unlocked", "true")
                page.goto(base + "#/unit/6", wait_until="networkidle")
                expect(page.locator('.lesson-card[data-lesson="6.1"]')).to_have_attribute("data-unlocked", "true")
                page.goto(base + "#/sources", wait_until="networkidle")
                expected_sources = sum(1 for l in all_lessons for f in l["passage"]["facts"] if f.get("source"))
                expected_sources += sum(len((u.get("intro_story") or {}).get("sources") or [])
                                        for u in (json.loads(p.read_text(encoding="utf-8")) for p in sorted((ROOT / "data/units").glob("unit*.json"))))
                expect(page.locator(".sources-list li")).to_have_count(expected_sources)

                assert not errors, f"{device} errors: " + "\n".join(errors)
                print(f"PASS {device} {width}x{height}: 22 units, 59 lessons, Student/Teacher Mode, all 10 stops of lessons {all_lessons[0]["id"]}-{all_lessons[-1]["id"]}, 0 errors.")
                ctx.close()

            # Service worker offline check
            sw_ctx = browser.new_context(viewport={"width": 390, "height": 844})
            sw_page = sw_ctx.new_page()
            sw_page.goto(base, wait_until="networkidle")
            sw_page.wait_for_function("async () => (await caches.keys()).includes('asr-20270102-v33')", timeout=30000)
            keys = sw_page.evaluate("caches.keys()")
            assert "asr-20270102-v33" in keys, keys
            print("PASS service worker: cache asr-20270102-v33 active.")
            sw_ctx.close()
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    run()
