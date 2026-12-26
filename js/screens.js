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
    const pct = Math.round((completedCount / lessons.length) * 100);
    const nextLesson = lessons.find((l) => !isDone('lesson_' + l.id)) || lessons[0];

    /* Top utility bar */
    const topbar = h('header', { class: 'topbar' },
      h('div', { class: 'brand-mark' },
        h('span', { class: 'brand-dot', 'aria-hidden': 'true' }),
        h('span', { class: 'brand-name' }, CFG.APP_SHORT)
      ),
      h('div', { class: 'topbar-actions' },
        h('span', { class: 'star-pill', 'aria-label': totalStars() + ' stars earned' }, icon('star', 'star-lit'), String(totalStars())),
        h('button', { class: 'btn-ghost small-btn', type: 'button', onclick: () => nav('#/sources') }, icon('book'), 'Sources'),
        h('button', { class: 'btn-icon', type: 'button', 'aria-label': 'Teacher and Grown-Up Settings', onclick: openTeacherModal }, icon('gear'))
      )
    );

    /* Full-bleed dark cinematic hero */
    const hero = h('section', { class: 'home-hero' },
      h('div', { class: 'hero-bg ken-burns' },
        h('img', { src: 'img/hero-scent.jpg', alt: 'Photorealistic black ant following a glowing cyan pheromone trail across a dewy leaf' }),
        h('div', { class: 'hero-scrim' })
      ),
      h('div', { class: 'hero-inner' },
        h('h1', { class: 'hero-h1' }, CFG.APP_TITLE),
        h('p', { class: 'hero-sub' }, CFG.APP_SUBTITLE),
        h('div', { class: 'btn-row' },
          h('button', {
            class: 'btn-primary', type: 'button',
            onclick: () => nav('#/lesson/' + nextLesson.id)
          }, completedCount === 0 ? 'Start Lesson 1' : 'Continue Lesson ' + nextLesson.num),
          !st.placement.done
            ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/soundcheck') }, icon('wave'), '2-min Sound Check')
            : h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/codelab') }, 'Open Code Lab')
        )
      )
    );

    /* Sound Check banner (prominent on first launch; compact profile once done) */
    let scBanner;
    if (!st.placement.done) {
      scBanner = h('section', { class: 'sc-banner' },
        h('div', { class: 'sc-banner-copy' },
          h('h2', null, 'Start with a 2-minute Sound Check'),
          h('p', { class: 'muted small' }, 'Twelve quick audio items check letter sounds, short vowels, digraphs, blends, vowel teams, and syllables so Code Lab can target any gaps.')
        ),
        h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/soundcheck') }, 'Run Sound Check')
      );
    } else {
      const recCount = (st.placement.recommended || []).length;
      scBanner = h('section', { class: 'sc-banner done' },
        h('div', { class: 'sc-banner-copy' },
          h('strong', null, 'Sound Check complete'),
          h('span', { class: 'muted small' },
            recCount === 0
              ? 'All 6 decoding bands checked out solid.'
              : recCount + ' skill band' + (recCount > 1 ? 's' : '') + ' flagged for quick Code Lab practice.'
          )
        ),
        h('button', { class: 'btn-ghost small-btn', type: 'button', onclick: () => nav('#/soundcheck') }, 'View profile')
      );
    }

    /* Unit 1: 5 Lesson Cards */
    const lessonGrid = h('div', { class: 'lesson-grid' },
      lessons.map((l) => {
        const stars = activityStars('lesson_' + l.id);
        const done = isDone('lesson_' + l.id);
        return h('button', {
          class: 'lesson-card' + (done ? ' done' : ''),
          type: 'button',
          onclick: () => nav('#/lesson/' + l.id)
        },
          h('div', { class: 'lesson-thumb' },
            h('img', { src: l.heroImg, alt: l.heroAlt }),
            h('div', { class: 'thumb-scrim' }),
            h('span', { class: 'thumb-num' }, '0' + l.num)
          ),
          h('div', { class: 'lesson-card-body' },
            h('div', { class: 'lesson-card-meta' },
              h('span', { class: 'disc-tag' }, l.discipline),
              h('span', { class: 'mini-stars', 'aria-label': stars + ' of 3 stars' },
                [1, 2, 3].map((n) => icon(n <= stars ? 'star' : 'starOutline', n <= stars ? 'star-lit' : 'star-dim'))
              )
            ),
            h('h3', null, l.title),
            h('p', { class: 'muted small' }, l.hook)
          )
        );
      })
    );

    const unitSection = h('section', { class: 'home-section' },
      h('div', { class: 'section-head' },
        h('div', null,
          h('h2', { class: 'section-title' }, DATA.unit1.title),
          h('p', { class: 'muted small' }, completedCount + ' of ' + lessons.length + ' lessons completed')
        ),
        h('div', { class: 'unit-progress' },
          h('div', { class: 'progress-bar' }, h('div', { class: 'progress-fill', style: 'width:' + pct + '%' }))
        )
      ),
      lessonGrid
    );

    /* Code Lab quick-access strip */
    const recSet = new Set((st.placement && st.placement.recommended) || []);
    const labStrip = h('section', { class: 'home-section' },
      h('div', { class: 'section-head' },
        h('div', null,
          h('h2', { class: 'section-title' }, 'Code Lab'),
          h('p', { class: 'muted small' }, 'Fast 3–5 minute explicit decoding lessons built with real ant science words.')
        ),
        h('button', { class: 'btn-ghost small-btn', type: 'button', onclick: () => nav('#/codelab') }, 'All 6 labs')
      ),
      h('div', { class: 'lab-strip' },
        DATA.codeLab.map((lab) => {
          const done = isDone('codelab_' + lab.id);
          const rec = recSet.has(lab.id);
          return h('button', {
            class: 'lab-pill' + (rec ? ' recommended' : '') + (lab.status !== 'complete' ? ' stub' : ''),
            type: 'button',
            onclick: () => nav('#/codelab/' + lab.id)
          },
            h('strong', null, lab.title),
            h('span', { class: 'muted small' },
              done ? 'Completed' : rec ? 'Recommended' : lab.status === 'complete' ? lab.duration : 'Planned'
            )
          );
        })
      )
    );

    const footer = h('footer', { class: 'home-footer' },
      h('p', { class: 'muted small' }, 'Every fact is drawn from published ant research. Progress stays in this browser only.'),
      h('div', { class: 'footer-links' },
        h('button', { class: 'btn-ghost small-btn', type: 'button', onclick: () => nav('#/sources') }, 'Sources & Citations'),
        h('button', { class: 'btn-ghost small-btn', type: 'button', onclick: openTeacherModal }, 'Teacher & Grown-Up Corner')
      )
    );

    root.append(topbar, hero, scBanner, unitSection, labStrip, footer);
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
      window.ASR_LESSON.renderLesson(root, parts[1], parseInt(parts[2] || '0', 10) || 0, nav);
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
