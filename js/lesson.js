/* 6-step Unit 1 Science Reading Lesson engine with live WordBoundary highlighting & Code Lab links. */
(function () {
  'use strict';
  const { CFG, h, $$, icon, S, save, recordActivity, activityStars, Snd, speakerBtn } = window.ASR;
  const DATA = window.ASR_DATA;

  const STEP_NAMES = ['Opener', 'Word Lab', 'Read', 'Fluency', 'Check', 'Try It'];

  /* Render passage paragraphs into interactive word spans aligned with edge-tts WordBoundary timings. */
  function buildPassageDOM(lesson, vocabMap, onVocabTap) {
    const timings = (window.ASR_TIMINGS && window.ASR_TIMINGS[lesson.id]) || [];
    const wordSpans = [];
    let tIdx = 0;

    function norm(s) { return s.toLowerCase().replace(/[^a-z0-9]/g, ''); }

    const container = h('div', { class: 'passage-body' });
    lesson.passage.forEach((para) => {
      const pEl = h('p', { class: 'passage-p' });
      const tokens = para.split(/(\s+)/);
      tokens.forEach((tok) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) { pEl.append(document.createTextNode(tok)); return; }
        const n = norm(tok);
        let matched = null;
        // Look ahead up to 4 entries in timings to stay locked in sync even across hyphenated/numbered tokens
        for (let look = 0; look < 5 && tIdx + look < timings.length; look++) {
          const tn = norm(timings[tIdx + look][0]);
          if (tn && (tn === n || n.startsWith(tn) || tn.startsWith(n))) {
            matched = timings[tIdx + look];
            tIdx = tIdx + look + 1;
            break;
          }
        }
        const vocabHit = vocabMap[n] || vocabMap[n.replace(/s$/, '')] || vocabMap[n.replace(/es$/, '')];
        const span = h('span', {
          class: 'rw' + (vocabHit ? ' vocab-hit' : ''),
          'data-start': matched ? matched[1] : '',
          'data-end': matched ? matched[2] : ''
        }, tok);
        if (vocabHit && onVocabTap) {
          span.setAttribute('role', 'button');
          span.setAttribute('tabindex', '0');
          span.addEventListener('click', () => onVocabTap(vocabHit));
        }
        if (matched) wordSpans.push({ el: span, start: matched[1], end: matched[2] });
        pEl.append(span);
      });
      container.append(pEl);
    });
    return { container, wordSpans };
  }

  function renderLesson(root, lessonId, initialStep, nav) {
    const lesson = DATA.unit1.lessons.find((l) => l.id === lessonId);
    if (!lesson) { nav('#/'); return; }

    let step = Math.max(0, Math.min(5, initialStep || 0));
    const vocabMap = {};
    lesson.wordLab.forEach((w) => {
      vocabMap[w.word.toLowerCase()] = w;
      if (w.word === 'antenna') vocabMap['antennae'] = w;
      if (w.word === 'collision') vocabMap['collisions'] = w;
      if (w.word === 'pheromone') vocabMap['pheromones'] = w;
      if (w.word === 'antibiotic') vocabMap['antibiotics'] = w;
      if (w.word === 'forager') vocabMap['foragers'] = w;
      if (w.word === 'encounter') vocabMap['encounters'] = w;
      if (w.word === 'mandible') vocabMap['mandibles'] = w;
    });

    function goStep(n) {
      Snd.stop();
      step = n;
      window.scrollTo({ top: 0, behavior: 'instant' });
      render();
    }

    function shell(bodyEl) {
      root.innerHTML = '';
      const stepper = h('nav', { class: 'stepper', 'aria-label': 'Lesson steps' },
        STEP_NAMES.map((name, i) => h('button', {
          class: 'step-pill' + (i === step ? ' active' : i < step ? ' done' : ''),
          type: 'button',
          onclick: () => goStep(i)
        }, (i + 1) + '. ' + name))
      );
      root.append(
        h('div', { class: 'lesson-wrap' },
          h('div', { class: 'top-row' },
            h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Unit 1'),
            h('span', { class: 'step-counter' }, 'Lesson ' + lesson.num + ' of 5 · ' + lesson.discipline)
          ),
          stepper,
          bodyEl
        )
      );
    }

    /* ----- STEP 1: Cinematic Opener ----- */
    function renderOpener() {
      const dive = DATA.unit1.diveWarmup;
      const flags = h('div', { class: 'pattern-bar' },
        h('span', { class: 'pattern-title' }, 'Key decoding patterns in this lesson:'),
        h('div', { class: 'pattern-chips' },
          lesson.patternFlags.map((pf) => h('button', {
            class: 'pattern-chip', type: 'button',
            onclick: () => nav('#/codelab/' + pf.labId)
          },
            h('strong', null, pf.label),
            h('span', { class: 'muted small' }, pf.examples + ' → Code Lab')
          ))
        )
      );

      let diveCard = null;
      if (lesson.hasDiveWarmup) {
        diveCard = h('details', { class: 'dive-warmup' },
          h('summary', null, dive.title + ' (optional 1-min visual warm-up)'),
          h('div', { class: 'dive-warmup-body' },
            h('p', { class: 'body-copy' }, dive.summary),
            h('div', { class: 'btn-row' },
              speakerBtn(() => Snd.play(dive.audio, { manual: true }), 'Hear scent trail warm-up', 'Hear warm-up')
            ),
            h('div', { class: 'dive-strip' },
              dive.images.map((im) => h('figure', { class: 'dive-fig' },
                h('img', { src: im.src, alt: im.caption, loading: 'lazy' }),
                h('figcaption', null, im.caption)
              ))
            )
          )
        );
      }

      const view = h('section', { class: 'panel opener-panel' },
        h('div', { class: 'hero-frame ken-burns' },
          h('img', { src: lesson.heroImg, alt: lesson.heroAlt }),
          h('div', { class: 'hero-scrim' }),
          h('div', { class: 'hero-caption' },
            h('span', { class: 'disc-tag' }, lesson.discipline),
            h('h1', { class: 'lesson-title' }, lesson.title),
            h('p', { class: 'hook-line' }, lesson.hook)
          )
        ),
        h('div', { class: 'opener-actions' },
          speakerBtn(() => Snd.play(lesson.hookAudio, { manual: true }), 'Hear opening hook', 'Hear hook'),
          h('button', { class: 'btn-primary', type: 'button', onclick: () => goStep(1) }, 'Open Word Lab')
        ),
        flags,
        diveCard
      );
      shell(view);
    }

    /* ----- STEP 2: Word Lab (syllables & morphemes) ----- */
    function renderWordLab() {
      const cards = h('div', { class: 'wordlab-list' },
        lesson.wordLab.map((w) => {
          const partBtns = h('div', { class: 'syll-row' },
            w.parts.map((part, pi) => h('button', {
              class: 'syll-tile', type: 'button',
              'aria-label': 'Hear syllable ' + part,
              onclick: (ev) => {
                const b = ev.currentTarget;
                b.classList.add('lit');
                Snd.play('audio/wl_' + w.id + '_p' + pi + '.mp3', { manual: true })
                  .finally(() => b.classList.remove('lit'));
              }
            }, part))
          );

          return h('article', { class: 'word-card' },
            h('div', { class: 'word-card-head' },
              h('div', null,
                h('h3', { class: 'word-head' }, w.word),
                h('div', { class: 'word-dots' }, w.parts.join(' · '))
              ),
              h('div', { class: 'word-audio-btns' },
                speakerBtn(() => Snd.play('audio/wl_' + w.id + '.mp3', { manual: true }), 'Hear ' + w.word, 'Whole word'),
                speakerBtn(() => Snd.play('audio/wl_' + w.id + '_def.mp3', { manual: true }), 'Hear meaning of ' + w.word, 'Meaning')
              )
            ),
            partBtns,
            h('p', { class: 'word-meaning' }, w.meaning),
            h('p', { class: 'word-example muted small' }, 'In context: “' + w.example + '”')
          );
        })
      );

      shell(h('section', { class: 'panel' },
        h('h2', { class: 'section-title' }, 'Word Lab'),
        h('p', { class: 'body-copy' }, 'Tap each syllable tile to hear the parts, then tap Whole word. Breaking long science words into chunks makes the reading much smoother.'),
        cards,
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => goStep(0) }, 'Back'),
          h('button', { class: 'btn-primary', type: 'button', onclick: () => goStep(2) }, 'Read the Science')
        )
      ));
    }

    /* ----- STEP 3: Read the Science (with live word highlighting + inline vocab popover) ----- */
    function renderRead(isFluency) {
      let playing = false;
      let rate = isFluency ? 0.85 : 1.0;
      const popover = h('div', { class: 'vocab-pop hidden', role: 'status' });

      function showVocab(w) {
        popover.innerHTML = '';
        popover.classList.remove('hidden');
        popover.append(
          h('div', { class: 'vocab-pop-head' },
            h('strong', null, w.word + '  (' + w.parts.join(' · ') + ')'),
            h('button', { class: 'btn-icon', type: 'button', 'aria-label': 'Close definition', onclick: () => popover.classList.add('hidden') }, icon('close'))
          ),
          h('p', { class: 'small' }, w.meaning),
          speakerBtn(() => Snd.play('audio/wl_' + w.id + '.mp3', { manual: true }), 'Hear ' + w.word, 'Hear word')
        );
      }

      const { container, wordSpans } = buildPassageDOM(lesson, vocabMap, showVocab);
      const playLabel = h('span', null, isFluency ? 'Read along with highlight' : 'Listen & Follow');
      const playBtn = h('button', { class: 'btn-primary read-play-btn', type: 'button' }, icon('play'), playLabel);

      function clearHighlight() {
        wordSpans.forEach((w) => w.el.classList.remove('active-word'));
      }

      playBtn.addEventListener('click', () => {
        if (playing) {
          Snd.stop();
          playing = false;
          clearHighlight();
          playLabel.textContent = isFluency ? 'Read along with highlight' : 'Listen & Follow';
          return;
        }
        playing = true;
        playLabel.textContent = 'Stop audio';
        Snd.play(lesson.passageAudio, {
          manual: true,
          rate,
          onTime: (t) => {
            let active = null;
            for (let i = 0; i < wordSpans.length; i++) {
              const w = wordSpans[i];
              if (t >= w.start - 0.04 && t <= w.end + 0.08) { active = w; break; }
            }
            wordSpans.forEach((w) => w.el.classList.toggle('active-word', w === active));
          }
        }).finally(() => {
          playing = false;
          clearHighlight();
          playLabel.textContent = isFluency ? 'Read along with highlight' : 'Listen & Follow';
        });
      });

      let speedToggle = null;
      let fluencyTracker = null;
      if (isFluency) {
        const bSlow = h('button', { class: 'pill-btn active', type: 'button' }, '0.85x Steady');
        const bNorm = h('button', { class: 'pill-btn', type: 'button' }, '1.0x Normal');
        bSlow.onclick = () => { rate = 0.85; bSlow.classList.add('active'); bNorm.classList.remove('active'); };
        bNorm.onclick = () => { rate = 1.0; bNorm.classList.add('active'); bSlow.classList.remove('active'); };
        speedToggle = h('div', { class: 'speed-toggle' }, bSlow, bNorm);

        const st = S();
        const count = st.reads[lesson.id] || 0;
        const countEl = h('span', { class: 'read-count' }, 'Completed re-reads: ' + count);
        const markBtn = h('button', {
          class: 'btn-secondary', type: 'button',
          onclick: () => {
            st.reads[lesson.id] = (st.reads[lesson.id] || 0) + 1;
            save();
            countEl.textContent = 'Completed re-reads: ' + st.reads[lesson.id];
            markBtn.textContent = 'Logged! Read again or take the Check';
          }
        }, 'Log a smooth read-aloud');
        fluencyTracker = h('div', { class: 'fluency-box' }, countEl, markBtn);
      }

      const secFig = !isFluency ? h('figure', { class: 'inline-fig' },
        h('img', { src: lesson.secondaryImg, alt: lesson.secondaryCaption, loading: 'lazy' }),
        h('figcaption', null, lesson.secondaryCaption)
      ) : null;

      shell(h('section', { class: 'panel' },
        h('h2', { class: 'section-title' }, isFluency ? 'Fluency Re-Read' : lesson.title),
        h('p', { class: 'muted small' },
          isFluency
            ? 'Read the passage a second time aloud. Try matching the steady audio pace first, then read on your own without audio.'
            : 'Tap Listen & Follow to hear each word highlighted in real time. Tap any cyan-underlined word for a quick definition.'
        ),
        h('div', { class: 'read-controls' }, playBtn, speedToggle),
        popover,
        container,
        secFig,
        fluencyTracker,
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => goStep(isFluency ? 2 : 1) }, 'Back'),
          h('button', { class: 'btn-primary', type: 'button', onclick: () => goStep(isFluency ? 4 : 3) }, isFluency ? 'Take Comprehension Check' : 'Practice Fluency Re-Read')
        )
      ));
    }

    /* ----- STEP 5: Comprehension Check ----- */
    function renderCheck() {
      let qi = 0;
      let score = 0;
      const wrap = h('section', { class: 'panel' });

      function drawQ() {
        wrap.innerHTML = '';
        const q = lesson.questions[qi];
        let locked = false;
        const fb = h('div', { class: 'feedback-box hidden' });
        const nextBtn = h('button', {
          class: 'btn-primary hidden', type: 'button',
          onclick: () => {
            qi++;
            if (qi < lesson.questions.length) drawQ();
            else finishCheck();
          }
        }, qi + 1 < lesson.questions.length ? 'Next question' : 'See results');

        const opts = h('div', { class: 'choice-stack' },
          q.choices.map((ch, ci) => h('button', {
            class: 'choice-btn', type: 'button',
            onclick: (ev) => {
              if (locked) return;
              locked = true;
              const btn = ev.currentTarget;
              const allBtns = $$('.choice-btn', opts);
              if (ci === q.answer) {
                score++;
                btn.classList.add('correct');
                fb.className = 'feedback-box ok';
                fb.textContent = 'Correct. ' + q.explain;
              } else {
                btn.classList.add('wrong');
                allBtns[q.answer].classList.add('correct');
                fb.className = 'feedback-box err';
                fb.textContent = 'Not quite. ' + q.explain;
              }
              fb.classList.remove('hidden');
              nextBtn.classList.remove('hidden');
            }
          }, ch))
        );

        wrap.append(
          h('div', { class: 'drill-head' },
            h('span', { class: 'disc-tag' }, q.type),
            h('span', { class: 'muted small' }, 'Question ' + (qi + 1) + ' of ' + lesson.questions.length)
          ),
          h('h2', { class: 'quiz-q' }, q.q),
          opts,
          fb,
          h('div', { class: 'btn-row' }, nextBtn)
        );
      }

      function finishCheck() {
        const total = lesson.questions.length;
        const stars = score === total ? 3 : score >= total - 1 ? 2 : 1;
        recordActivity('lesson_' + lesson.id, stars);
        const st = S();
        st.lessons[lesson.id] = { best: Math.max(score, (st.lessons[lesson.id] && st.lessons[lesson.id].best) || 0), last: score, total, stars };
        save();
        goStep(5);
      }

      drawQ();
      shell(wrap);
    }

    /* ----- STEP 6: Try the Live Simulation + Citations ----- */
    function renderTryIt() {
      const st = S();
      const rec = st.lessons[lesson.id] || { last: null, total: lesson.questions.length, stars: activityStars('lesson_' + lesson.id) };
      const stars = rec.stars || 0;
      const starRow = h('div', { class: 'star-row', 'aria-label': stars + ' out of 3 stars' },
        [1, 2, 3].map((n) => icon(n <= stars ? 'star' : 'starOutline', n <= stars ? 'star-lit' : 'star-dim'))
      );

      const nextLesson = DATA.unit1.lessons.find((l) => l.num === lesson.num + 1);
      const cites = lesson.sources.map((sid) => DATA.sources[sid]).filter(Boolean);

      shell(h('section', { class: 'panel' },
        h('div', { class: 'complete-head' },
          starRow,
          h('h2', { class: 'section-title' }, 'Lesson ' + lesson.num + ' complete'),
          rec.last != null
            ? h('p', { class: 'lead' }, 'Check score: ' + rec.last + ' of ' + rec.total + ' correct.')
            : h('p', { class: 'lead' }, 'Explore the live interactive simulation for this episode.')
        ),
        h('div', { class: 'sim-card' },
          h('div', null,
            h('span', { class: 'disc-tag' }, 'Interactive simulation'),
            h('h3', null, 'Try “' + lesson.title + '” live'),
            h('p', { class: 'muted small' }, 'Open your interactive ant-colony page to experiment with the rules from this lesson.')
          ),
          h('a', {
            class: 'btn-primary sim-link',
            href: CFG.SIM_PAGE_URL,
            target: '_blank',
            rel: 'noopener noreferrer'
          }, 'Open live simulation', icon('external'))
        ),
        h('div', { class: 'cite-box' },
          h('h3', null, 'Published science behind this lesson'),
          h('ul', { class: 'cite-list' },
            cites.map((c) => h('li', null,
              h('div', { class: 'cite-text' }, c.cite),
              h('div', { class: 'muted small' }, c.finding)
            ))
          )
        ),
        h('div', { class: 'btn-row' },
          nextLesson
            ? h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + nextLesson.id) }, 'Next: Lesson ' + nextLesson.num)
            : h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/') }, 'Finish Unit 1'),
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => goStep(4) }, 'Retake Check'),
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, 'Home')
        )
      ));
    }

    function render() {
      if (step === 0) renderOpener();
      else if (step === 1) renderWordLab();
      else if (step === 2) renderRead(false);
      else if (step === 3) renderRead(true);
      else if (step === 4) renderCheck();
      else renderTryIt();
    }

    render();
  }

  window.ASR_LESSON = { renderLesson };
})();
