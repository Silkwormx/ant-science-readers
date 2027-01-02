#!/usr/bin/env python3
"""All 59 Direct Instruction stages and rendered sound labels, on phone and desktop.
Run: python3 checks/check_direct.py [--device phone|desktop] [--labels-only] [--screenshots DIR]
"""
import argparse
import functools
import http.server
import json
import re
import shutil
import subprocess
import sys
import threading
from collections import Counter
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "checks"))
from check_roadmap import layout, AUDIO_MONITOR
from check_fit import MEASURE


def norm(w):
    return re.sub(r"[^a-z]", "", w.lower())


def word_audio(w):
    return "audio/w_" + norm(w) + ".mp3"


def tokens(text):
    return [x.lower() for x in re.findall(r"[a-z_]+", text, re.I)]


def assert_unique(text, focus, label):
    ts = tokens(text)
    counts = Counter(ts)
    for f in focus:
        key = f.strip("-/ ").lower()
        assert counts[key] <= 1, f"{label}: repeated sound pattern {key!r} in {text!r}"
    for a, b in zip(ts, ts[1:]):
        assert a != b, f"{label}: repeated text in {text!r}"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def load_lessons():
    return [l for p in sorted((ROOT / "data/units").glob("unit*.json"))
            for l in json.loads(p.read_text())["lessons"]]


def run():
    ap = argparse.ArgumentParser()
    ap.add_argument("--device", choices=["phone", "desktop"])
    ap.add_argument("--labels-only", action="store_true")
    ap.add_argument("--direct-only", action="store_true")
    ap.add_argument("--screenshots", type=Path)
    args = ap.parse_args()
    lessons = load_lessons()
    assert len(lessons) == 59
    subprocess.run([sys.executable, str(ROOT / "scripts/build-direct-audio.py"), "--check"], check=True)
    manifest = json.loads((ROOT / "data/direct-audio.json").read_text())
    for fn, text in manifest["text"].items():
        assert "/" not in text, f"Caption audio must not speak slash notation: {fn}"

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/"
    failures = []
    views = 0
    try:
        with sync_playwright() as p:
            try:
                browser = p.chromium.launch()
            except Exception:
                browser = p.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"))
            for device, width, height in [("phone", 390, 844), ("desktop", 1366, 768)]:
                if args.device and args.device != device:
                    continue
                ctx = browser.new_context(viewport={"width": width, "height": height},
                                          is_mobile=device == "phone", has_touch=device == "phone",
                                          reduced_motion="reduce", service_workers="block")
                ctx.add_init_script(AUDIO_MONITOR)
                page = ctx.new_page()
                page.set_default_timeout(5000)
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
                page.goto(base + "#/home", wait_until="networkidle")
                page.evaluate("""() => {
                  ASR.resetAll(); ASR.S().settings.autoplay=false; ASR.save(); ASR.markStarted();
                  window.__requests=[];
                  window.__tts=[];
                  const play=ASR.Snd.play.bind(ASR.Snd);
                  ASR.Snd.play=(src,opts)=>{window.__requests.push(src); return play(src,opts);};
                  if(window.speechSynthesis) speechSynthesis.speak=u=>{window.__tts.push(u.text);};
                }""")

                def guard(fn, label):
                    try:
                        fn()
                    except Exception as e:
                        msg = f"{device} {label}: {str(e).splitlines()[0] if str(e) else type(e).__name__}"
                        failures.append(msg)
                        print("FAIL", msg, flush=True)

                def go(route):
                    page.evaluate("""async r => {
                      if(location.hash!==r) {
                        await new Promise(resolve=>{
                          addEventListener('hashchange',resolve,{once:true});
                          location.hash=r;
                        });
                      }
                    }""", route)
                    page.evaluate("ASR_FIT.refresh()")

                def set_progress(lid):
                    page.evaluate("""id => {
                      ASR.resetAll();
                      ASR.S().settings.autoplay=false;
                      ASR.markStarted();
                      for(const l of ASR_NAV.allScopeLessons()) {
                        if(l.id===id) break;
                        ASR_NAV.markLessonDone(l.id);
                        for(let i=0;i<10;i++) ASR_NAV.markStopDone(l.id,i);
                      }
                      ASR.save();
                    }""", lid)

                def home():
                    go("#/about")
                    go("#/home")

                def shot(lid, name):
                    if args.screenshots and lid in ("1.1", "14.1"):
                        args.screenshots.mkdir(parents=True, exist_ok=True)
                        page.wait_for_timeout(250)
                        page.screenshot(path=str(args.screenshots / f"{device}-lesson-{lid}-{name}.png"))

                if not args.direct_only:
                    seen = set()
                    for l in lessons:
                        lid = l["id"]
                        set_progress(lid)
                        home()
                        if page.locator('[data-testid="current-lesson"]').count() == 0 or \
                           page.locator('[data-testid="current-lesson"]').get_attribute("data-lesson") != lid:
                            if not page.locator('[data-testid="sidebar-tile"]').count():
                                page.locator("#lessons-toggle").click()
                            page.locator(f'[data-testid="dropdown-lesson"][data-lesson="{lid}"], [data-testid="sidebar-tile"][data-lesson="{lid}"]').evaluate_all(
                                "els => els[0] && els[0].click()")

                        def labels():
                            items = page.evaluate("""() => {
                              const out=[];
                              const add=(e,id)=>{if(e&&id)out.push({id,text:e.textContent,
                                focus:ASR_NAV.getScopeLesson(id).focus||[],skill:ASR_NAV.getScopeLesson(id).skill});};
                              document.querySelectorAll('.next-story .sound-focus-chip').forEach(e=>{
                                const parts=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);
                                const text=[];while(parts.nextNode())text.push(parts.currentNode.textContent);
                                add({textContent:text.join(' ')},e.closest('.next-story').dataset.lesson);
                              });
                              document.querySelectorAll('.up-next .up-next-box').forEach(e=>add({
                                textContent:[...e.querySelectorAll('.up-next-skill,.up-next-focus')].map(x=>x.textContent).join(' ')
                              },e.dataset.lesson));
                              document.querySelectorAll('.dropdown-lesson-skill').forEach(e=>{
                                const t=e.closest('[data-lesson]');
                                if(t)add(e,t.dataset.lesson);
                              });
                              return out;
                            }""")
                            assert any(x["id"] == lid for x in items), f"No rendered Home label for {lid}"
                            for item in items:
                                seen.add(item["id"])
                                assert_unique(item["text"], item["focus"], f'{lid} -> {item["id"]}')
                                for f in item["focus"]:
                                    key=f.strip("-/ ").lower()
                                    assert key in tokens(item["text"]), f'{item["id"]}: missing pattern {f} in {item["text"]}'
                        guard(labels, f"labels {lid}")
                        if args.screenshots and device == "phone" and lid == "8.2":
                            args.screenshots.mkdir(parents=True, exist_ok=True)
                            page.screenshot(path=str(args.screenshots / "phone-home-fixed-labels-8.2.png"))

                    print(f"{device}: rendered Home sound labels for {len(seen)} lessons", flush=True)
                    assert len(seen)==59

                if not args.labels_only:
                    def inspect(lid, name, capture=False):
                        nonlocal views
                        views += 1
                        def check():
                            page.evaluate("ASR_FIT.refresh()")
                            m=page.evaluate(MEASURE)
                            from art_prompt_checks import ART_PROMPTS
                            m["errors"].extend(page.evaluate(ART_PROMPTS))
                            assert not m["errors"], m["errors"]
                            assert m["fit"]["pages"] == 1, f'{m["fit"]["pages"]} pages'
                            layout(page, f"{device} {lid} {name}")
                            actions=page.locator(".lesson-footer button:visible")
                            expect(actions).to_have_count(1)
                            expect(page.locator('[data-action="hear-again"]')).to_be_visible()
                            expect(page.locator(".direct-progress")).to_be_visible()
                            outside=page.evaluate("""() => {
                              const v=document.querySelector('.fit-viewport').getBoundingClientRect();
                              return [...document.querySelectorAll('.direct-body *')].filter(e=>{
                                const r=e.getBoundingClientRect();
                                if(!r.width||!r.height)return false;
                                if(r.top<v.top-1||r.bottom>v.bottom+1||r.left<v.left-1||r.right>v.right+1)return true;
                                return e.matches('button') && e.scrollWidth>e.clientWidth+1;
                              }).map(e=>e.className+': '+e.textContent.trim().slice(0,40));
                            }""")
                            assert not outside, f"Direct content clipped: {outside}"
                        guard(check, f"{lid} {name}")
                        if capture:
                            shot(lid,name)

                    def requested():
                        return page.evaluate("window.__requests")

                    def act(selector, expected=None):
                        page.evaluate("window.__requests=[]")
                        page.locator(selector).first.click()
                        if expected:
                            got=requested()
                            assert got and got[0]==expected, f"{selector}: expected {expected}, got {got}"

                    def next_step():
                        page.evaluate("ASR_FIT.refresh()")
                        page.locator('.lesson-footer [data-action="direct-next"]').click()

                    for l in lessons:
                        lid=l["id"]; d=l["direct"]; plan=manifest["lessons"][lid]
                        set_progress(lid)
                        go("#/home")
                        go(f"#/lesson/{lid}/0")
                        from check_intro_stories import continue_if_intro
                        continue_if_intro(page)
                        label=f"direct {lid}"
                        try:
                            expect(page.locator(".direct-body")).to_have_attribute("data-direct","meet")
                            expect(page.locator(".rule-text, .rule-why, .direct-teacher")).to_have_count(0)
                            expect(page.locator(".direct-caption")).to_have_text(d["caption"])
                            assert page.locator(".direct-glyph").all_text_contents()==plan["display"]
                            expected_intro=plan["caption"] + ([] if any("/ph_" in x or x.startswith("audio/sounds/") for x in plan["caption"]) else plan["sounds"])
                            page.evaluate("window.__requests=[]")
                            page.locator('[data-action="hear-again"]').click()
                            assert requested()==expected_intro[:1], (lid,requested(),expected_intro)
                            for src in plan["sounds"]:
                                assert re.fullmatch(r"audio/(?:ph_[a-z]+|sounds/(?:phonemes|snd)/[a-z_]+)\.mp3",src) and (ROOT/src).is_file(),src
                            for src in plan["caption"]:
                                assert (ROOT/src).is_file(),src
                            if plan.get("image"):
                                page.wait_for_function("() => {const i=document.querySelector('.direct-picture img');return i&&i.complete&&i.naturalWidth>0;}")
                            else:
                                expect(page.locator(".direct-planned-label")).to_have_text("Planned image: "+d["keyword"])
                            inspect(lid,"01-meet",True)

                            next_step()
                            expect(page.locator(".direct-word")).to_have_count(len(d["examples"]))
                            assert page.locator(".direct-word").evaluate_all("es=>es.map(e=>e.dataset.word)")==d["examples"]
                            for w in d["examples"]:
                                el=page.locator(f'.direct-word[data-word="{w}"]')
                                assert el.locator(".direct-mark").count()>0, f"{lid}: no highlight in {w}"
                                matched=next((b for b in d["build"] if b["word"]==w),None)
                                if matched and l["unit"]!=5:
                                    assert "".join(el.locator(".direct-mark").all_text_contents())==matched["team"], (lid,w)
                                act(f'.direct-word[data-word="{w}"]',word_audio(w))
                            inspect(lid,"02-examples",True)

                            for i,b in enumerate(d["build"]):
                                next_step()
                                expect(page.locator(".direct-body")).to_have_attribute("data-direct","build")
                                expect(page.locator(".direct-frame")).to_have_attribute("data-word",b["word"])
                                expect(page.locator('.lesson-footer [data-action="direct-next"]')).to_be_disabled()
                                if i==0:
                                    inspect(lid,"03-build",True)
                                    act('[data-action="hear-again"]',word_audio(b["word"]))
                                act(f'.direct-tile[data-team="{b["team"]}"]',word_audio(b["word"]))
                                assert page.locator(".direct-frame").text_content()==b["word"]
                                expect(page.locator('.lesson-footer [data-action="direct-next"]')).to_be_enabled()
                                inspect(lid,f"build-{i+1}-done",i==0)

                            for i,c in enumerate(d["checks"]):
                                next_step()
                                expect(page.locator(".direct-body")).to_have_attribute("data-direct","check")
                                assert page.locator(".direct-choice").all_text_contents()==c["choices"]
                                expect(page.locator('.lesson-footer [data-action="direct-next"]')).to_be_disabled()
                                act('[data-action="hear-again"]',word_audio(c["answer"]))
                                wrong=next(x for x in c["choices"] if x!=c["answer"])
                                for marker in page.locator(".direct-choice .tap-hear-marker").all():
                                    word=marker.evaluate("e=>e.previousElementSibling.dataset.tapWord")
                                    choice=marker.locator("xpath=..")
                                    page.evaluate("window.__requests=[]")
                                    marker.click()
                                    assert requested()==[word_audio(word)], (lid,word,requested())
                                    expect(choice).to_be_enabled()
                                    expect(page.locator('.lesson-footer [data-action="direct-next"]')).to_be_disabled()
                                act(f'.direct-choice[data-choice="{wrong}"]',word_audio(c["answer"]))
                                expect(page.locator(f'.direct-choice[data-choice="{wrong}"]')).to_be_disabled()
                                if i==0: inspect(lid,"04-check",True)
                                act(f'.direct-choice[data-choice="{c["answer"]}"]',word_audio(c["answer"]))
                                if i==len(d["checks"])-1:
                                    assert page.evaluate("id=>ASR_NAV.getStopProgress(id).has(0)",lid)
                                    expect(page.locator('[data-action="next-stop"]')).to_be_enabled()
                                inspect(lid,f"check-{i+1}-done")
                            assert page.evaluate("window.__tts.length")==0, "Unexpected browser speech synthesis"
                        except Exception as e:
                            failures.append(f"{device} {label}: {e}")
                            print("FAIL",device,label,str(e)[:700],flush=True)
                        if lessons.index(l)%10==9:
                            print(f"{device}: checked through {lid}",flush=True)

                    # Teacher Mode keeps the existing rule and explanation.
                    set_progress("1.1")
                    page.evaluate("localStorage.setItem('codelab_teacher_mode','1')")
                    go("#/home")
                    go("#/lesson/1.1/0")
                    def teacher():
                        expect(page.locator(".direct-teacher")).to_have_count(1)
                        expect(page.locator(".direct-teacher .rule-text")).to_have_text(lessons[0]["teaching"]["rule"])
                        expect(page.locator(".direct-teacher .rule-why")).to_contain_text(lessons[0]["teaching"]["why"])
                    guard(teacher,"teacher notes")
                    page.evaluate("localStorage.removeItem('codelab_teacher_mode')")

                if errors:
                    failures.extend(f"{device}: {e}" for e in errors)
                ctx.close()
            browser.close()
    finally:
        server.shutdown()
    print(f"{'FAIL' if failures else 'PASS'}: direct stages and sound labels; {views} direct views; {len(failures)} failures.")
    for f in failures:
        print(f)
    return 1 if failures else 0


if __name__=="__main__":
    sys.exit(run())
