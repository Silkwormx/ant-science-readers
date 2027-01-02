#!/usr/bin/env python3
"""End-to-end verification of all 4 spelling games across all 22 units, plus Review List
scheduling unit tests, Sound Box Fix comparison rules, audio decoding, and layout checks
at 390x844 (phone) and 1366x768 (desktop).

Run: python3 checks/check_spelling_games.py [--screenshots review-shots-v7]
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
import sys as _paged_sys
from pathlib import Path as _PagedPath
_paged_sys.path.insert(0, str(_PagedPath(__file__).resolve().parent))
from paged_checks import install as _install_paged_checks
_install_paged_checks()

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def layout(page, label):
    problems = page.evaluate(r"""() => {
      const out = [];
      const width = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > width + 1) out.push('horizontal page overflow');
      const panel = document.querySelector('#app .panel') || document.querySelector('#app');
      if (!panel) return ['missing panel'];
      const brand = /island[\s_-]*readers?/i;
      const content = document.body.textContent || '';
      if (brand.test(content) || brand.test(document.title)) out.push('old program name in rendered text');
      for (const el of document.body.querySelectorAll('*')) {
        for (const name of ['aria-label', 'aria-description', 'title', 'alt', 'placeholder', 'href']) {
          if (brand.test(el.getAttribute(name) || '')) out.push('old program name in ' + name);
        }
      }
      if (/\bundefined\b/i.test(panel.innerText || '')) out.push('literal undefined in UI');
      for (const el of panel.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < -1 || r.right > width + 1)
          out.push('outside viewport: ' + el.className + ' ' + el.textContent.trim().slice(0, 60));
        if (el.clientWidth && el.scrollWidth > el.clientWidth + 2 && el.tagName !== 'SELECT' && el.tagName !== 'INPUT')
          out.push('text overflow: ' + el.className + ' ' + el.textContent.trim().slice(0, 60));
      }
      for (const parent of panel.querySelectorAll('.sbf-boxes, .sbf-tiles, .pc-options, .game-card-top, .unit-games-links')) {
        const children = [...parent.children].filter(c => c.getBoundingClientRect().width && c.getBoundingClientRect().height);
        for (let i = 0; i < children.length; i++) {
          for (let j = i + 1; j < children.length; j++) {
            const a = children[i].getBoundingClientRect(), b = children[j].getBoundingClientRect();
            if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)
              out.push('overlap in ' + parent.className);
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
  const origPlay = Snd.play;
  Snd.play = function(src, opts) {
    window.testAudio.push(src);
    return origPlay.call(this, src, opts);
  };
});
"""


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()

    subprocess.run(["node", str(ROOT / "scripts/build-spelling.js"), "--check"], check=True)
    data = json.loads((ROOT / "data/spelling-games.json").read_text(encoding="utf-8"))
    units = data["units"]
    assert len(units) == 22, f"Expected 22 units, got {len(units)}"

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

            # 1. Pure unit tests in browser context: comparison rules + Review List spacing scheduler
            ctx = browser.new_context(service_workers="block")
            page = ctx.new_page()
            page.goto(base)
            unit_test_res = page.evaluate(r"""() => {
              const E = window.ASR_SPELLING_ENGINE;
              const R = window.ASR_REVIEW;
              const errs = [];
              const ok = (cond, msg) => { if (!cond) errs.push(msg); };

              // Comparison rules (all 6)
              let r = E.compareAttempt(['a', 't', ''], ['a', 'n', 't'], []);
              ok(!r.ok && r.errorType === 'missing sound' && r.boxes[0].status === 'ok' && r.boxes[1].status === 'fix' && r.boxes[2].status === 'ok',
                 'missing sound rule failed: ' + JSON.stringify(r));

              r = E.compareAttempt(['b', 'a', 'k'], ['b', 'a', 'ck'], []);
              ok(!r.ok && r.errorType === 'wrong grapheme' && r.boxes[0].status === 'ok' && r.boxes[1].status === 'ok' && r.boxes[2].status === 'fix',
                 'wrong grapheme rule failed: ' + JSON.stringify(r));

              r = E.compareAttempt(['j', 'e', 'm'], ['j', 'a', 'm'], []);
              ok(!r.ok && r.errorType === 'wrong vowel' && r.boxes[1].status === 'fix' && r.boxes[0].status === 'ok' && r.boxes[2].status === 'ok',
                 'wrong vowel rule failed: ' + JSON.stringify(r));

              r = E.compareAttempt(['h', 'i', 'l'], ['h', 'i', 'll'], []);
              ok(!r.ok && r.errorType === 'missing letter' && r.boxes[2].status === 'fix' && r.boxes[0].status === 'ok' && r.boxes[1].status === 'ok',
                 'missing letter rule failed: ' + JSON.stringify(r));

              r = E.compareAttempt(['a', 'n', 't', 's'], ['a', 'n', 't'], []);
              ok(!r.ok && r.errorType === 'extra letter' && r.boxes[3].status === 'extra' && r.boxes[0].status === 'ok' && r.boxes[1].status === 'ok' && r.boxes[2].status === 'ok',
                 'extra letter rule failed: ' + JSON.stringify(r));

              r = E.compareAttempt(['d', 'o', 'n', 'w'], ['d', 'o', 'w', 'n'], []);
              ok(!r.ok && r.errorType === 'wrong order' && r.boxes[0].status === 'ok' && r.boxes[1].status === 'ok' && r.boxes[2].status === 'fix' && r.boxes[3].status === 'fix',
                 'wrong order rule failed: ' + JSON.stringify(r));

              // Review List spacing logic across simulated sessions
              const st = R.createReviewState(); // session = 1
              R.recordMiss(st, 'track', 1, 'wrong grapheme');
              ok(st.items.track.dueSession === 2, 'miss should schedule for next session (+1)');
              ok(R.getDue(st).length === 0, 'should not be due in same session');

              R.advanceSession(st); // session = 2
              ok(R.getDue(st).length === 1 && R.getDue(st)[0].word === 'track', 'should be due in session 2');
              let res = R.recordCorrect(st, 'track');
              ok(res.status === 'scheduled' && st.items.track.dueSession === 4 && st.items.track.correctCount === 1,
                 '1st correct should schedule +2 (session 4): ' + JSON.stringify(st.items.track));

              // Same-session second correct must not advance
              res = R.recordCorrect(st, 'track');
              ok(res.status === 'not-due' && st.items.track.correctCount === 1, 'same-session correct must not advance');

              R.advanceSession(st); // session = 3
              ok(R.getDue(st).length === 0, 'not due in session 3');

              R.advanceSession(st); // session = 4
              ok(R.getDue(st).length === 1, 'due in session 4');
              res = R.recordCorrect(st, 'track');
              ok(res.status === 'scheduled' && st.items.track.dueSession === 8 && st.items.track.correctCount === 2,
                 '2nd correct should schedule +4 (session 8): ' + JSON.stringify(st.items.track));

              // Miss again in session 8 -> resets to next session (+1 -> session 9)
              st.session = 8;
              R.recordMiss(st, 'track', 1, 'wrong grapheme');
              ok(st.items.track.correctCount === 0 && st.items.track.dueSession === 9,
                 're-miss must reset count and schedule +1 (session 9)');

              // 3 separate correct sessions: 9 -> 11 -> 15 -> graduates!
              st.session = 9;
              R.recordCorrect(st, 'track');
              ok(st.items.track.dueSession === 11 && st.items.track.correctCount === 1, 'post-reset 1st correct -> 11');
              st.session = 11;
              R.recordCorrect(st, 'track');
              ok(st.items.track.dueSession === 15 && st.items.track.correctCount === 2, 'post-reset 2nd correct -> 15');
              st.session = 15;
              res = R.recordCorrect(st, 'track');
              ok(res.status === 'graduated' && !st.items.track, '3rd separate correct must drop word off list');

              return errs;
            }""")
            assert not unit_test_res, "Unit tests failed: " + "; ".join(unit_test_res)
            print("PASS unit tests: all 6 Sound Box Fix comparison rules + Review List spacing scheduler")

            # 2. Verify every audio clip referenced by spelling-games.json exists and decodes non-silently
            all_words = set()
            all_graphemes = set()
            det_files = []
            for u in units:
                for w in u["words"]:
                    all_words.add(re.sub(r"[^a-z]", "", w["word"].lower()))
                    for g in w["map"]:
                        all_graphemes.add(re.sub(r"[^a-z]", "", g.lower()))
                for c in u.get("choices", []):
                    for it in c["items"]:
                        all_words.add(re.sub(r"[^a-z]", "", it["word"].lower()))
                for di, det in enumerate(u.get("detective", [])):
                    for err in det["errors"]:
                        all_words.add(re.sub(r"[^a-z]", "", err["right"].lower()))
                    det_files.append(f"audio/det_u{u['n']}_{di}.mp3")
                recorded = json.loads((ROOT / "data" / "spelling-dictation-audio.json").read_text(encoding="utf-8"))
                for di, d in enumerate(u.get("dictation", [])):
                    fn = f"dict_u{u['n']}_{di}.mp3"
                    assert recorded.get(fn) == d["sentence"], f"Stale dictation audio: {fn}"
                    det_files.append("audio/" + fn)

            audio_files = (
                ["audio/prompt_spell.mp3"]
                + sorted(f"audio/w_{w}.mp3" for w in all_words)
                + sorted(det_files)
                + sorted(f"audio/ph_{g}.mp3" for g in all_graphemes)
                + sorted(str(f.relative_to(ROOT)) for f in (ROOT / "audio/sounds").rglob("*.mp3"))
            )
            audio_res = page.evaluate(r"""async files => {
              const ac = new AudioContext();
              const bad = [];
              for (const f of files) {
                try {
                  const r = await fetch(f);
                  if (!r.ok) throw new Error('HTTP ' + r.status);
                  const b = await ac.decodeAudioData(await r.arrayBuffer());
                  const ch = b.getChannelData(0);
                  let peak = 0;
                  for (let i = 0; i < ch.length; i += 8) peak = Math.max(peak, Math.abs(ch[i]));
                  if (!b.duration || peak < 0.001) throw new Error('empty or silent');
                } catch (e) { bad.push(f + ': ' + e.message); }
              }
              await ac.close();
              return { count: files.length, bad };
            }""", audio_files)
            assert not audio_res["bad"], f"Audio failures ({len(audio_res['bad'])}): " + "; ".join(audio_res["bad"][:15])
            print(f"PASS audio: all {audio_res['count']} spelling game clips present and non-silent")
            ctx.close()

            # 3. Full playthrough at 390x844 (phone) and 1366x768 (desktop) across all 22 units
            for device, width, height in [("phone", 390, 844), ("desktop", 1366, 768)]:
                mobile = device == "phone"
                context = browser.new_context(
                    viewport={"width": width, "height": height},
                    is_mobile=mobile, has_touch=mobile,
                    reduced_motion="reduce", service_workers="block"
                )
                context.add_init_script(INIT)
                page = context.new_page()
                page.set_default_timeout(6000)
                errors = []
                page.on("console", lambda m: errors.append(f"console {m.type}: {m.text}") if m.type == "error" else None)
                page.on("pageerror", lambda e: errors.append(f"page error: {e}"))
                page.on("requestfailed", lambda r: errors.append(f"failed: {r.url} {r.failure}")
                        if not (r.resource_type == "media" and r.failure and "ERR_ABORTED" in r.failure) else None)
                page.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)

                def shot(name):
                    if args.screenshots and mobile:
                        folder = ROOT / args.screenshots
                        folder.mkdir(parents=True, exist_ok=True)
                        page.evaluate("document.fonts.ready")
                        page.screenshot(path=str(folder / f"{name}.png"), full_page=True)

                def go(route):
                    page.evaluate("""async route => {
                      if (location.hash === route) {
                        window.dispatchEvent(new HashChangeEvent('hashchange'));
                      } else {
                        await new Promise(resolve => {
                          addEventListener('hashchange', resolve, {once: true});
                          location.hash = route;
                        });
                      }
                    }""", route)

                def click(loc):
                    loc.tap() if mobile else loc.click()

                page.goto(base + "#/games")
                expect(page.locator("h1")).to_have_text("Practice Games")
                layout(page, f"{device} games hub")
                shot("01-phone-games-hub")

                # Verify Unit 1 & Unit 2 Landing pages link to per-unit spelling games
                go("#/unit/1")
                expect(page.get_by_role("button", name="Sound Box Fix")).to_be_visible()
                expect(page.get_by_role("button", name="Pattern Choice")).to_be_visible()
                expect(page.get_by_role("button", name="Spelling Detective")).to_be_visible()
                go("#/unit/2")
                expect(page.get_by_role("button", name="Sound Box Fix")).to_be_visible()
                expect(page.get_by_role("button", name="Pattern Choice")).to_have_count(0)

                # Play every unit's Sound Box Fix, Pattern Choice, and Spelling Detective to completion!
                for u in units:
                    un = u["n"]

                    # --- A. Sound Box Fix (all words in unit) ---
                    go(f"#/games/soundbox/{un}")
                    expect(page.locator("h1")).to_have_text("Sound Box Fix")
                    for wi, w in enumerate(u["words"]):
                        gmap = w["map"]
                        # Deliberate single-box error on first word of Unit 1 & Unit 3:
                        if wi == 0 and un in (1, 3):
                            # Fill all boxes right EXCEPT box 1 (wrong tile)
                            wrong_tile = page.evaluate("""expected => {
                              const tiles = [...document.querySelectorAll('.sbf-tiles .letter-tile')].map(b => b.dataset.tile);
                              return tiles.find(t => t !== expected);
                            }""", gmap[1])
                            for bi, g in enumerate(gmap):
                                pick_g = wrong_tile if bi == 1 else g
                                page.locator(f'.sbf-tiles .letter-tile[data-tile="{pick_g}"]').click()
                            before_audio = page.evaluate("testAudio.length")
                            page.get_by_role("button", name="Check spelling").click()
                            # Verify ONLY box 1 is highlighted as fix, and other boxes are ok & NOT cleared!
                            states = page.locator(".sbf-boxes .sbf-box").evaluate_all(
                                "els => els.map(e => ({state: e.dataset.boxState, text: e.textContent}))")
                            assert states[1]["state"] == "fix", f"U{un} box 1 should be fix: {states}"
                            for bi in range(len(gmap)):
                                if bi != 1:
                                    assert states[bi]["state"] == "ok" and states[bi]["text"] == gmap[bi],                                         f"U{un} box {bi} should stay ok & intact: {states}"
                            # Verify isolated phoneme sound replayed
                            played = page.evaluate("n => testAudio.slice(n)", before_audio)
                            expected_sound = page.evaluate("([w, i]) => window.ASR_SOUND(w.map[i], w, i)", [w, 1])
                            assert any(expected_sound in s for s in played), f"Expected phoneme replay {expected_sound}, got {played}"
                            if un == 1:
                                layout(page, f"{device} U1 Sound Box Fix error")
                                shot("03-phone-soundbox-fix-error")
                            # Now fix JUST box 1 (already active) and re-check!
                            page.locator(f'.sbf-tiles .letter-tile[data-tile="{gmap[1]}"]').click()
                            page.get_by_role("button", name="Check spelling").click()
                            expect(page.locator(".sbf-next")).to_be_visible()
                            if un == 1:
                                shot("04-phone-soundbox-fix-solved")
                        else:
                            for g in gmap:
                                page.locator(f'.sbf-tiles .letter-tile[data-tile="{g}"]').click()
                            page.get_by_role("button", name="Check spelling").click()
                            expect(page.locator(".sbf-next")).to_be_visible()
                        page.locator(".sbf-next").click()
                    expect(page.locator(".game-done h2")).to_have_text("Sound Box Fix finished")
                    if un in (1, 11, 22):
                        layout(page, f"{device} U{un} Sound Box Fix done")

                    # --- B. Pattern Choice ---
                    go(f"#/games/choice/{un}")
                    expect(page.locator("h1")).to_have_text("Pattern Choice")
                    sets = u.get("choices", [])
                    if not sets:
                        expect(page.locator(".game-done h2")).to_contain_text(f"No spelling choice set in Unit {un}")
                    else:
                        for si, cs in enumerate(sets):
                            for ii, it in enumerate(cs["items"]):
                                if un == 1 and si == 0 and ii == 0:
                                    # Deliberate wrong pick first
                                    wrong_opt = next(o for o in cs["options"] if o != it["answer"])
                                    page.locator(f'.pc-options .pc-opt[data-option="{wrong_opt}"]').click()
                                    expect(page.locator(".rule-callout")).to_have_class(re.compile("is-highlight"))
                                    layout(page, f"{device} U1 Pattern Choice wrong")
                                    shot("05-phone-pattern-choice")
                                page.locator(f'.pc-options .pc-opt[data-option="{it["answer"]}"]').click()
                                expect(page.locator(".pc-next")).to_be_visible()
                                page.locator(".pc-next").click()
                            expect(page.locator(".game-done h2")).to_contain_text("Finished")
                            if si + 1 < len(sets):
                                page.get_by_role("button", name="Next choice set").click()

                    # --- C. Spelling Detective (all 3 ant-fact sentences per unit) ---
                    go(f"#/games/detective/{un}")
                    expect(page.locator("h1")).to_have_text("Spelling Detective")
                    for di, det in enumerate(u["detective"]):
                        err = det["errors"][0]
                        punctuation = page.locator(".det-sentence").evaluate(r"""el => {
                          const gaps = [];
                          for (const word of el.querySelectorAll('.det-word')) {
                            const text = document.createTreeWalker(word, NodeFilter.SHOW_TEXT).nextNode();
                            if (!text) continue;
                            const s = text.textContent;
                            const pairs = [];
                            const end = /([A-Za-z])([.,])/.exec(s);
                            if (end) pairs.push([text, end.index, text, end.index + 1]);
                            const next = word.nextSibling;
                            if (next && next.nodeType === Node.TEXT_NODE && /^[.,]/.test(next.textContent))
                              pairs.push([text, s.length - 1, next, 0]);
                            for (const [a, i, b, j] of pairs) {
                              const r1 = document.createRange(), r2 = document.createRange();
                              r1.setStart(a, i); r1.setEnd(a, i + 1);
                              r2.setStart(b, j); r2.setEnd(b, j + 1);
                              const x = r1.getBoundingClientRect(), y = r2.getBoundingClientRect();
                              const gap = y.left - x.right;
                              if (Math.abs(gap) > 2 || Math.abs(y.top - x.top) > 2) gaps.push(s + ': ' + gap);
                            }
                          }
                          return {text: el.textContent, gaps};
                        }""")
                        assert punctuation["text"] == det["sentence_with_errors"], punctuation
                        assert not punctuation["gaps"], (device, un, di, punctuation)
                        if un == 1 and di == 0:
                            # Tap a correct word first
                            first_ok = page.locator(".det-sentence .det-word").evaluate_all(
                                "(els, wrong) => els.find(e => e.dataset.word.toLowerCase() !== wrong).dataset.word",
                                err["wrong"].lower()
                            )
                            page.locator(f'.det-sentence .det-word[data-word="{first_ok}"]').first.click()
                            expect(page.locator(".sor-status")).to_contain_text("spelled right")
                        # Tap misspelled word
                        page.locator(f'.det-sentence .det-word[data-word="{err["wrong"]}"]').first.click()
                        if un == 1 and di == 0:
                            # Test inline Sound Box Fix toggle inside Spelling Detective!
                            page.locator(".det-sbf-toggle").click()
                            layout(page, f"{device} U1 Detective inline Sound Box Fix")
                            shot("06-phone-spelling-detective")
                            entry_map = page.evaluate("w => ASR_SPELLING_ENGINE.findWordEntry(w, 1).entry.map", err["right"])
                            for g in entry_map:
                                page.locator(f'.sbf-tiles .letter-tile[data-tile="{g}"]').click()
                            page.get_by_role("button", name="Check spelling").click()
                        else:
                            page.locator(".det-input").fill(err["right"])
                            page.locator(".det-check-btn").click()
                        expect(page.locator(".det-fact-card")).to_be_visible()
                        expect(page.locator(".det-fact-card a.source-link")).to_have_attribute("href", det["fact_source"])
                        if un == 1 and di == 0:
                            shot("07-phone-detective-fact")
                        page.locator(".det-next").click()
                    expect(page.locator(".game-done h2")).to_have_text("Spelling Detective finished")

                # --- D. Review List end-to-end (advance session so missed words are due, then practice!) ---
                page.evaluate("() => { ASR_REVIEW.advanceSession(ASR.S().review); ASR.save(); }")
                go("#/games/review")
                expect(page.locator("h1")).to_have_text("Review List")
                expect(page.locator(".rev-start")).to_be_visible()
                layout(page, f"{device} Review List")
                shot("08-phone-review-list")
                page.locator(".rev-start").click()
                # Complete all due review words using Sound Box Fix
                while True:
                    if page.locator(".game-done").count():
                        break
                    cur_word = page.evaluate("""() => {
                      const st = ASR.S().review;
                      return ASR_REVIEW.getDue(st)[0]?.word || null;
                    }""")
                    if not cur_word:
                        break
                    gmap = page.evaluate("w => ASR_SPELLING_ENGINE.findWordEntry(w).entry.map", cur_word)
                    for g in gmap:
                        page.locator(f'.sbf-tiles .letter-tile[data-tile="{g}"]').click()
                    page.get_by_role("button", name="Check spelling").click()
                    expect(page.locator(".rev-next")).to_be_visible()
                    page.locator(".rev-next").click()
                expect(page.locator(".game-done h2")).to_have_text("All due words reviewed")

                assert not errors, f"{device} browser errors: " + "\n".join(errors)
                print(f"PASS {device} {width}x{height}: all 22 units x (Sound Box Fix, Pattern Choice, Spelling Detective) + Review List completed. 0 errors.")
                context.close()

            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    run()
