#!/usr/bin/env python3
"""Play every practice game and Sound Check on phone and desktop.
Run: python3 checks/check_games.py [--screenshots review-shots-v6]
Requires Python Playwright and Chromium (or installed Google Chrome).
"""
import argparse
import functools
import http.server
import json
import re
import shutil
import subprocess
import threading
import traceback
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def game_data():
    # Read the game definitions from the app itself, without duplicating word lists.
    js = r"""
    const fs = require('fs'), vm = require('vm');
    const c = {window: {ASR: {}}};
    let s = fs.readFileSync(process.argv[1], 'utf8');
    s = s.replace('window.ASR_GAMES = {', 'window.TEST_DATA = {SORT_ROUNDS, SWAP_CHAINS, SPRINT_ITEMS}; window.ASR_GAMES = {');
    vm.runInNewContext(s, c);
    console.log(JSON.stringify(c.window.TEST_DATA));
    """
    return json.loads(subprocess.check_output(
        ["node", "-e", js, str(ROOT / "js/games.js")], text=True))


def layout(page, label):
    problems = page.evaluate(r"""() => {
      const out = [];
      const width = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > width + 1) out.push('horizontal page overflow');
      const panel = document.querySelector('#app .panel');
      if (!panel) return ['missing panel'];
      for (const el of panel.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < -1 || r.right > width + 1)
          out.push('outside viewport: ' + el.textContent.trim().slice(0, 80));
        if (el.clientWidth && el.scrollWidth > el.clientWidth + 2)
          out.push('text overflow: ' + el.className + ' ' + el.textContent.trim().slice(0, 80));
        const children = [...el.children].filter(c => {
          const b = c.getBoundingClientRect();
          return b.width && b.height && !c.closest('svg');
        });
        for (let i = 0; i < children.length; i++) {
          for (let j = i + 1; j < children.length; j++) {
            const a = children[i].getBoundingClientRect(), b = children[j].getBoundingClientRect();
            if (Math.min(a.right,b.right)-Math.max(a.left,b.left) > 1 &&
                Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top) > 1)
              out.push('overlap: ' + children[i].textContent.trim() + ' / ' + children[j].textContent.trim());
          }
        }
      }
      return [...new Set(out)];
    }""")
    assert not problems, label + ": " + "; ".join(problems)


INIT = r"""
window.testAudio = [];
document.addEventListener('DOMContentLoaded', () => {
  const Snd = window.ASR.Snd;
  const original = Snd.play;
  Snd.play = function(src, opts) {
    const entry = {src: src, ok: null};
    window.testAudio.push(entry);
    const p = original.call(this, src, opts);
    Promise.resolve(p).then(ok => { entry.ok = ok; });
    return p;
  };
  document.addEventListener('playing', e => {
    const last = window.testAudio[window.testAudio.length - 1];
    if (last && e.target.currentSrc.endsWith('/' + last.src)) last.started = true;
  }, true);
});
"""


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    data = game_data()
    server = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/"
    failures = []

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
                for name in ["sort", "swap", "sprint", "soundcheck"]:
                    context = browser.new_context(
                        viewport={"width": width, "height": height},
                        is_mobile=mobile, has_touch=mobile,
                        reduced_motion="reduce", service_workers="block")
                    context.add_init_script(INIT)
                    page = context.new_page()
                    page.set_default_timeout(5000)
                    errors = []
                    page.on("console", lambda m: errors.append(f"console {m.type}: {m.text}") if m.type == "error" else None)
                    page.on("pageerror", lambda e: errors.append(f"page error: {e}"))
                    page.on("requestfailed", lambda r: errors.append(f"failed: {r.url} {r.failure}")
                            if not (r.resource_type == "media" and r.failure and "ERR_ABORTED" in r.failure) else None)
                    page.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)

                    def tap(loc):
                        loc.tap() if mobile else loc.click()

                    def shot(label):
                        if args.screenshots and mobile:
                            folder = ROOT / args.screenshots
                            folder.mkdir(parents=True, exist_ok=True)
                            page.evaluate("document.fonts.ready")
                            page.screenshot(path=str(folder / f"games-{label}.png"), full_page=True)

                    def go(route):
                        page.evaluate("""async route => {
                          if (location.hash !== route) await new Promise(resolve => {
                            addEventListener('hashchange', resolve, {once:true});
                            location.hash = route;
                          });
                        }""", route)

                    def audio(loc, expected, manual=True):
                        before = page.evaluate("testAudio.length")
                        if manual:
                            tap(loc)
                        page.wait_for_function("""({before, expected}) =>
                          testAudio.slice(before).some(a => a.src === expected && a.started)""",
                          arg={"before": before, "expected": expected})
                        last = page.evaluate("testAudio[testAudio.length - 1]")
                        assert last["src"] == expected, f"Expected audio {expected}, got {last}"

                    def hub():
                        expect(page.locator("#app h1")).to_have_text("Practice Games")
                        assert page.url.endswith("#/games")

                    def open_game(index):
                        go("#/games")
                        tap(page.locator(".game-card").nth(index))
                        page.locator(".game-stage").wait_for()
                        assert page.url.endswith("#/games/" + name)

                    def check(label):
                        layout(page, f"{device} {name}: {label}")

                    def word_audio(w):
                        return "audio/w_" + "".join(c for c in w.lower() if "a" <= c <= "z") + ".mp3"

                    def exact(selector, text):
                        # Exact matching avoids matching 'tap' within another word.
                        return page.locator(selector).filter(has_text=re.compile("^" + re.escape(text) + "$"))

                    def no_pictures():
                        assert page.locator(".game-stage img, .game-stage canvas, .game-stage picture").count() == 0

                    try:
                        page.goto(base + "#/games")
                        hub()
                        if name == "sort":
                            shot("00-hub")
                            open_game(0)
                            tap(page.locator(".top-row button"))
                            hub()
                            open_game(0)
                            page.go_back()
                            hub()

                            for ri, rd in enumerate(data["SORT_ROUNDS"]):
                                if ri == 0:
                                    open_game(0)
                                else:
                                    tap(page.get_by_role("button", name="Next pattern pair"))
                                seen = []
                                for i in range(len(rd["items"])):
                                    w = page.locator(".sort-word-box").inner_text()
                                    item = next(x for x in rd["items"] if x["w"] == w)
                                    seen.append(w)
                                    no_pictures()
                                    audio(page.locator(".game-stage .speaker-btn"), word_audio(w))
                                    right = 0 if item["side"] == "left" else 1
                                    buckets = page.locator(".bucket-btn")
                                    if i == 0:
                                        check("initial")
                                        if ri == 0:
                                            shot("01-sort")
                                        tap(buckets.nth(1 - right))
                                        expect(page.locator(".game-stage .sor-status")).to_contain_text("try the other bucket")
                                        assert page.locator(".sort-word-box").inner_text() == w
                                        check("wrong answer")
                                        if ri == 0:
                                            shot("02-sort-wrong")
                                    if ri == 0 and i == 1:
                                        # A quick double tap must not skip the following word.
                                        buckets.nth(right).evaluate("e => { e.click(); e.click(); }")
                                    else:
                                        tap(buckets.nth(right))
                                    expect(page.locator(".game-stage .sor-status")).to_contain_text(w + " belongs in")
                                    page.wait_for_timeout(500)
                                assert sorted(seen) == sorted(x["w"] for x in rd["items"])
                                expect(page.locator(".game-done h2")).to_have_text(
                                    f"Sorted {len(rd['items']) - 1} of {len(rd['items'])} on the first try")
                                check("results")
                                if ri == 0:
                                    shot("03-sort-results")
                            assert page.evaluate("ASR.isDone('game_sort')")

                        elif name == "swap":
                            open_game(1)
                            tap(page.locator(".top-row button"))
                            hub()
                            open_game(1)
                            page.go_back()
                            hub()
                            for ci, chain in enumerate(data["SWAP_CHAINS"]):
                                if ci == 0:
                                    open_game(1)
                                else:
                                    tap(page.get_by_role("button", name="Next chain"))
                                for si, st in enumerate(chain["steps"]):
                                    expect(page.locator(".chain-prompt strong")).to_have_text(st["w"])
                                    no_pictures()
                                    audio(page.locator(".game-stage .speaker-btn"), word_audio(st["w"]))
                                    check("step")
                                    if ci == 0 and si == 0:
                                        shot("04-swap")
                                    wrong = next(t for t in st["choices"] if t != st["tile"])
                                    if si == 0:
                                        tap(exact(".game-stage .letter-tile", wrong))
                                        expect(page.locator(".game-stage .sor-status")).to_contain_text("Not that tile")
                                        expect(page.locator(".chain-prompt strong")).to_have_text(st["w"])
                                        check("wrong answer")
                                        if ci == 0:
                                            shot("05-swap-wrong")
                                    audio(exact(".game-stage .letter-tile", st["tile"]), word_audio(st["w"]))
                                expect(page.locator(".game-done h2")).to_have_text(chain["name"] + " chain complete")
                                for w in ["".join(chain["start"])] + [s["w"] for s in chain["steps"]]:
                                    assert w in page.locator(".game-done").inner_text()
                                check("results")
                                if ci == 0:
                                    shot("06-swap-results")
                            assert page.evaluate("ASR.isDone('game_swap')")

                        elif name == "sprint":
                            open_game(2)
                            tap(page.locator(".top-row button"))
                            hub()
                            open_game(2)
                            page.go_back()
                            hub()
                            open_game(2)
                            items = data["SPRINT_ITEMS"]
                            seen = []
                            for i in range(len(items)):
                                counter = (i + 1)
                                expect(page.locator(".game-stage .card-top .hud-label")).to_have_text(
                                    f"Word {counter} of {len(items)}", ignore_case=True)
                                no_pictures()
                                tap(page.locator(".sprint-listen .speaker-btn"))
                                page.wait_for_function("testAudio.length && testAudio[testAudio.length-1].started")
                                src = page.evaluate("testAudio[testAudio.length-1].src")
                                item = next(x for x in items if word_audio(x["w"]) == src)
                                seen.append(item["w"])
                                choices = page.locator(".sprint-choices .choice-btn")
                                assert sorted(choices.all_inner_texts()) == sorted(item["choices"])
                                check("word")
                                if i in (0, 4):
                                    if i == 0:
                                        shot("07-sprint")
                                    wrong = next(c for c in item["choices"] if c != item["w"])
                                    bad = exact(".sprint-choices .choice-btn", wrong)
                                    tap(bad)
                                    expect(bad).to_be_disabled()
                                    expect(page.locator(".game-stage .sor-status")).to_contain_text("try again")
                                    check("wrong answer")
                                    if i == 0:
                                        shot("08-sprint-wrong")
                                good = exact(".sprint-choices .choice-btn", item["w"])
                                if i == 1:
                                    good.evaluate("e => { e.click(); e.click(); }")
                                else:
                                    tap(good)
                                if i + 1 < len(items):
                                    expect(page.locator(".game-stage .card-top .hud-label")).to_have_text(
                                        f"Word {counter + 1} of {len(items)}", ignore_case=True)
                                else:
                                    page.locator(".game-done").wait_for()
                            assert sorted(seen) == sorted(x["w"] for x in items)
                            expect(page.locator(".game-done h2")).to_have_text(
                                f"{len(items)-2} of {len(items)} matched on the first try")
                            check("results")
                            shot("09-sprint-results")
                            tap(page.get_by_role("button", name="Play again"))
                            expect(page.locator(".game-stage .card-top .hud-label")).to_have_text("Word 1 of 10", ignore_case=True)

                            # Timed mode: complete normally for one run.
                            tap(page.get_by_role("button", name="60s Sprint"))
                            expect(page.locator("#sprint-clock")).to_be_visible()
                            check("timed mode")
                            shot("10-sprint-timed")
                            for i in range(len(items)):
                                before = page.evaluate("testAudio.length")
                                tap(page.locator(".sprint-listen .speaker-btn"))
                                page.wait_for_function("n => testAudio.length > n", arg=before)
                                src = page.evaluate("testAudio[testAudio.length-1].src")
                                item = next(x for x in items if word_audio(x["w"]) == src)
                                tap(exact(".sprint-choices .choice-btn", item["w"]))
                                if i + 1 < len(items):
                                    expect(page.locator(".game-stage .card-top .hud-label:not(#sprint-clock)")).to_have_text(
                                        f"Word {i + 2} of {len(items)}", ignore_case=True)
                                else:
                                    page.locator(".game-done").wait_for()
                            expect(page.locator(".game-done h2")).to_have_text("10 of 10 matched on the first try")
                            assert page.evaluate("ASR.isDone('game_sprint')")

                        else:
                            for mode in ["mixed", "correct"]:
                                if mode == "mixed":
                                    go("#/soundcheck")
                                else:
                                    tap(page.get_by_role("button", name="Retake"))
                                    expect(page.locator(".step-counter")).to_have_text("Item 1 of 12")
                                sc = page.evaluate("ASR_DATA.soundCheck.items")
                                if mode == "mixed":
                                    tap(page.get_by_role("button", name="Start Sound Check"))
                                for i, item in enumerate(sc):
                                    expect(page.locator(".step-counter")).to_have_text(f"Item {i+1} of {len(sc)}")
                                    expect(page.locator(".sc-prompt")).to_have_text(item["prompt"])
                                    audio(page.locator(".audio-center .speaker-btn"), item["audio"])
                                    check(f"item {i+1}")
                                    if mode == "mixed" and i == 0:
                                        shot("11-soundcheck")
                                    answer = item["answer"]
                                    if mode == "mixed" and i == 0:
                                        answer = (answer + 1) % len(item["choices"])
                                    tap(page.locator(".choice-grid .choice-btn").nth(answer))
                                    if i + 1 == len(sc):
                                        page.locator(".sc-reco").wait_for()
                                    else:
                                        expect(page.locator(".step-counter")).to_have_text(f"Item {i+2} of {len(sc)}")
                                expect(page.locator("h1")).to_have_text("Your Sound Check profile")
                                pl = page.evaluate("ASR.S().placement")
                                assert pl["done"]
                                if mode == "mixed":
                                    assert pl["bands"]["basics"]["passed"] == 1
                                    assert "Lesson 1.1:" in page.locator(".sc-reco-title").inner_text()
                                    shot("12-soundcheck-results")
                                else:
                                    assert all(b["passed"] == b["total"] for b in pl["bands"].values())
                                    assert "solid" in page.locator(".sc-reco").inner_text()
                                check("results")
                            page.reload()
                            expect(page.locator("h1")).to_have_text("Your Sound Check profile")
                            tap(page.get_by_role("button", name="Back to reading path"))
                            page.locator("#program-roadmap").wait_for()

                        if name != "soundcheck":
                            tap(page.get_by_role("button", name="All Practice Games"))
                            hub()
                            index = ["sort", "swap", "sprint"].index(name)
                            expect(page.locator(".game-card").nth(index)).to_contain_text("Completed")
                            check("hub")
                            if name == "sprint":
                                shot("13-hub-completed")

                        assert not errors, "\n".join(errors)
                        print(f"PASS {device} {width}x{height}: {name}", flush=True)
                    except Exception as e:
                        failures.append(f"{device} {name}")
                        print(f"FAIL {device} {width}x{height}: {name}: {e}", flush=True)
                        if errors:
                            print("Browser errors:\n" + "\n".join(errors), flush=True)
                        traceback.print_exc(limit=3)
                    finally:
                        context.close()

                # Check every referenced audio file can be fetched and decoded.
                words = [x["w"] for rd in data["SORT_ROUNDS"] for x in rd["items"]]
                words += [s["w"] for c in data["SWAP_CHAINS"] for s in c["steps"]]
                words += [x["w"] for x in data["SPRINT_ITEMS"]]
                if device == "desktop":
                    context = browser.new_context(service_workers="block")
                    page = context.new_page()
                    page.goto(base)
                    files = sorted(set("audio/w_" + w + ".mp3" for w in words))
                    result = page.evaluate("""async files => {
                      files = files.concat(ASR_DATA.soundCheck.items.map(x => x.audio));
                      const ac = new AudioContext();
                      const bad = [];
                      for (const f of files) {
                        try {
                          const r = await fetch(f);
                          if (!r.ok) throw new Error('HTTP ' + r.status);
                          const b = await ac.decodeAudioData(await r.arrayBuffer());
                          const samples = b.getChannelData(0);
                          let peak = 0;
                          for (const s of samples) peak = Math.max(peak, Math.abs(s));
                          if (!b.duration || peak < 0.001) throw new Error('empty or silent audio');
                        } catch(e) { bad.push(f + ': ' + e.message); }
                      }
                      await ac.close();
                      return {count:files.length, bad};
                    }""", files)
                    context.close()
                    if result["bad"]:
                        failures.append("audio")
                        print("FAIL audio:", result["bad"])
                    else:
                        print(f"PASS audio: {result['count']} game and Sound Check files loaded and decoded")

                # Exercise timer expiry and leaving a timed game with the browser Back button.
                context = browser.new_context(
                    viewport={"width": width, "height": height},
                    is_mobile=mobile, has_touch=mobile, service_workers="block")
                page = context.new_page()
                timer_errors = []
                page.on("pageerror", lambda e: timer_errors.append(str(e)))
                try:
                    page.clock.install()
                    page.goto(base + "#/games/sprint")
                    page.get_by_role("button", name="60s Sprint").click()
                    page.clock.run_for(61000)
                    expect(page.locator(".game-done")).to_be_visible()
                    layout(page, device + " timed expiry")
                    page.get_by_role("button", name="All Practice Games").click()
                    expect(page.locator("h1")).to_have_text("Practice Games")
                    page.locator(".game-card").nth(2).click()
                    page.get_by_role("button", name="60s Sprint").click()
                    page.go_back()
                    expect(page.locator("h1")).to_have_text("Practice Games")
                    before = page.evaluate("JSON.stringify(ASR.S().progress.activities)")
                    page.clock.run_for(61000)
                    expect(page.locator("h1")).to_have_text("Practice Games")
                    after = page.evaluate("JSON.stringify(ASR.S().progress.activities)")
                    assert before == after, "Abandoned timed game recorded completion after leaving"
                    assert not timer_errors, timer_errors
                    print(f"PASS {device} {width}x{height}: sprint timer and exit", flush=True)
                except Exception as e:
                    failures.append(f"{device} timer")
                    print(f"FAIL {device} {width}x{height}: sprint timer and exit: {e}", flush=True)
                finally:
                    context.close()
            browser.close()
    finally:
        server.shutdown()
    if failures:
        raise SystemExit("Failed: " + ", ".join(failures))


if __name__ == "__main__":
    run()
