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
    id, value: '', style: {}, checked: true, hidden: id === 'overview', clientWidth: 800,
    addEventListener(type, fn) { this[type] = fn; },
    querySelector() { return null; }, querySelectorAll() { return []; }, replaceChildren() {}, focus() {},
  });
  return elements.get(id);
}
const sandbox = vm.createContext({
  console, window: { addEventListener() {} },
  document: {
    body: { classList: {remove(){},toggle(){},add(){}}, innerHTML:'' },
    querySelectorAll() {return [];},
    getElementById: element,
    addEventListener(type, fn) {
      if (type === 'DOMContentLoaded') init = fn;
      if (type === 'drop') this.drop = fn;
    },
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
sandbox.document.documentElement = {};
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

// Der Suchsprung hat ein anderes Zeitfenster als die Ansicht, zu der Esc zurückführt.
sandbox.loadSnapshot('sprung.puml', source.replace('[A]', '[Ziel]'));
change(to, '2026-01-03');
const search = element('search');
search.value = 'Ziel';
search.input();
change(from, '2026-01-17');
check('Ungültiger Bereich lässt Suchsprung und Auswahl stehen', search.value === 'Ziel' &&
  run('selection.results[selection.index]?.name') === 'Ziel' && from.value === '2026-01-02' && to.value === '2026-01-17');
search.value = 'Ziel';
search.input();
change(from, '2026-01-04');
check('Von bezieht sich auf das sichtbare Bis des Treffers', !search.value && !run('selection.saved') &&
  dateToISO(view.wStart) === '2026-01-04' && dateToISO(view.wEnd) === '2026-01-17');
change(from, '2026-01-12');
search.value = 'Ziel';
search.input();
change(to, '2026-01-11');
check('Bis bezieht sich auf das sichtbare Von des Treffers', !search.value &&
  dateToISO(view.wStart) === '2026-01-02' && dateToISO(view.wEnd) === '2026-01-11');
element('btn-collapse-all').click();
search.value = 'Ziel';
search.input();
change(element('focus-mode'), 'direct');
element('present').click();
element('slide-next').click();
element('end-present').click();
check('Präsentation mit Blättern erhält Auswahl und Fokus', search.value === 'Ziel' &&
  element('focus-mode').value === 'direct' && !view.collapsedSections.has('Phase') &&
  from.value === '2026-01-02' && to.value === '2026-01-11');
element('clear-search').click();
check('Nach Präsentation führt die Suche zur ursprünglichen Faltung zurück', view.collapsedSections.has('Phase'));
element('present').click();
sandbox.loadSnapshot('leer.puml', '');
sandbox.endPresentation();
check('Leere Datei beendet die Präsentation ohne alte Datumsfelder', !run('presentation') &&
  from.disabled && to.disabled && !from.value && !to.value && view.layout === 'standard');

// Das generische Projekt beginnt 1900, der automatische Vorlauf bereits 1899.
const genericPlan = 'Project starts 1900-01-01\n[Start] requires 2 days';
sandbox.loadSnapshot('generisch.puml', genericPlan);
change(to, '1900-02-01');
check('Bis lässt sich trotz automatischem Vorlauf im Dezember 1899 ändern',
  view.windowMode === 'manual' && from.value === '1899-12-25' && to.value === '1900-02-01');
sandbox.loadSnapshot('Kopie', genericPlan);
sandbox.applyViewPrefs({windowMode:'manual', wStart:'1899-12-25', wEnd:'1900-02-01'});
check('Gespeicherte und eingebettete Ansicht übernehmen den generischen Vorlauf',
  view.windowMode === 'manual' && from.value === '1899-12-25' && to.value === '1900-02-01');
change(from, '1899-12-30');
check('Selbst eingegebenes Von vor 1900 bleibt unzulässig', from.value === '1899-12-25');
from.value = '1899-02-30';
change(to, '1900-03-01');
check('Auch das unveränderte Feld muss ein Kalendertag sein',
  from.value === '1899-12-25' && to.value === '1900-02-01');

// Das verzögerte Speichern nach Strg+Rad kann während des Dateiwechsels laufen.
const storage = new Map();
sandbox.localStorage = { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) };
let saveZoom;
sandbox.setTimeout = fn => { saveZoom = fn; };
sandbox.clearTimeout = () => {};
run("currentFileHandle = { name: 'first.puml' }");
sandbox.processInput(source);
change(to, '2026-01-19');
element('btn-zoom-100').click();
const wheel = deltaY => element('svg-wrap').wheel({ctrlKey:true, deltaY, clientX:250, preventDefault() {}});
wheel(0);
check('Eine horizontale Bewegung speichert keinen neuen Zoom', !saveZoom && view.ppd === 14);
view.ppd = .21;
element('btn-zoom-out').click();
check('Untergrenze beim Verkleinern behält Von und Bis', view.ppd === .2 && to.value === '2026-01-19' && view.windowMode === 'manual');
view.ppd = 190;
element('btn-zoom-in').click();
check('Obergrenze beim Vergrößern bleibt wirksam', view.ppd === 200 && element('zoom-scale').textContent.startsWith('1429 %'));
element('btn-zoom-100').click();
wheel(-1);
check('Radbewegung um einen Pixel zoomt um weniger als ein Prozent', view.ppd > 14 && view.ppd < 14.14);
const zoom = view.ppd;
run("currentFileHandle = { name: 'second.puml' }");
saveZoom();
sandbox.processInput(source);
check('Beim Laden der nächsten Datei bleibt ihr Zeitfenster unabhängig', to.value === '2026-01-24');
run("currentFileHandle = { name: 'first.puml' }");
sandbox.processInput(source);
check('Verzögertes Speichern gehört zur angezeigten Datei', to.value === '2026-01-19' && view.ppd === zoom);

console.log('\nOriginalzeilen und Diagnose:');
const original = parsePlantUML([
  "/' Kommentar", "[Ignoriert] requires 2 days", "'/", '', "' Kommentar",
  'title MASK0 then [Text]',
  'Project starts 2026-01-01',
  '[Start] as [a] requires 1 day then [Teil] as [b] requires 2 days then',
  '',
  '  [Ende] as [c] requires 3 days',
  'note bottom', 'D+9 then [Text]', '', '1 week and 3 days', 'end note',
  '[Tech spec] as [spec] requires 2 days',
  "[spec] starts at [Missing]'s end",
  'note bottom', 'D+9 then [Text]', '', '1 week and 3 days', 'end note',
  '[spec] displays on same row as [Missing]',
  '[b] is 0% completed',
  '[Test] requires 1 day then [Defekt] as [bad] requires ?',
  '[Termin] happens 2026-02-31',
].join('\r\n'));
const originItems = resolveItems(original.rawItems);
const byKey = key => originItems.find(item => item.name === key);
check('Inline- und mehrzeiliges then behalten die Zeile des jeweiligen Namens',
  byKey('a')?.sourceLine === 8 && byKey('b')?.sourceLine === 8 && byKey('c')?.sourceLine === 10
  && byKey('b').afterTask === 'a' && byKey('c').afterTask === 'b');
check('Titel und wiederholte Notizen bleiben Freitext einschließlich Leerzeilen',
  original.title === 'MASK0 then [Text]'
  && ['c', 'spec'].every(k => byKey(k)?.note === 'D+9 then [Text]\n\n1 week and 3 days'));
const missing = originItems._unresolvedDetails?.[0];
check('Alias, Definition, ungültige Referenz und Zeilen-Modifier sind getrennt auffindbar',
  byKey('spec')?.sourceLine === 16 && missing?.sourceLine === 17 && missing.key === 'spec'
  && missing.name === 'Tech spec' && missing.afterTask === 'Missing' && byKey('spec').sameRowLine === 23);
check('0 % ist expliziter Fortschritt, fehlender Fortschritt bleibt unbekannt',
  byKey('b')?.pct === 0 && byKey('a')?.pct === undefined);
check('Fehler im zweiten Teil der Kette benennt genau das fehlerhafte Item',
  byKey('bad')?.label === 'Defekt' && byKey('bad').parseError && byKey('bad').sourceLine === 25
  && original.parseWarnings.some(w => w.lineNum === 25 && w.key === 'bad' && w.raw.includes('[Test]')));
check('Datumswarnung nach den Verkettungen verweist auf die Originalzeile',
  original.parseWarnings.length === 2 && original.parseWarnings.some(w => w.lineNum === 26 && w.key === 'Termin'));
const noAnchor = parsePlantUML("' D+2\n\n[Aufgabe] starts D+3 and lasts 1 day");
check('D+n ohne Anker verweist auf die Verwendung',
  noAnchor.parseWarnings.some(w => w.lineNum === 3 && w.reason.includes('D+n')));
const span = resolveItems(parsePlantUML('[Anfang] happens 2026-01-01\n[Spanne] occurs from [Anfang] to [Fehlt]').rawItems);
check('Fehlender Endanker wird auch bei bekanntem Start richtig gemeldet',
  span._unresolvedDetails?.[0]?.afterTask === 'Fehlt' && span._unresolvedDetails[0].sourceLine === 2);
const broken = resolveItems(parsePlantUML(`[A] requires 1 day then [Defekt] as [b] requires ?
note bottom
Prüfen
end note
then [C] requires 2 days`).rawItems);
check('Eine fehlerhafte Aufgabe behält Notiz und nachfolgenden Verweis',
  broken[1].note === 'Prüfen' && !broken[0].note && broken[2].afterTask === 'b'
  && broken._unresolvedDetails?.[0]?.sourceLine === 5);
const reversed = resolveItems(parsePlantUML(`[Tech spec] as [spec] starts at [Fehlt]'s end
[spec] requires 2 days`).rawItems);
check('Spätere Dauer verdeckt den fehlenden Vorgänger der ersten Zeile nicht',
  reversed._unresolvedDetails?.[0]?.sourceLine === 1 && reversed._unresolvedDetails[0].key === 'spec');
const inlineBlock = parsePlantUML("[A] requires /' Kommentar\nmehrzeilig '/ 2 days then [B] requires 1 day");
check('Mehrzeiliger Kommentar innerhalb einer Anweisung erhält beide Aufgaben und ihre Zeilen',
  !inlineBlock.parseWarnings.length && inlineBlock.rawItems[0]?.duration === 2
  && inlineBlock.rawItems[0].sourceLine === 1 && inlineBlock.rawItems[1]?.sourceLine === 2
  && inlineBlock.rawItems[1].afterTask === 'A');
const fixedEnd = resolveItems(parsePlantUML("[A] starts at [Fehlt]'s end and ends 2026-03-26").rawItems);
check('Ein festes Ende verdeckt keine fehlende Startreferenz',
  !fixedEnd[0].start && fixedEnd._unresolvedDetails?.[0]?.afterTask === 'Fehlt'
  && fixedEnd._unresolvedDetails[0].sourceLine === 1);
const anchoredEnd = resolveItems(parsePlantUML(`Project starts 2026-03-01
[A] requires 2 days
[B] starts at [A]'s end and ends 2026-03-10`).rawItems);
const anchoredTiming = computeCriticalPath(anchoredEnd).timing.get('B');
check('Bei festem Ende bestimmt der Vorgänger den Start in Balken und CPM',
  dateToISO(anchoredEnd[1].start) === '2026-03-03' && dateToISO(anchoredEnd[1].end) === '2026-03-11'
  && anchoredTiming?.slack === 0 && dateToISO(anchoredTiming.latestStart) === '2026-03-03'
  && dateToISO(anchoredTiming.latestEnd) === '2026-03-11');
console.log('\nEditiermodus:');
const {editPlan} = sandbox;
const editBase = "\uFEFF@startgantt\r\nProject starts 2026-03-26\r\n" +
  "[Entwurf] as [a] starts D+3 and requires 4 days\r\n  [Prüfung]  as [b]   starts 2026-04-04 and lasts 2 days : Notiz\r\n" +
  "note bottom\r\n[b] starts 2026-04-04 and lasts 2 days\r\nend note\r\n[b] is 50% completed\r\n" +
  "[Ziel] happens at [b]'s end\r\n@endgantt";
function editedItems(text) {
  const parsed = parsePlantUML(text);
  const tasks = resolveItems(parsed.rawItems, parsed.closedDates, parsed.closedWeekdays, parsed.openOverrides);
  return new Map(tasks.filter(it => it.name).map(it => [it.name,it]));
}
function refused(text, change, reason) {
  try { editPlan(text, change); } catch (e) { return reason.test(e.message); }
  return false;
}
for (const [kind, start, end] of [
  ['EA','2026-04-02','2026-04-04'], ['AA','2026-03-29','2026-03-31'],
  ['AE','2026-03-27','2026-03-29'], ['EE','2026-03-31','2026-04-02'],
]) {
  const edge = {from:'a',to:'b',kind};
  const text = editPlan(editBase,{action:'link',...edge});
  const items = editedItems(text), b = items.get('b');
  check(kind+' setzt den richtigen Anfang und das exklusive Ende',dateToISO(b.start) === start &&
    dateToISO(b.end) === end && dateToISO(items.get('Ziel').date) === end && b.duration === 2);
  check(kind+' erhält Alias, Notiz, CRLF, BOM und alle anderen Zeilen',
    text.replace(/as \[b\]   [^\r\n]+? : Notiz/,'as [b]   starts 2026-04-04 and lasts 2 days : Notiz') === editBase &&
    b.label === 'Prüfung' && b.pct === 0.5 && text.includes("[a]'s ") && !pipeline(text).parseWarnings);
  const detached = editedItems(editPlan(text,{action:'unlink',...edge})).get('b');
  check(kind+' lösen hält beide Termine und entfernt die Bindung',
    !detached.afterTask && !detached.endAfterTask && dateToISO(detached.start) === start && dateToISO(detached.end) === end);
  check(kind+' wird durch eine abweichende zweite Beziehung nicht still überschrieben',
    refused(text,{action:'link',from:'a',to:'b',kind:kind==='EA'?'AA':'EA'},/gebunden|besteht/));
}
const moveSource = `Project starts 2026-03-27
[A] starts D+0 and ends D+1
[B] starts at [A]'s end and requires 3 days
[C] requires 2 days and ends at [A]'s start
[D] requires 1 day and ends at [B]'s end
[E] happens at [D]'s end
[F] starts at [C]'s start and requires 1 day
[G] requires 5 days
[A] -> [G]`;
const moveChange = {action:'move',to:'A',days:2};
const movedText = editPlan(moveSource,moveChange), movedItems = editedItems(movedText);
check('Ziehen verschiebt alle vier Ankerarten über mehrere Ebenen und keine rein optischen Nachfolger',
  [...editedItems(moveSource)].every(([name,it]) => {
    const now = movedItems.get(name);
    return ['start','end','date'].every(k => !it[k] || dateToISO(now[k]) === dateToISO(sandbox.addDays(it[k],name === 'G'?0:2)));
  }) && movedText === moveSource.replace('D+0 and ends D+1','D+2 and ends D+3'));
check('Visuellen Pfeil einzeln löschen ohne Termine zu ändern',
  editPlan(moveSource,{action:'unlink',from:'A',to:'G',kind:'arrow'}) === moveSource.slice(0,moveSource.lastIndexOf('\n')));
check('Ein rückwärts gerichteter Zyklus wird vor jeder Änderung abgefangen',
  refused(moveSource,{action:'link',from:'E',to:'A',kind:'EA'},/Zyklus|Kreis/));
check('Keine Selbstbeziehung, kein falsches Ziel und kein unzulässiger Versatz',
  refused(moveSource,{action:'link',from:'A',to:'A',kind:'AA'},/selbst/) &&
  refused(moveSource,{action:'link',from:'X',to:'A',kind:'EE'},/fehlt|unbekannt/i) &&
  refused(moveSource,{...moveChange,days:Infinity},/Tag/));
const shiftedB = editPlan(moveSource,{action:'move',to:'B',days:2});
const anchoredDeadline = "Project starts 2027-01-03\n[A] requires 2 days\n[D] starts at [A]'s end and ends 2027-01-15";
check('Beim Ziehen eines gebundenen Vorgangs darf ein festes Ende nicht zur Standarddauer werden',
  refused(anchoredDeadline,{action:'move',to:'D',days:2},/Abstand|darstellbar/));
const shiftedDeadline = editedItems(editPlan(anchoredDeadline,moveChange)).get('D');
check('Bei Verschiebung des Vorgängers bleibt ein festes Ende erhalten',
  dateToISO(shiftedDeadline.start) === '2027-01-07' && dateToISO(shiftedDeadline.end) === '2027-01-16');
check('Ein gebundener Vorgang lässt sich mit Abstand verschieben und behält seine Nachfolger',
  shiftedB.includes("starts 2 days after [A]'s end") && dateToISO(editedItems(shiftedB).get('E').date) === '2026-04-03' &&
  dateToISO(editedItems(shiftedB).get('A').start) === '2026-03-27');
const chainedText = `Project starts 2026-03-25
[Start] requires 1 day then [Mitte] requires 3 days then
[Ende] requires 1 day`;
for (const [from,to] of [['Start','Mitte'],['Mitte','Ende']]) {
  const result = editPlan(chainedText,{action:'unlink',from,to,kind:'EA'});
  const nodes = editedItems(result);
  check('then lösen erhält alle weiteren Anweisungen bei '+to,
    nodes.size === 3 && !nodes.get(to).afterTask && dateToISO(nodes.get('Ende').start) === '2026-03-29' &&
    nodes.get(to==='Mitte'?'Ende':'Mitte').afterTask && !pipeline(result).parseWarnings);
}
const splitSource = "Project starts 2026-03-27\n[A] requires 3 days\n[B] requires 1 week\n' bewahren\n[B] starts at [A]'s end";
const splitResult = editPlan(splitSource,{action:'unlink',from:'A',to:'B',kind:'EA'});
check('Mehrzeilige Dauer beim Lösen erhalten',splitResult.includes("[B] requires 1 week\n' bewahren") &&
  dateToISO(editedItems(splitResult).get('B').end) === '2026-04-06' && !editedItems(splitResult).get('B').afterTask);
check('Keine unvollständige Änderung bei unklarer Quellstelle',
  refused("Project starts 2026-03-27\n[A] requires /' Kommentar '/ 3 days",moveChange,/Quell|Kommentar|Anweisung/));
const mirror = "Project starts 2026-03-26\n[P] requires 4 days\n[M] starts 1 day before [P]'s start and ends at [P]'s end";
const openEnd = editedItems(editPlan(mirror,{action:'unlink',from:'P',to:'M',kind:'EE'})).get('M');
const openStart = editedItems(editPlan(mirror,{action:'unlink',from:'P',to:'M',kind:'AA'})).get('M');
check('Doppelanker am Anfang lösen erhält den Endanker unverändert',
  !openStart.afterTask && openStart.endAfterTask === 'P' && openStart.endAfterWhat === 'end' &&
  dateToISO(openStart.start) === '2026-03-25' && dateToISO(openStart.end) === '2026-03-30');
check('Doppelanker einzeln lösen erhält den anderen Anker und das aktuelle Zeitfenster',
  !openEnd.endAfterTask && openEnd.afterTask === 'P' && openEnd.offset === -1 &&
  dateToISO(openEnd.start) === '2026-03-25' && dateToISO(openEnd.end) === '2026-03-30');
const holiday = "Project starts 2026-03-25\nsaturday are closed\nsunday are closed\n[A] requires 1 day\n[B] starts 1 working day after [A]'s end and requires 2 days\n[B] pauses on wednesday";
const timed = editedItems(editPlan(holiday,{...moveChange,days:1})).get('B');
check('Folgetermine berücksichtigen Arbeitsabstände und persönliche Pausen',
  dateToISO(timed.start) === '2026-03-30' && dateToISO(timed.end) === '2026-04-02');
check('Verschiebung auf einen geschlossenen Tag erfindet keinen Arbeitstag',
  refused(holiday,{action:'move',to:'B',days:1},/geschlossen/));
const freeMilestone = "Project starts 2026-03-26\n[A] requires 4 days\n[M] happens 2026-04-10";
const milestoneLink = editPlan(freeMilestone,{action:'link',from:'A',to:'M',kind:'EA'});
check('Meilenstein verknüpfen, verschieben und ohne Terminsprung lösen',
  milestoneLink.endsWith("[M] happens at [A]'s end") &&
  editPlan(editPlan(milestoneLink,moveChange),{action:'unlink',from:'A',to:'M',kind:'EA'}).endsWith('[M] happens 2026-04-01'));
check('Doppelbelegung von Task und Meilenstein nicht versehentlich überschreiben',
  refused(freeMilestone+'\n[A] happens 2026-04-12',moveChange,/eindeutig/));
const splitDates = "Project starts 2026-03-26\n[B] requires 2 days\n[B] starts 2026-04-01";
check('Absoluter Start und Dauer auf getrennten Zeilen funktionieren in beiden Reihenfolgen',
  [splitDates,splitDates.split('\n').reverse().join('\n')].every(text =>
    dateToISO(editedItems(text).get('B').end) === '2026-04-03' && pipeline(text).parseWarnings === 0));
const indirect = moveSource + "\n[G] -> [D]\n[H] starts at [G]'s end and requires 1 day\n[H] -> [I]\n[I] happens 2026-04-04";
const allShifted = editedItems(editPlan(indirect,{...moveChange,withArrows:true}));
check('Über Zeichenpfeile verbundene Teilketten genau einmal mitnehmen',
  [...editedItems(indirect)].every(([name,it]) =>
    sandbox.daysBetween(it.start || it.date,allShifted.get(name).start || allShifted.get(name).date) === 2));
const converge = "Project starts 2026-03-26\n[A] requires 2 days\n[B] requires 3 days\n[C] requires 1 day\n[A] -> [B]\n[B] -> [C]\n[C] -> [A]";
const mixedLoop = "Project starts 2027-01-01\n[A] requires 2 days\n[B] starts at [A]'s end and requires 2 days\n[B] -> [A]";
for (const to of ['A','B']) {
  let shifted;
  try { shifted = editPlan(mixedLoop,{action:'move',to,days:1,withArrows:true}); } catch {}
  check('Terminkette mit gezeichnetem Rückweg ab '+to+' ohne doppelten Versatz verschieben',
    shifted === mixedLoop.replace('[A] requires','[A] starts 2027-01-02 and requires'));
}
check('Ohne Pfeilziele bleibt der Vorgänger einer gemischten Schleife stehen',
  editPlan(mixedLoop,{action:'move',to:'B',days:1,withArrows:false}) ===
    mixedLoop.replace('starts at','starts 1 day after'));
check('Kreis aus Zeichenpfeilen ohne Mehrfachverschiebung',
  [...editedItems(editPlan(converge,{...moveChange,withArrows:true})).values()].every(it => dateToISO(it.start)==='2026-03-28'));
const chronoText = "Project starts 2026-03-26\n-- Erste --\n[Spät] starts 2026-04-05 and lasts 1 day\n[Früh] happens 2026-03-30\n[Gleich] starts 2026-03-30 and requires 2 days\n-- Unter [2] --\n[X] happens 2026-03-18\n[Y] happens 2026-03-11\n-- Zweite --\n[Z] requires 3 days";
const chrono = parsePlantUML(chronoText).rawItems;
resolveItems(chrono);
const namesOf = list => list.map(it => it.name).join('|');
check('Chronologische Ansicht sortiert stabil je Abschnitt und Unterabschnitt, Quelldaten bleiben erhalten',
  namesOf(sandbox.chronologicalRows(sandbox.groupRows(chrono))) === 'Erste|Früh|Gleich|Spät|Unter|Y|X|Zweite|Z' &&
  namesOf(chrono) === 'Erste|Spät|Früh|Gleich|Unter|X|Y|Zweite|Z');
for (const kind of ['AA','AE','EA','EE']) {
  const split = splitDates+"\n[A] starts 2026-03-30 and requires 3 days";
  let result;
  try { result = editedItems(editPlan(split,{action:'link',from:'A',to:'B',kind})).get('B'); } catch {}
  const anchoredEnd = kind[1] === 'E';
  check(kind+' auf getrennten Dauer- und Terminzeilen',
    result?.duration === 2 && (anchoredEnd ? result.endAfterTask : result.afterTask) === 'A' &&
    sandbox.editKind(result,anchoredEnd) === kind);
}
const guardedEdits = "Project starts 2027-01-03\n[A] requires 1 week and 4 days\n[B] requires 3 days and is colored in red\n[A] -> [B] /' Hinweis '/";
const twoArrows = "Project starts 2027-01-03\n[A] requires 1 day\n[B] requires 3 days\n[A] -> [B] /' Eins '/\n[A] -> [B] /' Zwei '/";
const unlinkArrow = {action:'unlink',from:'A',to:'B',kind:'arrow'};
check('Mehrfach gezeichneter Pfeil löscht nur die ausgewählte Quellstelle',
  editPlan(twoArrows,{...unlinkArrow,sourceLine:5}) === twoArrows.replace("[A] -> [B] /' Zwei '/"," /' Zwei '/"));
check('Bei doppelten Pfeilen ohne eindeutige Zeile bleibt die Quelle unverändert',
  refused(twoArrows,unlinkArrow,/eindeutig|mehrfach/) && refused(twoArrows,{...unlinkArrow,sourceLine:3},/eindeutig|mehrfach/));
const splitPause = "Project starts 2027-01-01\n[A] requires 5 days\n-- X --\n[B] starts 2027-01-03\n[B] pauses on monday\n[B] pauses on 2027-01-02\n-- Y --\n[B] requires 3 days";
for (const kind of ['EE','AE']) {
  const updated = sandbox.editablePlan(editPlan(splitPause,{action:'link',from:'A',to:'B',kind}));
  const b = updated.graph.nodes.get('B');
  check(kind+' behält die erste Definition, ihren Abschnitt und beide Pausen',
    b.sourceLine===4 && updated.graph.sections.get(b)==='X' && b.pauseWeekdays?.has(1) &&
    b.pauses?.has('2027-01-02') && b.endAfterTask==='A' && b.duration===3);
}
check('Zeichenpfeil mit daneben stehendem Kommentar löscht nur den Pfeil',
  editPlan(guardedEdits,{action:'unlink',from:'A',to:'B',kind:'arrow'}) === guardedEdits.replace('[A] -> [B]',''));
check('Unbekannter Zusatz bleibt auch bei mehreren betroffenen Aufgaben unberührt',
  refused(guardedEdits,{...moveChange,withArrows:true},/Anweisung|Texteditor/));
check('Eingabedauer mit Wochen und Tagen bleibt beim Verschieben erhalten',
  editPlan(guardedEdits,moveChange).includes('[A] starts 2027-01-05 and requires 1 week and 4 days'));
const hostOrder = parsePlantUML("Project starts 2026-03-01\n[A] happens D+6\n[B] starts D+7 and requires 2 days\n[C] happens D+3\n[C] displays on same row as [B]\n[Ohne] starts at [Fehlt]'s end").rawItems;
resolveItems(hostOrder);
check('Geteilte Zeilen nutzen das früheste Datum, unaufgelöste Aufgaben folgen am Ende',
  namesOf(sandbox.chronologicalRows(sandbox.groupRows(hostOrder)))==='B|A|Ohne');
const workingOffset = resolveItems([
  { type:'task', name:'B', afterTask:'A', end:parseDate('2026-03-13'), offset:1, offsetWorkDays:true, duration:1 },
  { type:'milestone', name:'A', date:parseDate('2026-03-06') },
], new Set(['2026-03-09']), new Set([0,6]));
check('Bei festem Ende überspringt der Arbeitstageversatz Wochenende und Schließtag',
  dateToISO(workingOffset[0].start) === '2026-03-10' && dateToISO(workingOffset[0].end) === '2026-03-13');
const pendingEnd = resolveItems(parsePlantUML(`[A] starts at [Fehlt]'s end
[B] starts at [A]'s end and ends 2026-03-10`).rawItems);
check('Auch ein vorhandener, ungelöster Vorgänger lässt den Start bei festem Ende offen',
  !pendingEnd[1].start && dateToISO(pendingEnd[1].end) === '2026-03-11'
  && pendingEnd._unresolvedDetails?.some(it => it.key === 'B' && it.afterTask === 'A')
  && !computeCriticalPath(pendingEnd).timing.has('B'));
const bothAnchors = resolveItems([
  { type:'milestone', name:'Ziel', date:parseDate('2026-03-11') },
  { type:'task', name:'B', afterTask:'Fehlt', endAfterTask:'Ziel', duration:1 },
]);
check('Auch ein aufgelöster Endanker darf keinen fehlenden Startanker ersetzen',
  !bothAnchors[1].start && dateToISO(bothAnchors[1].end) === '2026-03-11');

console.log('\nCPM-Termine und bestimmende Nachfolger:');
function analyze(source) {
  const parsed = parsePlantUML(source);
  return computeCriticalPath(resolveItems(parsed.rawItems, parsed.closedDates, parsed.closedWeekdays, parsed.openOverrides));
}
const analysis = analyze(`Project starts 2026-03-26
[A] requires 2 days
[Lang] as [B] starts at [A]'s end and requires 5 days
[C] starts at [A]'s end and requires 1 day
[D] starts 1 day after [C]'s end and requires 1 day
[E] starts at [A]'s end and requires 5 days
[M] happens at [B]'s end
[Spät] starts 2026-07-01 and requires 2 days then [Später] requires 3 days
[Ohne] requires 2 days
[Parallel] starts at [Ohne]'s start and requires 2 days
[Frei] requires 1 day
[Optisch] requires 2 days
[Optisch] -> [A]
[Offen] starts at [Fehlt]'s end`);
const times = analysis.timing;
const cTime = times?.get('C'), mTime = times?.get('M');
check('Seitenkette mit Versatz über Zeitumstellung hat zwei Kalendertage Puffer',
  cTime?.slack === 2 && times.get('D')?.slack === 2 && cTime.drivers.join() === 'D'
  && dateToISO(cTime.latestStart) === '2026-03-30' && dateToISO(cTime.latestEnd) === '2026-03-31');
check('Nur gleichauf bestimmende Nachfolger steuern A, unabhängig von späterer Komponente',
  times?.get('A')?.slack === 0 && times.get('A').drivers.join() === 'B,E'
  && times.get('Spät')?.slack === 0 && times.get('Spät').drivers.join() === 'Später');
check('Meilenstein am Komponentenende hat keine Dauer und keinen Nachfolger',
  mTime?.slack === 0 && +mTime.latestStart === +mTime.latestEnd
  && dateToISO(mTime.latestEnd) === '2026-04-02' && mTime.drivers.length === 0);
check('Keine Puffer für isolierte, rein visuelle, parallele oder unaufgelöste Aufgaben',
  times && ['Ohne', 'Parallel', 'Frei', 'Optisch', 'Offen'].every(k => !times.has(k)));
check('Reine Startkopplung am Komponentenende begründet keinen Puffer',
  analyze("[A] requires 2 days then [B] requires 1 day\n[C] starts at [A]'s start and requires 10 days").timing?.size === 0);
sandbox.loadSnapshot('parallel.puml', `Project starts 2026-03-01
[A] requires 1 day
[B] starts at [A]'s start and requires 2 days`);
const [shorter, longer] = view.parsed.rawItems;
const parallelInfo = sandbox.timingText(longer);
check('Reine Startkopplung erklärt die kritische Markierung ohne einen Puffer vorzutäuschen',
  view.cp.criticalNodes.has('B') && !view.cp.timing.has('B') && /kritisch/i.test(parallelInfo)
  && parallelInfo.includes('BETA') && parallelInfo.includes('Puffer nicht bestimmbar')
  && parallelInfo.includes('Ende-Start') && !/\d/.test(parallelInfo));
check('Die kürzere parallele Aufgabe bleibt ohne kritische Markierung',
  !view.cp.criticalNodes.has('A') && !/kritisch/i.test(sandbox.timingText(shorter)));
const mixed = analyze("[A] requires 2 days then [B] requires 1 day\n[C] starts at [A]'s start and requires 10 days then [D] requires 1 day");
check('Zwei über den Start verbundene Ende-Start-Ketten teilen das belegte Komponentenende',
  mixed.timing.get('A')?.slack === 8 && mixed.timing.get('D')?.slack === 0);
const conflict = analyze(`Project starts 2026-01-01
[A] requires 10 days then [B] requires 1 day
[B] starts 2026-01-02 and requires 1 day
[X] requires 2 days then [Y] requires 2 days`);
check('Konflikt sperrt Puffer nur in seiner Komponente',
  conflict.planConflicts?.length === 1 && conflict.timing?.size === 2
  && conflict.timing.has('X') && conflict.timing.has('Y'));
check('Zyklen, auch ohne auflösbare Termine, liefern keine scheinbaren Puffer',
  analyze('[A] requires 1 day then [B] requires 1 day\n[B] -> [A]').timing?.size === 0
  && analyze("[A] starts at [B]'s end\n[B] starts at [A]'s end").timing?.size === 0);

console.log('\nNavigation und Analyse:');
const nextWindow = sandbox.periodWindow(parseDate('2026-12-29'), 7, 1);
check('Gleiche Fensterbreite über Jahreswechsel', dateToISO(nextWindow.start) === '2027-01-05' && dateToISO(nextWindow.end) === '2027-01-12');
const monthView = sandbox.periodWindow(parseDate('2026-03-29'),28,0);
check('Heute zentriert über Zeitumstellung',dateToISO(monthView.start)==='2026-03-15' && dateToISO(monthView.end)==='2026-04-12');
const backward = sandbox.periodWindow(parseDate('2027-01-01'),90,-1);
check('Keine Sonderregel für einen Quartalsanfang',dateToISO(backward.start)==='2026-10-03' && dateToISO(backward.end)==='2027-01-01');
const sample = [
  { type:'task', name:'a', label:'Start', pct:1, end:parseDate('2026-01-03') },
  { type:'task', name:'b', afterTask:'a', end:parseDate('2026-01-04') },
  { type:'task', name:'c', afterTask:'b', note:'Prüfung', pct:0, end:parseDate('2026-01-05') },
  { type:'dep', from:'a', to:'d' }, { type:'milestone', name:'d', date:parseDate('2026-02-01') },
  { type:'dep', from:'c', to:'b' },
];
const graph = sandbox.projectGraph(sample);
check('Vorgängerkette endet trotz Zyklus und lässt Seitenzweig aus',
  [...sandbox.focusKeys(graph,'c','predecessors')].sort().join() === 'a,b,c');
check('Direkte Nachbarn inklusive visueller Kante',
  [...sandbox.focusKeys(graph,'a','direct')].sort().join() === 'a,b,d');
check('Nachfolger und vorherige Stufen, keine Geschwister',
  [...sandbox.focusKeys(graph,'b','both')].sort().join() === 'a,b,c');
check('Notizen nur auf Wunsch', sandbox.findItems(sample,'prüfung',false).length === 0 &&
  sandbox.findItems(sample,'prüfung',true)[0].name === 'c');
const groups = sandbox.projectGroups(sample, {criticalNodes:new Set(), timing:new Map()}, 3, parseDate('2026-01-10'));
check('Überfällig nur bei explizit unvollständigem Stand', groups.late.length === 1 && groups.late[0].name === 'c');
check('Nächster Meilenstein und abgeschlossene Aufgaben', groups.next[0].name === 'd' && groups.done.length === 1);
if (fs.existsSync(path.join(ROOT,'example.puml')))
  check('Offline-Beispiel und example.puml stimmen überein', run('DEMO_SOURCE') === fs.readFileSync(path.join(ROOT,'example.puml'),'utf8'));

console.log('\nExport und Druck:');
const special = "Kommentar </script> $& $` $' let EMBEDDED_VIEW = null;";
const frame = 'let EMBEDDED_SOURCE = null;\nlet EMBEDDED_VIEW = null;';
const embedded = sandbox.embedPlan?.(frame, special, { collapsedSections: [special] });
check('Quelltext und Ansicht überstehen schließende Tags, Dollarzeichen und Platzhalter',
  embedded && !embedded.includes('<') &&
  vm.runInNewContext(embedded + '\nEMBEDDED_SOURCE === input && EMBEDDED_VIEW.collapsedSections[0] === input', { input: special }));

// 100 Tage und 40 Zeilen. Bei 9 pt und 12 px Schrift ist der Maßstab genau 1.
const paper = { width: 1370, height: 1050, labelW: 200, noteW: 170, hdrH: 90, ppd: 10,
  minFont: 12, rowEnds: Array.from({ length: 40 }, (_, i) => 114 + 24 * i) };
const single = sandbox.printLayout?.(paper, 0, true);
check('Eine Seite passt Breite und Höhe vollständig ein', single?.columns.length === 1 &&
  single.rows.length === 1 && single.scale * paper.height < 750 && single.scale * paper.width < 1080);
const multi = sandbox.printLayout?.(paper, 9, true);
check('Automatische Aufteilung reserviert Beschriftungen, Notizen und wiederholten Kopf',
  multi?.scale === 1 && multi.columns.length === 2 && multi.rows.length === 2 &&
  multi.columns.every(([l, r]) => (r - l) + 370 <= 1080) &&
  multi.rows.every(([t, b]) => (b - t) + 90 <= 720));
check('Tages- und Zeilengrenzen ohne Lücken oder Überschneidungen',
  multi && multi.columns[0][0] === 200 && multi.columns[0][1] % 10 === 0 &&
  multi.columns[0][1] === multi.columns[1][0] && multi.columns[1][1] === 1200 &&
  multi.rows[0][0] === 90 && paper.rowEnds.includes(multi.rows[0][1]) &&
  multi.rows[0][1] === multi.rows[1][0] && multi.rows[1][1] === 1050);
check('Extrem breite Pläne werden vor der Seitenerzeugung abgefangen',
  sandbox.printLayout?.({ ...paper, width: 1e9 }, 9, true) === null);
const offset = sandbox.printLayout({ ...paper, blocks: [{left:680,right:750}] },9,true);
check('Seitenwechsel neben einer Raute mit Namen statt durch den Namen',
  offset.columns.length === 2 && offset.columns[0][1] === 680 && offset.columns[1][0] === 680);
const sheets = ['A4','A3','A2','A1','A0'].map(name => sandbox.printPaper?.(name));
check('A4 bis A0 quer mit 5 mm Rand und 1 mm Rundungsreserve',
  sheets.every((sheet,i) => sheet && sheet.mmW === [297,420,594,841,1189][i] &&
    sheet.mmH === [210,297,420,594,841][i] &&
    Math.abs(sheet.width * 25.4 / 96 - sheet.mmW + 11) < 1e-6 &&
    Math.abs(sheet.height * 25.4 / 96 - sheet.mmH + 11) < 1e-6) &&
  sandbox.printPaper?.('constructor')?.name === 'A4');
const big = sandbox.printLayout(paper, 9, true, sheets[2], true);
check('Kopf, Fuß und Grafik passen auf A2 mit mindestens 9 pt', big?.rows.length === 1 &&
  big.columns.length === 1 && big.scale >= 1 && big.bottom > 0 &&
  big.scale * paper.height + big.top + big.bottom <= big.paper.height + 1e-6);
// Bei 9 pt passen sechs der 100 px hohen Zeilen inklusive Beschriftungen auf A4.
function rowPlan(types) {
  const rowTypes = [...types].map(c => ({s:'section', u:'subsection', t:'task'}[c]));
  return { ...paper, width:870, rowTypes, height:90 + 100 * types.length,
    rowEnds:rowTypes.map((_,i) => 190 + i*100) };
}
function breaks(types) {
  return sandbox.printLayout(rowPlan(types), 9, true, sheets[0], true)?.rows.map(([,y]) => (y-90)/100).join(',');
}
check('Abschnitt vor Unterabschnitt vor gleichmäßiger Teilung',
  breaks('sttstuttt') === '3,9' && breaks('stttutttt') === '4,9');
check('Überschriften bleiben bei der ersten Aufgabe, auch in langen Abschnitten',
  breaks('sttttsutttttt') === '5,9,13' && breaks('sttttsutttt') === '5,11');
check('Keine zusätzliche Seite nur für einen schöneren Abschnittswechsel',
  breaks('ststttttttt') === '6,11' && breaks('sttttttttttt') === '6,12');
check('Eingeklappte Abschnitte und leere Pläne bleiben druckbar',
  breaks('ssssssssss') === '5,10' && breaks('') === '0');
check('Die Obergrenze gilt für die gesamte Anzahl der Druckseiten',
  breaks('t'.repeat(480))?.split(',').length === 80 && breaks('t'.repeat(481)) === undefined &&
  sandbox.printLayout({ ...rowPlan('tttt'.repeat(61)), width:1370 },9,true,sheets[0],true) === null);
check('Zu große Einzelzeilen und zu schmale Zeitfenster werden erkannt',
  sandbox.printLayout({ ...rowPlan('t'), rowEnds:[900], height:900 },9,true,sheets[0],true) === null &&
  sandbox.printLayout({ ...paper, labelW:1050 },9,true,sheets[0],true) === null);
const weeklyPlan = { ...paper, width:2110, minFont:11, start:sandbox.parseDate('2026-02-03') };
const threeWeeks = sandbox.printLayout(weeklyPlan,9,true,sheets[0],true,true);
check('Wochenplanung berücksichtigt auch die Montagstermine späterer Spalten',
  threeWeeks.columns.length === 3 && threeWeeks.columns.slice(1).every(([x]) =>
    sandbox.addDays(weeklyPlan.start,(x-weeklyPlan.labelW)/weeklyPlan.ppd).getDay() === 1));

console.log('\nSVG und Pfeilführung:');
function drawPlan(input, ppd, collapsed = [], curved = false) {
  const p = parsePlantUML(input);
  p.rawItems = resolveItems(p.rawItems, p.closedDates, p.closedWeekdays, p.openOverrides);
  const win = sandbox.autoWindow(p.rawItems);
  const end = sandbox.extendForOuterLabels(p.rawItems, win.start, win.end, () => ppd);
  return sandbox.buildSVG(p, win.start, end, ppd, p.closedDates, p.closedWeekdays,
    true, new Set(), new Set(), new Set(collapsed), true, p.openOverrides, curved);
}
const printedOverlay = drawPlan("Project starts 2026-03-01\n-- Teil --\n[A] lasts 3 days\n[B] happens 2026-03-02\n[B] displays on same row as [A]", 25);
check('Druckzeilen des SVG enthalten jede geteilte Zeile nur einmal',
  printedOverlay.includes('data-rowtypes="section|task"') && /data-rowends="\d+\|\d+"/.test(printedOverlay));
// Tatsächlich gezeichnete Rechtecke, Rauten und Außenbeschriftungen mit jedem
// Segment der fertigen Pfade vergleichen, einschließlich aller Spurversätze.
function checkPaths(svg, expected, description) {
  const obstacles = [], errors = [];
  const [, width, height, header, labels] = svg.match(/<svg [^>]*width="([^"]+)" height="([^"]+)" data-hdrh="([^"]+)" data-labelw="([^"]+)"/).map(Number);
  for (const [, key, group] of svg.matchAll(/<g [^>]*data-key="([^"]*)"[^>]*>(.*?)<\/g>/g)) {
    for (const [, x, y, w, h] of group.matchAll(/<rect [^>]*x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)) {
      obstacles.push({ key, left:+x, right:+x + +w, top:+y, bottom:+y + +h });
    }
    const diamond = group.match(/class="ms-shape" points="([^"]+)"/);
    if (diamond) {
      const [cx, top, right, cy, , bottom, left] = diamond[1].split(/[ ,]/).map(Number);
      obstacles.push({ key, left, right, top, bottom, cx, cy });
    }
  }
  const arrows = [...svg.matchAll(/<g class="dep-arrow" data-from="([^"]+)" data-to="([^"]+)"[^>]*><path d="([^"]+)"[^>]*stroke-width="([^"]+)"/g)];
  for (const [, from, to, path, stroke] of arrows) {
    const half = +stroke/2;
    const [move, x0, y0, ...steps] = path.split(/[ ,]+/);
    let x = +x0, y = +y0;
    if (move !== 'M' || !steps.length) errors.push(path);
    function segment(nx, ny) {
      if (!Number.isFinite(nx + ny)) errors.push(path);
      if (Math.min(x,nx)-half < labels || Math.max(x,nx)+half > width ||
          Math.min(y,ny)-half < header || Math.max(y,ny)+half > height) errors.push('Pfad am Rand abgeschnitten: '+path);
      for (const b of obstacles) {
        const pad = b.key === from || b.key === to ? 0 : half;
        // Der Anschluss darf die schräge Kante der eigenen Raute berühren.
        // Die Ecken ihres umschließenden Rechtecks liegen außerhalb der Form.
        if (!pad && b.cx != null) {
          const dx = Math.max(0, b.cx-Math.max(x,nx), Math.min(x,nx)-b.cx);
          const dy = Math.max(0, b.cy-Math.max(y,ny), Math.min(y,ny)-b.cy);
          if (dx/(b.right-b.cx) + dy/(b.bottom-b.cy) >= 1-1e-6) continue;
        }
        if (Math.max(x,nx)+pad > b.left && Math.min(x,nx)-pad < b.right &&
            Math.max(y,ny)+pad > b.top && Math.min(y,ny)-pad < b.bottom) errors.push(from+' → '+to+' kreuzt '+b.key);
      }
      x = nx; y = ny;
    }
    for (let i = 0; i < steps.length;) {
      const cmd = steps[i++];
      if (cmd === 'H') segment(+steps[i++], y);
      else if (cmd === 'V') segment(x, +steps[i++]);
      else if (cmd === 'C') {
        const [ax,ay,bx,by,cx,cy] = steps.slice(i,i+6).map(Number);
        const p = x, q = y;
        // Stichproben auf der Bézier-Kurve, nicht auf ihrem Kontrollpolygon.
        for (let t = 1/16; t <= 1; t += 1/16) {
          const u = 1-t;
          segment(u**3*p + 3*u*u*t*ax + 3*u*t*t*bx + t**3*cx,
                  u**3*q + 3*u*u*t*ay + 3*u*t*t*by + t**3*cy);
        }
        i += 6;
      } else { errors.push(path); break; }
    }
  }
  check(description, arrows.length === expected && obstacles.length && !errors.length,
    errors.length ? errors.slice(0, 3).join(', ') : arrows.length + ' Pfeile');
}
const drawingDemo = fs.readFileSync(path.join(ROOT, 'example.puml'), 'utf8');
const splitDemo = editPlan(drawingDemo,{action:'move',to:'Parallel A',days:1});
check('Beim Verschieben in der Demo bleibt die getrennte Dauerzeile erhalten',
  splitDemo.includes('[Parallel A] requires 3 days\n[Parallel A] starts 2026-06-16'));
check('Die Dokumentation der Demo beginnt am Ende der API-Arbeiten',
  taskSpan(drawingDemo, 'doc') === '2026-06-12..2026-07-04');
const festivalText = fs.readFileSync(path.join(ROOT,'examples/lichterfest.puml'),'utf8');
for (const [file,key,size] of [[festivalText,'start',16],[drawingDemo,'workshop',23]]) {
  const change = {action:'move',to:key,days:1,withArrows:true};
  const old = sandbox.editablePlan(file).graph;
  const next = sandbox.editablePlan(editPlan(file,change)).graph;
  const effects = sandbox.moveEffects(old,next,change);
  check('Verschiebung über Abschnittsgrenzen und alle Verzweigungen ab '+key,
    effects.total===size && effects.moved.size === (key==='start' ? 16 : 20) &&
    (key==='start' ? !effects.exceptions.length :
      effects.exceptions.some(line => line.includes('Migration script') && line.includes('unverändert')) &&
      effects.exceptions.some(line => line.includes('Doc draft') && line.includes('Ende unverändert')) &&
      effects.exceptions.some(line => line.includes('QA sweep') && line.includes('+4'))));
}
const incomplete = drawingDemo.replace(/^\[Stakeholder workshop\].*$/m, '');
let partialSVG, renderError;
try { partialSVG = drawPlan(incomplete, 14); } catch (e) { renderError = e; }
check('Eine unaufgelöste Spanne lässt andere Pfeile und Zeilen sichtbar',
  partialSVG?.includes('data-row="Project lifespan"') && partialSVG.includes('data-from="Demo anchor"')
  && !partialSVG.includes('data-key="Project lifespan"'), renderError);
for (const ppd of [4,8,14,30]) {
  for (const curved of [false,true]) {
    const drawing = drawPlan(drawingDemo, ppd, [], curved);
    const style = curved ? 'Kurven' : 'Orthogonale Pfeile';
    checkPaths(drawing, 23, style+' ohne Kollisionen bei '+ppd+' px/Tag');
    check(style+' bei '+ppd+' px/Tag aktiv', /<path d="[^"]* C /.test(drawing) === curved);
  }
}
const folded = drawPlan(drawingDemo, 8, ['Reference forms']);
check('Ausgeblendete gemeinsame Zeilen hinterlassen keine einzelnen Aufgaben oder Meilensteine',
  !/data-(key|row)="(Parallel B|Side note)"/.test(folded) && folded.includes('data-key="qa"'));
const sharedMilestone = `Project starts 2026-03-01
-- Gefaltet --
[Anfang] as [A] happens 2026-03-02
[B] requires 2 days
note bottom
Vertraulich
end note
[B] displays on same row as [Anfang]`;
const currentSVG = () => element('svg-wrap').innerHTML;
const yearStart = parseDate('2026-03-01'), afterYear = parseDate('2027-03-01');
const lastBar = {type:'task',name:'Jahr',start:yearStart,end:afterYear};
check('Eine Innenbeschriftung erfordert keine zusätzlichen Tage am rechten Rand',
  +sandbox.extendForOuterLabels([lastBar],yearStart,afterYear,()=>14) === +afterYear);
check('Platz für eine echte Außenbeschriftung bleibt erhalten',
  sandbox.extendForOuterLabels([{...lastBar,start:parseDate('2027-02-28')}],yearStart,afterYear,()=>14) > afterYear);
element('chk-milestones').checked = false;
sandbox.loadSnapshot('gemeinsam.puml', sharedMilestone);
element('btn-collapse-all').click();
check('Faltung bei verborgenem Meilenstein entfernt die geteilte Zeile einschließlich Notiz',
  currentSVG().includes('data-section-name="Gefaltet"') && !/data-(key|row)="B"|Vertraulich/.test(currentSVG()));
element('btn-expand-all').click();
check('Ausgeklappt bleibt die Aufgabe ohne den Meilenstein als eigene Zeile sichtbar',
  currentSVG().includes('data-row="B"') && currentSVG().includes('Vertraulich') && !currentSVG().includes('data-key="A"'));
sandbox.processInput(sharedMilestone.replace('[B] requires', '-- Andere --\n[B] requires'));
view.collapsedSections.add('Andere');
sandbox.render();
check('Bei ausgeblendetem Host gilt auch über Abschnittsgrenzen der Abschnitt des Hosts',
  /data-key="B"[^>]+data-section="Gefaltet"/.test(currentSVG()));
element('chk-milestones').checked = true;
sandbox.render();
check('Sichtbarer Host und Aufgabe teilen sich trotz Faltung des Quellabschnitts eine Zeile',
  currentSVG().includes('Anfang / B') && currentSVG().includes('data-key="B"'));
const badHost = sharedMilestone.replace('row as [Anfang]', 'row as [Gefaltet]');
const sortedGroups = `Project starts 2027-01-01
-- Eins --
-- Planung [2] --
[M] happens D+1
[B] starts D+3 and requires 1 day
-- Zwei --
[C] requires 2 days
[A] starts D+2 and requires 1 day
[A] displays on same row as [M]`;
const displayOrder = () => [...currentSVG().matchAll(/data-row="([^"]+)"/g)].map(m=>m[1]).join('|');
element('chk-milestones').checked = false;
element('chk-chronological').checked = true;
sandbox.loadSnapshot('abschnitte.puml',sortedGroups);
check('Ersatzzeile bleibt im Abschnitt des ausgeblendeten Meilensteins und wird dort einsortiert',
  displayOrder() === 'A|B|C' && /data-key="A"[^>]+data-section="Eins"/.test(currentSVG()));
element('chk-chronological').checked = false;
sandbox.render();
check('In Quellreihenfolge steht die Ersatzzeile an der Stelle der ausgeblendeten Hauptzeile',displayOrder()==='A|B|C');
const sameLabels = `Project starts 2027-01-01
[Arbeit] as [a] starts D+9 and requires 1 day
[Arbeit] as [b] starts D+4 and requires 1 day
[Zusatz] starts D+1 and requires 1 day
[Zusatz] displays on same row as [Arbeit]`;
element('chk-milestones').checked = true;
sandbox.loadSnapshot('gleich.puml',sameLabels);
const sharesWithB = () => /data-row="b"[^>]*>Arbeit \/ Zusatz<\//.test(currentSVG());
check('Bei gleichem Anzeigenamen bestimmt die Quelle die gemeinsame Zeile',sharesWithB());
element('chk-chronological').checked = true;
sandbox.render();
check('Trotz Sortierung und gleicher Anzeigenamen bleibt die Zuordnung zur Hauptzeile stabil',
  sharesWithB() && displayOrder()==='b|a');
element('chk-chronological').checked = false;
check('Ein Abschnitt ist kein Host und die Ersatzzeile bleibt einklappbar',
  drawPlan(badHost, 8).includes('data-row="B"') && !drawPlan(badHost, 8, ['Gefaltet']).includes('Vertraulich'));
check('Bei fehlendem Host bleibt die Ersatzzeile im eingeklappten Abschnitt verborgen',
  !drawPlan(badHost.replace('row as [Gefaltet]', 'row as [Fehlt]'), 8, ['Gefaltet']).includes('Vertraulich'));
sandbox.loadSnapshot('ohne-start.puml', '[Früh] happens 2026-03-01\n[Später] starts 2026-03-05 and lasts 2 days');
view.ppd = 25;
for (const show of [true, false]) {
  element('chk-milestones').checked = show;
  sandbox.render();
  const barX = Number(currentSVG().match(/data-key="Später"[^>]*><rect class="bar-shape" x="([^"]+)"/)?.[1]);
  const fifth = +currentSVG().match(/<text x="([^"]+)"[^>]*>T5<\/text>/)?.[1];
  check('Projektbeginn bleibt beim '+(show ? 'Einblenden' : 'Ausblenden')+' des frühesten Meilensteins gleich',
    fifth === Math.round(barX + 12.5));
}
element('chk-milestones').checked = true;
checkPaths(drawPlan(drawingDemo, 0.5), 23, 'Eine Raute auf gemeinsamer Zeile versperrt bei kleinem Zoom keinen Anschluss');
const staggered = parsePlantUML(`Project starts 2026-01-01
[A] starts 2026-01-04 and lasts 1 day
[Links] starts 2026-01-01 and lasts 8 days
[Rechts] starts 2026-01-07 and lasts 6 days
[B] starts 2026-01-10 and lasts 1 day
[A] -> [B]
[B] -> [A]`);
staggered.rawItems = resolveItems(staggered.rawItems);
checkPaths(sandbox.buildSVG(staggered, parseDate('2026-01-01'), parseDate('2026-01-13'), 24,
  new Set(), new Set(), true), 2, 'Versetzte Balken ohne durchgehende Lücke lassen Umwege in beide Richtungen zu');
const fan = drawPlan(`Project starts 2026-01-01
[A] requires 2 days
[B] starts 2026-01-12 and lasts 1 day
[C] starts 2026-01-18 and lasts 1 day
[D] starts 2026-01-24 and lasts 1 day
[A] -> [B]
[A] -> [C]
[A] -> [D]`, 20);
const branches = [...fan.matchAll(/<path d="M ([\d.]+) [\d.]+ H ([\d.]+) V /g)].map(([,x,turn]) => turn-x);
check('Drei freie Abzweige verlassen den gemeinsamen Start auf getrennten Spuren innerhalb eines Tages',
  new Set(branches).size === 3 && branches.every(d => d > 0 && d < 20), branches);
const shared = drawPlan('Project starts 2026-01-01\n[Links] requires 1 day\n[Rechts] starts 2026-01-03 and lasts 1 day\n[Rechts] displays on same row as [Links]', 4);
check('Außenbeschriftung überdeckt keinen Balken derselben Zeile',
  shared.includes('Links / Rechts') && shared.includes('data-key="Rechts"')
  && !shared.match(/<g data-name="Links"[^>]*>(.*?)<\/g>/)?.[1].includes('<text'));
function narrowWindow(content, curved = false) {
  const plan = parsePlantUML('Project starts 2026-01-01\n'+content);
  plan.rawItems = resolveItems(plan.rawItems);
  return sandbox.buildSVG(plan, parseDate('2026-01-04'), parseDate('2026-01-15'), 8,
    new Set(), new Set(), true, new Set(), new Set(), new Set(), true, new Set(), curved);
}
const pair = '[A] starts 2026-01-06 and lasts 1 day\n[B] starts 2026-01-09 and lasts 1 day';
const blockedRow = pair.replace('\n','\n[Hindernis] starts 2026-01-01 and ends 2026-01-25\n')+'\n[A] -> [B]';
for (const notes of [false,true]) {
  const svg = narrowWindow(notes ? blockedRow.replace('[B] starts','note bottom\nDetails\nend note\n[B] starts') : blockedRow);
  const [,width,labels,right] = svg.match(/<svg [^>]+width="([^"]+)"[^>]+data-labelw="([^"]+)" data-notew="([^"]+)"/).map(Number);
  const [,x,w] = svg.match(/data-key="Hindernis"[^>]*><rect class="bar-shape" x="([^"]+)"[^>]+width="([^"]+)"/).map(Number);
  const [,path,stroke] = svg.match(/<path d="([^"]+)"[^>]+stroke-width="([^"]+)"/);
  const outer = Math.max(...[...path.matchAll(/ H ([\d.]+)/g)].map(([,xx]) => +xx)) + stroke/2;
  const limit = notes ? +svg.match(/<text x="([^"]+)"[^>]+data-note="Details"/)[1] : width;
  check('Freie Randspur erhält Achse und Balkenbreite '+(notes ? 'mit Notiz' : 'ohne Notiz'),
    width-labels-right === 11*8 && x === labels && w === 11*8 && outer > x+w && outer < limit &&
    (notes ? right === 170 : right < 16));
}
for (const curved of [false,true]) {
  const style = curved ? 'Kurve' : 'Pfeil';
  checkPaths(narrowWindow(blockedRow, curved), 1, style+' bleibt neben einer vollständig belegten Zwischenzeile sichtbar');
  checkPaths(narrowWindow(pair+'\n[B] displays on same row as [A]\n[A] -> [B]', curved), 1,
    style+' auf der einzigen Zeile bleibt zwischen Kopf und Unterkante sichtbar');
}
const marks = narrowWindow(`[A] starts 2026-01-06 and lasts 1 day
[Vorher] happens 2026-01-03
[Erster] happens 2026-01-04
[Ende] happens 2026-01-15
[A] -> [Vorher]
[A] -> [Erster]
[A] -> [Ende]`);
checkPaths(marks, 1, 'Der Anschluss an den ersten sichtbaren Tag bleibt vollständig sichtbar');
check('Nur Meilensteine und Anschlüsse im halboffenen Zeitfenster werden gezeichnet',
  marks.includes('data-ms="2026-01-04"') && marks.includes('data-to="Erster"')
  && !/data-(key|to)="(Vorher|Ende)"/.test(marks));
const [mx, topY, rightX, my] = marks.match(/data-key="Erster"[^>]*><polygon class="ms-shape" points="([^"]+)"/)[1].split(/[ ,]/).map(Number);
const [tipX, tipY, base1, , base2] = marks.match(/data-to="Erster"[^>]*><path [^>]+><polygon points="([^"]+)"/)[1].split(/[ ,]/).map(Number);
check('Die ganze Pfeilspitze ist sichtbar und berührt die Kontur am ersten Tag',
  Math.min(tipX,base1,base2) >= +marks.match(/data-labelw="([^"]+)"/)[1] &&
  Math.abs(Math.abs(tipX-mx)/(rightX-mx) + Math.abs(tipY-my)/(my-topY) - 1) < 1e-6);
const controls = narrowWindow(`[A & B] as [a] starts 2026-01-06 and lasts 1 day
[Overlay] as [b] starts 2026-01-07 and lasts 1 day
[b] displays on same row as [a]
[Prüfung] as [m] happens 2026-01-14
[a] links to [[https://example.org/a]]
[b] links to [[https://example.org/b]]`);
for (const [key, name] of [['a','A &amp; B'],['b','Overlay'],['m','Prüfung']]) {
  const button = controls.match(new RegExp('<g [^>]*data-key="'+key+'"[^>]*>'))?.[0] || '';
  check('Auswahl mit zugänglichem Namen auch ohne sichtbaren Text für '+key,
    button.includes('tabindex="0"') && button.includes('role="button"') && button.includes('aria-label="'+name+'"'));
  if (key !== 'm') {
    const links = [...controls.matchAll(/<a ([^>]+)>(.*?)<\/a>/g)].filter(([,attrs]) =>
      attrs.includes('https://example.org/'+key+'"') && !attrs.includes('tabindex="-1"'));
    check('Eigenes benanntes Linkziel auf der gemeinsamen Zeile für '+key,
      links.length === 1 && links[0][1].includes('aria-label="'+name+'"')
      && links[0][2].includes('data-row="'+key+'"') && !links[0][2].includes('data-key='));
  }
}
const longName = 'Projekttitel & ' + 'W'.repeat(100);
const headings = drawPlan('title '+longName+'\n-- '+longName+' --\n-- '+longName+' [2] --\n[A] requires 1 day', 14);
check('Titel und Abschnittsnamen werden gekürzt und bleiben vollständig lesbar',
  headings.split('<title>'+longName.replace('&','&amp;')+'</title>').length === 4
  && (headings.match(/…/g) || []).length === 3);
check('Kürzung trennt kein Zeichen aus einem UTF-16-Paar',
  sandbox.truncateToWidth('A🚀BCDE', 21, 12) === 'A…');

console.log('\nRepo-Dateien (Regression):');
const fixtures = [
  { file: 'example.puml', expectWarnings: 0, expectUnresolved: 0 },
  { file: 'examples/lichterfest.puml', expectWarnings: 0, expectUnresolved: 0 },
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

async function checkFileOrder() {
  console.log('\nDateiauswahl bei verzögertem Zugriff:');
  const select = element('file-select');
  const choose = name => {
    select.value = name;
    return select.change({ target: select });
  };
  const file = name => ({ name, lastModified: 1, text: async () => source.replace('[A]', '[' + name + ']') });
  const handle = name => ({ name, kind:'file', getFile: async () => file(name), requestPermission: async () => 'granted' });
  const a = handle('A.puml'), b = handle('B.puml');
  let finishA, finishB;
  a.getFile = () => new Promise(resolve => { finishA = resolve; });
  sandbox.folder = { getFileHandle: () => new Promise(resolve => { finishB = resolve; }) };
  run('dirHandle = folder');
  sandbox.loadSnapshot('vorher.puml', source);
  const first = sandbox.openSingle(a);
  const second = choose(b.name);
  finishA(file(a.name));
  await first;
  check('Frühe Einzeldatei überschreibt keine neuere Ordnerauswahl', select.value === b.name && view.rawText === source);
  finishB(b);
  await second;
  check('Später gewählte Ordnerdatei wird geladen', run('currentFileHandle') === b &&
    view.rawText.includes('[B.puml]') && storage.get('gantt-lastFile') === b.name);

  for (const stage of ['getFile','text']) {
    const fail = async () => { throw new Error('belegt'); };
    const failed = handle('Defekt.puml');
    failed.getFile = stage === 'getFile' ? fail : async () => ({ ...file(failed.name), text:fail });
    sandbox.folder.getFileHandle = async () => failed;
    await choose(failed.name);
    check('Ordnerfehler in '+stage+' lässt keine falsche Auswahl zurück',
      !select.value && run('currentFileHandle') === b && !run('sourceReady') && view.rawText.includes('[B.puml]'));
    await element('btn-reload').click();
    check('Reload nach Ordnerfehler in '+stage+' bezieht sich auf die angezeigte Datei',
      !select.value && run('sourceReady') && view.rawText.includes('[B.puml]') &&
      element('file-status').textContent.startsWith('B.puml'));
  }
  let rejectRead;
  const reading = new Promise(start => {
    sandbox.folder.getFileHandle = async name => ({ ...handle(name), getFile:() => new Promise((_,reject) => {
      rejectRead = reject;
      start();
    }) });
  });
  const lateRead = choose('Alt.puml');
  await reading;
  sandbox.folder.getFileHandle = async () => b;
  await choose(b.name);
  rejectRead(new Error('zu spät'));
  await lateRead;
  check('Verspäteter Lesefehler setzt die neuere Ordnerauswahl nicht zurück',
    select.value === b.name && run('sourceReady') && run('currentFileHandle') === b);
  sandbox.folder.getFileHandle = async () => { throw new Error('Ordner fehlt'); };
  await choose('weg.puml');
  check('Ordnerfehler vor dem Lesen leert die Auswahl auch bei nicht aktualisierbarer Liste',
    !select.value && run('currentFileHandle') === b && view.rawText.includes('[B.puml]'));

  let rejectOld;
  sandbox.folder.getFileHandle = () => new Promise((_, reject) => { rejectOld = reject; });
  const missing = choose('weg.puml');
  sandbox.loadSnapshot('neu.puml', source);
  let error;
  sandbox.showWarnings = (_, message) => { error = message; };
  rejectOld(new Error('verspäteter Fehler'));
  await missing;
  check('Verspäteter Lesefehler lässt den neuen Plan unberührt', !error && view.rawText === source);

  const interrupted = sandbox.openSingle(a);
  sandbox.window.showOpenFilePicker = async () => { throw new DOMException('Abbruch', 'AbortError'); };
  await element('btn-open').click();
  finishA(file(a.name));
  await interrupted;
  check('Abgebrochene Auswahl lässt keinen alten Auftrag oder Ladezustand zurück',
    !run('pendingLoad') && run('sourceReady') && view.rawText === source);

  delete sandbox.localStorage;
  await sandbox.openSingle(b);
  sandbox.loadSnapshot('Beispiel', source);
  await element('btn-recent').click();
  check('Zuletzt nutzt auch ohne Speicher dieselbe Datei', run('currentFileHandle') === b && view.rawText.includes('[B.puml]'));

  let grant;
  b.requestPermission = () => new Promise(resolve => { grant = resolve; });
  const recent = element('btn-recent').click();
  sandbox.loadSnapshot('neu.puml', source);
  grant('granted');
  await recent;
  check('Verspätete Freigabe von Zuletzt überschreibt keine neuere Auswahl', view.rawText === source);

  let resolveDrop;
  const drop = sandbox.document.drop({ preventDefault() {}, dataTransfer: {
    files:[file(b.name)], items:[{ getAsFileSystemHandle: () => new Promise(resolve => { resolveDrop = resolve; }) }],
  } });
  sandbox.loadSnapshot('neu.puml', source);
  resolveDrop(b);
  await drop;
  check('Verspätetes Ablegen überschreibt keine neuere Auswahl', view.rawText === source);

  await sandbox.openSingle(b);
  let finishPoll;
  b.getFile = () => new Promise(resolve => { finishPoll = resolve; });
  const oldPoll = sandbox.pollCurrentFile();
  const c = handle('C.puml');
  await sandbox.openSingle(c);
  c.getFile = async () => ({ ...file('Aktualisiert'), lastModified:2 });
  await sandbox.pollCurrentFile();
  finishPoll({ ...file(b.name), lastModified:3 });
  await oldPoll;
  check('Ausstehender Auto-Reload blockiert keine neue Datei', run('currentFileHandle') === c &&
    view.rawText.includes('[Aktualisiert]'));
  const activeStatus = element('file-status').textContent;
  const activePlan = view.parsed;
  c.getFile = async () => { throw new Error('belegt'); };
  await sandbox.pollCurrentFile();
  check('Vorübergehender Lesefehler lässt den letzten Stand sichtbar',
    element('file-status').textContent.includes('Lesefehler') && view.parsed === activePlan);
  c.getFile = async () => ({ ...file('Aktualisiert'), lastModified:2 });
  await sandbox.pollCurrentFile();
  check('Auto-Reload setzt den Fehlerstatus auch bei unverändertem Zeitstempel ohne Neuladen zurück',
    element('file-status').textContent === activeStatus && view.parsed === activePlan);
}

// Eine allein wartende Promise hält Node nicht am Leben.
process.exitCode = 1;
checkFileOrder().then(() => {
  console.log(`\n${failures === 0 ? '✓ ALLE CHECKS GRÜN' : '✗ ' + failures + ' CHECK(S) ROT'}`);
  process.exitCode = failures === 0 ? 0 : 1;
});
