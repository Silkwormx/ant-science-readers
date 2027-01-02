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

  function speakBtn(src, label) {
    const b = window.ASR.speakerBtn(() => {
      window.ASR.Snd.manual = true;
      let r;
      try { r = window.ASR.Snd.play(src, { manual: true }); } finally { window.ASR.Snd.manual = false; }
      return r;
    }, label);
    b.classList.add('line-speaker');
    return b;
  }

  function renderNextStory(nextL, teacher, reopen) {
    const lesson = lessonData(nextL.id);
    const stops = (lesson && lesson.stops) || [];
    const step = resumeStopIndex(nextL.id);
    const started = step > 0 || NAV.getStopProgress(nextL.id).size > 0;
    const stepName = (stops[step] && stops[step].name) || "Today's Mission";
    const world = NAV.getTopicLabel(nextL.id) || '';
    const photo = brightLessonPhoto(nextL.id);
    const teaser = lessonTeaser(nextL.id);
    const hook = (lesson && lesson.hook) || nextL.hook || '';
    const sound = NAV.soundLabel(nextL);
    const graphemes = sound.extra;
    const audioPrefix = lesson ? ('audio/u' + lesson.unit + '_' + lesson.lesson) : '';
    const action = reopen ? 'Read it again' : (started ? 'Continue: ' + stepName : "Start: Today's Mission");
    const stepLine = reopen ? '10 short steps' : 'Step ' + (step + 1) + ' of 10 · Stop any time. We save your spot.';
    const href = reopen ? '#/lesson/' + nextL.id + '/0' : '#/lesson/' + nextL.id + (step > 0 ? '/' + step : '');

    return h('section', {
      class: 'card next-story',
      'data-testid': 'current-lesson',
      'data-lesson': nextL.id,
      'data-step': String(reopen ? 1 : step + 1),
      'data-reopened': reopen ? 'true' : null,
      'aria-label': 'Next story'
    },
      photo
        ? h('img', { class: 'next-story-photo', src: photo, alt: world || 'Next story' })
        : homePlaceholder('next-story-photo', nextL.id),
      h('div', { class: 'next-story-body' },
        h('p', { class: 'lesson-position', 'data-testid': 'lesson-position' }, NAV.getLessonPosition(nextL.id)),
        h('div', { class: 'next-story-meta' },
          h('span', { class: 'next-story-kicker' }, (reopen ? 'Read it again · ' : 'Next story · ') + world),
          h('span', { class: 'sound-focus-chip next-story-sound' },
            sound.skill,
            graphemes.length ? h('span', { class: 'sound-focus-graphemes' }, graphemes.join('  ')) : null
          ),
          teacher ? h('span', { class: 'teacher-id' }, 'Lesson ' + nextL.id) : null
        ),
        h('div', { class: 'spoken-line spoken-title' },
          teaser ? speakBtn(audioPrefix + '_teaser.mp3', 'Hear the intro') : null,
          h('p', { class: 'next-story-teaser' }, teaser)
        ),
        h('p', { class: 'next-story-time' }, h('span', { 'aria-hidden': 'true' }, '◷'), ' About 15–20 min · 10 short steps'),
        hook ? h('div', { class: 'spoken-line spoken-question' },
          audioPrefix ? speakBtn(audioPrefix + '_hook.mp3', 'Hear the question') : null,
          h('p', { class: 'next-story-hook' }, hook)
        ) : null,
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
    const sound = NAV.soundLabel(l);
    return h('button', {
      class: 'up-next-box' + (locked ? ' is-locked' : ''),
      type: 'button',
      'data-testid': 'up-next-box',
      'data-lesson': l.id,
      'data-locked': locked ? 'true' : 'false',
      'aria-label': teaser + (locked ? ', Locked' : ''),
      onclick: () => openHomeLesson(l.id)
    },
      h('span', { class: 'up-next-art' },
        photo ? h('img', { class: 'up-next-photo', src: photo, alt: '' }) : homePlaceholder('up-next-photo', l.id),
        locked ? h('span', { class: 'up-next-lock', 'aria-hidden': 'true' }, icon('lock')) : null
      ),
      h('span', { class: 'up-next-body' },
        h('span', { class: 'up-next-unit' }, 'Unit ' + l.unit + ' · ' + NAV.getScopeUnit(l.unit).name),
        h('span', { class: 'up-next-teaser' }, teaser),
        h('span', { class: 'up-next-skill' }, sound.skill),
        sound.extra.length ? h('span', { class: 'up-next-focus' }, sound.extra.join('  ')) : null
      )
    );
  }

  function introSpeaker(id, label) {
    return speakBtn('audio/intro_' + id + '.mp3', 'Hear ' + label);
  }

  function renderWelcome(standalone) {
    const intro = window.ASR_INTRO;
    const imageById = window.ASR_INTRO_ART;
    const detail = h('section', { id: 'welcome-detail', class: 'card welcome-detail', hidden: true, tabindex: '-1' });
    let welcome;

    function closeSection(id) {
      window.ASR.Snd.stop();
      welcome.classList.remove('is-detail');
      detail.hidden = true;
      detail.replaceChildren();
      const tile = id && [...welcome.querySelectorAll('.welcome-section')]
        .find(el => el.dataset.section === id);
      if (tile) tile.querySelector('.welcome-tile').focus({ preventScroll: true });
    }

    function openSection(id) {
      window.ASR.Snd.stop();
      const index = intro.sections.findIndex(section => section.id === id);
      const section = intro.sections[index];
      const image = imageById[id];
      const previous = intro.sections[index - 1];
      const next = intro.sections[index + 1];
      detail.setAttribute('data-section', id);
      detail.replaceChildren(...[
        h('div', { class: 'welcome-detail-nav' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => closeSection(id) }, '← Back'),
          h('span', { class: 'muted' }, (index + 1) + ' / ' + intro.sections.length)
        ),
        image ? h('figure', { class: 'welcome-figure' },
          h('img', { src: 'art/intro/' + image[0], alt: image[1], width: '800', height: '600' }),
          id === 'science' ? h('figcaption', null, "Illustration of the brain's reading network") : null
        ) : null,
        h('div', { class: 'welcome-section-body' },
          h('div', { class: 'welcome-title-row' },
            introSpeaker(id, section.title),
            h('h2', null, section.title)
          ),
          h('p', null, section.body)
        ),
        id === 'science' ? h('p', { class: 'welcome-science-note' }, intro.science_facts_note) : null,
        h('div', { class: 'welcome-detail-nav welcome-detail-steps' },
          previous ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => openSection(previous.id) }, '← ' + previous.title) : h('span'),
          next ? h('button', { class: 'btn-primary', type: 'button', onclick: () => openSection(next.id) }, next.title + ' →') :
            h('button', { class: 'btn-primary', type: 'button', onclick: () => closeSection(id) }, 'Back to overview')
        )
      ].filter(Boolean));
      // Remove empty optional nodes from the detail view.
      [...detail.childNodes].forEach(node => { if (node.nodeType === 3 && !node.textContent.trim()) node.remove(); });
      welcome.classList.add('is-detail');
      detail.hidden = false;
      detail.focus({ preventScroll: true });
    }

    welcome = h('div', { class: 'welcome', 'data-testid': 'welcome' },
      standalone ? h('div', { class: 'welcome-back' },
        h('a', { class: 'about-link', href: '#/home' }, '← Home')) : null,
      h('section', { class: 'card welcome-intro' },
        h('img', {
          class: 'welcome-hero', src: 'art/intro/intro-hero.jpg', width: '1280', height: '720',
          alt: imageById.hero[1]
        }),
        h('div', { class: 'welcome-heading' },
          h('span', { class: 'welcome-aligned' }, 'Science of Reading aligned'),
          h('div', { class: 'welcome-title-row' },
            introSpeaker('headline', 'headline'),
            h('h1', { class: 'welcome-title' }, intro.headline)
          ),
          h('p', { class: 'welcome-subhead' }, intro.subhead),
          h('div', { class: 'welcome-actions' },
            h('div', { class: 'welcome-primary' },
              h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/soundcheck') }, intro.primary_button),
              h('p', { class: 'welcome-note' }, intro.primary_button_note)
            ),
            h('a', {
              class: 'welcome-secondary', href: '#/lesson/1.1',
              onclick: () => window.ASR.markStarted()
            }, intro.secondary_link)
          )
        )
      ),
      h('div', { class: 'welcome-sections' },
        intro.sections.map(section => {
          const image = imageById[section.id];
          const tile = h('button', {
            class: 'welcome-tile', type: 'button',
            'aria-controls': 'welcome-detail',
            onclick: () => openSection(section.id)
          },
            image ? h('img', { src: 'art/intro/' + image[0], alt: '' }) : null,
            h('span', null, section.title)
          );
          return h('section', { class: 'card welcome-section', 'data-section': section.id }, tile);
        })
      ),
      detail,
      h('p', { class: 'welcome-science-note' }, intro.science_facts_note)
    );
    return welcome;
  }

  function setUnitOpen(section, open) {
    const button = section.querySelector('.unit-accordion-toggle');
    const panel = section.querySelector('.unit-accordion-panel');
    if (!button || !panel) return;
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.hidden = !open;
    section.classList.toggle('is-open', open);
  }

  function openUnitOnly(container, unitNumber) {
    for (const section of container.querySelectorAll('.unit-accordion')) {
      setUnitOpen(section, Number(section.dataset.unit) === Number(unitNumber));
    }
  }

  function lessonTile(u, item, selectedId, kind) {
    const l = Object.assign({ unit: u.n, unitName: u.name }, item);
    const done = NAV.isLessonDone(l.id);
    const locked = !NAV.isLessonUnlocked(l.id);
    const selected = kind === 'sidebar' ? l.id === selectedId : l.id === selectedId;
    const photo = brightLessonPhoto(l.id);
    const title = lessonTeaser(l.id);
    return h('button', {
      class: (kind === 'sidebar' ? 'sidebar-tile up-next-box' : 'accordion-tile up-next-box') +
        (locked ? ' is-locked' : '') + (done ? ' is-done' : '') + (selected ? ' is-selected' : ''),
      type: 'button',
      'data-testid': kind === 'sidebar' ? 'sidebar-tile' : 'dropdown-lesson',
      'data-lesson': l.id,
      'data-state': locked ? 'locked' : (done ? 'done' : 'open'),
      'aria-current': selected ? 'true' : null,
      'aria-label': title + (locked ? ', Locked' : (done ? ', Done' : '')),
      onclick: () => openHomeLesson(l.id)
    },
      h('span', { class: 'up-next-art' },
        photo ? h('img', { class: 'up-next-photo', src: photo, alt: '', loading: 'lazy' }) : homePlaceholder('up-next-photo', l.id),
        locked ? h('span', { class: 'up-next-lock', 'aria-hidden': 'true' }, icon('lock')) : null
      ),
      h('span', { class: 'up-next-body' },
        h('span', { class: 'up-next-teaser' }, title),
        kind === 'dropdown' ? h('span', { class: 'dropdown-lesson-skill' },
          (NAV.isTeacherMode() ? l.id + ' · ' : '') + NAV.soundLabel(l).skill) : null,
        kind === 'dropdown' && NAV.getClusterLabel(l.id) ? h('span', { class: 'mini-lesson-topic' }, NAV.getTopicLabel(l.id)) : null,
        done ? h('span', { class: 'sidebar-done' }, 'Done') : null
      )
    );
  }

  function unitAccordion(u, kind, selectedId, initialOpen) {
    const prog = unitProgress(u);
    const done = prog.total > 0 && prog.done === prog.total;
    const locked = !NAV.isUnitUnlocked(u.n);
    const current = !allLessonsDone() && NAV.nextStudentLesson().unit === u.n;
    const id = kind + '-unit-' + u.n;
    const section = h('section', {
      class: (kind === 'sidebar' ? 'sidebar-unit' : 'dropdown-unit') + ' unit-accordion' +
        (locked ? ' is-locked' : '') + (done ? ' is-done' : '') + (current ? ' is-current' : ''),
      'data-unit': String(u.n)
    });
    const state = locked ? [icon('lock'), h('span', { class: 'visually-hidden' }, 'Locked')] :
      done ? [icon('check'), h('span', null, 'Done')] :
      [h('span', null, prog.done + '/' + prog.total)];
    const button = h('button', {
      class: 'unit-accordion-toggle', type: 'button', id: id + '-button',
      'aria-expanded': initialOpen ? 'true' : 'false',
      'aria-controls': id,
      onclick: () => {
        const opening = button.getAttribute('aria-expanded') !== 'true';
        const container = section.parentElement;
        if (opening && container) openUnitOnly(container, u.n);
        else setUnitOpen(section, false);
        if (container) {
          const scrollBox = container.closest('.home-sidebar, .lessons-dropdown-scroll');
          if (opening && scrollBox) {
            const a = section.getBoundingClientRect(), b = scrollBox.getBoundingClientRect();
            const visibleBottom = Math.min(a.bottom, a.top + b.height);
            if (a.top < b.top || visibleBottom > b.bottom) {
              scrollBox.scrollTop += a.top - b.top - 8;
            }
          }
          const sidebar = section.closest('.home-sidebar');
          if (sidebar) sidebar.dispatchEvent(new Event('scroll'));
        }
      },
      onkeydown: e => {
        const container = section.parentElement;
        const buttons = [...container.querySelectorAll('.unit-accordion-toggle')];
        const i = buttons.indexOf(button);
        let next = -1;
        if (e.key === 'ArrowDown') next = Math.min(buttons.length - 1, i + 1);
        else if (e.key === 'ArrowUp') next = Math.max(0, i - 1);
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = buttons.length - 1;
        else if (e.key === 'ArrowRight') {
          e.preventDefault();
          openUnitOnly(container, u.n);
          return;
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setUnitOpen(section, false);
          return;
        }
        if (next >= 0) {
          e.preventDefault();
          const target = buttons[next];
          target.focus({ preventScroll: true });
          const scrollBox = container.closest('.home-sidebar, .lessons-dropdown-scroll');
          if (scrollBox) {
            const a = target.getBoundingClientRect(), b = scrollBox.getBoundingClientRect();
            if (a.top < b.top) scrollBox.scrollTop -= b.top - a.top;
            else if (a.bottom > b.bottom) scrollBox.scrollTop += a.bottom - b.bottom;
          }
        }
      }
    },
      h('span', { class: 'unit-accordion-chevron', 'aria-hidden': 'true' }, '›'),
      h('span', { class: 'unit-accordion-name' }, 'Unit ' + u.n + ' · ' + u.name),
      h('span', { class: 'unit-accordion-state' }, ...state)
    );
    const unitData = (window.ASR_UNITS || {})[String(u.n)];
    const storyButton = unitData && unitData.intro_story && !locked ? h('button', {
      class: 'unit-story-replay', type: 'button',
      'data-testid': kind + '-story',
      'aria-label': 'Hear the story for Unit ' + u.n,
      onclick: () => {
        closeLessons(false);
        window.ASR.Snd.stop();
        nav('#/story/' + u.n);
      }
    }, icon('speaker'), h('span', null, 'Hear the story')) : null;
    const panel = h('div', {
      id: id, class: 'unit-accordion-panel sidebar-tiles', role: 'region',
      'aria-labelledby': id + '-button', hidden: !initialOpen
    }, storyButton, u.lessons.map(item => lessonTile(u, item, selectedId, kind)));
    section.classList.toggle('is-open', !!initialOpen);
    section.append(h(kind === 'sidebar' ? 'h2' : 'h3', { class: 'unit-accordion-heading' }, button), panel);
    return section;
  }

  function activeUnitNumber() {
    const list = NAV.allScopeLessons();
    return allLessonsDone() ? list[list.length - 1].unit : NAV.nextStudentLesson().unit;
  }

  function renderSidebar(selectedId) {
    const unit = selectedId && NAV.getScopeLesson(selectedId);
    const current = unit ? unit.unit : activeUnitNumber();
    return h('aside', { class: 'home-sidebar', 'data-testid': 'home-sidebar', 'aria-label': 'All lessons', tabindex: '0' },
      NAV.getUnits().map(u => unitAccordion(u, 'sidebar', selectedId, u.n === current))
    );
  }

  /* ======================================================================
     HOME (#/ or #/home)
     ====================================================================== */
  window.addEventListener('scroll', () => {
    if (document.querySelector('#app > .home-wrap') &&
        (window.scrollX || window.scrollY)) window.scrollTo(0, 0);
  }, { passive: true });

  function renderHome(root, standaloneWelcome) {
    const teacher = NAV.isTeacherMode();
    const list = NAV.allScopeLessons();
    const finished = allLessonsDone();
    const nextL = NAV.nextStudentLesson();
    const welcome = standaloneWelcome || !window.ASR.hasStarted();
    let selectedId = welcome || finished ? null : nextL.id;
    if (!standaloneWelcome && pendingHomeLesson) {
      selectedId = pendingHomeLesson;
      pendingHomeLesson = null;
    }

    const main = h('div', { class: 'home-main' });
    function renderMain() {
      main.replaceChildren();
      main.classList.toggle('has-selection', !!selectedId);
      if (selectedId) {
        const l = NAV.getScopeLesson(selectedId);
        main.append(NAV.isLessonUnlocked(l.id)
          ? renderNextStory(l, teacher, NAV.isLessonDone(l.id))
          : renderLockedStory(l));
      } else if (welcome) {
        main.append(renderWelcome(standaloneWelcome));
      } else {
        main.append(h('section', { class: 'card next-story', 'data-testid': 'current-lesson', 'data-finished': 'true' },
          h('div', { class: 'next-story-body' },
            h('p', { class: 'next-story-kicker' }, 'All stories finished'),
            h('p', { class: 'next-story-teaser' }, 'You finished every story. Open Lessons to read one again.'),
            h('button', { class: 'btn-primary', type: 'button', onclick: () => openHomeLesson(list[list.length - 1].id) }, 'Lessons')
          )
        ));
      }

      const active = selectedId ? NAV.getScopeLesson(selectedId) : nextL;
      const activeIndex = list.findIndex(l => l.id === active.id);
      const index = (finished && !selectedId) || (welcome && !selectedId) ? -1 : activeIndex;
      const coming = index >= 0 ? list.slice(index + 1, index + 4) : [];
      if (coming.length) {
        main.append(h('section', { class: 'up-next', 'data-testid': 'up-next', 'aria-labelledby': 'up-next-title' },
          h('h2', { id: 'up-next-title', class: 'up-next-title' }, 'Up next'),
          h('div', { class: 'up-next-grid' }, coming.map(renderUpNext))
        ));
      }
      if (window.ASR.hasStarted() && !standaloneWelcome) {
        main.append(h('div', { class: 'home-about' },
          h('button', { class: 'about-link', type: 'button', 'data-home-panel': 'welcome', onclick: () => renderHomePanel('welcome') }, 'About Code Lab'),
          h('button', { class: 'about-link', type: 'button', 'data-home-panel': 'help', onclick: () => renderHomePanel('help') }, 'Help and sources')));
      }
    }

    function renderHomePanel(type, index = 0) {
      window.ASR.Snd.stop();
      const back = h('button', {
        class: 'btn-secondary', type: 'button', 'data-action': 'home-panel-back',
        onclick: renderMain
      }, selectedId ? '← Back to lesson' : '← Back');
      const panel = h('section', { class: 'home-panel', 'data-testid': 'home-panel', 'data-panel': type });
      const body = h('div', { class: 'home-panel-body' });
      panel.append(h('div', { class: 'home-panel-nav' }, back), body);

      if (type === 'welcome') {
        body.append(renderWelcome(false));
      } else {
        const temp = document.createElement('div');
        if (type === 'sources') renderSources(temp);
        else renderAbout(temp);
        const cards = [...temp.querySelectorAll(':scope > section > .card')];
        let pageCount = cards.length;
        if (type === 'sources') {
          const card = cards[0];
          const list = card.querySelector('.sources-list');
          const items = [...list.children];
          const perPage = window.innerWidth >= 1024 ? 5 : 4;
          pageCount = Math.max(1, Math.ceil(items.length / perPage));
          list.replaceChildren(...items.slice(index * perPage, (index + 1) * perPage));
          body.append(card);
        } else {
          body.append(cards[index]);
        }
        for (const b of [...body.querySelectorAll('button')]) {
          const label = b.textContent.trim();
          const action = {
            'Browse all 22 units': () => { renderMain(); openLessons(true); },
            'Science sources': () => renderHomePanel('sources'),
            'About Code Lab': () => renderHomePanel('welcome')
          }[label];
          if (action) {
            const copy = b.cloneNode(true);
            copy.addEventListener('click', action);
            b.replaceWith(copy);
          }
        }
        const pager = h('div', { class: 'home-panel-pager' });
        if (type === 'sources') {
          pager.append(h('button', { class: 'btn-secondary', type: 'button', onclick: () => renderHomePanel('help') }, 'Help'));
        }
        pager.append(
          h('button', { class: 'btn-secondary', type: 'button', disabled: index === 0, onclick: () => renderHomePanel(type, index - 1) }, '← Previous'),
          h('span', { 'aria-live': 'polite' }, (index + 1) + ' / ' + pageCount),
          h('button', { class: 'btn-secondary', type: 'button', disabled: index + 1 >= pageCount, onclick: () => renderHomePanel(type, index + 1) }, 'Next →')
        );
        panel.append(pager);
      }
      main.classList.remove('has-selection');
      main.replaceChildren(panel);
    }

    homePanel = renderHomePanel;
    homeRestore = () => {
      selectedId = welcome || finished ? null : nextL.id;
      renderMain();
    };
    const sidebar = renderSidebar(selectedId || nextL.id);
    homeSelect = id => {
      window.ASR.Snd.stop();
      selectedId = id;
      renderMain();
      for (const tile of sidebar.querySelectorAll('.sidebar-tile')) {
        const selected = tile.dataset.lesson === id;
        tile.classList.toggle('is-selected', selected);
        if (selected) tile.setAttribute('aria-current', 'true');
        else tile.removeAttribute('aria-current');
      }
      const tile = sidebar.querySelector('.sidebar-tile.is-selected');
      const unit = tile && tile.closest('.sidebar-unit');
      if (unit) {
        openUnitOnly(sidebar, Number(unit.dataset.unit));
        if (sidebar.clientHeight) {
          sidebar.scrollTop += unit.getBoundingClientRect().top - sidebar.getBoundingClientRect().top - 8;
        }
      }
      sidebar.dispatchEvent(new Event('scroll'));
    };
    renderMain();
    root.append(
      NAV.renderTopBar('home', nav),
      h('section', { class: 'page-wrap home-wrap home-layout' }, sidebar, main)
    );

    const currentUnit = finished ? list[list.length - 1].unit : nextL.unit;
    const target = [...sidebar.querySelectorAll('.sidebar-unit')].find(el => Number(el.dataset.unit) === currentUnit);
    const scrollSidebar = () => {
      if (!target || !sidebar.isConnected || !sidebar.clientHeight) return;
      sidebar.scrollTop += target.getBoundingClientRect().top - sidebar.getBoundingClientRect().top - 8;
    };
    function positionConnector() {
      if (!sidebar.clientHeight || !main.classList.contains('has-selection')) return;
      const tile = sidebar.querySelector('.sidebar-tile.is-selected');
      if (!tile) return;
      const t = tile.getBoundingClientRect();
      const s = sidebar.getBoundingClientRect();
      const m = main.getBoundingClientRect();
      const center = Math.max(s.top + 24, Math.min(s.bottom - 24, t.top + Math.min(t.height / 2, 70)));
      main.style.setProperty('--connector-top', Math.max(20, Math.min(m.height - 40, center - m.top - 11)) + 'px');
    }
    sidebar.addEventListener('scroll', positionConnector, { passive: true });
    sidebar.addEventListener('click', positionConnector);
    scrollSidebar();
    positionConnector();
    requestAnimationFrame(() => { scrollSidebar(); positionConnector(); });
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
      h('span', { class: 'lesson-card-skill' }, NAV.soundLabel(l).skill),
      h('div', { class: 'lesson-card-meta' },
        topic ? h('span', { class: 'topic-pill' }, NAV.getTopicLabel(l.id)) : null,
        l.titleDraft ? h('span', { class: 'title-draft' }, 'title draft') : null,
        isBuilt ? h('span', { class: 'muted small' }, stopsDone + ' of 10 stops') : null
      )
    );
  }

  /* ======================================================================
     LESSONS DROPDOWN
     ====================================================================== */
  let homeSelect = null;
  let homePanel = null;
  let homeRestore = null;
  let pendingHomeLesson = null;
  let pendingHomeFocus = false;

  function isLessonsDeepLink(hash) {
    return /^#\/?(units|lessons)\/?$/.test(hash) || /^#\/topic\//.test(hash);
  }

  function closeLessons(restoreFocus) {
    const panel = $('#lessons-dropdown');
    const toggle = $('#lessons-toggle');
    if (!panel) return;
    panel.remove();
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      if (restoreFocus) toggle.focus({ preventScroll: true });
    }
    if (isLessonsDeepLink(location.hash)) {
      history.replaceState(null, '', location.pathname + location.search + '#/home');
      if (toggle) toggle.classList.remove('is-active');
    }
  }

  function openHomeLesson(id) {
    const l = NAV.getScopeLesson(id);
    if (!l) return;
    closeLessons(false);
    if (NAV.isLessonUnlocked(id)) window.ASR.markStarted();
    if (homeSelect && !$('#app .welcome-back')) {
      homeSelect(id);
    } else {
      pendingHomeLesson = id;
      pendingHomeFocus = true;
      nav('#/home');
      return;
    }
    focusHomeLesson();
  }

  function focusHomeLesson() {
    const card = document.querySelector('.home-main > .next-story');
    if (card) {
      card.setAttribute('tabindex', '-1');
      card.focus({ preventScroll: true });
    }
  }

  function renderLockedStory(l) {
    const photo = brightLessonPhoto(l.id);
    const world = NAV.getTopicLabel(l.id) || '';
    return h('section', {
      class: 'card next-story locked-story', 'data-testid': 'locked-overview',
      'data-lesson': l.id, 'data-locked': 'true', 'aria-label': 'Locked lesson'
    },
      photo ? h('img', { class: 'next-story-photo', src: photo, alt: world || 'Next story' }) : homePlaceholder('next-story-photo', l.id),
      h('div', { class: 'next-story-body' },
        h('p', { class: 'lesson-position', 'data-testid': 'lesson-position' }, NAV.getLessonPosition(l.id)),
        h('div', { class: 'next-story-meta' },
          h('span', { class: 'next-story-kicker' }, 'Locked · ' + world),
          h('span', { class: 'sound-focus-chip next-story-sound' }, NAV.soundLabelText(l, '  '))
        ),
        h('p', { class: 'next-story-teaser' }, lessonTeaser(l.id)),
        h('p', { class: 'lock-notice', role: 'status' }, icon('lock'), ' This lesson is locked. Finish the lesson before it first.'),
        h('button', {
          class: 'btn-secondary', type: 'button',
          onclick: () => {
            const current = NAV.nextStudentLesson();
            if (window.ASR.hasStarted()) openHomeLesson(current.id);
            else if (homeRestore) homeRestore();
            else nav('#/home');
          }
        }, 'Back')
      )
    );
  }

  function lessonsButton() {
    return $('#lessons-toggle');
  }

  function openLessons(focus) {
    const toggle = lessonsButton();
    if (!toggle) return;
    const existing = $('#lessons-dropdown');
    if (existing) { existing.remove(); }

    const teacher = NAV.isTeacherMode();
    const nextL = NAV.nextStudentLesson();
    const finished = allLessonsDone();
    const topics = NAV.getTopics();
    const scroll = h('div', { class: 'lessons-dropdown-scroll' });
    const panel = h('section', {
      id: 'lessons-dropdown', class: 'lessons-dropdown', 'data-testid': 'lessons-dropdown',
      'aria-label': 'Lessons', tabindex: '-1'
    },
      h('div', { class: 'lessons-dropdown-head' },
        h('strong', null, 'All lessons'),
        h('button', {
          class: 'lessons-close', type: 'button', 'aria-label': 'Close Lessons',
          onclick: () => closeLessons(true)
        }, h('span', { 'aria-hidden': 'true' }, '▴'))
      ),
      scroll,
      h('div', { class: 'lessons-dropdown-foot lessons-help' },
        h('button', { class: 'btn-ghost', type: 'button', onclick: () => { closeLessons(false); if (homePanel) homePanel('help'); else nav('#/about'); } },
          teacher ? 'How Code Lab Works & Sources' : 'Help and sources'),
        h('button', { class: 'btn-ghost', type: 'button', onclick: () => { closeLessons(false); if (homePanel) homePanel('welcome'); else nav('#/welcome'); } },
          'About Code Lab')
      )
    );

    function draw(refocusFilter) {
      const previousScroll = scroll.scrollTop;
      const filtered = activeTopicFilter === 'all' ? NAV.getUnits() :
        NAV.getUnits().filter(u => u.lessons.some(l => {
          const t = NAV.getTopicForLesson(l.id);
          return t && t.id === activeTopicFilter;
        }));
      const filterButton = (id, label) => h('button', {
        class: 'filter-pill' + (activeTopicFilter === id ? ' is-active' : ''),
        type: 'button', 'data-filter-topic': id,
        'aria-pressed': activeTopicFilter === id ? 'true' : 'false',
        onclick: () => { activeTopicFilter = id; draw(id); }
      }, label);

      scroll.replaceChildren(
        h('section', { class: 'card map-current' },
          h('div', null,
            h('span', { class: 'kicker' }, 'You are here'),
            h('h2', { class: 'section-title' }, 'Unit ' + nextL.unit + ' · ' + nextL.unitName),
            h('p', { class: 'map-current-lesson lesson-position', 'data-testid': 'lesson-position' }, NAV.getLessonPosition(nextL.id)),
            teacher ? h('span', { class: 'teacher-id' }, 'Lesson ' + nextL.id) : null
          ),
          h('button', { class: 'btn-primary', type: 'button', onclick: () => openHomeLesson(nextL.id) }, 'Continue →')
        ),
        h('p', { class: 'muted lessons-dropdown-note' }, teacher
          ? 'Teacher Mode is ON — tap any unit or lesson to open it directly.'
          : 'Do the lessons in order to open the next one.'),
        h('details', { class: 'filter-details', open: activeTopicFilter !== 'all' },
          h('summary', null, activeTopicFilter !== 'all' && NAV.getTopic(activeTopicFilter)
            ? 'Topic: ' + NAV.getTopic(activeTopicFilter).name : 'Show units by topic'),
          h('div', { class: 'filter-bar', role: 'group', 'aria-label': 'Filter by topic' },
            filterButton('all', 'All units (' + NAV.getUnits().length + ')'),
            topics.map(t => filterButton(t.id, t.name))
          ),
          activeTopicFilter !== 'all' && NAV.getTopic(activeTopicFilter)
            ? h('p', { class: 'muted filter-description' }, NAV.getTopic(activeTopicFilter).blurb) : null
        ),
        h('div', { class: 'lessons-dropdown-units', id: 'units-map' },
          filtered.map((u, i) => {
            const initial = filtered.some(x => x.n === activeUnitNumber()) ? activeUnitNumber() : (filtered[0] && filtered[0].n);
            return unitAccordion(u, 'dropdown', nextL.id, u.n === initial);
          })
        )
      );
      if (teacher) {
        scroll.append(h('details', { class: 'teacher-worlds' },
          h('summary', null, 'World descriptions'),
          h('ul', null, topics.map(t => h('li', null, h('strong', null, t.name + '. '), t.blurb || '')))
        ));
      }
      scroll.scrollTop = refocusFilter ? previousScroll : 0;
      if (refocusFilter) {
        const b = [...scroll.querySelectorAll('[data-filter-topic]')].find(el => el.dataset.filterTopic === refocusFilter);
        if (b) b.focus({ preventScroll: true });
      }
    }

    draw();
    toggle.insertAdjacentElement('afterend', panel);
    toggle.setAttribute('aria-expanded', 'true');
    positionLessons();
    const opened = scroll.querySelector('.unit-accordion.is-open');
    if (opened) {
      const a = opened.getBoundingClientRect(), b = scroll.getBoundingClientRect();
      if (a.bottom > b.bottom) scroll.scrollTop += a.top - b.top - 8;
    }
    if (focus !== false) panel.focus({ preventScroll: true });
  }

  function positionLessons() {
    const panel = $('#lessons-dropdown');
    const bar = document.querySelector('.site-bar');
    const toggle = lessonsButton();
    if (!panel || !bar || !toggle) return;
    const b = bar.getBoundingClientRect();
    panel.style.maxHeight = Math.max(180, window.innerHeight - b.bottom - 8) + 'px';
    if (window.innerWidth > 819) {
      const t = toggle.getBoundingClientRect();
      const width = panel.getBoundingClientRect().width;
      panel.style.left = Math.max(8, Math.min(t.left, window.innerWidth - width - 8)) + 'px';
    } else {
      panel.style.left = '0';
    }
  }

  document.addEventListener('click', e => {
    const toggle = e.target.closest && e.target.closest('#lessons-toggle');
    if (!toggle) return;
    if ($('#lessons-dropdown')) closeLessons(false);
    else openLessons(true);
  });
  document.addEventListener('pointerdown', e => {
    const panel = $('#lessons-dropdown');
    if (!panel) return;
    const toggle = lessonsButton();
    if (!panel.contains(e.target) && !(toggle && toggle.contains(e.target))) closeLessons(false);
  });
  document.addEventListener('keydown', e => {
    const panel = $('#lessons-dropdown');
    if (!panel) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeLessons(true);
      return;
    }
    if (e.key === 'Tab') {
      // Return focus to the toggle before leaving either end of the dropdown.
      const controls = [...panel.querySelectorAll('button, a[href], summary')]
        .filter(el => el.getClientRects().length && !el.disabled);
      if (e.shiftKey && (document.activeElement === panel || document.activeElement === controls[0])) {
        e.preventDefault();
        lessonsButton().focus({ preventScroll: true });
      } else if (!e.shiftKey && document.activeElement === controls[controls.length - 1]) {
        closeLessons(true);
      }
    }
  });
  document.addEventListener('keydown', e => {
    const panel = $('#lessons-dropdown');
    if (panel && e.key === 'Tab' && document.activeElement === lessonsButton() && e.shiftKey) {
      closeLessons(false);
    }
  });
  document.addEventListener('focusin', e => {
    const panel = $('#lessons-dropdown');
    if (!panel) return;
    if (!panel.contains(e.target) && e.target !== lessonsButton()) closeLessons(false);
  });
  window.addEventListener('resize', positionLessons);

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
          h('p', { class: 'lead-copy' }, 'Code Lab uses a 22-unit scope and sequence built on Science of Reading phonics (59 lessons, starting at Unit 1) paired with grown-up science passages, 10-stop lessons (~19.5 min), and 4 spelling games across all 22 units.'),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/units') }, 'Browse all 22 units'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/sources') }, 'Science sources'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/welcome') }, 'About Code Lab'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => { if (confirm('Reset all local Code Lab progress?')) { resetAll(); nav('#/'); } } }, 'Reset progress')
          )
        ),
        h('div', { class: 'card', 'data-testid': 'intro-sources' },
          h('h2', { class: 'section-title' }, 'The science behind it'),
          h('p', null, 'Science of Reading aligned'),
          h('ul', { class: 'sources-list' },
            window.ASR_INTRO.sections.flatMap(section => section.sources || []).map(source =>
              h('li', null,
                h('a', { class: 'source-link', href: source.url, target: '_blank', rel: 'noopener noreferrer' }, source.label)
              )
            )
          )
        )
      )
    );
  }

  function renderSources(root) {
    const sources = Object.values(window.ASR_UNITS || {}).flatMap((u) =>
      (u.lessons || []).flatMap((l) =>
        ((l.passage && l.passage.facts) || []).filter((f) => f.source).map((f) => ({
          title: (NAV.isTeacherMode() ? ('Lesson ' + l.id + ' · ') : '') + window.ASR.sourceLabel(f.source_name, f.source),
          url: f.source
        }))));
    Object.values(window.ASR_UNITS || {}).forEach((u) => {
      if (!u.intro_story) return;
      (u.intro_story.sources || []).forEach((src) => sources.push({
        title: (NAV.isTeacherMode() ? ('Unit ' + u.unit + ' story · ') : 'Unit story · ') + window.ASR.sourceLabel(src.source_name, src.url),
        url: src.url
      }));
    });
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
              s.url ? h('a', { class: 'source-link', href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title || 'Source') : h('strong', null, s.title || 'Source')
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
    homeSelect = null;
    homePanel = null;
    homeRestore = null;
    applySettings();
    NAV.applyBodyMode();
    const app = $('#app');
    app.innerHTML = '';
    const hash = location.hash || '#/';

    const unitM = /^#\/unit\/(\d+)(?:\/(\d+\.\d+))?$/.exec(hash);
    if (unitM) { renderUnitLanding(app, Number(unitM[1]), unitM[2]); return; }

    const storyM = /^#\/story\/(\d+)$/.exec(hash);
    if (storyM) {
      window.ASR_INTRO_STORY.render(app, Number(storyM[1]), nav, true);
      return;
    }

    const lessonM = /^#\/lesson\/([0-9]+\.[0-9]+|ep\d+)(?:\/(\d+))?$/.exec(hash);
    if (lessonM) {
      window.ASR_LESSON_ENGINE.renderLesson(app, lessonM[1], lessonM[2] ? Number(lessonM[2]) : 0, nav);
      return;
    }

    if (isLessonsDeepLink(hash)) {
      if (hash.startsWith('#/topic/')) {
        const id = hash.slice('#/topic/'.length);
        if (NAV.getTopic(id)) activeTopicFilter = id;
      }
      renderHome(app);
      openLessons(true);
      return;
    }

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
    if (hash === '#/welcome') { renderHome(app, true); window.scrollTo(0, 0); return; }
    if (hash === '#/sources') { renderSources(app); return; }

    renderHome(app);
    if (pendingHomeFocus) {
      pendingHomeFocus = false;
      focusHomeLesson();
    }
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('codelab:modechange', route);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  route();
})();
