/* Unit intro stories: listening-level reading before the first lesson of each unit. */
(function () {
  'use strict';
  const { h, icon, S, save, Snd, speakerBtn, shuffle } = window.ASR;
  const NAV = window.ASR_NAV;
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const wordAudio = w => 'audio/w_' + String(w || '').toLowerCase().replace(/[^a-z]/g, '') + '.mp3';
  const pageFile = (n, i) => 'u' + n + '_intro_' + (i + 1) + '_passage.mp3';
  const compounds = {
    inside: 2, eyeball: 3, cannot: 3, blindspot: 5, anthill: 3, into: 2
  };
  let active = null;

  function unit(n) {
    return (window.ASR_UNITS || {})[String(Number(n))] || null;
  }
  function seen(n) {
    return !!(S().introStories && S().introStories[String(n)]);
  }
  function markSeen(n) {
    const s = S();
    s.introStories = s.introStories || {};
    s.introStories[String(n)] = true;
    save();
  }
  function shouldOpen(lesson, initialStop) {
    const u = unit(lesson.unit);
    if (!u || !u.intro_story || NAV.isTeacherMode()) return false;
    if (!u.lessons.length || u.lessons[0].id !== lesson.id) return false;
    if (Number(initialStop) > 0 || seen(u.unit)) return false;
    return !NAV.isLessonDone(lesson.id) && NAV.getStopProgress(lesson.id).size === 0;
  }

  // Return the character positions that represent a spelling pattern.
  function patternPositions(word, pattern) {
    const w = String(word || '').toLowerCase();
    const p = String(pattern || '').toLowerCase().trim();
    const range = (start, len) => Array.from({ length: len }, (_, i) => start + i);
    const all = () => w;
    if (p === 'compound') {
      return Object.prototype.hasOwnProperty.call(compounds, w) ? range(compounds[w], w.length - compounds[w]) : [];
    }
    if (p === 'double') {
      for (let i = 0; i < w.length - 1; i++) {
        if (w[i] === w[i + 1] && !/[aeiou]/.test(w[i])) return [i, i + 1];
      }
      return [];
    }
    if (p.startsWith('short ')) {
      const v = p.slice(6);
      const i = w.indexOf(v);
      return i < 0 ? [] : range(i, v.length);
    }
    const split = p.split('_');
    if (split.length === 2) {
      const end = w.lastIndexOf(split[1]);
      for (let i = 0; i < end - 1; i++) {
        if (w.startsWith(split[0], i) && i + split[0].length < end) {
          return range(i, split[0].length).concat(range(end, split[1].length));
        }
      }
      return [];
    }
    if (p.startsWith('-')) {
      const suffix = p.slice(1);
      return all().endsWith(suffix) ? range(w.length - suffix.length, suffix.length) : [];
    }
    if (p.endsWith('-')) {
      const prefix = p.slice(0, -1);
      return w.startsWith(prefix) ? range(0, prefix.length) : [];
    }
    const i = w.indexOf(p);
    return i < 0 || !p ? [] : range(i, p.length);
  }

  function patterned(token, pattern) {
    const lower = token.toLowerCase();
    const w = lower.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
    const offset = lower.indexOf(w);
    const marks = new Set(patternPositions(w, pattern).map(i => i + offset));
    const out = [];
    let text = '', marked = false;
    function flush() {
      if (!text) return;
      out.push(marked ? h('mark', { class: 'intro-pattern' }, text) : text);
      text = '';
    }
    Array.from(token).forEach((c, i) => {
      if (marks.has(i) !== marked) {
        flush();
        marked = marks.has(i);
      }
      text += c;
    });
    flush();
    return out;
  }

  function patternLabel(pattern) {
    return String(pattern).replace(/^-+|-+$/g, '');
  }
  function soundFor(story) {
    const patterns = [...new Set(story.focus_words.map(f => patternLabel(f.pattern)))];
    if (patterns.length === 1) return patterns[0];
    return patterns.slice(0, -1).join(', ') + ' or ' + patterns[patterns.length - 1];
  }

  function checkPrompt(story) {
    const custom = story.tap_check && story.tap_check.prompt;
    return typeof custom === 'string' && custom.trim() ? custom.trim() : 'Tap the words with ' + soundFor(story);
  }

  function render(root, n, nav, replay) {
    const u = unit(n);
    if (!u || !u.intro_story) { nav('#/home'); return; }
    if (!NAV.isUnitUnlocked(u.unit)) { nav('#/home'); return; }
    if (active) active.stop();
    const story = u.intro_story;
    const first = u.lessons[0];
    const focus = new Map(story.focus_words.map(f => [f.word.toLowerCase(), f]));
    let page = 0;
    let listening = false;
    let generation = 0;
    let words = [];
    let screenAlive = true;
    let header = null;

    function stop() {
      generation++;
      Snd.stop();
      words.forEach(w => w.classList.remove('is-reading'));
    }
    active = { stop };

    function alive() {
      return screenAlive && header && header.isConnected;
    }

    function playPage() {
      stop();
      listening = true;
      const run = generation;
      const file = pageFile(u.unit, page);
      const timing = (window.ASR_PASSAGE_TIMINGS || {})[file];
      const timed = timing && timing.text === story.pages[page] ? timing.words : [];
      let current = -1;
      const promise = Snd.play('audio/' + file, {
        manual: true,
        onTime(t) {
          if (run !== generation || !alive()) return;
          let found = null;
          for (const entry of timed) {
            if (entry[1] > t) break;
            found = entry;
          }
          const next = found ? found[0] : -1;
          if (next === current) return;
          current = next;
          words.forEach((w, i) => {
            const last = found && found.length > 3 ? found[3] : next;
            w.classList.toggle('is-reading', !!found && i >= next && i <= last);
          });
        }
      });
      updateSpeaker(true);
      return promise.then(ok => {
        if (run !== generation) return;
        words.forEach(w => w.classList.remove('is-reading'));
        updateSpeaker(false);
        if (!ok && alive()) {
          const status = root.querySelector('.intro-status');
          if (status) status.textContent = 'The story audio could not play. Try again.';
        }
      });
    }

    let pendingSelection = null;
    function flushSelection() {
      const next = pendingSelection;
      pendingSelection = null;
      if (next) next();
    }

    let speaker = null;
    function updateSpeaker(playing) {
      if (!speaker) return;
      speaker.replaceChildren(icon(playing ? 'pause' : (listening ? 'speaker' : 'play')));
      const label = playing ? 'Pause story' : (listening ? 'Play story again' : 'Play story');
      speaker.setAttribute('aria-label', label);
      speaker.title = label;
    }
    let isPlaying = false;

    function sayWord(w) {
      stop();
      isPlaying = false;
      updateSpeaker(false);
      return Snd.play(wordAudio(w), { manual: true });
    }

    function toggle() {
      if (isPlaying) {
        stop();
        isPlaying = false;
        updateSpeaker(false);
        return;
      }
      isPlaying = true;
      const run = generation + 1;
      playPage().then(() => {
        if (run === generation) isPlaying = false;
      });
    }

    function prompt() {
      return checkPrompt(story);
    }

    function finish() {
      stop();
      screenAlive = false;
      const wasSeen = seen(u.unit);
      if (!NAV.isTeacherMode()) markSeen(u.unit);
      if (replay && (wasSeen || NAV.isTeacherMode() || NAV.isLessonDone(first.id) || NAV.getStopProgress(first.id).size)) {
        nav('#/home');
      } else {
        // Teacher preview should also be able to continue into the lesson.
        nav('#/lesson/' + first.id + '/0');
      }
    }

    function draw(autoplay) {
      stop();
      isPlaying = false;
      root.innerHTML = '';
      words = [];
      const total = story.pages.length + 1;
      const check = page === story.pages.length;
      const label = check ? 'Word check' : 'Story ' + (page + 1) + ' of ' + story.pages.length;
      header = h('header', { class: 'site-bar lesson-focus-bar lesson-head-card' },
        h('button', {
          class: 'lesson-exit', type: 'button', 'data-action': 'exit-lesson',
          'aria-label': 'Leave story', title: 'Leave story',
          onclick: () => { stop(); screenAlive = false; nav('#/home'); }
        }, h('span', { 'aria-hidden': 'true' }, '×')),
        h('div', { class: 'lesson-focus-info' },
          h('p', { class: 'lesson-position' }, 'Unit ' + u.unit + ' · ' + u.name),
          h('div', { class: 'lesson-focus-meta' },
            h('div', { class: 'sound-focus-chip' }, 'Sound focus: ' + soundFor(story)))
        ),
        h('div', { class: 'stop-rail', role: 'group', 'aria-label': 'Story progress' },
          h('h2', { class: 'stop-progress-label' }, label),
          h('progress', { class: 'stop-progress', max: String(total), value: String(page + 1), 'aria-label': label }))
      );

      const status = h('p', { class: 'intro-status', role: 'status', 'aria-live': 'polite' });
      const body = h('div', { class: 'stop-body intro-story-body' });
      if (!check) {
        const text = story.pages[page];
        const para = h('p', { class: 'intro-story-text', 'data-testid': 'intro-story-text' });
        text.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { para.append(document.createTextNode(part)); return; }
          if (!norm(part)) {
            // Keep punctuation-only tokens out of the timing index, as in passages.
            para.append(document.createTextNode(part));
            return;
          }
          const key = part.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
          const f = focus.get(key);
          const word = h('span', {
            class: 'passage-word intro-word' + (f ? ' intro-focus' : ''),
            'data-word-index': String(words.length),
            'data-pattern': f ? f.pattern : null
          }, f ? patterned(part, f.pattern) : part);
          words.push(word);
          para.append(word);
        });
        const topic = NAV.getTopicForLesson(first.id);
        const lessonArt = topic && topic.lessonArt && topic.lessonArt[first.id];
        const photo = lessonArt && (lessonArt.hook || lessonArt.passage || lessonArt.wow);
        const art = window.ASR_LESSON_ENGINE.artFrame(photo || null, story.wow_image_subject,
          { label: story.title, topic: topic && topic.name });
        art.classList.add('intro-story-art');
        body.append(
          h('h1', { class: 'intro-story-title' }, story.title),
          h('div', { class: 'intro-story-layout' }, art, para)
        );
      } else {
        const selected = new Set();
        const choices = shuffle(story.tap_check.targets.concat(story.tap_check.distractors));
        const grid = h('div', { class: 'intro-check-grid' });
        choices.forEach(w => {
          const b = h('button', {
            class: 'choice-btn intro-check-word', type: 'button',
            'data-intro-word': w, 'aria-pressed': 'false',
            onclick: () => {
              flushSelection();
              const playback = sayWord(w);
              const toggleSelection = () => {
                if (!b.isConnected || !screenAlive) return;
                if (selected.has(w)) selected.delete(w);
                else selected.add(w);
                const on = selected.has(w);
                b.classList.toggle('is-selected', on);
                b.setAttribute('aria-pressed', String(on));
              };
              pendingSelection = toggleSelection;
              Promise.resolve(playback).then(() => {
                if (pendingSelection === toggleSelection) flushSelection();
              });
            }
          }, w);
          grid.append(b);
        });
        body.append(grid);
      }
      body.append(status);
      if (NAV.isTeacherMode()) {
        body.append(h('div', { class: 'intro-teacher-sources' },
          h('span', null, 'Sources: '),
          story.sources.map((s, i) => h('span', null,
            i ? ', ' : '',
            h('a', { class: 'source-link', href: s.url, target: '_blank', rel: 'noopener noreferrer' },
              window.ASR.sourceLabel(s.source_name, s.url))))));
      }

      if (check) {
        speaker = speakerBtn(() => {
          flushSelection();
          return Snd.play('audio/u' + u.unit + '_intro_check.mp3', { manual: true });
        }, 'Hear the instructions');
      } else {
        speaker = h('button', { class: 'speaker-btn', type: 'button', 'data-action': 'intro-play', onclick: toggle });
        updateSpeaker(false);
      }
      speaker.classList.add('lesson-direction-speaker');

      const next = h('button', {
        class: 'btn-primary', type: 'button', 'data-action': 'intro-next',
        onclick: () => {
          if (check) { finish(); return; }
          const continueListening = listening;
          page++;
          draw(continueListening && page < story.pages.length);
        }
      }, check ? (replay && seen(u.unit) ? 'Done' : 'Start lesson →') : 'Next →');

      root.append(
        header,
        h('section', { class: 'page-wrap lesson-wrap intro-story', 'data-unit': String(u.unit), 'data-intro-page': String(page) },
          h('div', { class: 'lesson-direction' }, speaker,
            check ? h('h1', { class: 'intro-story-title intro-check-title' }, prompt())
                  : h('span', null, 'Listen to the story')),
          h('div', { class: 'card stop-card' }, body),
          h('div', { class: 'stop-footer lesson-footer' },
            h('div', { class: 'lesson-action-slot' }), next))
      );
      if (window.ASR_FIT) window.ASR_FIT.refresh();
      if (autoplay) {
        isPlaying = true;
        const run = generation + 1;
        playPage().then(() => {
          if (run === generation) isPlaying = false;
        });
      }
    }
    window.ASR.markStarted();
    draw(false);
  }

  window.ASR_INTRO_STORY = { render, shouldOpen, patternPositions, pageFile, soundFor, checkPrompt, seen, markSeen };
})();
