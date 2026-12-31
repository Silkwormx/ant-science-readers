/* Complete 6-step Science of Reading data for Unit 1 Lessons 1–5. */
window.ASR_LESSONS = {
  ep01: {
    id: 'ep01', num: 1, nextId: 'ep02',
    topicId: 'ants', topicLabel: 'Ants',
    title: 'The Road That Never Jams',
    wordPrefix: 'l1w',
    hookImg: 'img/hero-codelab.jpg',
    hookAlt: 'Realistic black ants walking smoothly along a glowing cyan trail on dark bark',
    hookCaption: 'Ants on a crowded trail keep one steady speed and avoid traffic jams.',
    hookLead: 'Cars jam every day on wide highways. Ants pack thin trails and keep moving.',
    hookAudio: 'audio/l1_hook.mp3',
    hookAudioNote: 'Listen, then check today’s reading skill.',
    skillBadge: 'Closed syllables',
    skillTitle: 'Short vowels & consonant blends',
    skillExplain: 'When a vowel is closed in by consonants, it says its short sound — like a in ant, o in stop, and u in must. Blends like st and tr keep both sounds.',
    skillExamples: ['ant', 'fast', 'stop', 'track'],
    mapSub: 'One box per sound. Notice that ck spells one /k/ sound in one box.',
    mapWords: [
      { word: 'ant', g: ['a', 'n', 't'], extra: ['e', 'd'] },
      { word: 'jam', g: ['j', 'a', 'm'], extra: ['o', 'n'] },
      { word: 'fast', g: ['f', 'a', 's', 't'], extra: ['o'] },
      { word: 'stop', g: ['s', 't', 'o', 'p'], extra: ['a'] },
      { word: 'pack', g: ['p', 'a', 'ck'], extra: ['k', 'e'] },
      { word: 'track', g: ['t', 'r', 'a', 'ck'], extra: ['k'] }
    ],
    chainStart: 'at',
    chainAudioPrefix: 'audio/l1_chain_',
    chain: [
      { from: ['a', 't'], to: ['a', 'n', 't'], word: 'ant', change: 'add', at: 1, tile: 'n', choices: ['n', 'm', 's'], say: 'Add n.' },
      { from: ['a', 'n', 't'], to: ['p', 'a', 'n', 't'], word: 'pant', change: 'add', at: 0, tile: 'p', choices: ['p', 'b', 'd'], say: 'Add p at the start.' },
      { from: ['p', 'a', 'n', 't'], to: ['p', 'a', 's', 't'], word: 'past', change: 'swap', at: 2, tile: 's', choices: ['s', 'm', 'f'], say: 'Change n to s.' },
      { from: ['p', 'a', 's', 't'], to: ['f', 'a', 's', 't'], word: 'fast', change: 'swap', at: 0, tile: 'f', choices: ['f', 'v', 'p'], say: 'Change p to f.' }
    ],
    powerIntro: 'These two words do not follow the short vowel pattern. Learn the tricky part, then read the whole word.',
    powerWords: [
      { word: 'they', parts: ['th', 'ey'], trickyIdx: 1, note: 'ey says the long a sound.' },
      { word: 'speed', parts: ['sp', 'ee', 'd'], trickyIdx: 1, note: 'ee says the long e sound.', meaning: 'How fast something moves.' }
    ],
    syllIntro: 'Longer words split into syllables. In both words below, each half is a closed syllable with a short vowel.',
    syllables: [
      { word: 'insect', parts: ['in', 'sect'], tags: ['closed', 'closed'] },
      { word: 'traffic', parts: ['traf', 'fic'], tags: ['closed', 'closed'] }
    ],
    passageAudio: 'audio/l1_passage.mp3',
    passage: [
      'Cars stop and cars jam on a big road. One fast car stops, and the next car must stop, too. Soon, traffic backs up and the jam gets big.',
      'Ants do not jam on a thin path. Lots of ants can pack a thin path, but they keep the same speed. An ant does not pass the ant in front of it. If a spot gets packed, the ants slow down a bit and step back in line.',
      'This small insect can stop a jam, and it has no boss to tell it what to do. Labs watch ants on a track, and this can help fix the traffic jams that cars get in, too.'
    ],
    help: {
      cars: { g: ['c', 'ar', 's'] }, car: { g: ['c', 'ar'] },
      a: { g: ['a'] }, an: { g: ['a', 'n'] },
      the: { g: ['th', 'e'], t: 'e', note: 'In the, the e usually sounds like a short u.' },
      in: { g: ['i', 'n'] }, to: { g: ['t', 'o'], t: 'o', note: 'The o in to says /oo/.' },
      stop: { g: ['s', 't', 'o', 'p'] }, stops: { g: ['s', 't', 'o', 'p', 's'] },
      and: { g: ['a', 'n', 'd'] }, jam: { g: ['j', 'a', 'm'] }, jams: { g: ['j', 'a', 'm', 's'] },
      on: { g: ['o', 'n'] }, big: { g: ['b', 'i', 'g'] },
      road: { g: ['r', 'oa', 'd'], t: 'oa' },
      one: { g: ['o', 'ne'], t: 'o', note: 'one starts with a /w/ sound.' },
      fast: { g: ['f', 'a', 's', 't'] }, next: { g: ['n', 'e', 'x', 't'] },
      must: { g: ['m', 'u', 's', 't'] }, too: { g: ['t', 'oo'], t: 'oo' },
      soon: { g: ['s', 'oo', 'n'], t: 'oo' },
      traffic: { s: ['traf', 'fic'], meaning: 'Cars, or ants, moving along a road or path.' },
      backs: { g: ['b', 'a', 'ck', 's'] }, back: { g: ['b', 'a', 'ck'] },
      up: { g: ['u', 'p'] }, gets: { g: ['g', 'e', 't', 's'] }, get: { g: ['g', 'e', 't'] },
      ants: { g: ['a', 'n', 't', 's'] }, ant: { g: ['a', 'n', 't'] },
      do: { g: ['d', 'o'], t: 'o' }, not: { g: ['n', 'o', 't'] },
      thin: { g: ['th', 'i', 'n'] }, path: { g: ['p', 'a', 'th'] },
      lots: { g: ['l', 'o', 't', 's'] }, of: { g: ['o', 'f'], t: 'f', note: 'The f in of sounds like v.' },
      can: { g: ['c', 'a', 'n'] }, pack: { g: ['p', 'a', 'ck'] }, packed: { g: ['p', 'a', 'ck', 'ed'] },
      but: { g: ['b', 'u', 't'] }, they: { g: ['th', 'ey'], t: 'ey' },
      keep: { g: ['k', 'ee', 'p'], t: 'ee' },
      same: { g: ['s', 'a_e', 'm'], t: 'a_e', note: 'Silent e makes a say its name.' },
      speed: { g: ['s', 'p', 'ee', 'd'], t: 'ee', meaning: 'How fast something moves.' },
      does: { g: ['d', 'oe', 's'], t: 'oe', note: 'does rhymes with buzz.' },
      pass: { g: ['p', 'a', 'ss'] }, front: { g: ['f', 'r', 'o', 'n', 't'] },
      it: { g: ['i', 't'] }, if: { g: ['i', 'f'] }, spot: { g: ['s', 'p', 'o', 't'] },
      slow: { g: ['s', 'l', 'ow'], t: 'ow' }, down: { g: ['d', 'ow', 'n'], t: 'ow' },
      bit: { g: ['b', 'i', 't'] }, step: { g: ['s', 't', 'e', 'p'] },
      line: { g: ['l', 'i_e', 'n'], t: 'i_e', note: 'Silent e makes i say its name.' },
      this: { g: ['th', 'i', 's'] }, that: { g: ['th', 'a', 't'] },
      small: { g: ['s', 'm', 'a', 'll'] },
      insect: { s: ['in', 'sect'], meaning: 'A small animal with six legs.' },
      has: { g: ['h', 'a', 's'] }, no: { g: ['n', 'o'] }, boss: { g: ['b', 'o', 'ss'] },
      tell: { g: ['t', 'e', 'll'] }, what: { g: ['wh', 'a', 't'], t: 'wh' },
      labs: { g: ['l', 'a', 'b', 's'] }, watch: { g: ['w', 'a', 'tch'] },
      track: { g: ['t', 'r', 'a', 'ck'] }, help: { g: ['h', 'e', 'l', 'p'] }, fix: { g: ['f', 'i', 'x'] }
    },
    spellAudioPrefix: 'audio/l1_spell_',
    spell: [
      { word: 'ant', g: ['a', 'n', 't'], tiles: ['a', 'n', 't', 'd', 'e', 'm'] },
      { word: 'fast', g: ['f', 'a', 's', 't'], tiles: ['f', 'a', 's', 't', 'o', 'n', 'v'] },
      { word: 'stop', g: ['s', 't', 'o', 'p'], tiles: ['s', 't', 'o', 'p', 'a', 'b', 'd'] },
      { word: 'track', g: ['t', 'r', 'a', 'ck'], tiles: ['t', 'r', 'a', 'ck', 'k', 'e', 'd'] }
    ],
    checks: [
      {
        kind: 'skill', label: 'Word check', audio: 'audio/l1w_track.mp3',
        q: 'Listen to the word. Tap the word you hear.',
        choices: ['trap', 'track', 'pack'], answer: 1,
        explain: 'track ends with ck right after the short a sound.'
      },
      {
        kind: 'skill', label: 'Syllable check', audio: 'audio/l1w_insect.mp3',
        q: 'Listen to the word. Tap the correct syllable split.',
        choices: ['ins · ect', 'in · sect', 'i · nsect'], answer: 1,
        explain: 'in · sect splits between the two middle consonants into two closed syllables.'
      },
      {
        kind: 'meaning', label: 'Science check',
        q: 'Why do ants not jam on a thin path?',
        choices: [
          'They keep the same speed, and an ant does not pass the ant in front of it.',
          'They stop and wait for a boss to tell them to go.',
          'They run fast and pass the ants in front.'
        ], answer: 0,
        explain: 'Ants keep one steady speed and stay in line, so traffic keeps flowing.'
      },
      {
        kind: 'meaning', label: 'Science check',
        q: 'What do labs do with ants on a track?',
        choices: [
          'They watch ants to help fix the traffic jams that cars get in.',
          'They teach ants to drive cars.',
          'They stop ants from walking on paths.'
        ], answer: 0,
        explain: 'Researchers study ant traffic to improve how real road traffic flows.'
      }
    ],
    finishNote: 'Want to test ant traffic yourself? Try the interactive simulator, or move straight to Lesson 2 on sharks.',
    simUrl: window.APP_CONFIG.SIM_PAGE_URL
  },

  ep02: {
    id: 'ep02', num: 2, nextId: 'ep03',
    topicId: 'sharks', topicLabel: 'Sharks',
    title: 'The Fish With Teeth on Its Skin',
    wordPrefix: 'w',
    hookImg: 'img/hook-l2-sharks.jpg',
    hookAlt: 'Close-up macro view of shark jaws and textured tooth-like skin scales in dark ocean water',
    hookCaption: 'Shark skin is covered in tiny tooth-like scales that cut water drag.',
    hookLead: 'A shark has no bones, and its skin feels like sandpaper up close.',
    hookAudio: 'audio/l2_hook.mp3',
    hookAudioNote: 'Listen, then check today’s digraph skill.',
    skillBadge: 'Digraphs',
    skillTitle: 'Consonant digraphs: sh, ch, th, ck',
    skillExplain: 'A digraph is two letters that team up to spell ONE sound — like sh in fish, ch in chin, th in thick, and ck in shock. Each digraph goes in one sound box.',
    skillExamples: ['fish', 'thick', 'check', 'shock'],
    mapSub: 'Put each digraph (sh, ch, th, ck) in ONE sound box.',
    mapWords: [
      { word: 'fish', g: ['f', 'i', 'sh'], extra: ['ch', 'a'] },
      { word: 'thick', g: ['th', 'i', 'ck'], extra: ['sh', 'k'] },
      { word: 'check', g: ['ch', 'e', 'ck'], extra: ['sh', 'a'] },
      { word: 'shock', g: ['sh', 'o', 'ck'], extra: ['ch', 'u'] },
      { word: 'chin', g: ['ch', 'i', 'n'], extra: ['th', 'm'] },
      { word: 'shed', g: ['sh', 'e', 'd'], extra: ['ch', 't'] }
    ],
    chainStart: 'ship',
    chainAudioPrefix: 'audio/l2_chain_',
    chain: [
      { from: ['sh', 'i', 'p'], to: ['ch', 'i', 'p'], word: 'chip', change: 'swap', at: 0, tile: 'ch', choices: ['ch', 'th', 'sh'], say: 'Change sh to ch.' },
      { from: ['ch', 'i', 'p'], to: ['ch', 'i', 'n'], word: 'chin', change: 'swap', at: 2, tile: 'n', choices: ['n', 'm', 't'], say: 'Change p to n.' },
      { from: ['ch', 'i', 'n'], to: ['th', 'i', 'n'], word: 'thin', change: 'swap', at: 0, tile: 'th', choices: ['th', 'sh', 'wh'], say: 'Change ch to th.' },
      { from: ['th', 'i', 'n'], to: ['th', 'i', 'ck'], word: 'thick', change: 'swap', at: 2, tile: 'ck', choices: ['ck', 'sh', 'ch'], say: 'Change n to ck.' }
    ],
    powerIntro: 'These two science words appear in the shark report. Learn the tricky vowel part first.',
    powerWords: [
      { word: 'shark', parts: ['sh', 'ar', 'k'], trickyIdx: 1, note: 'ar says /ar/ as in car.', meaning: 'A fast ocean fish with no bones.' },
      { word: 'teeth', parts: ['t', 'ee', 'th'], trickyIdx: 1, note: 'ee says the long e sound.' }
    ],
    syllIntro: 'Split longer words into two parts, then blend them together.',
    syllables: [
      { word: 'water', parts: ['wa', 'ter'], tags: ['part 1', 'part 2'] },
      { word: 'tiny', parts: ['ti', 'ny'], tags: ['open', 'y = /ee/'] }
    ],
    passageAudio: 'audio/l2_passage.mp3',
    passage: [
      'A shark is a fast fish with no bones at all. Its frame is soft, thick stuff that can bend and flex. Check its skin, and you will get a shock. Shark skin is not smooth like a wet rock. It is packed with sharp, tiny scales that point back toward its tail.',
      'Touch that skin from tail to chin, and it feels rough like sandpaper. Those tiny scales cut drag in the water, so the shark can rush and catch fish fast.',
      'A shark can shed old teeth when they chip or crack. Fresh, sharp teeth push up from rows in the back to take their spot.'
    ],
    help: {
      a: { g: ['a'] }, shark: { g: ['sh', 'ar', 'k'], t: 'ar' }, is: { g: ['i', 's'] },
      fast: { g: ['f', 'a', 's', 't'] }, fish: { g: ['f', 'i', 'sh'] }, with: { g: ['w', 'i', 'th'] },
      no: { g: ['n', 'o'] }, bones: { g: ['b', 'o_e', 'n', 's'], t: 'o_e' }, at: { g: ['a', 't'] },
      all: { g: ['a', 'll'] }, its: { g: ['i', 't', 's'] },
      frame: { g: ['f', 'r', 'a_e', 'm'], t: 'a_e', meaning: 'The inner support structure of the body.' },
      soft: { g: ['s', 'o', 'f', 't'] }, thick: { g: ['th', 'i', 'ck'] }, stuff: { g: ['s', 't', 'u', 'ff'] },
      that: { g: ['th', 'a', 't'] }, can: { g: ['c', 'a', 'n'] }, bend: { g: ['b', 'e', 'n', 'd'] },
      and: { g: ['a', 'n', 'd'] }, flex: { g: ['f', 'l', 'e', 'x'] },
      check: { g: ['ch', 'e', 'ck'] }, skin: { g: ['s', 'k', 'i', 'n'] }, you: { g: ['y', 'ou'], t: 'ou' },
      will: { g: ['w', 'i', 'll'] }, get: { g: ['g', 'e', 't'] }, shock: { g: ['sh', 'o', 'ck'] },
      not: { g: ['n', 'o', 't'] }, smooth: { g: ['s', 'm', 'oo', 'th'], t: 'oo' },
      like: { g: ['l', 'i_e', 'k'], t: 'i_e' }, wet: { g: ['w', 'e', 't'] }, rock: { g: ['r', 'o', 'ck'] },
      it: { g: ['i', 't'] }, packed: { g: ['p', 'a', 'ck', 'ed'] }, sharp: { g: ['sh', 'ar', 'p'], t: 'ar' },
      tiny: { s: ['ti', 'ny'] }, scales: { g: ['s', 'c', 'a_e', 'l', 's'], t: 'a_e', meaning: 'Tiny tooth-like plates on shark skin.' },
      point: { g: ['p', 'oi', 'n', 't'], t: 'oi' }, back: { g: ['b', 'a', 'ck'] },
      toward: { s: ['to', 'ward'] }, tail: { g: ['t', 'ai', 'l'], t: 'ai' },
      touch: { g: ['t', 'ou', 'ch'], t: 'ou', note: 'ou sounds like short u here.' },
      from: { g: ['f', 'r', 'o', 'm'] }, to: { g: ['t', 'o'], t: 'o' }, chin: { g: ['ch', 'i', 'n'] },
      feels: { g: ['f', 'ee', 'l', 's'], t: 'ee' },
      rough: { g: ['r', 'ou', 'gh'], t: 'gh', note: 'gh spells /f/ here, like cuff.' },
      sandpaper: { s: ['sand', 'pa', 'per'], meaning: 'Rough paper coated with grit.' },
      those: { g: ['th', 'o_e', 's'], t: 'o_e' }, cut: { g: ['c', 'u', 't'] },
      drag: { g: ['d', 'r', 'a', 'g'], meaning: 'The pull of water that slows a swimmer down.' },
      in: { g: ['i', 'n'] }, the: { g: ['th', 'e'], t: 'e' }, water: { s: ['wa', 'ter'] },
      so: { g: ['s', 'o'] }, rush: { g: ['r', 'u', 'sh'] }, catch: { g: ['c', 'a', 'tch'] },
      shed: { g: ['sh', 'e', 'd'], meaning: 'To drop old teeth or skin.' },
      old: { g: ['o', 'l', 'd'] }, teeth: { g: ['t', 'ee', 'th'], t: 'ee' },
      when: { g: ['wh', 'e', 'n'] }, they: { g: ['th', 'ey'], t: 'ey' },
      chip: { g: ['ch', 'i', 'p'] }, or: { g: ['or'] }, crack: { g: ['c', 'r', 'a', 'ck'] },
      fresh: { g: ['f', 'r', 'e', 'sh'] }, push: { g: ['p', 'u', 'sh'] }, up: { g: ['u', 'p'] },
      rows: { g: ['r', 'ow', 's'], t: 'ow' }, take: { g: ['t', 'a_e', 'k'], t: 'a_e' },
      their: { g: ['th', 'eir'], t: 'eir' }, spot: { g: ['s', 'p', 'o', 't'] }
    },
    spellAudioPrefix: 'audio/l2_spell_',
    spell: [
      { word: 'fish', g: ['f', 'i', 'sh'], tiles: ['f', 'i', 'sh', 'ch', 'a', 's'] },
      { word: 'thick', g: ['th', 'i', 'ck'], tiles: ['th', 'i', 'ck', 'sh', 'k', 'e'] },
      { word: 'check', g: ['ch', 'e', 'ck'], tiles: ['ch', 'e', 'ck', 'sh', 'a', 't'] },
      { word: 'shed', g: ['sh', 'e', 'd'], tiles: ['sh', 'e', 'd', 'ch', 't', 'i'] }
    ],
    checks: [
      {
        kind: 'skill', label: 'Word check', audio: 'audio/w_shock.mp3',
        q: 'Listen to the word. Tap the word you hear.',
        choices: ['shop', 'shock', 'chick'], answer: 1,
        explain: 'shock starts with sh and ends with ck after the short o.'
      },
      {
        kind: 'skill', label: 'Syllable check', audio: 'audio/w_water.mp3',
        q: 'Listen to the word. Tap the correct syllable split.',
        choices: ['wat · er', 'wa · ter', 'w · ater'], answer: 1,
        explain: 'wa · ter splits right after the first vowel.'
      },
      {
        kind: 'meaning', label: 'Science check',
        q: 'How do tiny tooth-like scales help a shark swim?',
        choices: [
          'They cut drag in the water so the shark can swim fast.',
          'They make the shark heavier so it sinks.',
          'They act like bones to keep the shark stiff.'
        ], answer: 0,
        explain: 'Dermal denticles point toward the tail and reduce water drag.'
      },
      {
        kind: 'meaning', label: 'Science check',
        q: 'What happens when a shark chips or loses a tooth?',
        choices: [
          'Fresh teeth push up from rows in the back to take its spot.',
          'The shark cannot eat again.',
          'The tooth grows back in the same hole years later.'
        ], answer: 0,
        explain: 'Sharks continuously replace shed teeth from rows lined up behind the jaw.'
      }
    ],
    finishNote: 'Source: NOAA Fisheries & Smithsonian Magazine. Ready for Lesson 3 on tornado survival?',
    simUrl: null
  },

  ep03: {
    id: 'ep03', num: 3, nextId: 'ep04',
    topicId: 'survival', topicLabel: 'Survival',
    title: 'How to Stay Safe in a Tornado',
    wordPrefix: 'w',
    hookImg: 'img/hook-l3-tornado.jpg',
    hookAlt: 'Dark tornado funnel sweeping across open farmland at dusk with storm clouds',
    hookCaption: 'Official NOAA safety rules can protect you in seconds when a tornado warning sounds.',
    hookLead: 'Knowing the exact right room to pick before a storm hits can save your life.',
    hookAudio: 'audio/l3_hook.mp3',
    hookAudioNote: 'Listen, then check today’s silent-e skill.',
    skillBadge: 'VCe · Silent-e',
    skillTitle: 'Silent-e makes the vowel say its name',
    skillExplain: 'An e at the end of a syllable is silent, but it makes the first vowel long — hid becomes hide, mad becomes made, and safe has a long a. In sound boxes, the vowel + silent-e share one tile like a_e or i_e.',
    skillExamples: ['safe', 'hide', 'home', 'wide'],
    mapSub: 'Match each sound. Long vowel + silent-e go together in one box (like a_e).',
    mapWords: [
      { word: 'safe', g: ['s', 'a_e', 'f'], extra: ['a', 'v'] },
      { word: 'hide', g: ['h', 'i_e', 'd'], extra: ['i', 't'] },
      { word: 'home', g: ['h', 'o_e', 'm'], extra: ['o', 'n'] },
      { word: 'wide', g: ['w', 'i_e', 'd'], extra: ['i', 'b'] },
      { word: 'close', g: ['c', 'l', 'o_e', 's'], extra: ['o', 'z'] },
      { word: 'strike', g: ['s', 't', 'r', 'i_e', 'k'], extra: ['i', 'ck'] }
    ],
    chainStart: 'hid',
    chainAudioPrefix: 'audio/l3_chain_',
    chain: [
      { from: ['h', 'i', 'd'], to: ['h', 'i_e', 'd'], word: 'hide', change: 'swap', at: 1, tile: 'i_e', choices: ['i_e', 'a_e', 'o_e'], say: 'Swap short i for silent-e i_e.' },
      { from: ['h', 'i_e', 'd'], to: ['w', 'i_e', 'd'], word: 'wide', change: 'swap', at: 0, tile: 'w', choices: ['w', 's', 'r'], say: 'Change h to w.' },
      { from: ['w', 'i_e', 'd'], to: ['s', 'i_e', 'd'], word: 'side', change: 'swap', at: 0, tile: 's', choices: ['s', 't', 'm'], say: 'Change w to s.' },
      { from: ['s', 'i_e', 'd'], to: ['s', 'i_e', 't'], word: 'site', change: 'swap', at: 2, tile: 't', choices: ['t', 'p', 'n'], say: 'Change d to t.' }
    ],
    powerIntro: 'Learn these two storm words before reading the NOAA safety guide.',
    powerWords: [
      { word: 'tornado', parts: ['tor', 'na', 'do'], trickyIdx: 1, note: 'Three open/r syllables: tor-NAY-doh.', meaning: 'A spinning column of fast wind from a storm cloud.' },
      { word: 'warning', parts: ['warn', 'ing'], trickyIdx: 0, note: 'ar after w says /or/.', meaning: 'An alert that a tornado has been spotted or detected now.' }
    ],
    syllIntro: 'Both of these words mix a closed syllable with a silent-e syllable.',
    syllables: [
      { word: 'inside', parts: ['in', 'side'], tags: ['closed', 'silent-e'] },
      { word: 'basement', parts: ['base', 'ment'], tags: ['silent-e', 'closed'] }
    ],
    passageAudio: 'audio/l3_passage.mp3',
    passage: [
      'A tornado can strike fast, so you need a safe plan before a storm hits. When a warning goes out, move inside at once. The best spot at home is a basement. If you have no basement, go to a small inside room on the lowest floor. Pick a close space with no glass, like a hall or a tub room.',
      'Stay out of wide rooms like a gym. Stay far from glass that can break. Do not hide in a shed, a tent, or a mobile home. Go to a strong home if you have time.',
      'If you are stuck in a car, get down low and hide your head, or step into a low ditch.'
    ],
    help: {
      a: { g: ['a'] }, tornado: { s: ['tor', 'na', 'do'], meaning: 'A fast spinning column of wind touching the ground.' },
      can: { g: ['c', 'a', 'n'] }, strike: { g: ['s', 't', 'r', 'i_e', 'k'] }, fast: { g: ['f', 'a', 's', 't'] },
      so: { g: ['s', 'o'] }, you: { g: ['y', 'ou'], t: 'ou' }, need: { g: ['n', 'ee', 'd'], t: 'ee' },
      safe: { g: ['s', 'a_e', 'f'] }, plan: { g: ['p', 'l', 'a', 'n'] },
      before: { s: ['be', 'fore'] }, storm: { g: ['s', 't', 'or', 'm'], t: 'or' }, hits: { g: ['h', 'i', 't', 's'] },
      when: { g: ['wh', 'e', 'n'] }, warning: { s: ['warn', 'ing'] }, goes: { g: ['g', 'oe', 's'], t: 'oe' },
      out: { g: ['ou', 't'], t: 'ou' }, move: { g: ['m', 'o_e', 'v'], t: 'o_e', note: 'In move, o says /oo/.' },
      inside: { s: ['in', 'side'] }, at: { g: ['a', 't'] }, once: { g: ['o', 'n', 'ce'], t: 'o', note: 'once starts with a /w/ sound.' },
      the: { g: ['th', 'e'], t: 'e' }, best: { g: ['b', 'e', 's', 't'] }, spot: { g: ['s', 'p', 'o', 't'] },
      home: { g: ['h', 'o_e', 'm'] }, is: { g: ['i', 's'] }, basement: { s: ['base', 'ment'], meaning: 'The floor under a house, below ground.' },
      if: { g: ['i', 'f'] }, have: { g: ['h', 'a', 've'], t: 've', note: 'have has a short a sound.' },
      no: { g: ['n', 'o'] }, go: { g: ['g', 'o'] }, to: { g: ['t', 'o'], t: 'o' },
      small: { g: ['s', 'm', 'a', 'll'] }, room: { g: ['r', 'oo', 'm'], t: 'oo' }, rooms: { g: ['r', 'oo', 'm', 's'], t: 'oo' },
      on: { g: ['o', 'n'] }, lowest: { s: ['low', 'est'] }, floor: { g: ['f', 'l', 'oor'], t: 'oor' },
      pick: { g: ['p', 'i', 'ck'] }, close: { g: ['c', 'l', 'o_e', 's'] }, space: { g: ['s', 'p', 'a_e', 'c'] },
      with: { g: ['w', 'i', 'th'] }, glass: { g: ['g', 'l', 'a', 'ss'] }, like: { g: ['l', 'i_e', 'k'] },
      hall: { g: ['h', 'a', 'll'] }, or: { g: ['or'] }, tub: { g: ['t', 'u', 'b'] },
      stay: { g: ['s', 't', 'ay'], t: 'ay' }, of: { g: ['o', 'f'], t: 'f' }, wide: { g: ['w', 'i_e', 'd'] },
      gym: { g: ['g', 'y', 'm'], t: 'y', note: 'y says short i here.' },
      far: { g: ['f', 'ar'], t: 'ar' }, from: { g: ['f', 'r', 'o', 'm'] }, that: { g: ['th', 'a', 't'] },
      break: { g: ['b', 'r', 'ea', 'k'], t: 'ea', note: 'ea says long a in break.' },
      do: { g: ['d', 'o'], t: 'o' }, not: { g: ['n', 'o', 't'] }, hide: { g: ['h', 'i_e', 'd'] },
      in: { g: ['i', 'n'] }, shed: { g: ['sh', 'e', 'd'] }, tent: { g: ['t', 'e', 'n', 't'] },
      mobile: { s: ['mo', 'bile'], meaning: 'A movable home that is not anchored like a sturdy house.' },
      strong: { g: ['s', 't', 'r', 'o', 'ng'] }, time: { g: ['t', 'i_e', 'm'] },
      are: { g: ['ar', 'e'], t: 'ar' }, stuck: { g: ['s', 't', 'u', 'ck'] }, car: { g: ['c', 'ar'], t: 'ar' },
      get: { g: ['g', 'e', 't'] }, down: { g: ['d', 'ow', 'n'], t: 'ow' }, low: { g: ['l', 'ow'], t: 'ow' },
      and: { g: ['a', 'n', 'd'] }, your: { g: ['y', 'our'], t: 'our' },
      head: { g: ['h', 'ea', 'd'], t: 'ea', note: 'ea says short e in head.' },
      step: { g: ['s', 't', 'e', 'p'] }, into: { s: ['in', 'to'] }, ditch: { g: ['d', 'i', 'tch'] }
    },
    spellAudioPrefix: 'audio/l3_spell_',
    spell: [
      { word: 'safe', g: ['s', 'a_e', 'f'], tiles: ['s', 'a_e', 'f', 'a', 'v', 't'] },
      { word: 'hide', g: ['h', 'i_e', 'd'], tiles: ['h', 'i_e', 'd', 'i', 't', 'w'] },
      { word: 'home', g: ['h', 'o_e', 'm'], tiles: ['h', 'o_e', 'm', 'o', 'n', 's'] },
      { word: 'wide', g: ['w', 'i_e', 'd'], tiles: ['w', 'i_e', 'd', 'i', 's', 'b'] }
    ],
    checks: [
      {
        kind: 'skill', label: 'Word check', audio: 'audio/w_safe.mp3',
        q: 'Listen to the word. Tap the word you hear.',
        choices: ['sat', 'safe', 'same'], answer: 1,
        explain: 'safe has silent-e at the end, making the a say its name.'
      },
      {
        kind: 'skill', label: 'Syllable check', audio: 'audio/w_basement.mp3',
        q: 'Listen to the word. Tap the correct syllable split.',
        choices: ['bas · ement', 'base · ment', 'ba · sement'], answer: 1,
        explain: 'base · ment splits into a silent-e syllable (base) and a closed syllable (ment).'
      },
      {
        kind: 'meaning', label: 'Safety check',
        q: 'According to NOAA, where is the safest place at home if you have no basement?',
        choices: [
          'A small inside room on the lowest floor with no glass, like a hall or closet.',
          'A wide open room near the windows so you can watch the storm.',
          'A shed or tent in the yard.'
        ], answer: 0,
        explain: 'Put as many walls as possible between you and the storm on the lowest floor.'
      },
      {
        kind: 'meaning', label: 'Safety check',
        q: 'Which place is NOT safe during a tornado?',
        choices: [
          'A mobile home, a shed, or a tent.',
          'A basement under a sturdy house.',
          'An interior hallway on the lowest floor.'
        ], answer: 0,
        explain: 'NOAA warns that mobile homes, sheds, and tents do not protect you in a tornado.'
      }
    ],
    finishNote: 'Source: NOAA National Weather Service. Next up: Lesson 4 on the human heart.',
    simUrl: null
  },

  ep04: {
    id: 'ep04', num: 4, nextId: 'ep05',
    topicId: 'human-body', topicLabel: 'Human Body',
    title: 'The Pump Inside Your Chest',
    wordPrefix: 'w',
    hookImg: 'img/hook-l4-heart.jpg',
    hookAlt: 'Anatomical macro view of a human heart with glowing amber electrical sparks and cyan vessels',
    hookCaption: 'An electrical spark inside your heart triggers every single beat.',
    hookLead: 'A fist-sized muscle inside your chest runs nonstop from the day you are born.',
    hookAudio: 'audio/l4_hook.mp3',
    hookAudioNote: 'Listen, then check today’s r-controlled vowel skill.',
    skillBadge: 'R-controlled',
    skillTitle: 'R-controlled vowels: ar, er, ir, or, ur',
    skillExplain: 'When the letter r follows a vowel, it changes the vowel sound — like ar in hard, ir in firm, and or in work or organ. Keep the vowel and r together in one sound box.',
    skillExamples: ['hard', 'spark', 'firm', 'work'],
    mapSub: 'Keep the vowel + r together in ONE sound box (ar, ir, or).',
    mapWords: [
      { word: 'hard', g: ['h', 'ar', 'd'], extra: ['or', 't'] },
      { word: 'part', g: ['p', 'ar', 't'], extra: ['ir', 'd'] },
      { word: 'spark', g: ['s', 'p', 'ar', 'k'], extra: ['er', 'ck'] },
      { word: 'sharp', g: ['sh', 'ar', 'p'], extra: ['ch', 'or'] },
      { word: 'firm', g: ['f', 'ir', 'm'], extra: ['ar', 'n'] },
      { word: 'work', g: ['w', 'or', 'k'], extra: ['ar', 'd'] }
    ],
    chainStart: 'far',
    chainAudioPrefix: 'audio/l4_chain_',
    chain: [
      { from: ['f', 'ar'], to: ['f', 'ar', 'm'], word: 'farm', change: 'add', at: 2, tile: 'm', choices: ['m', 'n', 't'], say: 'Add m at the end.' },
      { from: ['f', 'ar', 'm'], to: ['f', 'ir', 'm'], word: 'firm', change: 'swap', at: 1, tile: 'ir', choices: ['ir', 'or', 'ar'], say: 'Change ar to ir.' },
      { from: ['f', 'ir', 'm'], to: ['f', 'or', 'm'], word: 'form', change: 'swap', at: 1, tile: 'or', choices: ['or', 'ar', 'ur'], say: 'Change ir to or.' },
      { from: ['f', 'or', 'm'], to: ['f', 'or', 'k'], word: 'fork', change: 'swap', at: 2, tile: 'k', choices: ['k', 't', 'd'], say: 'Change m to k.' }
    ],
    powerIntro: 'These two body words have tricky vowel spellings. Learn them once and you will spot them everywhere.',
    powerWords: [
      { word: 'heart', parts: ['h', 'ear', 't'], trickyIdx: 1, note: 'ear spells /ar/ in heart.', meaning: 'The muscle that pumps blood through your body.' },
      { word: 'blood', parts: ['b', 'l', 'oo', 'd'], trickyIdx: 2, note: 'oo sounds like short u here, rhyming with mud.' }
    ],
    syllIntro: 'Both two-syllable science words below use an r-controlled syllable.',
    syllables: [
      { word: 'organ', parts: ['or', 'gan'], tags: ['r-controlled', 'closed'] },
      { word: 'network', parts: ['net', 'work'], tags: ['closed', 'r-controlled'] }
    ],
    passageAudio: 'audio/l4_passage.mp3',
    passage: [
      'Your heart is a hard worker that never stops beating. This strong organ is the size of your fist. It sits right inside your chest.',
      'Each beat starts with a tiny spark inside the heart. That spark sets the rate and tells the heart when to pump. Each beat pushes blood out through a vast network of tubes. Those tubes reach your head, your arms, and your legs.',
      'Blood brings fresh air and fuel to each part of your body. Then it brings waste gas back to your lungs. Small gates shut firm inside the heart after each beat. That sharp snap makes the lub-dub sound you hear.'
    ],
    help: {
      your: { g: ['y', 'our'], t: 'our' }, heart: { g: ['h', 'ear', 't'], t: 'ear' },
      is: { g: ['i', 's'] }, a: { g: ['a'] }, hard: { g: ['h', 'ar', 'd'] },
      worker: { s: ['work', 'er'] }, that: { g: ['th', 'a', 't'] }, never: { s: ['nev', 'er'] },
      stops: { g: ['s', 't', 'o', 'p', 's'] }, beating: { s: ['beat', 'ing'] },
      this: { g: ['th', 'i', 's'] }, strong: { g: ['s', 't', 'r', 'o', 'ng'] },
      organ: { s: ['or', 'gan'], meaning: 'A body part with a specific job, like the heart or lungs.' },
      the: { g: ['th', 'e'], t: 'e' }, size: { g: ['s', 'i_e', 'z'] }, of: { g: ['o', 'f'], t: 'f' },
      fist: { g: ['f', 'i', 's', 't'] }, it: { g: ['i', 't'] }, sits: { g: ['s', 'i', 't', 's'] },
      right: { g: ['r', 'igh', 't'], t: 'igh' }, inside: { s: ['in', 'side'] }, chest: { g: ['ch', 'e', 's', 't'] },
      each: { g: ['ea', 'ch'], t: 'ea' }, beat: { g: ['b', 'ea', 't'], t: 'ea' },
      starts: { g: ['s', 't', 'ar', 't', 's'] }, with: { g: ['w', 'i', 'th'] },
      tiny: { s: ['ti', 'ny'] }, spark: { g: ['s', 'p', 'ar', 'k'], meaning: 'A tiny electrical signal.' },
      sets: { g: ['s', 'e', 't', 's'] }, rate: { g: ['r', 'a_e', 't'], meaning: 'How fast the heart beats.' },
      and: { g: ['a', 'n', 'd'] }, tells: { g: ['t', 'e', 'll', 's'] }, when: { g: ['wh', 'e', 'n'] },
      to: { g: ['t', 'o'], t: 'o' }, pump: { g: ['p', 'u', 'm', 'p'] },
      pushes: { s: ['push', 'es'] }, blood: { g: ['b', 'l', 'oo', 'd'], t: 'oo' },
      out: { g: ['ou', 't'], t: 'ou' }, through: { g: ['th', 'r', 'ough'], t: 'ough' },
      vast: { g: ['v', 'a', 's', 't'] }, network: { s: ['net', 'work'], meaning: 'A connected web of blood vessels.' },
      tubes: { g: ['t', 'u_e', 'b', 's'] }, those: { g: ['th', 'o_e', 's'] },
      reach: { g: ['r', 'ea', 'ch'], t: 'ea' }, head: { g: ['h', 'ea', 'd'], t: 'ea' },
      arms: { g: ['ar', 'm', 's'] }, legs: { g: ['l', 'e', 'g', 's'] },
      brings: { g: ['b', 'r', 'i', 'ng', 's'] }, fresh: { g: ['f', 'r', 'e', 'sh'] },
      air: { g: ['air'] }, fuel: { s: ['fu', 'el'] }, part: { g: ['p', 'ar', 't'] },
      body: { s: ['bod', 'y'] }, then: { g: ['th', 'e', 'n'] }, waste: { g: ['w', 'a_e', 's', 't'] },
      gas: { g: ['g', 'a', 's'] }, back: { g: ['b', 'a', 'ck'] }, lungs: { g: ['l', 'u', 'ng', 's'] },
      small: { g: ['s', 'm', 'a', 'll'] }, gates: { g: ['g', 'a_e', 't', 's'], meaning: 'Heart valves that keep blood moving one way.' },
      shut: { g: ['sh', 'u', 't'] }, firm: { g: ['f', 'ir', 'm'] }, after: { s: ['af', 'ter'] },
      sharp: { g: ['sh', 'ar', 'p'] }, snap: { g: ['s', 'n', 'a', 'p'] }, makes: { g: ['m', 'a_e', 'k', 's'] },
      lubdub: { s: ['lub', 'dub'] }, sound: { g: ['s', 'ou', 'n', 'd'], t: 'ou' },
      you: { g: ['y', 'ou'], t: 'ou' }, hear: { g: ['h', 'ear'] }
    },
    spellAudioPrefix: 'audio/l4_spell_',
    spell: [
      { word: 'hard', g: ['h', 'ar', 'd'], tiles: ['h', 'ar', 'd', 'or', 't', 'a'] },
      { word: 'part', g: ['p', 'ar', 't'], tiles: ['p', 'ar', 't', 'ir', 'd', 'b'] },
      { word: 'spark', g: ['s', 'p', 'ar', 'k'], tiles: ['s', 'p', 'ar', 'k', 'or', 'ck'] },
      { word: 'firm', g: ['f', 'ir', 'm'], tiles: ['f', 'ir', 'm', 'ar', 'n', 'o'] }
    ],
    checks: [
      {
        kind: 'skill', label: 'Word check', audio: 'audio/w_spark.mp3',
        q: 'Listen to the word. Tap the word you hear.',
        choices: ['sharp', 'spark', 'shark'], answer: 1,
        explain: 'spark starts with sp and has ar in the middle.'
      },
      {
        kind: 'skill', label: 'Syllable check', audio: 'audio/w_network.mp3',
        q: 'Listen to the word. Tap the correct syllable split.',
        choices: ['ne · twork', 'net · work', 'netw · ork'], answer: 1,
        explain: 'net · work splits cleanly between the two compound words.'
      },
      {
        kind: 'meaning', label: 'Science check',
        q: 'What starts every heartbeat and sets its rate?',
        choices: [
          'A tiny electrical spark inside the heart.',
          'Air rushing in from your arms.',
          'The sound of your lungs.'
        ], answer: 0,
        explain: 'The heart’s electrical system sends a tiny spark that sets the beat rate.'
      },
      {
        kind: 'meaning', label: 'Science check',
        q: 'What makes the lub-dub sound of a heartbeat?',
        choices: [
          'Small gates (valves) shutting firm inside the heart after each beat.',
          'Blood hitting the ribs.',
          'Your fist tapping your chest.'
        ], answer: 0,
        explain: 'Closing heart valves prevent backflow and make the lub-dub sound.'
      }
    ],
    finishNote: 'Source: NIH National Heart, Lung, and Blood Institute. Ready for Lesson 5 on the octopus?',
    simUrl: null
  },

  ep05: {
    id: 'ep05', num: 5, nextId: null,
    topicId: 'weird-animals', topicLabel: 'Weird Animals',
    title: 'Three Hearts and Blue Blood',
    wordPrefix: 'w',
    hookImg: 'img/hook-l5-octopus.jpg',
    hookAlt: 'Real octopus squeezing its textured arms into a narrow dark volcanic rock crevice on the seafloor',
    hookCaption: 'With zero bones, an octopus can squeeze into a tiny glass bottle or rock crack.',
    hookLead: 'Three hearts, blue blood, and eight arms that can taste and hunt on their own.',
    hookAudio: 'audio/l5_hook.mp3',
    hookAudioNote: 'Listen, then check today’s vowel team skill.',
    skillBadge: 'Vowel teams',
    skillTitle: 'Vowel teams & two-syllable attack',
    skillExplain: 'Two vowels can team up to make ONE sound — like ee in deep, ea in meal, ai in brain, and oo in food. Keep the vowel team together in one sound box, and split longer words into syllables.',
    skillExamples: ['deep', 'meal', 'brain', 'food'],
    mapSub: 'Keep each vowel team (ee, ea, ai, oo) together in ONE sound box.',
    mapWords: [
      { word: 'deep', g: ['d', 'ee', 'p'], extra: ['ea', 't'] },
      { word: 'sea', g: ['s', 'ea'], extra: ['ee', 'a'] },
      { word: 'meal', g: ['m', 'ea', 'l'], extra: ['ai', 'n'] },
      { word: 'brain', g: ['b', 'r', 'ai', 'n'], extra: ['ee', 'm'] },
      { word: 'food', g: ['f', 'oo', 'd'], extra: ['oa', 't'] },
      { word: 'creep', g: ['c', 'r', 'ee', 'p'], extra: ['ai', 't'] }
    ],
    chainStart: 'eat',
    chainAudioPrefix: 'audio/l5_chain_',
    chain: [
      { from: ['ea', 't'], to: ['s', 'ea', 't'], word: 'seat', change: 'add', at: 0, tile: 's', choices: ['s', 'm', 'b'], say: 'Add s at the start.' },
      { from: ['s', 'ea', 't'], to: ['m', 'ea', 't'], word: 'meat', change: 'swap', at: 0, tile: 'm', choices: ['m', 'h', 'n'], say: 'Change s to m.' },
      { from: ['m', 'ea', 't'], to: ['m', 'ea', 'l'], word: 'meal', change: 'swap', at: 2, tile: 'l', choices: ['l', 'n', 'p'], say: 'Change t to l.' },
      { from: ['m', 'ea', 'l'], to: ['s', 'ea', 'l'], word: 'seal', change: 'swap', at: 0, tile: 's', choices: ['s', 'd', 'r'], say: 'Change m to s.' }
    ],
    powerIntro: 'Learn these two ocean words before you read about the octopus.',
    powerWords: [
      { word: 'octopus', parts: ['oc', 'to', 'pus'], trickyIdx: 1, note: 'Three syllables: OC-tuh-pus.', meaning: 'A boneless sea hunter with eight arms.' },
      { word: 'eight', parts: ['eigh', 't'], trickyIdx: 0, note: 'eigh spells the long a sound.' }
    ],
    syllIntro: 'Split compound and double-consonant words into two readable halves.',
    syllables: [
      { word: 'seafloor', parts: ['sea', 'floor'], tags: ['vowel team', 'r-vowel'] },
      { word: 'hidden', parts: ['hid', 'den'], tags: ['closed', 'closed'] }
    ],
    passageAudio: 'audio/l5_passage.mp3',
    passage: [
      'Deep on the dark seafloor lives a strange hunter with three hearts and blue blood. An octopus has no bones at all. Its soft body can squeeze into a tiny glass bottle or a thin rock crack to stay hidden.',
      'It has eight long arms. Each arm has a small nerve pack that acts like its own brain. An arm can taste, touch, and reach for food on its own. At the same time, the main brain guides the hunt.',
      'To catch a meal, it can creep up on a shrimp and tap one side. The shrimp leaps away and lands right in the waiting arms.'
    ],
    help: {
      deep: { g: ['d', 'ee', 'p'] }, on: { g: ['o', 'n'] }, the: { g: ['th', 'e'], t: 'e' },
      dark: { g: ['d', 'ar', 'k'] }, seafloor: { s: ['sea', 'floor'] },
      lives: { g: ['l', 'i', 've', 's'], t: 've', note: 'short i here.' },
      a: { g: ['a'] }, strange: { g: ['s', 't', 'r', 'a_e', 'n', 'ge'] },
      hunter: { s: ['hun', 'ter'] }, with: { g: ['w', 'i', 'th'] },
      three: { g: ['th', 'r', 'ee'] }, hearts: { g: ['h', 'ear', 't', 's'], t: 'ear' },
      and: { g: ['a', 'n', 'd'] }, blue: { g: ['b', 'l', 'ue'] }, blood: { g: ['b', 'l', 'oo', 'd'], t: 'oo' },
      an: { g: ['a', 'n'] }, octopus: { s: ['oc', 'to', 'pus'] }, has: { g: ['h', 'a', 's'] },
      no: { g: ['n', 'o'] }, bones: { g: ['b', 'o_e', 'n', 's'] }, at: { g: ['a', 't'] }, all: { g: ['a', 'll'] },
      its: { g: ['i', 't', 's'] }, soft: { g: ['s', 'o', 'f', 't'] }, body: { s: ['bod', 'y'] },
      can: { g: ['c', 'a', 'n'] }, squeeze: { g: ['s', 'qu', 'ee', 'ze'] },
      into: { s: ['in', 'to'] }, tiny: { s: ['ti', 'ny'] }, glass: { g: ['g', 'l', 'a', 'ss'] },
      bottle: { s: ['bot', 'tle'] }, or: { g: ['or'] }, thin: { g: ['th', 'i', 'n'] },
      rock: { g: ['r', 'o', 'ck'] }, crack: { g: ['c', 'r', 'a', 'ck'] }, to: { g: ['t', 'o'], t: 'o' },
      stay: { g: ['s', 't', 'ay'] }, hidden: { s: ['hid', 'den'] },
      it: { g: ['i', 't'] }, eight: { g: ['eigh', 't'], t: 'eigh' }, long: { g: ['l', 'o', 'ng'] },
      arms: { g: ['ar', 'm', 's'] }, each: { g: ['ea', 'ch'] }, arm: { g: ['ar', 'm'] },
      small: { g: ['s', 'm', 'a', 'll'] }, nerve: { g: ['n', 'er', 've'], meaning: 'Fibers that carry signals in the body.' },
      pack: { g: ['p', 'a', 'ck'] }, that: { g: ['th', 'a', 't'] }, acts: { g: ['a', 'c', 't', 's'] },
      like: { g: ['l', 'i_e', 'k'] }, own: { g: ['ow', 'n'] }, brain: { g: ['b', 'r', 'ai', 'n'] },
      taste: { g: ['t', 'a_e', 's', 't'] }, touch: { g: ['t', 'ou', 'ch'], t: 'ou' },
      reach: { g: ['r', 'ea', 'ch'] }, for: { g: ['f', 'or'] }, food: { g: ['f', 'oo', 'd'] },
      same: { g: ['s', 'a_e', 'm'] }, time: { g: ['t', 'i_e', 'm'] }, main: { g: ['m', 'ai', 'n'] },
      guides: { g: ['g', 'ui', 'd', 's'], t: 'ui' }, hunt: { g: ['h', 'u', 'n', 't'] },
      catch: { g: ['c', 'a', 'tch'] }, meal: { g: ['m', 'ea', 'l'] }, creep: { g: ['c', 'r', 'ee', 'p'] },
      up: { g: ['u', 'p'] }, shrimp: { g: ['sh', 'r', 'i', 'm', 'p'] }, tap: { g: ['t', 'a', 'p'] },
      one: { g: ['o', 'ne'], t: 'o' }, side: { g: ['s', 'i_e', 'd'] },
      leaps: { g: ['l', 'ea', 'p', 's'] }, away: { s: ['a', 'way'] },
      lands: { g: ['l', 'a', 'n', 'd', 's'] }, right: { g: ['r', 'igh', 't'], t: 'igh' },
      in: { g: ['i', 'n'] }, waiting: { s: ['wait', 'ing'] }
    },
    spellAudioPrefix: 'audio/l5_spell_',
    spell: [
      { word: 'deep', g: ['d', 'ee', 'p'], tiles: ['d', 'ee', 'p', 'ea', 't', 'b'] },
      { word: 'meal', g: ['m', 'ea', 'l'], tiles: ['m', 'ea', 'l', 'ai', 'n', 's'] },
      { word: 'brain', g: ['b', 'r', 'ai', 'n'], tiles: ['b', 'r', 'ai', 'n', 'ee', 'm'] },
      { word: 'food', g: ['f', 'oo', 'd'], tiles: ['f', 'oo', 'd', 'oa', 't', 'p'] }
    ],
    checks: [
      {
        kind: 'skill', label: 'Word check', audio: 'audio/w_brain.mp3',
        q: 'Listen to the word. Tap the word you hear.',
        choices: ['train', 'brain', 'trail'], answer: 1,
        explain: 'brain starts with br and uses the vowel team ai for long a.'
      },
      {
        kind: 'skill', label: 'Syllable check', audio: 'audio/w_hidden.mp3',
        q: 'Listen to the word. Tap the correct syllable split.',
        choices: ['hi · dden', 'hid · den', 'hidd · en'], answer: 1,
        explain: 'hid · den splits between the double consonants into two closed syllables.'
      },
      {
        kind: 'meaning', label: 'Science check',
        q: 'Why can an octopus squeeze into a tiny glass bottle?',
        choices: [
          'It has no bones at all, so its body is soft.',
          'It breaks the bottle open first.',
          'It shrinks when the water gets warm.'
        ], answer: 0,
        explain: 'Without a rigid skeleton, an octopus can fit through very narrow gaps.'
      },
      {
        kind: 'meaning', label: 'Science check',
        q: 'What can each arm of an octopus do on its own?',
        choices: [
          'Taste, touch, and reach for food using its own small nerve pack.',
          'Pump blue blood to the three hearts.',
          'Grow bones when hunting shrimp.'
        ], answer: 0,
        explain: 'About two-thirds of an octopus’s neurons are in its arms, acting like mini brains.'
      }
    ],
    finishNote: 'Unit 1 complete! Source: Natural History Museum, London. Try Practice Games to sharpen all five skills.',
    simUrl: null
  }
};
