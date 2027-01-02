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

const parsed = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
if (!Array.isArray(parsed.units) || parsed.units.length !== 22) {
  throw new Error('data/scope-and-sequence.json must contain 22 units');
}
const raw = fs.readFileSync(fs.existsSync(externalPath) ? externalPath : copyPath, 'utf8');
const colony = JSON.parse(raw);
const topicsPath = path.join(root, 'data', 'topics.json');
const topicsRaw = fs.readFileSync(topicsPath, 'utf8');
const topicsData = JSON.parse(topicsRaw);
const topics = topicsData.topics;

const unitsDir = path.join(root, 'data', 'units');
const imported = JSON.parse(fs.readFileSync(path.join(root, 'data', 'imported-units.json'), 'utf8')).units;
const builtLessons = new Set(
  imported.map((n) => 'unit' + String(n).padStart(2, '0') + '.json')
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(unitsDir, f), 'utf8')).lessons.map((l) => l.id))
);
const sourceLessons = new Map(colony.units.flatMap((u) => u.lessons).map((l) => [l.id, l]));

// The current scope determines world membership, including future regrouping.
for (const l of sourceLessons.values()) {
  if (l.topic && !topics.some((t) => t.name === l.topic)) {
    const world = (colony.topicWorlds || []).find((w) => w.name === l.topic) || {};
    const base = l.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'world';
    let id = base, n = 2;
    while (topics.some((t) => t.id === id)) id = base + '-' + n++;
    topics.push({ id, name: l.topic, blurb: world.about || '', image: null, wowImage: null, lessons: [] });
  }
}
let mappingChanged = false;
topics.forEach((t) => {
  const lessons = [...sourceLessons.values()].filter((l) => l.topic === t.name).map((l) => l.id);
  if (JSON.stringify(t.lessons) === JSON.stringify(lessons)) return;
  t.lessons = lessons;
  mappingChanged = true;
});
const topicsOut = mappingChanged ? JSON.stringify(topicsData, null, 2) + '\n' : topicsRaw;
const topicJsOut = '/* Generated from data/topics.json — do not edit by hand. Run: node scripts/build-topics.js */' + '\n' +
  'window.ASR_TOPICS = ' + JSON.stringify(topicsData, null, 2) + ';' + '\n';

for (const u of parsed.units) {
  for (const l of u.lessons) {
    const source = sourceLessons.get(l.id);
    if (!source) throw new Error('Ant Colony scope is missing lesson ' + l.id);
    const topic = source ? topics.find((t) => t.name === source.topic) : null;
    if (source && !topic) throw new Error('Unknown topic for lesson ' + l.id + ': ' + source.topic);
    l.title = source.title;
    l.topicId = topic ? topic.id : null;
    delete l.draftTopic;
    if (source.titleDraft) l.titleDraft = true;
    else delete l.titleDraft;
    l.status = builtLessons.has(l.id) ? 'built' : 'upcoming';
    if (source.cluster) l.cluster = source.cluster;
    else delete l.cluster;
  }
}
parsed.contentSource = 'Ant Colony scope-and-sequence.json (topics and lesson titles)';

const scopeOut = JSON.stringify(parsed, null, 2) + '\n';
const out = '/* Generated from data/scope-and-sequence.json — do not edit by hand. Run: node scripts/build-scope.js */\n' +
  'window.ASR_SCOPE = ' + JSON.stringify(parsed, null, 2) + ';\n';
const outputs = [[copyPath, raw], [srcPath, scopeOut], [outPath, out],
  [topicsPath, topicsOut], [path.join(root, 'js', 'topics-data.js'), topicJsOut]];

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
