/* Generic Code Lab Lesson Engine for schema code-lab-unit-content/1.
   Mirrors Island Readers: 9 stops + Lesson Check (10 stops, ~19.5 min).
   - Loads any unit registered in window.ASR_UNITS[unitNum] (unit01 now, unit02..22 later).
   - Student Mode: stops unlock in order (1 -> 10); finishing Stop 10 unlocks the next lesson.
   - Teacher Mode: every stop, lesson, and unit is immediately open.
   - Zero hard-coded topic names: all topic labels/art come from data. */
(function () {
  'use strict';
  const { h, icon, Snd, speakerBtn, shuffle } = window.ASR;
  const NAV = window.ASR_NAV;

  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
  const wordAudio = (w) => 'audio/w_' + norm(w) + '.mp3';

  let currentPassageReader = null;
  let internalAudioStop = false;
  let passageSpeech = null;
  function cancelPassageSpeech() {
    if (passageSpeech && window.speechSynthesis) window.speechSynthesis.cancel();
    passageSpeech = null;
  }
  Snd.onStop = () => {
    if (internalAudioStop) return;
    cancelPassageSpeech();
    if (currentPassageReader) currentPassageReader.interrupt();
  };

  function say(src, opts) {
    Snd.manual = true;
    let r;
    try { r = Snd.play(src, Object.assign({ manual: true }, opts || {})); } finally { Snd.manual = false; }
    return r;
  }

  /* Existing photoreal thumbnails for Picture Match words that match current img/ assets. */
  const MATCH_PHOTOS = {
    ant: 'img/ep01-macro.jpg',
    sun: 'img/ep01-road.jpg'
  };

  function tilesForWord(word, tiles) {
    const candidates = [...new Set((tiles || []).filter(Boolean))].sort((a, b) => b.length - a.length);
    function solve(rest) {
      if (!rest) return [];
      for (const tile of candidates) {
        if (rest.startsWith(tile)) {
          const tail = solve(rest.slice(tile.length));
          if (tail) return [tile].concat(tail);
        }
      }
      return null;
    }
    return solve(word);
  }

  function findUnitLesson(code) {
    const units = window.ASR_UNITS || {};
    for (const k of Object.keys(units)) {
      const u = units[k];
      const found = (u.lessons || []).find((l) => l.id === code);
      if (found) return { unitData: u, lesson: found };
    }
    return null;
  }

  function artFrame(imgSrc, promptText, opts) {
    const o = opts || {};
    const teacher = NAV.isTeacherMode();
    const cls = 'art-frame' + (o.wow ? ' is-wow' : ' is-bright');
    const badges = [];
    if (o.wow) badges.push(h('span', { class: 'art-badge is-wow' }, 'Close-up'));
    if (!imgSrc) {
      if (!teacher) {
        const label = h('div', { class: 'art-planned-body' },
          h('span', { class: 'home-planned-label' }, 'Planned image'),
          o.topic ? h('span', { class: 'home-planned-world' }, o.topic) : null);
        if (o.hear) {
          label.append(speakerBtn(o.hear, 'Hear the word for this picture'));
        }
        return h('figure', { class: cls + ' is-placeholder is-planned art-planned' },
          badges.length ? h('div', { class: 'art-badges' }, badges) : null,
          label,
          o.caption ? h('figcaption', { class: 'art-caption' }, o.caption) : null
        );
      }
      return h('figure', { class: cls + ' is-placeholder' },
        badges.length ? h('div', { class: 'art-badges' }, badges) : null,
        h('div', { class: 'art-placeholder-body' },
          h('span', { class: 'art-placeholder-kicker' }, 'Art placeholder'),
          h('p', { class: 'art-placeholder-prompt' }, promptText || o.label || 'Image coming soon.')
        ),
        o.caption ? h('figcaption', { class: 'art-caption' }, o.caption) : null
      );
    }
    const alt = teacher ? (promptText || o.label || '') : (o.alt != null ? o.alt : (o.label || ''));
    return h('figure', { class: cls },
      badges.length ? h('div', { class: 'art-badges' }, badges) : null,
      h('img', { src: imgSrc, alt: alt }),
      o.caption ? h('figcaption', { class: 'art-caption' }, o.caption) : null
    );
  }

  function tapWords(lesson) {
    const result = {};
    (lesson.heart_words_new || []).forEach(hw => {
      if (hw.tap_to_hear) result[norm(hw.word)] = hw;
    });
    return result;
  }

  function taughtWords(lesson) {
    const taught = {};
    Object.values(window.ASR_UNITS || {}).sort((a, b) => Number(a.unit) - Number(b.unit)).forEach(u => {
      (u.lessons || []).forEach(l => {
        const previous = Number(l.unit) < Number(lesson.unit) ||
          (Number(l.unit) === Number(lesson.unit) && Number(l.lesson) < Number(lesson.lesson));
        if (!previous) return;
        (l.heart_words_new || []).forEach(hw => {
          if (!hw.tap_to_hear) taught[norm(hw.word)] = hw;
        });
      });
    });
    return taught;
  }

  function heartParts(hw) {
    const w = hw.word || '';
    let range = Array.isArray(hw.tricky) ? hw.tricky : [0, w.length];
    // The imported lesson-only words mark the whole word; that is not a specific tricky part.
    if (hw.tap_to_hear && (!Array.isArray(hw.tricky) || (range[0] <= 0 && range[1] >= w.length))) {
      return [document.createTextNode(w)];
    }
    const [s, e] = range;
    return [
      s > 0 ? h('span', { class: 'hw-reg' }, w.slice(0, s)) : null,
      h('span', { class: 'hw-tricky', title: 'Tricky part' }, w.slice(s, e)),
      e < w.length ? h('span', { class: 'hw-reg' }, w.slice(e)) : null
    ].filter(Boolean);
  }

  function renderHeartWord(hw) {
    const w = hw.word || '';
    return h('button', {
      class: 'hw-chip' + (hw.tap_to_hear ? ' tap-to-hear-chip' : ''),
      type: 'button',
      'data-tap-word': hw.tap_to_hear ? w : null,
      onclick: () => say(wordAudio(w))
    },
      h('span', { class: 'hw-word' }, heartParts(hw)),
      h('span', { class: 'hw-note' }, hw.line || '')
    );
  }

  function buildWordMapIndex(lesson) {
    const idx = {};
    (lesson.word_list || []).forEach((item) => {
      idx[norm(item.word)] = item.map || item.word.split('');
    });
    return idx;
  }

  function plain(student, teacher) {
    return NAV.isTeacherMode() ? teacher : student;
  }

  function stopName(st) {
    if (NAV.isTeacherMode()) return st.name;
    return { mission: 'Learn', questions: 'Questions', check: 'Last check' }[st.id] || st.name;
  }

  function renderLesson(root, lessonCode, initialStop, nav) {
    const scopeLesson = NAV.getScopeLesson(lessonCode);
    if (!scopeLesson) { nav('#/units'); return; }

    /* Student Mode enforcement: redirect if lesson is locked */
    if (!NAV.isLessonUnlocked(scopeLesson.id)) {
      root.innerHTML = '';
      root.append(
        NAV.renderTopBar('units', nav),
        h('section', { class: 'page-wrap' },
          h('div', { class: 'where-bar' },
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/' + scopeLesson.unit) }, '← Back'),
            h('span', { class: 'where-crumb' }, NAV.isTeacherMode() ? ('Unit ' + scopeLesson.unit + ' › Lesson ' + scopeLesson.id) : (scopeLesson.title || scopeLesson.skill))
          ),
          h('div', { class: 'card lock-card' },
            h('h1', { class: 'page-title' }, 'This lesson is locked'),
            h('p', { class: 'muted' }, 'Finish the lesson before this one first.'),
            h('div', { class: 'btn-row' },
              h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + NAV.nextStudentLesson().id) }, 'Continue →')
            )
          )
        )
      );
      return;
    }

    const hit = findUnitLesson(scopeLesson.id);
    if (!hit) {
      /* Units 2–22 placeholder view (never a dead link!) */
      const u = NAV.getScopeUnit(scopeLesson.unit);
      const topic = NAV.getTopicForLesson(scopeLesson.id);
      root.innerHTML = '';
      root.append(
        NAV.renderTopBar('units', nav),
        h('section', { class: 'page-wrap' },
          h('div', { class: 'where-bar' },
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/' + scopeLesson.unit) }, '← Back'),
            h('span', { class: 'where-crumb' }, NAV.isTeacherMode() ? ('Unit ' + scopeLesson.unit + ' › Lesson ' + scopeLesson.id) : (scopeLesson.title || scopeLesson.skill))
          ),
          h('div', { class: 'card placeholder-lesson-card' },
            h('div', { class: 'card-meta-row' },
              h('strong', { class: 'lesson-unit' }, NAV.isTeacherMode() ? ('Unit ' + scopeLesson.unit + ': ' + (u ? u.name : '')) : (u ? u.name : '')),
              topic ? h('span', { class: 'topic-pill' }, NAV.getTopicLabel(scopeLesson.id)) : null
            ),
            h('div', null, h('div', { class: 'sound-focus-chip' }, 'Sound focus: ' + scopeLesson.skill)),
            h('h1', { class: 'page-title' }, NAV.isTeacherMode() ? ('Lesson ' + scopeLesson.id + ': ' + (scopeLesson.title || scopeLesson.skill)) : (scopeLesson.title || scopeLesson.skill)),
            scopeLesson.blurb ? h('p', { class: 'lead-copy' }, scopeLesson.blurb) : null,
            h('p', { class: 'muted' }, plain('This lesson is not ready yet. You can play a word game now.', 'Full 10-stop lesson content for Unit ' + scopeLesson.unit + ' is coming from Ant Colony. You can practice this unit’s spelling patterns right now in the 4 Spelling Games.')),
            h('div', { class: 'btn-row' },
              h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/games/soundbox/' + scopeLesson.unit) }, plain('Play a word game →', 'Sound Box Fix (Unit ' + scopeLesson.unit + ')')),
              h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/detective/' + scopeLesson.unit) }, 'Spelling Detective (Unit ' + scopeLesson.unit + ')'),
            )
          )
        )
      );
      return;
    }

    const { unitData, lesson } = hit;
    if (window.ASR_INTRO_STORY && window.ASR_INTRO_STORY.shouldOpen(lesson, initialStop)) {
      window.ASR_INTRO_STORY.render(root, lesson.unit, nav, false);
      return;
    }
    window.ASR.markStarted();
    const stops = lesson.stops || [];
    const totalMin = stops.reduce((s, x) => s + (Number(x.minutes) || 0), 0);
    const topicObj = NAV.getTopicForLesson(lesson.id);
    const artCfg = (topicObj && topicObj.lessonArt && topicObj.lessonArt[lesson.id]) || { hook: null, passage: null, wow: null };
    const artLabel = (topicObj ? topicObj.name + ' · ' : '') + lesson.title;
    const topicLabel = NAV.getTopicLabel(lesson.id, lesson.topic || '');
    const wordMap = buildWordMapIndex(lesson);
    const audioPrefix = 'audio/u' + lesson.unit + '_' + lesson.lesson;

    let stopIdx = Math.max(0, Math.min(stops.length - 1, Number(initialStop) || 0));
    if (!initialStop && !NAV.isLessonDone(lesson.id)) {
      const doneStops = NAV.getStopProgress(lesson.id);
      for (let i = 0; i < stops.length; i++) {
        if (!doneStops.has(i)) { stopIdx = i; break; }
      }
    }
    if (!NAV.isStopUnlocked(lesson.id, stopIdx)) stopIdx = 0;

    function completeStop(idx) {
      NAV.markStopDone(lesson.id, idx);
      updateNavButtons();
      renderRail();
    }

    let railEl = null;
    let footerNextBtn = null;
    let lockNoticeEl = null;

    function goStop(idx) {
      if (idx < 0 || idx >= stops.length) return;
      if (!NAV.isStopUnlocked(lesson.id, idx)) {
        if (lockNoticeEl) {
          lockNoticeEl.textContent = plain('Finish Stop ' + (stopIdx + 1) + ' first.', 'Finish Stop ' + (stopIdx + 1) + ' first, or switch on Teacher Mode to jump to any stop.');
          lockNoticeEl.hidden = false;
        }
        return;
      }
      Snd.stop();
      stopIdx = idx;
      draw();
      window.scrollTo(0, 0);
    }

    function updateNavButtons() {
      if (!footerNextBtn) return;
      const teacher = NAV.isTeacherMode();
      const done = NAV.getStopProgress(lesson.id).has(stopIdx);
      const isLast = stopIdx >= stops.length - 1;
      footerNextBtn.disabled = !isLast && !teacher && !done;
    }

    function renderRail() {
      if (!railEl) return;
      railEl.innerHTML = '';
      const st = stops[stopIdx] || { id: 'mission', name: 'Stop' };
      const label = 'Step ' + (stopIdx + 1) + ' of ' + stops.length;
      railEl.append(
        h('h2', { class: 'stop-progress-label', title: stopName(st) }, label),
        h('progress', { class: 'stop-progress', max: String(stops.length || 1), value: String(stopIdx + 1), 'aria-label': label })
      );
      if (NAV.isTeacherMode()) {
        const jump = h('select', {
          class: 'lesson-jump', 'aria-label': 'Jump to stop',
          onchange: e => goStop(Number(e.target.value))
        }, stops.map((item, i) => h('option', {
          value: String(i), selected: i === stopIdx
        }, (i + 1) + '. ' + item.name)));
        jump.value = String(stopIdx);
        railEl.append(jump);
      }
    }

    /* ---------------- STOP 1: AUDIO-LED DIRECT INSTRUCTION ---------------- */
    let directReplay = null;
    function buildStopDirect() {
      const d = lesson.direct;
      const t = lesson.teaching || {};
      const plan = (window.ASR_DIRECT_AUDIO || {})[lesson.id] || {};
      const teams = [...new Set(d.build.map((b) => b.team))];
      const display = plan.display || teams;
      const steps = [
        { kind: 'meet' },
        { kind: 'examples' },
        ...d.build.map((item, i) => ({ kind: 'build', item, i })),
        ...d.checks.map((item, i) => ({ kind: 'check', item, i }))
      ];
      const beats = t.beats || [];
      const buildPrompt = (beats.find((b) => b.beat === 2) || {}).prompt || '';
      const checkPrompt = (beats.find((b) => b.beat === 3) || {}).prompt || '';
      const box = h('div', { class: 'stop-body direct-body' });
      let index = 0;
      let token = 0;
      let timer = null;

      function ranges(word) {
        const w = word.toLowerCase();
        const span = (start, len) => Array.from({ length: len }, (_, i) => start + i);
        if (lesson.unit === 5 && w.endsWith('e')) {
          const m = /([aeiou])[^aeiou]e$/.exec(w);
          if (m) return [m.index, w.length - 1];
          return [w.length - 1];
        }
        const exact = d.build.find((b) => b.word.toLowerCase() === w);
        if (exact) return span(exact.pre.length, exact.team.length);

        let candidates = teams.slice();
        if ([1, 4, 7, 20].includes(lesson.unit)) {
          candidates = candidates.concat((scopeLesson.focus || []).map(norm));
        }
        candidates = [...new Set(candidates.filter(Boolean))].sort((a, b) => b.length - a.length);

        // Suffix and prefix lessons mark the beginning or end of the word.
        const prefixes = d.build.every((b) => !b.pre && b.post);
        const suffixes = d.build.every((b) => b.pre && !b.post);
        for (const team of candidates) {
          if (prefixes && w.startsWith(team)) return span(0, team.length);
          if (suffixes && w.endsWith(team)) return span(w.length - team.length, team.length);
        }
        for (const team of candidates) {
          const at = w.indexOf(team);
          if (at >= 0) return span(at, team.length);
        }
        return [];
      }

      function marked(word) {
        const marks = new Set(ranges(word));
        const out = [];
        let run = '';
        let active = false;
        const flush = () => {
          if (!run) return;
          out.push(active ? h('mark', { class: 'direct-mark' }, run) : run);
          run = '';
        };
        word.split('').forEach((c, i) => {
          const on = marks.has(i);
          if (on !== active) { flush(); active = on; }
          run += c;
        });
        flush();
        return out;
      }

      function play(list, auto) {
        clearTimeout(timer);
        const mine = ++token;
        const seq = list.filter(Boolean);
        if (!seq.length) { Snd.stop(); return Promise.resolve(false); }
        if (auto && window.ASR.S().settings.autoplay === false) return Promise.resolve(false);
        Snd.manual = true;
        let result;
        try { result = Snd.seq(seq, 100); } finally { Snd.manual = false; }
        const audioId = Snd.id;
        const retry = () => {
          if (mine === token && box.isConnected) play(seq, false);
        };
        Snd.last = retry;
        return Promise.resolve(result).then((ok) => {
          if (!ok && mine === token && Snd.id === audioId && (Snd.pending || Snd.blocked)) {
            if (Snd.pending) Snd.pending = retry;
            Snd.last = retry;
          }
          return ok;
        });
      }

      function introAudio() {
        const caption = plan.caption || [];
        const hasSound = caption.some((src) => window.ASR_SOUND.isSound(src));
        return hasSound ? caption : caption.concat(plan.sounds || []);
      }

      function render() {
        clearTimeout(timer);
        token++;
        Snd.stop();
        box.innerHTML = '';
        box.dataset.direct = steps[index].kind;
        const step = steps[index];
        let replay = [];
        const next = h('button', {
          class: 'btn-primary', type: 'button', 'data-action': 'direct-next',
          onclick: () => { if (index < steps.length - 1) { index++; render(); } }
        }, 'Next →');
        const progress = h('div', {
          class: 'direct-progress', role: 'progressbar',
          'aria-label': (index + 1) + ' / ' + steps.length,
          'aria-valuemin': '1', 'aria-valuemax': String(steps.length),
          'aria-valuenow': String(index + 1)
        }, steps.map((_, i) => h('span', { class: i < index ? 'is-done' : (i === index ? 'is-current' : '') })));
        const content = h('div', { class: 'direct-stage' });
        const setDirection = () => {
          const label = root.querySelector('.lesson-direction > span');
          if (!label) return;
          if (step.kind === 'build') label.textContent = buildPrompt || stopName(stops[stopIdx]);
          else if (step.kind === 'check') label.textContent = checkPrompt || stopName(stops[stopIdx]);
          else label.textContent = stopName(stops[stopIdx]);
        };
        setDirection();

        if (step.kind === 'meet') {
          replay = introAudio();
          const photo = plan.image || null;
          const picture = h('button', {
            class: 'direct-picture' + (photo ? '' : ' is-planned'), type: 'button',
            'aria-label': 'Hear ' + d.keyword,
            onclick: () => play([wordAudio(d.keyword)])
          },
            photo ? h('img', { src: photo, alt: d.keyword }) :
              h('span', { class: 'direct-planned-label' }, 'Planned image: ' + d.keyword),
            photo ? h('span', { class: 'direct-picture-word' }, d.keyword) : null
          );
          const sound = h('button', {
            class: 'direct-sound' + (display.length > 2 ? ' has-many' : ''),
            type: 'button',
            'aria-label': 'Hear the direction again',
            onclick: () => play((plan.sounds && plan.sounds.length) ? plan.sounds : introAudio())
          }, display.map((team) => h('span', { class: 'direct-glyph' }, team)));
          content.append(
            h('div', { class: 'direct-meet-grid' }, picture, sound),
            h('p', { class: 'direct-caption' }, d.caption)
          );
          if (NAV.isTeacherMode()) {
            content.append(h('details', { class: 'direct-teacher' },
              h('summary', null, 'Teacher notes'),
              h('p', { class: 'rule-text' }, t.rule || ''),
              h('p', { class: 'rule-why' }, h('strong', null, 'Why: '), t.why || '')
            ));
          }
        } else if (step.kind === 'examples') {
          replay = [wordAudio(d.examples[0])];
          content.append(h('div', { class: 'direct-examples' },
            d.examples.map((word) => {
              const b = h('button', {
                class: 'direct-word', type: 'button', 'data-word': word,
                'aria-label': 'Hear ' + word,
                onclick: () => {
                  b.classList.add('is-heard');
                  play([wordAudio(word)]);
                }
              }, h('span', null, marked(word)), icon('speaker'));
              return b;
            })
          ));
        } else if (step.kind === 'build') {
          const it = step.item;
          replay = [wordAudio(it.word)];
          let built = false;
          next.disabled = !NAV.isTeacherMode();
          const slot = h('span', { class: 'direct-slot', 'aria-label': 'Missing letters' }, '');
          const frame = h('div', { class: 'direct-frame', 'data-word': it.word },
            it.pre ? h('span', null, it.pre) : null,
            slot,
            it.post ? h('span', null, it.post) : null
          );
          // Offer the other teams from this lesson, so the learner has to decode.
          let options = [it.team];
          if (teams.length > 1) {
            const others = teams.filter((team) => team !== it.team);
            const offset = step.i % others.length;
            options = [it.team, others[offset], others[(offset + 1) % others.length]];
            options = [...new Set(options)];
            const rotation = step.i % options.length;
            options = options.slice(rotation).concat(options.slice(0, rotation));
          }
          const row = h('div', { class: 'direct-tiles' });
          options.forEach((team) => {
            const b = h('button', {
              class: 'direct-tile', type: 'button', 'data-team': team,
              onclick: () => {
                if (built) return;
                if (team === it.team) {
                  built = true;
                  slot.replaceChildren(h('mark', { class: 'direct-mark' }, team));
                  slot.classList.add('is-filled');
                  b.classList.add('is-ok');
                  b.setAttribute('aria-pressed', 'true');
                  next.disabled = false;
                  play([wordAudio(it.word)]);
                } else {
                  b.classList.add('is-err');
                  b.disabled = true;
                  play([wordAudio(it.word)]);
                }
              }
            }, team);
            row.append(b);
          });
          content.append(
            h('p', { class: 'direct-count' }, (step.i + 1) + ' / ' + d.build.length),
            frame, row
          );
        } else {
          const it = step.item;
          replay = [wordAudio(it.answer)];
          let answered = false;
          next.disabled = !NAV.isTeacherMode();
          const row = h('div', { class: 'direct-checks' });
          it.choices.forEach((choice) => {
            const b = h('button', {
              class: 'direct-choice', type: 'button', 'data-choice': choice,
              onclick: () => {
                if (answered) return;
                if (choice === it.answer) {
                  answered = true;
                  b.classList.add('is-ok');
                  b.setAttribute('aria-pressed', 'true');
                  next.disabled = false;
                  play([wordAudio(it.answer)]);
                  if (index === steps.length - 1) {
                    completeStop(0);
                    // The footer now offers the regular next-stop action.
                    next.hidden = true;
                    const markerAction = root.querySelector('.lesson-action-slot [data-action="direct-next"]');
                    if (markerAction) markerAction.hidden = true;
                    if (window.ASR_FIT) window.ASR_FIT.refresh();
                  }
                } else {
                  b.classList.add('is-err');
                  b.disabled = true;
                  play([wordAudio(it.answer)]);
                }
              }
            }, choice);
            row.append(b);
          });
          content.append(
            h('p', { class: 'direct-count' }, (step.i + 1) + ' / ' + d.checks.length),
            row
          );
        }

        box.append(progress, content);
        if (index === steps.length - 1 && step.kind === 'check') {
          // Teachers may leave early, but students must finish this check.
          if (!NAV.isTeacherMode()) box.append(next);
        } else {
          box.append(next);
        }

        directReplay = () => play(replay, false);
        if (box.isConnected && window.ASR_FIT) window.ASR_FIT.refresh();
        const current = token;
        timer = setTimeout(() => {
          if (current === token && box.isConnected) play(replay, true);
        }, 120);
      }

      render();
      return box;
    }

    /* ---------------- STOP 1: TODAY'S MISSION (3 BEATS) ---------------- */
    function buildStopMission() {
      const t = lesson.teaching || {};
      const beats = t.beats || [];
      const b1 = beats.find((b) => b.beat === 1) || {};
      const b2 = beats.find((b) => b.beat === 2) || {};
      const b3 = beats.find((b) => b.beat === 3) || {};
      const hookArt = (lesson.art || []).find((a) => a.kind === 'bright' && /hook/i.test(a.use || '')) || (lesson.art || [])[0];

      let beat = 1;
      let b2Idx = 0;
      let b3Idx = 0;
      let b3Misses = 0;
      const box = h('div', { class: 'stop-body' });

      function drawBeat() {
        box.innerHTML = '';
        const beatBar = h('p', { class: 'learn-step' }, ['Listen and read', 'Try it with help', 'Try it on your own'][beat - 1]);
      box.append(beatBar);

        if (beat === 1) {
          box.append(
            artFrame(artCfg.hook, hookArt ? hookArt.prompt : '', { label: artLabel, topic: topicObj && topicObj.name }),
            h('div', { class: 'hook-block' },
              speakerBtn(() => say(audioPrefix + '_hook.mp3'), plain('Hear the question', 'Hear the hook')),
              h('p', { class: 'hook-question' }, lesson.hook || '')
            ),
            h('div', { class: 'rule-card' },
              h('div', { class: 'rule-pill' }, t.rule_pill || lesson.skill),
              h('p', { class: 'rule-text' }, t.rule || ''),
              h('p', { class: 'rule-why' }, h('strong', null, 'Why: '), t.why || ''),
              t.mouth_cue ? h('p', { class: 'rule-cue' }, h('strong', null, plain('Your mouth: ', 'Mouth cue: ')), t.mouth_cue) : null,
              t.keyword ? h('div', { class: 'keyword-row' },
                h('span', { class: 'muted small' }, plain('Word to hear:', 'Keyword:')),
                h('button', { class: 'word-chip', type: 'button', onclick: () => say(wordAudio(t.keyword)) }, t.keyword)
              ) : null
            ),
            h('div', { class: 'ido-lines' },
              (b1.lines || []).map((line) => h('p', { class: 'ido-line' }, line))
            ),
            h('div', { class: 'btn-row' },
              h('button', { class: 'btn-primary', type: 'button', onclick: () => { beat = 2; drawBeat(); } }, plain('Next: try with help →', 'Continue to Beat 2: We do →'))
            )
          );
          return;
        }

        if (beat === 2) {
          const items = b2.items || [];
          const doneB2 = b2Idx >= items.length;
          if (doneB2) {
            box.append(
              h('div', { class: 'done-banner' }, plain('Good work. Now try on your own.', 'Beat 2 complete — ready for the 3-word You do check.')),
              h('div', { class: 'btn-row' },
                h('button', { class: 'btn-primary', type: 'button', onclick: () => { beat = 3; drawBeat(); } }, plain('Next: try on your own →', 'Continue to Beat 3: You do →'))
              )
            );
            return;
          }
          const it = items[b2Idx];
          const distractors = ['a', 'e', 'i', 'o', 'u', 'm', 'n', 's', 't', 'p', 'f', 'l', 'ff', 'll', 'ss']
            .filter((x) => x !== it.answer && x.length === it.answer.length);
          const choices = shuffle([it.answer, distractors[0] || 'm', distractors[1] || 's']);
          const status = h('p', { class: 'status-line', role: 'status' }, b2.prompt || 'Tap the missing letter to finish the word.');
          box.append(
            h('p', { class: 'muted small' }, plain('Word ', 'Item ') + (b2Idx + 1) + ' of ' + items.length),
            h('div', { class: 'big-frame' }, it.frame),
            speakerBtn(() => say(wordAudio(it.word)), 'Hear word', 'Hear word'),
            h('div', { class: 'choice-row' },
              choices.map((ch) => h('button', {
                class: 'choice-btn',
                type: 'button',
                'data-choice': ch,
                onclick: (e) => {
                  if (ch === it.answer) {
                    e.currentTarget.classList.add('is-ok');
                    status.textContent = 'Yes — ' + it.word + '.';
                    say(wordAudio(it.word));
                    setTimeout(() => { b2Idx++; drawBeat(); }, 350);
                  } else {
                    e.currentTarget.classList.add('is-err');
                    status.textContent = 'Try another letter for "' + it.word + '".';
                  }
                }
              }, ch))
            ),
            status
          );
          return;
        }

        /* Beat 3: You do (3 checks) */
        const items = b3.items || [];
        if (b3Idx >= items.length) {
          completeStop(0);
          box.append(
            h('div', { class: 'done-banner' },
              b3Misses >= 2
                ? plain('Done. Read this part again if you need help, then go on.', 'Checkpoint complete (' + (items.length - b3Misses) + '/' + items.length + '). Replay Beat 1 once before moving on.')
                : plain('Done. Go to the next stop.', 'Today’s Mission complete (' + (items.length - b3Misses) + '/' + items.length + '). Ready for Stop 2.')
            ),
            null
          );
          return;
        }
        const it = items[b3Idx];
        const status = h('p', { class: 'status-line', role: 'status' }, b3.prompt || 'Tap the word you hear.');
        box.append(
          h('p', { class: 'muted small' }, plain('Word ', 'Check ') + (b3Idx + 1) + ' of ' + items.length),
          speakerBtn(() => say(wordAudio(it.answer)), 'Hear word', 'Hear the word'),
          h('div', { class: 'choice-row' },
            (it.choices || []).map((ch) => h('button', {
              class: 'choice-btn',
              type: 'button',
              'data-choice': ch,
              onclick: (e) => {
                if (ch === it.answer) {
                  e.currentTarget.classList.add('is-ok');
                  status.textContent = 'Correct: ' + it.answer + '.';
                  setTimeout(() => { b3Idx++; drawBeat(); }, 300);
                } else {
                  b3Misses++;
                  e.currentTarget.classList.add('is-err');
                  status.textContent = plain('Listen again for ', 'My turn: listen again for ') + it.answer + plain('.', '. Your turn.');
                  say(wordAudio(it.answer));
                }
              }
            }, ch))
          ),
          status
        );
      }

      drawBeat();
      return box;
    }

    /* ---------------- STOP 2: HEAR AND TAP ---------------- */
    function buildStopHear() {
      const queue = ((lesson.games && lesson.games.hear_and_tap) || []).slice();
      let idx = 0;
      const box = h('div', { class: 'stop-body' });

      function drawItem() {
        box.innerHTML = '';
        if (idx >= queue.length) {
          completeStop(1);
          box.append(h('div', { class: 'done-banner' }, plain('Done. Go to the next stop.', 'Hear and Tap complete. Ready for Stop 3: Picture Match.')));
          return;
        }
        const it = queue[idx];
        const status = h('p', { class: 'status-line', role: 'status' }, plain('Hear the word. Tap the same word below.', 'Hear the word, then tap the matching written word.'));
        let missed = false;
        box.append(
          h('p', { class: 'muted small' }, 'Word ' + (idx + 1) + ' of ' + queue.length),
          speakerBtn(() => say(wordAudio(it.word)), 'Hear word', 'Hear the word'),
          h('div', { class: 'choice-row' },
            (it.choices || []).map((ch) => h('button', {
              class: 'choice-btn',
              type: 'button',
              'data-choice': ch,
              onclick: (e) => {
                if (ch === it.word) {
                  e.currentTarget.classList.add('is-ok');
                  status.textContent = 'Yes — ' + it.word + '.';
                  setTimeout(() => { idx++; drawItem(); }, 280);
                } else {
                  e.currentTarget.classList.add('is-err');
                  status.textContent = plain('Listen again for "', 'My turn. Your turn. Again later — listen for "') + it.word + '".';
                  say(wordAudio(it.word));
                  if (!missed && queue.length < 18) {
                    missed = true;
                    queue.splice(Math.min(queue.length, idx + 3), 0, it);
                  }
                }
              }
            }, ch))
          ),
          status
        );
      }
      drawItem();
      return box;
    }

    /* ---------------- STOP 3: PICTURE MATCH ---------------- */
    function buildStopMatch() {
      const items = (lesson.games && lesson.games.picture_match) || [];
      let idx = 0;
      const box = h('div', { class: 'stop-body' });

      function drawItem() {
        box.innerHTML = '';
        if (idx >= items.length) {
          completeStop(2);
          box.append(h('div', { class: 'done-banner' }, plain('Done. Go to the next stop.', 'Picture Match complete. Ready for Stop 4: Sort.')));
          return;
        }
        const it = items[idx];
        const others = items.filter((x) => x.word !== it.word).slice(0, 2).map((x) => x.word);
        const choices = shuffle([it.word].concat(others));
        const photo = MATCH_PHOTOS[norm(it.word)] || null;
        const status = h('p', { class: 'status-line', role: 'status' }, 'Match the written word to the photo, then read it aloud.');

        box.append(
          h('p', { class: 'muted small' }, 'Match ' + (idx + 1) + ' of ' + items.length),
          artFrame(photo, it.image || it.word, {
            alt: 'Picture to match',
            hear: () => say(wordAudio(norm(it.word)))
          }),
          h('div', { class: 'choice-row' },
            choices.map((ch) => h('button', {
              class: 'choice-btn',
              type: 'button',
              'data-choice': ch,
              onclick: (e) => {
                if (ch === it.word) {
                  e.currentTarget.classList.add('is-ok');
                  status.textContent = 'Matched: ' + it.word + '. Read it aloud.';
                  say(wordAudio(it.word));
                  setTimeout(() => { idx++; drawItem(); }, 300);
                } else {
                  e.currentTarget.classList.add('is-err');
                  status.textContent = 'Look closely and sound out each choice.';
                }
              }
            }, ch))
          ),
          status
        );
      }
      drawItem();
      return box;
    }

    /* ---------------- STOP 4: SORT ---------------- */
    function buildStopSort() {
      const sortData = (lesson.games && lesson.games.sort) || { bins: [], items: [] };
      const bins = sortData.bins || [];
      const items = sortData.items || [];
      let idx = 0;
      const box = h('div', { class: 'stop-body' });

      function drawItem() {
        box.innerHTML = '';
        if (idx >= items.length) {
          completeStop(3);
          box.append(h('div', { class: 'done-banner' }, plain('Done. Go to the next stop.', 'Sort complete. Ready for Stop 5: Build a Word.')));
          return;
        }
        const it = items[idx];
        const remaining = items.length - idx;
        const status = h('p', { class: 'status-line', role: 'status' }, plain('Tap the group this word goes in.', 'Tap the bin that matches this word.'));
        box.append(
          h('p', { class: 'muted small' }, 'Word ' + (idx + 1) + ' of ' + items.length),
          remaining === 3 ? h('div', { class: 'checkpoint-note' }, plain('Say the rule out loud, then sort the last 3 words: "', 'Checkpoint: say the rule aloud before sorting the last 3 words — "') + ((lesson.teaching && lesson.teaching.rule_pill) || lesson.skill) + '"') : '',
          h('div', { class: 'sort-word-card' },
            h('span', { class: 'sort-word-text' }, it.word),
            speakerBtn(() => say(wordAudio(it.word)), 'Hear word', 'Hear')
          ),
          h('div', { class: 'choice-row' },
            bins.map((b) => h('button', {
              class: 'choice-btn',
              type: 'button',
              'data-bin': b.id,
              onclick: (e) => {
                if (b.id === it.bin) {
                  e.currentTarget.classList.add('is-ok');
                  status.textContent = it.word + ' goes in ' + b.label + '.';
                  setTimeout(() => { idx++; drawItem(); }, 250);
                } else {
                  e.currentTarget.classList.add('is-err');
                  status.textContent = plain('Look at the letters in "', 'Check the spelling pattern in "') + it.word + '" and try again.';
                }
              }
            }, b.label))
          ),
          status
        );
      }
      drawItem();
      return box;
    }

    /* ---------------- STOP 5: BUILD A WORD ---------------- */
    function buildStopBuild() {
      const items = (lesson.games && lesson.games.build) || [];
      let idx = 0;
      const box = h('div', { class: 'stop-body' });

      function drawItem() {
        box.innerHTML = '';
        if (idx >= items.length) {
          completeStop(4);
          box.append(h('div', { class: 'done-banner' }, plain('Done. Go to the next stop.', 'Build a Word complete. Ready for Stop 6: Change One Sound.')));
          return;
        }
        const it = items[idx];
        const knownElsewhere = !wordMap[norm(it.word)] && (unitData.lessons || [])
          .flatMap((other) => (other.word_list || []).filter(w => other.id === lesson.id || !tapWords(other)[norm(w.word)])).find((w) => norm(w.word) === norm(it.word) && w.map);
        let expected = wordMap[norm(it.word)] || (knownElsewhere && knownElsewhere.map)
          || tilesForWord(norm(it.word), it.tiles) || it.word.split('');
        // Split silent-e sound boxes may not match the written-order tiles supplied.
        if (it.tiles && expected.some((g) => !it.tiles.includes(g))) {
          expected = tilesForWord(norm(it.word), it.tiles) || expected;
        }
        const slots = new Array(expected.length).fill('');
        let active = 0;
        const isDictationCheck = idx >= items.length - 2;
        const status = h('p', { class: 'status-line', role: 'status' },
          isDictationCheck ? plain('Listen to the word and spell it.', 'Dictation check: hear the word and spell it with no model.') : 'Hear the word and tap tiles to build it sound by sound.'
        );
        const boxesEl = h('div', { class: 'sbf-boxes' });

        function renderBoxes(errorIdx) {
          boxesEl.innerHTML = '';
          slots.forEach((val, i) => {
            boxesEl.append(h('button', {
              class: 'sbf-box' + (i === active ? ' is-active' : '') + (errorIdx === i ? ' is-fix' : (val && errorIdx != null && errorIdx !== i ? ' is-ok' : '')),
              type: 'button',
              onclick: () => { active = i; renderBoxes(null); }
            }, val || '·'));
          });
        }

        function checkWord() {
          const bad = expected.findIndex((g, i) => norm(slots[i]) !== norm(g));
          if (bad === -1) {
            status.textContent = 'Spelled right: ' + it.word + '.';
            say(wordAudio(it.word));
            setTimeout(() => { idx++; drawItem(); }, 320);
          } else {
            active = bad;
            renderBoxes(bad);
            status.textContent = 'Fix Box ' + (bad + 1) + ' — listen for each sound in "' + it.word + '".';
            say(wordAudio(it.word));
          }
        }

        renderBoxes(null);
        box.append(
          h('p', { class: 'muted small' }, 'Word ' + (idx + 1) + ' of ' + items.length + (isDictationCheck ? plain('', ' · Dictation check') : '')),
          speakerBtn(() => say(wordAudio(it.word)), 'Hear word', 'Hear the word'),
          boxesEl,
          h('div', { class: 'sbf-tiles' },
            (it.tiles || []).map((t) => h('button', {
              class: 'letter-tile',
              type: 'button',
              'data-tile': t,
              onclick: () => {
                slots[active] = t;
                const nextEmpty = slots.findIndex((v, i) => i > active && !v);
                if (nextEmpty !== -1) active = nextEmpty;
                else if (active < slots.length - 1) active++;
                renderBoxes(null);
              }
            }, t))
          ),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: checkWord }, 'Check word'),
          ),
          status
        );
      }
      drawItem();
      return box;
    }

    /* ---------------- STOP 6: CHANGE ONE SOUND (WORD CHAINS) ---------------- */
    function buildStopChain() {
      const chains = lesson.chains || [];
      let cIdx = 0;
      let sIdx = 0;
      const box = h('div', { class: 'stop-body' });

      function drawStep() {
        box.innerHTML = '';
        if (cIdx >= chains.length) {
          completeStop(5);
          box.append(h('div', { class: 'done-banner' }, plain('Done. Go to the next stop.', 'Change One Sound complete. Ready for Stop 7: Read and Choose.')));
          return;
        }
        const ch = chains[cIdx];
        const steps = ch.steps || [];
        const changes = ch.changes || [];
        const curWord = steps[sIdx];
        const prevChange = sIdx > 0 ? changes[sIdx - 1] : 'Start word';

        box.append(
          h('p', { class: 'muted small' }, 'Chain ' + (cIdx + 1) + ' of ' + chains.length + ' · Step ' + (sIdx + 1) + ' of ' + steps.length),
          sIdx > 0 ? h('div', { class: 'chain-strip' },
            h('span', { class: 'chain-step is-done' }, steps[sIdx - 1]),
            h('span', { 'aria-hidden': 'true' }, '→'),
            h('span', { class: 'chain-step is-current' }, curWord)
          ) : '',
          h('div', { class: 'chain-focus-card' },
            h('span', { class: 'kicker' }, prevChange),
            h('div', { class: 'chain-big-word' }, curWord),
            speakerBtn(() => say(wordAudio(curWord)), 'Hear word', 'Hear "' + curWord + '"')
          ),
          h('div', { class: 'btn-row' },
            h('button', {
              class: 'btn-primary',
              type: 'button',
              onclick: () => {
                if (sIdx + 1 < steps.length) { sIdx++; drawStep(); }
                else { cIdx++; sIdx = 0; drawStep(); }
              }
            }, sIdx + 1 < steps.length ? plain('Next word →', 'Next sound change →') : (cIdx + 1 < chains.length ? plain('Next set of words →', 'Next word chain →') : plain('Done →', 'Finish Word Chains')))
          )
        );
      }
      drawStep();
      return box;
    }

    /* ---------------- STOP 7: READ AND CHOOSE ---------------- */
    function buildStopReadChoose() {
      const items = (lesson.games && lesson.games.read_and_choose) || [];
      let idx = 0;
      const box = h('div', { class: 'stop-body' });

      function drawItem() {
        box.innerHTML = '';
        if (idx >= items.length) {
          completeStop(6);
          box.append(h('div', { class: 'done-banner' }, plain('Done. Go to the next stop.', 'Read and Choose complete. Ready for Stop 8: Passage.')));
          return;
        }
        const it = items[idx];
        const status = h('p', { class: 'status-line', role: 'status' }, 'Read the sentence and pick the word that makes sense.');
        box.append(
          h('p', { class: 'muted small' }, 'Sentence ' + (idx + 1) + ' of ' + items.length),
          h('div', { class: 'sentence-card' }, it.text),
          h('div', { class: 'choice-row' },
            (it.choices || []).map((ch) => h('button', {
              class: 'choice-btn',
              type: 'button',
              'data-choice': ch,
              onclick: (e) => {
                if (ch === it.answer) {
                  e.currentTarget.classList.add('is-ok');
                  status.textContent = it.text.replace('___', it.answer);
                  setTimeout(() => { idx++; drawItem(); }, 320);
                } else {
                  e.currentTarget.classList.add('is-err');
                  status.textContent = 'Read the whole sentence with "' + ch + '" — try another word.';
                }
              }
            }, ch))
          ),
          status
        );
      }
      drawItem();
      return box;
    }

    /* ---------------- STOP 8: PASSAGE (SIGHT WORDS + SUNNY PHOTO + WOW SCIENCE DIVE) ---------------- */
    /* Decoding comes first: students confirm their own read with "I read it".
       Scrolling to the end does not prove reading, especially if the passage fits on screen.
       This choice is saved per lesson; teachers can listen immediately. Nothing auto-plays. */
    function buildStopPassage() {
      const p = lesson.passage || {};
      const passArt = (lesson.art || []).find((a) => a.kind === 'bright' && /passage/i.test(a.use || '')) || (lesson.art || [])[1];
      const wowArt = (lesson.art || []).find((a) => a.kind === 'wow');
      const helpText = 'Tap a word to hear it.';
      const helper = h('div', { class: 'word-help-bar', role: 'status' }, helpText);
      const file = 'u' + lesson.unit + '_' + lesson.lesson + '_passage.mp3';
      const timing = (window.ASR_PASSAGE_TIMINGS || {})[file];
      const timed = timing && timing.text === (p.paragraphs || []).join(' ') ? timing.words : [];
      const words = [];
      const hearts = taughtWords(lesson);
      (lesson.heart_words_new || []).forEach((hw) => { hearts[norm(hw.word)] = hw; });

      const readKey = 'passage_' + lesson.id;
      const state = window.ASR.S();
      let read = !!(state.reads && state.reads[readKey]) || NAV.getStopProgress(lesson.id).has(stopIdx);
      let mode = 'idle';
      let audio = null;
      let raf = 0;
      let sequence = 0;
      let active = -1;
      let card = null;

      function highlight(i) {
        if (active === i) return;
        words.forEach((word) => { if (word.classList.contains('is-reading')) word.classList.remove('is-reading'); });
        active = i;
        if (i < 0 || !words[i]) return;
        const el = words[i];
        const group = timed.find((t) => t[0] === i);
        const last = group && group.length > 3 ? group[3] : i;
        for (let j = i; j <= last; j++) words[j].classList.add('is-reading');
        const bar = document.querySelector('.site-bar');
        const footer = document.querySelector('.lesson-footer');
        const top = Math.max(bar ? bar.getBoundingClientRect().bottom : 0, helper.getBoundingClientRect().bottom) + 8;
        let bottom = footer ? Math.min(window.innerHeight, footer.getBoundingClientRect().top) : window.innerHeight;
        if (controls.classList.contains('is-active')) bottom = Math.min(bottom, controls.getBoundingClientRect().top);
        if (window.ASR_FIT) {
          window.ASR_FIT.reveal(el);
        } else {
          const r = el.getBoundingClientRect();
          if (r.top < top || r.bottom > bottom - 8) {
            window.scrollBy(0, r.top - Math.max(top, (bar ? bar.getBoundingClientRect().bottom : 0) + helper.offsetHeight + 20));
          }
        }
      }

      function updateHighlight() {
        cancelAnimationFrame(raf);
        if (mode !== 'playing' || !audio) return;
        if (card && !card.isConnected) { dispose(); return; }
        let i = -1;
        for (const t of timed) {
          if (t[1] > audio.currentTime) break;
          i = t[0];
        }
        highlight(i);
        raf = requestAnimationFrame(updateHighlight);
      }

      function btn(label, action, fn) {
        return h('button', { class: 'btn-secondary', type: 'button', 'data-action': action, onclick: fn }, label);
      }

      function stopOtherSound() {
        internalAudioStop = true;
        try { Snd.stop(); } finally { internalAudioStop = false; }
        cancelPassageSpeech();
      }

      function pause() {
        if (mode !== 'playing') return;
        sequence++;
        mode = 'paused';
        if (audio) audio.pause();
        cancelAnimationFrame(raf);
        renderControls();
      }

      function stopReading() {
        sequence++;
        mode = 'idle';
        cancelAnimationFrame(raf);
        if (audio) {
          audio.pause();
          try { audio.currentTime = 0; } catch (e) {}
        }
        highlight(-1);
        renderControls();
      }

      function dispose() {
        stopReading();
        if (audio) {
          audio.removeAttribute('src');
          audio.load();
          audio.remove();
          audio = null;
        }
        if (currentPassageReader === reader) currentPassageReader = null;
      }

      function playReading() {
        if (!(read || NAV.isTeacherMode())) return;
        if (mode === 'playing') { pause(); return; }
        stopOtherSound();
        currentPassageReader = reader;
        if (!audio) {
          audio = document.createElement('audio');
          audio.preload = 'auto';
          audio.setAttribute('playsinline', '');
          audio.dataset.passageReader = file;
          audio.src = 'audio/' + file;
          audio.hidden = true;
          document.body.append(audio);
          const el = audio;
          el.addEventListener('ended', () => {
            if (audio === el && mode === 'playing') stopReading();
          });
          el.addEventListener('error', () => {
            if (audio === el && el.getAttribute('src')) {
              stopReading();
              helper.textContent = 'The passage audio could not play. Try again.';
            }
          });
        }
        if (mode === 'idle') audio.currentTime = 0;
        mode = 'playing';
        const run = ++sequence;
        if (helper.querySelector('.passage-heart') || helper.textContent.startsWith('The passage audio')) {
          helper.textContent = helpText;
          helper.classList.remove('has-heart');
        }
        renderControls();
        const promise = audio.play();
        if (promise && promise.catch) promise.catch((e) => {
          if (run !== sequence) return;
          if (e && e.name === 'AbortError') return;
          pause();
          helper.textContent = 'The passage audio could not play. Tap Resume to try again.';
        });
        updateHighlight();
      }

      const readBtn = btn('I read it', 'passage-read', () => {
        read = true;
        const s = window.ASR.S();
        if (!s.reads || typeof s.reads !== 'object') s.reads = {};
        s.reads[readKey] = true;
        window.ASR.save();
        renderControls();
        hearBtn.focus({ preventScroll: true });
      });
      const hearBtn = btn('Hear it read', 'passage-hear', playReading);
      const stopBtn = btn('Stop', 'passage-stop', () => {
        stopOtherSound();
        stopReading();
      });
      const againBtn = btn('Read it again', 'passage-reread', () => {
        stopReading();
        read = false;
        renderControls();
          if (window.ASR_FIT) window.ASR_FIT.reveal(paragraphs[0] || card);
          else card.scrollIntoView({ block: 'start' });
      });
      const readHint = h('p', { class: 'passage-read-hint' }, 'Read it on your own first.');
      const controls = h('div', { class: 'passage-reading-controls' }, readHint, readBtn, hearBtn, stopBtn, againBtn);

      function renderControls() {
        const available = read || NAV.isTeacherMode();
        againBtn.hidden = !read || mode !== 'idle';
        readHint.hidden = available;
        readBtn.hidden = available;
        hearBtn.hidden = !available;
        stopBtn.hidden = !available || mode === 'idle';
        const hearLabel = mode === 'playing' ? 'Pause' : mode === 'paused' ? 'Resume' : 'Hear it read';
        const accessible = mode === 'playing' ? 'Pause reading' : hearLabel;
        hearBtn.setAttribute('aria-label', accessible);
        hearBtn.title = accessible;
        hearBtn.replaceChildren(icon(mode === 'playing' ? 'pause' : 'speaker'),
          h('span', { class: 'visually-hidden' }, hearLabel));
        controls.classList.toggle('is-active', mode !== 'idle');
      }

      const reader = {
        interrupt() {
          pause();
          queueMicrotask(() => {
            if (!card || !card.isConnected) dispose();
          });
        }
      };

      function showHelp(part, nw) {
        const hw = hearts[nw];
        const display = part.replace(/[^A-Za-z0-9']/g, '');
        helper.textContent = '';
        helper.classList.toggle('has-heart', !!hw);
        if (hw) {
          const w = hw.word;
          const word = h('span', { class: 'hw-word passage-heart' });
          word.append(...heartParts(hw));
          helper.append(
            h('div', { class: 'passage-heart-head' },
              h('span', null, hw.tap_to_hear ? 'Tap to hear:' : plain('Word to learn:', 'Heart word:')), word),
            hw.line ? h('p', { class: 'passage-heart-note' }, hw.line) : ''
          );
        } else {
          const map = wordMap[nw];
          helper.textContent = map ? display + ' → ' + map.join(' · ') : 'Listening to "' + display + '"';
        }
        const bar = document.querySelector('.site-bar');
        helper.style.top = ((bar ? bar.getBoundingClientRect().height : 0) + 4) + 'px';
      }

      function renderParagraph(text) {
        const parts = text.split(/(\s+)/);
        return h('p', { class: 'passage-para' },
          parts.map((part) => {
            if (/^\s+$/.test(part)) return part;
            const nw = norm(part) || part.replace(/[^0-9]/g, '');
            if (!nw) return part;
            const button = h('button', {
              class: 'passage-word',
              type: 'button',
              'data-word-index': String(words.length),
              onclick: () => {
                pause();
                showHelp(part, nw);
                cancelPassageSpeech();
                const playing = say(wordAudio(nw));
                const id = Snd.id;
                playing.then((ok) => {
                  if (ok || id !== Snd.id || !card.isConnected) return;
                  if ('speechSynthesis' in window && window.SpeechSynthesisUtterance) {
                    const utterance = new SpeechSynthesisUtterance(part.replace(/[^A-Za-z0-9']/g, ''));
                    utterance.lang = 'en-US';
                    passageSpeech = utterance;
                    window.speechSynthesis.speak(utterance);
                  }
                });
              }
            }, part);
            const currentTap = tapWords(lesson)[nw];
            if (currentTap) {
              button.classList.add('tap-to-hear');
              button.setAttribute('data-tap-word', currentTap.word);
              button.title = 'Tap to hear "' + currentTap.word + '"';
              const markedParts = heartParts(currentTap);
              if (markedParts.some(x => x.nodeType === 1 && x.classList.contains('hw-tricky'))) {
                const at = part.toLowerCase().indexOf(currentTap.word.toLowerCase());
                if (at >= 0) {
                  button.replaceChildren(part.slice(0, at),
                    ...heartParts(Object.assign({}, currentTap, { word: part.slice(at, at + currentTap.word.length) })),
                    part.slice(at + currentTap.word.length));
                }
              }
            }
            words.push(button);
            return button;
          })
        );
      }

      renderControls();
      const paragraphs = (p.paragraphs || []).map(renderParagraph);
      card = h('article', { class: 'passage-card' },
        h('div', { class: 'passage-head' },
          h('div', null, h('h2', { class: 'passage-title' }, p.title || lesson.title))
        ),
        helper,
        paragraphs,
        controls
      );

      const box = h('div', { class: 'stop-body' },
        (lesson.heart_words_new && lesson.heart_words_new.length) ? h('div', { class: 'heart-box' },
          h('div', { class: 'heart-box-head' },
            h('span', { class: 'kicker' }, plain('Words to learn', 'Words to know by sight')),
            h('span', { class: 'muted small' }, plain('Tap a word to hear it', 'Tricky part underlined — tap to hear'))
          ),
          h('div', { class: 'hw-grid' }, lesson.heart_words_new.map(renderHeartWord))
        ) : null,

        artFrame(artCfg.passage, passArt ? passArt.prompt : '', { label: artLabel, topic: topicObj && topicObj.name }),

        card,

        /* One bright documentary close-up per lesson, right after the passage */
        wowArt ? artFrame(artCfg.wow, wowArt.prompt, {
          wow: true,
          label: artLabel,
          topic: topicObj && topicObj.name,
          caption: (p.facts && p.facts[0]) ? p.facts[0].text : null
        }) : null,

        (p.facts && p.facts.length) ? h('div', { class: 'facts-box' },
          h('span', { class: 'kicker' }, plain('Where these facts come from', 'Verified science sources')),
          p.facts.map((f) => h('div', { class: 'fact-row' },
            h('p', { class: 'fact-text' }, f.text),
            f.source ? h('a', { class: 'source-link', href: f.source, target: '_blank', rel: 'noopener noreferrer' }, window.ASR.sourceLabel(f.source_name, f.source)) : null
          ))
        ) : null,

        h('div', { class: 'btn-row' },
          h('button', {
            class: 'btn-primary',
            type: 'button',
            'data-action': 'finish-passage',
            onclick: () => { dispose(); completeStop(7); goStop(8); }
          }, plain('Next: Questions →', 'I read the passage — Continue to Questions →'))
        )
      );
      return box;
    }

    /* ---------------- STOP 9: QUESTIONS ---------------- */
    function buildStopQuestions() {
      const qs = lesson.questions || [];
      const revealed = new Set();
      const box = h('div', { class: 'stop-body' });
      let index = 0;

      function drawQs() {
        box.innerHTML = '';
        if (!qs.length) return;
        const q = qs[index];
        const isOpen = revealed.has(index);
        box.append(
          h('p', { class: 'muted small' }, 'Question ' + (index + 1) + ' of ' + qs.length),
          h('div', { class: 'q-card' },
            h('p', { class: 'q-text' }, (index + 1) + '. ' + q.q),
            isOpen
              ? h('div', { class: 'q-answer' },
                  h('p', null, h('strong', null, 'Answer: '), q.a),
                  q.evidence ? h('p', { class: 'muted small' }, h('strong', null, plain('Found in: ', 'Evidence: ')), q.evidence) : null
                )
              : h('button', {
                  class: 'btn-primary q-reveal',
                  type: 'button',
                  onclick: () => {
                    revealed.add(index);
                    if (revealed.size >= qs.length) completeStop(8);
                    drawQs();
                  }
                }, plain('Show answer', 'Check answer & evidence'))
          )
        );
        if (isOpen && index + 1 < qs.length) {
          box.append(h('div', { class: 'btn-row' },
            h('button', {
              class: 'btn-primary', type: 'button',
              onclick: () => { index++; drawQs(); }
            }, 'Next question →')));
        } else if (revealed.size >= qs.length) {
          box.append(h('div', { class: 'done-banner' }, 'All ' + qs.length + ' questions checked. Ready for Stop 10: Lesson Check.'));
        }
      }
      drawQs();
      return box;
    }

    /* ---------------- STOP 10: LESSON CHECK (DICTATION + FINISH) ---------------- */
    function buildStopCheck() {
      const dict = lesson.dictation || { words: [], sentence: '' };
      const words = dict.words || [];
      let wIdx = 0;
      const box = h('div', { class: 'stop-body' });

      function drawCheck() {
        box.innerHTML = '';
        if (wIdx >= words.length) {
          completeStop(9);
          NAV.markLessonDone(lesson.id);
          const all = NAV.allScopeLessons();
          const myPos = all.findIndex((x) => x.id === lesson.id);
          const nextL = myPos >= 0 && myPos + 1 < all.length ? all[myPos + 1] : null;
          box.append(
            h('div', { class: 'done-card' },
              h('span', { class: 'kicker' }, NAV.isTeacherMode() ? ('Lesson ' + lesson.id + ' complete') : 'Lesson complete'),
              h('h2', { class: 'sor-h2' }, lesson.title),
              dict.sentence ? h('div', { class: 'dict-sent-box' },
                h('span', { class: 'muted small' }, plain('Sentence to hear:', 'Dictation sentence:')),
                h('div', { class: 'dict-spoken-line' },
                  speakerBtn(() => say(audioPrefix + '_dict.mp3'), 'Hear dictation sentence', 'Hear sentence'),
                  h('p', { class: 'sentence-card' }, dict.sentence))
              ) : null,
              h('p', { class: 'muted' }, nextL ? (NAV.isTeacherMode() ? ('Lesson ' + nextL.id + ' is now unlocked.') : 'The next lesson is now unlocked.') : 'All lessons complete.'),
              h('div', { class: 'btn-row' },
                h('button', { class: 'btn-secondary', type: 'button', 'data-action': 'read-story-again', onclick: () => nav('#/lesson/' + lesson.id + '/7') }, 'Read the story again'),
                nextL ? h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + nextL.id) }, NAV.isTeacherMode() ? ('Next: Lesson ' + nextL.id + ' →') : 'Continue →') : null,
              )
            )
          );
          return;
        }
        const target = words[wIdx];
        const input = h('input', {
          class: 'check-input',
          type: 'text',
          autocomplete: 'off',
          autocapitalize: 'none',
          spellcheck: 'false',
          placeholder: 'Type the word you hear',
          'aria-label': 'Type the dictation word'
        });
        const status = h('p', { class: 'status-line', role: 'status' }, plain('Listen to the word and type it.', 'Dictation check: hear the word and spell it.'));
        const submit = () => {
          const val = norm(input.value);
          if (!val) return;
          if (val === norm(target)) {
            status.textContent = 'Correct: ' + target + '.';
            setTimeout(() => { wIdx++; drawCheck(); }, 250);
          } else {
            status.textContent = 'Not quite "' + input.value.trim() + '". Listen again and check each sound.';
            say(wordAudio(target));
          }
        };
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
        box.append(
          h('p', { class: 'muted small' }, plain('Word ', 'Dictation word ') + (wIdx + 1) + ' of ' + words.length),
          speakerBtn(() => say(wordAudio(target)), 'Hear dictation word', 'Hear word'),
          h('div', { class: 'check-row' },
            input,
            h('button', { class: 'btn-primary check-submit', type: 'button', onclick: submit }, 'Check spelling')
          ),
          status
        );
      }
      drawCheck();
      return box;
    }

    function buildStopBody(stopId) {
      if (stopId === 'mission') return lesson.direct ? buildStopDirect() : buildStopMission();
      if (stopId === 'hear') return buildStopHear();
      if (stopId === 'match') return buildStopMatch();
      if (stopId === 'sort') return buildStopSort();
      if (stopId === 'build') return buildStopBuild();
      if (stopId === 'chain') return buildStopChain();
      if (stopId === 'read-choose') return buildStopReadChoose();
      if (stopId === 'passage') return buildStopPassage();
      if (stopId === 'questions') return buildStopQuestions();
      return buildStopCheck();
    }


    function hearStopAgain() {
      if (directReplay) { directReplay(); return; }
      const body = root.querySelector('.stop-body');
      const speaker = body && body.querySelector('.speaker-btn');
      if (speaker) { speaker.click(); return; }
      const hear = root.querySelector('[data-action="passage-hear"]');
      if (hear && !hear.hidden) { hear.click(); return; }
      say(audioPrefix + '_hook.mp3');
    }

    // Exercises redraw individual items, so mark new exercise text as it appears.
    let tapObserver = null;
    function decorateTapWords(body) {
      if (tapObserver) tapObserver.disconnect();
      const taps = tapWords(lesson);
      if (!Object.keys(taps).length) return;
      const listen = (key) => {
        if (currentPassageReader) currentPassageReader.interrupt();
        return say(wordAudio(key));
      };
      function mark(span, hw, text, key) {
        const parts = heartParts(hw);
        const hasPart = parts.some(p => p.nodeType === 1 && p.classList.contains('hw-tricky'));
        if (hasPart && hw.word.length === text.length) span.append(...heartParts(Object.assign({}, hw, { word: text })));
        else span.append(text);
      }
      function scan() {
        const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) {
          const n = walker.currentNode;
          const p = n.parentElement;
          if (!p || !n.nodeValue.trim()) continue;
          if (p.closest('.passage-word, .tap-to-hear, .heart-box, .word-help-bar, .source-link, .art-frame, .visually-hidden, svg, script, style, select, option, textarea, input')) continue;
          nodes.push(n);
        }
        for (const n of nodes) {
          const text = n.nodeValue;
          const re = /[A-Za-z]+/g;
          let m, last = 0;
          const frag = document.createDocumentFragment();
          let changed = false;
          while ((m = re.exec(text))) {
            const key = norm(m[0]);
            const hw = taps[key];
            if (!hw) continue;
            changed = true;
            frag.append(document.createTextNode(text.slice(last, m.index)));
            const control = n.parentElement.closest('button, a, [role="button"]');
            const span = h('span', {
              class: 'tap-to-hear',
              'data-tap-word': hw.word,
              title: 'Tap to hear "' + hw.word + '"'
            });
            mark(span, hw, m[0], key);
            if (!control) {
              span.setAttribute('role', 'button');
              span.setAttribute('tabindex', '0');
              span.setAttribute('aria-label', 'Hear "' + m[0] + '"');
              span.addEventListener('click', e => { e.stopPropagation(); listen(key); });
              span.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  listen(key);
                }
              });
              frag.append(span);
            } else {
              const whole = norm(control.textContent) === key;
              // A button that is itself the word keeps its original action.
              // Its separate speaker marker plays the word without answering.
              if (!whole) span.addEventListener('click', e => {
                e.stopPropagation();
                listen(key);
              });
              frag.append(span);
              if (whole) {
                const hear = h('span', {
                  class: 'tap-hear-marker',
                  title: 'Tap to hear "' + hw.word + '"',
                  'aria-hidden': 'true',
                  onclick: e => {
                    e.preventDefault();
                    e.stopPropagation();
                    listen(key);
                  }
                }, icon('speaker'));
                frag.append(hear);
              }
            }
            last = m.index + m[0].length;
          }
          if (changed) {
            frag.append(document.createTextNode(text.slice(last)));
            n.replaceWith(frag);
          }
        }
      }
      scan();
      tapObserver = new MutationObserver(() => {
        if (!body.isConnected) { tapObserver.disconnect(); return; }
        scan();
        tapObserver.takeRecords();
      });
      tapObserver.observe(body, { childList: true, subtree: true, characterData: true });
    }

    function draw() {
      directReplay = null;
      root.innerHTML = '';
      const curStop = stops[stopIdx] || { id: 'mission', name: 'Stop', minutes: 2 };
      railEl = h('div', { class: 'stop-rail', role: 'group', 'aria-label': 'Lesson progress' });
      renderRail();
      lockNoticeEl = h('p', { class: 'lock-notice', role: 'status', hidden: true });

      footerNextBtn = h('button', {
        class: 'btn-primary',
        type: 'button',
        'data-action': 'next-stop',
        onclick: () => {
          if (stopIdx + 1 < stops.length) {
            if (NAV.isTeacherMode()) NAV.markStopDone(lesson.id, stopIdx);
            goStop(stopIdx + 1);
          } else {
            NAV.markStopDone(lesson.id, stopIdx);
            NAV.markLessonDone(lesson.id);
            nav('#/home');
          }
        }
      }, stopIdx + 1 < stops.length ? 'Next →' : 'Finish lesson →');

      updateNavButtons();

      const body = buildStopBody(curStop.id);
      decorateTapWords(body);
      const direction = speakerBtn(() => hearStopAgain(), 'Hear the direction again');
      direction.setAttribute('data-action', 'hear-again');
      direction.classList.add('lesson-direction-speaker');

      root.append(
        h('header', { class: 'site-bar lesson-focus-bar lesson-head-card' },
          h('button', {
            class: 'lesson-exit', type: 'button', 'data-action': 'exit-lesson',
            'aria-label': 'Leave lesson', title: 'Leave lesson',
            onclick: () => {
              if (window.confirm('Leave lesson? We save your spot.')) {
                Snd.stop();
                nav('#/home');
              }
            }
          }, h('span', { 'aria-hidden': 'true' }, '×')),
          h('div', { class: 'lesson-focus-info' },
            h('p', { class: 'lesson-position', 'data-testid': 'lesson-position' }, NAV.getLessonPosition(lesson.id)),
            h('div', { class: 'lesson-focus-meta' },
              h('div', { class: 'sound-focus-chip' }, 'Sound focus: ' + NAV.soundLabel(scopeLesson).skill),
              topicLabel ? h('span', { class: 'topic-pill' }, topicLabel) : null),
            h('h1', { class: 'visually-hidden' }, lesson.title)
          ),
          railEl
        ),
        h('section', { class: 'page-wrap lesson-wrap' },
          lockNoticeEl,
          h('div', { class: 'lesson-direction' },
            direction,
            h('span', null, stopName(curStop))
          ),
          h('div', { class: 'card stop-card' }, body),
          h('div', { class: 'stop-footer lesson-footer' },
            h('div', { class: 'lesson-action-slot' }),
            footerNextBtn)
        )
      );
    }

    draw();
  }

  window.ASR_LESSON_ENGINE = { renderLesson, findUnitLesson, taughtWords, artFrame };
})();
