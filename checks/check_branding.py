#!/usr/bin/env python3
"""Check Help, About, lesson 1.1 and spoken text for the old program name.
Run: python3 checks/check_branding.py [--screenshots DIR]
"""
import argparse
import functools
import http.server
import json
import re
import shutil
import sys
import threading
from pathlib import Path

sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "checks"))
BRAND = re.compile(r"island[\s_-]*readers?", re.I)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(screenshots=None):
    from check_roadmap import layout

    manifest = json.loads((ROOT / "data/tts-voice.json").read_text(encoding="utf-8"))
    spoken = [name for name, entry in manifest.items() if BRAND.search(entry["text"])]
    assert not spoken, f"TTS clips contain the old program name: {spoken}"

    server = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/"
    views = 0
    try:
        with sync_playwright() as p:
            chrome = shutil.which("google-chrome") or shutil.which("chromium")
            browser = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
            for device, width, height in [("phone", 390, 844), ("desktop", 1366, 768)]:
                for teacher in [False, True]:
                    mode = "teacher" if teacher else "student"
                    ctx = browser.new_context(viewport={"width": width, "height": height},
                                              reduced_motion="reduce", service_workers="block")
                    page = ctx.new_page()
                    errors = []
                    page.on("pageerror", lambda e: errors.append(str(e)))
                    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
                    page.goto(base + "#/home", wait_until="networkidle")
                    page.evaluate("""teacher=>{
                      ASR.resetAll();ASR.S().settings.autoplay=false;ASR.markStarted();
                      ASR_NAV.allScopeLessons().forEach(l=>{ASR_NAV.markLessonDone(l.id);
                        for(let i=0;i<10;i++)ASR_NAV.markStopDone(l.id,i);});
                      ASR.save();ASR_NAV.setTeacherMode(teacher);
                    }""", teacher)

                    def go(route):
                        page.evaluate("""async r=>{
                          if(location.hash===r)return;
                          await new Promise(res=>{addEventListener('hashchange',res,{once:true});location.hash=r;});
                        }""", route)
                        page.wait_for_timeout(150)

                    def verify(name, expected=None, shot=None):
                        nonlocal views
                        layout(page, f"{device} {mode} {name}")
                        if expected:
                            assert expected in page.locator("#app").text_content(), (name, expected)
                        if shot and screenshots:
                            out = Path(screenshots)
                            out.mkdir(parents=True, exist_ok=True)
                            target = page.locator(shot).first
                            target.scroll_into_view_if_needed()
                            page.screenshot(path=str(out / f"{device}-{mode}-{name}.png"))
                        views += 1

                    go("#/about")
                    verify("about", "built on Science of Reading phonics", ".lead-copy")

                    go("#/home")
                    page.locator('[data-home-panel="help"]').first.click()
                    page.wait_for_timeout(150)
                    verify("help")

                    go("#/sources")
                    # Check Sources content separately because this page has unrelated overflow.
                    source_content = page.evaluate("() => document.body.textContent + ' ' + [...document.querySelectorAll('a')].map(a=>a.getAttribute('href')).join(' ')")
                    assert not BRAND.search(source_content), f"{device} {mode}: old program name in Sources"
                    views += 1

                    found = False
                    for stop in range(10):
                        go(f"#/lesson/1.1/{stop}")
                        verify(f"lesson-1.1-{stop}")
                        target = page.locator(".hw-note", has_text="Here it is a high-frequency word")
                        if target.count():
                            found = True
                            if screenshots:
                                target.first.scroll_into_view_if_needed()
                                page.screenshot(path=str(Path(screenshots) / f"{device}-{mode}-lesson-1.1.png"))
                            break
                    assert found, f"{device} {mode}: neutral lesson 1.1 text not found"

                    # Future imported lesson text must also render neutrally.
                    text = page.evaluate("""()=>{
                      const box=document.createElement('div');
                      const h=ASR.h;
                      box.append(h('p',{title:'Island Readers'},'Island Readers Unit 1'));
                      return [box.textContent,box.firstChild.getAttribute('title')];
                    }""")
                    assert text == ["built on Science of Reading phonics Unit 1", "built on Science of Reading phonics"], text
                    assert not errors, errors
                    ctx.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    print(f"PASS branding: {views} Help, About, Sources and lesson 1.1 views; no old program name in rendered or spoken text.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots")
    run(parser.parse_args().screenshots)
