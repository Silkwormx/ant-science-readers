#!/usr/bin/env node
/* Sync Ant Colony topic titles into the published Island Readers 22-unit, 59-lesson phonics scope.
   Run: node scripts/build-scope.js          (write scope data)
        node scripts/build-scope.js --check  (fail if out of sync) */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const srcPath = path.join(root, 'data', 'scope-and-sequence.json');
const outPath = path.join(root, 'js', 'scope-data.js');
const externalPath = '/workspace/ant-colony/code-lab/scope-and-sequence.json';
const copyPath = path.join(root, 'data', 'ant-colony-scope.json');

// Ant Colony splits some units differently. Match those lessons by phonics pattern.
// Lesson 17.2 (soft g) has no separate lesson in Ant Colony's plan.
const PATTERN_MAP = {
  '17.2': null,
  '19.1': '19.1', '19.2': '19.3',
  '21.1': '21.1', '21.2': '21.3',
  '22.1': '22.1', '22.2': '22.3', '22.3': '22.4'
};

const parsed = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
if (!Array.isArray(parsed.units) || parsed.units.length !== 22) {
  throw new Error('data/scope-and-sequence.json must contain 22 units');
}
const raw = fs.readFileSync(fs.existsSync(externalPath) ? externalPath : copyPath, 'utf8');
const colony = JSON.parse(raw);
const topics = JSON.parse(fs.readFileSync(path.join(root, 'data', 'topics.json'), 'utf8')).topics;
// Ant Colony's titles are final, but these app lessons combine or split patterns differently.
const PARTIAL_MAP = new Set(['13.3', '17.1', '19.1', '19.2', '21.1', '21.2', '22.2', '22.3']);
const unitsDir = path.join(root, 'data', 'units');
const builtLessons = new Set(
  fs.readdirSync(unitsDir).filter((f) => /^unit\d+\.json$/.test(f))
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(unitsDir, f), 'utf8')).lessons.map((l) => l.id))
);
const sourceLessons = new Map(colony.units.flatMap((u) => u.lessons).map((l) => [l.id, l]));

for (const u of parsed.units) {
  for (const l of u.lessons) {
    const sourceId = Object.prototype.hasOwnProperty.call(PATTERN_MAP, l.id) ? PATTERN_MAP[l.id] : l.id;
    const source = sourceId ? sourceLessons.get(sourceId) : null;
    if (sourceId && !source) throw new Error('Ant Colony scope is missing lesson ' + sourceId);
    const topic = source ? topics.find((t) => t.name === source.topic) : null;
    if (source && !topic) throw new Error('Unknown topic for lesson ' + l.id + ': ' + source.topic);
    l.title = source ? source.title : null;
    l.topicId = topic ? topic.id : null;
    delete l.draftTopic;
    if (source && PARTIAL_MAP.has(l.id)) l.titleDraft = true;
    else delete l.titleDraft;
    l.status = builtLessons.has(l.id) ? 'built' : 'upcoming';
  }
}
parsed.contentSource = 'Ant Colony scope-and-sequence.json (topics and lesson titles)';

const scopeOut = JSON.stringify(parsed, null, 2) + '\n';
const out = '/* Generated from data/scope-and-sequence.json — do not edit by hand. Run: node scripts/build-scope.js */\n' +
  'window.ASR_SCOPE = ' + JSON.stringify(parsed, null, 2) + ';\n';
const outputs = [[copyPath, raw], [srcPath, scopeOut], [outPath, out]];

if (process.argv.includes('--check')) {
  for (const [file, value] of outputs) {
    const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    if (existing !== value) {
      console.error(path.relative(root, file) + ' is out of sync. Run: node scripts/build-scope.js');
      process.exit(1);
    }
  }
  console.log('OK: scope matches Ant Colony topics and titles (' + parsed.units.length + ' units, ' + parsed.totalLessons + ' lessons)');
} else {
  for (const [file, value] of outputs) fs.writeFileSync(file, value, 'utf8');
  console.log('Wrote scope data (' + parsed.units.length + ' units, ' + parsed.totalLessons + ' lessons)');
}
