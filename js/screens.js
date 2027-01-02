/* Code Lab Router & Screens: Home, 22-Unit Map, Unit Landing, About, Sources.
   - Starts at Unit 1 (22 units, 59 lessons matching Island Readers; Foundations skipped).
   - No separate "worlds" maze: topics are a data-driven theme picker/filter from window.ASR_TOPICS.
   - Teacher Mode opens any unit, lesson, or stop; Student Mode unlocks in order. */
(function () {
  'use strict';
  const { h, $, icon, S, resetAll, applySettings, newScreen } = window.ASR;
  const NAV = window.ASR_NAV;

  const SUNNY_BANNERS = [
    'img/ep01-road.jpg',
    'img/ep04-hero.jpg',
    'img/hero-scent.jpg',
    'img/ep01-hero.jpg',
    'img/ep03-hero.jpg',
    'img/ep05-hero.jpg'
  ];

  let activeTopicFilter = 'all';

  function nav(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  function unitProgress(u) {
    const total = u.lessons.length;
    const done = u.lessons.filter((l) => NAV.isLessonDone(l.id)).length;
    return { done, total };
  }

  /* ======================================================================
     HOME (#/ or #/home)
     ====================================================================== */
  function renderHome(root) {
    const units = NAV.getUnits();
    const allLessons = NAV.allScopeLessons();
    const completedCount = allLessons.filter((l) => NAV.isLessonDone(l.id)).length;
    const nextL = NAV.nextStudentLesson();
    const u1 = NAV.getScopeUnit(1);
    const topics = NAV.getTopics();
    const pl = (S().placement) || {};

    const startLabel = completedCount === 0
      ? 'Start Lesson ' + nextL.id
      : 'Continue Lesson ' + nextL.id;

    root.append(
      NAV.renderTopBar('home', nav),
      h('section', { class: 'page-wrap' },
        h('div', { class: 'hero-card' },
          h('div', { class: 'hero-media' },
            h('img', {
              src: 'img/ep04-hero.jpg',
              alt: 'Realistic black ants walking along a sunlit path into a miniature stone shelter built on an open book in green grass'
            })
          ),
          h('div', { class: 'hero-copy' },
            h('span', { class: 'kicker' }, 'Science of Reading · Units 1–22'),
            h('h1', { class: 'hero-title' }, 'Real science. Step-by-step phonics.'),
            h('p', { class: 'lead-copy' }, 'Built for older kids, teens, and adults reading at a 1st–2nd grade level. Clear 10-stop lessons (~19.5 min each), zero babyish fluff.'),
            h('div', { class: 'btn-row' },
              h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + nextL.id) }, startLabel + ' →'),
              h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/units') }, '22-Unit Map'),
              h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/soundcheck') }, pl.done ? 'Sound Check Results' : '2-Min Sound Check')
            ),
            h('p', { class: 'muted small' }, completedCount + ' of ' + allLessons.length + ' lessons completed · ' + (NAV.isTeacherMode() ? 'Teacher Mode: all units open' : 'Student Mode: lessons unlock in order'))
          )
        ),

        /* Unit 1 Quick Start Card */
        u1 ? h('div', { class: 'section-block' },
          h('div', { class: 'section-head' },
            h('div', null,
              h('span', { class: 'kicker' }, 'Start Here · Unit 1'),
              h('h2', { class: 'section-title' }, 'Unit 1: ' + u1.name),
              h('p', { class: 'muted small' }, u1.patterns + ' · 4 lessons · ~19.5 min each')
            ),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/1') }, 'Open Unit 1 →')
          ),
          h('div', { class: 'lesson-grid' },
            u1.lessons.map((l) => renderLessonCard(u1, l))
          )
        ) : null,

        /* Data-driven Topic Themes (picker filters Unit Map; no separate worlds maze) */
        topics.length ? h('div', { class: 'section-block' },
          h('div', { class: 'section-head' },
            h('div', null,
              h('span', { class: 'kicker' }, 'High-Interest Science Themes'),
              h('h2', { class: 'section-title' }, 'Topic Themes'),
              h('p', { class: 'muted small' }, 'Pick a theme to see which units and lessons feature it on the 22-Unit Map.')
            )
          ),
          h('div', { class: 'topic-strip', 'data-testid': 'topic-picker' },
            topics.map((t) => h('button', {
              class: 'topic-card',
              type: 'button',
              'data-topic-id': t.id,
              onclick: () => { activeTopicFilter = t.id; nav('#/units'); }
            },
              t.image
                ? h('img', { class: 'topic-thumb', src: t.image, alt: t.alt || t.name, loading: 'lazy' })
                : h('div', { class: 'topic-thumb topic-thumb-placeholder' },
                    h('strong', null, t.name),
                    h('span', null, 'Art placeholder')),
              h('div', { class: 'topic-card-body' },
                h('span', { class: 'topic-card-name' }, t.name),
                h('span', { class: 'topic-card-blurb' }, t.blurb)
              )
            ))
          )
        ) : null,

        /* Practice Games & Tools Row */
        h('div', { class: 'section-block' },
          h('div', { class: 'section-head' },
            h('div', null,
              h('span', { class: 'kicker' }, 'Daily Practice'),
              h('h2', { class: 'section-title' }, 'Spelling Games & Tools')
            )
          ),
          h('div', { class: 'tools-grid' },
            h('button', { class: 'tool-card', type: 'button', onclick: () => nav('#/games') },
              h('span', { class: 'kicker' }, 'All 22 Units'),
              h('strong', null, '4 Spelling Games + Speed Read'),
              h('span', { class: 'muted small' }, 'Sound Box Fix, Pattern Choice, Spelling Detective, and spaced Review List.')
            ),
            h('button', { class: 'tool-card', type: 'button', onclick: () => nav('#/games/review') },
              h('span', { class: 'kicker' }, 'Spaced Review'),
              h('strong', null, 'Review List'),
              h('span', { class: 'muted small' }, 'Missed words return across sessions and drop off after 3 correct sessions.')
            ),
            h('button', { class: 'tool-card', type: 'button', onclick: () => nav('#/about') },
              h('span', { class: 'kicker' }, 'Program Info'),
              h('strong', null, 'How Code Lab Works & Sources'),
              h('span', { class: 'muted small' }, 'Island Readers 22-unit scope & sequence, Science of Reading alignment, and citations.')
            )
          )
        )
      )
    );
  }

  /* ======================================================================
     SHARED LESSON CARD
     ====================================================================== */
  function renderLessonCard(u, l, noticeTarget) {
    const done = NAV.isLessonDone(l.id);
    const unlocked = NAV.isLessonUnlocked(l.id);
    const topic = NAV.getTopicForLesson(l.id);
    const stopsDone = NAV.getStopProgress(l.id).size;
    const isBuilt = !!(window.ASR_LESSON_ENGINE && window.ASR_LESSON_ENGINE.findUnitLesson(l.id));
    const statusLabel = done ? 'Done' : (!unlocked ? 'Locked' : (isBuilt ? 'Open' : 'Coming soon'));

    return h('button', {
      class: 'lesson-card' + (done ? ' is-done' : '') + (!unlocked ? ' is-locked' : ''),
      type: 'button',
      'data-lesson': l.id,
      'data-unlocked': unlocked ? 'true' : 'false',
      onclick: () => {
        if (!unlocked) {
          if (noticeTarget) {
            noticeTarget.textContent = 'Lesson ' + l.id + ' is locked in Student Mode. Complete the previous lesson first, or switch on Teacher Mode in the top bar.';
            noticeTarget.hidden = false;
          }
          return;
        }
        nav('#/lesson/' + l.id);
      }
    },
      h('div', { class: 'lesson-card-top' },
        h('span', { class: 'lesson-code' }, l.id),
        h('span', { class: 'lesson-status' + (done ? ' is-done' : (!unlocked ? ' is-locked' : '')) }, statusLabel)
      ),
      h('strong', { class: 'lesson-card-title' }, l.title || l.skill),
      h('span', { class: 'lesson-card-skill' }, l.skill),
      h('div', { class: 'lesson-card-meta' },
        topic ? h('span', { class: 'topic-pill' }, topic.name) : null,
        l.titleDraft ? h('span', { class: 'title-draft' }, 'title draft') : null,
        isBuilt ? h('span', { class: 'muted small' }, stopsDone + '/10 stops') : null
      )
    );
  }

  /* ======================================================================
     22-UNIT MAP (#/units)
     ====================================================================== */
  function renderUnitsMap(root) {
    const units = NAV.getUnits();
    const topics = NAV.getTopics();
    const teacher = NAV.isTeacherMode();
    const lockNotice = h('p', { class: 'lock-notice', role: 'status', hidden: true });

    const filteredUnits = activeTopicFilter === 'all'
      ? units
      : units.filter((u) => u.lessons.some((l) => {
          const t = NAV.getTopicForLesson(l.id);
          return t && t.id === activeTopicFilter;
        }));

    root.append(
      NAV.renderTopBar('units', nav),
      h('section', { class: 'page-wrap' },
        h('div', { class: 'where-bar' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home'),
          h('span', { class: 'where-crumb' }, '22 Units · 59 Lessons')
        ),
        h('div', { class: 'page-head' },
          h('h1', { class: 'page-title' }, '22-Unit Map'),
          h('p', { class: 'muted' }, teacher
            ? 'Teacher Mode is ON — tap any unit or lesson to open it directly.'
            : 'Follow the exact 22-unit phonics sequence starting at Unit 1. Switch on Teacher Mode above to jump anywhere.')
        ),

        /* Data-driven topic filter bar */
        topics.length ? h('div', { class: 'filter-bar', role: 'group', 'aria-label': 'Filter by topic theme' },
          h('button', {
            class: 'filter-pill' + (activeTopicFilter === 'all' ? ' is-active' : ''),
            type: 'button',
            onclick: () => { activeTopicFilter = 'all'; route(); }
          }, 'All units (22)'),
          topics.map((t) => h('button', {
            class: 'filter-pill' + (activeTopicFilter === t.id ? ' is-active' : ''),
            type: 'button',
            'data-filter-topic': t.id,
            onclick: () => { activeTopicFilter = t.id; route(); }
          }, t.name))
        ) : null,

        activeTopicFilter !== 'all' && NAV.getTopic(activeTopicFilter)
          ? h('p', { class: 'muted filter-description' }, NAV.getTopic(activeTopicFilter).blurb)
          : null,

        lockNotice,

        h('div', { class: 'units-grid', id: 'units-map' },
          filteredUnits.map((u) => {
            const prog = unitProgress(u);
            const unlocked = NAV.isUnitUnlocked(u.n);
            const hasUnitData = !!(window.ASR_UNITS && window.ASR_UNITS[String(u.n)]);
            return h('article', {
              class: 'unit-card' + (!unlocked ? ' is-locked' : '') + (hasUnitData ? ' is-built' : ''),
              'data-unit': String(u.n)
            },
              h('div', { class: 'unit-card-head' },
                h('span', { class: 'unit-num' }, String(u.n).padStart(2, '0')),
                h('div', { class: 'unit-card-titles' },
                  h('span', { class: 'kicker' }, 'Unit ' + u.n + (hasUnitData ? ' · Ready' : ' · Games ready')),
                  h('h2', { class: 'unit-card-name' }, u.name),
                  h('p', { class: 'unit-card-patterns' }, u.patterns)
                ),
                h('span', { class: 'unit-prog-pill' }, prog.done + '/' + prog.total)
              ),
              h('div', { class: 'unit-card-lessons' },
                u.lessons.map((l) => {
                  const lUnlocked = NAV.isLessonUnlocked(l.id);
                  const lDone = NAV.isLessonDone(l.id);
                  return h('button', {
                    class: 'mini-lesson-pill' + (lDone ? ' is-done' : '') + (!lUnlocked ? ' is-locked' : ''),
                    type: 'button',
                    'data-lesson': l.id,
                    onclick: () => {
                      if (!lUnlocked) {
                        lockNotice.textContent = 'Unit ' + u.n + ' · Lesson ' + l.id + ' is locked in Student Mode. Turn on Teacher Mode to open any lesson.';
                        lockNotice.hidden = false;
                        return;
                      }
                      nav('#/lesson/' + l.id);
                    }
                  },
                    h('span', { class: 'mini-lesson-skill' }, l.id + ' ' + l.skill),
                    (() => {
                      const t = NAV.getTopicForLesson(l.id);
                      return t ? h('span', { class: 'mini-lesson-topic' }, t.name) : null;
                    })(),
                    l.title ? h('span', { class: 'mini-lesson-title' }, l.title,
                      l.titleDraft ? h('span', { class: 'title-draft' }, 'title draft') : null) : null
                  );
                })
              ),
              h('div', { class: 'unit-card-actions' },
                h('button', {
                  class: 'btn-primary btn-sm',
                  type: 'button',
                  onclick: () => nav('#/unit/' + u.n)
                }, 'Open Unit ' + u.n),
                h('button', {
                  class: 'btn-secondary btn-sm',
                  type: 'button',
                  onclick: () => nav('#/games/soundbox/' + u.n)
                }, 'Spelling Games')
              )
            );
          })
        )
      )
    );
  }

  /* ======================================================================
     UNIT LANDING (#/unit/:n)
     ====================================================================== */
  function renderUnitLanding(root, unitNum) {
    const u = NAV.getScopeUnit(unitNum);
    if (!u) { nav('#/units'); return; }
    const spellingUnit = window.ASR_SPELLING && (window.ASR_SPELLING.units || []).find((x) => x.n === u.n);
    const hasChoices = !!(spellingUnit && spellingUnit.choices && spellingUnit.choices.length);
    const banner = SUNNY_BANNERS[(u.n - 1) % SUNNY_BANNERS.length];
    const lockNotice = h('p', { class: 'lock-notice', role: 'status', hidden: true });
    const prevU = u.n > 1 ? u.n - 1 : null;
    const nextU = u.n < 22 ? u.n + 1 : null;

    root.append(
      NAV.renderTopBar('units', nav),
      h('section', { class: 'page-wrap' },
        h('div', { class: 'where-bar' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/units') }, icon('back'), 'All 22 Units'),
          h('span', { class: 'where-crumb' }, 'Unit ' + u.n + ' of 22')
        ),
        h('div', { class: 'unit-banner' },
          h('img', { src: banner, alt: 'Unit ' + u.n + ' science scene' }),
          h('div', { class: 'unit-banner-ribbon' },
            h('span', { class: 'kicker' }, 'Unit ' + u.n + ' · ' + u.lessons.length + ' lessons'),
            h('h1', { class: 'unit-banner-title' }, 'Unit ' + u.n + ': ' + u.name),
            h('p', { class: 'unit-banner-patterns' }, u.patterns)
          )
        ),
        lockNotice,
        h('div', { class: 'section-block' },
          h('h2', { class: 'section-title' }, 'Lessons in Unit ' + u.n),
          h('div', { class: 'lesson-grid' },
            u.lessons.map((l) => renderLessonCard(u, l, lockNotice))
          )
        ),
        h('div', { class: 'section-block' },
          h('h2', { class: 'section-title' }, 'Unit ' + u.n + ' Spelling Games'),
          h('p', { class: 'muted small' }, 'Uses only Unit ' + u.n + ' words and patterns. Calm feedback, no streaks.'),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/games/soundbox/' + u.n) }, 'Sound Box Fix'),
            hasChoices ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/choice/' + u.n) }, 'Pattern Choice') : null,
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/detective/' + u.n) }, 'Spelling Detective'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/review/' + u.n) }, 'Review List')
          )
        ),
        h('div', { class: 'stop-footer' },
          prevU ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/' + prevU) }, '← Unit ' + prevU) : h('span'),
          nextU ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/' + nextU) }, 'Unit ' + nextU + ' →') : h('span')
        )
      )
    );
  }

  /* ======================================================================
     ABOUT & SOURCES (#/about, #/sources)
     ====================================================================== */
  function renderAbout(root) {
    root.append(
      NAV.renderTopBar('home', nav),
      h('section', { class: 'page-wrap' },
        h('div', { class: 'where-bar' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home'),
          h('span', { class: 'where-crumb' }, 'About Code Lab')
        ),
        h('div', { class: 'card' },
          h('span', { class: 'kicker' }, 'About Code Lab'),
          h('h1', { class: 'page-title' }, 'Older-reader phonics, built on real science.'),
          h('p', { class: 'lead-copy' }, 'Code Lab uses Island Readers’ proven 22-unit phonics scope and sequence (59 lessons, starting at Unit 1) paired with grown-up science passages, 10-stop lessons (~19.5 min), and 4 spelling games across all 22 units.'),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/units') }, 'Browse all 22 units'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/sources') }, 'Science sources'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => { if (confirm('Reset all local Code Lab progress?')) { resetAll(); nav('#/'); } } }, 'Reset progress')
          )
        )
      )
    );
  }

  function renderSources(root) {
    const sources = Object.values(window.ASR_UNITS || {}).flatMap((u) =>
      (u.lessons || []).flatMap((l) =>
        ((l.passage && l.passage.facts) || []).filter((f) => f.source).map((f) => ({
          title: 'Lesson ' + l.id + ' · ' + (f.source_name || l.title),
          url: f.source
        }))));
    root.append(
      NAV.renderTopBar('home', nav),
      h('section', { class: 'page-wrap' },
        h('div', { class: 'where-bar' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/about') }, icon('back'), 'About'),
          h('span', { class: 'where-crumb' }, 'Science Sources')
        ),
        h('div', { class: 'card' },
          h('h1', { class: 'page-title' }, 'Checked Science Sources'),
          h('ul', { class: 'sources-list' },
            sources.map((s) => h('li', null,
              h('strong', null, s.title || s.name || 'Source'),
              s.url ? h('div', null, h('a', { class: 'source-link', href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.url)) : null
            ))
          )
        )
      )
    );
  }

  /* ======================================================================
     ROUTER
     ====================================================================== */
  function route() {
    newScreen();
    applySettings();
    NAV.applyBodyMode();
    const app = $('#app');
    app.innerHTML = '';
    const hash = location.hash || '#/';

    const unitM = /^#\/unit\/(\d+)$/.exec(hash);
    if (unitM) { renderUnitLanding(app, Number(unitM[1])); return; }

    const lessonM = /^#\/lesson\/([0-9]+\.[0-9]+|ep\d+)(?:\/(\d+))?$/.exec(hash);
    if (lessonM) {
      window.ASR_LESSON_ENGINE.renderLesson(app, lessonM[1], lessonM[2] ? Number(lessonM[2]) : 0, nav);
      return;
    }

    if (hash === '#/units' || /^#\/topic\//.test(hash)) { renderUnitsMap(app); return; }

    if (hash === '#/soundcheck') {
      app.append(NAV.renderTopBar('soundcheck', nav));
      const wrap = h('div', { class: 'page-wrap' });
      app.append(wrap);
      window.ASR_SOUNDCHECK.renderSoundCheck(wrap, nav);
      return;
    }

    if (hash === '#/games' || hash.startsWith('#/games/')) {
      app.append(NAV.renderTopBar('games', nav));
      const wrap = h('div', { class: 'page-wrap' });
      app.append(wrap);
      const sub = hash.replace(/^#\/games\/?/, '');
      if (!sub) { window.ASR_GAMES.renderGamesHub(wrap, nav); return; }
      const parts = sub.split('/');
      window.ASR_GAMES.renderGame(wrap, parts[0], nav, parts[1] ? Number(parts[1]) : null);
      return;
    }

    if (hash === '#/about') { renderAbout(app); return; }
    if (hash === '#/sources') { renderSources(app); return; }

    renderHome(app);
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('codelab:modechange', route);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  route();
})();
