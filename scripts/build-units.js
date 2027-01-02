#!/usr/bin/env node
/* Copy Ant Colony unit JSON files into data/units/ and generate js/unitNN-data.js.
   Schema: code-lab-unit-content/1
   Run: node scripts/build-units.js              (sync units already in the app)
        node scripts/build-units.js --import 2   (import a new unit and sync existing ones)
        node scripts/build-units.js --check      (verify imported units in sync) */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const srcDir = '/workspace/ant-colony/code-lab/units';
const dstDir = path.join(root, 'data', 'units');
const checkOnly = process.argv.includes('--check');

fs.mkdirSync(dstDir, { recursive: true });

const files = (fs.existsSync(srcDir) ? fs.readdirSync(srcDir) : fs.readdirSync(dstDir))
  .filter((f) => /^unit\d+\.json$/.test(f))
  .sort();

if (!files.length) throw new Error('No unitNN.json files found');

const importAt = process.argv.indexOf('--import');
const requested = new Set();
if (importAt !== -1) {
  if (checkOnly) throw new Error('--import cannot be combined with --check');
  for (const arg of process.argv.slice(importAt + 1)) {
    if (!/^\d+$/.test(arg)) throw new Error('Invalid unit number: ' + arg);
    const file = 'unit' + String(Number(arg)).padStart(2, '0') + '.json';
    if (!files.includes(file)) throw new Error('Unit file not found: ' + file);
    requested.add(file);
  }
  if (!requested.size) throw new Error('--import needs at least one unit number');
}

for (const file of files) {
  // Ant Colony can deliver later units before the app is ready to include them.
  if (!fs.existsSync(path.join(dstDir, file)) && !requested.has(file)) {
    console.log('Available, not imported: ' + file + ' (use --import ' + Number(file.slice(4, -5)) + ')');
    continue;
  }
  const srcPath = fs.existsSync(path.join(srcDir, file)) ? path.join(srcDir, file) : path.join(dstDir, file);
  const dstPath = path.join(dstDir, file);
  const raw = fs.readFileSync(srcPath, 'utf8');
  const parsed = JSON.parse(raw);
  const schemaVal = parsed["schema_version"] || parsed.schema || parsed.format;
  if (schemaVal !== 'code-lab-unit-content/1') {
    throw new Error(file + ': unexpected schema ' + schemaVal);
  }
  const unitNum = parsed.unit;
  const jsName = file.replace(/\.json$/, '-data.js');
  const jsPath = path.join(root, 'js', jsName);
  const jsOut = '/* Generated from data/units/' + file + ' — do not edit by hand. Run: node scripts/build-units.js */\n' +
    'window.ASR_UNITS = window.ASR_UNITS || {};\n' +
    'window.ASR_UNITS[' + JSON.stringify(String(unitNum)) + '] = ' + JSON.stringify(parsed, null, 2) + ';\n';

  if (checkOnly) {
    if (!fs.existsSync(dstPath) || fs.readFileSync(dstPath, 'utf8') !== raw) {
      console.error('data/units/' + file + ' is out of sync with ' + srcPath);
      process.exit(1);
    }
    if (!fs.existsSync(jsPath) || fs.readFileSync(jsPath, 'utf8') !== jsOut) {
      console.error('js/' + jsName + ' is out of sync with data/units/' + file);
      process.exit(1);
    }
    console.log('OK: Unit ' + unitNum + ' (' + parsed.lessons.length + ' lessons) in sync.');
  } else {
    fs.writeFileSync(dstPath, raw, 'utf8');
    fs.writeFileSync(jsPath, jsOut, 'utf8');
    console.log('Built data/units/' + file + ' and js/' + jsName + ' (' + parsed.lessons.length + ' lessons).');
  }
}
