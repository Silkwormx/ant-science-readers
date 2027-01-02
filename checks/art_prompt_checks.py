"""Ensure Student Mode never exposes prompts written for image generation."""

ART_PROMPTS = r"""() => {
  if (!window.ASR_NAV || ASR_NAV.isTeacherMode()) return [];
  const prompts = new Set();
  const add = p => { if (typeof p === 'string' && p.trim()) prompts.add(p.trim()); };
  for (const u of Object.values(window.ASR_UNITS || {})) {
    add(u.intro_story && u.intro_story.wow_image_subject);
    add(u.cover_art && u.cover_art.prompt);
    for (const l of u.lessons || []) {
      for (const a of l.art || []) add(a.prompt);
      add(l.direct && l.direct.picture_subject);
      for (const m of (l.games && l.games.picture_match) || []) add(m.image);
    }
  }
  const root = document.body;
  const texts = [root.textContent || ''];
  for (const e of root.querySelectorAll('*')) {
    for (const a of e.attributes) {
      if (['alt','title','aria-label','aria-description','aria-details','placeholder'].includes(a.name) ||
          a.name.startsWith('data-')) texts.push(a.value);
    }
  }
  const combined = texts.join('\n');
  const errors = [...prompts].filter(p => combined.includes(p))
    .map(p => 'student screen renders an art prompt: ' + p.slice(0, 100));
  if (root.querySelector('.art-placeholder-prompt, .art-placeholder-kicker'))
    errors.push('student screen renders a teacher art placeholder');
  return errors;
}"""
