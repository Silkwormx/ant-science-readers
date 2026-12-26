ANTS ALREADY SOLVED IT: SCIENCE READING (Local Draft v0.1)
High-interest real science reading app for older struggling readers (ages 9-15).
Static HTML/CSS/JS PWA, no backend, no accounts, nothing sent anywhere.
Progress, stars, and Sound Check results are saved in this browser's localStorage.

HOW TO TRY IT
1) Recommended (enables offline caching and full audio):
     cd ant-science-readers
     python3 -m http.server 8000
   Then open http://localhost:8000 in Chrome, Safari, or Edge.
2) Quick preview: unzip and double-click index.html.

HOW TO RENAME THE APP
Edit window.APP_CONFIG.APP_TITLE in js/config.js (plus <title> in index.html and manifest.webmanifest).

WHAT IS INSIDE
- Sound Check: 2-3 minute, 12-item audio placement screener across 6 cumulative decoding bands.
- Code Lab: explicit 3-5 minute mini-lessons using real ant science words (3 complete: Short Vowels,
  Consonant Digraphs, Closed & Open Syllables; 3 planned stubs: Letter-Sound Basics, Blends, Vowel Teams).
- Unit 1 (5 lessons): The Road That Never Jams, The Colony That Stopped an Outbreak,
  Sixty-Six Million Years of Medicine, How a Colony Decides Without a Boss, Rescue Teams Made of Ants.
  Each lesson has a Cinematic Opener, Word Lab (tap-to-hear syllables), Read the Science with live
  word-by-word highlighting, Fluency Re-Read, Comprehension Check, and a link to the live simulation.
- Sources: 22 verified published citations in-app.

CREDITS
Andika font (SIL Open Font License 1.1). Voices generated with edge-tts (en-US-AndrewNeural).
