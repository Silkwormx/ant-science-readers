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
    const cls = 'art-frame' + (o.wow ? ' is-wow' : ' is-bright');
    const badges = [];
    if (o.wow) badges.push(h('span', { class: 'art-badge is-wow' }, 'Science Dive'));
    if (!imgSrc) {
      return h('figure', { class: cls + ' is-placeholder' },
        badges.length ? h('div', { class: 'art-badges' }, badges) : null,
        h('div', { class: 'art-placeholder-body' },
          h('span', { class: 'art-placeholder-kicker' }, 'Art placeholder'),
          h('p', { class: 'art-placeholder-prompt' }, o.label || promptText || 'Image coming soon.')
        ),
        o.caption ? h('figcaption', { class: 'art-caption' }, o.caption) : null
      );
    }
    return h('figure', { class: cls },
      badges.length ? h('div', { class: 'art-badges' }, badges) : null,
      h('img', { src: imgSrc, alt: promptText || '' }),
      o.caption ? h('figcaption', { class: 'art-caption' }, o.caption) : null
    );
  }

  function renderHeartWord(hw) {
    const w = hw.word || '';
    const [s, e] = Array.isArray(hw.tricky) ? hw.tricky : [0, w.length];
    const parts = [];
    if (s > 0) parts.push(h('span', { class: 'hw-reg' }, w.slice(0, s)));
    parts.push(h('span', { class: 'hw-tricky', title: 'Tricky part' }, w.slice(s, e)));
    if (e < w.length) parts.push(h('span', { class: 'hw-reg' }, w.slice(e)));
    return h('button', {
      class: 'hw-chip',
      type: 'button',
      onclick: () => say(wordAudio(w))
    },
      h('span', { class: 'hw-word' }, parts),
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

  function renderLesson(root, lessonCode, initialStop, nav) {
    const scopeLesson = NAV.getScopeLesson(lessonCode);
    if (!scopeLesson) { nav('#/units'); return; }

    /* Student Mode enforcement: redirect if lesson is locked */
    if (!NAV.isLessonUnlocked(scopeLesson.id)) {
      root.innerHTML = '';
      root.append(
        NAV.renderTopBar('units', nav),
        h('section', { class: 'page-wrap' },
          h('div', { class: 'card lock-card' },
            h('span', { class: 'kicker' }, 'Unit ' + scopeLesson.unit + ' · Lesson ' + scopeLesson.id),
            h('h1', { class: 'page-title' }, 'Complete the previous lesson first'),
            h('p', { class: 'muted' }, 'In Student Mode, lessons unlock in order so each phonics skill builds on the last. Switch on Teacher Mode in the top bar to open any lesson directly.'),
            h('div', { class: 'btn-row' },
              h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/unit/' + scopeLesson.unit) }, 'Back to Unit ' + scopeLesson.unit),
              h('button', { class: 'btn-secondary', type: 'button', onclick: () => { NAV.setTeacherMode(true); nav('#/lesson/' + scopeLesson.id); } }, 'Turn on Teacher Mode')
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
            h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/unit/' + scopeLesson.unit) }, icon('back'), 'Unit ' + scopeLesson.unit),
            h('span', { class: 'where-crumb' }, 'Unit ' + scopeLesson.unit + ' · Lesson ' + scopeLesson.id)
          ),
          h('div', { class: 'card placeholder-lesson-card' },
            h('div', { class: 'card-meta-row' },
              h('span', { class: 'kicker' }, 'Unit ' + scopeLesson.unit + ': ' + (u ? u.name : '')),
              topic ? h('span', { class: 'topic-pill' }, topic.name) : null,
              scopeLesson.titleDraft ? h('span', { class: 'title-draft' }, 'title draft') : null,
              h('span', { class: 'art-badge is-draft' }, 'Content coming from Ant Colony')
            ),
            h('h1', { class: 'page-title' }, 'Lesson ' + scopeLesson.id + ': ' + (scopeLesson.title || scopeLesson.skill)),
            scopeLesson.blurb ? h('p', { class: 'lead-copy' }, scopeLesson.blurb) : null,
            h('p', { class: 'muted' }, 'Full 10-stop lesson content for Unit ' + scopeLesson.unit + ' is coming from Ant Colony. You can practice this unit’s spelling patterns right now in the 4 Spelling Games.'),
            h('div', { class: 'btn-row' },
              h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/games/soundbox/' + scopeLesson.unit) }, 'Sound Box Fix (Unit ' + scopeLesson.unit + ')'),
              h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/detective/' + scopeLesson.unit) }, 'Spelling Detective (Unit ' + scopeLesson.unit + ')'),
              h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/' + scopeLesson.unit) }, 'Back to Unit ' + scopeLesson.unit)
            )
          )
        )
      );
      return;
    }

    const { unitData, lesson } = hit;
    const stops = lesson.stops || [];
    const totalMin = stops.reduce((s, x) => s + (Number(x.minutes) || 0), 0);
    const topicObj = NAV.getTopicForLesson(lesson.id);
    const artCfg = (topicObj && topicObj.lessonArt && topicObj.lessonArt[lesson.id]) || { hook: null, passage: null, wow: null };
    const artLabel = (topicObj ? topicObj.name + ' · ' : '') + lesson.title;
    const topicLabel = topicObj ? topicObj.name : (lesson.topic || '');
    const wordMap = buildWordMapIndex(lesson);
    const audioPrefix = 'audio/u' + lesson.unit + '_' + lesson.lesson;

    let stopIdx = Math.max(0, Math.min(stops.length - 1, Number(initialStop) || 0));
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
          lockNoticeEl.textContent = 'Finish Stop ' + (stopIdx + 1) + ' first, or switch on Teacher Mode to jump to any stop.';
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
      const doneSet = NAV.getStopProgress(lesson.id);
      stops.forEach((st, i) => {
        const isDone = doneSet.has(i);
        const isCur = i === stopIdx;
        const unlocked = NAV.isStopUnlocked(lesson.id, i);
        const btn = h('button', {
          class: 'stop-pill' + (isCur ? ' is-current' : '') + (isDone ? ' is-done' : '') + (!unlocked ? ' is-locked' : ''),
          type: 'button',
          'data-stop': String(i),
          'aria-current': isCur ? 'step' : null,
          'aria-label': 'Stop ' + (i + 1) + ': ' + st.name + (isDone ? ' (done)' : (!unlocked ? ' (locked)' : '')),
          onclick: () => goStop(i)
        },
          h('span', { class: 'stop-num' }, isDone ? '✓' : String(i + 1)),
          h('span', { class: 'stop-name' }, st.name)
        );
        railEl.append(btn);
      });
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
        const beatBar = h('div', { class: 'beat-tabs', role: 'tablist' },
          [1, 2, 3].map((n) => h('button', {
            class: 'beat-tab' + (beat === n ? ' is-active' : ''),
            type: 'button',
            onclick: () => { beat = n; drawBeat(); }
          }, 'Beat ' + n + ': ' + (n === 1 ? 'I do' : n === 2 ? 'We do' : 'You do')))
        );
        box.append(beatBar);

        if (beat === 1) {
          box.append(
            artFrame(artCfg.hook, hookArt ? hookArt.prompt : '', { label: artLabel }),
            h('div', { class: 'hook-block' },
              h('p', { class: 'hook-question' }, lesson.hook || ''),
              speakerBtn(() => say(audioPrefix + '_hook.mp3'), 'Hear the hook', 'Hear the hook')
            ),
            h('div', { class: 'rule-card' },
              h('div', { class: 'rule-pill' }, t.rule_pill || lesson.skill),
              h('p', { class: 'rule-text' }, t.rule || ''),
              h('p', { class: 'rule-why' }, h('strong', null, 'Why: '), t.why || ''),
              t.mouth_cue ? h('p', { class: 'rule-cue' }, h('strong', null, 'Mouth cue: '), t.mouth_cue) : null,
              t.keyword ? h('div', { class: 'keyword-row' },
                h('span', { class: 'muted small' }, 'Keyword:'),
                h('button', { class: 'word-chip', type: 'button', onclick: () => say(wordAudio(t.keyword)) }, t.keyword)
              ) : null
            ),
            h('div', { class: 'ido-lines' },
              (b1.lines || []).map((line) => h('p', { class: 'ido-line' }, line))
            ),
            h('div', { class: 'btn-row' },
              h('button', { class: 'btn-primary', type: 'button', onclick: () => { beat = 2; drawBeat(); } }, 'Continue to Beat 2: We do →')
            )
          );
          return;
        }

        if (beat === 2) {
          const items = b2.items || [];
          const doneB2 = b2Idx >= items.length;
          if (doneB2) {
            box.append(
              h('div', { class: 'done-banner' }, 'Beat 2 complete — ready for the 3-word You do check.'),
              h('div', { class: 'btn-row' },
                h('button', { class: 'btn-primary', type: 'button', onclick: () => { beat = 3; drawBeat(); } }, 'Continue to Beat 3: You do →')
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
            h('p', { class: 'muted small' }, 'Item ' + (b2Idx + 1) + ' of ' + items.length),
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
                ? 'Checkpoint complete (' + (items.length - b3Misses) + '/' + items.length + '). Replay Beat 1 once before moving on.'
                : 'Today’s Mission complete (' + (items.length - b3Misses) + '/' + items.length + '). Ready for Stop 2.'
            ),
            b3Misses >= 2 ? h('div', { class: 'btn-row' },
              h('button', { class: 'btn-secondary', type: 'button', onclick: () => { beat = 1; b3Idx = 0; b3Misses = 0; drawBeat(); } }, 'Replay Beat 1')
            ) : null
          );
          return;
        }
        const it = items[b3Idx];
        const status = h('p', { class: 'status-line', role: 'status' }, b3.prompt || 'Tap the word you hear.');
        box.append(
          h('p', { class: 'muted small' }, 'Check ' + (b3Idx + 1) + ' of ' + items.length),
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
                  status.textContent = 'My turn: listen again for ' + it.answer + '. Your turn.';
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
          box.append(h('div', { class: 'done-banner' }, 'Hear and Tap complete. Ready for Stop 3: Picture Match.'));
          return;
        }
        const it = queue[idx];
        const status = h('p', { class: 'status-line', role: 'status' }, 'Hear the word, then tap the matching written word.');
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
                  status.textContent = 'My turn. Your turn. Again later — listen for "' + it.word + '".';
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
          box.append(h('div', { class: 'done-banner' }, 'Picture Match complete. Ready for Stop 4: Sort.'));
          return;
        }
        const it = items[idx];
        const others = items.filter((x) => x.word !== it.word).slice(0, 2).map((x) => x.word);
        const choices = shuffle([it.word].concat(others));
        const photo = MATCH_PHOTOS[norm(it.word)] || null;
        const status = h('p', { class: 'status-line', role: 'status' }, 'Match the written word to the photo, then read it aloud.');

        box.append(
          h('p', { class: 'muted small' }, 'Match ' + (idx + 1) + ' of ' + items.length),
          artFrame(photo, it.image || it.word),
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
          box.append(h('div', { class: 'done-banner' }, 'Sort complete. Ready for Stop 5: Build a Word.'));
          return;
        }
        const it = items[idx];
        const remaining = items.length - idx;
        const status = h('p', { class: 'status-line', role: 'status' }, 'Tap the bin that matches this word.');
        box.append(
          h('p', { class: 'muted small' }, 'Word ' + (idx + 1) + ' of ' + items.length),
          remaining === 3 ? h('div', { class: 'checkpoint-note' }, 'Checkpoint: say the rule aloud before sorting the last 3 words — "' + ((lesson.teaching && lesson.teaching.rule_pill) || lesson.skill) + '"') : null,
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
                  status.textContent = 'Check the spelling pattern in "' + it.word + '" and try again.';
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
          box.append(h('div', { class: 'done-banner' }, 'Build a Word complete. Ready for Stop 6: Change One Sound.'));
          return;
        }
        const it = items[idx];
        const knownElsewhere = !wordMap[norm(it.word)] && (unitData.lessons || [])
          .flatMap((other) => other.word_list || []).find((w) => norm(w.word) === norm(it.word) && w.map);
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
          isDictationCheck ? 'Dictation check: hear the word and spell it with no model.' : 'Hear the word and tap tiles to build it sound by sound.'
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
          h('p', { class: 'muted small' }, 'Word ' + (idx + 1) + ' of ' + items.length + (isDictationCheck ? ' · Dictation check' : '')),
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
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => { slots[active] = ''; renderBoxes(null); } }, 'Clear box')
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
          box.append(h('div', { class: 'done-banner' }, 'Change One Sound complete. Ready for Stop 7: Read and Choose.'));
          return;
        }
        const ch = chains[cIdx];
        const steps = ch.steps || [];
        const changes = ch.changes || [];
        const curWord = steps[sIdx];
        const prevChange = sIdx > 0 ? changes[sIdx - 1] : 'Start word';

        box.append(
          h('p', { class: 'muted small' }, 'Chain ' + (cIdx + 1) + ' of ' + chains.length + ' · Step ' + (sIdx + 1) + ' of ' + steps.length),
          h('div', { class: 'chain-strip' },
            steps.map((w, i) => h('button', {
              class: 'chain-step' + (i === sIdx ? ' is-current' : '') + (i < sIdx ? ' is-done' : ''),
              type: 'button',
              onclick: () => say(wordAudio(w))
            }, w))
          ),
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
            }, sIdx + 1 < steps.length ? 'Next sound change →' : (cIdx + 1 < chains.length ? 'Next word chain →' : 'Finish Word Chains'))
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
          box.append(h('div', { class: 'done-banner' }, 'Read and Choose complete. Ready for Stop 8: Passage.'));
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
    function buildStopPassage() {
      const p = lesson.passage || {};
      const passArt = (lesson.art || []).find((a) => a.kind === 'bright' && /passage/i.test(a.use || '')) || (lesson.art || [])[1];
      const wowArt = (lesson.art || []).find((a) => a.kind === 'wow');
      const helper = h('div', { class: 'word-help-bar', role: 'status' }, 'Tap any word in the passage to hear it and see its sound boxes.');

      function renderParagraph(text) {
        const parts = text.split(/(\s+)/);
        return h('p', { class: 'passage-para' },
          parts.map((part) => {
            if (/^\s+$/.test(part)) return part;
            const nw = norm(part);
            if (!nw) return part;
            return h('button', {
              class: 'passage-word',
              type: 'button',
              onclick: () => {
                const map = wordMap[nw];
                helper.textContent = map
                  ? part.replace(/[^A-Za-z']/g, '') + ' → ' + map.join(' · ')
                  : 'Listening to "' + part.replace(/[^A-Za-z']/g, '') + '"';
                say(wordAudio(nw));
              }
            }, part);
          })
        );
      }

      const box = h('div', { class: 'stop-body' },
        (lesson.heart_words_new && lesson.heart_words_new.length) ? h('div', { class: 'heart-box' },
          h('div', { class: 'heart-box-head' },
            h('span', { class: 'kicker' }, 'Words to know by sight'),
            h('span', { class: 'muted small' }, 'Tricky part underlined — tap to hear')
          ),
          h('div', { class: 'hw-grid' }, lesson.heart_words_new.map(renderHeartWord))
        ) : null,

        artFrame(artCfg.passage, passArt ? passArt.prompt : '', { label: artLabel }),

        h('article', { class: 'passage-card' },
          h('div', { class: 'passage-head' },
            h('div', null,
              h('h2', { class: 'passage-title' }, p.title || lesson.title),
            ),
            speakerBtn(() => say(audioPrefix + '_passage.mp3'), 'Read passage aloud', 'Read along')
          ),
          (p.paragraphs || []).map(renderParagraph),
          helper
        ),

        /* One glowing dark science-dive WOW moment per lesson, right after the passage */
        wowArt ? artFrame(artCfg.wow, wowArt.prompt, {
          wow: true,
          label: artLabel,
          caption: (p.facts && p.facts[0]) ? p.facts[0].text : null
        }) : null,

        (p.facts && p.facts.length) ? h('div', { class: 'facts-box' },
          h('span', { class: 'kicker' }, 'Verified science sources'),
          p.facts.map((f) => h('div', { class: 'fact-row' },
            h('p', { class: 'fact-text' }, f.text),
            f.source ? h('a', { class: 'source-link', href: f.source, target: '_blank', rel: 'noopener noreferrer' }, f.source_name || f.source) : null
          ))
        ) : null,

        h('div', { class: 'btn-row' },
          h('button', {
            class: 'btn-primary',
            type: 'button',
            'data-action': 'finish-passage',
            onclick: () => { completeStop(7); goStop(8); }
          }, 'I read the passage — Continue to Questions →')
        )
      );
      return box;
    }

    /* ---------------- STOP 9: QUESTIONS ---------------- */
    function buildStopQuestions() {
      const qs = lesson.questions || [];
      const revealed = new Set();
      const box = h('div', { class: 'stop-body' });

      function drawQs() {
        box.innerHTML = '';
        qs.forEach((q, i) => {
          const isOpen = revealed.has(i);
          box.append(h('div', { class: 'q-card' },
            h('p', { class: 'q-text' }, (i + 1) + '. ' + q.q),
            isOpen
              ? h('div', { class: 'q-answer' },
                  h('p', null, h('strong', null, 'Answer: '), q.a),
                  q.evidence ? h('p', { class: 'muted small' }, h('strong', null, 'Evidence: '), q.evidence) : null
                )
              : h('button', {
                  class: 'btn-secondary q-reveal',
                  type: 'button',
                  onclick: () => {
                    revealed.add(i);
                    if (revealed.size >= qs.length) completeStop(8);
                    drawQs();
                  }
                }, 'Check answer & evidence')
          ));
        });
        if (revealed.size >= qs.length) {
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
              h('span', { class: 'kicker' }, 'Lesson ' + lesson.id + ' complete'),
              h('h2', { class: 'sor-h2' }, lesson.title),
              dict.sentence ? h('div', { class: 'dict-sent-box' },
                h('span', { class: 'muted small' }, 'Dictation sentence:'),
                h('p', { class: 'sentence-card' }, dict.sentence),
                speakerBtn(() => say(audioPrefix + '_dict.mp3'), 'Hear dictation sentence', 'Hear sentence')
              ) : null,
              h('p', { class: 'muted' }, nextL ? 'Lesson ' + nextL.id + ' is now unlocked.' : 'Unit complete.'),
              h('div', { class: 'btn-row' },
                nextL ? h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + nextL.id) }, 'Next: Lesson ' + nextL.id + ' →') : null,
                h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/unit/' + lesson.unit) }, 'Back to Unit ' + lesson.unit),
                h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/soundbox/' + lesson.unit) }, 'Unit ' + lesson.unit + ' Spelling Games')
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
        const status = h('p', { class: 'status-line', role: 'status' }, 'Dictation check: hear the word and spell it.');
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
          h('p', { class: 'muted small' }, 'Dictation word ' + (wIdx + 1) + ' of ' + words.length),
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
      if (stopId === 'mission') return buildStopMission();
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

    function draw() {
      root.innerHTML = '';
      const curStop = stops[stopIdx] || { id: 'mission', name: 'Stop', minutes: 2 };
      railEl = h('nav', { class: 'stop-rail', 'aria-label': 'Lesson stops' });
      renderRail();
      lockNoticeEl = h('p', { class: 'lock-notice', role: 'status', hidden: true });

      const prevBtn = h('button', {
        class: 'btn-secondary',
        type: 'button',
        disabled: stopIdx === 0,
        onclick: () => goStop(stopIdx - 1)
      }, '← Previous Stop');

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
            nav('#/unit/' + lesson.unit);
          }
        }
      }, stopIdx + 1 < stops.length ? 'Next Stop →' : 'Finish & Return to Unit ' + lesson.unit);

      updateNavButtons();

      root.append(
        NAV.renderTopBar('units', nav),
        h('section', { class: 'page-wrap lesson-wrap' },
          h('div', { class: 'where-bar' },
            h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/unit/' + lesson.unit) }, icon('back'), 'Unit ' + lesson.unit + ': ' + unitData.name),
            h('span', { class: 'where-crumb' }, 'Lesson ' + lesson.id + ' · Stop ' + (stopIdx + 1) + ' of ' + stops.length + ' · ~' + totalMin + ' min')
          ),
          h('div', { class: 'lesson-head-card' },
            h('div', { class: 'card-meta-row' },
              h('span', { class: 'kicker' }, 'Unit ' + lesson.unit + ' · ' + lesson.skill),
              topicLabel ? h('span', { class: 'topic-pill' }, topicLabel) : null,
            ),
            h('h1', { class: 'page-title' }, lesson.title),
            railEl,
            lockNoticeEl
          ),
          h('div', { class: 'card stop-card' },
            h('div', { class: 'stop-card-head' },
              h('span', { class: 'kicker' }, 'Stop ' + (stopIdx + 1) + ' of ' + stops.length + ' · ~' + curStop.minutes + ' min'),
              h('h2', { class: 'stop-title' }, curStop.name)
            ),
            buildStopBody(curStop.id)
          ),
          h('div', { class: 'stop-footer' }, prevBtn, footerNextBtn)
        )
      );
    }

    draw();
  }

  window.ASR_LESSON_ENGINE = { renderLesson, findUnitLesson };
})();
