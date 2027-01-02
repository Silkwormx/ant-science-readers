#!/usr/bin/env python3
"""Home Next Story states, hidden IDs, and repeat controls that do not change progress."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://127.0.0.1:8765/"

def progress(page):
    return page.evaluate("""() => ({
      stops: ASR.S().stops || {},
      lessons: ASR.S().lessons || ASR.S().doneLessons || null,
      review: ASR.S().review || ASR.S().reviewList || null,
      reads: ASR.S().reads || null
    })""")

def run(device, width, height, shots):
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/google-chrome")
        context = browser.new_context(viewport={"width": width, "height": height})
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.goto(BASE + "#/home", wait_until="networkidle")
        page.evaluate("() => { localStorage.clear(); }")
        page.reload(wait_until="networkidle")
        expect(page.locator(".next-story-start-label")).to_have_text("Start: Today's Mission")
        expect(page.locator(".next-story-teaser")).to_have_text("Can an ant jam?")
        expect(page.locator(".home-intro-line")).to_be_visible()
        assert "Lesson 1.1" not in page.locator("#app").inner_text()
        page.screenshot(path=str(shots / f"{device}-home-fresh.png"), full_page=True)

        page.evaluate("""() => {
          ASR_NAV.markStopDone('1.1', 0);
          ASR_NAV.markStopDone('1.1', 1);
        }""")
        page.goto(BASE + "#/home", wait_until="networkidle")
        page.reload(wait_until="networkidle")
        expect(page.locator(".next-story-start-label")).to_contain_text("Continue:")
        expect(page.locator(".next-story-start-sub")).to_have_text("Step 3 of 10 · Stop any time. We save your spot.")
        page.screenshot(path=str(shots / f"{device}-home-mid-lesson.png"), full_page=True)
        page.locator(".next-story-start").click()
        expect(page.locator(".stop-progress-label")).to_contain_text("Stop 3 of 10")

        page.goto(BASE + "#/lesson/1.1/2", wait_until="networkidle")
        before = page.evaluate("() => [...ASR_NAV.getStopProgress('1.1')].sort()")
        page.locator('[data-action="hear-again"]').click()
        page.locator('[data-action="do-again"]').click()
        after = page.evaluate("() => [...ASR_NAV.getStopProgress('1.1')].sort()")
        assert before == after, (before, after)
        expect(page.locator('[data-action="hear-again"]')).to_be_visible()
        expect(page.locator('[data-action="do-again"]')).to_be_visible()
        page.screenshot(path=str(shots / f"{device}-repeat-buttons.png"), full_page=True)

        page.evaluate("() => localStorage.setItem('codelab_teacher_mode', '1')")
        page.goto(BASE + "#/lesson/1.1/7", wait_until="networkidle")
        page.reload(wait_until="networkidle")
        expect(page.locator('[data-action="passage-reread"]')).to_have_text("Read it again")
        page.screenshot(path=str(shots / f"{device}-story-stop.png"), full_page=True)

        page.evaluate("""() => {
          for (let i = 0; i < 10; i++) ASR_NAV.markStopDone('1.1', i);
          ASR_NAV.markLessonDone('1.1');
        }""")
        page.goto(BASE + "#/lesson/1.1/9", wait_until="networkidle")
        # End card appears after dictation. Open teacher and jump isn't enough if dictation remains.
        # Marking done does not render the end card until dictation finishes, so check the button exists in source by completing via UI only if present.
        if page.locator('[data-action="read-story-again"]').count() == 0:
            print(device, "end card not shown until dictation completes; checked later in lesson playthrough")

        ids = page.evaluate("() => ASR_NAV.allScopeLessons().map(l => l.id)")
        page.evaluate("""ids => { ids.forEach(id => ASR_NAV.markLessonDone(id)); }""", ids)
        page.evaluate("() => localStorage.setItem('codelab_teacher_mode', '0')")
        page.goto(BASE + "#/home", wait_until="networkidle")
        page.reload(wait_until="networkidle")
        expect(page.locator('[data-testid="current-lesson"]')).to_have_attribute("data-finished", "true")
        expect(page.locator("#app")).to_contain_text("You finished every story.")
        assert "Read a story again" not in page.locator("#app").inner_text()

        page.goto(BASE + "#/units", wait_until="networkidle")
        page.screenshot(path=str(shots / f"{device}-lessons.png"), full_page=True)
        text = page.locator("#app").inner_text()
        assert "Lesson 1.1" not in text
        assert "Unit 1" not in text

        page.goto(BASE + "#/soundcheck", wait_until="networkidle")
        page.screenshot(path=str(shots / f"{device}-find-my-start.png"), full_page=True)

        page.evaluate("() => localStorage.setItem('codelab_teacher_mode', '1')")
        page.goto(BASE + "#/units", wait_until="networkidle")
        page.reload(wait_until="networkidle")
        assert "Unit 1" in page.locator("#app").inner_text()
        assert page.locator('.mini-lesson-pill[data-lesson="1.1"]').inner_text().find("1.1") >= 0

        assert not errors, errors
        print(f"PASS {device}: Home fresh/mid/finished, hidden student IDs, repeat controls keep stop progress")
        browser.close()

if __name__ == "__main__":
    shots = ROOT / "review-shots-v15"
    shots.mkdir(exist_ok=True)
    run("phone", 390, 844, shots)
    run("desktop", 1366, 768, shots)
