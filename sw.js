/* Service worker adapted from Island Readers.
   Code (HTML/JS/CSS) is network-first so updates win; media (images/audio/fonts) is cache-first. */
const CACHE = 'asr-20261226a';
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./js/codelab.js",
  "./js/config.js",
  "./js/core.js",
  "./js/data.js",
  "./js/lesson.js",
  "./js/screens.js",
  "./js/soundcheck.js",
  "./js/timings.js",
  "./fonts/Andika-Bold.woff2",
  "./fonts/Andika-OFL-NOTE.txt",
  "./fonts/Andika-Regular.woff2",
  "./img/dive-antenna.jpg",
  "./img/dive-pullback.jpg",
  "./img/dive-sensillum.jpg",
  "./img/dive-trail.jpg",
  "./img/ep01-hero.jpg",
  "./img/ep01-macro.jpg",
  "./img/ep01-road.jpg",
  "./img/ep02-grooming.jpg",
  "./img/ep02-hero.jpg",
  "./img/ep02-terrarium.jpg",
  "./img/ep03-coated.jpg",
  "./img/ep03-hero.jpg",
  "./img/ep03-weeding.jpg",
  "./img/ep04-carrying.jpg",
  "./img/ep04-hero.jpg",
  "./img/ep04-tandem.jpg",
  "./img/ep05-bridge.jpg",
  "./img/ep05-hero.jpg",
  "./img/ep05-robots.jpg",
  "./img/hero-scent.jpg",
  "./img/icon-192.png",
  "./img/icon-512.png",
  "./audio/cl_dg_ch.mp3",
  "./audio/cl_dg_ck.mp3",
  "./audio/cl_dg_s1.mp3",
  "./audio/cl_dg_s2.mp3",
  "./audio/cl_dg_s3.mp3",
  "./audio/cl_dg_sh.mp3",
  "./audio/cl_dg_th.mp3",
  "./audio/cl_sv_a.mp3",
  "./audio/cl_sv_e.mp3",
  "./audio/cl_sv_i.mp3",
  "./audio/cl_sv_o.mp3",
  "./audio/cl_sv_s1.mp3",
  "./audio/cl_sv_s2.mp3",
  "./audio/cl_sv_s3.mp3",
  "./audio/cl_sv_u.mp3",
  "./audio/cl_sy_evaporation.mp3",
  "./audio/cl_sy_fungus.mp3",
  "./audio/cl_sy_insect.mp3",
  "./audio/cl_sy_protect.mp3",
  "./audio/cl_sy_robot.mp3",
  "./audio/cl_sy_s1.mp3",
  "./audio/cl_sy_s2.mp3",
  "./audio/cl_sy_s3.mp3",
  "./audio/cl_sy_signal.mp3",
  "./audio/cl_w_ant.mp3",
  "./audio/cl_w_chomp.mp3",
  "./audio/cl_w_crush.mp3",
  "./audio/cl_w_drop.mp3",
  "./audio/cl_w_fresh.mp3",
  "./audio/cl_w_grip.mp3",
  "./audio/cl_w_nest.mp3",
  "./audio/cl_w_path.mp3",
  "./audio/cl_w_sand.mp3",
  "./audio/cl_w_thick.mp3",
  "./audio/cl_w_track.mp3",
  "./audio/cl_w_trap.mp3",
  "./audio/dive_warmup.mp3",
  "./audio/ep01_hook.mp3",
  "./audio/ep01_passage.mp3",
  "./audio/ep02_hook.mp3",
  "./audio/ep02_passage.mp3",
  "./audio/ep03_hook.mp3",
  "./audio/ep03_passage.mp3",
  "./audio/ep04_hook.mp3",
  "./audio/ep04_passage.mp3",
  "./audio/ep05_hook.mp3",
  "./audio/ep05_passage.mp3",
  "./audio/sc_crust.mp3",
  "./audio/sc_drift.mp3",
  "./audio/sc_float.mp3",
  "./audio/sc_fresh.mp3",
  "./audio/sc_fungus.mp3",
  "./audio/sc_leg.mp3",
  "./audio/sc_map.mp3",
  "./audio/sc_nest.mp3",
  "./audio/sc_path.mp3",
  "./audio/sc_robot.mp3",
  "./audio/sc_swarm.mp3",
  "./audio/sc_trap.mp3",
  "./audio/wl_antenna.mp3",
  "./audio/wl_antenna_def.mp3",
  "./audio/wl_antenna_p0.mp3",
  "./audio/wl_antenna_p1.mp3",
  "./audio/wl_antenna_p2.mp3",
  "./audio/wl_antibiotic.mp3",
  "./audio/wl_antibiotic_def.mp3",
  "./audio/wl_antibiotic_p0.mp3",
  "./audio/wl_antibiotic_p1.mp3",
  "./audio/wl_antibiotic_p2.mp3",
  "./audio/wl_antibiotic_p3.mp3",
  "./audio/wl_antibiotic_p4.mp3",
  "./audio/wl_assemble.mp3",
  "./audio/wl_assemble_def.mp3",
  "./audio/wl_assemble_p0.mp3",
  "./audio/wl_assemble_p1.mp3",
  "./audio/wl_assemble_p2.mp3",
  "./audio/wl_autonomous.mp3",
  "./audio/wl_autonomous_def.mp3",
  "./audio/wl_autonomous_p0.mp3",
  "./audio/wl_autonomous_p1.mp3",
  "./audio/wl_autonomous_p2.mp3",
  "./audio/wl_autonomous_p3.mp3",
  "./audio/wl_bacteria.mp3",
  "./audio/wl_bacteria_def.mp3",
  "./audio/wl_bacteria_p0.mp3",
  "./audio/wl_bacteria_p1.mp3",
  "./audio/wl_bacteria_p2.mp3",
  "./audio/wl_bacteria_p3.mp3",
  "./audio/wl_brood.mp3",
  "./audio/wl_brood_def.mp3",
  "./audio/wl_brood_p0.mp3",
  "./audio/wl_buoyancy.mp3",
  "./audio/wl_buoyancy_def.mp3",
  "./audio/wl_buoyancy_p0.mp3",
  "./audio/wl_buoyancy_p1.mp3",
  "./audio/wl_buoyancy_p2.mp3",
  "./audio/wl_collision.mp3",
  "./audio/wl_collision_def.mp3",
  "./audio/wl_collision_p0.mp3",
  "./audio/wl_collision_p1.mp3",
  "./audio/wl_collision_p2.mp3",
  "./audio/wl_density.mp3",
  "./audio/wl_density_def.mp3",
  "./audio/wl_density_p0.mp3",
  "./audio/wl_density_p1.mp3",
  "./audio/wl_density_p2.mp3",
  "./audio/wl_emigrate.mp3",
  "./audio/wl_emigrate_def.mp3",
  "./audio/wl_emigrate_p0.mp3",
  "./audio/wl_emigrate_p1.mp3",
  "./audio/wl_emigrate_p2.mp3",
  "./audio/wl_encounter.mp3",
  "./audio/wl_encounter_def.mp3",
  "./audio/wl_encounter_p0.mp3",
  "./audio/wl_encounter_p1.mp3",
  "./audio/wl_encounter_p2.mp3",
  "./audio/wl_forager.mp3",
  "./audio/wl_forager_def.mp3",
  "./audio/wl_forager_p0.mp3",
  "./audio/wl_forager_p1.mp3",
  "./audio/wl_forager_p2.mp3",
  "./audio/wl_fungus.mp3",
  "./audio/wl_fungus_def.mp3",
  "./audio/wl_fungus_p0.mp3",
  "./audio/wl_fungus_p1.mp3",
  "./audio/wl_immune.mp3",
  "./audio/wl_immune_def.mp3",
  "./audio/wl_immune_p0.mp3",
  "./audio/wl_immune_p1.mp3",
  "./audio/wl_mandible.mp3",
  "./audio/wl_mandible_def.mp3",
  "./audio/wl_mandible_p0.mp3",
  "./audio/wl_mandible_p1.mp3",
  "./audio/wl_mandible_p2.mp3",
  "./audio/wl_occupancy.mp3",
  "./audio/wl_occupancy_def.mp3",
  "./audio/wl_occupancy_p0.mp3",
  "./audio/wl_occupancy_p1.mp3",
  "./audio/wl_occupancy_p2.mp3",
  "./audio/wl_occupancy_p3.mp3",
  "./audio/wl_outbreak.mp3",
  "./audio/wl_outbreak_def.mp3",
  "./audio/wl_outbreak_p0.mp3",
  "./audio/wl_outbreak_p1.mp3",
  "./audio/wl_parasite.mp3",
  "./audio/wl_parasite_def.mp3",
  "./audio/wl_parasite_p0.mp3",
  "./audio/wl_parasite_p1.mp3",
  "./audio/wl_parasite_p2.mp3",
  "./audio/wl_pathogen.mp3",
  "./audio/wl_pathogen_def.mp3",
  "./audio/wl_pathogen_p0.mp3",
  "./audio/wl_pathogen_p1.mp3",
  "./audio/wl_pathogen_p2.mp3",
  "./audio/wl_pheromone.mp3",
  "./audio/wl_pheromone_def.mp3",
  "./audio/wl_pheromone_p0.mp3",
  "./audio/wl_pheromone_p1.mp3",
  "./audio/wl_pheromone_p2.mp3",
  "./audio/wl_quorum.mp3",
  "./audio/wl_quorum_def.mp3",
  "./audio/wl_quorum_p0.mp3",
  "./audio/wl_quorum_p1.mp3",
  "./audio/wl_recruit.mp3",
  "./audio/wl_recruit_def.mp3",
  "./audio/wl_recruit_p0.mp3",
  "./audio/wl_recruit_p1.mp3",
  "./audio/wl_resistant.mp3",
  "./audio/wl_resistant_def.mp3",
  "./audio/wl_resistant_p0.mp3",
  "./audio/wl_resistant_p1.mp3",
  "./audio/wl_resistant_p2.mp3",
  "./audio/wl_tandem.mp3",
  "./audio/wl_tandem_def.mp3",
  "./audio/wl_tandem_p0.mp3",
  "./audio/wl_tandem_p1.mp3",
  "./audio/wl_waterproof.mp3",
  "./audio/wl_waterproof_def.mp3",
  "./audio/wl_waterproof_p0.mp3",
  "./audio/wl_waterproof_p1.mp3",
  "./audio/wl_waterproof_p2.mp3"
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.all(
      ASSETS.map((u) => c.add(u).catch(() => null))
    ))
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  const isCode = req.mode === 'navigate' || /\.(html|js|css|webmanifest)$/i.test(url.pathname);
  if (isCode) {
    e.respondWith((async () => {
      try {
        const net = await fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
        if (net && net.ok) {
          const c = await caches.open(CACHE);
          c.put(req.mode === 'navigate' ? './index.html' : req, net.clone());
        }
        return net;
      } catch (err) {
        return (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await caches.match('./index.html') : Response.error());
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const net = await fetch(req);
    if (net && net.ok && net.status === 200 && !req.headers.has('range')) {
      const c = await caches.open(CACHE);
      c.put(req, net.clone());
    }
    return net;
  })());
});
