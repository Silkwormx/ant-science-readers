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

  function lessonData(id) {
    const hit = window.ASR_LESSON_ENGINE && window.ASR_LESSON_ENGINE.findUnitLesson(id);
    return hit ? hit.lesson : null;
  }

  function firstPassageSentence(id) {
    const lesson = lessonData(id);
    const paras = lesson && lesson.passage && lesson.passage.paragraphs;
    const text = Array.isArray(paras) ? paras.join(' ') : '';
    const m = text.match(/.*?[.?!](?=\s|$)/);
    return (m ? m[0] : text).trim();
  }

  function lessonTeaser(id) {
    const lesson = lessonData(id);
    const custom = lesson && typeof lesson.teaser === 'string' ? lesson.teaser.trim() : '';
    return custom || firstPassageSentence(id);
  }

  function resumeStopIndex(id) {
    const done = NAV.getStopProgress(id);
    for (let i = 0; i < 10; i++) if (!done.has(i)) return i;
    return 0;
  }

  function homePlaceholder(cls, id) {
    const topic = NAV.getTopicForLesson(id);
    return h('div', { class: cls + ' is-planned home-planned', role: 'img', 'aria-label': 'Planned image' + (topic ? ': ' + topic.name : '') },
      h('span', { class: 'home-planned-label' }, 'Planned image'),
      topic ? h('span', { class: 'home-planned-world' }, topic.name) : null
    );
  }

  function brightLessonPhoto(id) {
    const topic = NAV.getTopicForLesson(id);
    const art = topic && topic.lessonArt && topic.lessonArt[id];
    if (art && art.hook) return art.hook;
    if (topic && topic.image) return topic.image;
    return null;
  }

  function allLessonsDone() {
    const list = NAV.allScopeLessons();
    return list.length > 0 && list.every((l) => NAV.isLessonDone(l.id));
  }

  function speakBtn(src, number, label) {
    const b = window.ASR.speakerBtn(() => {
      window.ASR.Snd.manual = true;
      let r;
      try { r = window.ASR.Snd.play(src, { manual: true }); } finally { window.ASR.Snd.manual = false; }
      return r;
    }, number + ' ' + label, label);
    b.prepend(h('span', { class: 'audio-number', 'aria-hidden': 'true' }, String(number)));
    return b;
  }

  function renderNextStory(nextL, teacher) {
    const lesson = lessonData(nextL.id);
    const stops = (lesson && lesson.stops) || [];
    const step = resumeStopIndex(nextL.id);
    const started = step > 0 || NAV.getStopProgress(nextL.id).size > 0;
    const stepName = (stops[step] && stops[step].name) || "Today's Mission";
    const world = NAV.getTopicLabel(nextL.id) || '';
    const photo = brightLessonPhoto(nextL.id);
    const teaser = lessonTeaser(nextL.id);
    const hook = (lesson && lesson.hook) || nextL.hook || '';
    const graphemes = nextL.focus || [];
    const audioPrefix = lesson ? ('audio/u' + lesson.unit + '_' + lesson.lesson) : '';
    const action = started ? 'Continue: ' + stepName : "Start: Today's Mission";
    const stepLine = 'Step ' + (step + 1) + ' of 10 · Stop any time. We save your spot.';
    const href = '#/lesson/' + nextL.id + (step > 0 ? '/' + step : '');

    return h('section', {
      class: 'card next-story',
      'data-testid': 'current-lesson',
      'data-lesson': nextL.id,
      'data-step': String(step + 1),
      'aria-label': 'Next story'
    },
      photo
        ? h('img', { class: 'next-story-photo', src: photo, alt: world || 'Next story' })
        : homePlaceholder('next-story-photo', nextL.id),
      h('div', { class: 'next-story-body' },
        h('p', { class: 'lesson-position', 'data-testid': 'lesson-position' }, NAV.getLessonPosition(nextL.id)),
        h('div', { class: 'next-story-meta' },
          h('span', { class: 'next-story-kicker' }, 'Next story · ' + world),
          h('span', { class: 'sound-focus-chip next-story-sound' },
            nextL.skill,
            graphemes.length ? h('span', { class: 'sound-focus-graphemes' }, graphemes.join('  ')) : null
          ),
          teacher ? h('span', { class: 'teacher-id' }, 'Lesson ' + nextL.id) : null
        ),
        h('p', { class: 'next-story-teaser' }, teaser),
        h('p', { class: 'next-story-time' }, h('span', { 'aria-hidden': 'true' }, '◷'), ' About 15–20 min · 10 short steps'),
        h('p', { class: 'next-story-hook' }, hook),
        h('div', { class: 'next-story-audio' },
          teaser ? speakBtn(audioPrefix + '_teaser.mp3', 1, 'Intro') : null,
          hook && audioPrefix ? speakBtn(audioPrefix + '_hook.mp3', 2, 'Question') : null
        ),
        h('button', {
          class: 'btn-primary next-story-start',
          type: 'button',
          onclick: () => nav(href)
        },
          h('span', { class: 'next-story-start-label' }, action),
          h('span', { class: 'next-story-start-sub' }, stepLine)
        )
      )
    );
  }

  function renderUpNext(l) {
    const photo = brightLessonPhoto(l.id);
    const locked = !NAV.isLessonUnlocked(l.id);
    const teaser = lessonTeaser(l.id);
    return h('button', {
      class: 'up-next-box' + (locked ? ' is-locked' : ''),
      type: 'button',
      'data-testid': 'up-next-box',
      'data-lesson': l.id,
      'data-locked': locked ? 'true' : 'false',
      'aria-label': teaser + (locked ? ', Locked' : ''),
      onclick: () => nav('#/unit/' + l.unit + '/' + l.id)
    },
      h('span', { class: 'up-next-art' },
        photo ? h('img', { class: 'up-next-photo', src: photo, alt: '' }) : homePlaceholder('up-next-photo', l.id),
        locked ? h('span', { class: 'up-next-lock', 'aria-hidden': 'true' }, icon('lock')) : null
      ),
      h('span', { class: 'up-next-body' },
        h('span', { class: 'up-next-teaser' }, teaser)
      )
    );
  }

  /* ======================================================================
     HOME (#/ or #/home)
     ====================================================================== */
  function renderHome(root) {
    const teacher = NAV.isTeacherMode();
    const list = NAV.allScopeLessons();
    const finished = allLessonsDone();
    const nextL = NAV.nextStudentLesson();
    const nextIndex = list.findIndex((l) => l.id === nextL.id);
    const coming = !finished && nextIndex >= 0 ? list.slice(nextIndex + 1, nextIndex + 3) : [];

    root.append(
      NAV.renderTopBar('home', nav),
      h('section', { class: 'page-wrap home-wrap' },
        finished
          ? h('section', { class: 'card next-story', 'data-testid': 'current-lesson', 'data-finished': 'true' },
              h('div', { class: 'next-story-body' },
                h('p', { class: 'next-story-kicker' }, 'All stories finished'),
                h('p', { class: 'next-story-teaser' }, 'You finished every story. Open Lessons to read one again.'),
                h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/units') }, 'Lessons')
              )
            )
          : renderNextStory(nextL, teacher),
        coming.length ? h('section', { class: 'up-next', 'data-testid': 'up-next', 'aria-labelledby': 'up-next-title' },
          h('h2', { id: 'up-next-title', class: 'up-next-title' }, 'Up next'),
          h('div', { class: 'up-next-grid' }, coming.map(renderUpNext))
        ) : null,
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
            noticeTarget.textContent = NAV.isTeacherMode() ? ('Lesson ' + l.id + ' is locked. Finish the lesson before it first.') : 'This lesson is locked. Finish the lesson before it first.';
            noticeTarget.hidden = false;
          }
          return;
        }
        nav('#/lesson/' + l.id);
      }
    },
      h('div', { class: 'lesson-card-top' },
        NAV.isTeacherMode() ? h('span', { class: 'lesson-code' }, l.id) : null,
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
          h('span', { class: 'where-crumb' }, 'Home › Lessons')
        ),
        h('section', { class: 'card map-current' },
          h('div', null,
            h('span', { class: 'kicker' }, 'You are here'),
            h('h2', { class: 'section-title' }, NAV.isTeacherMode() ? ('Unit ' + nextL.unit + ' · ' + nextL.unitName) : nextL.unitName),
            h('p', { class: 'map-current-lesson lesson-position', 'data-testid': 'lesson-position' }, NAV.getLessonPosition(nextL.id)),
            NAV.isTeacherMode() ? h('span', { class: 'teacher-id' }, 'Lesson ' + nextL.id) : null
          ),
          h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + nextL.id) }, 'Continue →')
        ),
        h('div', { class: 'page-head' },
          h('h1', { class: 'page-title' }, 'All lessons'),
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
        h('div', { class: 'btn-row lessons-help' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/about') }, teacher ? 'How Code Lab Works & Sources' : 'Help and sources')
        ),
        teacher ? h('details', { class: 'teacher-worlds' },
          h('summary', null, 'World descriptions'),
          h('ul', null, topics.map((t) => h('li', null, h('strong', null, t.name + '. '), t.blurb || '')))
        ) : null,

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
                  h('h2', { class: 'unit-card-name' }, NAV.isTeacherMode() ? ('Unit ' + u.n + ' · ' + u.name) : u.name),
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
                        lockNotice.textContent = NAV.isTeacherMode() ? ('Lesson ' + l.id + ' is locked. Finish the lesson before it first.') : 'This lesson is locked. Finish the lesson before it first.';
                        lockNotice.hidden = false;
                        lockNotice.scrollIntoView({ block: 'center' });
                        return;
                      }
                      nav('#/lesson/' + l.id);
                    }
                  },
                    h('span', { class: 'mini-lesson-skill' }, NAV.isTeacherMode() ? (l.id + ' ' + l.skill) : l.skill),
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
                }, NAV.isTeacherMode() ? ('Open Unit ' + u.n) : 'Open lessons')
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
  function renderUnitLanding(root, unitNum, focusLesson) {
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
          h('span', { class: 'where-crumb' }, NAV.isTeacherMode() ? ('All lessons › Unit ' + u.n + ' · ' + u.name) : ('Lessons › ' + u.name))
        ),
        h('div', { class: 'page-head' },
          h('h1', { class: 'unit-banner-title' }, NAV.isTeacherMode() ? ('Unit ' + u.n + ': ' + u.name) : u.name),
          h('p', { class: 'unit-banner-patterns' }, u.patterns)
        ),
        unitNext ? h('div', { class: 'btn-row' },
          h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + unitNext.id) }, NAV.isTeacherMode() ? ('Continue Lesson ' + unitNext.id + ' →') : 'Continue →')
        ) : null,
        lockNotice,
        h('div', { class: 'section-block' },
          h('h2', { class: 'section-title' }, NAV.isTeacherMode() ? ('Lessons in Unit ' + u.n) : 'Lessons'),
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
          prevU ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/' + prevU) }, NAV.isTeacherMode() ? ('← Back to Unit ' + prevU) : '← Previous lessons') : h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/units') }, '← Back'),
          nextU ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/' + nextU) }, NAV.isTeacherMode() ? ('Next: Unit ' + nextU + ' →') : 'Next lessons →') : h('span')
        )
      )
    );
    if (focusLesson) {
      const target = [...root.querySelectorAll('.lesson-card')].find(el => el.dataset.lesson === focusLesson);
      if (target) {
        target.classList.add('is-previewed');
        if (!NAV.isLessonUnlocked(focusLesson)) {
          target.querySelector('.lesson-status').prepend(icon('lock', 'lesson-lock-icon'));
          target.append(h('span', { class: 'lesson-preview-lock' }, 'This lesson is locked. Finish the lesson before it first.'));
        }
        const bar = root.querySelector('.site-bar');
        window.scrollTo(0, window.scrollY + target.getBoundingClientRect().top - (bar ? bar.offsetHeight : 0) - 12);
        target.focus({ preventScroll: true });
      }
    }
  }

  /* ======================================================================
     ABOUT & SOURCES (#/about, #/sources)
     ====================================================================== */
  function renderAbout(root) {
    root.append(
      NAV.renderTopBar('units', nav),
      h('section', { class: 'page-wrap' },
        h('div', { class: 'where-bar' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/units') }, '← Back'),
          h('span', { class: 'where-crumb' }, 'Lessons › About Code Lab')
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
          title: (NAV.isTeacherMode() ? ('Lesson ' + l.id + ' · ') : '') + (f.source_name || l.title),
          url: f.source
        }))));
    root.append(
      NAV.renderTopBar('units', nav),
      h('section', { class: 'page-wrap' },
        h('div', { class: 'where-bar' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/about') }, '← Back'),
          h('span', { class: 'where-crumb' }, 'Lessons › About Code Lab › Science Sources')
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

    const unitM = /^#\/unit\/(\d+)(?:\/(\d+\.\d+))?$/.exec(hash);
    if (unitM) { renderUnitLanding(app, Number(unitM[1]), unitM[2]); return; }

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
        h('span', { class: 'where-crumb' }, 'Home › Find My Start')));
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
        }[sub.split('/')[0]] || 'Game') + (sub.split('/')[1] && NAV.isTeacherMode() ? ' › Unit ' + sub.split('/')[1] : '') : 'Home › Games')));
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
