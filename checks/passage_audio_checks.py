"""Checks for decoding-first passage reading, shared by the roadmap playthrough."""
import hashlib
import json
import re
import sys

from playwright.sync_api import expect


def norm(word):
    word = word.lower()
    return re.sub(r"[^a-z]", "", word) or re.sub(r"[^0-9]", "", word)


def check_passage_data(root, assets):
    sys.path.insert(0, str(root / "scripts"))
    import build_unit_audio as build
    timings = build.load_timings()
    assert "js/passage-timings-data.js" in assets
    passages = build.passages()
    for fn, lesson in passages.items():
        entry = timings.get(fn)
        assert entry, f"Missing passage timings: {fn}"
        audio = root / "audio" / fn
        assert entry["text"] == " ".join(lesson["passage"]["paragraphs"]), f"Stale timings: {fn}"
        assert entry.get("spoken", entry["text"]) == build.spoken_passage(lesson), f"Stale spoken timings: {fn}"
        assert entry["sha256"] == hashlib.sha256(audio.read_bytes()).hexdigest(), f"Timings do not match audio: {fn}"
        tokens = [w for p in lesson["passage"]["paragraphs"] for w in p.split() if norm(w)]
        words = entry["words"]
        covered = [i for w in words for i in range(w[0], (w[3] if len(w) > 3 else w[0]) + 1)]
        assert covered == [i for i, t in enumerate(tokens) if build.letters(t)], fn
        last = -1
        for i, start, end, *group in words:
            assert 0 <= start <= end and start >= last, (fn, i, start, end)
            last = start
        for token in tokens:
            # Intro stories are listening-level; their individual words are not tappable.
            if "_intro_" in fn:
                break
            f = f"audio/w_{norm(token)}.mp3"
            assert (root / f).is_file() and f in assets, f"Missing word clip: {f}"
    print(f"PASS passage timings: all {len(passages)} passages match their audio and words.")


def check_passage(page, lesson, heart_words, audio_prefix, device, shot, layout):
    full = lesson["id"] == "1.1"
    page.wait_for_timeout(150)
    hear = page.locator('[data-action="passage-hear"]')
    read = page.locator('[data-action="passage-read"]')
    stop = page.locator('[data-action="passage-stop"]')
    page.evaluate("ASR_FIT.refresh(); ASR_FIT.go(ASR_FIT.state().pages - 1)")
    expect(read).to_be_visible()
    expect(hear).to_have_count(1)
    assert page.locator('[data-action="passage-hear"]:visible').count() == 0
    assert page.get_by_role("button", name="Read along").count() == 0
    assert page.locator("audio[data-passage-reader]").count() == 0

    words = page.locator(".passage-word")
    texts = [norm(t) for t in words.all_text_contents()]
    regular = next(i for i, w in enumerate(texts) if w not in heart_words)
    heart = next(i for i, w in enumerate(texts) if w in heart_words and isinstance(heart_words[w].get("tricky"), list))

    assert page.locator(".passage-para").all_text_contents() == lesson["passage"]["paragraphs"], lesson["id"]

    def tap(i):
        page.evaluate("window.__audioPlayed = []")
        words.nth(i).click()
        f = f"/audio/w_{texts[i]}.mp3"
        page.wait_for_function("f => (window.__audioPlayed || []).some(s => s.endsWith(f))", arg=f, timeout=10000)

    tap(regular)
    tap(heart)
    hw = heart_words[texts[heart]]
    start, end = hw["tricky"]
    helper = page.locator(".passage-card .word-help-bar")
    expect(helper.locator(".hw-tricky")).to_have_text(hw["word"][start:end])
    expect(helper).to_contain_text(hw["line"])
    expect(hear).to_be_hidden()
    if full:
        shot("heart-word")

    read.click()
    expect(read).to_be_hidden()
    expect(hear).to_be_visible()
    expect(hear).to_have_attribute("aria-label", "Hear it read")
    page.wait_for_timeout(150)
    assert page.locator("audio[data-passage-reader]").count() == 0, "Read-aloud must not auto-play"
    if full:
        page.locator(".passage-reading-controls").scroll_into_view_if_needed()
        shot("button-after-reading")
    layout(page, f"{device} {lesson['id']} passage controls")

    page.evaluate("""() => {
      window.__highlights = [];
      if (window.__highlightObserver) window.__highlightObserver.disconnect();
      window.__highlightObserver = new MutationObserver(changes => {
        for (const c of changes) {
          const was = (c.oldValue || '').split(' ').includes('is-reading');
          const now = c.target.classList.contains('is-reading');
          if (now && !was) window.__highlights.push(Number(c.target.dataset.wordIndex));
        }
      });
      window.__highlightObserver.observe(document.querySelector('.passage-card'), {
        subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true
      });
    }""")
    page.evaluate("window.__audioPlayed = []")
    hear.click()
    f = "/" + audio_prefix + "_passage.mp3"
    page.wait_for_function("f => (window.__audioPlayed || []).some(s => s.endsWith(f))", arg=f, timeout=10000)
    expect(hear).to_have_attribute("aria-label", "Pause reading")

    if full:
        page.evaluate("document.querySelector('audio[data-passage-reader]').playbackRate = 3")
        mid = len(texts) // 2
        page.wait_for_function(
            "m => Number(document.querySelector('.passage-word.is-reading')?.dataset.wordIndex ?? -1) >= m",
            arg=mid, timeout=30000)
        hear.click()
        expect(hear).to_have_attribute("aria-label", "Resume")
        shot("highlight-mid-read")
        paused = page.evaluate("document.querySelector('audio[data-passage-reader]').currentTime")
        page.wait_for_timeout(200)
        assert abs(page.evaluate("document.querySelector('audio[data-passage-reader]').currentTime") - paused) < .03
        expect(page.locator(".passage-word.is-reading")).to_have_count(1)
        hear.click()
        expect(hear).to_have_attribute("aria-label", "Pause reading")
        page.evaluate("document.querySelector('audio[data-passage-reader]').playbackRate = 3")
    else:
        page.wait_for_function("window.__highlights.length >= 2", timeout=10000)

    # Tapping a word pauses the passage, plays that word, and preserves the place.
    tap(heart)
    expect(hear).to_have_attribute("aria-label", "Resume")
    expect(helper.locator(".hw-tricky")).to_have_text(hw["word"][start:end])
    assert page.evaluate("document.querySelector('audio[data-passage-reader]').paused")
    position = page.evaluate("document.querySelector('audio[data-passage-reader]').currentTime")
    assert position > 0
    layout(page, f"{device} {lesson['id']} paused passage")
    hear.click()
    page.wait_for_function("t => { const a=document.querySelector('audio[data-passage-reader]'); return a && !a.paused && a.currentTime > t; }", arg=position, timeout=10000)

    if full:
        page.evaluate("document.querySelector('audio[data-passage-reader]').playbackRate = 3")
        expect(hear).to_have_attribute("aria-label", "Hear it read", timeout=30000)
        highlights = page.evaluate("window.__highlights")
        # Accelerated playback can pass a very short word between animation frames.
        assert highlights == sorted(set(highlights)), (device, highlights)
        assert highlights[0] == 0 and highlights[-1] == len(texts) - 1, (device, highlights)
        assert len(highlights) >= len(texts) * .9, (device, highlights)
        expect(page.locator(".passage-word.is-reading")).to_have_count(0)
        hear.click()
        page.wait_for_function("document.querySelector('.passage-word.is-reading') !== null", timeout=10000)

        # Check every recorded boundary, including very short words, at its actual audio time.
        mismatches = page.evaluate("""async () => {
          const a = document.querySelector('audio[data-passage-reader]');
          const file = a.dataset.passageReader;
          const timings = ASR_PASSAGE_TIMINGS[file].words;
          a.playbackRate = 0.1;
          const bad = [];
          for (const [first, start, end, last = first] of timings) {
            a.currentTime = (start + end) / 2;
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const shown = [...document.querySelectorAll('.passage-word.is-reading')].map(w => Number(w.dataset.wordIndex));
            const expected = Array.from({length: last-first+1}, (_, i) => first+i);
            if (JSON.stringify(shown) !== JSON.stringify(expected)) {
              // A frame may occur after the boundary; compare to the time actually reached.
              let active = null;
              for (const t of timings) if (t[1] <= a.currentTime) active = t;
              const now = active ? Array.from({length:(active[3] ?? active[0])-active[0]+1}, (_,i)=>active[0]+i) : [];
              if (JSON.stringify(shown) !== JSON.stringify(now)) bad.push({first,shown,expected,time:a.currentTime});
            }
          }
          return bad;
        }""")
        assert not mismatches, (device, mismatches)
    else:
        highlights = page.evaluate("window.__highlights")
        assert highlights == list(range(len(highlights))), (device, lesson["id"], highlights)

    stop.click()
    expect(hear).to_have_attribute("aria-label", "Hear it read")
    expect(stop).to_be_hidden()
    expect(page.locator(".passage-word.is-reading")).to_have_count(0)
    assert page.evaluate("() => {const a=document.querySelector('audio[data-passage-reader]'); return a.paused && a.currentTime === 0;}")
    page.evaluate("window.__highlightObserver.disconnect()")
