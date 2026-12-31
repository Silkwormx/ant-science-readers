/* Router, Multi-Topic Home Dashboard, Topic View, About, Sources, and Settings modal. */
(function () {
  'use strict';
  const { CFG, h, $, icon, S, save, resetAll, isDone, applySettings, newScreen } = window.ASR;
  const DATA = window.ASR_DATA;
  const SCOPE = window.ASR_SCOPE;
  const CURRICULUM = SCOPE.units.flatMap((u) => u.lessons);

  function nav(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  function recommendLesson(pl) {
    const order = [['basics', 1], ['short_vowels', 1], ['blends', 1], ['digraphs', 2], ['vowels_r', 4], ['syllables', 5]];
    let num = null;
    for (const [band, n] of order) {
      const b = pl.bands && pl.bands[band];
      if (b && b.needsLab) { num = n; break; }
    }
    const allSolid = num == null;
    if (num == null) num = 1;
    const lesson = DATA.unit1.lessons.find((l) => l.num === num) || DATA.unit1.lessons[0];
    return { num, code: lesson.code, title: lesson.title, allSolid, id: lesson.id };
  }

  function homeState() {
    const st = S();
    const lessons = DATA.unit1.lessons;
    const completedCount = lessons.filter((l) => isDone('lesson_' + l.id)).length;
    const nextLesson = lessons.find((l) => !isDone('lesson_' + l.id)) || lessons[0];
    const pl = st.placement || {};
    let startLabel = 'Start Lesson 1.1';
    if (completedCount === lessons.length) startLabel = 'Review Lesson 1.1';
    else if (completedCount > 0) startLabel = 'Continue Lesson ' + nextLesson.code;
    else if (nextLesson.num !== 1) startLabel = 'Start Lesson ' + nextLesson.code;

    let scLabel = '2-Min Sound Check';
    let scNote = '';
    if (pl.done) {
      const rec = recommendLesson(pl);
      scLabel = 'Sound Check Results';
      scNote = rec.num === 1 && rec.allSolid
        ? 'All skills checked out solid. Start at Lesson 1.1 or pick any topic.'
        : 'Suggested start: Lesson ' + rec.code + ' — ' + rec.title + '.';
    }
    return { lessons, completedCount, nextLesson, startLabel, scLabel, scNote, placed: !!pl.done };
  }

  function teacherNotes() {
    return h('details', { class: 'teacher-notes' },
      h('summary', null, 'Teacher notes'),
      h('div', { class: 'teacher-notes-body' },
        h('p', null, 'Code Lab follows a Science of Reading progression accelerated for older kids, teens, and adults reading at a 1st–2nd grade level. Skills build in order: short vowels and blends, digraphs, silent-e, r-controlled vowels, and vowel teams with two-syllable attack.'),
        h('p', null, 'Every available lesson runs the full six-step routine: Hook, Map, Chain, Read (with tap-for-help), Spell, and Check. Passages are 106–117 words at Flesch-Kincaid grade 1.5–1.9 using verified real-world science and safety sources.'),
        h('p', null, 'Progress is saved locally in this browser only. Nothing is uploaded or tracked.')
      )
    );
  }

  function builtLesson(l) {
    const match = DATA.unit1.lessons.find((b) => b.code === l.id);
    return match && Object.prototype.hasOwnProperty.call(window.ASR_LESSONS, match.id) ? match : null;
  }

  function curriculumList(lessons) {
    return h('ol', { class: 'unit-lessons' }, lessons.map((l) => {
      const built = builtLesson(l);
      const done = built && isDone('lesson_' + built.id);
      const kids = [
        h('span', { class: 'unit-lesson-id' }, l.id),
        h('span', { class: 'unit-lesson-info' },
          h('strong', { class: 'unit-lesson-title' }, l.title),
          h('span', { class: 'unit-lesson-meta' }, l.topic + ' · ' + l.patterns)
        ),
        h('span', { class: 'unit-lesson-status' + (done ? ' is-done' : '') },
          built ? (done ? 'Done' : 'Open') : 'Coming soon')
      ];
      return h('li', { 'data-lesson': l.id },
        built
          ? h('a', { class: 'unit-lesson available', href: '#/lesson/' + built.code }, kids)
          : h('div', { class: 'unit-lesson coming-soon', 'aria-disabled': 'true' }, kids)
      );
    }));
  }

  function unitSpellingLinks(unitNum) {
    const sp = window.ASR_SPELLING && window.ASR_SPELLING.units;
    const su = sp && sp.find((x) => x.n === unitNum);
    if (!su) return null;
    const hasChoice = !!(su.choices && su.choices.length);
    return h('div', { class: 'unit-games', 'data-unit-games': String(unitNum) },
      h('span', { class: 'unit-games-label' }, 'Spelling games'),
      h('div', { class: 'unit-games-links' },
        h('a', { class: 'unit-game-link', href: '#/games/soundbox/' + unitNum }, 'Sound Box Fix'),
        hasChoice ? h('a', { class: 'unit-game-link', href: '#/games/choice/' + unitNum }, 'Pattern Choice') : null,
        h('a', { class: 'unit-game-link', href: '#/games/detective/' + unitNum }, 'Spelling Detective')
      )
    );
  }

  function unitRoadmap(showOutcome) {
    return h('ol', { class: 'unit-grid' }, SCOPE.units.map((u) => {
      const available = u.lessons.map(builtLesson).filter(Boolean);
      const done = available.filter((l) => isDone('lesson_' + l.id)).length;
      const status = !available.length ? 'Coming soon'
        : !showOutcome && done ? done + ' of ' + u.lessons.length + ' completed'
        : available.length + ' of ' + u.lessons.length + ' available';
      return h('li', { class: 'unit-tile' + (available.length ? ' has-available' : ''), 'data-unit': u.n },
        h('details', null,
          h('summary', null,
            h('span', { class: 'unit-number', 'aria-hidden': 'true' }, String(u.n).padStart(2, '0')),
            h('span', { class: 'unit-summary' },
              h('span', { class: 'unit-name' }, h('span', { class: 'unit-prefix' }, 'Unit ' + u.n), u.name),
              h('span', { class: 'unit-patterns' }, u.patterns),
              h('span', { class: 'unit-count' },
                h('span', null, u.lessons.length + (u.lessons.length === 1 ? ' lesson' : ' lessons')),
                h('span', { class: 'unit-status' }, status))
            ),
            h('span', { class: 'unit-chevron', 'aria-hidden': 'true' })
          ),
          h('div', { class: 'unit-content' },
            showOutcome ? h('p', { class: 'unit-outcome' }, u.outcome) : null,
            curriculumList(u.lessons),
            unitSpellingLinks(u.n)
          )
        )
      );
    }));
  }

  /* ---------- Home Screen: Island Readers-inspired sidebar + grown-up multi-topic dashboard ---------- */
  function renderHome(root) {
    root.innerHTML = '';
    document.body.classList.add('wide-layout');
    const hs = homeState();
    const lessons = hs.lessons;
    const pct = Math.round((hs.completedCount / lessons.length) * 100);

    const sideFoot = (extra) => h('div', { class: 'side-foot ' + extra },
      teacherNotes(),
      h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/sources') }, icon('book'), 'Verified Sources')
    );

    const side = h('aside', { class: 'homeside', 'aria-label': 'Code Lab navigation' },
      h('div', { class: 'side-top' },
        h('h1', { class: 'side-title' },
          h('span', { class: 'brand-dot', 'aria-hidden': 'true' }),
          'Code Lab'
        ),
        h('button', { class: 'btn-icon', type: 'button', 'aria-label': 'Settings', onclick: openTeacherModal }, icon('gear'))
      ),
      h('p', { class: 'side-caption' }, 'Real science. Step-by-step phonics for older kids, teens, and adults.'),
      h('button', { class: 'aboutbtn', type: 'button', onclick: () => nav('#/about') }, icon('info'), 'About Code Lab'),
      h('div', { class: 'side-actions' },
        h('button', { class: 'btn-primary side-start', type: 'button', onclick: () => nav('#/lesson/' + hs.nextLesson.code) }, hs.startLabel),
        h('button', { class: 'btn-secondary side-check', type: 'button', onclick: () => nav('#/soundcheck') }, hs.scLabel),
        h('button', { class: 'btn-secondary side-games', type: 'button', onclick: () => nav('#/games') }, 'Practice Games'),
        hs.scNote ? h('p', { class: 'side-note' }, hs.scNote) : null
      ),
      sideFoot('desktop-only')
    );

    const hero = h('section', { class: 'dash-hero' },
      h('div', { class: 'dash-hero-media' },
        h('img', { src: 'img/hero-codelab-multi.jpg', alt: 'Dark ocean wave lit with cyan bioluminescence, shark silhouette below, and amber storm glow above' }),
        h('div', { class: 'dash-hero-scrim' })
      ),
      h('div', { class: 'dash-hero-body' },
        h('h2', { class: 'dash-hero-title' }, 'Crack the reading code with real science'),
        h('p', { class: 'dash-hero-sub' }, 'Structured phonics from short vowels to multi-syllable words, using sharks, ants, storms, and the human body.'),
        h('div', { class: 'prog-wrap', 'aria-label': 'Progress in available lessons' },
          h('div', { class: 'prog-meta' },
            h('span', null, 'Your progress'),
            h('span', { class: 'prog-num' }, hs.completedCount + ' of ' + lessons.length + ' available lessons')
          ),
          h('div', { class: 'prog-track' },
            h('div', { class: 'prog-fill', style: 'width:' + pct + '%' })
          )
        )
      )
    );

    /* Available lessons */
    const lessonGrid = h('div', { class: 'path-list' },
      lessons.map((l) => {
        const done = isDone('lesson_' + l.id);
        return h('button', {
          class: 'path-card' + (done ? ' is-done' : ''), type: 'button',
          onclick: () => nav('#/lesson/' + l.code)
        },
          h('div', { class: 'path-thumb' },
            h('img', { src: l.thumb, alt: l.title, loading: 'lazy' })
          ),
          h('div', { class: 'path-info' },
            h('div', { class: 'path-meta-row' },
              h('span', { class: 'hud-label' }, 'Lesson ' + l.code),
              h('span', { class: 'topic-pill' }, l.topicLabel),
              done ? h('span', { class: 'done-pill' }, 'Done') : null
            ),
            h('strong', { class: 'path-title' }, l.title),
            h('span', { class: 'path-skill' }, l.skill + ' — ' + l.skillDetail)
          )
        );
      })
    );

    /* 6-topic browse library */
    const topicGrid = h('div', { class: 'topic-grid' },
      DATA.topics.map((t) => h('button', {
        class: 'topic-card' + (t.status === 'upcoming' ? ' is-upcoming' : ''), type: 'button',
        onclick: () => nav('#/topic/' + t.id)
      },
        h('div', { class: 'topic-cover' },
          h('img', { src: t.cover, alt: t.alt, loading: 'lazy' }),
          t.status === 'upcoming' ? h('span', { class: 'topic-badge upcoming' }, 'Coming soon') : h('span', { class: 'topic-badge' }, '1 lesson')
        ),
        h('div', { class: 'topic-body' },
          h('strong', { class: 'topic-name' }, t.name),
          h('p', { class: 'topic-tag' }, t.tagline)
        )
      ))
    );

    /* Practice Games quick strip */
    const gamesStrip = h('div', { class: 'games-strip' },
      (window.ASR_GAMES ? window.ASR_GAMES.GAME_LIST : []).map((g) => h('button', {
        class: 'game-mini', type: 'button',
        onclick: () => nav('#/games/' + g.id)
      },
        h('span', { class: 'hud-label' }, g.skill),
        h('strong', { class: 'game-mini-title' }, g.title),
        h('span', { class: 'muted small' }, g.tag)
      ))
    );

    const stage = h('div', { class: 'homestage' },
      hero,
      h('section', { class: 'dash-sec' },
        h('div', { class: 'sec-head' },
          h('h2', { class: 'sec-h' }, 'Available Lessons'),
          h('span', { class: 'muted small' }, 'Science of Reading aligned')
        ),
        lessonGrid
      ),
      h('section', { class: 'dash-sec', id: 'program-roadmap' },
        h('div', { class: 'sec-head' },
          h('h2', { class: 'sec-h' }, 'Program Roadmap'),
          h('span', { class: 'muted small' }, SCOPE.units.length + ' units · ' + CURRICULUM.length + ' lessons')
        ),
        unitRoadmap(false)
      ),
      h('section', { class: 'dash-sec' },
        h('div', { class: 'sec-head' },
          h('h2', { class: 'sec-h' }, 'Explore Topics'),
          h('span', { class: 'muted small' }, '6 high-interest science worlds')
        ),
        topicGrid
      ),
      h('section', { class: 'dash-sec' },
        h('div', { class: 'sec-head' },
          h('h2', { class: 'sec-h' }, 'Practice Games'),
          h('button', { class: 'btn-ghost small-link', type: 'button', onclick: () => nav('#/games') }, 'Open all games')
        ),
        gamesStrip
      ),
      sideFoot('mobile-only')
    );

    root.append(h('div', { class: 'homegrid' }, side, stage));
  }

  /* ---------- Topic Detail Screen ---------- */
  function renderTopic(root, topicId) {
    const t = DATA.topics.find((x) => x.id === topicId);
    if (!t) { nav('#/'); return; }
    const matching = DATA.unit1.lessons.filter((l) => t.lessonIds.includes(l.id));
    const planned = CURRICULUM.filter((l) => l.topic === t.name && !builtLesson(l));

    root.innerHTML = '';
    root.append(h('section', { class: 'panel' },
      h('div', { class: 'top-row' },
        h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home'),
        h('span', { class: 'hud-label' }, 'Topic World')
      ),
      h('figure', { class: 'topic-hero-fig' },
        h('img', { src: t.cover, alt: t.alt })
      ),
      h('h1', { class: 'page-title' }, t.name),
      h('p', { class: 'muted' }, t.tagline),
      matching.length ? h('div', { class: 'topic-lessons' },
        h('h2', { class: 'sec-h' }, 'Available now'),
        matching.map((l) => h('div', { class: 'sor-card' },
          h('div', { class: 'card-top' },
            h('span', { class: 'hud-label' }, 'Lesson ' + l.code),
            h('span', { class: 'muted small' }, 'Grade ' + l.fkGrade + ' · ' + l.decodablePct + ' decodable')
          ),
          h('h3', { class: 'sor-h2' }, l.title),
          h('p', { class: 'muted small' }, 'Reading skill: ' + l.skill + ' (' + l.skillDetail + ')'),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + l.code) }, 'Start Lesson ' + l.code),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'Practice Games')
          )
        ))
      ) : null,
      planned.length ? h('div', { class: 'topic-lessons topic-planned' },
        h('h2', { class: 'sec-h' }, 'Later lessons'),
        curriculumList(planned)
      ) : null
    ));
  }

  /* ---------- Dedicated About Screen ---------- */
  function renderAbout(root) {
    const hs = homeState();
    root.innerHTML = '';
    root.append(h('section', { class: 'panel' },
      h('div', { class: 'top-row' },
        h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home'),
        h('span', { class: 'hud-label' }, 'Program Overview')
      ),
      h('h1', { class: 'page-title' }, 'About Code Lab'),
      h('p', { class: 'muted' }, 'Code Lab teaches explicit, systematic phonics to older kids, teens, and adults reading at a 1st–2nd grade level—using real science and survival topics instead of babyish stories.'),
      h('div', { class: 'sor-card' },
        h('h2', { class: 'sor-h2' }, 'Who it is for & what they gain'),
        h('p', { class: 'sor-copy' }, 'Built for learners ages 9+ who still guess at unfamiliar words. The goal is steady, independent decoding of both single-syllable and multi-syllable words.'),
        h('p', { class: 'sor-copy' }, 'Every available lesson runs the same 6-step Science of Reading loop: Hook → Map sounds → Word chain & syllables → Read with tap-for-help → Spell → Quick check.')
      ),
      h('section', { class: 'dash-sec about-roadmap' },
        h('div', { class: 'sec-head' },
          h('h2', { class: 'sec-h' }, SCOPE.units.length + '-Unit Scope & Sequence'),
          h('span', { class: 'muted small' }, CURRICULUM.length + ' lessons')
        ),
        unitRoadmap(true)
      ),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + hs.nextLesson.code) }, hs.startLabel),
        h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/soundcheck') }, hs.scLabel),
        h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/sources') }, 'Verified Sources')
      )
    ));
  }

  /* ---------- Verified Sources Screen ---------- */
  function renderSources(root) {
    root.innerHTML = '';
    root.append(h('section', { class: 'panel' },
      h('div', { class: 'top-row' },
        h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home'),
        h('span', { class: 'hud-label' }, 'Checked Science')
      ),
      h('h1', { class: 'page-title' }, 'Verified Science & Safety Sources'),
      h('p', { class: 'muted' }, 'Every fact in Code Lab comes from a real, checkable source. We never invent science or safety claims.'),
      h('div', { class: 'sources-list' },
        DATA.sources.map((s) => h('article', { class: 'sor-card source-item' },
          h('span', { class: 'hud-label' }, s.lesson),
          h('h2', { class: 'source-title' }, s.title),
          h('p', { class: 'muted small' }, s.org),
          h('p', { class: 'sor-copy' }, s.note),
          h('a', { class: 'source-link', href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.url)
        ))
      )
    ));
  }

  /* ---------- Settings / Teacher Modal ---------- */
  function openTeacherModal() {
    const modalRoot = $('#modal-root');
    modalRoot.innerHTML = '';
    const st = S();
    const close = () => { modalRoot.innerHTML = ''; };

    const fontInput = h('input', {
      type: 'checkbox', checked: !!(st.settings && st.settings.largeText),
      onchange: (e) => { st.settings.largeText = e.target.checked; save(); applySettings(); }
    });
    const motionInput = h('input', {
      type: 'checkbox', checked: !!(st.settings && st.settings.reduceMotion),
      onchange: (e) => { st.settings.reduceMotion = e.target.checked; save(); applySettings(); }
    });

    const resetBtn = h('button', {
      class: 'btn-ghost', type: 'button',
      onclick: () => {
        if (resetBtn.dataset.armed) { resetAll(); close(); nav('#/'); }
        else { resetBtn.dataset.armed = '1'; resetBtn.textContent = 'Tap again to clear saved progress'; }
      }
    }, 'Reset local progress');

    const overlay = h('div', { class: 'modal-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Settings' },
      h('div', { class: 'modal-card' },
        h('div', { class: 'modal-head' },
          h('h2', null, 'Settings & Teacher Tools'),
          h('button', { class: 'btn-icon', type: 'button', 'aria-label': 'Close', onclick: close }, icon('close'))
        ),
        h('label', { class: 'opt-row' }, h('span', null, 'Larger reading text'), fontInput),
        h('label', { class: 'opt-row' }, h('span', null, 'Reduce motion'), motionInput),
        h('div', { class: 'modal-actions' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => { close(); nav('#/soundcheck'); } }, 'Sound Check profile'),
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => { close(); nav('#/sources'); } }, 'Verified sources'),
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
    document.body.classList.remove('wide-layout');
    applySettings();
    const root = $('#app');
    const hash = location.hash || '#/';
    const parts = hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'soundcheck') {
      window.ASR_SOUNDCHECK.renderSoundCheck(root, nav);
    } else if (parts[0] === 'games') {
      if (parts[1]) window.ASR_GAMES.renderGame(root, parts[1], nav, parts[2]);
      else window.ASR_GAMES.renderGamesHub(root, nav);
    } else if (parts[0] === 'topic' && parts[1]) {
      renderTopic(root, parts[1]);
    } else if (parts[0] === 'lesson' && parts[1]) {
      const stp = parseInt(parts[2] || '0', 10) || 0;
      window.ASR_LESSON_ENGINE.renderLesson(root, parts[1], stp, nav);
    } else if (parts[0] === 'sources') {
      renderSources(root);
    } else if (parts[0] === 'about') {
      renderAbout(root);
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
