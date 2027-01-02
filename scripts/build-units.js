#!/usr/bin/env node
/* Copy explicitly selected Ant Colony unit JSON files into data/units/ and generate js/unitNN-data.js.
   Schema: code-lab-unit-content/1
   Run: node scripts/build-units.js              (sync units in data/imported-units.json)
        node scripts/build-units.js --import 3   (add unit 3 to the list and sync)
        node scripts/build-units.js --check      (verify listed units in sync) */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const srcDir = '/workspace/ant-colony/code-lab/units';
const dstDir = path.join(root, 'data', 'units');
const listPath = path.join(root, 'data', 'imported-units.json');
const checkOnly = process.argv.includes('--check');

if (!checkOnly) fs.mkdirSync(dstDir, { recursive: true });

const listed = JSON.parse(fs.readFileSync(listPath, 'utf8'));
if (!Array.isArray(listed.units) || listed.units.some((n) => !Number.isInteger(n) || n < 1 || n > 22)) {
  throw new Error('data/imported-units.json must contain a list of unit numbers');
}
const importAt = process.argv.indexOf('--import');
if (importAt !== -1) {
  if (checkOnly) throw new Error('--import cannot be combined with --check');
  const args = process.argv.slice(importAt + 1);
  if (!args.length) throw new Error('--import needs at least one unit number');
  for (const arg of args) {
    const n = Number(arg);
    if (!/^\d+$/.test(arg) || n < 1 || n > 22) throw new Error('Invalid unit number: ' + arg);
    if (!listed.units.includes(n)) listed.units.push(n);
  }
  listed.units.sort((a, b) => a - b);
}
const files = [...new Set(listed.units)].map((n) => 'unit' + String(n).padStart(2, '0') + '.json');
if (!files.length) throw new Error('No units listed in data/imported-units.json');

for (const file of files) {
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

const indexPath = path.join(root, 'index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');
const indent = '';
const scriptLine = (file) => indent + '<script src="js/' + file.replace('.json', '-data.js') + '"></' + 'script>';
const loaded = [...indexHtml.matchAll(/^<script src="js\/(unit\d+)-data\.js"><\/script>\n?/gm)];
if (!loaded.length) throw new Error('index.html has no unit data scripts');
const first = loaded[0].index;
const last = loaded[loaded.length - 1];
const nextHtml = indexHtml.slice(0, first) + files.map(scriptLine).join('\n') + '\n' +
  indexHtml.slice(last.index + last[0].length);

if (checkOnly) {
  if (nextHtml !== indexHtml) {
    console.error('index.html unit scripts are out of sync with data/imported-units.json');
    process.exit(1);
  }
  const available = fs.existsSync(srcDir) ? fs.readdirSync(srcDir).filter((f) => /^unit\d+\.json$/.test(f)).sort() : [];
  for (const f of available.filter((f) => !files.includes(f))) {
    console.log('Available, not imported: ' + f);
  }
} else {
  fs.writeFileSync(listPath, JSON.stringify(listed, null, 2) + '\n', 'utf8');
  fs.writeFileSync(indexPath, nextHtml, 'utf8');
}
