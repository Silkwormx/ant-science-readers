/* Verified science content, Sound Check screener, Code Lab mini-lessons, and citations.
   Every scientific claim and number comes strictly from the verified episode scripts and dive prompt. */
window.ASR_DATA = {
  unit1: {
    id: 'unit1',
    title: 'Unit 1: Ants Already Solved It',
    subtitle: 'Five hard problems humans still wrestle with, and the ant colonies that cracked them millions of years ago.',
    diveWarmup: {
      title: 'Scent Trail Warm-Up: The Invisible Road',
      summary: 'Before you read about ant highways, look closely at how one ant finds the road. A worker pauses for about 0.2 seconds and presses its abdomen to lay trail pheromone. Scent molecules drift through tiny pores in hair-like sensilla on its antennae, firing nerve signals so left and right antennae compare both trail edges.',
      images: [
        { src: 'img/dive-trail.jpg', caption: 'Ants follow a chemical trail laid along the path.' },
        { src: 'img/dive-antenna.jpg', caption: 'Scent molecules drift toward sensory hairs on the antenna tip.' },
        { src: 'img/dive-sensillum.jpg', caption: 'Inside one hair, molecules slip through pores and fire nerve signals.' }
      ],
      audio: 'audio/dive_warmup.mp3'
    },
    lessons: [
      {
        id: 'ep01',
        pathTitle: 'The Road That Never Jams',
        skill: 'Short vowels and blends',
        skillDetail: 'Closed syllables',
        num: 1,
        title: 'The Road That Never Jams',
        discipline: 'Physics & Math',
        hook: 'You have sat in traffic your whole life. Ants never have.',
        hookAudio: 'audio/ep01_hook.mp3',
        heroImg: 'img/ep01-hero.jpg',
        heroAlt: 'Dense orderly lanes of black ants moving along a golden zipper highway',
        secondaryImg: 'img/ep01-road.jpg',
        secondaryCaption: 'Neat lanes of ants flowing forward with zero overtaking.',
        hasDiveWarmup: true,
        patternFlags: [
          { labId: 'short_vowels', label: 'Short vowels', examples: 'jam, track, pack, match' },
          { labId: 'syllables', label: 'Closed & open syllables', examples: 'traf·fic, sig·nal, lo·cal' }
        ],
        wordLab: [
          {
            id: 'pheromone',
            word: 'pheromone',
            parts: ['pher', 'o', 'mone'],
            meaning: 'A chemical scent an ant drops to leave a message for other ants.',
            example: 'Ants lay a pheromone trail so nestmates can follow the path.'
          },
          {
            id: 'antenna',
            word: 'antenna',
            parts: ['an', 'ten', 'na'],
            meaning: 'One of the two thin feelers on an ant’s head that sense scents and touch.',
            example: 'Tiny pores on each antenna catch scent molecules from the road.'
          },
          {
            id: 'occupancy',
            word: 'occupancy',
            parts: ['oc', 'cu', 'pan', 'cy'],
            meaning: 'How much of a road or space is filled up.',
            example: 'Ant traffic kept flowing even at 80 percent occupancy.'
          },
          {
            id: 'collision',
            word: 'collision',
            parts: ['col', 'li', 'sion'],
            meaning: 'A crash when two moving things bump into each other.',
            example: 'Ants match speed so they avoid collisions on narrow bridges.'
          },
          {
            id: 'autonomous',
            word: 'autonomous',
            parts: ['au', 'ton', 'o', 'mous'],
            meaning: 'Able to steer or act on its own without a human driver.',
            example: 'One autonomous car calmed stop-and-go waves on a test ring.'
          }
        ],
        passageAudio: 'audio/ep01_passage.mp3',
        passage: [
          'You have sat in traffic your whole life. Ants never have.',
          'Sometimes a traffic jam starts with no crash and no road work. In 2008, a science team tested drivers on a 230-meter round track in Japan. With 22 or more cars moving around the ring, small speed shifts grew until cars stopped cold. A phantom jam formed on its own.',
          'Ants handle crowded trails in a very different way. First, ants lay a scent trail made of pheromones. Tiny pores on each antenna catch scent molecules from the path. Both antennae compare the trail edges so the ant stays on track.',
          'In 2019, researchers crowded Argentine ants onto thin bridges across 170 trials. They tested colonies of 400 to 25,600 ants. Humans and cars slow down once about 40 percent of a path is full. The ants kept steady flow even at 80 percent occupancy.',
          'How do they keep moving? Ants do not pass each other to get ahead. They adjust their speed, avoid collisions, and stay off trails that are already packed. No single boss directs traffic. Every worker obeys simple local rules.',
          'Engineers now test these ideas on human roads. In 2018, a field team placed 21 to 22 cars on a test ring with one autonomous car. That lone self-driving car held a calm, steady pace and damped the stop-and-go waves for the whole ring. The cars used about 40 percent less fuel. Ants solved that traffic puzzle long ago.'
        ],
        questions: [
          {
            type: 'Literal',
            q: 'In the 2019 bridge study, what happened when 80 percent of the ant bridge was packed?',
            choices: [
              'The ants stopped moving and formed a long jam.',
              'The ants kept a steady flow without slowing down.',
              'Half the ants turned around and went home.',
              'Only the biggest ants were allowed to cross.'
            ],
            answer: 1,
            explain: 'Poissonnier et al. (2019) found that while humans slow down above 40% occupancy, Argentine ant traffic showed no decline even at 80% occupancy.'
          },
          {
            type: 'Literal',
            q: 'What are two rules ants follow to prevent jams on crowded trails?',
            choices: [
              'They speed up fast and pass slower ants.',
              'They wait for a leader ant to wave them through.',
              'They do not pass each other and they match the speed of ants ahead.',
              'They walk only at night when trails are empty.'
            ],
            answer: 2,
            explain: 'Ants do not overtake, they adjust speed to avoid collisions, and they avoid trails that are already too crowded.'
          },
          {
            type: 'Vocabulary in context',
            q: 'In the sentence "The ants kept steady flow even at 80 percent occupancy," what does occupancy mean?',
            choices: [
              'How fast an ant can run on a flat surface',
              'How much of the bridge space was filled up',
              'How loud the ants were while marching',
              'How many legs an ant uses to grip a bridge'
            ],
            answer: 1,
            explain: 'Occupancy means the share of space on the road or bridge that is taken up.'
          },
          {
            type: 'Vocabulary in context',
            q: 'What is a pheromone?',
            choices: [
              'A tiny wheel on a self-driving test car',
              'A chemical scent an ant drops to leave a trail for nestmates',
              'A bridge built out of wood and plastic',
              'A speed limit sign on a circular track'
            ],
            answer: 1,
            explain: 'Pheromones are chemical scent signals that ants lay on trails and detect through pores in their antennae.'
          },
          {
            type: 'Why it matters for people',
            q: 'Why do road engineers study ant traffic and test self-driving cars that hold a steady pace?',
            choices: [
              'Because steady pacing can calm stop-and-go waves and cut fuel use by about 40 percent.',
              'Because engineers want cars to smell scent trails on asphalt.',
              'Because circular tracks are faster than straight highways.',
              'Because ants drive faster than people do.'
            ],
            answer: 0,
            explain: 'In Stern et al. (2018), one autonomous car holding a smooth pace damped stop-and-go traffic waves and cut fuel use by about 40%.'
          }
        ],
        sources: ['sugiyama2008', 'poissonnier2019', 'stern2018', 'czaczkes2016', 'ferguson2021', 'gellert2022']
      },
      {
        id: 'ep02',
        pathTitle: 'How Ants Stop a Sickness',
        skill: 'Consonant digraphs',
        skillDetail: 'sh, ch, th, ck',
        num: 2,
        title: 'The Colony That Stopped an Outbreak',
        discipline: 'Biology',
        hook: 'We still struggle to stop outbreaks fast. Garden ants rearrange their whole colony in one day.',
        hookAudio: 'audio/ep02_hook.mp3',
        heroImg: 'img/ep02-hero.jpg',
        heroAlt: 'Separate clusters of black garden ants standing on pastel buttons with space between groups',
        secondaryImg: 'img/ep02-grooming.jpg',
        secondaryCaption: 'Ants groom fungal spores off nestmates, picking up a tiny non-lethal dose.',
        patternFlags: [
          { labId: 'digraphs', label: 'Consonant digraphs', examples: 'shift, thick, check, each' },
          { labId: 'syllables', label: 'Closed & open syllables', examples: 'out·break, for·ag·er, col·o·ny' }
        ],
        wordLab: [
          {
            id: 'outbreak',
            word: 'outbreak',
            parts: ['out', 'break'],
            meaning: 'A sudden spread of a disease through a group.',
            example: 'Garden ants have a fast plan when a fungal outbreak hits.'
          },
          {
            id: 'forager',
            word: 'forager',
            parts: ['for', 'ag', 'er'],
            meaning: 'An older worker ant that leaves the nest to search for food.',
            example: 'Exposed foragers spent more time outside away from the nursery.'
          },
          {
            id: 'brood',
            word: 'brood',
            parts: ['brood'],
            meaning: 'The eggs, larvae, and young ants growing inside the nest.',
            example: 'Nurses moved the brood deeper into the nest for safety.'
          },
          {
            id: 'pathogen',
            word: 'pathogen',
            parts: ['path', 'o', 'gen'],
            meaning: 'A germ, such as a fungus or bacterium, that can cause sickness.',
            example: 'The queen and nurses picked up far less pathogen than the foragers.'
          },
          {
            id: 'immune',
            word: 'immune',
            parts: ['im', 'mune'],
            meaning: 'Protected against a disease by the body’s own defense system.',
            example: 'A tiny groomed dose switched on the ants’ germ-fighting immune genes.'
          }
        ],
        passageAudio: 'audio/ep02_passage.mp3',
        passage: [
          'When a germ hits a packed city, people often fight over what to do. Ant nests are even more crowded. Ants touch each other all day long. Yet they have a fast plan for an outbreak, with no boss in charge.',
          'Even on a normal day, black garden ants live in groups by job. Young nurses stay deep inside the nest with the queen and the young brood. Older workers, called foragers, go out to hunt for food.',
          'In 2018, scientists put tiny digital tags on 2,266 garden ants. Cameras shot the whole nest every half second. Then the team gave fungal spores to 10 percent of the workers. All of those exposed ants were foragers.',
          'Within one day, before any ant got sick, the nest shifted its layout. The job groups pulled far apart. Exposed foragers spent more time outside and met fewer nestmates. Healthy foragers kept back too. Deep inside, nurses moved the brood farther back in the nest.',
          'Ants also clean each other by grooming. In a 2012 study, healthy ants licked spores off exposed nestmates. The cleaners picked up a tiny dose themselves. It was too small to kill them, and it turned on their germ-fighting genes.',
          'Because of these shifts, fewer ants got a heavy, deadly dose. Many got only a small, safe dose. The queen and nurses got far less fungus than the foragers, and every queen lived. Each ant just changed who it stood next to, and the nest stayed safe.'
        ],
        questions: [
          {
            type: 'Literal',
            q: 'In the 2018 study, how quickly did the garden ants rearrange their colony after spores were added?',
            choices: [
              'After two weeks, once half the nest got sick',
              'Within one day, before any ant fell sick',
              'Only after the queen gave a signal',
              'They did not change their layout at all'
            ],
            answer: 1,
            explain: 'Stroeymeyt et al. (2018) observed the network shift within a single day, before exposed ants developed symptoms.'
          },
          {
            type: 'Literal',
            q: 'What happened to the queens by the end of the 2018 outbreak experiment?',
            choices: [
              'Half of the queens left the nest.',
              'Every queen stayed alive and picked up far less fungus than foragers.',
              'The queens went outside to clean the foragers.',
              'The queens stopped laying eggs for a year.'
            ],
            answer: 1,
            explain: 'By pulling job groups apart and moving brood deeper, the colony shielded the queen and nurses, and all queens survived.'
          },
          {
            type: 'Vocabulary in context',
            q: 'In the passage, what is a forager?',
            choices: [
              'A young ant that guards the eggs deep underground',
              'A fungus that spreads through soil',
              'An older worker ant that goes outside to hunt for food',
              'A camera that films an ant nest'
            ],
            answer: 2,
            explain: 'Foragers are the older workers whose job is leaving the nest to gather food.'
          },
          {
            type: 'Vocabulary in context',
            q: 'What did the 2012 grooming study show happened when healthy ants licked spores off exposed nestmates?',
            choices: [
              'The cleaners picked up a tiny dose that switched on their germ-fighting genes.',
              'The cleaners immediately died from the spores.',
              'The spores turned into food for the larvae.',
              'The ants stopped grooming each other forever.'
            ],
            answer: 0,
            explain: 'Konrad et al. (2012) found that grooming transferred a tiny, rarely lethal dose that upregulated antifungal immune genes.'
          },
          {
            type: 'Why it matters for people',
            q: 'What lesson does the garden ant colony offer for protecting vulnerable people during an outbreak?',
            choices: [
              'Wait until everyone is sick before making any changes.',
              'Small, early changes in contact between groups can keep the most vulnerable members safe.',
              'Lock every person in one big room together.',
              'Stop all cleaning until an outbreak is over.'
            ],
            answer: 1,
            explain: 'Early separation between high-contact outside workers and vulnerable inner groups drastically lowered heavy exposure.'
          }
        ],
        sources: ['stroeymeyt2018', 'konrad2012']
      },
      {
        id: 'ep03',
        pathTitle: 'The Fungus Farm',
        skill: 'Silent-e',
        skillDetail: 'Vowel-consonant-e',
        num: 3,
        title: 'Sixty-Six Million Years of Medicine',
        discipline: 'Chemistry & Medicine',
        hook: 'Human antibiotics are losing to resistant germs. Leafcutter ants have kept their farms healthy for 66 million years.',
        hookAudio: 'audio/ep03_hook.mp3',
        heroImg: 'img/ep03-hero.jpg',
        heroAlt: 'Reddish-brown leafcutter ants carrying green leaves into a white spongy fungus garden inside a split loaf',
        secondaryImg: 'img/ep03-coated.jpg',
        secondaryCaption: 'Helpful bacteria form a fine white coating on a leafcutter ant’s body.',
        patternFlags: [
          { labId: 'short_vowels', label: 'Short vowels', examples: 'crop, dust, pest, drug' },
          { labId: 'syllables', label: 'Closed & open syllables', examples: 'fun·gus, bac·te·ri·a, pro·tect' }
        ],
        wordLab: [
          {
            id: 'antibiotic',
            word: 'antibiotic',
            parts: ['an', 'ti', 'bi', 'ot', 'ic'],
            meaning: 'A medicine that kills or slows down harmful germs.',
            example: 'Some germs have learned how to survive human antibiotics.'
          },
          {
            id: 'resistant',
            word: 'resistant',
            parts: ['re', 'sis', 'tant'],
            meaning: 'Able to survive a drug or attack that used to stop it.',
            example: 'Drug-resistant germs were linked to 1.14 million deaths in 2021.'
          },
          {
            id: 'fungus',
            word: 'fungus',
            parts: ['fun', 'gus'],
            meaning: 'A living thing like mold or mushrooms that grows without sunlight.',
            example: 'Leafcutter ants feed chewed leaves to a white fungus garden.'
          },
          {
            id: 'parasite',
            word: 'parasite',
            parts: ['par', 'a', 'site'],
            meaning: 'A living thing that feeds on another organism and harms it.',
            example: 'A parasite fungus called Escovopsis attacks ant gardens.'
          },
          {
            id: 'bacteria',
            word: 'bacteria',
            parts: ['bac', 'te', 'ri', 'a'],
            meaning: 'Tiny single-celled microbes; some cause illness, while others help.',
            example: 'Helpful bacteria on an ant’s skin make natural antifungal drugs.'
          }
        ],
        passageAudio: 'audio/ep03_passage.mp3',
        passage: [
          'Human medicine faces a hard problem. Many germs no longer die when we treat them with antibiotics. In 2021, about 1.14 million deaths around the world were linked straight to drug-resistant germs.',
          'Ants have fought a germ war for about 66 million years. Leafcutter ants do not eat the green leaves they cut and carry home. They chew those leaves into paste and feed it to a white fungus garden inside their nest. That fungus grows tiny food buds that feed the whole colony.',
          'Their crop has a dangerous enemy called Escovopsis. It is a parasite fungus. Left alone, this parasite can take over the garden and starve the nest.',
          'To defend their crop, many leafcutter ants grow helpful bacteria right on their bodies. Under a close lens, the bacteria look like a fine white coat on the ant. Those bacteria make natural drugs that attack the parasite.',
          'The ants do not rely on just one tool. Workers also clean the garden by hand. They groom stray spores off the white crop and pull out sick chunks like weeds. Then they carry those bad bits far from the nest.',
          'Why has the parasite not beat all of this? Scientists still study why. Some parasite strains do resist the ant drugs and cause more crop loss. Still, experts think two habits help the ants hold on. They stack several defenses at once, and their skin bacteria keep picking up new chemical tools. People may need that same layered plan to keep our drugs working.'
        ],
        questions: [
          {
            type: 'Literal',
            q: 'What do leafcutter ants actually do with the green leaves they carry into their nest?',
            choices: [
              'They eat the fresh leaves right away.',
              'They use the leaves as blankets for the queen.',
              'They chew them into paste to feed a white fungus garden that feeds the colony.',
              'They stack them outside to block the rain.'
            ],
            answer: 2,
            explain: 'Leafcutter ants farm a fungus crop using leaf paste, and the fungus grows nutrient buds (gongylidia) that feed the colony.'
          },
          {
            type: 'Literal',
            q: 'Besides the helpful bacteria on their bodies, how else do leafcutter ants protect their garden?',
            choices: [
              'They flood the nest with salt water.',
              'They groom stray spores off and weed out sick chunks by hand.',
              'They move to a brand-new tree every morning.',
              'They stop growing fungus during the summer.'
            ],
            answer: 1,
            explain: 'Currie & Stuart (2001) documented workers physically grooming alien spores and weeding out infected garden pieces.'
          },
          {
            type: 'Vocabulary in context',
            q: 'In the passage, what does the word parasite mean?',
            choices: [
              'A helpful worker ant that cuts leaves',
              'A living thing that feeds on and harms another organism or crop',
              'A medicine made in a hospital lab',
              'A sunny hilltop where ants build nests'
            ],
            answer: 1,
            explain: 'Escovopsis is a parasite fungus that feeds on the ants’ fungus crop and can overrun the garden.'
          },
          {
            type: 'Vocabulary in context',
            q: 'What does it mean when germs become drug-resistant?',
            choices: [
              'They can survive drugs that used to kill or stop them.',
              'They grow much larger than ants.',
              'They only live inside green leaves.',
              'They help people heal faster.'
            ],
            answer: 0,
            explain: 'Drug-resistant germs survive antibiotics, which was linked directly to about 1.14 million deaths in 2021 (GBD 2021, The Lancet 2024).'
          },
          {
            type: 'Why it matters for people',
            q: 'What can doctors and scientists learn from how leafcutter ants defend their fungus farms?',
            choices: [
              'Using just one drug forever is enough to stop every germ.',
              'Stacking multiple defenses and refreshing chemical tools makes it harder for resistant germs to win.',
              'All bacteria are harmful and must be washed off.',
              'Farming fungus is easier than growing wheat.'
            ],
            answer: 1,
            explain: 'Researchers point to layered defenses (bacteria + grooming + weeding) and evolving bacterial chemistry as key reasons the ants hold out.'
          }
        ],
        sources: ['gbd2024', 'schultz2024', 'currie1999', 'currie2001', 'poulsen2010', 'goldstein2020']
      },
      {
        id: 'ep04',
        pathTitle: 'How Ants Pick a Home',
        skill: 'R-controlled vowels',
        skillDetail: 'ar, or, er, ir, ur',
        num: 4,
        title: 'How a Colony Decides Without a Boss',
        discipline: 'Systems & Math',
        hook: 'No leader. No vote count. A whole rock ant colony still agrees on one new home.',
        hookAudio: 'audio/ep04_hook.mp3',
        heroImg: 'img/ep04-hero.jpg',
        heroAlt: 'Rock ants and pale brood gathered inside a tiny pebble nest built on an open book',
        secondaryImg: 'img/ep04-tandem.jpg',
        secondaryCaption: 'One scout leads a nestmate to a new site in a slow tandem run.',
        patternFlags: [
          { labId: 'digraphs', label: 'Consonant digraphs', examples: 'check, switch, thick, path' },
          { labId: 'syllables', label: 'Closed & open syllables', examples: 'tan·dem, quo·rum, re·cruit' }
        ],
        wordLab: [
          {
            id: 'quorum',
            word: 'quorum',
            parts: ['quo', 'rum'],
            meaning: 'The minimum number of group members needed in one place to trigger a decision.',
            example: 'Once enough ants gather in a crack, they hit a quorum and start moving.'
          },
          {
            id: 'tandem',
            word: 'tandem',
            parts: ['tan', 'dem'],
            meaning: 'Two moving together, one right behind the other.',
            example: 'A scout leads one nestmate in a slow tandem run.'
          },
          {
            id: 'recruit',
            word: 'recruit',
            parts: ['re', 'cruit'],
            meaning: 'To bring another member into a job or group.',
            example: 'Only about one third of rock ant workers ever recruit during a move.'
          },
          {
            id: 'emigrate',
            word: 'emigrate',
            parts: ['em', 'i', 'grate'],
            meaning: 'To leave an old home and move to a new one.',
            example: 'When a rock crack breaks, the colony must emigrate to a safer site.'
          },
          {
            id: 'encounter',
            word: 'encounter',
            parts: ['en', 'coun', 'ter'],
            meaning: 'A direct meeting or bump between two individuals.',
            example: 'Scouts judge how full a site is by their rate of encounters with nestmates.'
          }
        ],
        passageAudio: 'audio/ep04_passage.mp3',
        passage: [
          'Try getting a big crowd of people to agree on one plan with no leader. Most groups split up or argue for hours. Rock ants do it every time their nest breaks, and no boss makes the call.',
          'Rock ants live in thin cracks in stone. When their nest breaks, about one third of the workers go out as scouts. Each scout checks new cracks one by one to see how dark, tight, and safe they are.',
          'If a scout likes a new spot, it walks back to the old nest and finds one nestmate. Then it leads that ant to the new crack in a slow walk called a tandem run. The follower taps the leader with its antennae so it does not get lost.',
          'Each scout notices how often it bumps into other ants inside the new site. It does not count votes. When enough nestmates gather in the same crack, the ants reach a quorum. That is the tipping point.',
          'Once a quorum is met, the scouts switch to a faster plan. They stop leading ants one by one. Instead, they pick up curled nestmates and brood and carry them straight to the new home. Carrying is about three times faster than a tandem run.',
          'Scientists tested this in 2013 and found a surprise. When two nest sites were close in quality, a hard choice, colonies picked the better home more often than lone ants did. On an easy choice, lone ants did better. Still, the quorum rule moves a whole colony into one home with no boss at all.'
        ],
        questions: [
          {
            type: 'Literal',
            q: 'How does a rock ant scout know that a new nest site has reached a quorum?',
            choices: [
              'The queen writes down the final count.',
              'It senses how often it bumps into other nestmates inside the site.',
              'It waits for the sun to go down.',
              'It measures the crack with a twig.'
            ],
            answer: 1,
            explain: 'Pratt (2005) showed rock ants sense a quorum by their rate of direct encounters with nestmates at the site.'
          },
          {
            type: 'Literal',
            q: 'What changes once a quorum is reached at a new nest site?',
            choices: [
              'Scouts switch from slow tandem runs to carrying nestmates, which is about three times faster.',
              'All scouts stop moving and go back to sleep.',
              'The colony splits in half and uses both cracks.',
              'Every worker becomes a scout at the same time.'
            ],
            answer: 0,
            explain: 'Pratt et al. (2002) found that after a quorum is reached, recruiters switch to transport (carrying), moving about 3x faster.'
          },
          {
            type: 'Vocabulary in context',
            q: 'In the passage, what is a tandem run?',
            choices: [
              'A race between two rival ant colonies',
              'A slow walk where one scout leads one follower directly behind it to a new site',
              'A quick way of carrying eggs underground',
              'A circular track used to test car traffic'
            ],
            answer: 1,
            explain: 'In a tandem run, the follower stays right behind the leader, tapping its abdomen with its antennae to learn the route.'
          },
          {
            type: 'Literal',
            q: 'What surprise did the 2013 study find when comparing whole colonies to single ants?',
            choices: [
              'Colonies always beat single ants on every kind of choice.',
              'Colonies beat single ants on hard choices, while single ants did better on easy choices.',
              'Single ants could never find a new crack.',
              'Colonies always picked the worst crack.'
            ],
            answer: 1,
            explain: 'Sasaki et al. (2013) found colonies outperformed individuals on difficult choices, whereas individuals outperformed colonies on easy ones.'
          },
          {
            type: 'Why it matters for people',
            q: 'Why is rock ant quorum sensing useful for engineers building robot swarms or group decision systems?',
            choices: [
              'It shows how many small units can agree on a tough choice using local checks, without a central boss that could fail.',
              'It proves groups should never listen to single experts.',
              'It requires every member to visit every option first.',
              'It works only inside stone cracks.'
            ],
            answer: 0,
            explain: 'Quorum rules let decentralized teams (and robot swarms) pool information and commit cleanly without a single leader.'
          }
        ],
        sources: ['pratt2002', 'pratt2005', 'sasaki2013', 'pratt2006']
      },
      {
        id: 'ep05',
        pathTitle: 'The Living Raft',
        skill: 'Vowel teams',
        skillDetail: 'Two-syllable attack',
        num: 5,
        title: 'Rescue Teams Made of Ants',
        discipline: 'Engineering',
        hook: 'When the flood hits, fire ants do not wait for help. They become the boat.',
        hookAudio: 'audio/ep05_hook.mp3',
        heroImg: 'img/ep05-hero.jpg',
        heroAlt: 'Thousands of reddish-brown fire ants linked tightly together into a flat waterproof raft floating on clear water',
        secondaryImg: 'img/ep05-bridge.jpg',
        secondaryCaption: 'Army ants lock legs to span a gap with a shifting living bridge.',
        patternFlags: [
          { labId: 'short_vowels', label: 'Short vowels', examples: 'raft, grip, trap, gap' },
          { labId: 'syllables', label: 'Closed & open syllables', examples: 'den·si·ty, ro·bot, wa·ter·proof' }
        ],
        wordLab: [
          {
            id: 'density',
            word: 'density',
            parts: ['den', 'si', 'ty'],
            meaning: 'How tightly packed the mass of an object is for its size.',
            example: 'Trapped air cuts a fire ant raft’s average density by 75 percent.'
          },
          {
            id: 'buoyancy',
            word: 'buoyancy',
            parts: ['buoy', 'an', 'cy'],
            meaning: 'The upward push of water that makes an object float.',
            example: 'Air bubbles under the raft give the colony enough buoyancy to float for months.'
          },
          {
            id: 'mandible',
            word: 'mandible',
            parts: ['man', 'di', 'ble'],
            meaning: 'One of an ant’s two strong jaws used to grip, cut, or carry.',
            example: 'Fire ants lock onto each other using claws, sticky pads, and mandibles.'
          },
          {
            id: 'waterproof',
            word: 'waterproof',
            parts: ['wa', 'ter', 'proof'],
            meaning: 'Able to keep water out and repel droplets.',
            example: 'A linked fire ant raft repels water better than a single ant can.'
          },
          {
            id: 'assemble',
            word: 'assemble',
            parts: ['as', 'sem', 'ble'],
            meaning: 'To put parts together into one working structure.',
            example: 'Fire ants self-assemble into a flat raft in about 100 seconds.'
          }
        ],
        passageAudio: 'audio/ep05_passage.mp3',
        passage: [
          'When flood water rises in the rainforests of Brazil, fire ants do not wait for help. They turn their own bodies into a boat.',
          'In a 2011 study, scientists watched fire ants grip each other foot to foot. They lock on with claws, jaws, and sticky pads. With no tools at all, a colony can build a flat, waterproof raft in about 100 seconds.',
          'A single fire ant is denser than water, so it should sink. When the ants link up, their bodies trap a thin layer of air around and under the raft. That trapped air cuts their average density by 75 percent, so the raft floats high. It also lets ants on the bottom layer breathe, so almost none drown. A fire ant raft can sail on flood water for months. The grip between two ants holds more than 400 times an ant’s own weight.',
          'Army ants solve a different gap in the forest. When their trail hits a drop, workers lock legs to build a living bridge. Other ants march right over their backs. A 2015 study showed that these bridges keep shifting. They grow longer, get wider, or move to make a shortcut as traffic changes. No single ant sees the whole gap.',
          'Engineers are now copying these ant tricks. In 2026, a team at MIT showed small square robot boats that snap together on water, inspired by fire ant rafts. Earlier, Harvard built 1,024 tiny robots called Kilobots that link into shapes, inspired in part by army ant rafts and bridges. None of these robots rescue people yet, but the ants showed us how a team can become the tool.'
        ],
        questions: [
          {
            type: 'Literal',
            q: 'About how fast can fire ants link together into a waterproof raft?',
            choices: [
              'About 100 seconds',
              'About 3 hours',
              'About 2 days',
              'Only when the flood dries up'
            ],
            answer: 0,
            explain: 'Mlot, Tovey & Hu (2011) measured fire ants self-assembling a raft in approximately 100 seconds with no tools.'
          },
          {
            type: 'Literal',
            q: 'Why do ants on the bottom layer of a fire ant raft almost never drown?',
            choices: [
              'They hold their breath for a whole month.',
              'Their linked bodies trap a thin layer of air that lowers density and lets them breathe.',
              'They wear pieces of dry leaves like helmets.',
              'They swim underwater like fish.'
            ],
            answer: 1,
            explain: 'The trapped air layer (plastron) cuts average density by 75% and lets submerged ants breathe.'
          },
          {
            type: 'Vocabulary in context',
            q: 'In the passage, what does the word density mean when it says "A single fire ant is denser than water"?',
            choices: [
              'The ant is longer than a drop of water.',
              'The ant’s mass is packed tighter for its size than water, so it sinks on its own.',
              'The ant is afraid of deep water.',
              'The ant moves slower in the rain.'
            ],
            answer: 1,
            explain: 'A single fire ant has a density around 1.1 g/mL (denser than water), while the air-trapping raft drops to ~0.2 g/mL.'
          },
          {
            type: 'Literal',
            q: 'How do army ant bridges respond when trail traffic changes?',
            choices: [
              'They stay frozen in one spot forever.',
              'They lengthen, widen, or shift position to form shortcuts.',
              'They break apart whenever a second ant walks over.',
              'They wait for a scout to draw a map.'
            ],
            answer: 1,
            explain: 'Reid et al. (2015) showed Eciton army ant bridges dynamically lengthen, widen, and shift in response to traffic and gap geometry.'
          },
          {
            type: 'Why it matters for people',
            q: 'What are engineers at MIT and Harvard trying to build by copying ant rafts and bridges?',
            choices: [
              'Giant robotic ants to scare away rain',
              'Modular robot boats and robot swarms that can snap together into floating platforms or bridges in emergencies',
              'Faster passenger airplanes',
              'Plastic umbrellas for rainforests'
            ],
            answer: 1,
            explain: 'MIT’s FloatForm robot boats (2026) and Harvard’s Kilobots (2014) explore self-assembling structures for future emergency platforms.'
          }
        ],
        sources: ['mlot2011', 'reid2015', 'mit2026', 'kilobots2014']
      }
    ]
  },

  /* ---------- Sound Check: 2–3 minute age-respectful placement screener (12 items, 2 per skill band) ---------- */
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
  ],

  /* ---------- Verified Published Sources ---------- */
  sources: {
    sugiyama2008: {
      cite: 'Sugiyama, Y. et al. (2008). Traffic jams without bottlenecks: experimental evidence for the physical mechanism of the formation of a jam. New Journal of Physics, 10, 033001.',
      finding: '230 m circular track; phantom traffic jams formed spontaneously with 22 or more cars.'
    },
    poissonnier2019: {
      cite: 'Poissonnier, L.-A., Motsch, S., Gautrais, J., Buhl, J., & Dussutour, A. (2019). Experimental investigation of ant traffic under crowded conditions. eLife, 8, e48945.',
      finding: '170 trials with Argentine ants (Linepithema humile, colonies 400 to 25,600); ant flow did not decline even at 80% occupancy, while human flow slows above ~40%.'
    },
    stern2018: {
      cite: 'Stern, R. E. et al. (2018). Dissipation of stop-and-go waves via control of autonomous vehicles: Field experiments. Transportation Research Part C, 89, 205–221.',
      finding: 'One autonomous vehicle in a 21–22 car ring damped stop-and-go traffic waves and reduced fuel use by about 40%.'
    },
    czaczkes2016: {
      cite: 'Czaczkes, T. J. et al. (2016). PLoS ONE, 11(3): e0149720.',
      finding: 'Black garden ants (Lasius niger) lay trail pheromone by pausing ~0.2 s and pressing the tip of the abdomen to the surface.'
    },
    ferguson2021: {
      cite: 'Ferguson, S. T., Bakis, I., & Zwiebel, L. J. (2021). Advances in the Study of Olfaction in Eusocial Ants. Insects, 12(3), 252.',
      finding: 'Olfactory sensory neurons sit beneath hair-like sensilla on ant antennae, where odorant receptors and Orco detect pheromones.'
    },
    gellert2022: {
      cite: 'Gellert, H. R. et al. (2022). Microstructures at the distal tip of ant chemosensory sensilla. Scientific Reports, 12, 19328.',
      finding: 'Basiconic sensilla on outer antenna segments have abundant tiny pores that admit scent molecules.'
    },
    stroeymeyt2018: {
      cite: 'Stroeymeyt, N. et al. (2018). Social network plasticity decreases disease transmission in a eusocial insect. Science, 362(6417), 941–945.',
      finding: '2,266 tagged Lasius niger ants filmed every 0.5 s; within 1 day of exposing 10% of workers (foragers) to Metarhizium spores, social cliques separated, brood moved deeper, and all queens survived.'
    },
    konrad2012: {
      cite: 'Konrad, M. et al. (2012). Social transfer of pathogenic fungus promotes active immunisation in ant colonies. PLoS Biology, 10(4), e1001300.',
      finding: 'Allogrooming transferred tiny, rarely lethal doses of fungal spores to nestmates, upregulating antifungal immune genes.'
    },
    gbd2024: {
      cite: 'GBD 2021 Antimicrobial Resistance Collaborators (2024). Global burden of bacterial antimicrobial resistance 1990–2021. The Lancet (Sep 2024).',
      finding: 'About 1.14 million global deaths in 2021 were directly attributable to bacterial antimicrobial resistance.'
    },
    schultz2024: {
      cite: 'Schultz, T. R. et al. (2024). The coevolution of fungus-ant agriculture. Science.',
      finding: 'Ant fungus farming began roughly 66 million years ago; nearly 250 fungus-farming ant species exist in the Americas and Caribbean.'
    },
    currie1999: {
      cite: 'Currie, C. R., Scott, J. A., Summerbell, R. C., & Malloch, D. (1999). Fungus-growing ants use antibiotic-producing bacteria to control garden parasites. Nature, 398, 701–704 (updated genus Pseudonocardia in Cafaro & Currie, 2005).',
      finding: 'Fungus-growing ants carry antibiotic-producing bacteria on their bodies that suppress the garden parasite Escovopsis.'
    },
    currie2001: {
      cite: 'Currie, C. R., & Stuart, A. E. (2001). Weeding and grooming of pathogens in agriculture by ants. Proceedings of the Royal Society B, 268.',
      finding: 'Leafcutter workers physically groom alien spores and weed out infected chunks of fungus garden.'
    },
    poulsen2010: {
      cite: 'Poulsen, M. et al. (2010). Variation in Pseudonocardia antibiotic defence helps govern parasite-induced morbidity in Acromyrmex leaf-cutting ants. Environmental Microbiology Reports, 2(4), 534–540.',
      finding: 'Some Escovopsis strains resist ant-carried Pseudonocardia antibiotics and cause greater garden loss.'
    },
    goldstein2020: {
      cite: 'Goldstein, S. L., & Klassen, J. L. (2020). Pseudonocardia symbionts of fungus-growing ants and the evolution of defensive secondary metabolism. Frontiers in Microbiology, 11, 621041.',
      finding: 'Ant-associated bacteria can replenish and diversify defensive chemistry over time, including through horizontal gene transfer.'
    },
    pratt2002: {
      cite: 'Pratt, S. C., Mallon, E. B., Sumpter, D. J. T., & Franks, N. R. (2002). Quorum sensing, recruitment, and collective decision-making during colony emigration by the ant Leptothorax (Temnothorax) albipennis. Behavioral Ecology and Sociobiology, 52(2), 117–127.',
      finding: 'About one-third of workers recruit; scouts switch from tandem runs to ~3x faster carrying once a quorum is present.'
    },
    pratt2005: {
      cite: 'Pratt, S. C. (2005). Quorum sensing by encounter rates in the ant Temnothorax albipennis. Behavioral Ecology, 16(2), 488–496.',
      finding: 'Rock ants judge quorum thresholds by their rate of direct encounters with nestmates inside a candidate site.'
    },
    sasaki2013: {
      cite: 'Sasaki, T., Granovskiy, B., Mann, R. P., Sumpter, D. J. T., & Pratt, S. C. (2013). Ant colonies outperform individuals when a sensory discrimination task is difficult but not when it is easy. PNAS, 110(34).',
      finding: 'Colonies beat lone ants on hard nest choices, while lone ants outperformed colonies on easy choices.'
    },
    pratt2006: {
      cite: 'Pratt, S. C., & Sumpter, D. J. T. (2006). A tunable algorithm for collective decision-making. PNAS.',
      finding: 'Colonies adjust quorum thresholds to trade speed for accuracy depending on urgency.'
    },
    mlot2011: {
      cite: 'Mlot, N. J., Tovey, C. A., & Hu, D. L. (2011). Fire ants self-assemble into waterproof rafts to survive floods. PNAS, 108(19), 7669–7673.',
      finding: 'Fire ants build waterproof rafts in ~100 s; trapped air reduces average density by 75% (from ~1.1 to ~0.2 g/mL), lets bottom ants breathe, and grips hold >400x body weight.'
    },
    reid2015: {
      cite: 'Reid, C. R. et al. (2015). Army ants dynamically adjust living bridges in response to a cost-benefit trade-off. PNAS.',
      finding: 'Eciton army ant living bridges lengthen, widen, and shift position dynamically in response to traffic and gap geometry.'
    },
    mit2026: {
      cite: 'MIT News (9 Jul 2026). Tiny robot boats build floating structures (FloatForm).',
      finding: '21 cm square robot boats latch together on water into floating platforms, inspired by fire ant rafts.'
    },
    kilobots2014: {
      cite: 'Harvard SEAS (14 Aug 2014). Self-organizing thousand-robot swarm (Kilobots).',
      finding: '1,024 simple robots self-assemble into shapes, inspired in part by army ant rafts and bridges.'
    }
  }
};
