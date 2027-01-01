#!/usr/bin/env node
/* Generate js/topics-data.js from data/topics.json.
   Run: node scripts/build-topics.js          (write js/topics-data.js)
        node scripts/build-topics.js --check  (fail if out of sync) */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const srcPath = path.join(root, 'data', 'topics.json');
const outPath = path.join(root, 'js', 'topics-data.js');

const raw = fs.readFileSync(srcPath, 'utf8');
const parsed = JSON.parse(raw);
if (!Array.isArray(parsed.topics) || parsed.topics.length === 0) {
  throw new Error('data/topics.json must contain a non-empty topics array');
}
for (const t of parsed.topics) {
  for (const key of ['id', 'name', 'blurb', 'image', 'wowImage', 'lessons']) {
    if (t[key] === undefined) throw new Error('Topic ' + t.id + ' missing required field: ' + key);
  }
}

const out = '/* Generated from data/topics.json — do not edit by hand. Run: node scripts/build-topics.js */\n' +
  'window.ASR_TOPICS = ' + JSON.stringify(parsed, null, 2) + ';\n';

if (process.argv.includes('--check')) {
  const existing = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
  if (existing !== out) {
    console.error('js/topics-data.js is out of sync with data/topics.json. Run: node scripts/build-topics.js');
    process.exit(1);
  }
  console.log('OK: js/topics-data.js matches data/topics.json (' + parsed.topics.length + ' topics)');
} else {
  fs.writeFileSync(outPath, out, 'utf8');
  console.log('Wrote js/topics-data.js (' + parsed.topics.length + ' topics)');
}
