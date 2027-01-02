/* Code Lab Router & Screens: Home, 22-Unit Map, Unit Landing, About, Sources.
   - Starts at Unit 1 (22 units, 59 lessons matching Island Readers; Foundations skipped).
   - No separate "worlds" maze: topics are a data-driven theme picker/filter from window.ASR_TOPICS.
   - Teacher Mode opens any unit, lesson, or stop; Student Mode unlocks in order. */
(function () {
  'use strict';
  const { h, $, icon, S, resetAll, applySettings, newScreen } = window.ASR;
  const NAV = window.ASR_NAV;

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

  function renderCurrentCard(nextL, teacher) {
    const u = NAV.getScopeUnit(nextL.unit);
    const progress = unitProgress(u);
    const topic = NAV.getTopicForLesson(nextL.id);
    const graphemes = nextL.focus || [];
    return h('section', {
      class: 'card current-card' + (teacher ? ' is-compact' : ''),
      'data-testid': 'current-lesson',
      'data-lesson': nextL.id,
      'aria-label': 'You are here'
    },
      h('div', { class: 'current-top' },
        h('span', { class: 'kicker' }, 'You are here'),
        h('span', { class: 'current-progress' }, progress.done + ' of ' + progress.total + ' lessons')
      ),
      h('h2', { class: 'section-title current-unit' }, 'Unit ' + u.n + ' · ' + u.name),
      h('div', { class: 'current-sound' },
        h('div', { class: 'current-skill' }, nextL.skill),
        graphemes.length ? h('div', { class: 'current-graphemes' },
          graphemes.map((g) => h('span', { class: 'letter-tile current-grapheme' }, g))) : null
      ),
      h('div', { class: 'current-next' },
        h('div', { class: 'current-title' }, 'Lesson ' + nextL.id + ': ' + (nextL.title || nextL.skill)),
        topic ? h('span', { class: 'topic-pill' }, NAV.getTopicLabel(nextL.id)) : null
      ),
      h('button', {
        class: 'btn-primary current-continue',
        type: 'button',
        onclick: () => nav('#/lesson/' + nextL.id)
      }, 'Continue →')
    );
  }

  /* ======================================================================
     HOME (#/ or #/home)
     ====================================================================== */
  function renderHome(root) {
    const teacher = NAV.isTeacherMode();
    const nextL = NAV.nextStudentLesson();
    const topics = NAV.getTopics();
    const pl = (S().placement) || {};

    root.append(
      NAV.renderTopBar('home', nav),
      h('section', { class: 'page-wrap home-wrap' },
        h('div', { class: 'home-where where-crumb' }, 'Home › Unit ' + nextL.unit + ' › Lesson ' + nextL.id),
        renderCurrentCard(nextL, teacher),
        /* Data-driven Topic Themes (picker filters Unit Map; no separate worlds maze) */
        topics.length ? h('div', { class: 'section-block' },
          h('div', { class: 'section-head' },
            h('div', null,
              h('h2', { class: 'section-title' }, 'Pick a topic')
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

        h('div', { class: 'section-block' },
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/units') }, 'All units'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'Word games'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/review') }, 'Words to review'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/soundcheck') }, pl.done ? 'Sound Check Results' : 'Sound Check'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/about') }, teacher ? 'How Code Lab Works & Sources' : 'Help and sources')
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
            noticeTarget.textContent = 'Lesson ' + l.id + ' is locked. Finish the lesson before it first.';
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
        topic ? h('span', { class: 'topic-pill' }, NAV.getTopicLabel(l.id)) : null,
        l.titleDraft ? h('span', { class: 'title-draft' }, 'title draft') : null,
        isBuilt ? h('span', { class: 'muted small' }, stopsDone + ' of 10 stops') : null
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
    const nextL = NAV.nextStudentLesson();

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
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/') }, '← Back'),
          h('span', { class: 'where-crumb' }, 'Home › All units')
        ),
        h('section', { class: 'card map-current' },
          h('div', null,
            h('span', { class: 'kicker' }, 'You are here'),
            h('h2', { class: 'section-title' }, 'Unit ' + nextL.unit + ' · ' + nextL.unitName),
            h('p', { class: 'map-current-lesson' }, 'Lesson ' + nextL.id + ' · ' + nextL.skill)
          ),
          h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + nextL.id) }, 'Continue →')
        ),
        h('div', { class: 'page-head' },
          h('h1', { class: 'page-title' }, 'All units'),
          h('p', { class: 'muted' }, teacher
            ? 'Teacher Mode is ON — tap any unit or lesson to open it directly.'
            : 'Do the lessons in order to open the next one.')
        ),

        /* Data-driven topic filter bar */
        topics.length ? h('details', { class: 'filter-details', open: activeTopicFilter !== 'all' },
        h('summary', null, activeTopicFilter !== 'all' && NAV.getTopic(activeTopicFilter)
          ? 'Topic: ' + NAV.getTopic(activeTopicFilter).name : 'Show units by topic'),
        h('div', { class: 'filter-bar', role: 'group', 'aria-label': 'Filter by topic' },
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
        )) : null,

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
              class: 'unit-card' + (!unlocked ? ' is-locked' : '') + (u.n === nextL.unit ? ' is-current' : ''),
              'data-unit': String(u.n)
            },
              h('div', { class: 'unit-card-head' },
                h('div', { class: 'unit-card-titles' },
                  h('h2', { class: 'unit-card-name' }, 'Unit ' + u.n + ' · ' + u.name),
                  h('p', { class: 'unit-card-patterns' }, u.patterns),
                  h('p', { class: 'unit-status' }, !unlocked ? 'Locked' : (hasUnitData ? (u.n === nextL.unit ? 'You are here' : 'Ready') : 'Lesson coming soon'))
                ),
                h('span', { class: 'unit-prog-pill' }, prog.done + ' of ' + prog.total + ' done')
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
                        lockNotice.textContent = 'Lesson ' + l.id + ' is locked. Finish the lesson before it first.';
                        lockNotice.hidden = false;
                        lockNotice.scrollIntoView({ block: 'center' });
                        return;
                      }
                      nav('#/lesson/' + l.id);
                    }
                  },
                    h('span', { class: 'mini-lesson-skill' }, l.id + ' ' + l.skill),
                    NAV.getClusterLabel(l.id) ? h('span', { class: 'mini-lesson-topic' }, NAV.getTopicLabel(l.id)) : null,
                    l.title ? h('span', { class: 'mini-lesson-title' }, l.title,
                      l.titleDraft ? h('span', { class: 'title-draft' }, 'title draft') : null) : null
                  );
                })
              ),
              h('div', { class: 'unit-card-actions' },
                h('button', {
                  class: 'btn-secondary',
                  type: 'button',
                  onclick: () => nav('#/unit/' + u.n)
                }, 'Open Unit ' + u.n)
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
    const lockNotice = h('p', { class: 'lock-notice', role: 'status', hidden: true });
    const prevU = u.n > 1 ? u.n - 1 : null;
    const nextU = u.n < 22 ? u.n + 1 : null;
    const unitNext = u.lessons.find((l) => !NAV.isLessonDone(l.id) && NAV.isLessonUnlocked(l.id))
      || u.lessons.find((l) => NAV.isLessonUnlocked(l.id));

    root.append(
      NAV.renderTopBar('units', nav),
      h('section', { class: 'page-wrap' },
        h('div', { class: 'where-bar' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/units') }, '← Back'),
          h('span', { class: 'where-crumb' }, 'All units › Unit ' + u.n + ' · ' + u.name)
        ),
        h('div', { class: 'page-head' },
          h('h1', { class: 'unit-banner-title' }, 'Unit ' + u.n + ': ' + u.name),
          h('p', { class: 'unit-banner-patterns' }, u.patterns)
        ),
        unitNext ? h('div', { class: 'btn-row' },
          h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + unitNext.id) }, 'Continue Lesson ' + unitNext.id + ' →')
        ) : null,
        lockNotice,
        h('div', { class: 'section-block' },
          h('h2', { class: 'section-title' }, 'Lessons in Unit ' + u.n),
          h('div', { class: 'lesson-grid' },
            u.lessons.map((l) => renderLessonCard(u, l, lockNotice))
          )
        ),
        h('div', { class: 'section-block' },
          h('h2', { class: 'section-title' }, 'Word games'),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/soundbox/' + u.n) }, 'Sound Box Fix'),
            hasChoices ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/choice/' + u.n) }, 'Pattern Choice') : null,
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/detective/' + u.n) }, 'Spelling Detective'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/review/' + u.n) }, 'Review List')
          )
        ),
        h('div', { class: 'stop-footer' },
          prevU ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/' + prevU) }, '← Back to Unit ' + prevU) : h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/units') }, '← Back'),
          nextU ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/' + nextU) }, 'Next: Unit ' + nextU + ' →') : h('span')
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
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/') }, '← Back'),
          h('span', { class: 'where-crumb' }, 'Home › About Code Lab')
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
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/about') }, '← Back'),
          h('span', { class: 'where-crumb' }, 'Home › About Code Lab › Science Sources')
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
      app.append(h('div', { class: 'page-wrap route-where where-bar' },
        h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/') }, '← Back'),
        h('span', { class: 'where-crumb' }, 'Home › Sound Check')));
      const wrap = h('div', { class: 'page-wrap route-content' });
      app.append(wrap);
      window.ASR_SOUNDCHECK.renderSoundCheck(wrap, nav);
      return;
    }

    if (hash === '#/games' || hash.startsWith('#/games/')) {
      app.append(NAV.renderTopBar('games', nav));
      const sub = hash.replace(/^#\/games\/?/, '');
      app.append(h('div', { class: 'page-wrap route-where where-bar' },
        h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav(sub ? '#/games' : '#/') }, '← Back'),
        h('span', { class: 'where-crumb' }, sub ? 'Home › Games › ' + ({
          soundbox: 'Sound Box Fix', choice: 'Pattern Choice', detective: 'Spelling Detective', review: 'Words to review', sprint: 'Speed Read'
        }[sub.split('/')[0]] || 'Game') + (sub.split('/')[1] ? ' › Unit ' + sub.split('/')[1] : '') : 'Home › Games')));
      const wrap = h('div', { class: 'page-wrap route-content' });
      app.append(wrap);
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
