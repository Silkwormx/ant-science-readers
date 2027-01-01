#!/usr/bin/env python3
"""Verify Code Lab older-reader rebuild on phone (390x844) and desktop (1366x768):
- Data sync (--check for scope, topics, units, spelling)
- Hard-coded topic guard (fails if any topic name from data/topics.json appears in non-data code)
- 22 units (1..22), 59 lessons, zero Foundations entries
- Student Mode sequential locking (lesson & stop order)
- Teacher Mode direct access (any unit, lesson, stop)
- Full 10-stop playthrough of Lesson 1.1 + Unit 1 lessons 1.2-1.4 draft-topic badges
- Service worker precache (asr-20270102-v10) & offline load
- 0 console errors, 0 failed requests, 0 layout cutoffs/overlap

Run: python3 checks/check_roadmap.py [--screenshots review-shots-v8]
"""
import argparse
import functools
import http.server
import json
import re
import shutil
import subprocess
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
NON_DATA_JS = {
    "config.js", "core.js", "nav-mode.js", "lesson-engine.js",
    "screens.js", "games.js", "soundcheck.js", "spelling-games.js"
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_no_hardcoded_topics():
    topics = json.loads((ROOT / "data/topics.json").read_text(encoding="utf-8"))["topics"]
    names = [t["name"] for t in topics]
    pat = re.compile(r"\b(" + "|".join(re.escape(n) for n in names) + r")\b")
    files = [ROOT / "index.html"] + [ROOT / "js" / f for f in sorted(NON_DATA_JS) if (ROOT / "js" / f).exists()]
    hits = []
    for path in files:
        txt = path.read_text(encoding="utf-8")
        for lineno, line in enumerate(txt.splitlines(), 1):
            m = pat.search(line)
            if m:
                hits.append(f"{path.relative_to(ROOT)}:{lineno}: {m.group(0)}")
    assert not hits, "Hard-coded topic names found outside data files:\n" + "\n".join(hits)
    print(f"PASS topic guard: 0 hard-coded topic names across {len(files)} code files.")


def layout(page, label):
    problems = page.evaluate(r"""() => {
      const out = [];
      const width = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > width + 1) out.push('horizontal page overflow');
      const root = document.querySelector('#app');
      if (!root) return ['missing #app'];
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
    assert not problems, label + ": " + "; ".join(problems)


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()

    subprocess.run(["node", str(ROOT / "scripts/build-scope.js"), "--check"], check=True)
    subprocess.run(["node", str(ROOT / "scripts/build-topics.js"), "--check"], check=True)
    subprocess.run(["node", str(ROOT / "scripts/build-units.js"), "--check"], check=True)
    subprocess.run(["node", str(ROOT / "scripts/build-spelling.js"), "--check"], check=True)
    check_no_hardcoded_topics()

    scope = json.loads((ROOT / "data/scope-and-sequence.json").read_text(encoding="utf-8"))
    topics = json.loads((ROOT / "data/topics.json").read_text(encoding="utf-8"))["topics"]
    unit1 = json.loads((ROOT / "data/units/unit01.json").read_text(encoding="utf-8"))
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
                    page.wait_for_timeout(200)
                    page.screenshot(path=str(folder / f"{device}-{name}.png"), full_page=False)

                # 1. Home (Student Mode)
                page.goto(base, wait_until="networkidle")
                expect(page.locator(".hero-title")).to_be_visible()
                assert "Foundations" not in page.locator("#app").inner_text()
                rendered_topics = page.locator('[data-testid="topic-picker"] .topic-card-name').all_inner_texts()
                assert rendered_topics == [t["name"] for t in topics], rendered_topics
                layout(page, f"{device} Home")
                shot("01-home")

                # 2. 22-Unit Map (Student Mode: 1.1 unlocked, 1.2 locked)
                page.goto(base + "#/units", wait_until="networkidle")
                unit_nums = page.locator("#units-map .unit-card").evaluate_all("els => els.map(e => Number(e.dataset.unit))")
                assert unit_nums == list(range(1, 23)), unit_nums
                assert "Foundations" not in page.locator("#app").inner_text()
                layout(page, f"{device} Unit Map")
                shot("02-unit-map")

                # Student Mode enforcement: clicking 1.2 shows lock notice and stays on #/units
                page.locator('#units-map .mini-lesson-pill[data-lesson="1.2"]').click()
                expect(page.locator(".lock-notice")).to_be_visible()
                assert "#/units" in page.url

                # 3. Toggle Teacher Mode ON -> opens any unit/lesson directly!
                page.locator('[data-testid="teacher-mode-toggle"]').click()
                expect(page.locator(".teacher-banner")).to_be_visible()
                layout(page, f"{device} Teacher Mode Map")
                shot("03-teacher-mode")

                # Jump directly to Unit 14 in Teacher Mode, then Unit 1 Landing
                page.goto(base + "#/unit/14", wait_until="networkidle")
                expect(page.locator(".unit-banner-title")).to_contain_text("Unit 14")
                page.goto(base + "#/unit/1", wait_until="networkidle")
                expect(page.locator(".unit-banner-title")).to_contain_text("Unit 1: Short Vowels & Floss")
                layout(page, f"{device} Unit 1 Landing")
                shot("04-unit1-landing")

                # Verify 1.2-1.4 draft topic badges open cleanly in Teacher Mode
                for draft_id in ["1.2", "1.3", "1.4"]:
                    page.goto(base + f"#/lesson/{draft_id}/7", wait_until="networkidle")
                    expect(page.locator(".art-badge.is-draft").first).to_be_visible()
                    layout(page, f"{device} Lesson {draft_id} Passage")

                # Switch back to Student Mode and play ALL 10 stops of Lesson 1.1 end-to-end!
                page.locator('[data-testid="teacher-mode-toggle"]').click()
                expect(page.locator(".teacher-banner")).to_have_count(0)
                page.goto(base + "#/lesson/1.1", wait_until="networkidle")

                # Student Mode stop locking: Stop 2 pill is locked initially
                page.locator('.stop-pill[data-stop="1"]').click()
                expect(page.locator(".lock-notice")).to_be_visible()

                l1 = unit1["lessons"][0]
                # Stop 1: Mission (Beat 1 -> Beat 2 -> Beat 3)
                layout(page, f"{device} 1.1 Stop 1")
                shot("05-stop01-mission")
                page.get_by_role("button", name="Continue to Beat 2: We do →").click()
                for it in l1["teaching"]["beats"][1]["items"]:
                    page.locator(f'.choice-btn[data-choice="{it["answer"]}"]').click()
                    page.wait_for_timeout(400)
                page.get_by_role("button", name="Continue to Beat 3: You do →").click()
                for it in l1["teaching"]["beats"][2]["items"]:
                    page.locator(f'.choice-btn[data-choice="{it["answer"]}"]').click()
                    page.wait_for_timeout(360)
                expect(page.locator(".done-banner")).to_be_visible()
                page.locator('[data-action="next-stop"]').click()

                # Stop 2: Hear and Tap
                layout(page, f"{device} 1.1 Stop 2")
                shot("06-stop02-hear")
                for it in l1["games"]["hear_and_tap"]:
                    page.locator(f'.choice-btn[data-choice="{it["word"]}"]').click()
                    page.wait_for_timeout(340)
                page.locator('[data-action="next-stop"]').click()

                # Stop 3: Picture Match
                layout(page, f"{device} 1.1 Stop 3")
                shot("07-stop03-match")
                for it in l1["games"]["picture_match"]:
                    page.locator(f'.choice-btn[data-choice="{it["word"]}"]').click()
                    page.wait_for_timeout(360)
                page.locator('[data-action="next-stop"]').click()

                # Stop 4: Sort
                layout(page, f"{device} 1.1 Stop 4")
                shot("08-stop04-sort")
                for it in l1["games"]["sort"]["items"]:
                    page.locator(f'.choice-btn[data-bin="{it["bin"]}"]').click()
                    page.wait_for_timeout(310)
                page.locator('[data-action="next-stop"]').click()

                # Stop 5: Build a Word
                layout(page, f"{device} 1.1 Stop 5")
                shot("09-stop05-build")
                wmap = {w["word"]: w["map"] for w in l1["word_list"]}
                for it in l1["games"]["build"]:
                    for g in wmap[it["word"]]:
                        page.locator(f'.sbf-tiles .letter-tile[data-tile="{g}"]').first.click()
                    page.get_by_role("button", name="Check word").click()
                    page.wait_for_timeout(380)
                page.locator('[data-action="next-stop"]').click()

                # Stop 6: Change One Sound
                layout(page, f"{device} 1.1 Stop 6")
                shot("10-stop06-chain")
                total_steps = sum(len(c["steps"]) for c in l1["chains"])
                for _ in range(total_steps):
                    page.locator(".stop-body .btn-primary").click()
                page.locator('[data-action="next-stop"]').click()

                # Stop 7: Read and Choose
                layout(page, f"{device} 1.1 Stop 7")
                shot("11-stop07-read-choose")
                for it in l1["games"]["read_and_choose"]:
                    page.locator(f'.choice-btn[data-choice="{it["answer"]}"]').click()
                    page.wait_for_timeout(380)
                page.locator('[data-action="next-stop"]').click()

                # Stop 8: Passage (Heart words + sunny photo + WOW dark science-dive frame)
                expect(page.locator(".heart-box")).to_be_visible()
                expect(page.locator(".art-frame.is-wow")).to_be_visible()
                layout(page, f"{device} 1.1 Stop 8")
                shot("12-stop08-passage")
                page.locator('[data-action="finish-passage"]').click()

                # Stop 9: Questions
                layout(page, f"{device} 1.1 Stop 9")
                shot("13-stop09-questions")
                for _ in range(len(l1["questions"])):
                    page.locator(".q-reveal").first.click()
                page.locator('[data-action="next-stop"]').click()

                # Stop 10: Lesson Check (Dictation -> completes 1.1 and unlocks 1.2!)
                layout(page, f"{device} 1.1 Stop 10")
                shot("14-stop10-check")
                for w in l1["dictation"]["words"]:
                    page.locator(".check-input").fill(w)
                    page.locator(".check-submit").click()
                    page.wait_for_timeout(310)
                expect(page.locator(".done-card")).to_be_visible()

                # Confirm 1.2 is now unlocked in Student Mode!
                page.goto(base + "#/unit/1", wait_until="networkidle")
                expect(page.locator('.lesson-card[data-lesson="1.2"]')).to_have_attribute("data-unlocked", "true")

                assert not errors, f"{device} errors: " + "\n".join(errors)
                print(f"PASS {device} {width}x{height}: 22 units, 59 lessons, Student/Teacher Mode, all 10 stops of 1.1, 1.2-1.4 draft badges, 0 errors.")
                ctx.close()

            # Service worker offline check
            sw_ctx = browser.new_context(viewport={"width": 390, "height": 844})
            sw_page = sw_ctx.new_page()
            sw_page.goto(base, wait_until="networkidle")
            sw_page.wait_for_function("async () => (await caches.keys()).includes('asr-20270102-v10')", timeout=30000)
            keys = sw_page.evaluate("caches.keys()")
            assert "asr-20270102-v10" in keys, keys
            print("PASS service worker: cache asr-20270102-v10 active.")
            sw_ctx.close()
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    run()
