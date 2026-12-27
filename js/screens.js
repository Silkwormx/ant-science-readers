/* Router, Home Screen, Sources Screen, and Teacher/Grown-Up Corner modal. */
(function () {
  'use strict';
  const { CFG, h, $, icon, S, save, resetAll, isDone, activityStars, totalStars, applySettings, newScreen } = window.ASR;
  const DATA = window.ASR_DATA;

  function nav(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  function renderHome(root) {
    root.innerHTML = '';
    const st = S();
    const lessons = DATA.unit1.lessons;
    const completedCount = lessons.filter((l) => isDone('lesson_' + l.id)).length;
    const nextLesson = lessons.find((l) => !isDone('lesson_' + l.id)) || lessons[0];
    const started = completedCount > 0;

    const topbar = h('header', { class: 'topbar' },
      h('div', { class: 'brand-mark' },
        h('span', { class: 'brand-dot', 'aria-hidden': 'true' }),
        h('span', { class: 'brand-name' }, CFG.APP_SHORT)
      ),
      h('div', { class: 'topbar-actions' },
        h('button', { class: 'btn-icon', type: 'button', 'aria-label': 'Teacher settings', onclick: openTeacherModal }, icon('gear'))
      )
    );

    const hero = h('section', { class: 'home-hero compact-hero' },
      h('div', { class: 'hero-bg' },
        h('img', { src: 'img/ep01-road.jpg', alt: 'Rows of black ants crossing a wide track in neat lanes' }),
        h('div', { class: 'hero-scrim' })
      ),
      h('div', { class: 'hero-inner' },
        h('h1', { class: 'hero-h1' }, 'Read real ant science'),
        h('p', { class: 'hero-sub' }, 'Five lessons that teach decoding step by step, written for older readers.'),
        h('div', { class: 'btn-row' },
          h('button', {
            class: 'btn-primary', type: 'button',
            onclick: () => nav('#/lesson/' + nextLesson.id)
          }, started ? (completedCount === lessons.length ? 'Review Lesson 1' : 'Continue Lesson ' + nextLesson.num) : 'Start Lesson 1')
        )
      )
    );

    /* Compact Sound Check card */
    let scCard;
    const pl = st.placement || {};
    if (!pl.done) {
      scCard = h('section', { class: 'sc-banner' },
        h('div', { class: 'sc-banner-copy' },
          h('h2', null, 'Sound Check'),
          h('p', { class: 'muted small' }, 'Two minutes of listening questions to find the right lesson to start with.')
        ),
        h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/soundcheck') }, 'Start Sound Check')
      );
    } else {
      const rec = recommendLesson(pl);
      scCard = h('section', { class: 'sc-banner done' },
        h('div', { class: 'sc-banner-copy' },
          h('h2', null, 'Sound Check'),
          h('p', { class: 'muted small' }, rec.num === 1 && rec.allSolid
            ? 'All skills checked out solid. Start with Lesson 1 or pick any lesson.'
            : 'Suggested start: Lesson ' + rec.num + ', ' + rec.title + '.')
        ),
        h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/soundcheck') }, 'See results')
      );
    }

    /* Unit 1 reading path */
    const path = h('ol', { class: 'path-list' },
      lessons.map((l) => {
        const done = isDone('lesson_' + l.id);
        const isNew = l.id === 'ep01';
        return h('li', null,
          h('button', {
            class: 'path-card' + (done ? ' done' : '') + (isNew ? ' featured' : ''),
            type: 'button',
            onclick: () => nav('#/lesson/' + l.id)
          },
            h('span', { class: 'path-thumb' },
              h('img', { src: l.heroImg, alt: '', loading: 'lazy' }),
              h('span', { class: 'path-num', 'aria-hidden': 'true' }, String(l.num))
            ),
            h('span', { class: 'path-body' },
              h('span', { class: 'path-skill' }, 'Lesson ' + l.num + ': ' + l.skill),
              h('span', { class: 'path-title' }, l.pathTitle || l.title),
              h('span', { class: 'path-detail' }, l.skillDetail),
              h('span', { class: 'path-badges' },
                isNew ? h('span', { class: 'badge-new' }, 'New, Grade 1–2 decodable') : null,
                done ? h('span', { class: 'badge-done' }, icon('check'), 'Complete') : h('span', { class: 'badge-todo' }, 'Not started')
              )
            )
          )
        );
      })
    );

    const unitSection = h('section', { class: 'home-section' },
      h('div', { class: 'section-head' },
        h('div', null,
          h('h2', { class: 'section-title' }, 'Unit 1 reading path'),
          h('p', { class: 'muted small' }, 'Each lesson builds on the skill before it. ' + completedCount + ' of ' + lessons.length + ' complete.')
        )
      ),
      path
    );

    const notes = h('details', { class: 'teacher-notes' },
      h('summary', null, 'Teacher notes'),
      h('div', { class: 'teacher-notes-body' },
        h('p', null, 'Unit 1 follows a Science of Reading progression, adapted for older students who read at a 1st or 2nd grade level. Skills build in order: short vowels and blends, consonant digraphs, silent-e, r-controlled vowels, then vowel teams and two-syllable words. The pacing is faster than a K–2 program, and syllable splitting starts early so students can attack longer science words.'),
        h('p', null, 'Lesson 1 uses a six-step routine: hook and skill, sound mapping, word chain, student reading with tap-for-help, spelling, and a short check. All passages and activities are original ant science content.'),
        h('p', null, 'Lessons 2 to 5 still use the earlier lesson format and will be rebuilt in the same six-step routine. Progress is saved only in this browser.')
      )
    );

    const footer = h('footer', { class: 'home-footer stacked' },
      notes,
      h('div', { class: 'footer-links' },
        h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/sources') }, icon('book'), 'Sources'),
        h('button', { class: 'btn-ghost', type: 'button', onclick: openTeacherModal }, icon('gear'), 'Settings')
      )
    );

    root.append(topbar, hero, scCard, unitSection, footer);
  }

  /* Map Sound Check bands to the first Unit 1 lesson that teaches that skill. */
  function recommendLesson(pl) {
    const order = [
      ['basics', 1], ['short_vowels', 1], ['blends', 1],
      ['digraphs', 2], ['vowels_r', 4], ['syllables', 5]
    ];
    const bands = (pl && pl.bands) || {};
    let num = null;
    for (const [band, lessonNum] of order) {
      const b = bands[band];
      if (b && b.needsLab) { num = lessonNum; break; }
    }
    const allSolid = num == null;
    if (num == null) num = 1;
    const l = DATA.unit1.lessons.find((x) => x.num === num);
    return { num, id: l.id, title: l.pathTitle || l.title, allSolid };
  }

  /* ---------- Sources Screen ---------- */
  function renderSources(root) {
    root.innerHTML = '';
    const sections = DATA.unit1.lessons.map((l) => {
      const cites = l.sources.map((id) => DATA.sources[id]).filter(Boolean);
      return h('div', { class: 'source-group' },
        h('h2', { class: 'source-group-title' }, 'Lesson ' + l.num + ': ' + l.title),
        h('ul', { class: 'cite-list' },
          cites.map((c) => h('li', null,
            h('div', { class: 'cite-text' }, c.cite),
            h('div', { class: 'muted small' }, c.finding)
          ))
        )
      );
    });

    root.append(
      h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home')
        ),
        h('h1', { class: 'page-title' }, 'Published Science Sources'),
        h('p', { class: 'lead' }, 'Every number and biological claim in Unit 1 comes from peer-reviewed studies and verified research reports.'),
        sections
      )
    );
  }

  /* ---------- Grown-Up / Teacher Corner Modal ---------- */
  function openTeacherModal() {
    const modalRoot = $('#modal-root');
    modalRoot.innerHTML = '';
    const st = S();

    const close = () => { modalRoot.innerHTML = ''; };

    const calmInput = h('input', { type: 'checkbox', checked: !!st.settings.calm });
    calmInput.addEventListener('change', () => {
      st.settings.calm = calmInput.checked;
      save();
      applySettings();
    });

    const autoInput = h('input', { type: 'checkbox', checked: st.settings.autoplay !== false });
    autoInput.addEventListener('change', () => {
      st.settings.autoplay = autoInput.checked;
      save();
    });

    const resetBtn = h('button', { class: 'btn-danger', type: 'button' }, 'Reset all progress on this device');
    let armed = false;
    resetBtn.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        resetBtn.textContent = 'Tap again to confirm full reset';
        return;
      }
      resetAll();
      close();
      nav('#/');
    });

    const overlay = h('div', { class: 'modal-backdrop', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Teacher and Grown-Up Corner' },
      h('div', { class: 'modal-card' },
        h('div', { class: 'modal-head' },
          h('h2', null, 'Teacher & Grown-Up Corner'),
          h('button', { class: 'btn-icon', type: 'button', 'aria-label': 'Close', onclick: close }, icon('close'))
        ),
        h('p', { class: 'muted small' }, 'Local draft v' + CFG.VERSION + '. All student progress and Sound Check results stay in this browser’s localStorage.'),
        h('label', { class: 'toggle-row' },
          h('span', null, h('strong', null, 'Calm motion'), h('small', { class: 'muted' }, 'Turns off slow Ken Burns photo pan/zoom and UI animations.')),
          calmInput
        ),
        h('label', { class: 'toggle-row' },
          h('span', null, h('strong', null, 'Auto-play prompts'), h('small', { class: 'muted' }, 'Plays Sound Check and Code Lab word audio automatically when a card opens.')),
          autoInput
        ),
        h('div', { class: 'modal-actions' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => { close(); nav('#/soundcheck'); } }, 'Open Sound Check profile'),
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => { close(); nav('#/sources'); } }, 'View published sources'),
          resetBtn
        )
      )
    );
    overlay.addEventListener('click', (ev) => { if (ev.target === overlay) close(); });
    modalRoot.append(overlay);
  }

  /* ---------- Hash Router ---------- */
  function route() {
    newScreen();
    applySettings();
    const root = $('#app');
    const hash = location.hash || '#/';
    const parts = hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'soundcheck') {
      window.ASR_SOUNDCHECK.renderSoundCheck(root, nav);
    } else if (parts[0] === 'codelab') {
      if (parts[1]) window.ASR_CODELAB.renderCodeLabLesson(root, parts[1], nav);
      else window.ASR_CODELAB.renderCodeLabHub(root, nav);
    } else if (parts[0] === 'lesson' && parts[1]) {
      const stp = parseInt(parts[2] || '0', 10) || 0;
      if (parts[1] === 'ep01' && window.ASR_LESSON1) window.ASR_LESSON1.renderLesson1(root, stp, nav);
      else window.ASR_LESSON.renderLesson(root, parts[1], stp, nav);
    } else if (parts[0] === 'sources') {
      renderSources(root);
    } else {
      renderHome(root);
    }
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('DOMContentLoaded', () => {
    document.title = CFG.APP_TITLE;
    route();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})();
