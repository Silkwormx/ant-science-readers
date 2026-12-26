/* Code Lab: Fast 3–5 minute explicit, systematic, cumulative mini-lessons using real ant science words. */
(function () {
  'use strict';
  const { h, icon, S, save, recordActivity, isDone, Snd, speakerBtn } = window.ASR;
  const DATA = window.ASR_DATA;

  function renderCodeLabHub(root, nav) {
    root.innerHTML = '';
    const pl = S().placement || {};
    const recSet = new Set(pl.recommended || []);

    const grid = h('div', { class: 'lab-grid' });
    DATA.codeLab.forEach((lab) => {
      const done = isDone('codelab_' + lab.id);
      const isRec = recSet.has(lab.id);
      const isComplete = lab.status === 'complete';
      const card = h('button', {
        class: 'lab-card' + (isRec ? ' recommended' : '') + (isComplete ? '' : ' stub'),
        type: 'button',
        onclick: () => nav('#/codelab/' + lab.id)
      },
        h('div', { class: 'lab-card-top' },
          h('span', { class: 'lab-num' }, 'Lab ' + lab.order),
          done ? h('span', { class: 'badge-solid' }, icon('check'), 'Done')
            : isRec ? h('span', { class: 'badge-amber' }, 'Recommended')
            : !isComplete ? h('span', { class: 'badge-muted' }, 'Planned') : null
        ),
        h('h3', null, lab.title),
        h('p', { class: 'muted small' }, lab.summary),
        h('div', { class: 'lab-samples' }, lab.sampleWords.slice(0, 4).join(' · '))
      );
      grid.append(card);
    });

    root.append(
      h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home'),
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/soundcheck') }, 'Sound Check')
        ),
        h('h1', { class: 'page-title' }, 'Code Lab'),
        h('p', { class: 'lead' }, 'Explicit 3–5 minute decoding tune-ups built around real ant science vocabulary. Take them in order or jump straight to the pattern you need.'),
        grid
      )
    );
  }

  function renderCodeLabLesson(root, labId, nav) {
    const lab = DATA.codeLab.find((l) => l.id === labId);
    if (!lab) { nav('#/codelab'); return; }

    if (lab.status !== 'complete') {
      root.innerHTML = '';
      root.append(
        h('section', { class: 'panel' },
          h('div', { class: 'top-row' },
            h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/codelab') }, icon('back'), 'All Code Labs')
          ),
          h('span', { class: 'badge-muted' }, 'Planned in next build'),
          h('h1', { class: 'page-title' }, 'Lab ' + lab.order + ': ' + lab.title),
          h('p', { class: 'lead' }, lab.summary),
          h('div', { class: 'info-box' },
            h('h3', null, 'Target patterns'),
            h('ul', { class: 'clean-list' }, lab.patterns.map((p) => h('li', null, p))),
            h('h3', null, 'Sample science words'),
            h('p', { class: 'word-strip' }, lab.sampleWords.join('  ·  '))
          ),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/codelab/short_vowels') }, 'Try Short Vowels Lab'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/codelab') }, 'Back to Code Lab')
          )
        )
      );
      return;
    }

    const steps = lab.splitDrill
      ? ['Sound & Rule', 'Split the Word', 'Hear & Pick', 'Ant Sentences']
      : ['Sound & Rule', 'Hear & Pick', 'Build the Word', 'Ant Sentences'];
    let step = 0;

    function shell(bodyEl) {
      root.innerHTML = '';
      const bar = h('div', { class: 'stepper' },
        steps.map((label, i) => h('button', {
          class: 'step-pill' + (i === step ? ' active' : i < step ? ' done' : ''),
          type: 'button',
          onclick: () => { step = i; renderStep(); }
        }, (i + 1) + '. ' + label))
      );
      root.append(
        h('section', { class: 'panel' },
          h('div', { class: 'top-row' },
            h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/codelab') }, icon('back'), 'Code Lab'),
            h('span', { class: 'step-counter' }, 'Lab ' + lab.order + ' · ' + lab.title)
          ),
          bar,
          bodyEl
        )
      );
    }

    function renderStep() {
      Snd.stop();
      if (step === 0) renderRuleStep();
      else if (step === 1 && lab.splitDrill) renderSplitStep();
      else if (step === 1) renderHearPickStep(2);
      else if (step === 2 && lab.splitDrill) renderHearPickStep(3);
      else if (step === 2) renderBuildStep();
      else renderSentenceStep();
    }

    function renderRuleStep() {
      const cards = h('div', { class: 'demo-grid' },
        lab.demos.map((d) => h('button', {
          class: 'demo-card',
          type: 'button',
          onclick: () => Snd.play(d.audio, { manual: true })
        },
          h('div', { class: 'demo-symbol' }, d.symbol),
          h('div', { class: 'demo-word' }, d.word),
          h('p', { class: 'muted small' }, d.cue),
          h('span', { class: 'demo-hear' }, icon('speaker'), 'Hear sound')
        ))
      );
      shell(h('div', null,
        h('h2', { class: 'section-title' }, lab.ruleTitle),
        h('p', { class: 'body-copy' }, lab.ruleText),
        cards,
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn-primary', type: 'button', onclick: () => { step = 1; renderStep(); } }, 'Start practice')
        )
      ));
    }

    function renderSplitStep() {
      let i = 0;
      const wrap = h('div', null);
      function draw() {
        wrap.innerHTML = '';
        const item = lab.splitDrill[i];
        const fb = h('p', { class: 'feedback' }, '');
        const nextBtn = h('button', {
          class: 'btn-primary hidden', type: 'button',
          onclick: () => {
            i++;
            if (i < lab.splitDrill.length) draw();
            else { step = 2; renderStep(); }
          }
        }, i + 1 < lab.splitDrill.length ? 'Next word' : 'Continue to Hear & Pick');

        const grid = h('div', { class: 'choice-grid choice-grid-3' },
          item.choices.map((ch, ci) => h('button', {
            class: 'choice-btn choice-word', type: 'button',
            onclick: (ev) => {
              const btn = ev.currentTarget;
              if (ci === item.answer) {
                btn.classList.add('correct');
                fb.className = 'feedback ok';
                fb.textContent = item.rule;
                nextBtn.classList.remove('hidden');
              } else {
                btn.classList.add('wrong');
                fb.className = 'feedback err';
                fb.textContent = 'Check the vowels and consonants, then try another split.';
              }
            }
          }, ch))
        );

        wrap.append(
          h('div', { class: 'drill-head' },
            h('span', { class: 'muted small' }, 'Word ' + (i + 1) + ' of ' + lab.splitDrill.length),
            speakerBtn(() => Snd.play(item.audio, { manual: true }), 'Hear word', 'Hear word')
          ),
          h('div', { class: 'big-word' }, item.word),
          h('p', { class: 'muted' }, 'Pick the clean syllable break:'),
          grid, fb,
          h('div', { class: 'btn-row' }, nextBtn)
        );
        Snd.play(item.audio);
      }
      draw();
      shell(wrap);
    }

    function renderHearPickStep(nextStepIdx) {
      let i = 0;
      const list = lab.hearPick;
      const wrap = h('div', null);
      function draw() {
        wrap.innerHTML = '';
        const item = list[i];
        const fb = h('p', { class: 'feedback' }, '');
        const nextBtn = h('button', {
          class: 'btn-primary hidden', type: 'button',
          onclick: () => {
            i++;
            if (i < list.length) draw();
            else { step = nextStepIdx; renderStep(); }
          }
        }, i + 1 < list.length ? 'Next word' : 'Continue');

        const grid = h('div', { class: 'choice-grid choice-grid-3' },
          item.choices.map((ch) => h('button', {
            class: 'choice-btn choice-word', type: 'button',
            onclick: (ev) => {
              const btn = ev.currentTarget;
              if (ch === item.word) {
                btn.classList.add('correct');
                fb.className = 'feedback ok';
                fb.textContent = 'Matched: ' + item.word;
                nextBtn.classList.remove('hidden');
              } else {
                btn.classList.add('wrong');
                fb.className = 'feedback err';
                fb.textContent = 'Listen again to every sound and try once more.';
                Snd.play(item.audio, { manual: true });
              }
            }
          }, ch))
        );

        wrap.append(
          h('div', { class: 'drill-head' },
            h('span', { class: 'muted small' }, 'Word ' + (i + 1) + ' of ' + list.length)
          ),
          h('p', { class: 'body-copy' }, 'Listen and pick the word that matches the exact sounds.'),
          h('div', { class: 'audio-center' },
            speakerBtn(() => Snd.play(item.audio, { manual: true }), 'Hear word', 'Hear the word')
          ),
          grid, fb,
          h('div', { class: 'btn-row' }, nextBtn)
        );
        Snd.play(item.audio);
      }
      draw();
      shell(wrap);
    }

    function renderBuildStep() {
      let i = 0;
      const list = lab.buildWords;
      const wrap = h('div', null);
      function draw() {
        wrap.innerHTML = '';
        const item = list[i];
        let built = [];
        const slots = h('div', { class: 'build-slots' });
        const fb = h('p', { class: 'feedback' }, '');
        const nextBtn = h('button', {
          class: 'btn-primary hidden', type: 'button',
          onclick: () => {
            i++;
            if (i < list.length) draw();
            else { step = 3; renderStep(); }
          }
        }, i + 1 < list.length ? 'Next word' : 'Continue to Ant Sentences');

        function updateSlots() {
          slots.textContent = built.length ? built.join('') : 'Tap tiles below to spell';
          slots.classList.toggle('empty', built.length === 0);
          const candidate = built.join('');
          if (candidate === item.word) {
            fb.className = 'feedback ok';
            fb.textContent = 'Built: ' + item.word;
            nextBtn.classList.remove('hidden');
          } else if (candidate.length >= item.word.length) {
            fb.className = 'feedback err';
            fb.textContent = 'Not quite — tap Clear and check each sound.';
          } else {
            fb.textContent = '';
          }
        }

        const tiles = h('div', { class: 'tile-row' },
          item.tiles.map((t) => h('button', {
            class: 'tile-btn', type: 'button',
            onclick: () => { built.push(t); updateSlots(); }
          }, t))
        );

        wrap.append(
          h('div', { class: 'drill-head' },
            h('span', { class: 'muted small' }, 'Build ' + (i + 1) + ' of ' + list.length),
            speakerBtn(() => Snd.play(item.audio, { manual: true }), 'Hear word', 'Hear word')
          ),
          h('p', { class: 'muted' }, 'Clue: ' + item.hint),
          slots,
          tiles,
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-ghost', type: 'button', onclick: () => { built = []; updateSlots(); } }, 'Clear'),
            nextBtn
          ),
          fb
        );
        updateSlots();
        Snd.play(item.audio);
      }
      draw();
      shell(wrap);
    }

    function renderSentenceStep() {
      const cards = h('div', { class: 'sentence-list' },
        lab.sentences.map((s, idx) => h('div', { class: 'sentence-card' },
          h('span', { class: 'sent-num' }, String(idx + 1)),
          h('p', { class: 'sent-text' }, s.text),
          speakerBtn(() => Snd.play(s.audio, { manual: true }), 'Hear sentence ' + (idx + 1), 'Listen')
        ))
      );
      shell(h('div', null,
        h('h2', { class: 'section-title' }, 'Read it in real ant sentences'),
        h('p', { class: 'body-copy' }, 'Read each sentence aloud first, then tap Listen to check yourself.'),
        cards,
        h('div', { class: 'btn-row' },
          h('button', {
            class: 'btn-primary', type: 'button',
            onclick: () => {
              recordActivity('codelab_' + lab.id, 3);
              nav('#/codelab');
            }
          }, 'Complete ' + lab.title + ' Lab')
        )
      ));
    }

    renderStep();
  }

  window.ASR_CODELAB = { renderCodeLabHub, renderCodeLabLesson };
})();
