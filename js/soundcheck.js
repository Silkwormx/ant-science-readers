/* Sound Check: 2–3 minute age-respectful placement screener across 6 cumulative decoding bands. */
(function () {
  'use strict';
  const { h, icon, S, save, Snd, speakerBtn } = window.ASR;
  const DATA = window.ASR_DATA;

  function renderSoundCheck(root, nav) {
    const sc = DATA.soundCheck;
    const items = sc.items;
    let idx = 0;
    const answers = {}; // item.id -> { band, correct }

    function showIntro() {
      root.innerHTML = '';
      const Sstate = S();
      const card = h('section', { class: 'panel panel-center' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home')
        ),
        h('div', { class: 'sc-hero-img' },
          h('img', { src: 'img/dive-sensillum.jpg', alt: 'Microscopic view of glowing nerve signals inside an ant antenna sensory hair' })
        ),
        h('h1', { class: 'page-title' }, sc.title),
        h('p', { class: 'lead' }, sc.subtitle),
        h('div', { class: 'band-chips' },
          DATA.codeLab.map((b) => h('span', { class: 'chip' }, b.title))
        ),
        h('p', { class: 'muted' }, 'No timer and no grade. Your results stay on this device and point you straight to any Code Lab mini-lessons that will help.'),
        h('div', { class: 'btn-row' },
          h('button', {
            class: 'btn-primary', type: 'button',
            onclick: () => { idx = 0; showItem(); }
          }, 'Start Sound Check'),
          h('button', {
            class: 'btn-secondary', type: 'button',
            onclick: () => {
              Sstate.placement.skipped = true;
              save();
              nav('#/');
            }
          }, 'Skip for now')
        )
      );
      root.append(card);
    }

    function showItem() {
      const item = items[idx];
      root.innerHTML = '';
      const pct = Math.round(((idx) / items.length) * 100);
      const playAudio = () => Snd.play(item.audio, { manual: true });

      const choiceGrid = h('div', { class: 'choice-grid choice-grid-3' });
      item.choices.forEach((choice, ci) => {
        const btn = h('button', {
          class: 'choice-btn choice-word',
          type: 'button',
          onclick: () => {
            answers[item.id] = { band: item.band, correct: ci === item.answer };
            btn.classList.add('selected');
            setTimeout(() => {
              idx++;
              if (idx < items.length) showItem();
              else finish();
            }, 180);
          }
        }, choice);
        choiceGrid.append(btn);
      });

      const view = h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Exit'),
          h('span', { class: 'step-counter' }, 'Item ' + (idx + 1) + ' of ' + items.length)
        ),
        h('div', { class: 'progress-bar' }, h('div', { class: 'progress-fill', style: 'width:' + pct + '%' })),
        h('div', { class: 'band-label' }, item.bandName),
        h('h2', { class: 'sc-prompt' }, item.prompt),
        h('div', { class: 'audio-center' },
          speakerBtn(playAudio, 'Play word audio', 'Hear the word')
        ),
        choiceGrid
      );
      root.append(view);
      setTimeout(() => Snd.play(item.audio), 180);
    }

    function finish() {
      const bands = {};
      for (const lab of DATA.codeLab) {
        bands[lab.id] = { passed: 0, total: 0, needsLab: false };
      }
      for (const id in answers) {
        const a = answers[id];
        bands[a.band].total++;
        if (a.correct) bands[a.band].passed++;
      }
      const recommended = [];
      for (const lab of DATA.codeLab) {
        const b = bands[lab.id];
        b.needsLab = b.passed < b.total;
        if (b.needsLab) recommended.push(lab.id);
      }
      const st = S();
      st.placement = {
        done: true,
        skipped: false,
        completedAt: new Date().toISOString(),
        bands,
        recommended
      };
      save();
      showResults();
    }

    function showResults() {
      const st = S();
      const pl = st.placement;
      root.innerHTML = '';

      const list = h('div', { class: 'sc-results-list' });
      DATA.codeLab.forEach((lab) => {
        const b = (pl.bands && pl.bands[lab.id]) || { passed: 0, total: 2, needsLab: false };
        const solid = !b.needsLab;
        const row = h('div', { class: 'sc-result-row ' + (solid ? 'solid' : 'focus') },
          h('div', { class: 'sc-result-info' },
            h('strong', null, lab.title),
            h('span', { class: 'muted small' }, b.passed + ' of ' + b.total + ' matched · ' + (solid ? 'Solid' : 'Recommended in Code Lab'))
          ),
          solid
            ? h('span', { class: 'badge-solid' }, icon('check'), 'Solid')
            : h('button', {
                class: 'btn-small', type: 'button',
                onclick: () => nav('#/codelab/' + lab.id)
              }, lab.status === 'complete' ? 'Open Lab' : 'Preview')
        );
        list.append(row);
      });

      const firstRec = (pl.recommended || []).find((id) => {
        const lab = DATA.codeLab.find((l) => l.id === id);
        return lab && lab.status === 'complete';
      });

      const view = h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home'),
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => { idx = 0; showItem(); } }, 'Retake')
        ),
        h('h1', { class: 'page-title' }, 'Your Sound Check profile'),
        h('p', { class: 'lead' },
          pl.recommended.length === 0
            ? 'Every skill band checked out solid. Jump straight into Unit 1.'
            : 'Focus on the highlighted bands in Code Lab (3–5 minutes each), or start Unit 1 right away and hop into Code Lab whenever a pattern pops up.'
        ),
        list,
        h('div', { class: 'btn-row' },
          firstRec
            ? h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/codelab/' + firstRec) }, 'Start recommended Code Lab')
            : h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/ep01') }, 'Start Lesson 1'),
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/') }, 'Back to Home')
        )
      );
      root.append(view);
    }

    if (S().placement && S().placement.done) showResults();
    else showIntro();
  }

  window.ASR_SOUNDCHECK = { renderSoundCheck };
})();
