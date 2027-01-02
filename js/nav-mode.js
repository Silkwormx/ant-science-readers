/* Code Lab Navigation, Data-Driven Topics, Teacher Mode, and Student Sequential Locking.
   - Starts at Unit 1 (22 units, 59 lessons matching Island Readers; Foundations skipped).
   - Teacher Mode opens every unit, lesson, and stop directly.
   - Student Mode unlocks lessons and stops in order.
   - All topic names, blurbs, and images come strictly from window.ASR_TOPICS. */
(function () {
  'use strict';
  const { h, S, save, isDone, recordActivity } = window.ASR;
  const TM_KEY = 'codelab_teacher_mode';

  function isTeacherMode() {
    try { return localStorage.getItem(TM_KEY) === '1'; } catch (e) { return false; }
  }

  function applyBodyMode() {
    if (document.body) document.body.classList.toggle('teacher-mode', isTeacherMode());
  }

  function setTeacherMode(v) {
    const on = !!v;
    try { localStorage.setItem(TM_KEY, on ? '1' : '0'); } catch (e) { /* private mode */ }
    applyBodyMode();
    window.dispatchEvent(new CustomEvent('codelab:modechange', { detail: { teacher: on } }));
  }

  applyBodyMode();

  /* ---------- Data-driven topics ---------- */
  function getTopics() {
    return (window.ASR_TOPICS && window.ASR_TOPICS.topics) || [];
  }

  function getTopic(id) {
    if (!id) return null;
    return getTopics().find((t) => t.id === id) || null;
  }

  function getTopicForLesson(code) {
    const list = getTopics();
    const byLesson = list.find((t) => Array.isArray(t.lessons) && t.lessons.includes(code));
    if (byLesson) return byLesson;
    const sc = getScopeLesson(code);
    if (sc && sc.topicId) return getTopic(sc.topicId);
    return null;
  }

  /* ---------- 22-Unit Scope helpers ---------- */
  function getUnits() {
    return (window.ASR_SCOPE && window.ASR_SCOPE.units) || [];
  }

  function getScopeUnit(n) {
    const num = Number(n);
    return getUnits().find((u) => u.n === num) || null;
  }

  function allScopeLessons() {
    return getUnits().flatMap((u) => u.lessons.map((l) => Object.assign({ unit: u.n, unitName: u.name }, l)));
  }

  function getScopeLesson(code) {
    return allScopeLessons().find((l) => l.id === code || l.lessonKey === code) || null;
  }

  /* ---------- Sequential progress & locking ---------- */
  function ensureStopsStore() {
    const st = S();
    if (!st.stops || typeof st.stops !== 'object') st.stops = {};
    return st.stops;
  }

  function getStopProgress(code) {
    const store = ensureStopsStore();
    const arr = Array.isArray(store[code]) ? store[code] : [];
    return new Set(arr.map(Number));
  }

  function markStopDone(code, stopIdx) {
    const store = ensureStopsStore();
    const set = getStopProgress(code);
    set.add(Number(stopIdx));
    store[code] = Array.from(set).sort((a, b) => a - b);
    save();
    return set;
  }

  function isStopUnlocked(code, stopIdx) {
    if (isTeacherMode()) return true;
    const idx = Number(stopIdx);
    if (idx <= 0) return true;
    const done = getStopProgress(code);
    if (done.has(idx)) return true;
    return done.has(idx - 1);
  }

  function isLessonDone(code) {
    const l = getScopeLesson(code);
    if (!l) return false;
    if (isDone('lesson_' + l.id)) return true;
    if (l.lessonKey && isDone('lesson_' + l.lessonKey)) return true;
    return false;
  }

  function markLessonDone(code) {
    const l = getScopeLesson(code);
    if (!l) return;
    recordActivity('lesson_' + l.id, 1, 1);
    if (l.lessonKey) recordActivity('lesson_' + l.lessonKey, 1, 1);
  }

  function hasLessonContent(l) {
    const u = l && (window.ASR_UNITS || {})[String(l.unit)];
    return !!(u && (u.lessons || []).some((x) => x.id === l.id));
  }

  // Units without lesson content between available units do not block progress.
  function isSkippedGap(list, i) {
    return !hasLessonContent(list[i]) && list.slice(i + 1).some(hasLessonContent);
  }

  function isLessonUnlocked(code) {
    if (isTeacherMode()) return true;
    const list = allScopeLessons();
    const idx = list.findIndex((l) => l.id === code || l.lessonKey === code);
    if (idx <= 0) return idx === 0;
    if (isLessonDone(list[idx].id)) return true;
    let prev = idx - 1;
    while (prev >= 0 && isSkippedGap(list, prev)) prev--;
    return prev < 0 || isLessonDone(list[prev].id);
  }

  function isUnitUnlocked(unitNum) {
    if (isTeacherMode()) return true;
    const u = getScopeUnit(unitNum);
    if (!u || !u.lessons.length) return false;
    return isLessonUnlocked(u.lessons[0].id);
  }

  function nextStudentLesson() {
    const list = allScopeLessons();
    return list.find((l, i) => !isSkippedGap(list, i) && !isLessonDone(l.id)) || list[0];
  }

  function nextLessonAfter(code) {
    const list = allScopeLessons();
    const idx = list.findIndex((l) => l.id === code);
    if (idx < 0) return null;
    for (let i = idx + 1; i < list.length; i++) {
      if (!isSkippedGap(list, i)) return list[i];
    }
    return null;
  }

  /* ---------- Shared Top Navigation Bar ---------- */
  function renderTopBar(active, nav) {
    const teacher = isTeacherMode();
    const links = [
      { id: 'home', label: 'Home', hash: '#/' },
      { id: 'units', label: 'Units', hash: '#/units' },
      { id: 'games', label: 'Games', hash: '#/games' },
      { id: 'soundcheck', label: 'Sound Check', hash: '#/soundcheck' }
    ];

    const modeBtn = h('button', {
      class: 'mode-switch' + (teacher ? ' is-teacher' : ''),
      type: 'button',
      role: 'switch',
      'aria-checked': teacher ? 'true' : 'false',
      'aria-label': teacher
        ? 'Teacher Mode is on. Switch to Student Mode.'
        : 'Student Mode is on. Switch to Teacher Mode.',
      'data-testid': 'teacher-mode-toggle',
      onclick: () => setTeacherMode(!isTeacherMode())
    },
      h('span', { class: 'mode-opt' + (!teacher ? ' is-on' : '') }, 'Student'),
      h('span', { class: 'mode-opt' + (teacher ? ' is-on' : '') }, 'Teacher')
    );

    return h('header', { class: 'site-bar' },
      h('div', { class: 'site-bar-inner' },
        h('a', {
          class: 'site-brand',
          href: '#/',
          onclick: (e) => { e.preventDefault(); nav('#/'); }
        },
          h('span', { class: 'brand-mark', 'aria-hidden': 'true' }, 'CL'),
          h('span', { class: 'brand-name' }, 'Code Lab')
        ),
        h('nav', { class: 'site-nav', 'aria-label': 'Main navigation' },
          links.map((lk) => h('a', {
            class: 'site-nav-link' + (active === lk.id ? ' is-active' : ''),
            href: lk.hash,
            'aria-current': active === lk.id ? 'page' : null,
            onclick: (e) => { e.preventDefault(); nav(lk.hash); }
          }, lk.label))
        ),
        modeBtn
      ),
      teacher ? h('div', { class: 'teacher-banner', role: 'status' },
        h('span', { class: 'teacher-banner-dot', 'aria-hidden': 'true' }),
        'Teacher Mode ON — All 22 units, 59 lessons, and lesson stops are unlocked.'
      ) : null
    );
  }

  window.ASR_NAV = {
    isTeacherMode, setTeacherMode, applyBodyMode,
    getTopics, getTopic, getTopicForLesson,
    getUnits, getScopeUnit, allScopeLessons, getScopeLesson,
    getStopProgress, markStopDone, isStopUnlocked,
    isLessonDone, markLessonDone, isLessonUnlocked, isUnitUnlocked, nextStudentLesson, nextLessonAfter,
    renderTopBar
  };
})();
