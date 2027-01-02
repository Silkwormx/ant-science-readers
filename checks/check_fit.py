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
sys.path.insert(0, str(ROOT / "checks"))
from art_prompt_checks import ART_PROMPTS
DEVICES = {"phone": (390, 844), "desktop": (1366, 768)}

MEASURE = r"""() => {
  ASR_FIT.refresh();
  const errors = [];
  const doc = document.scrollingElement;
  if (doc.scrollHeight > innerHeight + 1) errors.push('page height ' + doc.scrollHeight + ' > ' + innerHeight);
  if (/(^|\n)\s*(null|undefined)\s*(\n|$)/.test(document.querySelector('#app').innerText)) errors.push('literal null or undefined in UI');
  if (doc.scrollWidth > innerWidth) errors.push('page width ' + doc.scrollWidth + ' > ' + innerWidth);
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
  const shown = e => {
    if (!visible(e) || e.closest('.visually-hidden, [hidden]')) return false;
    const r=e.getBoundingClientRect(), s=getComputedStyle(e);
    return r.width>2 && r.height>2 && s.display!=='none' && s.display!=='contents' && e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
  };
  const name = e => (e.className && typeof e.className==='string' ? '.'+e.className.trim().split(/\s+/).join('.') : e.tagName.toLowerCase())
    + '(' + (e.textContent||'').trim().replace(/\s+/g,' ').slice(0,35) + ')';
  const overlap = (a,b) => {
    const x=Math.min(a.right,b.right)-Math.max(a.left,b.left);
    const y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
    return x>1 && y>1 ? [Math.round(x),Math.round(y)] : null;
  };
  // Compare top-bar children and the text and controls inside them.
  // Text can overflow its own box without moving that box.
  for (const bar of document.querySelectorAll('#app header.site-bar, #app .lesson-direction')) {
    if (!shown(bar)) continue;
    const inMenu=e=>!!e.closest('#lessons-dropdown');
    const tops=[...bar.children].filter(e=>shown(e)&&!inMenu(e));
    for(let i=0;i<tops.length;i++) for(let j=i+1;j<tops.length;j++) {
      const hit=overlap(tops[i].getBoundingClientRect(),tops[j].getBoundingClientRect());
      if(hit) errors.push('top bar overlap '+hit[0]+'x'+hit[1]+'px: '+name(tops[i])+' / '+name(tops[j]));
    }
    const parts=[];
    const br=bar.getBoundingClientRect();
    for(const e of bar.querySelectorAll('*')) {
      if(!shown(e) || inMenu(e)) continue;
      if(e.parentElement && e.parentElement.closest('button, select, svg')) continue;
      if(e.matches('button, select, a, input, progress, svg')) {
        parts.push({e,r:e.getBoundingClientRect()});
        continue;
      }
      for(const n of e.childNodes) {
        if(n.nodeType!==Node.TEXT_NODE || !n.textContent.trim()) continue;
        const range=document.createRange();range.selectNodeContents(n);
        for(const rect of range.getClientRects()) {
          let r={left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom};
          const cs=getComputedStyle(e);
          if(cs.overflowX!=='visible' || cs.overflowY!=='visible') {
            const c=e.getBoundingClientRect();
            r={left:Math.max(r.left,c.left),right:Math.min(r.right,c.right),top:Math.max(r.top,c.top),bottom:Math.min(r.bottom,c.bottom)};
          }
          if(r.right-r.left>1 && r.bottom-r.top>1) parts.push({e,r});
        }
      }
    }
    for(let i=0;i<parts.length;i++) {
      const a=parts[i];
      if(a.r.left<br.left-1 || a.r.right>br.right+1 || a.r.top<br.top-1 || a.r.bottom>br.bottom+1)
        errors.push('top bar content outside bar: '+name(a.e));
      for(let j=i+1;j<parts.length;j++) {
        const b=parts[j];
        if(a.e===b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
        const hit=overlap(a.r,b.r);
        if(hit) errors.push('top bar content overlap '+hit[0]+'x'+hit[1]+'px: '+name(a.e)+' / '+name(b.e));
      }
    }
  }

  // Wrapped rows and grouped controls should stay close together.
  const roots=lesson ? [...document.querySelectorAll('.stop-body')] : [...document.querySelectorAll('.fit-content, .home-main')];
  for(const root of roots) {
    for(const box of [root,...root.querySelectorAll('*')]) {
      if(box.children.length<2 || !shown(box)) continue;
      const cs=getComputedStyle(box);
      if(!['flex','inline-flex','grid','inline-grid'].includes(cs.display)) continue;
      const children=[...box.children].filter(e=>shown(e) && !['absolute','fixed'].includes(getComputedStyle(e).position));
      if(children.length<2) continue;
      const rows=[];
      for(const item of children.map(e=>({e,r:e.getBoundingClientRect()})).sort((a,b)=>a.r.top-b.r.top)) {
        const row=rows[rows.length-1];
        if(row && item.r.top < row.bottom-1) row.bottom=Math.max(row.bottom,item.r.bottom);
        else rows.push({top:item.r.top,bottom:item.r.bottom,e:item.e});
      }
      const declared=parseFloat(cs.rowGap)||0;
      const limit=Math.max(64,declared+24);
      for(let i=1;i<rows.length;i++) {
        const gap=rows[i].top-rows[i-1].bottom;
        // Bottom navigation in the welcome detail is intentionally pinned there.
        if(box.matches('.welcome-detail') && rows[i].e.matches('.welcome-detail-steps')) continue;
        if(gap>limit)
          errors.push('abnormal gap '+Math.round(gap)+'px in '+name(box)+': '+name(rows[i-1].e)+' / '+name(rows[i].e));
      }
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


OVERFLOW = r"""expected => {
  const width=Math.min(innerWidth,expected || innerWidth);
  const errors=[];
  for(const d of new Set([document.documentElement,document.scrollingElement,document.body])) {
    if(d && d.scrollWidth>width)
      errors.push('horizontal overflow: '+d.tagName.toLowerCase()+' scrollWidth '+d.scrollWidth+' > '+width);
  }
  // Hidden pages remain in the DOM; every page is checked when it is displayed.
  function shownHere(e,r) {
    if(e.closest('[hidden], .visually-hidden, script, style')) return false;
    if(e.checkVisibility && !e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) return false;
    const pane=e.closest('.fit-content');
    if(pane && pane.parentElement) {
      const v=pane.parentElement.getBoundingClientRect();
      if(r.bottom<=v.top+0.5 || r.top>=v.bottom-0.5) return false;
    }
    return true;
  }
  const outside=[];
  for(const e of document.body.querySelectorAll('*')) {
    const r=e.getBoundingClientRect();
    if(!r.width || !r.height) continue;
    if(r.right<=width+0.5) continue;
    if(!shownHere(e,r)) continue;
    outside.push(e);
  }
  const set=new Set(outside);
  for(const e of outside) {
    if(set.has(e.parentElement)) continue;
    const r=e.getBoundingClientRect();
    const cls=typeof e.className==='string' && e.className ? '.'+e.className.trim().split(/\s+/).join('.') : '';
    errors.push('horizontal overflow: '+e.tagName.toLowerCase()+cls+' right '+Math.round(r.right)+' > '+width+
      ' ('+(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,70)+')');
  }
  // Text itself can spill out even when its containing element stays in bounds.
  const walker=document.createTreeWalker(document.querySelector('#app'),NodeFilter.SHOW_TEXT);
  while(walker.nextNode()) {
    const n=walker.currentNode, e=n.parentElement;
    if(!e || !n.textContent.trim() || set.has(e)) continue;
    const range=document.createRange();range.selectNodeContents(n);
    const right=Math.max(0,...[...range.getClientRects()].filter(r=>r.width && r.height && shownHere(e,r)).map(r=>r.right));
    if(right>width+0.5) {
      let ancestor=e.parentElement, covered=false;
      while(ancestor){if(set.has(ancestor)){covered=true;break;}ancestor=ancestor.parentElement;}
      if(!covered) errors.push('horizontal overflow: text right '+Math.round(right)+' > '+width+
        ' ('+n.textContent.trim().replace(/\s+/g,' ').slice(0,70)+')');
    }
  }
  return [...new Set(errors)];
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
                d["errors"] = list(dict.fromkeys(d["errors"] + page.evaluate(OVERFLOW, width)))
                if not i:
                    d["errors"].extend(page.evaluate(ART_PROMPTS))
                if "sources" in name.lower():
                    d["errors"].extend(page.evaluate("""() => {
                      const errors=[];
                      const expected=[];
                      for(const u of Object.values(ASR_UNITS || {})) {
                        for(const l of u.lessons || [])
                          for(const f of (l.passage && l.passage.facts) || [])
                            if(f.source) expected.push(f.source);
                        for(const s of (u.intro_story && u.intro_story.sources) || [])
                          expected.push(s.url);
                      }
                      const links=[...document.querySelectorAll('.sources-list a')];
                      if(!links.length) errors.push('Sources has no links');
                      for(const a of links) {
                        const text=a.textContent.trim();
                        if(!text || text.includes('://') || text.toLowerCase().startsWith('www.'))
                          errors.push('Sources link has no short label: '+text);
                        if(!expected.includes(a.getAttribute('href')))
                          errors.push('Sources link changed destination: '+a.getAttribute('href'));
                        const r=a.getBoundingClientRect();
                        const card=a.closest('.card');
                        const v=a.closest('.fit-viewport');
                        if(v) {
                          const vr=v.getBoundingClientRect();
                          if(r.bottom<=vr.top+0.5 || r.top>=vr.bottom-0.5) continue;
                        }
                        if(card && r.width && r.height) {
                          const c=card.getBoundingClientRect();
                          if(r.right>c.right+0.5 || r.left<c.left-0.5)
                            errors.push('Sources link outside card: '+text);
                          const range=document.createRange();range.selectNodeContents(a);
                          for(const t of range.getClientRects())
                            if(t.right>c.right+0.5 || t.left<c.left-0.5)
                              errors.push('Sources text outside card: '+text);
                        }
                      }
                      return [...new Set(errors)];
                    }"""))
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
                    if route.startswith("#/games/"):
                        # Check the returned hub immediately, before fit.js runs,
                        # and again after the screen settles.
                        page.evaluate("""config => {
                          const measure = new Function('return (' + config.overflow + ')')();
                          window.returnedHubErrors = null;
                          window.addEventListener('hashchange', () => {
                            queueMicrotask(() => {
                              const errors = measure(config.width);
                              if (location.hash !== '#/games' || !document.querySelector('#games-unit-select'))
                                errors.push('did not return to Practice Games hub');
                              window.returnedHubErrors = errors;
                            });
                          }, {once:true});
                        }""", {"overflow": OVERFLOW, "width": width})
                        page.evaluate("ASR_FIT.go(0)")
                        settle()
                        page.get_by_role("button", name="Practice Games", exact=True).click()
                        page.wait_for_function("Array.isArray(window.returnedHubErrors)")
                        name = "hub after returning from " + route
                        label[0] = device + " " + name + " (initial)"
                        for error in page.evaluate("window.returnedHubErrors"):
                            fail(error)
                        check(name)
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
                n = 1
                while True:
                    more = page.locator(".home-panel-pager button").last
                    if more.is_disabled():
                        break
                    more.click()
                    n += 1
                    check(f"Home science sources panel {n}")
                page.locator('[data-action="home-panel-back"]').click()
            else:
                mode = "student" if kind == "student" else "teacher"
                page.evaluate("""mode => {
                  ASR_NAV.setTeacherMode(mode === 'teacher');
                  if (mode === 'student') {
                    ASR.resetAll();
                    ASR.S().settings.autoplay=false;
                    ASR.markStarted();
                    ASR_NAV.allScopeLessons().forEach(l => {
                      ASR_NAV.markLessonDone(l.id);
                      for (let i=0;i<10;i++) ASR_NAV.markStopDone(l.id,i);
                    });
                    ASR.save();
                  }
                }""", mode)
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
                        check(f"{mode} lesson {lid} stop {stop+1}")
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
            jobs.append((base, device, "student", start, min(start + 15, 59)))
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
