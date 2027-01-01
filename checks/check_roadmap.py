#!/usr/bin/env python3
"""Check the program roadmap on phone and desktop.
Run: python3 checks/check_roadmap.py [--screenshots review-shots-v6]
Requires Python Playwright and Chromium (or installed Google Chrome).
"""
import argparse
import functools
import http.server
import json
import shutil
import subprocess
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = {
    "1.1": "ep01",
    "3.1": "ep02",
    "5.1": "ep03",
    "9.1": "ep04",
    "11.2": "ep05",
}
STORAGE_KEY = "ant_science_readers_v1"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def layout(page, label):
    problems = page.evaluate("""() => {
      const problems = [];
      const width = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > width + 1)
        problems.push('Page overflows horizontally');
      const els = document.querySelectorAll(
        '.unit-tile, .unit-tile summary, .unit-tile summary *, .unit-lesson, ' +
        '.unit-lesson *, .unit-outcome, .lesson-bar, .lesson-bar *, .prog-wrap, .prog-wrap *');
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < -1 || r.right > width + 1)
          problems.push('Outside viewport: ' + el.className + ' ' + el.textContent.slice(0, 70));
        if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0)
          problems.push('Text overflow: ' + el.className + ' ' + el.textContent.slice(0, 70));
      }
      for (const parent of document.querySelectorAll('.unit-tile summary, .unit-lesson')) {
        const children = [...parent.children].filter(e => e.getBoundingClientRect().width);
        for (let i = 0; i < children.length; i++) {
          for (let j = i + 1; j < children.length; j++) {
            const a = children[i].getBoundingClientRect(), b = children[j].getBoundingClientRect();
            if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)
              problems.push('Overlap in ' + parent.className + ': ' + parent.textContent.slice(0, 70));
          }
        }
      }
      return problems;
    }""")
    assert not problems, label + ": " + "\n".join(problems)


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    subprocess.run(["node", str(ROOT / "scripts/build-scope.js"), "--check"], check=True)
    scope = json.loads((ROOT / "data/scope-and-sequence.json").read_text())
    lessons = [l for u in scope["units"] for l in u["lessons"]]
    by_id = {l["id"]: l for l in lessons}
    assert len(by_id) == len(lessons), "Duplicate lesson IDs"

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
                if not chrome:
                    raise
                browser = p.chromium.launch(executable_path=chrome)

            for device, width, height in [("phone", 390, 844), ("desktop", 1366, 768)]:
                mobile = device == "phone"
                context = browser.new_context(
                    viewport={"width": width, "height": height},
                    is_mobile=mobile, has_touch=mobile,
                    reduced_motion="reduce", service_workers="block")
                context.add_init_script("""if (!localStorage.getItem('ant_science_readers_v1')) {
                  localStorage.setItem('ant_science_readers_v1', JSON.stringify({
                    v: 1, settings: {autoplay: false},
                    progress: {v: 1, activities: {}}
                  }));
                }""")
                page = context.new_page()
                errors = []
                page.on("console", lambda m: errors.append(f"console {m.type}: {m.text}") if m.type == "error" else None)
                page.on("pageerror", lambda e: errors.append(f"page error: {e}"))
                page.on("requestfailed", lambda r: errors.append(f"failed: {r.url} {r.failure}")
                        if not (r.failure and "ERR_ABORTED" in r.failure and r.resource_type == "media") else None)
                page.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)

                def go(route="#/"):
                    page.evaluate("""async route => {
                      if (location.hash === route || (route === '#/' && !location.hash)) {
                        window.dispatchEvent(new HashChangeEvent('hashchange'));
                      } else {
                        await new Promise(resolve => {
                          window.addEventListener('hashchange', resolve, {once: true});
                          location.hash = route;
                        });
                      }
                    }""", route)

                def tap(locator):
                    if mobile:
                        locator.tap()
                    else:
                        locator.click()

                def shot(name, locator=None, full=False):
                    if not args.screenshots:
                        return
                    folder = ROOT / args.screenshots
                    folder.mkdir(parents=True, exist_ok=True)
                    path = folder / f"{device}-{name}.png"
                    # Load lazy images before capturing long pages.
                    page.evaluate("""async () => {
                      document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager');
                      await document.fonts.ready;
                    }""")
                    page.wait_for_load_state("networkidle")
                    if locator is not None:
                        locator.screenshot(path=str(path))
                    else:
                        page.screenshot(path=str(path), full_page=full)

                page.goto(base)
                page.locator("#program-roadmap").wait_for()
                assert page.evaluate("window.ASR_SCOPE") == scope, "Browser data differs from curriculum JSON"
                assert page.locator(".side-start").inner_text() == "Start Lesson 1.1"
                shot("01-home")

                available = page.evaluate("Object.keys(window.ASR_LESSONS)")
                mapped = page.evaluate("""() => Object.fromEntries(window.ASR_DATA.unit1.lessons
                    .filter(l => window.ASR_LESSONS[l.id]).map(l => [l.code, l.id]))""")
                for code, internal in EXPECTED.items():
                    assert mapped.get(code) == internal, f"Missing built lesson {code}"
                assert set(mapped.values()) == set(available), "A built lesson is not mapped to the curriculum"

                for route in ["#/", "#/about"]:
                    go(route)
                    units = page.locator(".unit-tile").evaluate_all("els => els.map(e => Number(e.dataset.unit))")
                    assert units == [u["n"] for u in scope["units"]], f"{route}: wrong unit order"
                    for u in scope["units"]:
                        tile = page.locator(f'.unit-tile[data-unit="{u["n"]}"]')
                        summary = tile.locator("summary").inner_text()
                        assert u["name"] in summary and u["patterns"] in summary
                        if route == "#/":
                            tap(tile.locator("summary"))
                        else:
                            tile.locator("details").evaluate("e => e.open = true")
                        ids = tile.locator("[data-lesson]").evaluate_all("els => els.map(e => e.dataset.lesson)")
                        assert ids == [l["id"] for l in u["lessons"]]

                    assert page.locator(".unit-grid [data-lesson]").count() == len(lessons)
                    for l in lessons:
                        row = page.locator(f'.unit-grid [data-lesson="{l["id"]}"]')
                        text = row.inner_text()
                        for value in [l["id"], l["topic"], l["title"]]:
                            assert value in text, f"{route} {l['id']}: missing {value}"
                        if l["id"] in mapped:
                            link = row.locator("a.unit-lesson")
                            assert link.count() == 1
                            assert link.get_attribute("href") == "#/lesson/" + l["id"]
                            assert "Coming soon" not in text
                        else:
                            assert "Coming soon" in text
                            assert row.locator("a, button, input, [href], [tabindex], [role=button], [role=link]").count() == 0
                    layout(page, f"{device} {route} expanded")
                    for code in ["1.2", lessons[-1]["id"]]:
                        before = page.url
                        tap(page.locator(f'.unit-grid [data-lesson="{code}"] .unit-lesson'))
                        page.wait_for_timeout(50)
                        assert page.url == before and page.locator(".lesson-bar").count() == 0

                    if route == "#/":
                        if args.screenshots:
                            page.locator('[data-unit="1"]').evaluate("e => e.scrollIntoView({block: 'start'})")
                            page.evaluate("window.scrollBy(0, -12)")
                            shot("02-roadmap-unit-1")
                        shot("03-unit-11", page.locator('[data-unit="11"]'))
                        shot("04-unit-22", page.locator('[data-unit="22"]'))
                        shot("05-roadmap-full", page.locator("#program-roadmap"))
                        page.locator(".unit-tile details").evaluate_all("els => els.forEach(e => e.open = false)")
                        if device == "desktop":
                            page.locator('[data-unit="1"] details').evaluate("e => e.open = true")
                            page.locator('[data-unit="2"] details').evaluate("e => e.open = true")
                        page.evaluate("window.scrollTo(0, 0)")
                        shot("06-home-full", full=True)
                        layout(page, f"{device} collapsed")
                        page.locator("#program-roadmap").evaluate("e => e.scrollIntoView({block: 'start'})")
                        shot("07-roadmap")
                    else:
                        page.locator('[data-unit="22"]').evaluate("e => e.scrollIntoView({block: 'start'})")
                        shot("10-about-last-unit")
                        page.locator(".unit-tile details").evaluate_all("els => els.forEach(e => e.open = false)")
                        page.locator('[data-unit="1"] details').evaluate("e => e.open = true")
                        page.evaluate("window.scrollTo(0, 0)")
                        shot("09-about")
                        shot("11-about-full", full=True)

                # Each built lesson opens from its roadmap tile and renders every step.
                for code, internal in EXPECTED.items():
                    go("#/")
                    title = by_id[code]["title"]
                    unit = code.split(".")[0]
                    tile = page.locator(f'[data-unit="{unit}"]')
                    tap(tile.locator("summary"))
                    tap(tile.locator(f'[data-lesson="{code}"] a'))
                    page.locator(".lesson-bar").wait_for()
                    assert page.url.endswith("#/lesson/" + code)
                    assert page.locator(".lesson-bar-title").inner_text() == title
                    assert page.locator(".lesson-bar .hud-label").inner_text().lower() == f"lesson {code} · {by_id[code]['topic']}".lower()
                    audio = page.evaluate("""async internal => {
                      const a = new Audio(window.ASR_LESSONS[internal].hookAudio);
                      a.muted = true;
                      try {
                        await a.play();
                        await new Promise(r => setTimeout(r, 150));
                        return {duration: a.duration, error: a.error && a.error.code};
                      } catch (e) { return {error: String(e)}; }
                      finally { a.pause(); }
                    }""", internal)
                    assert not audio.get("error") and audio.get("duration", 0) > 0, f"{code} audio: {audio}"
                    if mobile and code == "11.2":
                        shot("08-lesson-11-2")
                    for step in range(6):
                        tap(page.locator(".step-rail button").nth(step))
                        assert page.locator(".step-count").inner_text() == f"{step + 1} / 6"
                        layout(page, f"{device} lesson {code} step {step + 1}")
                    go("#/lesson/" + internal)
                    assert page.locator(".lesson-bar-title").inner_text() == title

                # Unbuilt or unknown routes safely return home.
                for code in [l["id"] for l in lessons if l["id"] not in mapped] + ["unknown", "constructor"]:
                    go("#/lesson/" + code)
                    page.locator("#program-roadmap").wait_for()
                    assert page.url.endswith("#/"), f"Unbuilt route {code} did not return home"

                for topic in page.evaluate("window.ASR_DATA.topics.map(t => t.id)"):
                    go("#/topic/" + topic)
                    assert page.locator(".panel h1").count() == 1
                    layout(page, f"{device} topic {topic}")
                go("#/topic/ants")
                shot("12-topic-ants", full=True)

                for route in ["#/games", "#/sources", "#/soundcheck"]:
                    go(route)
                    text = page.locator("#app").inner_text()
                    assert "Unit 1 Practice" not in text and "Unit 1:" not in text if route != "#/games" else "Unit 1 Practice" not in text, f"Stale Unit 1 label on {route}"

                # Complete each lesson through its check screen, then verify saved progress.
                page.evaluate("""() => {
                  localStorage.setItem('ant_science_readers_v1', JSON.stringify({
                    v: 1, settings: {autoplay: false},
                    progress: {v: 1, unit: 'unit1-ants', activities: {
                      lesson_ep01: {id:'lesson_ep01', stars:3, completed:true, attempts:1}
                    }},
                    placement: {done:true, bands:{digraphs:{passed:0,total:2,needsLab:true}}}
                  }));
                }""")
                page.goto(base + "#/")
                page.reload()
                page.locator(".prog-wrap").wait_for()
                assert "1 of 5 available lessons" in page.locator(".prog-wrap").inner_text()
                assert page.locator(".side-start").inner_text() == "Continue Lesson 3.1"
                assert page.locator('[data-lesson="1.1"] .unit-lesson-status').text_content() == "Done"
                go("#/soundcheck")
                assert "Lesson 3.1:" in page.locator(".sc-reco-title").inner_text()

                entries = list(EXPECTED.items())
                for i, (code, internal) in enumerate(entries):
                    go(f"#/lesson/{code}/5")
                    checks = page.evaluate("id => window.ASR_LESSONS[id].checks", internal)
                    for q in checks:
                        tap(page.locator(".choice-stack .choice-btn").nth(q["answer"]))
                        tap(page.locator(".sor-nav button").last)
                    assert page.locator("h1").inner_text() == f"Lesson {code} complete"
                    if i + 1 < len(entries):
                        nxt = entries[i + 1][0]
                        button = page.get_by_role("button", name=f"Start Lesson {nxt}", exact=True)
                        tap(button)
                        page.locator(".lesson-bar").wait_for()
                        expect(page.locator(".lesson-bar-title")).to_have_text(by_id[nxt]["title"])
                go("#/")
                assert "5 of 5 available lessons" in page.locator(".prog-wrap").inner_text()
                assert page.locator(".side-start").inner_text() == "Review Lesson 1.1"

                assert not errors, f"{device}: " + "\n".join(errors)
                print(f"{device} {width}x{height}: {len(scope['units'])} units, {len(lessons)} lessons, "
                      f"{len(mapped)} built lessons; Home, About, topics, progress and routing passed. "
                      "No console errors, failed requests or layout errors.")
                context.close()

            # Verify the new service worker precaches the generated data and works offline.
            context = browser.new_context()
            page = context.new_page()
            page.goto(base)
            cached = page.evaluate("""async () => {
              await navigator.serviceWorker.ready;
              const keys = await caches.keys();
              const cache = await caches.open(keys[0]);
              return {keys, scope: !!(await cache.match('./js/scope-data.js'))};
            }""")
            assert cached == {"keys": ["asr-20270101-v9"], "scope": True}, cached
            page.reload()
            context.set_offline(True)
            page.reload()
            page.locator("#program-roadmap").wait_for()
            assert page.locator(".unit-tile").count() == len(scope["units"])
            print("Service worker: new cache contains roadmap data; offline load passed.")
            context.close()
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    run()
