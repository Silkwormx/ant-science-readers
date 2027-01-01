#!/usr/bin/env node
/* Generate js/scope-data.js from data/scope-and-sequence.json (Island Readers 22-unit scope, 59 lessons).
   Run: node scripts/build-scope.js          (write js/scope-data.js)
        node scripts/build-scope.js --check  (fail if out of sync) */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const srcPath = path.join(root, 'data', 'scope-and-sequence.json');
const outPath = path.join(root, 'js', 'scope-data.js');

const parsed = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
if (!Array.isArray(parsed.units) || parsed.units.length !== 22) {
  throw new Error('data/scope-and-sequence.json must contain 22 units');
}
const out = '/* Generated from data/scope-and-sequence.json — do not edit by hand. Run: node scripts/build-scope.js */\n' +
  'window.ASR_SCOPE = ' + JSON.stringify(parsed, null, 2) + ';\n';

if (process.argv.includes('--check')) {
  const existing = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
  if (existing !== out) {
    console.error('js/scope-data.js is out of sync with data/scope-and-sequence.json. Run: node scripts/build-scope.js');
    process.exit(1);
  }
  console.log('OK: js/scope-data.js matches data/scope-and-sequence.json (' + parsed.units.length + ' units, ' + parsed.totalLessons + ' lessons)');
} else {
  fs.writeFileSync(outPath, out, 'utf8');
  console.log('Wrote js/scope-data.js (' + parsed.units.length + ' units, ' + parsed.totalLessons + ' lessons)');
}
