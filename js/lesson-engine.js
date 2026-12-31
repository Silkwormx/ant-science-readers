/* Generalized 6-step Science of Reading lesson engine for all built lessons.
   Steps: 1 Hook, 2 Map, 3 Chain (word chain + power words + syllable preview),
   4 Read (student reads first, tap any word for help + optional read-along),
   5 Spell (dictation), 6 Check (2 skill + 2 meaning questions). */
(function () {
  'use strict';
  const { CFG, h, $, $$, icon, S, save, recordActivity, isDone, Snd, speakerBtn, shuffle } = window.ASR;

  const STEPS = ['Hook', 'Map', 'Chain', 'Read', 'Spell', 'Check'];
  let pop = null;
  const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');

  function say(src, opts) {
    Snd.manual = true;
    let r;
    try { r = Snd.play(src, Object.assign({ manual: true }, opts || {})); } finally { Snd.manual = false; }
    return r;
  }

  function mono(text, cls) { return h('span', { class: 'hud-label' + (cls ? ' ' + cls : '') }, text); }

  function renderLesson(root, lessonId, initialStep, nav) {
    const built = window.ASR_DATA.unit1.lessons;
    const meta = built.find((l) => l.code === lessonId || l.id === lessonId);
    const L = meta && (window.ASR_LESSONS || {})[meta.id];
    if (!L) { nav('#/'); return; }

    let step = Math.max(0, Math.min(5, initialStep || 0));
    const mapDone = new Set();
    let mapIdx = 0;
    let chainIdx = 0;
    const chainDone = new Set();
    let spellIdx = 0;
    const spellDone = new Set();

    const wordAudio = (w) => 'audio/' + L.wordPrefix + '_' + norm(w) + '.mp3';

    function closePop() { if (pop) { pop.remove(); pop = null; } }

    function goStep(n) {
      closePop();
      Snd.stop();
      step = n;
      render();
      window.scrollTo(0, 0);
    }

    function shell(body) {
      root.innerHTML = '';
      const bar = h('header', { class: 'lesson-bar' },
        h('button', { class: 'btn-ghost', type: 'button', onclick: () => { closePop(); Snd.stop(); nav('#/'); } }, icon('back'), 'Home'),
        h('div', { class: 'lesson-bar-mid' },
          mono('Lesson ' + meta.code + ' · ' + L.topicLabel),
          h('strong', { class: 'lesson-bar-title' }, L.title)
        ),
        h('span', { class: 'step-count' }, (step + 1) + ' / ' + STEPS.length)
      );

      const rail = h('nav', { class: 'step-rail', 'aria-label': 'Lesson steps' },
        STEPS.map((name, i) => h('button', {
          class: 'step-pill' + (i === step ? ' active' : '') + (i < step ? ' visited' : ''),
          type: 'button',
          'aria-current': i === step ? 'step' : null,
          onclick: () => goStep(i)
        }, h('span', { class: 'step-num' }, String(i + 1)), h('span', { class: 'step-lbl' }, name)))
      );

      root.append(bar, rail, body);
    }

    function head(title, sub) {
      return h('div', { class: 'sor-head' },
        h('h1', { class: 'sor-title' }, title),
        sub ? h('p', { class: 'sor-sub' }, sub) : null
      );
    }

    function navRow(backStep, nextLabel, onNext) {
      return h('div', { class: 'btn-row sor-nav' },
        backStep != null
          ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => goStep(backStep) }, 'Back')
          : null,
        h('button', { class: 'btn-primary', type: 'button', onclick: onNext }, nextLabel)
      );
    }

    function boxes(items, opts) {
      opts = opts || {};
      return h('div', { class: 'snd-boxes' + (opts.cls ? ' ' + opts.cls : ''), role: 'group', 'aria-label': 'Sound boxes' },
        items.map((txt, i) => {
          const isSlot = opts.slot === i;
          const isActive = opts.active === i;
          const isFilled = !!txt;
          return h('div', {
            class: 'snd-box' + (isFilled ? ' filled' : '') + (isActive ? ' active' : '') + (isSlot ? ' slot' : '') + (txt && txt.length > 1 ? ' wide' : '')
          }, isSlot && !txt ? '?' : (txt || ''));
        })
      );
    }

    /* ---------------- STEP 1: Hook & Skill ---------------- */
    function renderHook() {
      const fig = h('figure', { class: 'hud-figure' },
        h('img', { src: L.hookImg, alt: L.hookAlt }),
        h('figcaption', { class: 'hud-cap' }, L.hookCaption)
      );

      const skillCard = h('section', { class: 'sor-card skill-card' },
        h('div', { class: 'card-top' }, mono('Today’s reading skill'), mono(L.skillBadge, 'amber')),
        h('h2', { class: 'sor-h2' }, L.skillTitle),
        h('p', { class: 'sor-copy' }, L.skillExplain),
        h('div', { class: 'example-strip' },
          L.skillExamples.map((ex) => h('button', {
            class: 'ex-chip', type: 'button',
            onclick: () => say(wordAudio(ex))
          }, icon('speaker'), ex))
        )
      );

      shell(h('section', { class: 'sor-panel' },
        head(L.title, L.hookLead),
        fig,
        h('div', { class: 'hook-audio-row' },
          speakerBtn(() => say(L.hookAudio), 'Hear the intro', 'Hear the intro'),
          h('span', { class: 'muted small' }, L.hookAudioNote)
        ),
        skillCard,
        navRow(null, 'Map the sounds', () => goStep(1))
      ));
    }

    /* ---------------- STEP 2: Map the Sounds ---------------- */
    function renderMap() {
      const item = L.mapWords[mapIdx];
      const target = item.g;
      const built = [];
      const usedTiles = [];
      let solved = mapDone.has(mapIdx);

      const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' },
        solved ? item.word + ' — ' + target.join(' · ') + '. Tap Blend to hear it smoothly.' : 'Listen to the word, then tap one tile for each sound.'
      );
      const boxRow = boxes(solved ? target : target.map(() => ''), { active: solved ? -1 : 0, cls: solved ? 'lit-all' : '' });
      const pool = shuffle(target.concat(item.extra));
      const tileRow = h('div', { class: 'tile-row', role: 'group', 'aria-label': 'Sound tiles' });
      const clearBtn = h('button', { class: 'btn-secondary', type: 'button', disabled: solved }, 'Clear');
      const blendBtn = h('button', {
        class: 'btn-primary' + (solved ? '' : ' hidden'), type: 'button',
        onclick: () => {
          boxRow.classList.remove('sweep');
          void boxRow.offsetWidth;
          boxRow.classList.add('sweep');
          say(wordAudio(item.word));
        }
      }, icon('speaker'), 'Blend: ' + item.word);

      const nextWordBtn = h('button', {
        class: 'btn-secondary' + (solved ? '' : ' hidden'), type: 'button',
        onclick: () => {
          if (mapIdx + 1 < L.mapWords.length) { mapIdx++; render(); }
          else goStep(2);
        }
      }, mapIdx + 1 < L.mapWords.length ? 'Next word' : 'Go to word chain');

      function draw() {
        $$('.snd-box', boxRow).forEach((bx, i) => {
          bx.textContent = built[i] || '';
          bx.classList.toggle('filled', !!built[i]);
          bx.classList.toggle('active', i === built.length);
          bx.classList.toggle('wide', (built[i] || '').length > 1);
        });
      }

      function judge() {
        if (built.join('') === target.join('')) {
          mapDone.add(mapIdx);
          solved = true;
          boxRow.classList.add('lit-all', 'sweep');
          status.textContent = item.word + ' — ' + target.join(' · ') + '. Nice mapping.';
          $$('.letter-tile', tileRow).forEach((x) => { x.disabled = true; });
          clearBtn.disabled = true;
          blendBtn.classList.remove('hidden');
          nextWordBtn.classList.remove('hidden');
          say(wordAudio(item.word));
        } else {
          boxRow.classList.add('retry');
          setTimeout(() => boxRow.classList.remove('retry'), 550);
          status.textContent = 'Close. Tap Clear and try each sound in order.';
        }
      }

      pool.forEach((t) => {
        const b = h('button', { class: 'letter-tile', type: 'button', 'aria-label': 'Tile ' + t, disabled: solved }, t);
        b.addEventListener('click', () => {
          if (solved || built.length >= target.length) return;
          built.push(t);
          usedTiles.push(b);
          b.classList.add('used');
          b.disabled = true;
          draw();
          if (built.length === target.length) judge();
        });
        tileRow.append(b);
      });

      clearBtn.addEventListener('click', () => {
        if (solved) return;
        built.length = 0;
        usedTiles.forEach((b) => { b.classList.remove('used'); b.disabled = false; });
        usedTiles.length = 0;
        draw();
        status.textContent = 'Listen to the word, then tap one tile for each sound.';
      });

      const dots = h('div', { class: 'word-dots-row', 'aria-label': 'Word ' + (mapIdx + 1) + ' of ' + L.mapWords.length },
        L.mapWords.map((w, i) => h('button', {
          class: 'word-dot' + (i === mapIdx ? ' active' : '') + (mapDone.has(i) ? ' done' : ''),
          type: 'button', 'aria-label': 'Word ' + (i + 1),
          onclick: () => { mapIdx = i; render(); }
        }, mapDone.has(i) ? w.word : String(i + 1)))
      );

      shell(h('section', { class: 'sor-panel' },
        head('Map the sounds', L.mapSub || 'One box per sound. Some sounds take two letters in one box.'),
        dots,
        h('div', { class: 'map-stage' },
          h('div', { class: 'map-listen' },
            speakerBtn(() => say(wordAudio(item.word)), 'Hear ' + item.word, 'Hear the word'),
            mono('Word ' + (mapIdx + 1) + ' of ' + L.mapWords.length + ' · ' + target.length + ' sounds')
          ),
          boxRow,
          tileRow,
          status,
          h('div', { class: 'btn-row map-actions' }, clearBtn, blendBtn, nextWordBtn)
        ),
        navRow(0, 'Word chain and power words', () => goStep(2))
      ));
    }

    /* ---------------- STEP 3: Word Chain, Power Words & Syllables ---------------- */
    function renderChain() {
      const c = L.chain[chainIdx];
      const done = chainDone.has(chainIdx);
      const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' },
        done ? 'Made: ' + c.word + '.' : c.say
      );
      const prompt = h('p', { class: 'chain-prompt' },
        'Make ', h('strong', null, c.word), '. ', c.say
      );

      let shown;
      if (done) shown = c.to;
      else if (c.change === 'add') {
        shown = c.from.slice();
        shown.splice(c.at, 0, '');
      } else {
        shown = c.from.slice();
        shown[c.at] = '';
      }

      const boxRow = boxes(shown, { slot: done ? -1 : c.at, cls: done ? 'lit-all' : '' });
      const tileRow = h('div', { class: 'tile-row', role: 'group', 'aria-label': 'Letter tiles' },
        shuffle(c.choices).map((t) => h('button', {
          class: 'letter-tile', type: 'button', 'aria-label': 'Tile ' + t, disabled: done,
          onclick: (ev) => {
            const btn = ev.currentTarget;
            if (t === c.tile) {
              chainDone.add(chainIdx);
              render();
              const nb = $('.snd-boxes');
              if (nb) nb.classList.add('sweep');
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
        onclick: () => { if (chainIdx + 1 < L.chain.length) { chainIdx++; render(); } }
      }, chainIdx + 1 < L.chain.length ? 'Next change' : 'Chain complete');
      if (chainIdx + 1 >= L.chain.length && done) nextBtn.classList.add('hidden');

      const chainTrack = h('ol', { class: 'chain-track', 'aria-label': 'Word chain' },
        [L.chainStart].concat(L.chain.map((x) => x.word)).map((w, i) => {
          const reached = i === 0 || chainDone.has(i - 1);
          return h('li', { class: 'chain-node' + (reached ? ' reached' : '') + (i === chainIdx + 1 ? ' current' : '') }, w);
        })
      );

      const chainCard = h('section', { class: 'sor-card' },
        h('div', { class: 'card-top' },
          mono('Word chain'),
          h('span', { class: 'muted small' }, 'Change ' + (chainIdx + 1) + ' of ' + L.chain.length)
        ),
        chainTrack,
        h('div', { class: 'chain-prompt-row' },
          prompt,
          speakerBtn(() => say(L.chainAudioPrefix + (chainIdx + 1) + '.mp3'), 'Hear the instruction', 'Hear it')
        ),
        boxRow,
        tileRow,
        status,
        h('div', { class: 'btn-row map-actions' },
          chainIdx > 0 ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => { chainIdx--; render(); } }, 'Previous') : null,
          nextBtn
        )
      );

      function powerCard(pw) {
        return h('div', { class: 'power-card' },
          h('div', { class: 'power-word', 'aria-label': pw.word },
            pw.parts.map((p, i) => h('span', { class: 'power-part' + (i === pw.trickyIdx ? ' tricky' : '') }, p))
          ),
          h('p', { class: 'power-note' }, h('span', { class: 'tricky-key' }, 'Tricky part'), ' ', pw.note),
          pw.meaning ? h('p', { class: 'muted small' }, pw.meaning) : null,
          speakerBtn(() => say(wordAudio(pw.word)), 'Hear ' + pw.word, 'Hear ' + pw.word)
        );
      }

      const power = h('section', { class: 'sor-card' },
        h('div', { class: 'card-top' }, mono('Power words', 'amber'), h('span', { class: 'muted small' }, 'Learn these before you read')),
        h('p', { class: 'sor-copy' }, L.powerIntro),
        h('div', { class: 'power-grid' }, L.powerWords.map(powerCard))
      );

      function syllCard(sy) {
        const halves = sy.parts.map((p, idx) => h('button', {
          class: 'syll-half', type: 'button', 'aria-label': 'Syllable ' + p,
          onclick: (ev) => {
            $$('.syll-half', ev.currentTarget.parentNode).forEach((x) => x.classList.remove('lit'));
            ev.currentTarget.classList.add('lit');
            say(wordAudio(p));
          }
        }, h('span', { class: 'syll-half-text' }, p), h('span', { class: 'syll-half-tag' }, (sy.tags && sy.tags[idx]) || 'part')));
        return h('div', { class: 'syll-card' },
          h('div', { class: 'syll-split' }, halves[0], h('span', { class: 'syll-dot', 'aria-hidden': 'true' }, '·'), halves[1]),
          speakerBtn(() => say(wordAudio(sy.word)), 'Hear ' + sy.word, 'Hear ' + sy.word)
        );
      }

      const syll = h('section', { class: 'sor-card' },
        h('div', { class: 'card-top' }, mono('Two-syllable preview'), h('span', { class: 'muted small' }, 'Tap each half')),
        h('p', { class: 'sor-copy' }, L.syllIntro),
        h('div', { class: 'syll-grid' }, L.syllables.map(syllCard))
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
    function chunkView(word) {
      const info = L.help[word] || { g: word.split('') };
      const wrap = h('div', { class: 'pop-chunks', 'aria-label': word + ' broken into parts' });
      if (info.s) {
        info.s.forEach((p, i) => {
          if (i) wrap.append(h('span', { class: 'pop-sep', 'aria-hidden': 'true' }, '·'));
          wrap.append(h('span', { class: 'pop-chunk syll' }, p));
        });
      } else {
        info.g.forEach((g, i) => {
          if (i) wrap.append(h('span', { class: 'pop-sep', 'aria-hidden': 'true' }, '·'));
          wrap.append(h('span', { class: 'pop-chunk' + (info.t && info.t === g ? ' tricky' : '') }, g));
        });
      }
      return { wrap, info };
    }

    function openHelp(btn, rawWord) {
      closePop();
      const w = norm(rawWord);
      if (!w) return;
      const { wrap, info } = chunkView(w);

      const soundOutBtn = h('button', {
        class: 'btn-secondary', type: 'button',
        onclick: async () => {
          const chunks = $$('.pop-chunk', wrap);
          if (info.s) {
            for (let i = 0; i < chunks.length; i++) {
              chunks.forEach((x) => x.classList.remove('on'));
              chunks[i].classList.add('on');
              await say(wordAudio(info.s[i]));
            }
            chunks.forEach((x) => x.classList.remove('on'));
            await say(wordAudio(w));
          } else {
            for (let i = 0; i < chunks.length; i++) {
              chunks.forEach((x) => x.classList.remove('on'));
              chunks[i].classList.add('on');
              await new Promise((r) => setTimeout(r, 220));
            }
            chunks.forEach((x) => x.classList.remove('on'));
            await say(wordAudio(w), { rate: 0.8 });
          }
        }
      }, icon('speaker'), 'Sound it out');

      const smoothBtn = h('button', {
        class: 'btn-secondary', type: 'button',
        onclick: () => say(wordAudio(w))
      }, icon('speaker'), 'Read smooth');

      const closeBtn = h('button', {
        class: 'btn-icon', type: 'button', 'aria-label': 'Close word help',
        onclick: closePop
      }, icon('close'));

      const el = h('div', { class: 'micro-pop', role: 'dialog', 'aria-label': 'Word help for ' + rawWord },
        h('div', { class: 'micro-head' },
          h('div', null, mono(info.s ? 'Syllables' : 'Sounds'), h('strong', { class: 'micro-word' }, rawWord.replace(/[^A-Za-z'-]/g, ''))),
          closeBtn
        ),
        wrap,
        info.note ? h('p', { class: 'micro-note' }, info.note) : null,
        info.meaning ? h('p', { class: 'micro-meaning' }, info.meaning) : null,
        h('div', { class: 'micro-actions' }, soundOutBtn, smoothBtn)
      );

      document.body.append(el);
      pop = el;

      const r = btn.getBoundingClientRect();
      const pr = el.getBoundingClientRect();
      const left = Math.max(12, Math.min(window.innerWidth - pr.width - 12, r.left + r.width / 2 - pr.width / 2));
      const aboveTop = r.top + window.scrollY - pr.height - 12;
      const below = aboveTop < window.scrollY + 12;
      const top = below ? r.bottom + window.scrollY + 12 : aboveTop;
      el.style.left = left + 'px';
      el.style.top = top + 'px';
      el.style.setProperty('--arrow-x', Math.max(18, Math.min(pr.width - 18, r.left + r.width / 2 - left)) + 'px');
      if (below) el.classList.add('below');
      say(wordAudio(w));
    }

    function renderRead() {
      const spans = [];
      const passageEl = h('article', { class: 'sor-passage', 'aria-label': L.title },
        L.passage.map((para) => {
          const p = h('p', { class: 'sor-para' });
          para.split(/(\s+)/).forEach((tok) => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { p.append(document.createTextNode(tok)); return; }
            const btn = h('button', {
              class: 'rword', type: 'button',
              onclick: (ev) => { ev.stopPropagation(); openHelp(btn, tok); }
            }, tok);
            spans.push(btn);
            p.append(btn);
          });
          return p;
        })
      );

      const timings = (window.ASR_TIMINGS && window.ASR_TIMINGS[L.id]) || [];

      function playAlong(rate) {
        closePop();
        Snd.stop();
        spans.forEach((s) => s.classList.remove('active'));
        Snd.manual = true;
        try {
          Snd.play(L.passageAudio, {
            manual: true, rate,
            onTime: (t) => {
              let idx = -1;
              for (let i = 0; i < timings.length; i++) {
                if (t >= timings[i][1] - 0.03 && t <= timings[i][2] + 0.08) { idx = i; break; }
              }
              spans.forEach((s, k) => s.classList.toggle('active', k === idx));
            },
            onEnd: () => spans.forEach((s) => s.classList.remove('active'))
          });
        } finally { Snd.manual = false; }
      }

      const withMe = h('button', { class: 'btn-secondary', type: 'button', onclick: () => playAlong(0.85) }, icon('speaker'), 'Read with me (0.85x)');
      const smooth = h('button', { class: 'btn-secondary', type: 'button', onclick: () => playAlong(1.0) }, icon('speaker'), 'Hear it smooth (1.0x)');
      const readMsg = h('span', { class: 'muted small', role: 'status' }, '');
      const readKey = L.id + '_sor';
      const readBtn = h('button', {
        class: 'btn-secondary' + ((S().reads && S().reads[readKey]) ? ' is-done' : ''), type: 'button',
        onclick: () => {
          const st = S();
          if (!st.reads) st.reads = {};
          st.reads[readKey] = (st.reads[readKey] || 0) + 1;
          save();
          readBtn.classList.add('is-done');
          readMsg.textContent = 'Saved. Nice reading.';
        }
      }, icon('check'), 'I read it');

      shell(h('section', { class: 'sor-panel', onclick: () => closePop() },
        head(L.title, 'Read it yourself first. Tap any word you get stuck on for help.'),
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
      const item = L.spell[spellIdx];
      const target = item.g;
      const built = [];
      const usedTiles = [];
      let misses = 0;
      const solved = spellDone.has(spellIdx);

      const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' },
        solved ? 'Spelled: ' + item.word + '.' : 'Listen, then tap the tiles to spell the word.'
      );
      const boxRow = boxes(solved ? target : target.map(() => ''), { active: solved ? -1 : 0, cls: solved ? 'lit-all' : '' });
      const tileRow = h('div', { class: 'tile-row', role: 'group', 'aria-label': 'Letter tiles' });
      const clearBtn = h('button', { class: 'btn-secondary', type: 'button', disabled: solved }, 'Clear');
      const nextBtn = h('button', { class: 'btn-primary' + (solved ? '' : ' hidden'), type: 'button' },
        spellIdx + 1 < L.spell.length ? 'Next word' : 'Go to the check'
      );

      function draw() {
        $$('.snd-box', boxRow).forEach((bx, i) => {
          bx.textContent = built[i] || '';
          bx.classList.toggle('filled', !!built[i]);
          bx.classList.toggle('active', i === built.length);
          bx.classList.toggle('wide', (built[i] || '').length > 1);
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

      clearBtn.addEventListener('click', () => {
        if (spellDone.has(spellIdx)) return;
        built.length = 0;
        usedTiles.forEach((b) => { b.classList.remove('used'); b.disabled = false; });
        usedTiles.length = 0;
        draw();
        status.textContent = 'Listen, then tap the tiles to spell the word.';
      });

      nextBtn.addEventListener('click', () => {
        if (spellIdx + 1 < L.spell.length) { spellIdx++; render(); window.scrollTo(0, 0); }
        else goStep(5);
      });

      const dots = h('div', { class: 'word-dots-row', 'aria-label': 'Spelling word ' + (spellIdx + 1) + ' of ' + L.spell.length },
        L.spell.map((w, i) => h('button', {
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
            speakerBtn(() => say(L.spellAudioPrefix + item.word + '.mp3'), 'Hear the word and sentence', 'Hear word and sentence'),
            mono('Word ' + (spellIdx + 1) + ' of ' + L.spell.length)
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

    /* ---------------- STEP 6: Check & Finish ---------------- */
    function renderCheck() {
      let qi = 0;
      let score = 0;
      const wrap = h('section', { class: 'sor-panel' });

      function drawQ() {
        wrap.innerHTML = '';
        const q = L.checks[qi];
        let locked = false;
        const fb = h('div', { class: 'feedback-box hidden', role: 'status' });
        const nextBtn = h('button', {
          class: 'btn-primary hidden', type: 'button',
          onclick: () => { qi++; if (qi < L.checks.length) drawQ(); else finish(); }
        }, qi + 1 < L.checks.length ? 'Next question' : 'See results');

        const opts = h('div', { class: 'choice-stack' },
          q.choices.map((ch, idx) => h('button', {
            class: 'choice-btn' + (q.kind === 'skill' ? ' read-choice' : ''), type: 'button',
            onclick: (ev) => {
              if (locked) return;
              const btn = ev.currentTarget;
              if (idx === q.answer) {
                locked = true;
                score++;
                btn.classList.add('picked-right');
                fb.className = 'feedback-box';
                fb.textContent = 'Correct. ' + q.explain;
                nextBtn.classList.remove('hidden');
              } else {
                btn.classList.add('picked-wrong');
                btn.disabled = true;
                fb.className = 'feedback-box retry-fb';
                fb.textContent = 'Not that one. Try another choice.';
              }
            }
          }, ch))
        );

        wrap.append(
          head('Quick check', 'Question ' + (qi + 1) + ' of ' + L.checks.length + ' · ' + q.label),
          q.audio ? h('div', { class: 'check-audio' }, speakerBtn(() => say(q.audio), 'Hear the word', 'Hear the word')) : null,
          h('p', { class: 'sor-copy' }, q.q),
          opts,
          fb,
          h('div', { class: 'btn-row sor-nav' },
            qi === 0 ? h('button', { class: 'btn-secondary', type: 'button', onclick: () => goStep(4) }, 'Back') : null,
            nextBtn
          )
        );
      }

      function finish() {
        recordActivity('lesson_' + L.id, score >= 3 ? 3 : 2);
        wrap.innerHTML = '';
        const nextId = L.nextId;
        wrap.append(
          head('Lesson ' + meta.code + ' complete', 'You practiced ' + L.skillTitle.toLowerCase() + ' and read ' + L.title + '.'),
          h('div', { class: 'reward-card' },
            h('figure', { class: 'reward-fig' }, h('img', { src: L.hookImg, alt: L.hookAlt })),
            h('div', { class: 'reward-sim' },
              h('h2', { class: 'reward-h' }, 'Score: ' + score + ' of ' + L.checks.length),
              h('p', { class: 'small muted' }, L.finishNote),
              L.simUrl
                ? h('a', { class: 'btn-secondary', href: L.simUrl, target: '_blank', rel: 'noopener noreferrer' }, 'Open Ant Traffic Simulator')
                : null
            )
          ),
          h('div', { class: 'btn-row sor-nav' },
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'Practice Games'),
            nextId
              ? h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/lesson/' + built.find((l) => l.id === nextId).code) }, 'Start Lesson ' + built.find((l) => l.id === nextId).code)
              : h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/') }, 'Back to Home')
          )
        );
      }

      shell(wrap);
      drawQ();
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

  window.ASR_LESSON_ENGINE = { renderLesson };
})();
