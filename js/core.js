/* Core engine adapted from Island Readers (DOM helpers, shared audio player with time-sync, localStorage state). No frameworks. */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG;
  const KEY = CFG.STORAGE_KEY;

  /* ---------- DOM helpers ---------- */
  // Ant Colony source data retains its provenance; display neutral wording.
  function displayText(value) {
    const text = String(value);
    if (!/island[\s_-]*readers?/i.test(text)) return text;
    return text
      .replace(/Island Readers teaches it as a heart word in 1\.4; here it is/gi, 'Here it is')
      .replace(/\ban Island Readers heart word\b/gi, 'a heart word')
      .replace(/Island Readers[’'] (?:proven )?22-unit phonics scope and sequence/gi,
        'a 22-unit scope and sequence built on Science of Reading phonics')
      .replace(/Island[\s_-]*Readers?(?:[’']s)?/gi, 'built on Science of Reading phonics');
  }

  function sourceLabel(title, url) {
    const text = String(title || '').trim();
    if (text && !/^(?:https?:)?\/\//i.test(text) && !/^www\./i.test(text)) return text;
    try {
      return new URL(String(url || text)).hostname.replace(/^www\./i, '') || 'Source';
    } catch (_) {
      return 'Source';
    }
  }

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      let v = attrs[k];
      if (v == null || v === false) continue;
      if (typeof v === 'string' && ['aria-label', 'aria-description', 'title', 'alt', 'placeholder', 'html', 'href'].includes(k))
        v = displayText(v);
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(displayText(kid)));
    }
    return el;
  }
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------- Crisp SVG Icons (zero emoji UI) ---------- */
  const ICON = {
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>',
    starOutline: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.5h4l5-4.2v13.4l-5-4.2h-4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.6 5.9a9 9 0 010 12.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.2v13.6L19 12z" fill="currentColor"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M12 2.8l1.5 2.5 2.9-.6.7 2.9 2.7 1.2-1 2.8 1.9 2.2-2.2 1.9.2 3-3 .2-1.5 2.5-2.7-1.2-2.7 1.2-1.5-2.5-3-.2.2-3-2.2-1.9 1.9-2.2-1-2.8 2.7-1.2.7-2.9 2.9.6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 016.5 3H20v16H6.5A2.5 2.5 0 004 21.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M4 18.5A2.5 2.5 0 016.5 16H20" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    wave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h3l2.5-6 3.5 12 3-8 2 2h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    external: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 14L20 4M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="7.8" r="1.3" fill="currentColor"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
  };
  function icon(name, cls) {
    const s = h('span', { class: 'ico' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' });
    s.innerHTML = ICON[name] || '';
    return s;
  }

  /* ---------- Persistent state (localStorage + in-memory fallback) ---------- */
  const blank = () => ({
    v: 1,
    lessons: {},
    reads: {},
    codelab: {},
    placement: { done: false, skipped: false, completedAt: null, bands: {}, recommended: [] },
    streak: { count: 0, last: null },
    settings: { calm: false, autoplay: true, rate: 1.0 },
    progress: { v: 1, unit: 'unit1-ants', activities: {}, updatedAt: null }
  });
  let mem = null;
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const s = Object.assign(blank(), parsed);
        s.settings = Object.assign(blank().settings, parsed.settings || {});
        s.placement = Object.assign(blank().placement, parsed.placement || {});
        s.progress = Object.assign(blank().progress, parsed.progress || {});
        return s;
      }
    } catch (e) { /* storage blocked */ }
    return mem || blank();
  }
  let S = load();
  function save() {
    mem = S;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  }
  function resetAll() {
    S = blank();
    mem = S;
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    applySettings();
  }

  function dayNum(d) { return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
  function touchStreak() {
    const today = dayNum(new Date());
    const st = S.streak;
    if (st.last === today) return;
    if (st.last != null && today - st.last <= 2) st.count = (st.count || 0) + 1;
    else st.count = 1;
    st.last = today;
    save();
  }
  function recordActivity(id, stars) {
    const now = new Date().toISOString();
    const P = S.progress;
    const prev = P.activities[id];
    P.activities[id] = {
      id,
      stars: Math.max(stars || 1, prev ? prev.stars || 0 : 0),
      completed: true,
      firstCompletedAt: prev ? prev.firstCompletedAt : now,
      lastCompletedAt: now,
      attempts: (prev ? prev.attempts || 0 : 0) + 1
    };
    P.updatedAt = now;
    touchStreak();
    save();
  }
  function isDone(id) { return !!(S.progress.activities[id] && S.progress.activities[id].completed); }
  function activityStars(id) { return (S.progress.activities[id] && S.progress.activities[id].stars) || 0; }
  function totalStars() {
    let n = 0;
    for (const k in S.progress.activities) n += S.progress.activities[k].stars || 0;
    return n;
  }
  function applySettings() {
    document.body.classList.toggle('calm', !!S.settings.calm);
  }
  const reduced = () => document.body.classList.contains('calm') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Shared <audio> player (reused from Island Readers) ---------- */
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  const Snd = {
    el: null, id: 0, unlocked: false, last: null, blocked: false, pending: null, manual: false, playing: false,
    init() {
      if (this.el) return this.el;
      const a = document.createElement('audio');
      a.preload = 'auto';
      a.setAttribute('playsinline', '');
      a.style.display = 'none';
      document.body.append(a);
      this.el = a;
      const unlock = () => {
        const again = this.pending;
        this.pending = null;
        if (again) { this.unlocked = true; again(); return; }
        if (this.unlocked) return;
        this.unlocked = true;
        if (!this.playing) {
          try { a.src = SILENT; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
        }
      };
      ['pointerdown', 'touchend', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, unlock, true));
      return a;
    },
    stop() {
      this.id++;
      this.playing = false;
      if (this.el) { try { this.el.pause(); } catch (e) {} }
      $$('.playing').forEach((e) => e.classList.remove('playing'));
      if (this.onStop) this.onStop();
    },
    showFallback() {
      this.blocked = true;
      if ($('#soundfix')) return;
      const b = h('button', { id: 'soundfix', class: 'soundfix', type: 'button', 'aria-label': 'Sound is off. Tap to turn sound on.' }, icon('speaker'), 'Sound off? Tap to enable');
      b.addEventListener('click', () => {
        const l = this.last;
        b.remove();
        this.blocked = false;
        this.unlocked = true;
        if (l) l();
      });
      document.body.append(b);
    },
    hideFallback() {
      this.blocked = false;
      const b = $('#soundfix');
      if (b) b.remove();
    },
    play(src, opts) {
      opts = opts || {};
      const auto = S.settings.autoplay !== false;
      if (!opts.manual && !this.manual && !auto) return Promise.resolve(false);
      const a = this.init();
      if (!opts.keep) this.stop();
      const id = this.id;
      this.last = () => this.play(src, opts);
      return new Promise((resolve) => {
        let done = false, raf = 0, timer = 0, lastT = -1, stuck = 0;
        const cleanup = () => {
          done = true;
          cancelAnimationFrame(raf);
          clearInterval(timer);
          ['ended', 'error', 'playing'].forEach((e, i) => a.removeEventListener(e, hs[i]));
        };
        const fin = (ok) => { if (done) return; cleanup(); this.playing = false; resolve(ok); };
        const hs = [
          () => { if (this.id === id) fin(true); },
          () => { if (this.id === id) fin(false); },
          () => { this.hideFallback(); }
        ];
        a.addEventListener('ended', hs[0]);
        a.addEventListener('error', hs[1]);
        a.addEventListener('playing', hs[2]);
        this.playing = true;
        try {
          a.src = src;
          a.currentTime = 0;
          a.playbackRate = opts.rate || 1.0;
        } catch (e) {}
        if (opts.onTime) {
          const tick = () => {
            if (done || this.id !== id) return;
            opts.onTime(a.currentTime, a.duration || 0);
            raf = requestAnimationFrame(tick);
          };
          raf = requestAnimationFrame(tick);
        }
        timer = setInterval(() => {
          if (this.id !== id) { cleanup(); return; }
          const d = a.duration;
          if (a.ended || (isFinite(d) && d > 0 && a.currentTime >= d - 0.015)) return fin(true);
          if (a.currentTime === lastT && !a.paused) stuck += 100;
          else if (a.currentTime !== lastT) stuck = 0;
          if (a.paused && a.currentTime === 0) stuck += 100;
          lastT = a.currentTime;
          if (stuck > 6500) { this.showFallback(); fin(false); }
        }, 100);
        let p;
        try { p = a.play(); } catch (e) { p = Promise.reject(e); }
        if (p && p.catch) p.catch((e) => {
          if (this.id !== id) return;
          if (e && e.name === 'AbortError') return;
          this.pending = () => this.play(src, opts);
          if (!this.unlocked) this.showFallback();
          fin(false);
        });
      });
    },
    async seq(list, gap) {
      this.stop();
      const id = this.id;
      for (const s of list) {
        if (this.id !== id) return false;
        const ok = await this.play(s, { keep: true, manual: true });
        if (this.id !== id) return false;
        if (ok === false) return false;
        await sleep(gap == null ? 140 : gap);
      }
      return true;
    }
  };

  let screenId = 0;
  function newScreen() {
    screenId++;
    Snd.stop();
    const id = screenId;
    return { ok: () => id === screenId };
  }

  function speakerBtn(onClick, label, text) {
    const b = h('button', { class: 'speaker-btn', type: 'button', 'aria-label': label || 'Listen' }, icon('speaker'), text ? h('span', null, text) : null);
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      b.classList.add('playing');
      Snd.manual = true;
      let r;
      try { r = onClick(); } finally { Snd.manual = false; }
      Promise.resolve(r).finally(() => b.classList.remove('playing'));
    });
    return b;
  }

  function hasStarted() {
    const any = value => !!value && Object.keys(value).length > 0;
    return !!(
      (S.codelab && S.codelab.started) ||
      Object.values(S.stops || {}).some(v => Array.isArray(v) ? v.length : !!v) ||
      any(S.progress && S.progress.activities) ||
      any(S.lessons) || any(S.reads) ||
      (S.placement && (S.placement.done || S.placement.skipped))
    );
  }

  function markStarted() {
    S.codelab = S.codelab || {};
    if (!S.codelab.started) {
      S.codelab.started = true;
      save();
    }
  }

  window.ASR = {
    CFG, h, sourceLabel, $, $$, sleep, shuffle, pick, icon, ICON,
    S: () => S, save, load, resetAll, hasStarted, markStarted, touchStreak,
    recordActivity, isDone, activityStars, totalStars,
    applySettings, reduced, Snd, newScreen, speakerBtn
  };
})();
