/* Code Lab Spelling Games — Sound Box Fix, Pattern Choice, Spelling Detective, and Review List.
   Data comes exclusively from window.ASR_SPELLING (generated from data/spelling-games.json).
   Tone: older kids, teens, and adults. No streaks, scores, countdowns, or babyish UI. */
(function () {
  'use strict';
  const { h, $, $$, icon, S, save, Snd, speakerBtn, shuffle } = window.ASR;

  const VOWEL_GRAPHEMES = new Set([
    'a', 'e', 'i', 'o', 'u', 'y',
    'ai', 'ay', 'ee', 'ea', 'ey', 'oa', 'ow', 'oe', 'ie', 'igh',
    'oo', 'ew', 'ui', 'ue', 'au', 'aw', 'augh', 'oi', 'oy', 'ou',
    'ei', 'eigh', 'ough', 'ar', 'or', 'er', 'ir', 'ur', 'air', 'are', 'ear'
  ]);

  const SOUND_LABELS = {
    a: '/a/', ai: 'long /a/', air: '/air/', ar: '/ar/', are: '/air/',
    au: '/aw/', augh: '/aw/', aw: '/aw/', ay: 'long /a/',
    b: '/b/', c: '/k/ or /s/', ch: '/ch/', ck: '/k/', d: '/d/', dge: '/j/',
    e: '/e/', ea: '/ee/ or /e/', ear: '/ear/', ed: '-ed', ee: 'long /e/',
    ei: 'long /a/', eigh: 'long /a/', er: '/er/', es: '-es', est: '-est',
    ew: '/oo/', ey: 'long /e/', f: '/f/', ff: '/f/', g: '/g/ or /j/',
    gn: '/n/', h: '/h/', i: '/i/', ie: 'long /i/', igh: 'long /i/',
    ing: '-ing', ir: '/er/', j: '/j/', k: '/k/', kn: '/n/',
    l: '/l/', ll: '/l/', ly: '-ly', m: '/m/', mb: '/m/', ment: '-ment',
    n: '/n/', ng: '/ng/', nk: '/nk/', o: '/o/', oa: 'long /o/', oe: 'long /o/',
    oi: '/oi/', oo: '/oo/', or: '/or/', ou: '/ow/', ough: '/ough/',
    ow: '/ow/ or long /o/', oy: '/oi/', p: '/p/', qu: '/kw/', r: '/r/',
    s: '/s/', sh: '/sh/', ss: '/s/', t: '/t/', tch: '/ch/', th: '/th/',
    tion: '/shun/', ture: '/cher/', u: '/u/', ue: '/oo/', ui: '/oo/',
    ur: '/er/', v: '/v/', w: '/w/', wh: '/w/', wr: '/r/', x: '/ks/', y: '/y/'
  };

  /* Fallback phoneme-grapheme maps ONLY for the 5 detective words that lack a unit.words entry in JSON. */
  const DETECTIVE_FALLBACK_MAPS = {
    make: ['m', 'a', 'k', 'e'],
    live: ['l', 'i', 'v', 'e'],
    keep: ['k', 'ee', 'p'],
    jaws: ['j', 'aw', 's'],
    larval: ['l', 'ar', 'v', 'a', 'l']
  };

  const normWord = (w) => String(w || '').toLowerCase().replace(/[^a-z]/g, '');
  const wordAudio = (w) => 'audio/w_' + normWord(w) + '.mp3';
  const phonemeAudio = (g, entry, index) => window.ASR_SOUND(normWord(g), entry, index);

  function getUnits() {
    return (window.ASR_SPELLING && window.ASR_SPELLING.units) || [];
  }

  function getUnit(unitNum) {
    const n = parseInt(unitNum, 10) || 1;
    const u = getUnits().find((x) => x.n === n) || getUnits()[0] || null;
    if (!u) return null;
    const su = window.ASR_SCOPE && window.ASR_SCOPE.units && window.ASR_SCOPE.units.find((x) => x.n === u.n);
    return Object.assign({ patterns: (su && su.patterns) || '' }, u);
  }

  function findWordEntry(word, preferredUnitNum) {
    const target = normWord(word);
    const units = getUnits();
    if (preferredUnitNum) {
      const pu = getUnit(preferredUnitNum);
      const hit = pu && (pu.words || []).find((w) => normWord(w.word) === target);
      if (hit) return { entry: hit, unit: pu };
    }
    for (const u of units) {
      const hit = (u.words || []).find((w) => normWord(w.word) === target);
      if (hit) return { entry: hit, unit: u };
    }
    const fb = DETECTIVE_FALLBACK_MAPS[target];
    if (fb) return { entry: { word: target, map: fb, level: 'core' }, unit: getUnit(preferredUnitNum || 1) };
    return { entry: { word: target, map: target.split(''), level: 'core' }, unit: getUnit(preferredUnitNum || 1) };
  }

  function findDetectiveSentenceAudio(word, unit) {
    if (!unit || !unit.detective) return null;
    const target = normWord(word);
    for (let i = 0; i < unit.detective.length; i++) {
      const det = unit.detective[i];
      if ((det.errors || []).some((e) => normWord(e.right) === target)) {
        return 'audio/det_u' + unit.n + '_' + i + '.mp3';
      }
    }
    return null;
  }

  function findDictationSentenceAudio(word, unit) {
    if (!unit || !unit.dictation) return null;
    const target = normWord(word);
    for (let i = 0; i < unit.dictation.length; i++) {
      const tokens = String(unit.dictation[i].sentence || '').toLowerCase().match(/[a-z]+/g) || [];
      if (tokens.includes(target)) return 'audio/dict_u' + unit.n + '_' + i + '.mp3';
    }
    return null;
  }

  function playDictation(word, unit) {
    const wSrc = wordAudio(word);
    const midSrc = findDictationSentenceAudio(word, unit) || findDetectiveSentenceAudio(word, unit) || 'audio/prompt_spell.mp3';
    return Snd.seq([wSrc, midSrc, wSrc], 180);
  }

  function sayManual(src) {
    Snd.manual = true;
    try { return Snd.play(src, { manual: true }); } finally { Snd.manual = false; }
  }

  /* ======================================================================
     REVIEW LIST SCHEDULER
     Session definition: one visit to Code Lab. A session counter stored in
     localStorage increments by 1 once per browser visit (guarded by
     sessionStorage so page reloads stay in the same session).
     Spacing:
       - Missed word -> due next session (+1)
       - 1st correct in a due session -> due +2 sessions
       - 2nd correct in a separate due session -> due +4 sessions
       - 3rd correct in a separate due session -> removed from Review List
       - Missed again at any point -> stays on list, resets to due next session (+1)
     ====================================================================== */
  function createReviewState() {
    return { session: 1, items: {} };
  }

  function ensureReviewStore() {
    const st = S();
    if (!st.review || typeof st.review !== 'object') {
      st.review = createReviewState();
    }
    if (!st.review.items || typeof st.review.items !== 'object') {
      st.review.items = {};
    }
    if (typeof st.review.session !== 'number' || st.review.session < 1) {
      st.review.session = 1;
    }
    try {
      if (!sessionStorage.getItem('asr_review_session_counted')) {
        if (Object.keys(st.review.items).length > 0 || localStorage.getItem('asr_review_seen')) {
          st.review.session += 1;
        }
        localStorage.setItem('asr_review_seen', '1');
        sessionStorage.setItem('asr_review_session_counted', '1');
        save();
      }
    } catch (e) { /* storage restricted */ }
    return st.review;
  }

  function normalizeErrorType(type) {
    if (type === 'missing letters') return 'missing letter';
    return type || 'wrong grapheme';
  }

  function recordMiss(reviewState, word, unitNum, errorType) {
    const key = normWord(word);
    if (!key) return null;
    const nowSession = reviewState.session || 1;
    const prev = reviewState.items[key];
    reviewState.items[key] = {
      word: String(word).toLowerCase(),
      unit: unitNum || (prev && prev.unit) || 1,
      errorType: normalizeErrorType(errorType),
      correctCount: 0,
      lastCorrectSession: null,
      addedSession: prev ? prev.addedSession : nowSession,
      dueSession: nowSession + 1
    };
    return reviewState.items[key];
  }

  function recordCorrect(reviewState, word) {
    const key = normWord(word);
    const item = reviewState.items[key];
    if (!item) return { status: 'not-listed' };
    const nowSession = reviewState.session || 1;
    if (nowSession < item.dueSession) {
      return { status: 'not-due', item };
    }
    if (item.lastCorrectSession === nowSession) {
      return { status: 'same-session', item };
    }
    item.correctCount = (item.correctCount || 0) + 1;
    item.lastCorrectSession = nowSession;
    if (item.correctCount >= 3) {
      delete reviewState.items[key];
      return { status: 'graduated', word: key };
    }
    const gap = item.correctCount === 1 ? 2 : 4;
    item.dueSession = nowSession + gap;
    return { status: 'scheduled', item, nextGap: gap };
  }

  function getDue(reviewState, unitFilter) {
    const nowSession = reviewState.session || 1;
    return Object.values(reviewState.items || {})
      .filter((it) => nowSession >= it.dueSession && (!unitFilter || it.unit === unitFilter))
      .sort((a, b) => a.dueSession - b.dueSession || a.unit - b.unit || a.word.localeCompare(b.word));
  }

  function getAll(reviewState, unitFilter) {
    return Object.values(reviewState.items || {})
      .filter((it) => !unitFilter || it.unit === unitFilter)
      .sort((a, b) => a.dueSession - b.dueSession || a.unit - b.unit || a.word.localeCompare(b.word));
  }

  function advanceSession(reviewState) {
    reviewState.session = (reviewState.session || 1) + 1;
    return reviewState.session;
  }

  function saveMissToStore(word, unitNum, errorType) {
    const rev = ensureReviewStore();
    recordMiss(rev, word, unitNum, errorType);
    save();
  }

  function saveCorrectToStore(word) {
    const rev = ensureReviewStore();
    const res = recordCorrect(rev, word);
    save();
    return res;
  }

  /* ======================================================================
     SOUND BOX FIX COMPARISON ENGINE
     Implements all 6 comparison rules from SPELLING-GAMES.md:
       missing sound, wrong grapheme, wrong vowel, missing letter,
       extra letter, wrong order.
     ====================================================================== */
  function isSubsequence(sub, full) {
    if (!sub || sub.length >= full.length) return false;
    let j = 0;
    for (let i = 0; i < full.length && j < sub.length; i++) {
      if (full[i] === sub[j]) j++;
    }
    return j === sub.length;
  }

  function classifySlotMismatch(actual, expected) {
    if (!actual) return 'missing sound';
    if (actual.length > expected.length && actual.includes(expected)) return 'extra letter';
    if (actual.length < expected.length && isSubsequence(actual, expected)) {
      // Spec example: 'back' spelled 'bak' -> k instead of ck is wrong grapheme, whereas 'c' for 'ck' or 'f' for 'ff' is missing letter.
      if (expected === 'ck' && actual === 'k') return 'wrong grapheme';
      return 'missing letter';
    }
    if (VOWEL_GRAPHEMES.has(actual) && VOWEL_GRAPHEMES.has(expected)) return 'wrong vowel';
    return 'wrong grapheme';
  }

  function sameMultiset(a, b) {
    if (a.length !== b.length) return false;
    const sa = a.slice().sort().join('|');
    const sb = b.slice().sort().join('|');
    return sa === sb;
  }

  function lcsPairs(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (a[i] === b[j]) dp[i][j] = 1 + dp[i + 1][j + 1];
        else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const pairs = [];
    let i = 0, j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
      else j++;
    }
    return pairs;
  }

  function compareAttempt(rawAttempt, correctMap, unitMistakes) {
    const attempt = (rawAttempt || []).map((t) => normWord(t));
    const expected = correctMap.map((g) => normWord(g));
    const targetWord = expected.join('');
    const attemptedWord = attempt.join('');

    if (attempt.length === expected.length && attempt.every((t, i) => t === expected[i])) {
      return {
        ok: true,
        errorType: null,
        firstFixIdx: -1,
        alignedAttempt: expected.slice(),
        boxes: expected.map((g) => ({ status: 'ok', expected: g, actual: g, errorType: null })),
        feedback: 'Correct: ' + targetWord + '.',
        soundToReplay: null
      };
    }

    const matchedMistake = (unitMistakes || []).find(
      (m) => normWord(m.correct) === targetWord && normWord(m.misspelling) === attemptedWord
    );

    const nonEmpty = attempt.filter(Boolean);

    // Rule: wrong order (same tiles or same letters in a different order)
    if (
      (attempt.length === expected.length && nonEmpty.length === expected.length && sameMultiset(attempt, expected)) ||
      (attemptedWord.length === targetWord.length && sameMultiset(attemptedWord.split(''), targetWord.split('')))
    ) {
      const boxes = expected.map((g, i) => {
        const act = attempt[i] || '';
        const ok = act === g;
        return { status: ok ? 'ok' : 'fix', expected: g, actual: act, errorType: ok ? null : 'wrong order' };
      });
      const firstFixIdx = boxes.findIndex((b) => b.status === 'fix');
      const sound = SOUND_LABELS[expected[firstFixIdx]] || ('/' + expected[firstFixIdx] + '/');
      return {
        ok: false,
        errorType: 'wrong order',
        firstFixIdx,
        alignedAttempt: boxes.map((b) => b.actual),
        boxes,
        feedback: (matchedMistake && matchedMistake.cue) || ('These sounds are out of order. Check box ' + (firstFixIdx + 1) + ' (' + sound + ').'),
        soundToReplay: expected[firstFixIdx]
      };
    }

    // Rule: extra box(es) added beyond correctMap length, or extra tile inserted
    if (nonEmpty.length > expected.length || attempt.length > expected.length) {
      const pairs = lcsPairs(nonEmpty, expected);
      const matchedAtt = new Set(pairs.map((p) => p[0]));
      const matchedExp = new Set(pairs.map((p) => p[1]));
      const boxes = [];
      let ei = 0;
      for (let ai = 0; ai < nonEmpty.length; ai++) {
        if (matchedAtt.has(ai)) {
          const targetIdx = pairs.find((p) => p[0] === ai)[1];
          while (ei < targetIdx) {
            boxes.push({ status: 'fix', expected: expected[ei], actual: '', errorType: 'missing sound' });
            ei++;
          }
          boxes.push({ status: 'ok', expected: expected[targetIdx], actual: nonEmpty[ai], errorType: null });
          ei = targetIdx + 1;
        } else if (ei < expected.length && !matchedExp.has(ei) && nonEmpty.length <= expected.length) {
          const et = classifySlotMismatch(nonEmpty[ai], expected[ei]);
          boxes.push({ status: 'fix', expected: expected[ei], actual: nonEmpty[ai], errorType: et });
          ei++;
        } else {
          boxes.push({ status: 'extra', expected: '', actual: nonEmpty[ai], errorType: 'extra letter' });
        }
      }
      while (ei < expected.length) {
        boxes.push({ status: 'fix', expected: expected[ei], actual: '', errorType: 'missing sound' });
        ei++;
      }
      const firstFixIdx = boxes.findIndex((b) => b.status !== 'ok');
      const primaryType = boxes[firstFixIdx].errorType;
      return {
        ok: false,
        errorType: matchedMistake ? normalizeErrorType(matchedMistake.type) : primaryType,
        firstFixIdx,
        alignedAttempt: boxes.map((b) => b.actual),
        boxes,
        feedback: (matchedMistake && matchedMistake.cue) || (
          primaryType === 'extra letter'
            ? 'Box ' + (firstFixIdx + 1) + ' has an extra tile ("' + boxes[firstFixIdx].actual + '"). Remove it and keep the other boxes.'
            : 'Check box ' + (firstFixIdx + 1) + '.'
        ),
        soundToReplay: boxes[firstFixIdx].expected || null
      };
    }

    // Rule: fewer non-empty tiles than expected -> align left-to-right so identical tiles stay in place
    if (nonEmpty.length < expected.length) {
      const pairs = lcsPairs(nonEmpty, expected);
      const aligned = new Array(expected.length).fill('');
      const usedAtt = new Set();
      for (const [ai, ei] of pairs) {
        aligned[ei] = nonEmpty[ai];
        usedAtt.add(ai);
      }
      // Place any remaining non-matched attempt tiles into leftover empty slots left-to-right
      for (let ai = 0; ai < nonEmpty.length; ai++) {
        if (usedAtt.has(ai)) continue;
        const slot = aligned.findIndex((v, idx) => !v && idx >= ai);
        const fallbackSlot = slot >= 0 ? slot : aligned.findIndex((v) => !v);
        if (fallbackSlot >= 0) aligned[fallbackSlot] = nonEmpty[ai];
      }
      const boxes = expected.map((g, i) => {
        const act = aligned[i];
        if (act === g) return { status: 'ok', expected: g, actual: act, errorType: null };
        const et = classifySlotMismatch(act, g);
        return { status: 'fix', expected: g, actual: act, errorType: et };
      });
      const firstFixIdx = boxes.findIndex((b) => b.status === 'fix');
      const primaryType = matchedMistake ? normalizeErrorType(matchedMistake.type) : boxes[firstFixIdx].errorType;
      const g = expected[firstFixIdx];
      const sound = SOUND_LABELS[g] || ('/' + g + '/');
      const defaultMsg = primaryType === 'missing sound'
        ? 'Box ' + (firstFixIdx + 1) + ' is missing the ' + sound + ' sound. Listen and fill just that box.'
        : 'Box ' + (firstFixIdx + 1) + ' is the ' + sound + ' sound. Fix just that box.';
      return {
        ok: false,
        errorType: primaryType,
        firstFixIdx,
        alignedAttempt: aligned,
        boxes,
        feedback: (matchedMistake && matchedMistake.cue) || defaultMsg,
        soundToReplay: g
      };
    }

    // Same number of filled boxes: compare position-by-position
    const boxes = expected.map((g, i) => {
      const act = attempt[i];
      if (act === g) return { status: 'ok', expected: g, actual: act, errorType: null };
      const et = classifySlotMismatch(act, g);
      return { status: 'fix', expected: g, actual: act, errorType: et };
    });
    const firstFixIdx = boxes.findIndex((b) => b.status === 'fix');
    const primaryType = matchedMistake ? normalizeErrorType(matchedMistake.type) : boxes[firstFixIdx].errorType;
    const g = expected[firstFixIdx];
    const sound = SOUND_LABELS[g] || ('/' + g + '/');
    const defaultMsg = primaryType === 'wrong vowel'
      ? 'Box ' + (firstFixIdx + 1) + ' is the vowel sound ' + sound + '. Fix just that box.'
      : primaryType === 'missing letter'
        ? 'Box ' + (firstFixIdx + 1) + ' is missing a letter for ' + sound + '. Fix just that box.'
        : 'Box ' + (firstFixIdx + 1) + ' is the ' + sound + ' sound. Fix just that box.';
    return {
      ok: false,
      errorType: primaryType,
      firstFixIdx,
      alignedAttempt: attempt.slice(),
      boxes,
      feedback: (matchedMistake && matchedMistake.cue) || defaultMsg,
      soundToReplay: g
    };
  }

  /* Build a tile bank containing all tiles for the word plus plausible distractors from the unit. */
  function buildTileBank(wordEntry, unit) {
    const needed = wordEntry.map.slice();
    const distractorSet = new Set();
    // Gather graphemes from the same unit's words and pattern choices
    for (const w of (unit && unit.words) || []) {
      for (const g of w.map || []) {
        if (!needed.includes(g)) distractorSet.add(g);
      }
    }
    for (const c of (unit && unit.choices) || []) {
      for (const opt of c.options || []) {
        const clean = normWord(opt);
        if (clean && clean.length <= 4 && !needed.includes(clean)) distractorSet.add(clean);
      }
    }
    // Always include close single-letter alternatives for common errors (e.g. k for ck, f for ff, vowels)
    for (const g of needed) {
      if (g === 'ck') distractorSet.add('k');
      if (g === 'ff') distractorSet.add('f');
      if (g === 'll') distractorSet.add('l');
      if (g === 'ss') distractorSet.add('s');
      if (g === 'tch') distractorSet.add('ch');
      if (g === 'dge') distractorSet.add('j');
      if (g === 'ai') distractorSet.add('ay');
      if (g === 'ay') distractorSet.add('ai');
      if (g === 'ee') distractorSet.add('ea');
      if (g === 'ea') distractorSet.add('ee');
      if (g === 'a') distractorSet.add('e');
      if (g === 'e') distractorSet.add('a');
      if (g === 'i') distractorSet.add('e');
      if (g === 'o') distractorSet.add('u');
      if (g === 'u') distractorSet.add('o');
    }
    const distractors = shuffle(Array.from(distractorSet).filter((d) => !needed.includes(d))).slice(0, 4);
    // Deduplicate tiles visually while keeping reusable clicks (every tile button can be tapped as needed)
    const uniqueTiles = Array.from(new Set(needed.concat(distractors)));
    return shuffle(uniqueTiles);
  }

  /* ======================================================================
     REUSABLE INLINE SOUND BOX FIX WIDGET
     Used both by the standalone Sound Box Fix game and inside Spelling
     Detective (when the student chooses "Use Sound Box Fix") and Review List.
     ====================================================================== */
  function createSoundBoxWidget(wordEntry, unit, opts) {
    opts = opts || {};
    const correctMap = wordEntry.map.slice();
    const tiles = buildTileBank(wordEntry, unit);
    let boxes = correctMap.map(() => '');
    let boxStates = correctMap.map(() => 'idle'); // idle | ok | fix | extra
    let activeIdx = 0;
    let solved = false;
    let hadMiss = false;
    let feedbackText = 'Listen, then tap tiles to fill each sound box.';

    const wrap = h('div', { class: 'sbf-widget' });

    function nextEditableIndex(from) {
      for (let i = from; i < boxes.length; i++) {
        if (boxStates[i] !== 'ok' && !boxes[i]) return i;
      }
      for (let i = 0; i < boxes.length; i++) {
        if (boxStates[i] !== 'ok' && !boxes[i]) return i;
      }
      for (let i = 0; i < boxes.length; i++) {
        if (boxStates[i] !== 'ok') return i;
      }
      return -1;
    }

    function check() {
      if (solved) return;
      const res = compareAttempt(boxes, correctMap, (unit && unit.mistakes) || []);
      boxes = res.alignedAttempt.slice();
      boxStates = res.boxes.map((b) => b.status);
      feedbackText = res.feedback;
      if (res.ok) {
        solved = true;
        activeIdx = -1;
        if (opts.onSolved) opts.onSolved({ hadMiss, word: wordEntry.word });
      } else {
        hadMiss = true;
        activeIdx = res.firstFixIdx;
        if (opts.onMiss) opts.onMiss({ errorType: res.errorType, word: wordEntry.word });
        if (res.soundToReplay) {
          sayManual(phonemeAudio(res.soundToReplay, wordEntry, res.firstFixIdx));
        }
      }
      draw();
    }

    function draw() {
      wrap.innerHTML = '';
      const listenRow = h('div', { class: 'sbf-listen-row' },
        speakerBtn(() => playDictation(wordEntry.word, unit), 'Hear ' + wordEntry.word, 'Hear word & prompt'),
        speakerBtn(() => sayManual(wordAudio(wordEntry.word)), 'Hear word only', 'Word only')
      );

      const boxRow = h('div', { class: 'snd-boxes sbf-boxes', role: 'group', 'aria-label': 'Sound boxes' },
        boxes.map((val, i) => {
          const st = boxStates[i];
          const isActive = !solved && i === activeIdx;
          const cls = 'snd-box sbf-box'
            + (val ? ' filled' : ' slot')
            + (val.length > 1 || (correctMap[i] && correctMap[i].length > 1) ? ' wide' : '')
            + (isActive ? ' active' : '')
            + (st === 'ok' ? ' is-ok' : '')
            + (st === 'fix' ? ' is-fix' : '')
            + (st === 'extra' ? ' is-extra' : '');
          const btn = h('button', {
            class: cls,
            type: 'button',
            'data-box-idx': String(i),
            'data-box-state': st,
            'aria-label': 'Sound box ' + (i + 1) + (val ? ': ' + val : ': empty') + (st === 'fix' ? ' (needs fix)' : st === 'ok' ? ' (correct)' : ''),
            disabled: solved || st === 'ok',
            onclick: () => {
              if (st === 'extra') {
                boxes.splice(i, 1);
                boxStates.splice(i, 1);
                activeIdx = nextEditableIndex(0);
                draw();
                return;
              }
              activeIdx = i;
              if (st === 'fix' && correctMap[i]) {
                sayManual(phonemeAudio(correctMap[i], wordEntry, i));
              }
              draw();
            }
          }, val || '?');
          return btn;
        })
      );

      const tileRow = h('div', { class: 'tile-row sbf-tiles', role: 'group', 'aria-label': 'Grapheme tiles' },
        tiles.map((t) => h('button', {
          class: 'letter-tile',
          type: 'button',
          'data-tile': t,
          disabled: solved,
          onclick: () => {
            if (solved) return;
            let idx = activeIdx;
            if (idx < 0 || idx >= boxes.length || boxStates[idx] === 'ok') {
              idx = nextEditableIndex(0);
            }
            if (idx < 0) return;
            boxes[idx] = t;
            if (boxStates[idx] === 'fix') boxStates[idx] = 'idle';
            activeIdx = nextEditableIndex(idx + 1);
            draw();
          }
        }, t))
      );

      const actions = h('div', { class: 'btn-row sbf-actions' },
        h('button', {
          class: 'btn-primary',
          type: 'button',
          disabled: solved,
          onclick: check
        }, 'Check spelling'),
        h('button', {
          class: 'btn-secondary',
          type: 'button',
          disabled: solved,
          onclick: () => {
            if (activeIdx >= 0 && activeIdx < boxes.length && boxStates[activeIdx] !== 'ok') {
              boxes[activeIdx] = '';
              draw();
            }
          }
        }, 'Clear box'),
        h('button', {
          class: 'btn-ghost',
          type: 'button',
          disabled: solved || boxes.length >= correctMap.length + 2,
          onclick: () => {
            boxes.push('');
            boxStates.push('idle');
            activeIdx = boxes.length - 1;
            draw();
          }
        }, '+ Box')
      );

      const status = h('p', {
        class: 'sor-status sbf-feedback' + (solved ? ' is-ok' : boxStates.some((s) => s === 'fix' || s === 'extra') ? ' is-fix' : ''),
        role: 'status',
        'aria-live': 'polite'
      }, feedbackText);

      wrap.append(listenRow, boxRow, tileRow, actions, status);
    }

    draw();
    return wrap;
  }

  /* ======================================================================
     GAME 1: SOUND BOX FIX (#/games/soundbox/:unit)
     ====================================================================== */
  function renderSoundBoxFix(root, unitNum, nav) {
    ensureReviewStore();
    const unit = getUnit(unitNum);
    if (!unit) { nav('#/games'); return; }
    const words = (unit.words || []).slice();
    let idx = 0;
    let solvedCurrent = false;

    function draw() {
      root.innerHTML = '';
      const done = idx >= words.length;
      let stage;
      if (done) {
        stage = h('div', { class: 'sor-card game-done' },
          h('span', { class: 'hud-label amber' }, 'Unit ' + unit.n + ' complete'),
          h('h2', { class: 'sor-h2' }, 'Sound Box Fix finished'),
          h('p', { class: 'muted' }, 'You practiced all ' + words.length + ' spelling words for Unit ' + unit.n + ': ' + unit.name + '. Any missed words are saved quietly to your Review List.'),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => { idx = 0; solvedCurrent = false; draw(); } }, 'Practice again'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/review') }, 'Open Review List'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'All Practice Games')
          )
        );
      } else {
        const w = words[idx];
        solvedCurrent = false;
        const nextBtn = h('button', {
          class: 'btn-primary hidden sbf-next',
          type: 'button',
          onclick: () => { idx++; draw(); }
        }, idx + 1 < words.length ? 'Next word' : 'Finish unit');

        const widget = createSoundBoxWidget(w, unit, {
          onMiss: ({ errorType }) => {
            saveMissToStore(w.word, unit.n, errorType);
          },
          onSolved: () => {
            solvedCurrent = true;
            nextBtn.classList.remove('hidden');
          }
        });

        stage = h('div', { class: 'sor-card game-stage' },
          h('div', { class: 'card-top' },
            h('span', { class: 'hud-label' }, 'Word ' + (idx + 1) + ' of ' + words.length),
            h('span', { class: 'topic-pill' }, w.level === 'challenge' ? 'Challenge' : 'Core')
          ),
          widget,
          h('div', { class: 'btn-row sbf-nav-row' }, nextBtn)
        );
      }

      root.append(h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/games') }, icon('back'), 'Practice Games'),
          h('span', { class: 'hud-label' }, 'Unit ' + unit.n + ' · Sound Box Fix')
        ),
        h('h1', { class: 'page-title' }, 'Sound Box Fix'),
        h('p', { class: 'muted small' }, 'Unit ' + unit.n + ': ' + unit.name + (unit.patterns ? ' (' + unit.patterns + ')' : '')),
        stage
      ));
    }

    draw();
  }

  /* ======================================================================
     GAME 2: PATTERN CHOICE (#/games/choice/:unit)
     ====================================================================== */
  function renderPatternChoice(root, unitNum, nav) {
    ensureReviewStore();
    const unit = getUnit(unitNum);
    if (!unit) { nav('#/games'); return; }
    const sets = unit.choices || [];

    if (!sets.length) {
      root.innerHTML = '';
      root.append(h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/games') }, icon('back'), 'Practice Games'),
          h('span', { class: 'hud-label' }, 'Unit ' + unit.n + ' · Pattern Choice')
        ),
        h('h1', { class: 'page-title' }, 'Pattern Choice'),
        h('div', { class: 'sor-card game-done' },
          h('h2', { class: 'sor-h2' }, 'No spelling choice set in Unit ' + unit.n),
          h('p', { class: 'muted' }, 'Unit ' + unit.n + ' (' + unit.name + ') teaches consistent patterns rather than competing spellings. Practice this unit with Sound Box Fix or Spelling Detective.'),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => nav('#/games/soundbox/' + unit.n) }, 'Open Sound Box Fix'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/detective/' + unit.n) }, 'Open Spelling Detective'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'All Practice Games')
          )
        )
      ));
      return;
    }

    let setIdx = 0;
    let itemIdx = 0;

    function draw() {
      root.innerHTML = '';
      const C = sets[setIdx];
      const items = C.items || [];
      const done = itemIdx >= items.length;

      const tabs = sets.length > 1 ? h('div', { class: 'game-tabs', role: 'tablist' },
        sets.map((s, i) => h('button', {
          class: 'game-tab' + (i === setIdx ? ' active' : ''),
          type: 'button',
          onclick: () => { setIdx = i; itemIdx = 0; draw(); }
        }, s.sound))
      ) : null;

      let stage;
      if (done) {
        const hasNextSet = setIdx + 1 < sets.length;
        stage = h('div', { class: 'sor-card game-done' },
          h('span', { class: 'hud-label amber' }, 'Rule set complete'),
          h('h2', { class: 'sor-h2' }, 'Finished ' + C.sound),
          h('p', { class: 'muted' }, C.rule),
          h('div', { class: 'btn-row' },
            hasNextSet
              ? h('button', { class: 'btn-primary', type: 'button', onclick: () => { setIdx++; itemIdx = 0; draw(); } }, 'Next choice set')
              : h('button', { class: 'btn-primary', type: 'button', onclick: () => { setIdx = 0; itemIdx = 0; draw(); } }, 'Practice again'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'All Practice Games')
          )
        );
      } else {
        const cur = items[itemIdx];
        let locked = false;
        const ruleBox = h('div', { class: 'rule-callout' },
          h('span', { class: 'hud-label' }, C.sound),
          h('p', { class: 'rule-text' }, C.rule)
        );
        const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' }, 'Listen to the word, then pick the spelling choice that fits the rule.');
        const nextBtn = h('button', {
          class: 'btn-primary hidden pc-next',
          type: 'button',
          onclick: () => { itemIdx++; draw(); }
        }, itemIdx + 1 < items.length ? 'Next word' : 'Finish set');

        const optRow = h('div', { class: 'pc-options', role: 'group', 'aria-label': 'Spelling choices' },
          C.options.map((opt) => h('button', {
            class: 'choice-btn pc-opt',
            type: 'button',
            'data-option': opt,
            onclick: (e) => {
              if (locked) return;
              const btn = e.currentTarget;
              if (opt === cur.answer) {
                locked = true;
                btn.classList.add('picked-right');
                status.textContent = cur.word + ' uses "' + cur.answer + '".';
                status.classList.add('is-ok');
                nextBtn.classList.remove('hidden');
              } else {
                btn.classList.add('picked-wrong');
                ruleBox.classList.add('is-highlight');
                status.textContent = 'Check the rule above and try the same word again.';
                saveMissToStore(cur.word, unit.n, 'wrong grapheme');
              }
            }
          }, opt))
        );

        stage = h('div', { class: 'sor-card game-stage' },
          h('div', { class: 'card-top' },
            h('span', { class: 'hud-label' }, 'Word ' + (itemIdx + 1) + ' of ' + items.length),
            speakerBtn(() => sayManual(wordAudio(cur.word)), 'Hear the word', 'Hear word')
          ),
          ruleBox,
          optRow,
          status,
          h('div', { class: 'btn-row sbf-nav-row' }, nextBtn)
        );
      }

      root.append(h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/games') }, icon('back'), 'Practice Games'),
          h('span', { class: 'hud-label' }, 'Unit ' + unit.n + ' · Pattern Choice')
        ),
        h('h1', { class: 'page-title' }, 'Pattern Choice'),
        h('p', { class: 'muted small' }, 'Unit ' + unit.n + ': ' + unit.name + (unit.patterns ? ' (' + unit.patterns + ')' : '')),
        tabs,
        stage
      ));
    }

    draw();
  }

  /* ======================================================================
     GAME 3: SPELLING DETECTIVE (#/games/detective/:unit)
     ====================================================================== */
  function tokenizeSentence(sentence) {
    return sentence.split(/(\s+)/).filter((part) => part.length > 0).map((part) => {
      if (/^\s+$/.test(part)) return { space: true, text: part };
      const m = /^([^A-Za-z]*)([A-Za-z']+)([^A-Za-z]*)$/.exec(part);
      if (!m) return { space: false, text: part, lead: '', core: part, trail: '' };
      return { space: false, text: part, lead: m[1], core: m[2], trail: m[3] };
    });
  }

  function renderSpellingDetective(root, unitNum, nav) {
    ensureReviewStore();
    const unit = getUnit(unitNum);
    if (!unit) { nav('#/games'); return; }
    const items = unit.detective || [];
    let idx = 0;

    function draw() {
      root.innerHTML = '';
      const done = idx >= items.length;
      let stage;

      if (done) {
        stage = h('div', { class: 'sor-card game-done' },
          h('span', { class: 'hud-label amber' }, 'Unit ' + unit.n + ' complete'),
          h('h2', { class: 'sor-h2' }, 'Spelling Detective finished'),
          h('p', { class: 'muted' }, 'You found and fixed all ' + items.length + ' science-fact sentences for Unit ' + unit.n + ': ' + unit.name + '.'),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => { idx = 0; draw(); } }, 'Play again'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games/review') }, 'Open Review List'),
            h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'All Practice Games')
          )
        );
      } else {
        const det = items[idx];
        const err = det.errors[0];
        const tokens = tokenizeSentence(det.sentence_with_errors);
        const sentAudio = 'audio/det_u' + unit.n + '_' + idx + '.mp3';
        let foundError = false;
        let fixed = false;
        let showSoundBoxes = false;

        const status = h('p', { class: 'sor-status', role: 'status', 'aria-live': 'polite' }, 'Tap the misspelled word in this real science fact.');
        const fixArea = h('div', { class: 'det-fix-area' });
        const sentenceBox = h('div', { class: 'det-sentence', role: 'group', 'aria-label': 'Science fact sentence' });

        function renderSentence() {
          sentenceBox.innerHTML = '';
          tokens.forEach((tk) => {
            if (tk.space) { sentenceBox.append(document.createTextNode(tk.text)); return; }
            const isTarget = normWord(tk.core) === normWord(err.wrong);
            const displayWord = fixed && isTarget
              ? (tk.core[0] === tk.core[0].toUpperCase() ? err.right[0].toUpperCase() + err.right.slice(1) : err.right)
              : tk.core;
            const btn = h('button', {
              class: 'det-word' + (foundError && isTarget ? (fixed ? ' is-fixed' : ' is-found') : ''),
              type: 'button',
              'data-word': tk.core,
              disabled: fixed,
              onclick: () => {
                if (fixed) return;
                if (isTarget) {
                  foundError = true;
                  status.textContent = 'Found "' + tk.core + '". Fix the spelling below, or use Sound Box Fix.';
                  renderSentence();
                  renderFixArea();
                } else {
                  btn.classList.add('miss');
                  setTimeout(() => btn.classList.remove('miss'), 400);
                  status.textContent = '"' + tk.core + '" is spelled right. Look for the word that does not match the sounds.';
                }
              }
            }, tk.lead + displayWord + tk.trail);
            sentenceBox.append(btn);
          });
        }

        function onFixed() {
          fixed = true;
          status.textContent = 'Fixed: ' + err.wrong + ' → ' + err.right + '.';
          status.classList.add('is-ok');
          renderSentence();
          renderFixArea();
        }

        function renderFixArea() {
          fixArea.innerHTML = '';
          if (!foundError) return;
          if (fixed) {
            fixArea.append(
              h('div', { class: 'det-fact-card' },
                h('span', { class: 'hud-label' }, 'Checked science fact'),
                h('p', { class: 'sor-copy' }, det.fact),
                /island[\s_-]*readers?/i.test(String(det.fact_source || ''))
                  ? h('span', { class: 'source-link' }, 'Built on Science of Reading phonics')
                  : h('a', { class: 'source-link', href: det.fact_source, target: '_blank', rel: 'noopener noreferrer' }, window.ASR.sourceLabel('', det.fact_source))
              ),
              h('div', { class: 'btn-row sbf-nav-row' },
                h('button', {
                  class: 'btn-primary det-next',
                  type: 'button',
                  onclick: () => { idx++; draw(); }
                }, idx + 1 < items.length ? 'Next sentence' : 'Finish unit')
              )
            );
            return;
          }

          const input = h('input', {
            class: 'det-input',
            type: 'text',
            autocomplete: 'off',
            autocapitalize: 'none',
            spellcheck: 'false',
            'aria-label': 'Type the correct spelling',
            placeholder: 'Type the correct spelling'
          });
          const checkFix = () => {
            const val = normWord(input.value);
            if (!val) return;
            if (val === normWord(err.right)) {
              onFixed();
            } else {
              saveMissToStore(err.right, unit.n, err.type);
              status.textContent = 'Not quite "' + input.value.trim() + '". Listen to the word or open Sound Box Fix.';
            }
          };
          input.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkFix(); });

          fixArea.append(
            h('div', { class: 'det-controls' },
              speakerBtn(() => sayManual(wordAudio(err.right)), 'Hear target word', 'Hear target word'),
              h('button', {
                class: 'btn-secondary det-sbf-toggle',
                type: 'button',
                onclick: () => { showSoundBoxes = !showSoundBoxes; renderFixArea(); }
              }, showSoundBoxes ? 'Hide Sound Box Fix' : 'Use Sound Box Fix')
            ),
            h('div', { class: 'det-type-row' },
              input,
              h('button', { class: 'btn-primary det-check-btn', type: 'button', onclick: checkFix }, 'Check fix')
            )
          );

          if (showSoundBoxes) {
            const { entry, unit: entryUnit } = findWordEntry(err.right, unit.n);
            fixArea.append(createSoundBoxWidget(entry, entryUnit || unit, {
              onMiss: ({ errorType }) => saveMissToStore(err.right, unit.n, errorType),
              onSolved: onFixed
            }));
          }
        }

        renderSentence();
        stage = h('div', { class: 'sor-card game-stage' },
          h('div', { class: 'card-top' },
            h('span', { class: 'hud-label' }, 'Sentence ' + (idx + 1) + ' of ' + items.length),
            speakerBtn(() => sayManual(sentAudio), 'Hear the sentence', 'Hear sentence')
          ),
          sentenceBox,
          status,
          fixArea
        );
      }

      root.append(h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/games') }, icon('back'), 'Practice Games'),
          h('span', { class: 'hud-label' }, 'Unit ' + unit.n + ' · Spelling Detective')
        ),
        h('h1', { class: 'page-title' }, 'Spelling Detective'),
        h('p', { class: 'muted small' }, 'Unit ' + unit.n + ': ' + unit.name + (unit.patterns ? ' (' + unit.patterns + ')' : '')),
        stage
      ));
    }

    draw();
  }

  /* ======================================================================
     GAME 4: REVIEW LIST (#/games/review or #/games/review/:unit)
     ====================================================================== */
  function renderReviewList(root, unitFilterRaw, nav) {
    const rev = ensureReviewStore();
    const unitFilter = unitFilterRaw ? parseInt(unitFilterRaw, 10) || null : null;
    let practicing = false;
    let queue = [];
    let qIdx = 0;

    function draw() {
      root.innerHTML = '';
      const due = getDue(rev, unitFilter);
      const all = getAll(rev, unitFilter);
      const upcoming = all.filter((it) => rev.session < it.dueSession);

      let body;
      if (practicing) {
        if (qIdx >= queue.length) {
          practicing = false;
          body = h('div', { class: 'sor-card game-done' },
            h('span', { class: 'hud-label amber' }, 'Review complete'),
            h('h2', { class: 'sor-h2' }, 'All due words reviewed'),
            h('p', { class: 'muted' }, 'Words spelled right return on a spaced schedule and drop off after 3 correct spellings across separate sessions.'),
            h('div', { class: 'btn-row' },
              h('button', { class: 'btn-primary', type: 'button', onclick: () => draw() }, 'View Review List'),
              h('button', { class: 'btn-secondary', type: 'button', onclick: () => nav('#/games') }, 'All Practice Games')
            )
          );
        } else {
          const item = queue[qIdx];
          const { entry, unit } = findWordEntry(item.word, item.unit);
          const nextBtn = h('button', {
            class: 'btn-primary hidden rev-next',
            type: 'button',
            onclick: () => { qIdx++; draw(); }
          }, qIdx + 1 < queue.length ? 'Next review word' : 'Finish review');

          const widget = createSoundBoxWidget(entry, unit, {
            onMiss: ({ errorType }) => {
              saveMissToStore(item.word, item.unit, errorType);
            },
            onSolved: ({ hadMiss }) => {
              if (!hadMiss) saveCorrectToStore(item.word);
              nextBtn.classList.remove('hidden');
            }
          });

          body = h('div', { class: 'sor-card game-stage' },
            h('div', { class: 'card-top' },
              h('span', { class: 'hud-label' }, 'Review ' + (qIdx + 1) + ' of ' + queue.length),
              h('span', { class: 'topic-pill' }, 'Unit ' + item.unit + ' · ' + item.errorType)
            ),
            widget,
            h('div', { class: 'btn-row sbf-nav-row' }, nextBtn)
          );
        }
      } else {
        const listCard = h('div', { class: 'sor-card' },
          h('h2', { class: 'sor-h2' }, due.length ? 'Ready to review (' + due.length + ')' : 'Nothing due right now'),
          h('p', { class: 'muted small' }, 'Words you miss return next session, then 2 sessions later, then 4 sessions later, and leave after 3 correct spellings in separate sessions. A new session starts each time you return to Code Lab.'),
          due.length ? h('div', { class: 'btn-row', style: 'margin:12px 0' },
            h('button', {
              class: 'btn-primary rev-start',
              type: 'button',
              onclick: () => { queue = due.slice(); qIdx = 0; practicing = true; draw(); }
            }, 'Practice due words')
          ) : null,
          all.length ? h('ul', { class: 'rev-list' },
            all.map((it) => {
              const isDue = rev.session >= it.dueSession;
              return h('li', { class: 'rev-item' + (isDue ? ' is-due' : ''), 'data-review-word': it.word },
                h('div', { class: 'rev-item-main' },
                  h('strong', { class: 'rev-word' }, it.word),
                  h('span', { class: 'muted small' }, 'Unit ' + it.unit + ' · ' + it.errorType)
                ),
                h('span', { class: 'rev-state' }, isDue ? 'Ready now' : 'Later session')
              );
            })
          ) : h('p', { class: 'muted' }, 'No words saved yet. Any word missed in Sound Box Fix, Pattern Choice, or Spelling Detective appears here automatically.')
        );

        const filterSelect = h('select', {
          class: 'unit-select',
          'aria-label': 'Filter review list by unit',
          onchange: (e) => {
            const v = e.target.value;
            nav(v ? '#/games/review/' + v : '#/games/review');
          }
        },
          h('option', { value: '', selected: !unitFilter }, 'All 22 units'),
          getUnits().map((u) => h('option', { value: String(u.n), selected: unitFilter === u.n }, 'Unit ' + u.n + ': ' + u.name))
        );

        body = h('div', { class: 'rev-wrap' },
          h('div', { class: 'unit-picker-row' },
            h('label', { class: 'muted small' }, 'Filter:'),
            filterSelect
          ),
          listCard,
          upcoming.length && !due.length ? h('p', { class: 'muted small', style: 'margin-top:10px' }, upcoming.length + ' word' + (upcoming.length === 1 ? '' : 's') + ' scheduled for a later session.') : null
        );
      }

      root.append(h('section', { class: 'panel' },
        h('div', { class: 'top-row' },
          h('button', { class: 'btn-ghost', type: 'button', onclick: () => nav('#/games') }, icon('back'), 'Practice Games'),
          h('span', { class: 'hud-label' }, 'Review List')
        ),
        h('h1', { class: 'page-title' }, 'Review List'),
        body
      ));
    }

    draw();
  }

  window.ASR_REVIEW = {
    createReviewState,
    ensureReviewStore,
    recordMiss,
    recordCorrect,
    getDue,
    getAll,
    advanceSession,
    saveMissToStore,
    saveCorrectToStore
  };

  window.ASR_SPELLING_ENGINE = {
    compareAttempt,
    buildTileBank,
    findWordEntry,
    renderSoundBoxFix,
    renderPatternChoice,
    renderSpellingDetective,
    renderReviewList
  };
})();
