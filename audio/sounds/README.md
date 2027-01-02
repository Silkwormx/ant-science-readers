# Sound clips from Island Readers

Copied unchanged from [Island Readers](https://github.com/Silkwormx/island-readers), commit `e43df365aeba3d88c750372c2e1e775d77d01421`, on January 2, 2027, with Justine's permission.

- `phonemes/`: the 26 letter sounds a–z listed in Island Readers' `audio/phonemes/recorded.json`. Island Readers' `js/foundation/voice.js` says these are Justine's own voice, recorded December 6, 2026. The single vowel letters are short vowels.
- `snd/`: all 32 clips from Island Readers' `audio/snd/`. Island Readers' `js/soundboard.js` calls these its sound clips. Its documentation does not say who recorded most of them. `tools/gen_u15_clips.py` in Island Readers generates `oi.mp3` and `ow.mp3` with edge-tts (`en-US-AriaNeural`), so not every clip in this folder is a human recording.

The two older computer-made files `audio/phonemes/ee.mp3` and `audio/phonemes/oh.mp3` in Island Readers were not copied.

The mapping is in `js/sound-map.js`. Sounds with no matching Island Readers clip keep the existing Code Lab text-to-speech files `audio/ph_*.mp3` (edge-tts `en-US-AndrewNeural`).

Run `python3 checks/check_sounds.py` to list every sound key and its source. After changing the mapping, run `python3 scripts/build-direct-audio.py`.
