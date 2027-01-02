#!/usr/bin/env python3
"""Check that every screen and every stop of all 59 lessons fits without page scrolling.
Run: python3 checks/check_fit.py [--device phone|desktop] [--base-url URL]
"""
import argparse
import concurrent.futures
import functools
import http.server
import json
import shutil
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DEVICES = {"phone": (390, 844), "desktop": (1366, 768)}

MEASURE = r"""() => {
  ASR_FIT.refresh();
  const errors = [];
  const doc = document.scrollingElement;
  if (doc.scrollHeight > innerHeight + 1) errors.push('page height ' + doc.scrollHeight + ' > ' + innerHeight);
  if (/(^|\n)\s*(null|undefined)\s*(\n|$)/.test(document.querySelector('#app').innerText)) errors.push('literal null or undefined in UI');
  if (doc.scrollWidth > innerWidth + 1) errors.push('page width ' + doc.scrollWidth + ' > ' + innerWidth);
  const visible = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const lesson = document.querySelector('.lesson-focus-bar');
  let primary = null;
  if (lesson) {
    const actions = [...document.querySelectorAll('.lesson-footer button')].filter(visible);
    if (actions.length > 1) errors.push('multiple lesson actions: ' + actions.map(e => e.textContent.trim()).join(', '));
    primary = actions[0] || null;
    if (!primary) {
      const choices = [...document.querySelectorAll('.stop-body button, .stop-body input')].filter(visible);
      if (!choices.length) errors.push('no lesson action');
    }
    if (document.querySelector('#lessons-toggle, .site-nav') && 
        [...document.querySelectorAll('#lessons-toggle, .site-nav')].some(visible))
      errors.push('navigation visible inside lesson');
  } else {
    const dropdown = document.querySelector('#lessons-dropdown');
    if (dropdown) {
      primary = dropdown.querySelector('.lessons-close');
    } else if (document.querySelector('#welcome-detail:not([hidden])')) {
      primary = document.querySelector('#welcome-detail .welcome-detail-nav button');
    } else {
      const candidates = [...document.querySelectorAll(
        '.home-main .next-story-start, .home-main .welcome-actions .btn-primary, ' +
        '.fit-content .btn-primary, .home-main .btn-primary')].filter(visible);
      const inView = e => {
        const r=e.getBoundingClientRect(), v=document.querySelector('.fit-viewport');
        const top=v && v.contains(e) ? v.getBoundingClientRect().top : 0;
        const bottom=v && v.contains(e) ? v.getBoundingClientRect().bottom : innerHeight;
        return r.top >= top-1 && r.bottom <= bottom+1;
      };
      primary = candidates.find(inView) || null;
      if (!primary && document.querySelector('.locked-story'))
        primary = document.querySelector('.locked-story button');
      if (!primary && document.querySelector('.fit-pager:not([hidden])')) {
        const pager=[...document.querySelectorAll('.fit-pager button')].filter(e=>visible(e)&&!e.disabled);
        primary=pager[pager.length-1] || null;
      }
      if (!primary) primary=candidates[0] || null;
      if (!primary) {
        primary=[...document.querySelectorAll('#app button, #app a')].filter(visible).find(inView) || null;
      }
    }
  }
  if (primary) {
    const r=primary.getBoundingClientRect();
    if (r.top < -1 || r.left < -1 || r.bottom > innerHeight+1 || r.right > innerWidth+1)
      errors.push('primary action outside viewport: '+primary.textContent.trim().slice(0,60));
    else {
      const hit=document.elementFromPoint(Math.min(innerWidth-1,r.left+r.width/2),Math.min(innerHeight-1,r.top+r.height/2));
      if (hit && hit!==primary && !primary.contains(hit))
        errors.push('primary action covered: '+primary.textContent.trim().slice(0,60)+' by '+hit.className);
    }
  } else if (!lesson) errors.push('no primary action');

  // Home clips overflow, so also detect content hidden inside its main area.
  for (const e of document.querySelectorAll('.home-main, .home-main > *, .home-main .next-story-body > *, .home-main .next-story > *, .home-main .up-next-box')) {
    if (!visible(e) || getComputedStyle(e).display==='contents') continue;
    const r=e.getBoundingClientRect();
    if (r.top < -1 || r.bottom > innerHeight+1)
      errors.push('Home content outside viewport: '+e.className+' '+Math.round(r.top)+'-'+Math.round(r.bottom));
  }
  for (const e of document.querySelectorAll('.home-main')) {
    const m=e.getBoundingClientRect();
    for (const c of e.querySelectorAll('.next-story > *, .next-story-body > *, .up-next-grid > *, .welcome > *, .home-about')) {
      if (!visible(c) || getComputedStyle(c).display==='contents') continue;
      const r=c.getBoundingClientRect();
      if (r.bottom > m.bottom+2 || r.top < m.top-2)
        errors.push('Home content clipped: '+c.className+' '+Math.round(r.top)+'-'+Math.round(r.bottom)+' in '+Math.round(m.top)+'-'+Math.round(m.bottom));
    }
  }
  for (const e of document.querySelectorAll('#app *')) {
    const s=getComputedStyle(e);
    if (!['auto','scroll'].includes(s.overflowY)) continue;
    if (e.scrollHeight <= e.clientHeight+1 || !visible(e)) continue;
    if (!e.closest('.home-sidebar, #lessons-dropdown'))
      errors.push('internal scrolling outside sidebar/dropdown: '+e.className);
  }
  return {errors:[...new Set(errors)],fit:ASR_FIT.state()};
}"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run_job(job):
    base, device, kind, start, end = job
    width, height = DEVICES[device]
    failures, count = [], 0
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch()
        except Exception:
            browser = p.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"))
        ctx = browser.new_context(viewport={"width": width, "height": height},
                                  is_mobile=device == "phone", has_touch=device == "phone",
                                  service_workers="block", reduced_motion="reduce")
        page = ctx.new_page()
        label = [f"{device} initial"]

        def fail(message):
            failures.append(f"{label[0]}: {message}")

        page.on("pageerror", lambda e: fail(f"page error: {e}"))
        page.on("console", lambda m: fail(f"console: {m.text}") if m.type == "error" else None)
        page.goto(base + "#/home", wait_until="networkidle")
        page.evaluate("() => {ASR.S().settings.autoplay=false; ASR.save();}")

        def settle():
            page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")

        def go(route):
            page.evaluate("""r => new Promise(resolve => {
              if (location.hash === r) { ASR_FIT.refresh(); resolve(); return; }
              window.addEventListener('hashchange', () => resolve(), {once:true});
              location.hash = r;
            })""", route)
            settle()

        def check(name):
            nonlocal count
            label[0] = f"{device} {name}"
            settle()
            first = page.evaluate(MEASURE)
            pages = first["fit"]["pages"] if page.locator(".fit-stage").count() else 1
            for i in range(pages):
                if i:
                    page.evaluate("i => ASR_FIT.go(i)", i)
                d = first if not i else page.evaluate("""() => {
                    // Measuring must preserve the current page.
                    return (""" + MEASURE + """)();
                }""")
                count += 1
                for e in d["errors"]:
                    fail((f"page {i+1}/{pages}: " if pages > 1 else "") + e)

        def progress(lid):
            page.evaluate("""id => {
              ASR.resetAll();
              ASR.S().settings.autoplay=false;
              ASR.save();
              for (const l of ASR_NAV.allScopeLessons()) {
                if (l.id === id) break;
                ASR_NAV.markLessonDone(l.id);
                for (let i=0;i<10;i++) ASR_NAV.markStopDone(l.id,i);
              }
              ASR.markStarted();
            }""", lid)

        try:
            if kind == "screens":
                check("new user welcome")
                for i in range(page.locator(".welcome-tile").count()):
                    page.locator(".welcome-tile").nth(i).click()
                    check(f"welcome section {i+1}")
                    page.locator("#welcome-detail .welcome-detail-nav button").first.click()

                for lid in ["1.1", "8.2", "22.2", "22.3"]:
                    progress(lid)
                    go("#/games")
                    go("#/home")
                    check("Home " + lid)
                    page.locator(".next-story-start").wait_for()

                progress("8.2")
                for route in ["#/home", "#lessons", "#/lessons", "#/units"]:
                    go("#/games")
                    go(route)
                    if route == "#/home":
                        page.locator("#lessons-toggle").click()
                    check("Lessons dropdown " + route)
                    page.keyboard.press("Escape")

                for lid, name in [("1.1", "finished lesson reopened"), ("22.3", "locked lesson")]:
                    if device == "desktop":
                        unit = lid.split(".")[0]
                        toggle = page.locator(f'#sidebar-unit-{unit}-button')
                        if toggle.get_attribute("aria-expanded") != "true":
                            toggle.click()
                        page.locator(f'[data-testid="sidebar-tile"][data-lesson="{lid}"]').click()
                    else:
                        page.locator("#lessons-toggle").click()
                        unit = lid.split(".")[0]
                        toggle = page.locator(f'#dropdown-unit-{unit}-button')
                        if toggle.get_attribute("aria-expanded") != "true":
                            toggle.click()
                        page.locator(f'[data-testid="dropdown-lesson"][data-lesson="{lid}"]').click()
                    check(name)

                for route in ["#/games", "#/soundcheck", "#/about", "#/sources", "#/welcome",
                              "#/games/review", "#/games/sprint", "#/games/soundbox/1",
                              "#/games/choice/1", "#/games/detective/1"]:
                    go(route)
                    check(route)
                go("#/home")
                page.locator('[data-home-panel="welcome"]').click()
                check("Home About panel")
                for i in range(page.locator(".home-panel .welcome-tile").count()):
                    page.locator(".home-panel .welcome-tile").nth(i).click()
                    check(f"Home About panel section {i+1}")
                    page.locator("#welcome-detail .welcome-detail-nav button").first.click()
                page.locator('[data-action="home-panel-back"]').click()
                page.locator('[data-home-panel="help"]').click()
                check("Home Help panel")
                page.locator(".home-panel-pager button").last.click()
                check("Home Help panel second page")
                page.locator(".home-panel-pager button").first.click()
                page.get_by_role("button", name="Science sources").click()
                check("Home science sources panel")
                page.locator('[data-action="home-panel-back"]').click()
            else:
                page.evaluate("() => localStorage.setItem('codelab_teacher_mode','1')")
                lessons = page.evaluate("ASR_NAV.allScopeLessons().map(l=>l.id)")
                if len(lessons) != 59:
                    fail(f"expected 59 lessons, found {len(lessons)}")
                for lid in lessons[start:end]:
                    lesson_stops = page.evaluate("id => (ASR_LESSON_ENGINE.findUnitLesson(id) || {lesson:{}}).lesson.stops?.length || 0", lid)
                    if lesson_stops != 10:
                        label[0] = f"{device} lesson {lid}"
                        fail(f"expected 10 stops, found {lesson_stops}")
                    for stop in range(10):
                        go(f"#/lesson/{lid}/{stop}")
                        if not page.locator(".lesson-focus-bar").count():
                            label[0] = f"{device} lesson {lid} stop {stop+1}"
                            fail("lesson did not open")
                            continue
                        actual = page.locator(".lesson-head-card .stop-progress-label").inner_text()
                        if actual != f"Step {stop+1} of 10":
                            label[0] = f"{device} lesson {lid} stop {stop+1}"
                            fail(f"opened different stop: {actual}")
                        check(f"teacher lesson {lid} stop {stop+1}")
        except Exception as e:
            fail(str(e).splitlines()[0] if str(e) else repr(e))
        browser.close()
    return count, failures


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--device", choices=list(DEVICES))
    ap.add_argument("--base-url")
    ap.add_argument("--workers", type=int, default=4)
    args = ap.parse_args()
    server = None
    base = args.base_url
    if not base:
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/"
    jobs = []
    for device in ([args.device] if args.device else DEVICES):
        jobs.append((base, device, "screens", 0, 0))
        for start in range(0, 59, 15):
            jobs.append((base, device, "lessons", start, min(start + 15, 59)))
    failures, total = [], 0
    try:
        with concurrent.futures.ProcessPoolExecutor(max_workers=args.workers) as ex:
            for job, (count, errors) in zip(jobs, ex.map(run_job, jobs)):
                total += count
                failures.extend(errors)
                print(f"{job[1]} {job[2]} {job[3]}-{job[4]}: {count} views, {len(errors)} failures", flush=True)
    finally:
        if server:
            server.shutdown()
    for f in failures:
        print("FAIL", f)
    print(f"{total} views checked; {len(failures)} failures")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
