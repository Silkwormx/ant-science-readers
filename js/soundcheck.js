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
        h('h1', { class: 'page-title' }, 'Find My Start'),
        h('p', { class: 'lead' }, sc.subtitle),
        h('div', { class: 'band-chips' },
          DATA.codeLab.map((b) => h('span', { class: 'chip' }, b.title))
        ),
        h('p', { class: 'muted' }, 'No timer and no grade. Your results stay on this device and point you to the lesson to start with.'),
        h('div', { class: 'btn-row' },
          h('button', {
            class: 'btn-primary', type: 'button',
            onclick: () => { idx = 0; showItem(); }
          }, 'Start Find My Start'),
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
            h('span', { class: 'muted small' }, b.passed + ' of ' + b.total + ' matched')
          ),
          h('span', { class: solid ? 'badge-solid' : 'badge-amber' }, solid ? icon('check') : null, solid ? 'Solid' : 'Practice')
        );
        list.append(row);
      });

      const order = [['basics', '1.1'], ['short_vowels', '1.1'], ['blends', '1.1'], ['digraphs', '3.1'], ['vowels_r', '9.1'], ['syllables', '11.2']];
      let num = null;
      for (const [band, n] of order) {
        const b = pl.bands && pl.bands[band];
        if (b && b.needsLab) { num = n; break; }
      }
      const allSolid = num == null;
      if (num == null) num = '1.1';
      const current = window.ASR_NAV.getScopeLesson(num);
      const lesson = {
        code: current.id,
        title: current.title || current.skill,
        skill: current.skill,
        skillDetail: window.ASR_NAV.soundLabel(current).extra.join(', ')
      };

      const view = h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home'),
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => { idx = 0; showItem(); } }, 'Retake')
        ),
        h('h1', { class: 'page-title' }, 'Your Find My Start profile'),
        h('div', { class: 'sc-reco' },
          h('span', { class: 'hud-label' }, 'Suggested start'),
          h('strong', { class: 'sc-reco-title' }, window.ASR_NAV.isTeacherMode() ? ('Lesson ' + lesson.code + ': ' + lesson.title) : lesson.title),
          current.titleDraft ? h('span', { class: 'title-draft' }, 'title draft') : null,
          h('span', { class: 'muted small' }, 'Skill: ' + lesson.skill + (lesson.skillDetail ? ' (' + lesson.skillDetail + ')' : '')),
          h('p', { class: 'small' }, allSolid
            ? (window.ASR_NAV.isTeacherMode() ? 'Every skill checked out solid. You can start at Lesson 1.1 or choose any lesson on the reading path.' : 'Every skill checked out solid. You can start at the first lesson or choose any open lesson on the reading path.')
            : 'This is the first lesson that teaches a skill to practice. Earlier lessons are still good review.')
        ),
        list,
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + lesson.code) }, window.ASR_NAV.isTeacherMode() ? ('Start Lesson ' + lesson.code) : 'Start this lesson'),
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/') }, 'Back to reading path')
        )
      );
      root.append(view);
    }

    if (S().placement && S().placement.done) showResults();
    else showIntro();
  }

  window.ASR_SOUNDCHECK = { renderSoundCheck };
})();
