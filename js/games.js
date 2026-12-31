/* Practice Games — 3 quick, dark-science-styled Unit 1 phonics skill games.
   Calm feedback, no streak pressure, no loot boxes, no FOMO. Uses recorded word audio. */
(function () {
  'use strict';
  const { h, $, $$, icon, Snd, speakerBtn, shuffle, recordActivity, isDone } = window.ASR;

  function sayWord(w) {
    Snd.manual = true;
    try { Snd.play('audio/w_' + w.toLowerCase().replace(/[^a-z]/g, '') + '.mp3', { manual: true }); }
    finally { Snd.manual = false; }
  }

  const GAME_LIST = [
    {
      id: 'sort',
      title: 'Pattern Sort',
      skill: 'Mixed phonics skills',
      desc: 'Hear a word and sort it into the right phonics pattern bucket.',
      tag: '3 rounds'
    },
    {
      id: 'swap',
      title: 'Sound Swap',
      skill: 'Phoneme manipulation',
      desc: 'Change one sound tile at a time to build a 4-word chain.',
      tag: '4 chains'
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
    root.innerHTML = '';
    const view = h('section', { class: 'panel' },
      h('div', { class: 'top-row' },
        h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Home'),
        h('span', { class: 'hud-label' }, 'Phonics Practice')
      ),
      h('h1', { class: 'page-title' }, 'Practice Games'),
      h('p', { class: 'muted' }, 'Quick, focused drills tied directly to the phonics patterns in available lessons. Play at your own pace.'),
      h('div', { class: 'games-grid' },
        GAME_LIST.map((g) => {
          const done = isDone('game_' + g.id);
          return h('button', {
            class: 'game-card' + (done ? ' is-done' : ''), type: 'button',
            onclick: () => nav('#/games/' + g.id)
          },
            h('div', { class: 'game-card-top' },
              h('span', { class: 'hud-label' }, g.skill),
              h('span', { class: 'game-tag' }, done ? 'Completed' : g.tag)
            ),
            h('h2', { class: 'game-card-title' }, g.title),
            h('p', { class: 'game-card-desc' }, g.desc),
            h('span', { class: 'game-card-cta' }, 'Play ' + g.title)
          );
        })
      )
    );
    root.append(view);
  }

  /* ---------------- GAME 1: Pattern Sort ---------------- */
  const SORT_ROUNDS = [
    {
      name: 'Short vowel vs. Silent-e',
      left: { label: 'Short vowel', hint: 'mad, hid, tap, tub' },
      right: { label: 'Silent-e (long)', hint: 'made, hide, tape, tube' },
      items: [
        { w: 'mad', side: 'left' }, { w: 'made', side: 'right' },
        { w: 'hid', side: 'left' }, { w: 'hide', side: 'right' },
        { w: 'tap', side: 'left' }, { w: 'tape', side: 'right' },
        { w: 'tub', side: 'left' }, { w: 'tube', side: 'right' }
      ]
    },
    {
      name: 'Digraphs vs. Blends',
      left: { label: 'Digraph (sh, ch, th)', hint: 'fish, chin, thick, shed' },
      right: { label: 'Blend (st, tr, sp, fl)', hint: 'stop, track, spin, flex' },
      items: [
        { w: 'fish', side: 'left' }, { w: 'stop', side: 'right' },
        { w: 'chin', side: 'left' }, { w: 'track', side: 'right' },
        { w: 'thick', side: 'left' }, { w: 'spin', side: 'right' },
        { w: 'shed', side: 'left' }, { w: 'plan', side: 'right' }
      ]
    },
    {
      name: 'R-controlled vs. Vowel team',
      left: { label: 'R-controlled (ar, ir, or)', hint: 'spark, firm, storm, hard' },
      right: { label: 'Vowel team (ee, ea, ai, oo)', hint: 'deep, meal, brain, food' },
      items: [
        { w: 'spark', side: 'left' }, { w: 'deep', side: 'right' },
        { w: 'firm', side: 'left' }, { w: 'meal', side: 'right' },
        { w: 'storm', side: 'left' }, { w: 'brain', side: 'right' },
        { w: 'hard', side: 'left' }, { w: 'food', side: 'right' }
      ]
    }
  ];

  function renderSortGame(root, nav) {
    let roundIdx = 0;
    let items = [];
    let idx = 0;
    let correct = 0;

    function startRound(r) {
      roundIdx = r;
      items = shuffle(SORT_ROUNDS[r].items);
      idx = 0;
      correct = 0;
      draw();
    }

    function draw() {
      root.innerHTML = '';
      const R = SORT_ROUNDS[roundIdx];
      const done = idx >= items.length;

      const tabs = h('div', { class: 'game-tabs', role: 'tablist' },
        SORT_ROUNDS.map((rd, i) => h('button', {
          class: 'game-tab' + (i === roundIdx ? ' active' : ''), type: 'button',
          onclick: () => startRound(i)
        }, rd.name))
      );

      let stage;
      if (done) {
        recordActivity('game_sort', 3);
        stage = h('div', { class: 'sor-card game-done' },
          h('span', { class: 'hud-label amber' }, 'Round complete'),
          h('h2', { class: 'sor-h2' }, 'Sorted ' + correct + ' of ' + items.length + ' on the first try'),
          h('p', { class: 'muted' }, 'Try another pattern pair or switch games.'),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => startRound((roundIdx + 1) % SORT_ROUNDS.length) }, 'Next pattern pair'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'All Practice Games')
          )
        );
      } else {
        const cur = items[idx];
        let missedThis = false;
        let locked = false;
        const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' }, 'Tap the bucket that matches the pattern in this word.');

        function pick(side, btn) {
          if (locked) return;
          if (side === cur.side) {
            locked = true;
            if (!missedThis) correct++;
            btn.classList.add('bucket-ok');
            status.textContent = cur.w + ' belongs in ' + (side === 'left' ? R.left.label : R.right.label) + '.';
            setTimeout(() => { if (status.isConnected) { idx++; draw(); } }, 420);
          } else {
            missedThis = true;
            btn.classList.add('miss');
            setTimeout(() => btn.classList.remove('miss'), 420);
            status.textContent = 'Check the spelling in ' + cur.w + ' and try the other bucket.';
          }
        }

        stage = h('div', { class: 'sor-card game-stage' },
          h('div', { class: 'card-top' },
            h('span', { class: 'hud-label' }, 'Word ' + (idx + 1) + ' of ' + items.length),
            speakerBtn(() => sayWord(cur.w), 'Hear ' + cur.w, 'Hear word')
          ),
          h('div', { class: 'sort-word-box', onclick: () => sayWord(cur.w) }, cur.w),
          h('div', { class: 'bucket-row' },
            h('button', { class: 'bucket-btn', type: 'button', onclick: (e) => pick('left', e.currentTarget) },
              h('strong', null, R.left.label),
              h('span', { class: 'muted small' }, R.left.hint)
            ),
            h('button', { class: 'bucket-btn', type: 'button', onclick: (e) => pick('right', e.currentTarget) },
              h('strong', null, R.right.label),
              h('span', { class: 'muted small' }, R.right.hint)
            )
          ),
          status
        );
      }

      root.append(h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/games') }, icon('back'), 'Practice Games'),
          h('span', { class: 'hud-label' }, 'Pattern Sort')
        ),
        h('h1', { class: 'page-title' }, 'Pattern Sort'),
        tabs,
        stage
      ));
    }

    startRound(0);
  }

  /* ---------------- GAME 2: Sound Swap ---------------- */
  const SWAP_CHAINS = [
    {
      name: 'Short vowels',
      start: ['c', 'a', 'p'],
      steps: [
        { to: ['t', 'a', 'p'], w: 'tap', at: 0, tile: 't', choices: ['t', 's', 'm'], say: 'Change c to t.' },
        { to: ['t', 'r', 'a', 'p'], w: 'trap', at: 1, add: true, tile: 'r', choices: ['r', 'l', 'n'], say: 'Add r after t.' },
        { to: ['t', 'r', 'a', 'ck'], w: 'track', at: 3, tile: 'ck', choices: ['ck', 'sh', 'st'], say: 'Change p to ck.' },
        { to: ['p', 'a', 'ck'], w: 'pack', at: 0, reset: ['p', 'a', 'ck'], tile: 'p', choices: ['p', 'b', 's'], say: 'Swap tr for p to make pack.' }
      ]
    },
    {
      name: 'Digraphs',
      start: ['sh', 'o', 'p'],
      steps: [
        { to: ['sh', 'o', 'ck'], w: 'shock', at: 2, tile: 'ck', choices: ['ck', 'ch', 'th'], say: 'Change p to ck.' },
        { to: ['ch', 'e', 'ck'], w: 'check', at: 0, reset: ['ch', 'e', 'ck'], tile: 'ch', choices: ['ch', 'sh', 'th'], say: 'Swap sh-o for ch-e to make check.' },
        { to: ['ch', 'i', 'p'], w: 'chip', at: 2, reset: ['ch', 'i', 'p'], tile: 'p', choices: ['p', 'n', 'ck'], say: 'Make chip (ch - i - p).' },
        { to: ['sh', 'i', 'p'], w: 'ship', at: 0, tile: 'sh', choices: ['sh', 'th', 'wh'], say: 'Change ch to sh.' }
      ]
    },
    {
      name: 'R-controlled',
      start: ['c', 'ar'],
      steps: [
        { to: ['c', 'ar', 'd'], w: 'card', at: 2, add: true, tile: 'd', choices: ['d', 't', 'k'], say: 'Add d at the end.' },
        { to: ['h', 'ar', 'd'], w: 'hard', at: 0, tile: 'h', choices: ['h', 'p', 'y'], say: 'Change c to h.' },
        { to: ['p', 'ar', 't'], w: 'part', at: 2, reset: ['p', 'ar', 't'], tile: 't', choices: ['t', 'k', 'm'], say: 'Make part (p - ar - t).' },
        { to: ['p', 'ar', 'k'], w: 'park', at: 2, tile: 'k', choices: ['k', 'm', 'n'], say: 'Change t to k.' }
      ]
    },
    {
      name: 'Vowel teams',
      start: ['r', 'ai', 'n'],
      steps: [
        { to: ['m', 'ai', 'n'], w: 'main', at: 0, tile: 'm', choices: ['m', 'p', 'g'], say: 'Change r to m.' },
        { to: ['b', 'r', 'ai', 'n'], w: 'brain', at: 0, reset: ['b', 'r', 'ai', 'n'], tile: 'b', choices: ['b', 't', 'd'], say: 'Add b before r to make brain.' },
        { to: ['t', 'r', 'ai', 'n'], w: 'train', at: 0, tile: 't', choices: ['t', 'g', 's'], say: 'Change b to t.' },
        { to: ['t', 'r', 'ai', 'l'], w: 'trail', at: 3, tile: 'l', choices: ['l', 'm', 'p'], say: 'Change n to l.' }
      ]
    }
  ];

  function renderSwapGame(root, nav) {
    let ci = 0;
    let si = 0;

    function draw() {
      root.innerHTML = '';
      const C = SWAP_CHAINS[ci];
      const done = si >= C.steps.length;

      const tabs = h('div', { class: 'game-tabs', role: 'tablist' },
        SWAP_CHAINS.map((ch, i) => h('button', {
          class: 'game-tab' + (i === ci ? ' active' : ''), type: 'button',
          onclick: () => { ci = i; si = 0; draw(); }
        }, ch.name))
      );

      let stage;
      if (done) {
        recordActivity('game_swap', 3);
        stage = h('div', { class: 'sor-card game-done' },
          h('span', { class: 'hud-label amber' }, 'Chain built'),
          h('h2', { class: 'sor-h2' }, C.name + ' chain complete'),
          h('p', { class: 'muted' }, 'You built: ' + [C.start.join('')].concat(C.steps.map((s) => s.w)).join(' → ')),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => { ci = (ci + 1) % SWAP_CHAINS.length; si = 0; draw(); } }, 'Next chain'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'All Practice Games')
          )
        );
      } else {
        const st = C.steps[si];
        const prev = si === 0 ? C.start : C.steps[si - 1].to;
        const shown = st.reset ? st.reset.slice() : prev.slice();
        if (st.add) shown.splice(st.at, 0, '');
        else shown[st.at] = '';

        const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' }, st.say);
        const boxRow = h('div', { class: 'snd-boxes', role: 'group' },
          shown.map((t, i) => h('div', { class: 'snd-box' + (t ? ' filled' : ' slot') + (t.length > 1 ? ' wide' : '') }, t || '?'))
        );

        const tiles = h('div', { class: 'tile-row' },
          shuffle(st.choices).map((t) => h('button', {
            class: 'letter-tile', type: 'button',
            onclick: (e) => {
              if (t === st.tile) {
                sayWord(st.w);
                si++;
                draw();
              } else {
                const btn = e.currentTarget; if (btn) { btn.classList.add('miss'); setTimeout(() => btn.classList.remove('miss'), 420); }
                status.textContent = 'Not that tile. ' + st.say;
              }
            }
          }, t))
        );

        stage = h('div', { class: 'sor-card game-stage' },
          h('div', { class: 'card-top' },
            h('span', { class: 'hud-label' }, 'Step ' + (si + 1) + ' of ' + C.steps.length),
            speakerBtn(() => sayWord(st.w), 'Hear ' + st.w, 'Hear target word')
          ),
          h('p', { class: 'chain-prompt' }, 'Build ', h('strong', null, st.w), '. ', st.say),
          boxRow,
          tiles,
          status
        );
      }

      root.append(h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/games') }, icon('back'), 'Practice Games'),
          h('span', { class: 'hud-label' }, 'Sound Swap')
        ),
        h('h1', { class: 'page-title' }, 'Sound Swap'),
        tabs,
        stage
      ));
    }

    draw();
  }

  /* ---------------- GAME 3: Speed Read ---------------- */
  const SPRINT_ITEMS = [
    { w: 'track', choices: ['trap', 'track', 'trick'] },
    { w: 'thick', choices: ['thin', 'thick', 'chick'] },
    { w: 'shock', choices: ['shop', 'shock', 'shed'] },
    { w: 'safe', choices: ['same', 'safe', 'save'] },
    { w: 'wide', choices: ['hide', 'wide', 'side'] },
    { w: 'spark', choices: ['sharp', 'spark', 'shark'] },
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

  function renderGame(root, gameId, nav) {
    if (gameId === 'sort') renderSortGame(root, nav);
    else if (gameId === 'swap') renderSwapGame(root, nav);
    else if (gameId === 'sprint') renderSprintGame(root, nav);
    else renderGamesHub(root, nav);
  }

  window.ASR_GAMES = { renderGamesHub, renderGame, GAME_LIST };
})();
