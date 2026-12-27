/* Lesson 1 rebuild: 6-step Science of Reading loop for older readers at a Grade 1-2 reading level.
   Steps: 1 Hook, 2 Map (phoneme-grapheme mapping), 3 Chain (word chain, power words, syllable preview),
   4 Read (student reads first, tap any word for help), 5 Spell (dictation), 6 Check (skill + meaning).
   Original ant content, aligned to a Science of Reading progression. */
(function () {
  'use strict';
  const { CFG, h, $, $$, icon, S, save, recordActivity, isDone, Snd, speakerBtn, shuffle } = window.ASR;

  const STEPS = ['Hook', 'Map', 'Chain', 'Read', 'Spell', 'Check'];

  const PASSAGE = [
    'Cars stop and cars jam on a big road. One fast car stops, and the next car must stop, too. Soon, traffic backs up and the jam gets big.',
    'Ants do not jam on a thin path. Lots of ants can pack a thin path, but they keep the same speed. An ant does not pass the ant in front of it. If a spot gets packed, the ants slow down a bit and step back in line.',
    'This small insect can stop a jam, and it has no boss to tell it what to do. Labs watch ants on a track, and this can help fix the traffic jams that cars get in, too.'
  ];

  /* Tap-for-help breakdowns. g = graphemes (one box per sound), s = syllables, t = tricky part. */
  const HELP = {
    cars: { g: ['c', 'ar', 's'] }, car: { g: ['c', 'ar'] },
    a: { g: ['a'] }, an: { g: ['a', 'n'] },
    the: { g: ['th', 'e'], t: 'e', note: 'In the, the e usually sounds like a short u.' },
    in: { g: ['i', 'n'] }, to: { g: ['t', 'o'], t: 'o', note: 'The o in to says the long o sound, as in go.' },
    stop: { g: ['s', 't', 'o', 'p'] }, stops: { g: ['s', 't', 'o', 'p', 's'] },
    and: { g: ['a', 'n', 'd'] }, jam: { g: ['j', 'a', 'm'] }, jams: { g: ['j', 'a', 'm', 's'] },
    on: { g: ['o', 'n'] }, big: { g: ['b', 'i', 'g'] },
    road: { g: ['r', 'oa', 'd'], t: 'oa' },
    one: { g: ['o', 'ne'], t: 'o', note: 'The o in one sounds like w-u.' },
    fast: { g: ['f', 'a', 's', 't'] }, next: { g: ['n', 'e', 'x', 't'] },
    must: { g: ['m', 'u', 's', 't'] }, too: { g: ['t', 'oo'], t: 'oo' },
    soon: { g: ['s', 'oo', 'n'], t: 'oo' },
    traffic: { s: ['traf', 'fic'], meaning: 'Cars, or ants, moving along a road or path.' },
    backs: { g: ['b', 'a', 'ck', 's'] }, back: { g: ['b', 'a', 'ck'] },
    up: { g: ['u', 'p'] }, gets: { g: ['g', 'e', 't', 's'] }, get: { g: ['g', 'e', 't'] },
    ants: { g: ['a', 'n', 't', 's'] }, ant: { g: ['a', 'n', 't'] },
    do: { g: ['d', 'o'], t: 'o', note: 'The o in do says the long o sound, as in go.' },
    not: { g: ['n', 'o', 't'] }, thin: { g: ['th', 'i', 'n'] },
    path: { g: ['p', 'a', 'th'], meaning: 'The thin trail that ants walk along.' },
    lots: { g: ['l', 'o', 't', 's'] }, of: { g: ['o', 'f'], t: 'f', note: 'The f in of sounds like v.' },
    can: { g: ['c', 'a', 'n'] }, pack: { g: ['p', 'a', 'ck'] }, packed: { g: ['p', 'a', 'ck', 'ed'] },
    but: { g: ['b', 'u', 't'] },
    they: { g: ['th', 'ey'], t: 'ey' },
    keep: { g: ['k', 'ee', 'p'], t: 'ee' },
    same: { g: ['s', 'a_e', 'm'], t: 'a_e', note: 'The e at the end is silent. It makes the a say its name.' },
    speed: { g: ['s', 'p', 'ee', 'd'], t: 'ee', meaning: 'How fast something moves.' },
    does: { g: ['d', 'oe', 's'], t: 'oe', note: 'does rhymes with buzz.' },
    pass: { g: ['p', 'a', 'ss'] }, front: { g: ['f', 'r', 'o', 'n', 't'] },
    it: { g: ['i', 't'] }, if: { g: ['i', 'f'] }, spot: { g: ['s', 'p', 'o', 't'] },
    slow: { g: ['s', 'l', 'ow'], t: 'ow' }, down: { g: ['d', 'ow', 'n'], t: 'ow' },
    bit: { g: ['b', 'i', 't'] }, step: { g: ['s', 't', 'e', 'p'] },
    line: { g: ['l', 'i_e', 'n'], t: 'i_e', note: 'The e at the end is silent. It makes the i say its name.' },
    this: { g: ['th', 'i', 's'] }, that: { g: ['th', 'a', 't'] },
    small: { g: ['s', 'm', 'a', 'll'] },
    insect: { s: ['in', 'sect'], meaning: 'A small animal with six legs. An ant is an insect.' },
    has: { g: ['h', 'a', 's'] }, no: { g: ['n', 'o'] }, boss: { g: ['b', 'o', 'ss'] },
    tell: { g: ['t', 'e', 'll'] }, what: { g: ['wh', 'a', 't'], t: 'wh' },
    labs: { g: ['l', 'a', 'b', 's'], meaning: 'Places where scientists study how things work.' },
    watch: { g: ['w', 'a', 'tch'] }, track: { g: ['t', 'r', 'a', 'ck'] },
    help: { g: ['h', 'e', 'l', 'p'] }, fix: { g: ['f', 'i', 'x'] }
  };

  const MAP_WORDS = [
    { word: 'ant', g: ['a', 'n', 't'], extra: ['e', 'd'] },
    { word: 'jam', g: ['j', 'a', 'm'], extra: ['o', 'n'] },
    { word: 'fast', g: ['f', 'a', 's', 't'], extra: ['o'] },
    { word: 'stop', g: ['s', 't', 'o', 'p'], extra: ['a'] },
    { word: 'pack', g: ['p', 'a', 'ck'], extra: ['k', 'e'] },
    { word: 'track', g: ['t', 'r', 'a', 'ck'], extra: ['k'] }
  ];

  /* at -> ant -> pant -> past -> fast: each step changes exactly one sound. */
  const CHAIN = [
    { from: ['a', 't'], to: ['a', 'n', 't'], word: 'ant', change: 'add', at: 1, tile: 'n', choices: ['n', 'm', 's'], say: 'Add n.' },
    { from: ['a', 'n', 't'], to: ['p', 'a', 'n', 't'], word: 'pant', change: 'add', at: 0, tile: 'p', choices: ['p', 'b', 'd'], say: 'Add p at the start.' },
    { from: ['p', 'a', 'n', 't'], to: ['p', 'a', 's', 't'], word: 'past', change: 'swap', at: 2, tile: 's', choices: ['s', 'm', 'f'], say: 'Change n to s.' },
    { from: ['p', 'a', 's', 't'], to: ['f', 'a', 's', 't'], word: 'fast', change: 'swap', at: 0, tile: 'f', choices: ['f', 'v', 'p'], say: 'Change p to f.' }
  ];

  const SPELL = [
    { word: 'ant', g: ['a', 'n', 't'], tiles: ['a', 'n', 't', 'd', 'e', 'm'] },
    { word: 'fast', g: ['f', 'a', 's', 't'], tiles: ['f', 'a', 's', 't', 'o', 'n', 'v'] },
    { word: 'stop', g: ['s', 't', 'o', 'p'], tiles: ['s', 't', 'o', 'p', 'a', 'b', 'd'] },
    { word: 'track', g: ['t', 'r', 'a', 'ck'], tiles: ['t', 'r', 'a', 'ck', 'k', 'e', 'd'] }
  ];

  const CHECKS = [
    {
      kind: 'skill', label: 'Word check', audio: 'audio/l1w_track.mp3', hear: 'track',
      q: 'Listen to the word. Tap the word you hear.',
      choices: ['trap', 'track', 'pack'], answer: 1,
      explain: 'track ends with ck, which spells the /k/ sound right after a short vowel.'
    },
    {
      kind: 'skill', label: 'Syllable check', audio: 'audio/l1w_insect.mp3', hear: 'insect',
      q: 'Listen to the word. Tap the correct syllable split.',
      choices: ['ins · ect', 'in · sect', 'i · nsect'], answer: 1,
      explain: 'in · sect. Each half has one short vowel locked in by consonants, so both are closed syllables.'
    },
    {
      kind: 'meaning', label: 'Science check',
      q: 'Why do ants not jam on a thin path?',
      choices: [
        'They keep the same speed, and an ant does not pass the ant in front of it.',
        'They stop and wait for a boss to tell them to go.',
        'They run fast and pass the ants in front.'
      ], answer: 0,
      explain: 'Ants keep the same speed and do not pass, so the line keeps moving.'
    },
    {
      kind: 'meaning', label: 'Science check',
      q: 'What do labs do with ants on a track?',
      choices: [
        'They watch ants to help fix the traffic jams that cars get in.',
        'They teach ants to drive cars.',
        'They stop ants from walking on paths.'
      ], answer: 0,
      explain: 'Labs watch ants on a track, and what they learn can help fix traffic jams.'
    }
  ];

  let pop = null;
  const wordAudio = (w) => 'audio/l1w_' + w.toLowerCase().replace(/[^a-z]/g, '') + '.mp3';
  const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');

  function say(src, opts) {
    Snd.manual = true;
    let r;
    try { r = Snd.play(src, Object.assign({ manual: true }, opts || {})); } finally { Snd.manual = false; }
    return r;
  }

  function mono(text, cls) { return h('span', { class: 'hud-label' + (cls ? ' ' + cls : '') }, text); }

  function renderLesson1(root, initialStep, nav) {
    let step = Math.max(0, Math.min(5, initialStep || 0));
    const mapDone = new Set();
    let mapIdx = 0;
    let chainIdx = 0;
    const chainDone = new Set();
    let spellIdx = 0;
    const spellDone = new Set();
    let readDone = false;

    function goStep(n) {
      Snd.stop();
      closePop();
      step = n;
      window.scrollTo({ top: 0, behavior: 'instant' });
      render();
    }

    function stepBar() {
      return h('nav', { class: 'sor-steps', 'aria-label': 'Lesson 1 steps' },
        h('ol', { class: 'sor-steps-list' },
          STEPS.map((name, i) => h('li', null,
            h('button', {
              class: 'sor-step' + (i === step ? ' active' : i < step ? ' done' : ''),
              type: 'button',
              'aria-current': i === step ? 'step' : null,
              'aria-label': 'Step ' + (i + 1) + ', ' + name,
              onclick: () => goStep(i)
            },
              h('span', { class: 'sor-step-num' }, i < step ? icon('check') : String(i + 1)),
              h('span', { class: 'sor-step-name' }, name)
            )
          ))
        )
      );
    }

    function shell(bodyEl) {
      root.innerHTML = '';
      root.append(
        h('div', { class: 'lesson-wrap sor-wrap' },
          h('div', { class: 'top-row' },
            h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/') }, icon('back'), 'Reading path'),
            mono('Lesson 1 of 5')
          ),
          stepBar(),
          bodyEl
        )
      );
    }

    function head(title, lead) {
      return h('div', { class: 'sor-head' },
        mono('Step ' + (step + 1) + ' of 6'),
        h('h1', { class: 'sor-title' }, title),
        lead ? h('p', { class: 'sor-lead' }, lead) : null
      );
    }

    function navRow(backStep, nextLabel, onNext, nextDisabled) {
      const next = h('button', { class: 'btn-primary', type: 'button', onclick: onNext }, nextLabel);
      if (nextDisabled) next.disabled = true;
      return h('div', { class: 'btn-row sor-nav' },
        backStep == null ? null : h('button', { class: 'btn-secondary', type: 'button', onclick: () => goStep(backStep) }, 'Back'),
        next
      );
    }

    /* Sound boxes: one box per sound. */
    function boxes(graphemes, opts) {
      opts = opts || {};
      return h('div', { class: 'snd-boxes' + (opts.cls ? ' ' + opts.cls : ''), role: 'group', 'aria-label': opts.label || 'Sound boxes' },
        graphemes.map((g, i) => h('div', {
          class: 'snd-box' + (g ? ' filled' : '') + (opts.active === i ? ' active' : '') + (opts.slot === i ? ' slot' : ''),
          'data-i': String(i)
        }, g === 'a_e' ? h('span', null, 'a', h('span', { class: 'gap-letter' }, '_'), 'e')
          : g === 'i_e' ? h('span', null, 'i', h('span', { class: 'gap-letter' }, '_'), 'e')
          : (g || '')))
      );
    }

    /* ---------------- STEP 1: Hook & Today's Skill ---------------- */
    function renderHook() {
      const chips = [
        { w: 'ant', g: ['a', 'n', 't'] },
        { w: 'stop', g: ['s', 't', 'o', 'p'] },
        { w: 'track', g: ['t', 'r', 'a', 'ck'] }
      ];
      const view = h('section', { class: 'sor-panel' },
        h('figure', { class: 'hud-figure' },
          h('img', { src: 'img/ep01-hero.jpg', alt: 'Two lanes of black ants moving in neat lines along a raised track through red desert canyons' }),
          h('span', { class: 'hud-corner tl', 'aria-hidden': 'true' }),
          h('span', { class: 'hud-corner tr', 'aria-hidden': 'true' }),
          h('span', { class: 'hud-corner bl', 'aria-hidden': 'true' }),
          h('span', { class: 'hud-corner br', 'aria-hidden': 'true' }),
          h('figcaption', { class: 'hud-caption' },
            mono('Lesson 1'),
            h('span', { class: 'hud-caption-title' }, 'The Road That Never Jams')
          )
        ),
        h('div', { class: 'hook-block' },
          h('p', { class: 'hook-text' }, 'Why do cars jam on a wide road, while ants never jam on a thin trail? Read the science and find out.'),
          speakerBtn(() => say('audio/l1_hook.mp3'), 'Hear the opening question', 'Hear the question')
        ),
        h('section', { class: 'skill-card', 'aria-labelledby': 'skill-h' },
          mono('Today’s skill: closed syllables and blends', 'amber'),
          h('h2', { id: 'skill-h', class: 'skill-title' }, 'Short vowels and blends'),
          h('p', { class: 'skill-copy' }, 'A closed syllable has one short vowel locked in by a consonant. A blend is two or three consonants side by side, and you say each sound.'),
          h('div', { class: 'skill-chips' },
            chips.map((c) => h('button', {
              class: 'skill-chip', type: 'button', 'aria-label': 'Hear ' + c.w,
              onclick: (ev) => {
                const b = ev.currentTarget;
                $$('.skill-chip').forEach((x) => x.classList.remove('lit'));
                b.classList.add('lit');
                say(wordAudio(c.w)).finally(() => b.classList.remove('lit'));
              }
            },
              h('span', { class: 'skill-chip-word' }, c.w),
              h('span', { class: 'skill-chip-parts' }, c.g.join(' - ')),
              icon('speaker')
            ))
          ),
          h('p', { class: 'skill-note' }, 'ck is two letters but one sound, so it gets one sound box.')
        ),
        h('div', { class: 'btn-row sor-nav' },
          h('button', { class: 'btn-primary', type: 'button', onclick: () => goStep(1) }, 'Start sound mapping')
        )
      );
      shell(view);
    }

    /* ---------------- STEP 2: Sound & Map ---------------- */
    function renderMap() {
      const item = MAP_WORDS[mapIdx];
      const target = item.g;
      let pos = 0;
      let misses = 0;
      let blended = false;

      const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' }, 'Listen, then tap the letters in order, one for each sound.');
      const boxRow = boxes(target.map(() => ''), { active: 0, label: 'Sound boxes for ' + item.word });
      const tiles = shuffle(target.concat(item.extra));
      const blendBtn = h('button', { class: 'btn-primary', type: 'button', disabled: true }, 'Blend');
      const nextBtn = h('button', { class: 'btn-primary hidden', type: 'button' }, mapIdx + 1 < MAP_WORDS.length ? 'Next word' : 'Go to word chain');

      const tileRow = h('div', { class: 'tile-row', role: 'group', 'aria-label': 'Letter tiles' },
        tiles.map((t) => h('button', {
          class: 'letter-tile', type: 'button', 'data-t': t, 'aria-label': 'Tile ' + t,
          onclick: (ev) => onTile(ev.currentTarget, t)
        }, t))
      );

      function refreshBoxes(activeIdx) {
        $$('.snd-box', boxRow).forEach((b, i) => {
          b.textContent = i < pos ? target[i] : '';
          b.classList.toggle('filled', i < pos);
          b.classList.toggle('active', i === activeIdx);
        });
      }

      function onTile(btn, t) {
        if (pos >= target.length) return;
        if (t === target[pos]) {
          btn.classList.add('used');
          btn.disabled = true;
          pos++;
          refreshBoxes(pos < target.length ? pos : -1);
          if (pos === target.length) {
            status.textContent = 'All sounds mapped. Tap Blend to hear the whole word.';
            blendBtn.disabled = false;
            blendBtn.focus({ preventScroll: true });
          } else {
            status.textContent = 'Good. Tap the next sound.';
          }
        } else {
          misses++;
          btn.classList.add('miss');
          setTimeout(() => btn.classList.remove('miss'), 420);
          status.textContent = misses >= 2
            ? 'Listen again. The next sound is ' + target[pos] + '.'
            : 'Not that one yet. Listen to the word again and find the next sound.';
          if (misses >= 2) {
            $$('.letter-tile', tileRow).forEach((x) => x.classList.toggle('hint', !x.disabled && x.dataset.t === target[pos]));
          }
        }
      }

      blendBtn.addEventListener('click', async () => {
        blended = true;
        mapDone.add(mapIdx);
        blendBtn.disabled = true;
        boxRow.classList.remove('sweep');
        void boxRow.offsetWidth;
        boxRow.classList.add('sweep');
        status.textContent = item.word + ': ' + target.join(' - ') + '. ' + target.length + ' sounds.';
        await say(wordAudio(item.word));
        blendBtn.disabled = false;
        blendBtn.textContent = 'Blend again';
        nextBtn.classList.remove('hidden');
      });

      nextBtn.addEventListener('click', () => {
        if (mapIdx + 1 < MAP_WORDS.length) { mapIdx++; render(); window.scrollTo(0, 0); }
        else goStep(2);
      });

      const dots = h('div', { class: 'word-dots-row', 'aria-label': 'Word ' + (mapIdx + 1) + ' of ' + MAP_WORDS.length },
        MAP_WORDS.map((w, i) => h('button', {
          class: 'word-dot' + (i === mapIdx ? ' active' : '') + (mapDone.has(i) ? ' done' : ''),
          type: 'button', 'aria-label': 'Word ' + (i + 1) + ', ' + w.word,
          onclick: () => { mapIdx = i; render(); }
        }, w.word))
      );

      shell(h('section', { class: 'sor-panel' },
        head('Map sounds to letters', 'Hear the word. Tap one tile for each sound, then blend the sounds together.'),
        dots,
        h('div', { class: 'map-stage' },
          h('div', { class: 'map-listen' },
            speakerBtn(() => say(wordAudio(item.word)), 'Hear the word', 'Hear the word'),
            mono(target.length + ' sounds')
          ),
          boxRow,
          tileRow,
          status,
          h('div', { class: 'btn-row map-actions' }, blendBtn, nextBtn)
        ),
        h('div', { class: 'btn-row sor-nav' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => goStep(0) }, 'Back'),
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => goStep(2) }, 'Skip to word chain')
        )
      ));
      if (S().settings.autoplay !== false) setTimeout(() => { if (step === 1) Snd.play(wordAudio(item.word)); }, 250);
    }

    /* ---------------- STEP 3: Word Chain & Power Words ---------------- */
    function renderChain() {
      const c = CHAIN[chainIdx];
      const done = chainDone.has(chainIdx);
      const prompt = h('p', { class: 'chain-prompt' },
        'Change ', h('strong', null, c.from.join('')), ' to ', h('strong', null, c.word), '.'
      );
      const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' }, done ? c.word + ': ' + c.to.join(' - ') : c.say + ' Tap the tile that fits the glowing spot.');

      // Build display boxes for the "to" word with the changed slot empty unless done.
      const shown = c.to.map((g, i) => (i === c.at && !done ? '' : g));
      const boxRow = boxes(shown, { slot: done ? -1 : c.at, cls: done ? 'lit-all' : '' });
      if (c.change === 'add' && !done) {
        // show insertion slot
      }

      const tileRow = h('div', { class: 'tile-row', role: 'group', 'aria-label': 'Letter tiles' },
        shuffle(c.choices).map((t) => h('button', {
          class: 'letter-tile', type: 'button', 'aria-label': 'Tile ' + t, disabled: done,
          onclick: (ev) => {
            const btn = ev.currentTarget;
            if (t === c.tile) {
              chainDone.add(chainIdx);
              render();
              const nb = $('.snd-boxes');
              if (nb) { nb.classList.add('sweep'); }
              say(wordAudio(c.word));
            } else {
              btn.classList.add('miss');
              setTimeout(() => btn.classList.remove('miss'), 420);
              status.textContent = 'Try another tile. ' + c.say;
            }
          }
        }, t))
      );

      const nextBtn = h('button', {
        class: 'btn-primary', type: 'button', disabled: !done,
        onclick: () => { if (chainIdx + 1 < CHAIN.length) { chainIdx++; render(); } }
      }, chainIdx + 1 < CHAIN.length ? 'Next change' : 'Chain complete');
      if (chainIdx + 1 >= CHAIN.length && done) nextBtn.classList.add('hidden');

      const chainTrack = h('ol', { class: 'chain-track', 'aria-label': 'Word chain' },
        ['at'].concat(CHAIN.map((x) => x.word)).map((w, i) => {
          const reached = i === 0 || chainDone.has(i - 1);
          return h('li', { class: 'chain-node' + (reached ? ' reached' : '') + (i === chainIdx + 1 ? ' current' : '') }, w);
        })
      );

      const chainCard = h('section', { class: 'sor-card' },
        h('div', { class: 'card-top' },
          mono('Word chain'),
          h('span', { class: 'muted small' }, 'Change ' + (chainIdx + 1) + ' of ' + CHAIN.length)
        ),
        chainTrack,
        h('div', { class: 'chain-prompt-row' },
          prompt,
          speakerBtn(() => say('audio/l1_chain_' + (chainIdx + 1) + '.mp3'), 'Hear the instruction', 'Hear it')
        ),
        boxRow,
        tileRow,
        status,
        h('div', { class: 'btn-row map-actions' },
          chainIdx > 0 ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => { chainIdx--; render(); } }, 'Previous') : null,
          nextBtn
        )
      );

      // Power words
      function powerCard(word, parts, trickyIdx, note, meaning) {
        return h('div', { class: 'power-card' },
          h('div', { class: 'power-word', 'aria-label': word },
            parts.map((p, i) => h('span', { class: 'power-part' + (i === trickyIdx ? ' tricky' : '') }, p))
          ),
          h('p', { class: 'power-note' }, h('span', { class: 'tricky-key' }, 'Tricky part'), ' ', note),
          meaning ? h('p', { class: 'muted small' }, meaning) : null,
          speakerBtn(() => say(wordAudio(word)), 'Hear ' + word, 'Hear ' + word)
        );
      }

      const power = h('section', { class: 'sor-card' },
        h('div', { class: 'card-top' }, mono('Power words', 'amber'), h('span', { class: 'muted small' }, 'Learn these before you read')),
        h('p', { class: 'sor-copy' }, 'These two words do not follow the short vowel pattern. Learn the tricky part, then read the whole word.'),
        h('div', { class: 'power-grid' },
          powerCard('they', ['th', 'ey'], 1, 'ey says the long a sound.', null),
          powerCard('speed', ['sp', 'ee', 'd'], 1, 'ee says the long e sound.', 'How fast something moves.')
        )
      );

      function syllCard(word, parts) {
        const halves = parts.map((p, i) => h('button', {
          class: 'syll-half', type: 'button', 'aria-label': 'Syllable ' + p,
          onclick: (ev) => {
            $$('.syll-half', ev.currentTarget.parentNode).forEach((x) => x.classList.remove('lit'));
            ev.currentTarget.classList.add('lit');
            say(wordAudio(p));
          }
        }, h('span', { class: 'syll-half-text' }, p), h('span', { class: 'syll-half-tag' }, 'closed')));
        return h('div', { class: 'syll-card' },
          h('div', { class: 'syll-split' }, halves[0], h('span', { class: 'syll-dot', 'aria-hidden': 'true' }, '·'), halves[1]),
          speakerBtn(() => say(wordAudio(word)), 'Hear ' + word, 'Hear ' + word)
        );
      }

      const syll = h('section', { class: 'sor-card' },
        h('div', { class: 'card-top' }, mono('Two-syllable preview'), h('span', { class: 'muted small' }, 'Tap each half')),
        h('p', { class: 'sor-copy' }, 'Longer words split into syllables. In both words below, each half is a closed syllable with a short vowel.'),
        h('div', { class: 'syll-grid' }, syllCard('insect', ['in', 'sect']), syllCard('traffic', ['traf', 'fic']))
      );

      shell(h('section', { class: 'sor-panel' },
        head('Word chain and power words', 'Change one sound at a time. Then learn two power words and preview two-syllable words.'),
        chainCard,
        power,
        syll,
        navRow(1, 'Read the passage', () => goStep(3))
      ));
    }

    /* ---------------- STEP 4: Read It Yourself ---------------- */
    function closePop() { if (pop) { pop.remove(); pop = null; } }

    function chunkView(word) {
      const info = HELP[word] || { g: word.split('') };
      const wrap = h('div', { class: 'pop-chunks', 'aria-label': word + ' broken into parts' });
      if (info.s) {
        info.s.forEach((p, i) => {
          if (i) wrap.append(h('span', { class: 'pop-sep', 'aria-hidden': 'true' }, '·'));
          wrap.append(h('span', { class: 'pop-chunk syll' }, p));
        });
      } else {
        info.g.forEach((g, i) => {
          if (i) wrap.append(h('span', { class: 'pop-sep', 'aria-hidden': 'true' }, '·'));
          const label = g === 'a_e' ? 'a_e' : g === 'i_e' ? 'i_e' : g;
          wrap.append(h('span', { class: 'pop-chunk' + (info.t && info.t === g ? ' tricky' : '') }, label));
        });
      }
      return { wrap, info };
    }

    function openPop(span, word, passageEl) {
      closePop();
      $$('.rw.tapped', passageEl).forEach((x) => x.classList.remove('tapped'));
      span.classList.add('tapped');
      const { wrap, info } = chunkView(word);
      const soundBtn = h('button', { class: 'btn-secondary', type: 'button' }, icon('wave'), 'Sound it out');
      const smoothBtn = h('button', { class: 'btn-secondary', type: 'button' }, icon('speaker'), 'Read smooth');
      const chunks = $$('.pop-chunk', wrap);
      soundBtn.addEventListener('click', async () => {
        if (info.s) {
          for (let i = 0; i < info.s.length; i++) {
            chunks.forEach((c, j) => c.classList.toggle('on', j === i));
            await say(wordAudio(info.s[i]));
          }
          chunks.forEach((c) => c.classList.remove('on'));
          await say(wordAudio(word));
        } else {
          chunks.forEach((c, j) => setTimeout(() => c.classList.add('on'), j * 260));
          await say(wordAudio(word), { rate: 0.7 });
          setTimeout(() => chunks.forEach((c) => c.classList.remove('on')), 300);
        }
      });
      smoothBtn.addEventListener('click', () => say(wordAudio(word)));

      pop = h('div', { class: 'micro-pop', role: 'dialog', 'aria-label': 'Help with the word ' + word },
        h('div', { class: 'micro-head' },
          h('div', null, mono(info.s ? 'Syllables' : 'Sounds'), h('strong', { class: 'micro-word' }, word)),
          h('button', { class: 'btn-icon', type: 'button', 'aria-label': 'Close word help', onclick: () => { closePop(); span.classList.remove('tapped'); } }, icon('close'))
        ),
        wrap,
        info.note ? h('p', { class: 'micro-note' }, info.note) : null,
        info.meaning ? h('p', { class: 'micro-meaning' }, info.meaning) : null,
        h('div', { class: 'micro-actions' }, soundBtn, smoothBtn)
      );
      document.body.append(pop);

      // Place above the word if there is room, otherwise below.
      const r = span.getBoundingClientRect();
      const pw = pop.offsetWidth, ph = pop.offsetHeight;
      let left = r.left + r.width / 2 - pw / 2;
      left = Math.max(12, Math.min(left, window.innerWidth - pw - 12));
      let top = r.top - ph - 10;
      let below = false;
      if (top < 8) { top = r.bottom + 10; below = true; }
      pop.style.left = left + 'px';
      pop.style.top = (top + window.scrollY) + 'px';
      pop.classList.toggle('below', below);
      const arrowX = r.left + r.width / 2 - left;
      pop.style.setProperty('--arrow-x', Math.max(16, Math.min(arrowX, pw - 16)) + 'px');
    }

    function renderRead() {
      const timings = (window.ASR_TIMINGS && window.ASR_TIMINGS.ep01) || [];
      let tIdx = 0;
      const wordSpans = [];
      const passageEl = h('div', { class: 'passage-body sor-passage' });
      PASSAGE.forEach((para) => {
        const pEl = h('p', { class: 'passage-p' });
        para.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { pEl.append(document.createTextNode(tok)); return; }
          const n = norm(tok);
          let matched = null;
          for (let look = 0; look < 5 && tIdx + look < timings.length; look++) {
            if (norm(timings[tIdx + look][0]) === n) { matched = timings[tIdx + look]; tIdx = tIdx + look + 1; break; }
          }
          const span = h('span', {
            class: 'rw tap-rw', role: 'button', tabindex: '0', 'aria-label': tok.replace(/[^A-Za-z]/g, '') + ', tap for help',
            'data-w': n
          }, tok);
          span.addEventListener('click', () => openPop(span, n, passageEl));
          span.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openPop(span, n, passageEl); } });
          if (matched) wordSpans.push({ el: span, start: matched[1], end: matched[2] });
          pEl.append(span);
        });
        passageEl.append(pEl);
      });

      let playing = false;
      let rate = 0.85;
      const clearHl = () => wordSpans.forEach((w) => w.el.classList.remove('active-word'));
      const withMe = h('button', { class: 'btn-secondary flu-btn', type: 'button' }, icon('play'), 'Read with me (0.85x)');
      const smooth = h('button', { class: 'btn-secondary flu-btn', type: 'button' }, icon('play'), 'Read smooth (1.0x)');
      function playPassage(btn, r) {
        closePop();
        if (playing && rate === r) {
          Snd.stop(); playing = false; clearHl(); resetLabels(); return;
        }
        Snd.stop();
        playing = true; rate = r;
        resetLabels();
        btn.classList.add('playing');
        btn.lastChild.textContent = 'Stop';
        say('audio/l1_passage.mp3', {
          rate: r,
          onTime: (t) => {
            let active = null;
            for (let i = 0; i < wordSpans.length; i++) {
              const w = wordSpans[i];
              if (t >= w.start - 0.04 && t <= w.end + 0.08) { active = w; break; }
            }
            wordSpans.forEach((w) => w.el.classList.toggle('active-word', w === active));
          }
        }).finally(() => {
          if (rate === r) { playing = false; clearHl(); resetLabels(); }
        });
      }
      function resetLabels() {
        withMe.classList.remove('playing'); smooth.classList.remove('playing');
        withMe.lastChild.textContent = 'Read with me (0.85x)';
        smooth.lastChild.textContent = 'Read smooth (1.0x)';
      }
      withMe.addEventListener('click', () => playPassage(withMe, 0.85));
      smooth.addEventListener('click', () => playPassage(smooth, 1.0));

      const readMsg = h('span', { class: 'read-done-msg', role: 'status' }, readDone ? 'Saved. Nice reading.' : '');
      const readBtn = h('button', {
        class: 'btn-secondary read-done-btn' + (readDone ? ' is-done' : ''), type: 'button',
        onclick: () => {
          readDone = true;
          const st = S();
          st.reads.ep01_sor = (st.reads.ep01_sor || 0) + 1;
          save();
          readBtn.classList.add('is-done');
          readMsg.textContent = 'Saved. Nice reading.';
        }
      }, icon('check'), 'I read it');

      shell(h('section', { class: 'sor-panel' },
        head('The Road That Never Jams', 'Read it yourself first. Tap any word you get stuck on for help.'),
        passageEl,
        h('section', { class: 'fluency-bar', 'aria-label': 'Optional re-read with audio' },
          mono('Optional re-read'),
          h('p', { class: 'muted small' }, 'After you try it yourself, read along with the audio. Each word lights up as it is read.'),
          h('div', { class: 'flu-row' }, withMe, smooth),
          h('div', { class: 'flu-row' }, readBtn, readMsg)
        ),
        navRow(2, 'Build and spell', () => goStep(4))
      ));
    }

    /* ---------------- STEP 5: Build & Spell ---------------- */
    function renderSpell() {
      const item = SPELL[spellIdx];
      const target = item.g;
      const built = [];
      const usedTiles = [];
      let misses = 0;
      const solved = spellDone.has(spellIdx);

      const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' }, solved ? 'Spelled: ' + item.word + '.' : 'Listen, then tap the tiles to spell the word.');
      const boxRow = boxes(solved ? target : target.map(() => ''), { active: solved ? -1 : 0, cls: solved ? 'lit-all' : '' });
      const tileRow = h('div', { class: 'tile-row', role: 'group', 'aria-label': 'Letter tiles' });
      const clearBtn = h('button', { class: 'btn-secondary', type: 'button' }, 'Clear');
      const nextBtn = h('button', { class: 'btn-primary' + (solved ? '' : ' hidden'), type: 'button' }, spellIdx + 1 < SPELL.length ? 'Next word' : 'Go to the check');

      shuffle(item.tiles).forEach((t) => {
        const b = h('button', { class: 'letter-tile', type: 'button', 'aria-label': 'Tile ' + t, disabled: solved }, t);
        b.addEventListener('click', () => {
          if (built.length >= target.length) return;
          built.push(t);
          usedTiles.push(b);
          b.classList.add('used');
          b.disabled = true;
          draw();
          if (built.length === target.length) judge();
        });
        tileRow.append(b);
      });

      function draw() {
        $$('.snd-box', boxRow).forEach((bx, i) => {
          bx.textContent = built[i] || '';
          bx.classList.toggle('filled', !!built[i]);
          bx.classList.toggle('active', i === built.length);
        });
      }

      function judge() {
        const ok = built.join('') === target.join('');
        if (ok) {
          spellDone.add(spellIdx);
          boxRow.classList.add('lit-all', 'sweep');
          status.textContent = 'Yes. ' + target.join(' - ') + ' spells ' + item.word + '.';
          $$('.letter-tile', tileRow).forEach((x) => { x.disabled = true; });
          clearBtn.disabled = true;
          nextBtn.classList.remove('hidden');
          say(wordAudio(item.word));
        } else {
          misses++;
          boxRow.classList.add('retry');
          setTimeout(() => boxRow.classList.remove('retry'), 600);
          status.textContent = misses >= 2
            ? 'Listen once more. ' + item.word + ' is spelled ' + target.join(' - ') + '. Tap Clear and try again.'
            : 'Almost. Tap Clear and try again, one sound at a time.';
        }
      }

      clearBtn.addEventListener('click', () => {
        if (spellDone.has(spellIdx)) return;
        built.length = 0;
        usedTiles.forEach((b) => { b.classList.remove('used'); b.disabled = false; });
        usedTiles.length = 0;
        draw();
        status.textContent = 'Listen, then tap the tiles to spell the word.';
      });

      nextBtn.addEventListener('click', () => {
        if (spellIdx + 1 < SPELL.length) { spellIdx++; render(); window.scrollTo(0, 0); }
        else goStep(5);
      });

      const dots = h('div', { class: 'word-dots-row', 'aria-label': 'Spelling word ' + (spellIdx + 1) + ' of ' + SPELL.length },
        SPELL.map((w, i) => h('button', {
          class: 'word-dot' + (i === spellIdx ? ' active' : '') + (spellDone.has(i) ? ' done' : ''),
          type: 'button', 'aria-label': 'Spelling word ' + (i + 1),
          onclick: () => { spellIdx = i; render(); }
        }, spellDone.has(i) ? w.word : String(i + 1)))
      );

      shell(h('section', { class: 'sor-panel' },
        head('Build and spell', 'Hear the word in a sentence. Tap the tiles to spell it, one sound at a time.'),
        dots,
        h('div', { class: 'map-stage' },
          h('div', { class: 'map-listen' },
            speakerBtn(() => say('audio/l1_spell_' + item.word + '.mp3'), 'Hear the word and sentence', 'Hear word and sentence'),
            mono('Word ' + (spellIdx + 1) + ' of ' + SPELL.length)
          ),
          boxRow,
          tileRow,
          status,
          h('div', { class: 'btn-row map-actions' }, clearBtn, nextBtn)
        ),
        h('div', { class: 'btn-row sor-nav' },
          h('button', { class: 'btn-secondary', type: 'button', onclick: () => goStep(3) }, 'Back'),
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => goStep(5) }, 'Skip to the check')
        )
      ));
    }

    /* ---------------- STEP 6: Check & Try It ---------------- */
    function renderCheck() {
      let qi = 0;
      let score = 0;
      const wrap = h('section', { class: 'sor-panel' });

      function drawQ() {
        wrap.innerHTML = '';
        const q = CHECKS[qi];
        let locked = false;
        const fb = h('div', { class: 'feedback-box hidden', role: 'status' });
        const nextBtn = h('button', {
          class: 'btn-primary hidden', type: 'button',
          onclick: () => { qi++; if (qi < CHECKS.length) drawQ(); else finish(); }
        }, qi + 1 < CHECKS.length ? 'Next question' : 'See results');

        const opts = h('div', { class: 'choice-stack' },
          q.choices.map((ch, ci) => h('button', {
            class: 'choice-btn read-choice', type: 'button',
            onclick: (ev) => {
              if (locked) return;
              locked = true;
              const btn = ev.currentTarget;
              const all = $$('.choice-btn', opts);
              if (ci === q.answer) {
                score++;
                btn.classList.add('correct');
                fb.className = 'feedback-box ok';
                fb.textContent = 'Correct. ' + q.explain;
              } else {
                btn.classList.add('picked-wrong');
                all[q.answer].classList.add('correct');
                fb.className = 'feedback-box retry-fb';
                fb.textContent = 'Look again. ' + q.explain;
              }
              fb.classList.remove('hidden');
              nextBtn.classList.remove('hidden');
            }
          }, ch))
        );

        wrap.append(
          head('Check what you learned'),
          h('div', { class: 'drill-head' },
            mono(q.label, q.kind === 'skill' ? '' : 'amber'),
            h('span', { class: 'muted small' }, 'Question ' + (qi + 1) + ' of ' + CHECKS.length)
          ),
          h('h2', { class: 'quiz-q' }, q.q),
          q.audio ? h('div', { class: 'btn-row check-audio' }, speakerBtn(() => say(q.audio), 'Hear the word', 'Hear the word')) : null,
          opts,
          fb,
          h('div', { class: 'btn-row' }, nextBtn)
        );
        if (q.audio && S().settings.autoplay !== false) setTimeout(() => { if (step === 5) Snd.play(q.audio); }, 300);
      }

      function finish() {
        const total = CHECKS.length;
        const stars = score === total ? 3 : score >= total - 1 ? 2 : 1;
        recordActivity('lesson_ep01', stars);
        const st = S();
        st.lessons.ep01 = { best: Math.max(score, (st.lessons.ep01 && st.lessons.ep01.best) || 0), last: score, total, stars };
        save();
        drawReward(score, total);
      }

      function drawReward(score, total) {
        wrap.innerHTML = '';
        wrap.append(
          h('section', { class: 'reward-card' },
            mono('Lesson 1 complete', 'amber'),
            h('h1', { class: 'sor-title' }, 'You read the road that never jams'),
            h('p', { class: 'sor-lead' }, 'You got ' + score + ' of ' + total + ' checks right. Lesson 1 is marked complete on your reading path.'),
            h('figure', { class: 'reward-fig' },
              h('img', { src: 'img/ep01-road.jpg', alt: 'Rows of ants crossing a wide pale track toward a low sun, all moving in the same direction' })
            ),
            h('div', { class: 'reward-sim' },
              h('h2', { class: 'reward-h' }, 'Try the ant traffic simulator'),
              h('p', { class: 'muted small' }, 'Change how many ants are on the path and watch whether the line jams.'),
              h('a', { class: 'btn-secondary sim-link', href: CFG.SIM_PAGE_URL, target: '_blank', rel: 'noopener noreferrer' }, 'Open the simulator', icon('external'))
            ),
            h('div', { class: 'btn-row sor-nav' },
              h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/') }, 'Back to reading path'),
              h('button', { class: 'btn-ghost', type: 'button', onclick: () => { qi = 0; score = 0; drawQ(); } }, 'Retake check')
            )
          )
        );
        window.scrollTo(0, 0);
      }

      if (isDone('lesson_ep01') && initialStep === 5 && !wrap.dataset.started) {
        // Always start the check fresh; reward shows after answering.
      }
      drawQ();
      shell(wrap);
    }

    function render() {
      if (step === 0) renderHook();
      else if (step === 1) renderMap();
      else if (step === 2) renderChain();
      else if (step === 3) renderRead();
      else if (step === 4) renderSpell();
      else renderCheck();
    }

    render();
  }

  window.addEventListener('scroll', () => {}, { passive: true });
  document.addEventListener('pointerdown', (ev) => {
    if (pop && !pop.contains(ev.target) && !(ev.target.closest && ev.target.closest('.tap-rw'))) closePop();
  }, true);

  window.ASR_LESSON1 = { renderLesson1, PASSAGE, HELP };
})();
