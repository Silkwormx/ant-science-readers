/* Fit screens to the viewport. Long content is divided into discrete pages. */
(function () {
  'use strict';
  const app = document.getElementById('app');
  let stage = null, viewport = null, content = null, pager = null;
  let footer = null, footerParent = null;
  let pages = [0], page = 0, offset = 0;
  let queued = false, busy = false;
  let observed = null;
  let movedActions = [];
  let lessonNext = null;
  let resetPage = false;

  const observer = new MutationObserver(records => {
    if (busy) return;
    if (records.some(r => r.type === 'childList' && r.target.classList &&
        r.target.classList.contains('stop-body') && r.removedNodes.length)) resetPage = true;
    if (records.some(r => {
      if (pager && pager.contains(r.target)) return false;
      if (r.target.closest && r.target.closest('#lessons-dropdown')) return false;
      if (r.type === 'attributes' && r.attributeName === 'class' &&
          r.target.classList && (r.target.classList.contains('passage-word'))) return false;
      return true;
    })) schedule();
  });

  const resize = new ResizeObserver(() => schedule());

  function observe() {
    observer.observe(app, {
      childList: true, subtree: true, attributes: true, characterData: true,
      attributeFilter: ['hidden', 'open', 'class']
    });
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      refresh();
    });
  }

  function mount() {
    if (stage && stage.isConnected) {
      const extras = [...app.children].filter(e => e !== stage && !e.classList.contains('site-bar'));
      if (!extras.length) return;
      // A screen added content directly to the app.
      extras.forEach(e => content.append(e));
      return;
    }
    if (content) content.style.clipPath = '';
    stage = viewport = content = pager = footer = footerParent = null;
    movedActions = []; lessonNext = null; resetPage = false;
    pages = [0]; page = 0; offset = 0;
    if (observed) resize.disconnect();
    observed = null;

    const header = app.querySelector(':scope > .site-bar');
    if (app.querySelector(':scope > .home-wrap')) {
      document.body.classList.add('fit-home');
      document.body.classList.remove('fit-paged');
      return;
    }
    document.body.classList.remove('fit-home');
    if (!header) return;
    document.body.classList.add('fit-paged');

    stage = el('div', 'fit-stage');
    viewport = el('div', 'fit-viewport');
    content = el('div', 'fit-content');
    viewport.append(content);
    stage.append(viewport);
    const children = [...app.childNodes].filter(n => n !== header);
    children.forEach(n => content.append(n));
    app.append(stage);

    const bottom = el('div', 'fit-bottom');
    pager = el('nav', 'fit-pager');
    pager.setAttribute('aria-label', 'Screen pages');
    const prev = el('button', 'btn-secondary fit-prev', '← Previous page');
    prev.type = 'button';
    const count = el('span', 'fit-count');
    count.setAttribute('aria-live', 'polite');
    const next = el('button', 'btn-secondary fit-next', 'Next page →');
    next.type = 'button';
    prev.addEventListener('click', () => show(page - 1));
    next.addEventListener('click', () => show(page + 1));
    pager.append(prev, count, next);
    bottom.append(pager);

    footer = content.querySelector('.lesson-wrap > .lesson-footer');
    if (footer) {
      footerParent = footer.parentElement;
      bottom.append(footer);
      lessonNext = el('button', 'btn-primary lesson-page-next', 'Next →');
      lessonNext.type = 'button';
      lessonNext.setAttribute('data-action', 'lesson-page-next');
      lessonNext.addEventListener('click', () => show(page + 1));
      footer.append(lessonNext);
    }
    if (footer) {
      const direction = content.querySelector('.lesson-direction');
      if (direction) stage.insertBefore(direction, viewport);
    }
    stage.append(bottom);
    resize.observe(content);
    resize.observe(viewport);
    observed = content;
  }

  function syncLessonActions() {
    if (!footer || !content) return;
    movedActions = movedActions.filter(item => {
      if (item.marker.isConnected && stage.contains(item.marker)) return true;
      item.button.remove();
      return false;
    });
    const slot = footer.querySelector('.lesson-action-slot');
    const body = content.querySelector('.stop-body');
    if (body) {
      const actions = [...body.querySelectorAll('.btn-primary, .q-reveal, [data-action="passage-read"]')];
      for (const button of actions) {
        const marker = document.createComment('lesson action');
        button.before(marker);
        movedActions.push({ button, marker });
        slot.append(button);
      }
      const controls = body.querySelector('.passage-reading-controls');
      const direction = stage.querySelector('.lesson-direction');
      if (controls && direction) {
        const hint = controls.querySelector('.passage-read-hint');
        if (hint) controls.before(hint);
        direction.append(controls);
      }
      if (direction) {
        const hear = direction.querySelector('[data-action="passage-hear"]');
        if (hear) {
          const generic = direction.querySelector('.lesson-direction-speaker');
          const available = !hear.hidden;
          generic.hidden = available;
          if (hear.getAttribute('data-placed') !== 'true') {
            generic.after(hear);
            hear.setAttribute('data-placed', 'true');
          }
        }
      }
      for (const speaker of body.querySelectorAll('.speaker-btn')) {
        speaker.classList.add('lesson-plain-speaker');
        [...speaker.children].forEach(child => {
          if (!child.classList.contains('ico')) child.classList.add('visually-hidden');
        });
      }
      for (const tag of [...body.querySelectorAll('.btn-row, .repeat-row')]) {
        if (!tag.children.length) tag.classList.add('lesson-empty-row');
      }
    }
  }

  function updateLessonActions() {
    if (!footer) return;
    const final = footer.querySelector('[data-action="next-stop"], [data-action="intro-next"]');
    const available = movedActions.map(x => x.button).filter(b => !b.hidden);
    const doneCard = content && content.querySelector('.done-card');
    // Before the first read, the passage's main action is to confirm reading.
    let chosen = available.find(b => b.dataset.action !== 'passage-hear') || null;
    if (!chosen && !doneCard) {
      const passageHear = available.find(b => b.dataset.action === 'passage-hear');
      if (passageHear) chosen = final;
    }
    if (!chosen) {
      if (!final.disabled || (footerParent && content.querySelector('.done-card'))) chosen = final;
    }
    if (available.some(b => b.dataset.action === 'passage-read')) {
      chosen = available.find(b => b.dataset.action === 'passage-read');
    }

    const more = page < pages.length - 1;
    // An active check remains available while all needed interaction is on screen.
    // Multi-page content advances through its pages before showing the final action.
    const candidateOnEarlierPage = more ? lessonNext : chosen;
    for (const item of movedActions) item.button.classList.toggle('lesson-action-inactive', item.button !== candidateOnEarlierPage);
    final.classList.toggle('lesson-action-inactive', final !== candidateOnEarlierPage);
    lessonNext.classList.toggle('lesson-action-inactive', lessonNext !== candidateOnEarlierPage);

    // The story's read-aloud control remains available beside the first-read state
    // only through the direction speaker, which is updated by the lesson engine.
  }

  function show(index) {
    if (!content || !pages.length) return;
    page = Math.max(0, Math.min(pages.length - 1, index));
    offset = pages[page] || 0;
    content.style.transform = offset ? 'translateY(' + (-offset) + 'px)' : '';
    viewport.scrollTop = 0;
    if (pages.length > 1) {
      const end = page + 1 < pages.length ? pages[page + 1] : content.offsetHeight;
      const bottom = Math.max(0, content.offsetHeight - end);
      content.style.clipPath = 'inset(' + offset + 'px 0 ' + bottom + 'px 0)';
    } else content.style.clipPath = '';
    updateLessonActions();
    if (pager) {
      const prev = pager.querySelector('.fit-prev');
      const next = pager.querySelector('.fit-next');
      prev.disabled = page === 0;
      next.disabled = page === pages.length - 1;
      const label = (page + 1) + ' / ' + pages.length;
      const count = pager.querySelector('.fit-count');
      if (count.textContent !== label) count.textContent = label;
    }
  }

  function intervals() {
    const base = content.getBoundingClientRect().top;
    const list = [];
    const add = (r, inset) => {
      if (r.width <= 0 || r.height <= 0) return;
      const d = Math.min(inset || 0, r.height / 4);
      list.push([r.top - base + d, r.bottom - base - d]);
    };
    const atomic = 'button:not(.passage-word), a, input, select, textarea, img, svg, progress, canvas, video';
    for (const e of content.querySelectorAll(atomic)) {
      if (e.parentElement && e.parentElement.closest(atomic)) continue;
      if (e.checkVisibility && !e.checkVisibility()) continue;
      add(e.getBoundingClientRect(), 0);
    }
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let n;
    while ((n = walker.nextNode())) {
      if (!n.textContent.trim()) continue;
      const p = n.parentElement;
      if (!p || p.closest(atomic) || p.closest('script,style,[hidden]')) continue;
      if (p.checkVisibility && !p.checkVisibility()) continue;
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) add(r, 2);
    }
    // Passage words are inline-block buttons. Their full boxes include padding
    // and underlines, which must stay on one page and above the footer.
    for (const e of content.querySelectorAll('.passage-word')) {
      if (e.checkVisibility && !e.checkVisibility()) continue;
      add(e.getBoundingClientRect(), 0);
    }
    list.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const item of list) {
      const last = merged[merged.length - 1];
      if (last && item[0] < last[1] - 0.5) last[1] = Math.max(last[1], item[1]);
      else merged.push(item.slice());
    }
    return { merged, raw: list };
  }

  function refresh() {
    busy = true;
    observer.disconnect();
    try {
      mount();
      if (!stage) return;
      if (resetPage) { page = 0; resetPage = false; }
      syncLessonActions();
      content.style.transform = '';
      viewport.scrollTop = 0;

      const natural = Math.ceil(content.getBoundingClientRect().height);
      pager.hidden = true;
      let available = viewport.clientHeight;
      if (natural <= available + 1) {
        pages = [0];
        show(0);
        return;
      }

      pager.hidden = !!footer;
      available = viewport.clientHeight;
      const { merged, raw } = intervals();
      const result = [0];
      let start = 0;
      let guard = 0;
      while (start + available < natural - 1 && guard++ < 200) {
        const limit = start + available;
        let cut = -1;
        const crossing = merged.find(m => m[0] < limit && m[1] > limit);
        if (!crossing) {
          cut = limit;
          // Skip trailing padding at the bottom? Keep the next page at the first useful element.
        } else {
          const index = merged.indexOf(crossing);
          const previous = index > 0 ? merged[index - 1] : null;
          const candidate = previous ? (previous[1] + crossing[0]) / 2 : crossing[0];
          if (candidate > start + available * 0.35) cut = candidate;
        }
        if (cut <= start) {
          // Choose the least disruptive boundary if a very large block spans the screen.
          let best = -1, bestScore = Infinity;
          for (let y = limit; y >= start + available * 0.5; y -= 2) {
            let score = 0;
            for (const m of raw) {
              if (m[0] < y && m[1] > y) score += 1 + Math.min(y - m[0], m[1] - y) / 10;
            }
            if (score < bestScore) {
              bestScore = score; best = y;
              if (score === 0) break;
            }
          }
          cut = best > start ? best : limit;
        }
        // Begin the next page near its first piece of content rather than showing empty padding.
        const nextItem = merged.find(m => m[1] > cut + 0.5);
        if (nextItem && nextItem[0] >= cut) {
          cut = Math.max(cut, nextItem[0] - 8);
        }
        if (cut <= start) break;
        result.push(Math.round(cut));
        start = Math.round(cut);
      }
      pages = result;
      show(Math.min(page, pages.length - 1));
    } finally {
      busy = false;
      observe();
    }
  }

  function reveal(target) {
    if (queued) {
      // Apply pending layout synchronously when a caller needs to reveal an element.
      refresh();
      queued = false;
    }
    if (!target || !content || !content.contains(target)) return;
    const r = target.getBoundingClientRect();
    const v = viewport.getBoundingClientRect();
    const currentEnd = page + 1 < pages.length ? pages[page + 1] : Infinity;
    const currentBase = content.getBoundingClientRect().top;
    if (r.top >= v.top - 1 && r.bottom <= v.bottom + 1 &&
        r.top - currentBase >= offset - 2 && r.bottom - currentBase <= currentEnd + 2) return;
    const base = content.getBoundingClientRect().top;
    const top = r.top - base;
    const bottom = r.bottom - base;
    let chosen = -1;
    for (let i = 0; i < pages.length; i++) {
      const end = i + 1 < pages.length ? pages[i + 1] : pages[i] + viewport.clientHeight;
      if (top >= pages[i] - 2 && bottom <= Math.min(end, pages[i] + viewport.clientHeight) + 2) {
        chosen = i;
        break;
      }
    }
    if (chosen < 0) {
      chosen = 0;
      for (let i = 0; i < pages.length; i++) if (pages[i] <= top + 2) chosen = i;
    }
    show(chosen);
  }

  document.addEventListener('focusin', e => {
    if (content && content.contains(e.target)) reveal(e.target);
  });
  window.addEventListener('resize', schedule);
  app.addEventListener('load', schedule, true);
  app.addEventListener('toggle', schedule, true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);

  window.ASR_FIT = {
    refresh,
    reveal,
    state: () => ({ page: page + 1, pages: pages.length }),
    go: index => show(index)
  };
  observe();
  schedule();
})();
