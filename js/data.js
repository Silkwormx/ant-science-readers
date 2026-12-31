/* Code Lab — Program metadata, 6 topic worlds, Unit 1 lessons, verified sources, and Sound Check. */
window.ASR_DATA = {
  topics: [
    {
      id: 'sharks',
      name: 'Sharks',
      cover: 'img/topic-sharks.jpg',
      alt: 'Great white shark gliding through dark obsidian ocean water with cyan light beams',
      tagline: 'Tooth-like skin scales, endless jaw rows, and zero bones.',
      lessonIds: ['ep02'],
      status: 'live'
    },
    {
      id: 'ants',
      name: 'Ants',
      cover: 'img/hero-codelab.jpg',
      alt: 'Realistic black ants walking along a glowing cyan scent trail on dark bark',
      tagline: 'Zero-jam highways, tiny brains, and colony teamwork.',
      lessonIds: ['ep01'],
      status: 'live'
    },
    {
      id: 'survival',
      name: 'Survival',
      cover: 'img/topic-survival.jpg',
      alt: 'Tornado funnel descending from a dark supercell storm cloud over open plains at twilight',
      tagline: 'Real storm science and official NOAA tornado safety rules.',
      lessonIds: ['ep03'],
      status: 'live'
    },
    {
      id: 'human-body',
      name: 'Human Body',
      cover: 'img/topic-human-body.jpg',
      alt: 'Anatomical macro view of a human heart with glowing amber electrical pathways and cyan vessels',
      tagline: 'The fist-sized pump and electrical sparks inside your chest.',
      lessonIds: ['ep04'],
      status: 'live'
    },
    {
      id: 'weird-animals',
      name: 'Weird Animals',
      cover: 'img/topic-weird-animals.jpg',
      alt: 'Deep-sea octopus gliding over dark volcanic rock with cyan rim lighting',
      tagline: 'Three hearts, blue blood, and eight arms with mini brains.',
      lessonIds: ['ep05'],
      status: 'live'
    },
    {
      id: 'weird-facts',
      name: 'Weird Facts',
      cover: 'img/topic-weird-facts.jpg',
      alt: 'Translucent bioluminescent deep-sea comb jelly glowing cyan and amber in dark water',
      tagline: 'Bioluminescent sea life, strange physics, and real science records.',
      lessonIds: [],
      status: 'upcoming',
      upcomingNote: 'First passages arrive in Unit 2 (Complex vowel patterns and endings).'
    }
  ],

  unit1: {
    id: 'unit1',
    title: 'Unit 1: Core Decoding Foundations',
    subtitle: 'Five high-interest science lessons in Science of Reading order.',
    lessons: [
      {
        id: 'ep01', num: 1,
        topicId: 'ants', topicLabel: 'Ants',
        title: 'The Road That Never Jams',
        pathTitle: 'The Road That Never Jams',
        skill: 'Short vowels & blends',
        skillDetail: 'a, e, i, o, u · blends st, tr, nt, nd, ck',
        thumb: 'img/hero-codelab.jpg',
        fkGrade: '1.5', decodablePct: '92%'
      },
      {
        id: 'ep02', num: 2,
        topicId: 'sharks', topicLabel: 'Sharks',
        title: 'The Fish With Teeth on Its Skin',
        pathTitle: 'The Fish With Teeth on Its Skin',
        skill: 'Consonant digraphs',
        skillDetail: 'sh, ch, th, ck',
        thumb: 'img/hook-l2-sharks.jpg',
        fkGrade: '1.6', decodablePct: '92%'
      },
      {
        id: 'ep03', num: 3,
        topicId: 'survival', topicLabel: 'Survival',
        title: 'How to Stay Safe in a Tornado',
        pathTitle: 'How to Stay Safe in a Tornado',
        skill: 'Silent-e (VCe)',
        skillDetail: 'a_e, i_e, o_e, u_e',
        thumb: 'img/hook-l3-tornado.jpg',
        fkGrade: '1.9', decodablePct: '94%'
      },
      {
        id: 'ep04', num: 4,
        topicId: 'human-body', topicLabel: 'Human Body',
        title: 'The Pump Inside Your Chest',
        pathTitle: 'The Pump Inside Your Chest',
        skill: 'R-controlled vowels',
        skillDetail: 'ar, er, ir, or, ur',
        thumb: 'img/hook-l4-heart.jpg',
        fkGrade: '1.6', decodablePct: '94%'
      },
      {
        id: 'ep05', num: 5,
        topicId: 'weird-animals', topicLabel: 'Weird Animals',
        title: 'Three Hearts and Blue Blood',
        pathTitle: 'Three Hearts and Blue Blood',
        skill: 'Vowel teams & two-syllable words',
        skillDetail: 'ee, ea, ai, ay, oo · syllable splits',
        thumb: 'img/hook-l5-octopus.jpg',
        fkGrade: '1.9', decodablePct: '99%'
      }
    ]
  },

  sources: [
    {
      lesson: 'Lesson 1 · Ants',
      title: 'Experimental investigation of ant traffic under crowded conditions',
      org: 'Poissonnier et al. (2019), eLife',
      url: 'https://elifesciences.org/articles/48945',
      note: 'Documents how Argentine ants avoid traffic jams on narrow bridges by maintaining steady speed and not overtaking.'
    },
    {
      lesson: 'Lesson 2 · Sharks',
      title: '12 Shark Facts That May Surprise You',
      org: 'NOAA Fisheries',
      url: 'https://www.fisheries.noaa.gov/feature-story/12-shark-facts-may-surprise-you',
      note: 'Verifies cartilage skeletons (no bones) and tooth-like dermal denticle scales pointing toward the tail that feel like sandpaper and reduce water drag.'
    },
    {
      lesson: 'Lesson 2 · Sharks',
      title: 'A Great White Can Go Through 20,000 Teeth in Its Lifetime',
      org: 'Smithsonian Magazine',
      url: 'https://www.smithsonianmag.com/videos/a-great-white-can-go-through-20000-teeth-in-i/',
      note: 'Verifies continuous shedding and replacement of shark teeth from rows in the back.'
    },
    {
      lesson: 'Lesson 3 · Survival',
      title: 'What to do During a Tornado',
      org: 'NOAA National Weather Service (NWS)',
      url: 'https://www.weather.gov/safety/tornado-during',
      note: 'Official NWS guidance: basement or small interior windowless room on the lowest floor, avoid gyms/windows/mobile homes/sheds/tents, and car/ditch fallback.'
    },
    {
      lesson: 'Lesson 4 · Human Body',
      title: 'How the Heart Works & How the Heart Beats',
      org: 'NIH National Heart, Lung, and Blood Institute (NHLBI)',
      url: 'https://www.nhlbi.nih.gov/health/heart',
      note: 'Verifies fist-sized heart, electrical system setting beat rate, blood vessels carrying oxygen and waste gas, and heart valves closing to create the lub-dub sound.'
    },
    {
      lesson: 'Lesson 5 · Weird Animals',
      title: 'Octopuses keep surprising us — here are eight examples how',
      org: 'Natural History Museum, London',
      url: 'https://nhm.ac.uk/discover/octopuses-keep-surprising-us-here-are-eight-examples-how.html',
      note: 'Verifies three hearts, blue blood, boneless body squeezing into a bottle, eight arms with independent nerve clusters, and shrimp-tapping hunting tactic.'
    }
  ],

  soundCheck: {
    title: 'Sound Check',
    subtitle: '12 quick audio items to see which reading skills are solid. Takes about 2 minutes.',
    items: [
      {
        id: 'sc01', band: 'basics', bandName: 'Letter-Sound Basics',
        prompt: 'Listen to the word. Pick the spelling that starts with the sound you hear.',
        audio: 'audio/sc_map.mp3', targetWord: 'map',
        choices: ['map', 'nap', 'sap'], answer: 0
      },
      {
        id: 'sc02', band: 'basics', bandName: 'Letter-Sound Basics',
        prompt: 'Listen to the word. Pick the spelling that ends with the sound you hear.',
        audio: 'audio/sc_leg.mp3', targetWord: 'leg',
        choices: ['led', 'leg', 'let'], answer: 1
      },
      {
        id: 'sc03', band: 'short_vowels', bandName: 'Short Vowels',
        prompt: 'Listen carefully to the middle vowel sound and pick the matching word.',
        audio: 'audio/sc_trap.mp3', targetWord: 'trap',
        choices: ['trip', 'trap', 'trop'], answer: 1
      },
      {
        id: 'sc04', band: 'short_vowels', bandName: 'Short Vowels',
        prompt: 'Listen carefully to the middle vowel sound and pick the matching word.',
        audio: 'audio/sc_nest.mp3', targetWord: 'nest',
        choices: ['nest', 'nast', 'nist'], answer: 0
      },
      {
        id: 'sc05', band: 'digraphs', bandName: 'Consonant Digraphs',
        prompt: 'Listen for the two-letter consonant sound and pick the right word.',
        audio: 'audio/sc_fresh.mp3', targetWord: 'fresh',
        choices: ['fress', 'fretch', 'fresh'], answer: 2
      },
      {
        id: 'sc06', band: 'digraphs', bandName: 'Consonant Digraphs',
        prompt: 'Listen for the two-letter consonant sound and pick the right word.',
        audio: 'audio/sc_path.mp3', targetWord: 'path',
        choices: ['pat', 'path', 'pash'], answer: 1
      },
      {
        id: 'sc07', band: 'blends', bandName: 'Consonant Blends',
        prompt: 'Listen to every consonant sound at the start and end of the word.',
        audio: 'audio/sc_crust.mp3', targetWord: 'crust',
        choices: ['cust', 'crust', 'crut'], answer: 1
      },
      {
        id: 'sc08', band: 'blends', bandName: 'Consonant Blends',
        prompt: 'Listen to every consonant sound in the word.',
        audio: 'audio/sc_drift.mp3', targetWord: 'drift',
        choices: ['drift', 'dift', 'drif'], answer: 0
      },
      {
        id: 'sc09', band: 'vowels_r', bandName: 'Vowel Teams & R-Controlled',
        prompt: 'Listen to the vowel sound and pick the real spelling.',
        audio: 'audio/sc_float.mp3', targetWord: 'float',
        choices: ['flot', 'flout', 'float'], answer: 2
      },
      {
        id: 'sc10', band: 'vowels_r', bandName: 'Vowel Teams & R-Controlled',
        prompt: 'Listen to the r-controlled vowel sound and pick the real spelling.',
        audio: 'audio/sc_swarm.mp3', targetWord: 'swarm',
        choices: ['swarm', 'swam', 'swerm'], answer: 0
      },
      {
        id: 'sc11', band: 'syllables', bandName: 'Closed & Open Syllables',
        prompt: 'Listen to the two-syllable science word. Pick the clean syllable split.',
        audio: 'audio/sc_fungus.mp3', targetWord: 'fungus',
        choices: ['fu · ngus', 'fun · gus', 'fung · us'], answer: 1
      },
      {
        id: 'sc12', band: 'syllables', bandName: 'Closed & Open Syllables',
        prompt: 'Listen to the two-syllable science word. Pick the clean syllable split.',
        audio: 'audio/sc_robot.mp3', targetWord: 'robot',
        choices: ['ro · bot', 'rob · ot', 'r · obot'], answer: 0
      }
    ]
  },

  /* ---------- Code Lab: Fast 3–5 min explicit, systematic, cumulative mini-lessons ---------- */
  codeLab: [
    {
      id: 'basics',
      order: 1,
      title: 'Letter-Sound Basics',
      status: 'stub',
      duration: '3–4 min',
      patterns: ['Single consonants', 'Continuous vs. stop sounds', 'Exact sound-symbol match'],
      sampleWords: ['ant', 'map', 'leg', 'sun', 'web'],
      summary: 'Clean, rapid review of single consonant sounds and tricky look-alike letters (b/d, m/n, p/q) using real field words.'
    },
    {
      id: 'short_vowels',
      order: 2,
      title: 'Short Vowels',
      status: 'complete',
      duration: '3–5 min',
      patterns: ['a (/æ/ as in ant)', 'e (/ɛ/ as in nest)', 'i (/ɪ/ as in grip)', 'o (/ɑ/ as in drop)', 'u (/ʌ/ as in crust)'],
      sampleWords: ['ant', 'sand', 'trap', 'nest', 'grip', 'drop'],
      summary: 'When a vowel is trapped by a consonant in a closed syllable, it makes its crisp short sound.',
      ruleTitle: 'Closed syllable = short vowel sound',
      ruleText: 'When one vowel sits before one or more consonants at the end of a syllable, the consonant closes it in. That vowel makes its short sound. Tap each card to hear the sound and a real ant word.',
      demos: [
        { symbol: 'a', word: 'ant', cue: 'Jaw drops open wide: /a/ as in ant, sand, trap.', audio: 'audio/cl_sv_a.mp3' },
        { symbol: 'e', word: 'nest', cue: 'Mouth half-open, relaxed: /e/ as in nest, pest, web.', audio: 'audio/cl_sv_e.mp3' },
        { symbol: 'i', word: 'grip', cue: 'Lips slightly pulled back, quick sound: /i/ as in grip, bit, slip.', audio: 'audio/cl_sv_i.mp3' },
        { symbol: 'o', word: 'drop', cue: 'Open round mouth: /o/ as in drop, crop, spot.', audio: 'audio/cl_sv_o.mp3' },
        { symbol: 'u', word: 'bug', cue: 'Jaw relaxed in the middle: /u/ as in bug, crust, dust.', audio: 'audio/cl_sv_u.mp3' }
      ],
      hearPick: [
        { word: 'ant', audio: 'audio/cl_w_ant.mp3', choices: ['ant', 'ent', 'ont'] },
        { word: 'sand', audio: 'audio/cl_w_sand.mp3', choices: ['send', 'sand', 'sund'] },
        { word: 'trap', audio: 'audio/cl_w_trap.mp3', choices: ['trip', 'trop', 'trap'] },
        { word: 'nest', audio: 'audio/cl_w_nest.mp3', choices: ['nest', 'nast', 'nist'] },
        { word: 'grip', audio: 'audio/cl_w_grip.mp3', choices: ['grap', 'grop', 'grip'] },
        { word: 'drop', audio: 'audio/cl_w_drop.mp3', choices: ['drip', 'drop', 'drup'] }
      ],
      buildWords: [
        { word: 'sand', audio: 'audio/cl_w_sand.mp3', tiles: ['s', 'a', 'nd', 'e', 'i'], hint: 'Tiny grains of rock on a trail.' },
        { word: 'trap', audio: 'audio/cl_w_trap.mp3', tiles: ['tr', 'a', 'p', 'o', 'u'], hint: 'To catch air or an insect.' },
        { word: 'grip', audio: 'audio/cl_w_grip.mp3', tiles: ['gr', 'i', 'p', 'a', 'e'], hint: 'How fire ants hold onto each other.' },
        { word: 'drop', audio: 'audio/cl_w_drop.mp3', tiles: ['dr', 'o', 'p', 'i', 'u'], hint: 'A small bead of rain or a steep gap.' }
      ],
      sentences: [
        { text: 'An ant can grip wet sand.', audio: 'audio/cl_sv_s1.mp3' },
        { text: 'A fast raft can trap air under the nest.', audio: 'audio/cl_sv_s2.mp3' },
        { text: 'Drops of rain sit on top of the flat mat.', audio: 'audio/cl_sv_s3.mp3' }
      ]
    },
    {
      id: 'digraphs',
      order: 3,
      title: 'Consonant Digraphs',
      status: 'complete',
      duration: '3–5 min',
      patterns: ['sh (fresh)', 'ch (chomp)', 'th (path)', 'ck (track)'],
      sampleWords: ['fresh', 'chomp', 'path', 'thick', 'track', 'crush'],
      summary: 'Two consonants working together to make one brand-new sound: sh, ch, th, and ck.',
      ruleTitle: 'Two letters, one single sound',
      ruleText: 'A digraph is two consonants that team up to make one sound, not two separate sounds. Tap each card to hear the digraph and a real science word.',
      demos: [
        { symbol: 'sh', word: 'fresh', cue: 'Steady stream of air through rounded lips: /sh/ as in fresh, shift, crush.', audio: 'audio/cl_dg_sh.mp3' },
        { symbol: 'ch', word: 'chomp', cue: 'Quick burst of air off the ridge behind top teeth: /ch/ as in chomp, check, chunk.', audio: 'audio/cl_dg_ch.mp3' },
        { symbol: 'th', word: 'path', cue: 'Tongue tip lightly between the teeth: /th/ as in path, thick, thin.', audio: 'audio/cl_dg_th.mp3' },
        { symbol: 'ck', word: 'track', cue: 'One crisp /k/ sound right after a short vowel: track, crack, pack.', audio: 'audio/cl_dg_ck.mp3' }
      ],
      hearPick: [
        { word: 'fresh', audio: 'audio/cl_w_fresh.mp3', choices: ['fresh', 'fretch', 'fress'] },
        { word: 'chomp', audio: 'audio/cl_w_chomp.mp3', choices: ['shomp', 'chomp', 'thomp'] },
        { word: 'path', audio: 'audio/cl_w_path.mp3', choices: ['pash', 'pat', 'path'] },
        { word: 'thick', audio: 'audio/cl_w_thick.mp3', choices: ['thick', 'chick', 'shick'] },
        { word: 'track', audio: 'audio/cl_w_track.mp3', choices: ['trash', 'track', 'trath'] },
        { word: 'crush', audio: 'audio/cl_w_crush.mp3', choices: ['cruch', 'cruth', 'crush'] }
      ],
      buildWords: [
        { word: 'fresh', audio: 'audio/cl_w_fresh.mp3', tiles: ['fr', 'e', 'sh', 'ch', 'th'], hint: 'New green leaves cut by leafcutter ants.' },
        { word: 'chomp', audio: 'audio/cl_w_chomp.mp3', tiles: ['ch', 'o', 'mp', 'sh', 'ck'], hint: 'How ants chew leaves into paste.' },
        { word: 'path', audio: 'audio/cl_w_path.mp3', tiles: ['p', 'a', 'th', 'sh', 'ch'], hint: 'A scent trail from food to the nest.' },
        { word: 'track', audio: 'audio/cl_w_track.mp3', tiles: ['tr', 'a', 'ck', 'sh', 'th'], hint: 'The circular road used in the 2008 traffic test.' }
      ],
      sentences: [
        { text: 'Workers chomp fresh leaves for the white crop.', audio: 'audio/cl_dg_s1.mp3' },
        { text: 'Scouts check a thick crack along the path.', audio: 'audio/cl_dg_s2.mp3' },
        { text: 'Ants stay on track and never crush each other.', audio: 'audio/cl_dg_s3.mp3' }
      ]
    },
    {
      id: 'blends',
      order: 4,
      title: 'Consonant Blends',
      status: 'stub',
      duration: '3–4 min',
      patterns: ['Initial blends (tr, cr, dr, fl, gr, st)', 'Final blends (nd, nt, mp, st, ft)'],
      sampleWords: ['trail', 'crust', 'drift', 'raft', 'plant', 'bridge'],
      summary: 'Hear and decode every consonant in fast clusters without dropping the second sound.'
    },
    {
      id: 'vowels_r',
      order: 5,
      title: 'Vowel Teams & R-Controlled',
      status: 'stub',
      duration: '4–5 min',
      patterns: ['ai/oa/ea/ee (trail, float, clean, queen)', 'ar/or/er/ir/ur (swarm, spore, worker, nurse)'],
      sampleWords: ['trail', 'float', 'queen', 'swarm', 'spore', 'nurse'],
      summary: 'Decode two-vowel teams and bossy-r spellings that appear across biology and physics passages.'
    },
    {
      id: 'syllables',
      order: 6,
      title: 'Closed & Open Syllables',
      status: 'complete',
      duration: '4–5 min',
      patterns: ['VC/CV split (fun·gus, in·sect)', 'V/CV open syllable (ro·bot, pro·tect)', 'Suffix -tion (e·vap·o·ra·tion)'],
      sampleWords: ['fungus', 'insect', 'signal', 'robot', 'protect', 'evaporation'],
      summary: 'Break long science words into readable chunks by spotting closed syllables, open syllables, and common endings like -tion.',
      ruleTitle: 'Spot the vowels, then split the chunks',
      ruleText: 'Every syllable has one vowel sound. A closed syllable ends in a consonant, so its vowel is short (fun·gus). An open syllable ends in a vowel, so its vowel says its name (ro·bot). Ending -tion says /shun/ (e·vap·o·ra·tion).',
      demos: [
        { symbol: 'fun·gus', word: 'fungus', cue: 'VC/CV split between n and g: both chunks are closed (short u).', audio: 'audio/cl_sy_fungus.mp3' },
        { symbol: 'in·sect', word: 'insect', cue: 'VC/CV split between n and s: two closed chunks (short i, short e).', audio: 'audio/cl_sy_insect.mp3' },
        { symbol: 'ro·bot', word: 'robot', cue: 'V/CV split after o: open first syllable says long o, closed second says short o.', audio: 'audio/cl_sy_robot.mp3' },
        { symbol: 'pro·tect', word: 'protect', cue: 'Open first syllable pro- (long o) + closed -tect (short e).', audio: 'audio/cl_sy_protect.mp3' },
        { symbol: '-tion', word: 'evaporation', cue: 'Suffix -tion always sounds like /shun/: e·vap·o·ra·tion.', audio: 'audio/cl_sy_evaporation.mp3' }
      ],
      splitDrill: [
        { word: 'fungus', audio: 'audio/cl_sy_fungus.mp3', choices: ['fu · ngus', 'fun · gus', 'fung · us'], answer: 1, rule: 'Split between the two middle consonants: fun · gus.' },
        { word: 'insect', audio: 'audio/cl_sy_insect.mp3', choices: ['in · sect', 'i · nsect', 'ins · ect'], answer: 0, rule: 'Split between n and s: in · sect.' },
        { word: 'signal', audio: 'audio/cl_sy_signal.mp3', choices: ['si · gnal', 'sign · al', 'sig · nal'], answer: 2, rule: 'Split between g and n: sig · nal.' },
        { word: 'robot', audio: 'audio/cl_sy_robot.mp3', choices: ['rob · ot', 'ro · bot', 'r · obot'], answer: 1, rule: 'Open first syllable ro- gives the long o sound: ro · bot.' },
        { word: 'protect', audio: 'audio/cl_sy_protect.mp3', choices: ['pro · tect', 'prot · ect', 'pr · otect'], answer: 0, rule: 'Open prefix pro- + closed root tect: pro · tect.' },
        { word: 'evaporation', audio: 'audio/cl_sy_evaporation.mp3', choices: ['evap · or · at · ion', 'e · vap · o · ra · tion', 'ev · apo · ra · tion'], answer: 1, rule: 'Keep -tion together as one /shun/ chunk: e · vap · o · ra · tion.' }
      ],
      hearPick: [
        { word: 'fungus', audio: 'audio/cl_sy_fungus.mp3', choices: ['fungus', 'fongus', 'fangus'] },
        { word: 'signal', audio: 'audio/cl_sy_signal.mp3', choices: ['sagnal', 'signal', 'sugnal'] },
        { word: 'protect', audio: 'audio/cl_sy_protect.mp3', choices: ['protest', 'project', 'protect'] },
        { word: 'evaporation', audio: 'audio/cl_sy_evaporation.mp3', choices: ['evaporation', 'evaluation', 'elevation'] }
      ],
      sentences: [
        { text: 'Each insect uses a scent signal to stay on the trail.', audio: 'audio/cl_sy_s1.mp3' },
        { text: 'Workers protect the white fungus inside the nest.', audio: 'audio/cl_sy_s2.mp3' },
        { text: 'Fast evaporation fades an unused scent trail over time.', audio: 'audio/cl_sy_s3.mp3' }
      ]
    }
  ]
};
