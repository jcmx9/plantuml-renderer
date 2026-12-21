#!/usr/bin/env node
// Dependency-freier Smoke-Test für plantuml-renderer.html.
// Extrahiert das Inline-<script> in eine vm-Sandbox und prüft die reine
// Pipeline (parsePlantUML → resolveItems → computeCriticalPath) sowie die
// Security-Helper. Ein kleiner DOM-Ersatz testet zusätzlich die Ansichtssteuerung.
//
//   node scripts/smoke-test.js
//
// Exit 0 = alles grün, Exit 1 = mindestens ein Check rot.
// Läuft lokal und in der CI (.github/workflows/ci.yml).

'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const HTML = path.join(ROOT, 'plantuml-renderer.html');

// --- Inline-JS aus der HTML extrahieren (letzter <script>-Block am Dateiende) ---
const html = fs.readFileSync(HTML, 'utf8');
const lines = html.split(/\r?\n/);
const start = lines.findIndex(l => l.trim() === '<script>');
const end = lines.findLastIndex(l => l.trim() === '</script>');
if (start < 0 || end <= start) throw new Error('Inline-Skript fehlt');
let init;
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    id, value: '', style: {}, checked: true, clientWidth: 800,
    addEventListener(type, fn) { this[type] = fn; },
    querySelector() { return null; }, replaceChildren() {},
  });
  return elements.get(id);
}
const sandbox = vm.createContext({
  console, window: { addEventListener() {} },
  document: {
    getElementById: element,
    addEventListener(type, fn) { if (type === 'DOMContentLoaded') init = fn; },
  },
});
const run = code => vm.runInContext(code, sandbox, { timeout: 5000 });
run(lines.slice(start + 1, end).join('\n'));

const { parsePlantUML, resolveItems, computeCriticalPath, safeHref, safeColor } = sandbox;

let failures = 0;
function check(name, cond, detail) {
  const ok = !!cond;
  if (!ok) failures++;
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : '  → ' + (detail || '')}`);
}
function pipeline(puml) {
  const p = parsePlantUML(puml);
  const items = resolveItems(p.rawItems, p.closedDates, p.closedWeekdays, p.openOverrides);
  const cp = computeCriticalPath(items);
  return {
    parseWarnings: (p.parseWarnings || []).length,
    unresolved: (items._unresolvedDetails || []).length,
    critical: cp.criticalNodes,
    cycle: !!cp.cycleDetected,
  };
}

console.log('Funktionen exponiert:');
check('parsePlantUML', typeof parsePlantUML === 'function');
check('resolveItems', typeof resolveItems === 'function');
check('computeCriticalPath', typeof computeCriticalPath === 'function');
check('safeHref', typeof safeHref === 'function');
check('safeColor', typeof safeColor === 'function');
if (failures) { console.error('\nAbbruch: Kernfunktionen nicht im vm-Scope (Scope-Bruch im Script?)'); process.exit(1); }

console.log('\nSecurity-Helper:');
for (const [inp, exp] of [
  ['https://example.com', 'https://example.com'],
  ['mailto:a@b.de', 'mailto:a@b.de'],
  ['#anchor', '#anchor'],
  ['javascript:alert(1)', null],
  ['data:text/html,x', null],
  ['vbscript:x', null],
]) check(`safeHref(${JSON.stringify(inp)})`, safeHref(inp) === exp, `=> ${JSON.stringify(safeHref(inp))}`);
for (const [inp, exp] of [
  ['#fff', '#fff'],
  ['#a0c4ff', '#a0c4ff'],
  ['GreenYellow', 'GreenYellow'],
  ['#fff"onload=alert(1)', null],
  ['"><script>', null],
]) check(`safeColor(${JSON.stringify(inp)})`, safeColor(inp) === exp, `=> ${JSON.stringify(safeColor(inp))}`);

console.log('\nCPM-Verhalten (Komponenten-Ende):');
const side = pipeline(`@startgantt
Project starts 2026-01-01
[A] starts 2026-01-01 and lasts 10 days
[B] starts at [A]'s end and lasts 5 days
[C] starts at [A]'s end and lasts 2 days
@endgantt`);
check('Seitenkette: A,B kritisch', side.critical.has('A') && side.critical.has('B'));
check('Seitenkette: C NICHT kritisch (echter Slack)', !side.critical.has('C'), `kritisch=${[...side.critical].join(',')}`);

const iso = pipeline(`@startgantt
Project starts 2026-01-01
[A] starts 2026-01-01 and lasts 10 days
[B] starts at [A]'s end and lasts 5 days
[doc] starts 2026-07-01 and lasts 2 days
@endgantt`);
check('Isolierter Spät-Task entkritisiert Hauptkette nicht', iso.critical.has('A') && iso.critical.has('B'));

const lin = pipeline(`@startgantt
Project starts 2026-01-01
[A] starts 2026-01-01 and lasts 5 days
[B] starts at [A]'s end and lasts 5 days
[C] starts at [B]'s end and lasts 5 days
@endgantt`);
check('Lineare Kette: A,B,C alle kritisch', lin.critical.size === 3, `size=${lin.critical.size}`);

console.log('\nDatums-Semantik:');
const { parseDate, dateToISO, daysBetween } = sandbox;
function taskSpan(puml, name) {
  const p = parsePlantUML(puml);
  resolveItems(p.rawItems, p.closedDates, p.closedWeekdays, p.openOverrides);
  const t = p.rawItems.find(i => i.name === name);
  return `${dateToISO(t.start)}..${dateToISO(t.end)}`;
}
// Intern ist `end` exklusiv; PlantUML zählt den Endtag mit (requires 15 days ↔ D+0 … ends D+14).
check('starts/ends: Endtag zählt mit', taskSpan('Project starts 2026-01-05\n[A] starts 2026-01-05 and ends 2026-01-07', 'A') === '2026-01-05..2026-01-08');
check('starts/ends am selben Tag = 1 Tag', taskSpan('Project starts 2026-01-05\n[A] starts 2026-01-05 and ends 2026-01-05', 'A') === '2026-01-05..2026-01-06');
check('ends D+14 ≙ requires 15 days', taskSpan('Project starts 2020-07-01\n[A] starts D+0 and ends D+14', 'A') === taskSpan('Project starts 2020-07-01\n[A] starts D+0 and requires 15 days', 'A'));
check('lasts 3 days = 3 Tage', taskSpan('Project starts 2026-01-05\n[A] starts 2026-01-05 and lasts 3 days', 'A') === '2026-01-05..2026-01-08');
check('parseDate: Jahr 0020 bleibt 20 (nicht 1920)', parseDate('0020-01-05').getFullYear() === 20);
check('daysBetween über Zeitumstellung', daysBetween(parseDate('2026-03-28'), parseDate('2026-03-30')) === 2);

console.log('\nAnsicht bei blockiertem Speicher:');
// Dateizugriff und DOM-Ausgabe außerhalb des Diagramms entfallen in Node.
run('restoreDir = startAutoReload = renderSourcePreview = showWarnings = () => {}');
init();
const view = run('state');
const from = element('date-from'), to = element('date-to');
function change(input, value) {
  input.value = value;
  input.change({ target: input });
}
for (const input of [from, to]) {
  let error;
  try { change(input, '2026-01-01'); } catch (e) { error = e; }
  check(input.id + ' vor dem Laden geschützt', !error && !view.wStart && !view.wEnd, error);
}
const source = 'Project starts 2026-01-05\n-- Phase --\n[A] starts 2026-01-05 and lasts 5 days';
run("currentFileHandle = { name: 'a.puml' }");
sandbox.processInput(source);
element('btn-zoom-100').click();
element('btn-collapse-all').click();
sandbox.processInput(source.replace('5 days', '6 days'));
check('Reload behält 100 % und aktualisiert das automatische Fenster',
  view.ppd === 14 && to.value === '2026-01-25');
check('Reload behält eingeklappte Abschnitte', view.collapsedSections.has('Phase'));
run("currentFileHandle = { name: 'b.puml' }");
sandbox.processInput(source);
check('Dateiwechsel trennt gleichnamige Abschnitte', !view.collapsedSections.has('Phase'));
element('btn-collapse-all').click();
run("currentFileHandle = { name: 'b.puml' }"); // anderer Ordner, gleicher Dateiname
sandbox.processInput(source);
check('Ohne Speicher trennt ein neuer Datei-Handle auch gleichnamige Dateien',
  !view.collapsedSections.has('Phase'));
change(to, '2035-12-28');
check('3651 Tage abgelehnt und Bis zurückgesetzt', to.value === '2026-01-24' && view.windowMode === 'auto');
change(from, '2010-01-01');
check('Zu frühes Von zurückgesetzt', from.value === '2025-12-29');
sandbox.document.activeElement = to;
change(to, '0020-01-20');
check('Jahreseingabe bleibt während des Tippens möglich', to.value === '0020-01-20'
  && dateToISO(view.wEnd) === '2026-01-24');
sandbox.document.activeElement = null;
to.blur();
check('Unfertiges Jahr wird beim Verlassen zurückgesetzt', to.value === '2026-01-24');
change(to, '2035-12-27');
check('Genau 3650 Tage zulässig', dateToISO(view.wEnd) === '2035-12-27' && view.windowMode === 'manual');
sandbox.processInput(source);
check('Manuelles Fenster bleibt beim Reload erhalten', to.value === '2035-12-27');
sandbox.processInput('');
check('Leere Quelle leert und sperrt die Datumsfelder', from.disabled && to.disabled && !from.value && !to.value);

// Das verzögerte Speichern nach Strg+Rad kann während des Dateiwechsels laufen.
const storage = new Map();
sandbox.localStorage = { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) };
let saveZoom;
sandbox.setTimeout = fn => { saveZoom = fn; };
sandbox.clearTimeout = () => {};
run("currentFileHandle = { name: 'first.puml' }");
sandbox.processInput(source);
change(to, '2026-01-19');
element('svg-wrap').wheel({ ctrlKey: true, deltaY: -1, offsetX: 0, preventDefault() {} });
const zoom = view.ppd;
run("currentFileHandle = { name: 'second.puml' }");
saveZoom();
sandbox.processInput(source);
check('Beim Laden der nächsten Datei bleibt ihr Zeitfenster unabhängig', to.value === '2026-01-24');
run("currentFileHandle = { name: 'first.puml' }");
sandbox.processInput(source);
check('Verzögertes Speichern gehört zur angezeigten Datei', to.value === '2026-01-19' && view.ppd === zoom);

console.log('\nRepo-Dateien (Regression):');
const fixtures = [
  { file: 'example.puml', expectWarnings: 0, expectUnresolved: 0 },
  // Lokale Zusatzdatei (nicht getrackt) — wird übersprungen, wenn nicht vorhanden.
  { file: 'test-outer-labels.puml', optional: true, expectWarnings: 0, expectUnresolved: 0 },
];
for (const fx of fixtures) {
  const fp = path.join(ROOT, fx.file);
  if (!fs.existsSync(fp)) {
    if (fx.optional) console.log(`  – ${fx.file} (nicht vorhanden, übersprungen)`);
    else check(`${fx.file} vorhanden`, false, 'Pflichtdatei fehlt');
    continue;
  }
  const r = pipeline(fs.readFileSync(fp, 'utf8'));
  check(`${fx.file}: parseWarnings=${fx.expectWarnings}`, r.parseWarnings === fx.expectWarnings, `ist ${r.parseWarnings}`);
  if (fx.expectUnresolved !== undefined)
    check(`${fx.file}: unresolved=${fx.expectUnresolved}`, r.unresolved === fx.expectUnresolved, `ist ${r.unresolved}`);
  check(`${fx.file}: kein Zyklus`, !r.cycle);
  console.log(`     (kritische Knoten: ${r.critical.size})`);
}

console.log(`\n${failures === 0 ? '✓ ALLE CHECKS GRÜN' : '✗ ' + failures + ' CHECK(S) ROT'}`);
process.exit(failures === 0 ? 0 : 1);
