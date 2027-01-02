/* Practice Games Hub + Speed Read decoding game.
   Spelling games (Sound Box Fix, Pattern Choice, Spelling Detective, Review List) live in js/spelling-games.js.
   Pattern Sort and Sound Swap were retired because Pattern Choice and Sound Box Fix cover those skills
   with stronger, non-giveaway phonics practice across all 22 units. Speed Read is kept as a dedicated
   audio-to-print visual discrimination drill. */
(function () {
  'use strict';
  const { h, $, icon, Snd, speakerBtn, shuffle, recordActivity, isDone } = window.ASR;

  function sayWord(w) {
    Snd.manual = true;
    try { Snd.play('audio/w_' + w.toLowerCase().replace(/[^a-z]/g, '') + '.mp3', { manual: true }); }
    finally { Snd.manual = false; }
  }

  let selectedUnit = 1;

  const GAME_LIST = [
    {
      id: 'soundbox/1',
      title: 'Sound Box Fix',
      skill: 'Dictation & sound boxes',
      desc: 'Hear a word, spell it with grapheme tiles, and fix only the wrong or missing sound box.',
      tag: '22 units'
    },
    {
      id: 'choice/1',
      title: 'Pattern Choice',
      skill: 'Spelling rules',
      desc: 'Hear a word and pick the right spelling pattern using the one-line rule.',
      tag: '17 units'
    },
    {
      id: 'detective/1',
      title: 'Spelling Detective',
      skill: 'Science-fact editing',
      desc: 'Find and fix the misspelled word in a real, verified science-fact sentence.',
      tag: '22 units'
    },
    {
      id: 'review',
      title: 'Review List',
      skill: 'Spaced review',
      desc: 'Quietly brings back missed words across sessions until you spell them right 3 times.',
      tag: 'Spaced'
    },
    {
      id: 'sprint',
      title: 'Speed Read',
      skill: 'Word recognition',
      desc: 'Hear a word and tap the exact match from three close look-alikes. Untimed or 60s mode.',
      tag: '10 words'
    }
  ];

  function renderGamesHub(root, nav) {
    const spelling = window.ASR_SPELLING;
    const units = (spelling && spelling.units) || [];
    const curUnit = units.find((u) => u.n === selectedUnit) || units[0];
    const hasChoices = !!(curUnit && curUnit.choices && curUnit.choices.length);
    const rev = window.ASR_REVIEW ? window.ASR_REVIEW.ensureReviewStore() : { session: 1, items: {} };
    const dueCount = window.ASR_REVIEW ? window.ASR_REVIEW.getDue(rev).length : 0;
    const totalSaved = window.ASR_REVIEW ? window.ASR_REVIEW.getAll(rev).length : 0;

    root.innerHTML = '';

    const unitSelect = h('select', {
      class: 'unit-select',
      id: 'games-unit-select',
      'aria-label': 'Choose unit for spelling games',
      onchange: (e) => {
        selectedUnit = parseInt(e.target.value, 10) || 1;
        renderGamesHub(root, nav);
      }
    }, units.map((u) => h('option', { value: String(u.n), selected: curUnit && u.n === curUnit.n }, (() => { const su = window.ASR_SCOPE && window.ASR_SCOPE.units && window.ASR_SCOPE.units.find((x) => x.n === u.n); return 'Unit ' + u.n + ': ' + u.name + (su && su.patterns ? ' (' + su.patterns + ')' : ''); })())));

    const spellingCards = [
      h('button', {
        class: 'game-card', type: 'button',
        onclick: () => nav('#/games/soundbox/' + curUnit.n)
      },
        h('div', { class: 'game-card-top' },
          h('span', { class: 'hud-label' }, 'Dictation'),
          h('span', { class: 'game-tag' }, (curUnit.words || []).length + ' words')
        ),
        h('h2', { class: 'game-card-title' }, 'Sound Box Fix'),
        h('p', { class: 'game-card-desc' }, 'Hear the word and spell it with grapheme tiles. On an error, fix only the wrong or missing box.'),
        h('span', { class: 'game-card-cta' }, 'Play Unit ' + curUnit.n)
      ),
      hasChoices
        ? h('button', {
            class: 'game-card', type: 'button',
            onclick: () => nav('#/games/choice/' + curUnit.n)
          },
            h('div', { class: 'game-card-top' },
              h('span', { class: 'hud-label' }, 'Spelling rules'),
              h('span', { class: 'game-tag' }, curUnit.choices.length + (curUnit.choices.length === 1 ? ' rule' : ' rules'))
            ),
            h('h2', { class: 'game-card-title' }, 'Pattern Choice'),
            h('p', { class: 'game-card-desc' }, 'Hear a word and choose the right spelling pattern using the one-line rule.'),
            h('span', { class: 'game-card-cta' }, 'Play Unit ' + curUnit.n)
          )
        : h('div', { class: 'game-card is-muted', 'aria-disabled': 'true' },
            h('div', { class: 'game-card-top' },
              h('span', { class: 'hud-label' }, 'Spelling rules'),
              h('span', { class: 'game-tag' }, 'Not in Unit ' + curUnit.n)
            ),
            h('h2', { class: 'game-card-title' }, 'Pattern Choice'),
            h('p', { class: 'game-card-desc' }, 'Unit ' + curUnit.n + ' teaches consistent patterns with no competing spelling choices.'),
            h('span', { class: 'muted small' }, 'Available on 17 units')
          ),
      h('button', {
        class: 'game-card', type: 'button',
        onclick: () => nav('#/games/detective/' + curUnit.n)
      },
        h('div', { class: 'game-card-top' },
          h('span', { class: 'hud-label' }, 'Science-fact editing'),
          h('span', { class: 'game-tag' }, (curUnit.detective || []).length + ' facts')
        ),
        h('h2', { class: 'game-card-title' }, 'Spelling Detective'),
        h('p', { class: 'game-card-desc' }, 'Spot and fix the misspelled word in a real science-fact sentence, with Sound Box Fix available.'),
        h('span', { class: 'game-card-cta' }, 'Play Unit ' + curUnit.n)
      ),
      h('button', {
        class: 'game-card', type: 'button',
        onclick: () => nav('#/games/review')
      },
        h('div', { class: 'game-card-top' },
          h('span', { class: 'hud-label' }, 'Spaced review'),
          h('span', { class: 'game-tag' }, dueCount ? dueCount + ' ready' : (totalSaved ? totalSaved + ' saved' : 'Quiet list'))
        ),
        h('h2', { class: 'game-card-title' }, 'Review List'),
        h('p', { class: 'game-card-desc' }, 'Missed words return next session, then +2 and +4 sessions later, and drop off after 3 correct sessions.'),
        h('span', { class: 'game-card-cta' }, 'Open Review List')
      )
    ];

    const sprintDone = isDone('game_sprint');
    const decodingCard = h('button', {
      class: 'game-card' + (sprintDone ? ' is-done' : ''), type: 'button',
      onclick: () => nav('#/games/sprint')
    },
      h('div', { class: 'game-card-top' },
        h('span', { class: 'hud-label' }, 'Word recognition'),
        h('span', { class: 'game-tag' }, sprintDone ? 'Completed' : '10 words')
      ),
      h('h2', { class: 'game-card-title' }, 'Speed Read'),
      h('p', { class: 'game-card-desc' }, 'Hear a word and tap the exact match from three close look-alikes. Untimed or 60s mode.'),
      h('span', { class: 'game-card-cta' }, 'Play Speed Read')
    );

    const view = h('section', { class: 'panel' },
      h('div', { class: 'top-row' },
        h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home'),
        h('span', { class: 'hud-label' }, 'Phonics Practice')
      ),
      h('h1', { class: 'page-title' }, 'Practice Games'),
      h('p', { class: 'muted' }, 'Spelling games for all 22 units, plus audio-to-print decoding practice. Calm feedback, no streaks.'),
      h('div', { class: 'unit-picker-row' },
        h('label', { for: 'games-unit-select', class: 'hud-label' }, 'Spelling unit'),
        unitSelect
      ),
      h('div', { class: 'games-grid games-grid-2' }, spellingCards),
      h('h2', { class: 'sec-h', style: 'margin-top:26px;margin-bottom:10px' }, 'Decoding Practice'),
      h('div', { class: 'games-grid games-grid-1' }, decodingCard)
    );
    root.append(view);
  }

  /* ---------------- Speed Read (kept decoding drill) ---------------- */
  const SPRINT_ITEMS = [
    { w: 'track', choices: ['trap', 'track', 'trick'] },
    { w: 'thick', choices: ['thin', 'thick', 'chick'] },
    { w: 'shock', choices: ['shop', 'shock', 'shed'] },
    { w: 'safe', choices: ['same', 'safe', 'save'] },
    { w: 'wide', choices: ['hide', 'wide', 'side'] },
    { w: 'spark', choices: ['sharp', 'spark', 'park'] },
    { w: 'firm', choices: ['farm', 'firm', 'form'] },
    { w: 'brain', choices: ['train', 'brain', 'trail'] },
    { w: 'meal', choices: ['meat', 'meal', 'seal'] },
    { w: 'deep', choices: ['keep', 'deep', 'creep'] }
  ];

  function renderSprintGame(root, nav) {
    let timed = false;
    let items = shuffle(SPRINT_ITEMS);
    let idx = 0;
    let score = 0;
    let secsLeft = 60;
    let timerId = null;
    let screen = null;

    function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

    function reset(useTimer) {
      stopTimer();
      timed = useTimer;
      items = shuffle(SPRINT_ITEMS);
      idx = 0;
      score = 0;
      secsLeft = 60;
      if (timed) {
        timerId = setInterval(() => {
          if (!screen || !screen.isConnected) { stopTimer(); return; }
          secsLeft--;
          const el = $('#sprint-clock');
          if (el) el.textContent = secsLeft + 's';
          if (secsLeft <= 0) { stopTimer(); idx = items.length; draw(); }
        }, 1000);
      }
      draw();
    }

    function draw() {
      root.innerHTML = '';
      const done = idx >= items.length;

      const modeBar = h('div', { class: 'game-tabs' },
        h('button', { class: 'game-tab' + (!timed ? ' active' : ''), type: 'button', onclick: () => reset(false) }, 'Untimed (calm)'),
        h('button', { class: 'game-tab' + (timed ? ' active' : ''), type: 'button', onclick: () => reset(true) }, '60s Sprint')
      );

      let stage;
      if (done) {
        stopTimer();
        recordActivity('game_sprint', 3);
        stage = h('div', { class: 'sor-card game-done' },
          h('span', { class: 'hud-label amber' }, 'Sprint finished'),
          h('h2', { class: 'sor-h2' }, score + ' of ' + items.length + ' matched on the first try'),
          h('p', { class: 'muted' }, 'Nice work. Play again anytime to build smooth, automatic reading.'),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => reset(timed) }, 'Play again'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'All Practice Games')
          )
        );
      } else {
        const cur = items[idx];
        let missed = false;
        let locked = false;
        const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' }, 'Tap Hear word, then pick the exact match.');

        const opts = h('div', { class: 'sprint-choices' },
          shuffle(cur.choices).map((ch) => h('button', {
            class: 'choice-btn read-choice', type: 'button',
            onclick: (e) => {
              if (locked) return;
              if (ch === cur.w) {
                locked = true;
                if (!missed) score++;
                const btn = e.currentTarget; if (btn) btn.classList.add('picked-right');
                status.textContent = 'Matched: ' + cur.w + '.';
                setTimeout(() => { if (status.isConnected) { idx++; draw(); } }, 340);
              } else {
                missed = true;
                const btn = e.currentTarget; if (btn) { btn.classList.add('picked-wrong'); btn.disabled = true; }
                status.textContent = 'Look closely at every sound and try again.';
              }
            }
          }, ch))
        );

        stage = h('div', { class: 'sor-card game-stage' },
          h('div', { class: 'card-top' },
            h('span', { class: 'hud-label' }, 'Word ' + (idx + 1) + ' of ' + items.length),
            timed ? h('span', { id: 'sprint-clock', class: 'hud-label amber' }, secsLeft + 's') : h('span', { class: 'muted small' }, 'No timer')
          ),
          h('div', { class: 'sprint-listen' },
            speakerBtn(() => sayWord(cur.w), 'Hear the word', 'Hear the word')
          ),
          opts,
          status
        );
      }

      screen = h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => { stopTimer(); nav('#/games'); } }, icon('back'), 'Practice Games'),
          h('span', { class: 'hud-label' }, 'Speed Read')
        ),
        h('h1', { class: 'page-title' }, 'Speed Read'),
        modeBar,
        stage
      );
      root.append(screen);
    }

    draw();
  }

  function renderGame(root, gameId, nav, param) {
    const sp = window.ASR_SPELLING_ENGINE;
    if (gameId === 'soundbox' && sp) sp.renderSoundBoxFix(root, param || selectedUnit, nav);
    else if (gameId === 'choice' && sp) sp.renderPatternChoice(root, param || selectedUnit, nav);
    else if (gameId === 'detective' && sp) sp.renderSpellingDetective(root, param || selectedUnit, nav);
    else if (gameId === 'review' && sp) sp.renderReviewList(root, param || null, nav);
    else if (gameId === 'sprint') renderSprintGame(root, nav);
    else if (gameId === 'sort' && sp) sp.renderPatternChoice(root, param || 1, nav);
    else if (gameId === 'swap' && sp) sp.renderSoundBoxFix(root, param || 1, nav);
    else renderGamesHub(root, nav);
  }

  window.ASR_GAMES = { renderGamesHub, renderGame, GAME_LIST, SPRINT_ITEMS };
})();
