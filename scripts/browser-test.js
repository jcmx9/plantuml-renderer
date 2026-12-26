#!/usr/bin/env node
// Headless-Chromium ohne npm-Abhängigkeiten. Nur temporäre Kopien und ein eigenes Profil.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gantt-check-'));
const chrome = process.env.CHROME || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const source = read('example.puml');

async function browserChecks(demo) {
  const id = name => document.getElementById(name);
  const click = name => id(name).click();
  const change = (name, value, type = 'change') => {
    const field = id(name);
    field.value = value;
    field.dispatchEvent(new Event(type, { bubbles: true }));
  };
  const main = () => id('svg-wrap').querySelector(':scope > svg');
  let count = 0;
  const fail = [];
  function check(name, ok) {
    count++;
    if (!ok) fail.push(name);
  }
  window.addEventListener('error', e => fail.push(e.message));
  window.addEventListener('unhandledrejection', e => fail.push(String(e.reason)));
  try {
    check('Start ohne Diagramm', id('date-from').disabled && !main());
    const sideControls = doc => ['toggle-summary','overview','present','layout','workspace-tools','search',
      'search-notes','prev-hit','next-hit','clear-search','focus-mode','inspector'].every(name =>
      doc.querySelectorAll('#'+name).length === 1 && doc.getElementById('panel-left').contains(doc.getElementById(name))) &&
      doc.getElementById('workspace-tools').contains(doc.getElementById('search'));
    check('Keine Präsentation ohne Plan',!id('present').getClientRects().length);
    click('btn-demo');
    check('Kennzahlen und Präsentieren nur links und bei geladenem Plan sichtbar',
      sideControls(document) && id('present').getClientRects().length &&
      id('toggle-summary').getClientRects().length && id('layout').querySelector('[value="presentation"]').textContent === 'Große Schrift');
    check('Offline-Demo', state.rawText === demo && main().querySelectorAll('[data-key]').length === 37);
    check('Keine Tab-Duplikate', !document.querySelector('.sticky-overlay [tabindex="0"]'));
    check('Keine vollständigen Klone', !document.querySelector('.sticky-overlay .bar-shape, .sticky-overlay .dep-arrow'));
    check('Balken und Rauten sind benannte Schaltflächen', [...main().querySelectorAll('[data-key]')]
      .every(el => el.getAttribute('role') === 'button' && el.getAttribute('aria-label') === el.dataset.name));
    const sidebar = id('panel-left');
    const settleSidebar = () => sidebar.getAnimations().forEach(animation => animation.finish());
    const visibleInSidebar = name => {
      const box = id(name).getBoundingClientRect(), panel = sidebar.getBoundingClientRect();
      return box.height > 0 && box.top >= panel.top - 1 && box.bottom <= panel.bottom + 1;
    };
    click('btn-collapse');
    check('Eingeklappte Leiste hat keine Tabstopps',id('panel-left').inert);
    for (const modifier of ['ctrlKey','metaKey']) {
      if (!id('panel-left').inert) click('btn-collapse');
      settleSidebar();
      sidebar.scrollTop = sidebar.scrollHeight;
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'f',[modifier]:true,bubbles:true,cancelable:true}));
      settleSidebar();
      check('Suchkürzel öffnet die linke Leiste und fokussiert das Suchfeld ('+modifier+')',
        !sidebar.inert && document.activeElement===id('search') && visibleInSidebar('search'));
    }
    if (id('panel-left').inert) click('btn-collapse');
    sidebar.scrollTop = sidebar.scrollHeight;
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'f',ctrlKey:true,bubbles:true,cancelable:true}));
    check('Erneutes Suchkürzel holt auch ein bereits fokussiertes Suchfeld zurück',visibleInSidebar('search'));
    id('search').blur();
    click('btn-zoom-100');
    processInput(demo);
    check('Zoom bei Reload', state.ppd === 14);
    const wrap = id('svg-wrap');
    const planAtTop = () => {
      const panel = id('panel-right');
      return Math.abs(wrap.getBoundingClientRect().top - panel.getBoundingClientRect().top -
        parseFloat(getComputedStyle(panel).paddingTop)) <= 1;
    };
    check('Der Plan beginnt ohne Bedienleiste oben',planAtTop());
    const fitsNarrowSidebar = () => {
      const old = sidebar.style.width;
      sidebar.classList.add('no-transition');
      sidebar.style.width = '160px';
      const tools = id('workspace-tools');
      const fits = sidebar.offsetWidth === 160 && tools.scrollWidth <= tools.clientWidth + 1 &&
        sidebar.scrollWidth <= sidebar.clientWidth + 1;
      sidebar.style.width = old;
      sidebar.getBoundingClientRect();
      sidebar.classList.remove('no-transition');
      return fits;
    };
    wrap.scrollTop = 100;
    wrap.scrollLeft = 100;
    const viewport = wrap.getBoundingClientRect();
    const corner = wrap.querySelector('.sticky-corner').getBoundingClientRect();
    const labels = wrap.querySelector('.sticky-labels').getBoundingClientRect();
    check('Kopf und linke Spalte bleiben beim Scrollen fixiert',wrap.scrollTop > 0 && wrap.scrollLeft > 0 &&
      Math.abs(corner.top - viewport.top) < 2 && Math.abs(corner.left - viewport.left) < 2 && Math.abs(labels.left - viewport.left) < 2);
    // Die Aufgabenspalte ist fixiert. Der Bezugspunkt liegt auf der Zeitachse.
    const inset = +main().dataset.labelw;
    const middle = (wrap.clientWidth - inset) / 2;
    const dayAt = x => (wrap.scrollLeft + x) / state.ppd;
    const rowY = () => main().querySelector('[data-key="qa"] .bar-shape').getBoundingClientRect().top;
    const day = dayAt(middle), y = rowY(), start = +state.wStart;
    const drift = (day, x) => Math.abs(dayAt(x) - day) * state.ppd;
    click('btn-zoom-in');
    check('Plus hält die sichtbare Mitte (Abweichung '+drift(day,middle).toFixed(1)+' px)',
      state.ppd > 14 && drift(day,middle) <= 1 && id('zoom-scale').textContent.startsWith('125 %'));
    click('btn-zoom-out');
    check('Minus kehrt zur selben Stelle zurück',Math.abs(state.ppd-14) < 1e-8 && drift(day,middle) <= 1);
    const oldHeight = +main().dataset.hdrh;
    for (let i=0; state.ppd < 20 && i<6; i++) click('btn-zoom-in');
    check('Zusätzliche Kopfzeilen verschieben die betrachtete Aufgabe nicht',
      +main().dataset.hdrh > oldHeight && Math.abs(rowY()-y) <= 1 && drift(day,middle) <= 2);
    const enlargedDay = dayAt(middle);
    click('btn-zoom-100');
    check('100 Prozent hält den betrachteten Tag auch beim Verkleinern',state.ppd === 14 &&
      drift(enlargedDay,middle) <= 1 && Math.abs(rowY()-y) <= 1 && +state.wStart === start);
    const wheel = (x,deltaY,ctrlKey=true,deltaMode=0) => {
      const clientX = Math.round(viewport.left+inset+x), clientY = Math.round(viewport.top+65);
      const target = document.elementFromPoint(clientX,clientY);
      return target.dispatchEvent(new WheelEvent('wheel',{clientX,clientY,deltaY,deltaMode,ctrlKey,bubbles:true,cancelable:true}));
    };
    const x = 172;
    check('Normales Scrollen behält den Maßstab',wheel(x,100,false) && state.ppd === 14);
    wheel(x,0);
    check('Horizontale Geste zoomt nicht',state.ppd === 14);
    click('btn-zoom-100');
    wrap.scrollLeft = 100;
    const pointerDay = dayAt(x);
    check('Strg und Rad halten den Tag unter dem Zeiger auch über dem festen Kopf',
      !wheel(x,-100) && state.ppd > 14 && drift(pointerDay,x) <= 1);
    const wheelPpd = state.ppd;
    wheel(x,1);
    check('Feine Trackpad-Gesten ändern den Maßstab behutsam',state.ppd < wheelPpd && state.ppd > wheelPpd*.99);
    const gestureDay = dayAt(x);
    for (let i=0; i<20; i++) wheel(x,-1);
    check('Kleine Radschritte sammeln keinen Rundungsversatz an ('+drift(gestureDay,x).toFixed(1)+' px)',
      drift(gestureDay,x) <= 1);
    click('btn-zoom-100');
    wrap.scrollLeft = 100;
    const fromLabels = dayAt(middle);
    wheel(-50,-3,true,1);
    check('Rad über der festen Spalte bezieht sich auf die sichtbare Zeitachse',
      state.ppd > 14 && drift(fromLabels,middle) <= 1);
    click('btn-zoom-100');
    wrap.style.maxWidth = '400px';
    wrap.scrollLeft = 340;
    const narrow = wrap.clientWidth/2 - inset;
    const narrowDay = dayAt(narrow);
    click('btn-zoom-in');
    check('Bei schmaler Ansicht zählt die ganze sichtbare Achse nach dem Wegscrollen der Namen',
      getComputedStyle(wrap.querySelector('.sticky-labels')).visibility === 'hidden' && drift(narrowDay,narrow) <= 1);
    const narrowPointer = dayAt(-70);
    wheel(-70,-100);
    check('Auch links im schmalen Plan bleibt der Tag unter dem Mauszeiger',drift(narrowPointer,-70) <= 1);
    wrap.style.maxWidth = '';
    click('btn-zoom-100');
    wrap.scrollLeft = 34;
    const nearEdge = dayAt(middle);
    click('btn-zoom-out');
    const atEdge = wrap.scrollLeft === 0;
    click('btn-zoom-in');
    check('Nach dem Verkleinern bis zum linken Anschlag führt Plus wieder zum ursprünglichen Tag',
      atEdge && drift(nearEdge,middle) <= 1);
    wrap.scrollLeft = 245;
    const newPosition = dayAt(middle);
    click('btn-zoom-in');
    check('Nach manuellem Scrollen gilt der neue Bezugspunkt',drift(newPosition,middle) <= 1);
    click('btn-zoom-100');
    wrap.scrollTop = wrap.scrollLeft = 0;
    main().querySelector('[data-row="spec"]').closest('a').focus();
    render();
    check('Linkfokus bleibt im Hauptdiagramm', document.activeElement?.querySelector('[data-row="spec"]') &&
      document.querySelector('.sticky-labels a[tabindex="-1"]'));
    const section = main().querySelector('[data-section-name]');
    section.focus();
    section.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    check('Abschnitt per Tastatur',document.activeElement?.dataset.sectionName === 'Discovery' &&
      document.activeElement.getAttribute('aria-expanded') === 'false');
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));
    check('Abschnitt mit Leertaste öffnen',!state.collapsedSections.has('Discovery'));
    click('toggle-summary');
    check('Kennzahlen',id('overview').querySelector('[data-group="tasks"] b')?.textContent === '28');
    click('chk-critical');
    change('slack-limit','6');
    check('Schwelle für positiven Puffer markiert QA und belässt die Aufgabenfarbe',
      main().querySelector('[data-key="qa"] [stroke="#ce7100"]') &&
      main().querySelector('[data-key="workshop"] .bar-shape[fill="#95a5a6"]'));
    sidebar.scrollTop = sidebar.scrollHeight;
    id('overview').querySelector('[data-group="near"]').click();
    check('Kennzahl holt Treffer und Details in den sichtbaren Bereich',
      visibleInSidebar('hit-count') && visibleInSidebar('inspector'));
    check('Knappe Ketten haben eine Erklärung', selection.results.some(it => it.name === 'qa')
      && id('timing').textContent.includes('Gesamtpuffer'));
    change('slack-limit','0');
    check('Leere Auswahl nach Schwellenwechsel wird aufgelöst', !selection.saved && !main().querySelector('[stroke="#ce7100"]'));
    click('chk-critical');
    change('slack-limit','3');
    id('overview').querySelector('[data-group="done"]')?.click();
    check('Abgeschlossene Aufgaben auswählen', selection.results.length === 2);
    click('clear-search');
    click('toggle-summary');
    click('btn-collapse-all');
    check('Überlagerungen eingeklappt', !main().querySelector('[data-key]'));
    change('date-to', '2026-05-10');
    change('search', 'middle', 'input');
    check('Treffer sichtbar', main().querySelector('[data-key="middle"].selected'));
    id('search').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    check('Rückkehr zur Ansicht', state.collapsedSections.has('Discovery') && id('date-to').value === '2026-05-10');
    change('search','middle','input');
    const visibleEnd = id('date-to').value;
    change('date-from',visibleEnd);
    check('Abgelehntes Datum lässt Suchsprung bestehen',id('search').value === 'middle' &&
      id('date-to').value === visibleEnd && main().querySelector('[data-key="middle"].selected'));
    const visibleStart = dateToISO(addDays(state.wStart,1));
    change('date-from',visibleStart);
    check('Manuelle Datumseingabe gilt für den sichtbaren Zeitraum',
      dateToISO(state.wStart) === visibleStart && dateToISO(state.wEnd) === visibleEnd &&
      id('date-from').value === visibleStart && id('date-to').value === visibleEnd);
    click('clear-search');
    click('btn-expand-all');
    click('btn-fit-page');
    for (const profile of ['compact','contrast','print','presentation','standard']) {
      change('layout', profile);
      check('Layout ' + profile, main().querySelectorAll('.bar-shape').length === 28);
    }
    const bar = main().querySelector('[data-key="qa"]');
    bar.focus();
    render();
    check('Fokus nach Rendern', document.activeElement?.dataset.key === 'qa');
    change('search', 'QA sweep', 'input');
    change('focus-mode', 'predecessors');
    check('Treffer und Fokusdetails bleiben neben dem Plan',
      planAtTop() && !id('inspector').hidden && id('panel-left').contains(id('inspector')));
    check('Suche und Details passen in die schmalste Leiste',fitsNarrowSidebar());
    check('Vorgängerkette', !main().querySelector('[data-key="workshop"]').classList.contains('muted')
      && main().querySelector('[data-key="bugs"].muted'));
    check('Fokus in Grafik übernommen',cleanSVG(main()).querySelector('[opacity="0.18"],[opacity=".18"]'));
    check('Visuelle und terminliche Pfeile', main().querySelector('.context.visual[data-from="middle"][data-to="qa"]')
      && main().querySelector('.context:not(.visual)[data-from="fe"][data-to="qa"]'));
    change('search','Phase three','input');
    check('Verkettung ohne explizite Pfeile',main().querySelector('.context[data-from="Phase one"][data-to="Phase two"]'));
    click('clear-search');
    const selectBar = key => main().querySelector('[data-key="'+key+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
    sidebar.scrollTop = sidebar.scrollHeight;
    selectBar('qa');
    check('Balkenklick zeigt die Details auch in der gescrollten Leiste',visibleInSidebar('inspector'));
    check('Auswahl am Balken',id('inspect-name').textContent === 'QA sweep' && main().querySelectorAll('[data-key].selected').length === 1);
    selectBar('qa');
    check('Zweiter Klick löst die Auswahl',id('inspector').hidden && !main().querySelector('.selected'));
    click('btn-collapse');
    selectBar('qa');
    check('Balkenklick lässt eine eingeklappte Leiste geschlossen',
      sidebar.inert && main().querySelector('[data-key="qa"].selected'));
    click('btn-collapse');
    click('clear-search');
    change('search','architects','input');
    check('Notizsuche standardmäßig aus',id('hit-count').textContent === 'Kein Treffer');
    click('search-notes');
    check('Notizsuche aktiv',id('inspect-name').textContent === 'Vendor briefing' && !id('inspector').hidden);
    click('clear-search');
    change('search','Discovery','input');
    const heading = main().querySelector('[data-section-name].selected text');
    check('Gefundener Abschnitt ist sichtbar unterstrichen',heading && getComputedStyle(heading).textDecorationLine === 'underline');
    click('clear-search');
    check('Ein Gesamt-Knopf ohne feste Zeiträume',!id('range-all') && !id('range-four') && !id('range-quarter') &&
      id('btn-fit-page').textContent.trim()==='Gesamt');
    click('btn-zoom-100');
    const wholeSpan = daysBetween(state.wStart,state.wEnd);
    click('range-today');
    const zoomedSpan = daysBetween(state.wStart,state.wEnd);
    check('Heute zentriert im gezoomten Zeitraum', zoomedSpan < wholeSpan && zoomedSpan > 0 &&
      daysBetween(state.wStart,todayDate()) === Math.floor(zoomedSpan/2));
    check('Zeitraum in Tagen unter den Zoomknöpfen',id('zoom-label').textContent.includes(zoomedSpan+' Tage'));
    const oldStart = +state.wStart;
    const oldEnd = +state.wEnd;
    click('range-next');
    check('Blättern in gleich großen Fenstern', +state.wStart === oldEnd && daysBetween(state.wStart,state.wEnd)===zoomedSpan);
    click('range-prev');
    check('Zurück zum vorherigen Fenster',+state.wStart===oldStart && +state.wEnd===oldEnd);
    const previousScale = state.ppd;
    click('btn-zoom-in');
    check('Zoom meldet den aktuellen Maßstab und erhält manuelle Datumsgrenzen',
      id('zoom-scale').textContent.startsWith(Math.round(previousScale*1.25/14*100)+' %') &&
      +state.wStart===oldStart && +state.wEnd===oldEnd &&
      state.windowMode==='manual');
    wrap.scrollLeft = state.ppd*3;
    const firstScrolledDay = dateToISO(addDays(state.wStart,Math.floor(wrap.scrollLeft/state.ppd)));
    click('range-prev');
    check('Blättern berücksichtigt die horizontale Scrollposition',dateToISO(state.wEnd)===firstScrolledDay);
    click('btn-fit-page');
    check('Gesamt', state.fitMode && state.windowMode === 'auto');
    wrap.scrollTop = 0;
    const axisWidth = +main().getAttribute('width') - inset - +main().dataset.notew;
    const centre = axisWidth / 2;
    const wholeDay = dayAt(centre);
    click('btn-zoom-100');
    check('Vom Gesamtplan aus bleiben Notizspalte und Kopf außerhalb der Zoommitte',
      drift(wholeDay,centre) <= 1 && wrap.scrollTop === 0);
    click('btn-fit-page');
    const before = state.ppd;
    click('present');
    check('Präsentation', document.body.classList.contains('presenting'));
    check('Präsentationssteuerung steht unter der Grafik',planAtTop() &&
      id('presentation-bar').getBoundingClientRect().top >= wrap.getBoundingClientRect().bottom-1);
    click('end-present');
    check('Präsentation beenden', !document.body.classList.contains('presenting') && state.ppd === before);
    processInput(demo.split('\n').map((line,i) => i === 17 ? '' : line).join('\n'));
    const warning = document.querySelector('#warn-banner .warn-row');
    check('Hinweise verdecken den oberen Planrand nicht',planAtTop() &&
      id('warn-banner').getBoundingClientRect().top >= id('app').getBoundingClientRect().bottom-1);
    check('Originalzeile ' + id('warn-banner').textContent.slice(0,200), warning?.textContent.includes('19'));
    warning?.click();
    check('Zeilensprung', document.querySelector('.src-line.current')?.dataset.line === '19');
    document.querySelector('.warn-close')?.click();
    check('Warnungen ausblenden', id('source-preview').style.display === 'none');
    processInput(['Project starts 2026-02-01','[T] starts 2026-02-30 and requires 1 day',
      '[A] requires 10 days then [B] requires 1 day','[B] starts 2026-02-02 and requires 1 day',
      '[C] requires 1 day'].join('\n'));
    const kinds = [...document.querySelectorAll('#warn-banner .warn-filters button')];
    check('Ungültiger Kalendertag bleibt trotz Korrekturtipp ein Fehler',
      document.querySelector('#warn-banner [data-kind="Fehler"]')?.textContent.includes('2026-02-30'));
    kinds.find(button => button.textContent.includes('Konflikte'))?.click();
    const visibleWarnings = [...document.querySelectorAll('#warn-banner .warn-row:not([hidden])')];
    check('Konfliktfilter trennt Fehler und Hinweise',kinds.length === 4 && visibleWarnings.length === 1 &&
      visibleWarnings[0].dataset.kind === 'Konflikte');
    document.querySelector('.warn-close')?.click();
    click('toggle-summary');
    check('Ausblenden gilt für die gesamte Diagnose',!id('overview').querySelector('[data-group="conflicts"]'));
    click('toggle-summary');
    processInput(demo);
    // Nur den eigentlichen Browser-Download abfangen. Geprüft werden die erzeugten Dateien.
    const originalDl = dl;
    let download;
    dl = blob => { download = blob; };
    const asText = async button => {
      download = null;
      click(button);
      return download.text();
    };
    const build = buildSVG;
    try {
      buildSVG = () => { throw new Error('Testfehler'); };
      processInput('Project starts 2027-01-02\n[Neu] requires 2 days');
      check('Fehlgeschlagene Ansicht nicht exportierbar', [...document.querySelectorAll('[data-export]')].every(b=>b.disabled));
    } finally { buildSVG = build; }
    processInput(['Project starts 2026-03-01','-- Gefaltet --','[A] happens 2026-03-02',
      '[Intern] requires 2 days','note bottom','Vertraulich','end note','[Intern] displays on same row as [A]'].join('\n'));
    click('chk-milestones');
    click('btn-collapse-all');
    const collapsed = await asText('btn-export-svg');
    check('Gefaltete Zeile mit verborgenem Meilenstein bleibt auch im Export verborgen',
      !main().querySelector('[data-key="Intern"]') && collapsed.includes('Gefaltet') && !/Intern|Vertraulich/.test(collapsed));
    click('btn-expand-all');
    check('Die aufgeklappte Ersatzzeile zeigt die Notiz wieder', main().querySelector('[data-key="Intern"]') &&
      (await asText('btn-export-svg')).includes('Vertraulich'));
    click('chk-milestones');
    const privatePlan = ["' INTERN $& " + '<' + '/script> let EMBEDDED_VIEW = null;',
      'Project starts 2026-02-01', '[Sichtbar] as [aliasPrivat] requires 2 days',
      'note bottom', 'Hinweis', 'NurImVolltext', 'end note',
      '[aliasPrivat] links to [[https://example.org/privat]]',
      '-- Phase --', '[Verborgen] requires 2 days'].join('\n');
    processInput(privatePlan);
    state.collapsedSections.add('Phase');
    change('layout', 'compact');
    change('slack-limit', '6');
    if (id('chk-notes').checked) click('chk-notes');
    id('file-select').append(new Option('AndererPlan.puml'));
    id('file-hint').textContent = 'GeheimerOrdner';
    main().append(document.createComment('VersteckterKommentar'));
    const hiddenText = main().querySelector('text').cloneNode(false);
    hiddenText.textContent = 'VersteckteEbene';
    hiddenText.style.opacity = '0';
    main().append(hiddenText);
    check('Ausgangsgrafik enthält vertrauliche Metadaten',
      main().querySelector('[data-note][data-key="aliasPrivat"]') && main().querySelector('a'));
    {
      const file = await asText('btn-export-svg');
      const doc = new DOMParser().parseFromString(file, 'image/svg+xml');
      check('SVG zeigt nur die sichtbare Grafik', doc.querySelector('svg text') && file.includes('Sichtbar')
        && !doc.querySelector('parsererror, a, script, svg title, [tabindex], [role], [class]')
        && !/INTERN|aliasPrivat|AndererPlan|GeheimerOrdner|Versteckte|Verborgen|Hinweis|NurImVolltext|example\.org| data-/.test(file));
    }
    const savedWidth = id('panel-left').style.width;
    id('panel-left').style.width = '322px';
    change('search','aliasPrivat','input');
    change('focus-mode','both');
    const snapshot = await asText('btn-export-html');
    click('clear-search');
    id('panel-left').style.width = savedWidth;
    check('Interaktive Ausgabe ohne fremde Datei- und Ordnernamen',
      !/AndererPlan|GeheimerOrdner/.test(snapshot) && snapshot.includes('NurImVolltext'));
    const reader = document.createElement('iframe');
    const opened = new Promise(resolve => { reader.onload = resolve; });
    reader.srcdoc = snapshot;
    document.body.append(reader);
    await opened;
    const inside = reader.contentDocument;
    check('Interaktive Kopie mit denselben Bedienelementen links',sideControls(inside));
    check('Interaktives HTML öffnet sich mit derselben Quelle und Ansicht',
      reader.contentWindow.eval('state.rawText') === privatePlan && inside.querySelector('#svg-wrap svg [data-key="aliasPrivat"]')
      && !inside.querySelector('[data-key="Verborgen"]') && !inside.getElementById('chk-notes').checked
      && inside.getElementById('panel-left').style.width === '322px'
      && inside.getElementById('layout').value === 'compact' && inside.getElementById('slack-limit').value === '6');
    check('Auswahl und Ketten im interaktiven HTML',inside.querySelector('[data-key="aliasPrivat"].selected')
      && inside.getElementById('focus-mode').value === 'both');
    const activeExport = inside.getElementById('btn-export-html');
    const oneHTML = doc => {
      const buttons = [...doc.querySelectorAll('#share [data-export]')];
      return buttons.filter(el => el.textContent.includes('HTML')).length === 1 &&
        buttons[0].id === 'btn-export-html' && buttons[0].textContent.includes('Bedienung') &&
        buttons[0].getClientRects().length > 0 && !doc.getElementById('btn-export-clean-html');
    };
    check('App und Kopie bieten HTML ausschließlich mit Bedienung an',oneHTML(document) && oneHTML(inside));
    inside.getElementById('btn-export-pdf').click();
    const copyPrint = inside.getElementById('print-frame').contentDocument;
    check('Druck aus der interaktiven Kopie behält eingeklappte Abschnitte und Auswahl',
      !!copyPrint.querySelector('.print-page') && !copyPrint.body.textContent.includes('Verborgen') &&
      copyPrint.body.textContent.includes('Sichtbar') && !/aliasPrivat|NurImVolltext|example\.org/.test(copyPrint.body.outerHTML) &&
      !!copyPrint.querySelector('#print-chart [stroke-dasharray="6px, 2px"]'));
    inside.getElementById('print-close').click();
    inside.getElementById('btn-zoom-100').click();
    inside.getElementById('chk-notes').click();
    inside.getElementById('chk-chronological').click();
    inside.getElementById('chk-timed').click();
    let another;
    reader.contentWindow.dl = blob => { another = blob; };
    activeExport.click();
    check('HTML mit Bedienung lässt sich auch aus einer interaktiven Kopie exportieren',!!another);
    if (another) {
      const again = document.createElement('iframe');
      const ready = new Promise(resolve => { again.onload = resolve; });
      again.srcdoc = await another.text();
      document.body.append(again);
      await ready;
      const doc = again.contentDocument;
      check('Erneuter HTML-Export behält die chronologische Anzeige und alle Terminpfeile',
        doc.getElementById('chk-chronological').checked && doc.getElementById('chk-timed').checked);
      check('Auch der erneute HTML-Export kennt nur die interaktive Ausgabe',oneHTML(doc));
      check('Zweite Kopie bewahrt den geänderten Zoom, die Notizen und die Originalquelle',
        again.contentWindow.eval('state.ppd === 14 && !currentFileHandle && !dirHandle') &&
        again.contentWindow.eval('state.rawText') === privatePlan && doc.getElementById('chk-notes').checked &&
        !/AndererPlan|GeheimerOrdner/.test(again.srcdoc));
      const beforeZoom = again.contentWindow.eval('state.ppd');
      doc.getElementById('btn-zoom-in').click();
      check('Bedienung der erneut geöffneten Kopie funktioniert',again.contentWindow.eval('state.ppd') > beforeZoom &&
        doc.getElementById('search').getClientRects().length && doc.getElementById('btn-export-html').getClientRects().length &&
        !doc.getElementById('btn-open').getClientRects().length);
      again.remove();
    }
    reader.remove();
    click('chk-notes');
    const clean = await asText('btn-export-svg');
    check('Notizvorschau enthält nur den sichtbaren Ausschnitt',
      clean.includes('Hinweis') && !clean.includes('NurImVolltext'));
    const png = new Promise((resolve,reject) => {
      const timer = setTimeout(() => reject(new Error('PNG-Export abgebrochen')), 10000);
      dl = blob => { clearTimeout(timer); resolve(blob); };
      click('btn-export-png');
    });
    const bitmap = await createImageBitmap(await png);
    check('PNG vierfach gerendert',bitmap.width === Math.floor((+main().getAttribute('width') + 2)*4) && bitmap.height > 100);
    bitmap.close();
    dl = originalDl;
    id('file-select').lastElementChild.remove();
    id('file-hint').textContent = '';
    change('layout', 'standard');
    change('slack-limit', '3');
    click('btn-expand-all');
    processInput(demo);
    click('btn-zoom-100');
    const beforePrint = { chart:main(), start:+state.wStart, end:+state.wEnd, zoom:state.ppd };
    click('btn-export-pdf');
    const pages = () => [...id('print-frame').contentDocument.querySelectorAll('.print-page')];
    await new Promise(resolve => setTimeout(resolve, 0));
    check('Automatische A4-Vorschau mit wiederholtem Kopf, Beschriftungen und Seitenzahlen',
      id('print-preview').open && pages().length > 1 && pages().every((page, i) =>
        page.querySelectorAll('use').length >= 4 && [...page.querySelectorAll('use')].every(el => el.getBBox().width > 0)
        && page.textContent.includes((i + 1) + ' / ' + pages().length)));
    check('Zeitachse pro Druckseite', pages().every(page => page.querySelector('.print-axis text')?.textContent === '2026'));
    check('Übersicht zeigt 90 Tage und 37 Vorgänge auf zwei A4-Seiten mit 8 pt',
      pages().length === 2 && printPlan.ppd < beforePrint.zoom && printPlan.blocks.length === 37 &&
      pages().every(page => page.textContent.includes('2026-05-06 – 2026-08-03')) &&
      id('print-status').textContent.includes('8 pt'));
    check('Umbruch der Übersicht vor Reference forms',
      printLayout(printPlan,8,true,undefined,true)?.rows[0][1] === 508);
    check('Alle Papiergrößen und Druckprofile sind auswählbar',
      [...id('print-paper')?.options || []].map(o => o.value).join() === 'A4,A3,A2,A1,A0' &&
      [...id('print-profile')?.options || []].map(o => o.textContent).join() === 'Übersicht,Wochenplanung,Detailplanung,Wandplan');
    if (id('print-profile')) {
      change('print-paper','A3');
      check('Derselbe Zeitraum auf A3 quer auf einer Seite', pages().length === 1 &&
        pages()[0].textContent.includes('2026-05-06 – 2026-08-03') && printPlan.blocks.length === 37 &&
        id('print-status').textContent.includes('A3') && printPlan.minFont * printSession.layout.scale * .75 >= 8);
      for (const paper of ['A2','A1','A0']) {
        change('print-paper',paper);
        const {layout} = printSession;
        const ratio = printPlan.height * layout.scale / (layout.paper.height - layout.top - layout.bottom);
        check(paper+' vergrößert die Schrift bis zur nutzbaren Höhe', pages().length === 1 && ratio > .94 && ratio <= 1.00001);
      }
      change('print-profile','week');
      check('Wochenplanung hält Kalenderwochen bei mindestens 9 pt lesbar', id('print-min').value === '9' &&
        id('print-paper').value === 'A4' && printPlan.axis.bands.includes('kw') && printPlan.ppd >= 10);
      const { columns } = printSession.layout;
      check('Wochenplanung trennt an einem Montag, wenn dafür keine weitere Seite nötig ist',
        columns.length === 2 && addDays(printPlan.start, Math.round((columns[1][0] - printPlan.labelW) / printPlan.ppd)).getDay() === 1);
      change('print-profile','detail');
      check('Detailplanung zeigt Tage und Wochentage auf A3', printPlan.axis.showDOW &&
        id('print-paper').value === 'A3' && printPlan.ppd >= 30 && pages().length > 1);
      change('print-profile','wall');
      check('Wandplan auf A1 mit großer Schrift', id('print-min').value === '14' &&
        id('print-paper').value === 'A1' && pages().length === 1);
      change('print-profile','overview');
      change('print-mode','original');
      check('Ursprünglicher Maßstab für die manuelle Aufteilung', printPlan.ppd === beforePrint.zoom && pages().length === 4);
    }
    const boundaries = printSession.layout.columns.slice(1).map(([x]) => x);
    check('Kein angeschnittener Balkentext am Seitenumbruch',
      boundaries.length && ![...printPlan.svg.querySelectorAll('text')].some(text => {
        if (+text.getAttribute('y') < printPlan.hdrH) return false;
        const box = text.getBBox();
        return boundaries.some(x => box.x < x && box.x + box.width > x);
      }));
    check('Meilensteinbeschriftungen bleiben bei ihrer Raute',
      printPlan.labels.some(l => l.label === 'QA gate' && l.el.textContent && !boundaries.some(x => l.anchor<x && l.x>=x)));
    change('print-mode','auto');
    const preview = id('print-frame').contentDocument;
    const thumbs = () => [...preview.querySelectorAll('.print-thumbs button')];
    check('Alle Seiten als anwählbare Miniaturen', thumbs().length === 2 &&
      thumbs().every(button => button.querySelector('use')?.getBBox().width > 0) &&
      thumbs()[0].getAttribute('aria-current') === 'page');
    check('Titel, Stand und Seitenzahl stehen in getrennten Kopf- und Fußzeilen',
      pages().every((page,i) => page.querySelector('.print-head')?.textContent.includes('Auth Refactor Sprint') &&
        page.querySelector('.print-foot')?.textContent.includes('Stand ' + dateLabel(new Date())) &&
        page.querySelector('.print-foot')?.textContent.includes((i+1)+' / 2')));
    if (id('print-zoom') && thumbs().length === 2) {
      const startWidth = pages()[0].getBoundingClientRect().width;
      const shape = pages().map(page => page.outerHTML).join();
      thumbs()[1].click();
      change('print-zoom','150');
      check('Seite zwei bleibt beim Vergrößern aktiv, alle Druckseiten bleiben unverändert',
        id('print-page').value === '2' && thumbs()[1].getAttribute('aria-current') === 'page' &&
        pages()[1].getBoundingClientRect().width > startWidth && id('print-next').disabled &&
        pages().map(page => page.outerHTML).join() === shape);
      click('print-prev');
      click('print-zoom-in');
      click('print-zoom-out');
      check('Vor, zurück und Zoomtasten', id('print-page').value === '1' && id('print-prev').disabled &&
        id('print-zoom').value === '150' && !id('print-next').disabled);
      click('print-next');
      change('print-page','1');
      change('print-zoom','width');
      click('print-thumbs-toggle');
      check('Seitenwahl und freie Breite ohne Miniaturen', id('print-page').value === '1' &&
        !thumbs()[0].getClientRects().length && pages()[0].getBoundingClientRect().width < id('print-frame').clientWidth);
      click('print-thumbs-toggle');
      change('print-zoom','fit');
      let printCalls = 0;
      const printWindow = id('print-frame').contentWindow;
      const nativePrint = printWindow.print;
      printWindow.print = () => printCalls++;
      click('print-now');
      preview.dispatchEvent(new KeyboardEvent('keydown',{key:'p',ctrlKey:true,cancelable:true,bubbles:true}));
      printWindow.print = nativePrint;
      check('Drucken und Strg+P erreichen beide das Druckdokument',printCalls === 2);
      change('print-version','Entwurf <V5> & intern','input');
      change('print-title','Vertraulicher Vorentwurf','input');
      change('print-date','2026-04-21');
      check('Version und Datum auf jeder Seite als Text', pages().every(page =>
        page.querySelector('.print-foot').textContent.includes('Entwurf <V5> & intern') &&
        page.querySelector('.print-foot').textContent.includes('21.04.2026') && !page.querySelector('v5')));
      change('print-min','14');
      change('print-version','W'.repeat(80),'input');
      check('Eine lange Planversion verdrängt weder Stand noch Seitenzahl',
        pages().length > 1 && pages().every(page => {
          const revision = page.querySelector('.print-revision');
          return revision.textContent.startsWith('Version W') && revision.textContent.endsWith('Stand 21.04.2026') &&
            revision.getBBox().x + revision.getBBox().width < revision.nextElementSibling.getBBox().x;
        }));
      change('print-version','Entwurf <V5> & intern','input');
      change('print-min','8');
      const upload = async file => {
        const files = new DataTransfer();
        files.items.add(file);
        id('print-logo').files = files.files;
        id('print-logo').dispatchEvent(new Event('change',{bubbles:true}));
        for (let n=0; n<100 && id('print-now').disabled; n++) await new Promise(resolve => setTimeout(resolve,10));
      };
      await upload(new File(['<svg/>'],'falsch.png',{type:'image/png'}));
      check('Ungültiges Logo wird erklärt, Plan bleibt druckbar',
        id('print-logo-status').textContent.includes('PNG') && !id('print-now').disabled && !preview.querySelector('image'));
      await upload(new File([new Uint8Array(4 * 1024 * 1024 + 1)],'zu-gross.jpg',{type:'image/jpeg'}));
      check('Zu großes Logo wird vor dem Dekodieren abgelehnt',
        id('print-logo-status').textContent.includes('4 MB') && !id('print-now').disabled);
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 480;
      canvas.getContext('2d').fillRect(0,0,1200,480);
      for (const type of ['image/png','image/jpeg']) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve,type));
        await upload(new File([blob],'privater-dateiname',{type}));
        check('Lokales Logo '+type+' nur als neu kodierte Bildpunkte',
          preview.querySelectorAll('image').length === 1 && pages().every(page => page.querySelector('use[href="#print-logo-image"]')) &&
          preview.querySelector('image').getAttribute('href').startsWith('data:image/png;base64,') &&
          !preview.body.outerHTML.includes('privater-dateiname') && !id('print-now').disabled);
      }
      const withLogo = preview.querySelector('image')?.getAttribute('href');
      let copy;
      try {
        dl = blob => { copy = blob; };
        exportHTML();
        const html = await copy.text();
        check('Lokale Planversion und Logo bleiben aus der HTML-Kopie und dem Quelltext heraus',
          withLogo && !html.includes(withLogo) && !html.includes('Entwurf <V5>') && state.rawText === demo);
      } finally { dl = originalDl; }
      click('print-logo-remove');
      check('Logoentfernung gilt für alle Seiten', !preview.querySelector('image, use[href="#print-logo-image"]'));
      click('print-numbers');
      click('print-period');
      change('print-title','','input');
      change('print-date','');
      change('print-version','','input');
      check('Kopf und Fuß lassen sich vollständig abschalten',
        !preview.querySelector('.print-head,.print-foot') && printSession.layout.top === 0 && printSession.layout.bottom === 0);
      click('print-numbers');
      click('print-period');
    }
    change('print-mode', 'single');
    change('print-title', 'Titel <Probe>', 'input');
    click('print-numbers');
    check('Eine A4-Seite mit eigenem Titel ohne Seitennummern', pages().length === 1
      && pages()[0].textContent.includes('Titel <Probe>') && !pages()[0].textContent.includes('1 / 1'));
    check('Eine Seite weist auf kleine Schrift hin', id('print-min').disabled &&
      !id('print-hint')?.hidden && id('print-hint')?.textContent.includes('klein'));
    click('print-close');
    check('Zurück aus der Vorschau ohne Änderung von Projekt, Zoom, Fenster oder Grafik',
      !id('print-preview').open && state.rawText === demo && main() === beforePrint.chart &&
      +state.wStart === beforePrint.start && +state.wEnd === beforePrint.end && state.ppd === beforePrint.zoom);
    await new Promise(resolve => setTimeout(resolve,0));
    check('Drucktitel und Planversion hinterlassen keine Einträge im Textmesscache',
      ![..._measureCache.keys()].some(key => /Vertraulicher Vorentwurf|Entwurf <V5>/.test(key)));
    if (id('print-profile')) {
      change('search','QA sweep','input');
      change('focus-mode','both');
      const selected = main().querySelector('[data-key].selected .bar-shape');
      const stroke = selected && getComputedStyle(selected).stroke;
      click('btn-export-pdf');
      check('Keine Dokumentangaben aus der letzten Vorschau', id('print-version')?.value === '' &&
        id('print-date')?.value === dateToISO(new Date()) && id('print-numbers').checked &&
        id('print-mode').value === 'auto' && !pages()[0].textContent.includes('Entwurf'));
      const titleOnOpen = id('print-title').value;
      change('layout','presentation');
      processInput('title Andere Datei\n[Neu geladen] starts 2027-01-01 and lasts 1 day');
      change('print-profile','detail');
      check('Neuzeichnen in der Vorschau behält Auswahl, Schrift und Zeitraum beim Neuladen',
        stroke && printPlan.fontSize === 12 && printPlan.svg.querySelector('[stroke="'+stroke+'"]') &&
        !printPlan.svg.textContent.includes('Neu geladen') && printPlan.svg.textContent.includes('QA sweep') &&
        pages().every(p => p.textContent.includes(titleOnOpen)) && id('print-title').value === titleOnOpen);
      preview.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',cancelable:true,bubbles:true}));
      check('Escape schließt auch bei Fokus in der Vorschau',!id('print-preview').open);
      if (id('print-preview').open) click('print-close');
      clearSelection();
      change('layout','standard');
      change('focus-mode','none');
    }
    processInput('[Früh] happens 2026-03-01\n[Später] starts 2026-03-05 and lasts 2 days');
    state.ppd = 25;
    click('chk-milestones');
    click('btn-export-pdf');
    const dayX = Math.round(+main().querySelector('[data-key="Später"] .bar-shape').getAttribute('x') + 12.5);
    const fifthAtStart = axis => [...axis.querySelectorAll('text')].some(t =>
      t.textContent === 'T5' && +t.getAttribute('x') === dayX);
    check('Ohne expliziten Projektstart stimmt T5 in Grafik und Druck trotz verborgenem Meilenstein überein',
      !main().querySelector('[data-key="Früh"]') && fifthAtStart(main().querySelector('[data-sticky="header"]'))
      && fifthAtStart(pages()[0].querySelector('.print-axis')));
    click('print-close');
    click('chk-milestones');
    processInput('Project starts 2026-03-01\n[Lang] requires 31 days\n[Startpunkt] happens 2026-03-03');
    state.windowMode = 'manual';
    state.wStart = parseDate('2026-03-03');
    state.wEnd = parseDate('2026-03-10');
    state.ppd = .2;
    render();
    click('btn-export-pdf');
    check('Die automatische Übersicht beschriftet die Tage im kurzen Fenster auch bei minimalem Bildschirmzoom',
      printPlan.days === 7 && printPlan.ppd >= 20 && state.ppd === .2 &&
      pages()[0].querySelectorAll('.print-axis text').length >= 7 && pages()[0].textContent.includes('2026-03-03 – 2026-03-09'));
    check('Ein Meilenstein am ersten Tag behält seine Beschriftung an der Raute',
      printPlan.labels.some(({el,label}) => label === 'Startpunkt' && el.textContent === label));
    click('print-close');
    const RealDate = window.Date;
    let simulatedDay = 4;
    try {
      window.Date = class extends RealDate {
        constructor(...args) { super(...(args.length ? args : [2026,2,simulatedDay,12])); }
      };
      render();
      click('btn-export-pdf');
      simulatedDay++;
      change('print-profile','detail');
      const line = printPlan.svg.querySelector('line[stroke-dasharray="4,3"]');
      check('Ein Tageswechsel verschiebt die Heute-Linie im festgehaltenen Druckplan nicht',
        line && +line.getAttribute('x1') === printPlan.labelW + printPlan.ppd && id('print-date').value === '2026-03-04');
    } finally { window.Date = RealDate; click('print-close'); }
    state.windowMode = 'auto';
    processInput('Project starts 2026-03-01\n-- Erstes Jahr --\n[Auftakt] happens 2026-03-01\n[Jahr] requires 365 days');
    state.windowMode = 'manual';
    state.wStart = parseDate('2026-03-01');
    state.wEnd = parseDate('2027-03-01');
    state.ppd = 14;
    render();
    click('btn-export-pdf');
    change('print-profile','week');
    check('Ohne Außenbeschriftung am Ende bleiben es genau 365 Tage',
      printPlan.days === 365 && pages().at(-1).querySelector('.print-head').textContent.endsWith('2027-02-28'));
    const columnRef = pages()[1]?.querySelector('svg[x="0"]:not([y="0"]) use')?.getAttribute('href');
    const rowNames = columnRef && preview.querySelector(columnRef);
    check('Wiederholte Aufgabenspalten zeigen Namen und Abschnitte ohne Reste der ersten Raute',
      rowNames?.textContent.includes('Auftakt') && rowNames.textContent.includes('Erstes Jahr') && !rowNames.querySelector('polygon'));
    click('print-close');
    state.windowMode = 'auto';
    const longPlan = ['Project starts 2026-03-01','-- Mehrere Seiten --',
      ...Array.from({length:120},(_,i) => '[Zeile ' + (i+1) + '] requires 365 days')].join('\n');
    processInput(longPlan);
    state.ppd = 100;
    state.fitMode = false;
    render();
    click('btn-export-pdf');
    check('Großer Plan bei hohem Bildschirmzoom bleibt in der Übersicht mehrseitig lesbar',
      pages().length > 2 && pages().length < 10 && printPlan.blocks.length === 120 && printPlan.ppd < 5);
    change('print-mode','original');
    check('Mehr als 80 Seiten sperren die Ausgabe ohne leere Druckseiten',
      id('print-now').disabled && !pages().length && id('print-status').textContent.includes('80'));
    change('print-mode','auto');
    check('Eine mögliche Aufteilung gibt Navigation und Ausgabe wieder frei',
      !id('print-now').disabled && !id('print-next').disabled && !id('print-page').disabled);
    const painted = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    change('print-zoom','25');
    thumbs().at(-1).click();
    await painted();
    check('Die letzte Miniatur bleibt bei 25 Prozent nach dem Scrollereignis ausgewählt',
      +id('print-page').value === pages().length && thumbs().at(-1).getAttribute('aria-current') === 'page');
    change('print-page','1');
    await painted();
    thumbs().at(-2).click();
    await painted();
    check('Auch die vorletzte Seite bleibt bei 25 Prozent auswählbar',
      +id('print-page').value === pages().length-1 && thumbs().at(-2).getAttribute('aria-current') === 'page');
    change('print-zoom','125');
    await painted();
    check('Vorschauzoom hält die ausgewählte Seite nach dem Scrollen', +id('print-page').value === pages().length-1);
    const scroll = preview.querySelector('.print-pages');
    scroll.scrollTop = scroll.scrollHeight;
    scroll.dispatchEvent(new Event('scroll'));
    check('Scrollen zur letzten Seite aktualisiert Auswahlliste und Miniatur', +id('print-page').value === pages().length &&
      thumbs().at(-1).getAttribute('aria-current') === 'page' && id('print-next').disabled);
    preview.dispatchEvent(new KeyboardEvent('keydown',{key:'PageUp',cancelable:true,bubbles:true}));
    check('Bild auf navigiert im Druckdokument', +id('print-page').value === pages().length-1);
    let finishLogo;
    const oldDecoder = decodePrintLogo;
    try {
      decodePrintLogo = () => new Promise(resolve => { finishLogo = resolve; });
      const loading = changePrintLogo(new File(['bild'],'neu.png'));
      check('Während des Bildwechsels ist Drucken gesperrt',id('print-now').disabled);
      click('print-close');
      click('btn-export-pdf');
      finishLogo({ url:'data:image/png;base64,AAAA', width:20 });
      await loading;
      check('Verspätet geladenes Logo gelangt nicht in eine neue Vorschau',
        !printSession.logo && !preview.querySelector('image') && !id('print-now').disabled);
    } finally { decodePrintLogo = oldDecoder; }
    click('print-close');
    // Ab jetzt den tatsächlichen Poll-Callback gezielt aufrufen, damit keine
    // Uhrzeit zwischen die einzelnen Testschritte geraten kann.
    stopAutoReload();
    const tracked = {kind:'file',name:'lokal.puml',getFile:async () => new File([demo],'lokal.puml'),
      requestPermission:async () => 'granted'};
    await openSingle(tracked);
    check('Einzeldatei mit Lesezugriff',!id('btn-reload').disabled && id('file-status').textContent.includes('Auto-Reload aktiv'));
    await openSingle({kind:'file',name:'fehlt.puml',getFile:async () => { throw new Error('Zugriff beendet'); }});
    check('Fehlgeschlagener Dateizugriff verwechselt keine Quellen', currentFileHandle === tracked &&
      state.rawText === demo && id('btn-export-svg').disabled && lastModified !== null);
    await loadCurrentFile();
    check('Wiederholtes Laden schaltet die Ausgabe frei',!id('btn-export-svg').disabled);
    const updated = demo.replace('Auth Refactor Sprint','Neue Version');
    const updatedFile = new File([updated],'lokal.puml',{lastModified:lastModified+1});
    tracked.getFile = async () => ({lastModified:updatedFile.lastModified,text:async () => { throw new Error('belegt'); }});
    await pollCurrentFile();
    tracked.getFile = async () => updatedFile;
    await pollCurrentFile();
    check('Auto-Reload wiederholt abgebrochenen Lesevorgang',state.rawText === updated);
    let finish;
    const delayed = new Promise(resolve => { finish = resolve; });
    tracked.getFile = () => delayed;
    const polling = pollCurrentFile();
    await openSingle(null, new File([demo], 'offline.puml'));
    finish(new File([updated],'lokal.puml',{lastModified:lastModified+2}));
    await polling;
    check('Späte Rückgabe überschreibt den Dateiwechsel nicht',state.rawText === demo);
    check('Einzeldatei als Momentaufnahme',id('btn-reload').disabled && id('file-status').textContent.includes('Momentaufnahme'));
    change('search','QA sweep','input');
    change('focus-mode','predecessors');
    click('present');
    check('Fokus in der Präsentation sichtbar',main().querySelector('[data-key="qa"].selected'));
    click('end-present');
    check('Präsentation erhält die Suche',id('search').value === 'QA sweep' &&
      id('focus-mode').value === 'predecessors' && main().querySelector('[data-key="bugs"].muted'));
    click('clear-search');
    click('btn-collapse-all');
    change('date-to','2026-07-01');
    click('present');
    loadSnapshot('neuer-plan.puml','Project starts 2028-04-04\n-- Discovery --\n[Plan B] requires 4 days');
    if (presentation) click('end-present');
    check('Dateiwechsel in Präsentation übernimmt kein fremdes Zeitfenster', main().querySelector('[data-key="Plan B"]'));
    loadSnapshot('geteilt.puml',['Project starts 2028-04-04','-- Oben --','[Hauptaufgabe] as [h] requires 2 days',
      '-- Unten --','[Detail] starts 2028-04-10 and requires 1 day','[Detail] displays on same row as [Hauptaufgabe]'].join('\n'));
    click('btn-collapse-all');
    change('search','Detail','input');
    check('Suche findet über den Anzeigenamen verbundene geteilte Zeilen',main().querySelector('[data-key="Detail"].selected')
      && main().querySelector('[data-row="h"].selected'));
    click('clear-search');
    processInput(state.rawText+'\n[Detail] links to [[https://example.org/detail]]');
    change('search','Detail','input');
    check('Eigener Link in geteilter Zeile markiert nur das passende Teilstück',
      main().querySelector('[data-row="Detail"].selected') && !main().querySelector('[data-row="h"].selected'));
    click('clear-search');
    loadSnapshot('relativ.puml','Project starts 1900-01-01\n[Start] requires 2 days');
    change('date-to','1900-02-01');
    check('Generische Achse toleriert automatischen Vorlauf ins Vorjahr',
      id('date-from').value === '1899-12-25' && id('date-to').value === '1900-02-01' &&
      state.windowMode === 'manual' && main().querySelector('[data-key="Start"]'));
    const transfer = new DataTransfer();
    transfer.items.add(new File(['Project starts 2026-04-04\n[Drop] requires 4 days'], 'drop.puml'));
    document.dispatchEvent(new DragEvent('drop',{dataTransfer:transfer, bubbles:true,cancelable:true}));
    for (let i=0; i<100 && !main().querySelector('[data-key="Drop"]'); i++)
      await new Promise(resolve => setTimeout(resolve,20));
    check('Datei ablegen',main().querySelector('[data-key="Drop"]'));
    const stored = [lsGet,lsSet,idbGet,idbSet];
    try {
      lsGet = () => null;
      lsSet = () => {};
      idbGet = idbSet = async () => { throw new Error('Speicher blockiert'); };
      tracked.getFile = async () => updatedFile;
      await openSingle(tracked);
      click('btn-demo');
      click('btn-recent');
      for (let i=0; i<100 && state.rawText !== updated; i++) await new Promise(resolve => setTimeout(resolve,10));
      check('Zuletzt auch bei gesperrtem Speicher',state.rawText === updated && currentFileHandle === tracked);
    } finally { [lsGet,lsSet,idbGet,idbSet] = stored; }
    click('btn-demo');
    await checkEdits();
    async function checkEdits() {
      // Editieren im selben DOM wie Lesen, Präsentieren und Drucken.
      const original = '\uFEFF@startgantt\r\nProject starts 2026-03-26\r\n' +
        '[Vorlage] as [a] starts D+3 and requires 4 days\r\n[B] requires 2 days\r\n' +
        "[C] starts at [B]'s end and requires 1 day\r\n[Ziel] happens at [C]'s end\r\n" +
        '[Frei] requires 2 days\r\n[a] -> [Frei]\r\n@endgantt';
      const bar = key => main().querySelector('[data-key="'+key+'"]');
      const arrow = (from,to) => main().querySelector('.dep-arrow[data-from="'+from+'"][data-to="'+to+'"]');
      const press = (el,key,extra={}) => el.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...extra}));
      const tap = (el,opts={}) => el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,...opts}));
      loadSnapshot('Beispiel',original);
      press(id('search'),'e');
      check('E im Suchfeld lässt den Plan im Lesemodus',id('edit-tools').hidden);
      sidebar.scrollTop = sidebar.scrollHeight;
      click('btn-collapse');
      settleSidebar();
      press(document.body,'e');
      settleSidebar();
      check('E holt die Bearbeitung samt Rückmeldung in die Seitenleiste',!id('panel-left').inert &&
        ['btn-edit','edit-tools','edit-hint','edit-save','edit-with-arrows'].every(name =>
          sidebar.contains(id(name)) && visibleInSidebar(name)) && planAtTop());
      if (id('panel-left').inert) click('btn-collapse');
      check('Editor passt in die schmalste Leiste',fitsNarrowSidebar());
      check('E aktiviert den Editiermodus und zeigt implizite Kanten',!id('edit-tools').hidden &&
        id('btn-edit').getAttribute('aria-pressed') === 'true' && arrow('B','C')?.dataset.kind === 'EA' &&
        arrow('a','Frei')?.dataset.kind === 'arrow' && id('edit-kind').value === 'EA' && id('chk-timed').checked);
      tap(bar('a'));
      check('Vorgänger markiert und über seinen Anzeigenamen angesagt',bar('a').classList.contains('edit-first') &&
        id('edit-hint').textContent.includes('Vorlage') && !selection.saved);
      press(document.body,'Escape');
      check('Escape bricht eine Auswahl ab',!bar('a').classList.contains('edit-first') && !id('edit-tools').hidden);
      for (const [kind,form] of [['AA','SS'],['AE','SF'],['EA','FS'],['EE','FF']]) {
        change('edit-kind',kind);
        tap(bar('a'));
        press(bar('B'),'Enter');
        const path = arrow('a','B');
        check(kind+' über Klick und Tastatur erzeugt',path?.dataset.form === form && path?.dataset.kind === kind &&
          path?.getAttribute('aria-label')?.includes('Vorlage') && path?.getAttribute('tabindex') === '0' &&
          !id('edit-undo').disabled && !id('edit-changes').hidden);
        const bound = state.rawText;
        tap(path);
        check('Lösen von '+kind+' benötigt Bestätigung',!id('edit-remove').hidden && state.rawText === bound);
        click('edit-cancel');
        check('Abbrechen erhält '+kind,state.rawText === bound && id('edit-remove').hidden);
        const before = bar('B').dataset.start;
        press(path,'Enter');
        click('edit-remove');
        check('Lösen von '+kind+' erhält Termine',!arrow('a','B') && bar('B').dataset.start === before);
        click('edit-undo');
        press(document.body,'z',{ctrlKey:true});
        check('Rückgängig bis zum Original nach '+kind,state.rawText === original && id('edit-undo').disabled);
      }
      sidebar.scrollTop = sidebar.scrollHeight;
      click('btn-collapse');
      settleSidebar();
      tap(arrow('a','Frei'));
      settleSidebar();
      check('Löschen eines Pfeils zeigt die Bestätigung links neben dem Plan',
        !sidebar.inert && visibleInSidebar('edit-remove') && visibleInSidebar('edit-cancel') && planAtTop());
      click('edit-remove');
      check('Gestrichelten Pfeil entfernen', !arrow('a','Frei') && !state.rawText.includes('->'));
      click('edit-undo');
      change('edit-kind','EA');
      tap(bar('a')); tap(bar('B'));
      const beforeMove = state.rawText;
      check('Zeichenpfeile werden beim Ziehen standardmäßig berücksichtigt',id('edit-with-arrows').checked);
      press(bar('a'),'ArrowRight');
      check('Auch der lediglich per Pfeil verbundene Vorgang folgt',bar('Frei').dataset.start === '2026-03-27');
      const diff = id('edit-diff').textContent;
      check('Quellvergleich markiert nur geänderte Zeilen',diff.includes('[Vorlage]') &&
        diff.includes('[Frei]') && !diff.includes('[Ziel]') && !diff.includes('[C] starts'));
      click('edit-undo');
      click('edit-with-arrows');
      bar('a').focus();
      press(bar('a'),'ArrowRight');
      const draft = state.rawText;
      check('Pfeiltaste nimmt den gesamten Zweig mit und hält den Tastaturfokus',
        bar('Ziel').dataset.ms === '2026-04-06' && bar('Frei').dataset.start === '2026-03-26' &&
        document.activeElement?.dataset.key === 'a');
      const currentEdges = main().querySelectorAll('.dep-arrow').length;
      click('btn-export-pdf');
      change('print-profile','detail');
      press(id('print-version'),'z',{ctrlKey:true});
      check('Druckvorschau enthält alle sichtbaren Beziehungen des Entwurfs ohne Bedienflächen',
        editDirty() && state.rawText === draft && printPlan.svg.querySelectorAll('path').length === currentEdges &&
        !printPlan.svg.querySelector('[data-kind],[tabindex],[opacity="0"]'));
      press(id('print-version'),'Escape');
      check('Escape in der Vorschau erhält die ungespeicherte Änderung',
        !id('print-preview').open && editDirty() && state.rawText === draft && !id('edit-undo').disabled);
      press(bar('a'),'ArrowLeft');
      check('Pfeiltaste zurück',state.rawText === beforeMove);
      press(bar('a'),'ArrowRight');
      click('btn-demo');
      await openSingle(null,new File(['[Andere] requires 1 day'],'andere.puml'));
      sidebar.scrollTop = sidebar.scrollHeight;
      press(document.body,'e');
      check('Entwurf vor Dateiwechsel und unbeabsichtigtem Beenden geschützt',
        state.rawText === draft && visibleInSidebar('edit-confirm-discard'));
      click('edit-cancel');
      const oldDownload = dl;
      let copyName, copyBlob;
      dl = (blob,file) => { copyName = file; copyBlob = blob; };
      check('Speichern nach Klick auf Pfeilziele lädt die Projektkopie statt der Browserseite',
        !press(id('edit-with-arrows'),'s',{metaKey:true}) && copyName?.endsWith('.puml'));
      check('Textfelder behalten ihre eigenen Shortcuts im Editiermodus',
        press(id('search'),'z',{ctrlKey:true}) && press(id('search'),'s',{metaKey:true}) && state.rawText===draft);
      click('edit-copy');
      dl = oldDownload;
      check('Momentaufnahme als .puml-Kopie mit unverändertem UTF-8-BOM',copyName.endsWith('.puml') &&
        new TextDecoder('utf-8',{ignoreBOM:true}).decode(await copyBlob.arrayBuffer()) === draft);
      if (!id('edit-tools').hidden) {
        click('edit-discard');
        click('edit-confirm-discard');
      }
      loadSnapshot('Beispiel',original);
      tap(bar('a'),{shiftKey:true});
      tap(bar('B'),{shiftKey:true});
      check('Umschalt-Klicks starten eine Verknüpfung aus der Leseansicht',
        !id('edit-tools').hidden && !!arrow('a','B'));
      click('edit-discard');
      click('edit-confirm-discard');
      check('Verwerfen kehrt zur unveränderten Leseansicht zurück',id('edit-tools').hidden && state.rawText === original);
      let disk = original, mode = 'denied', writes = 0, closed = 0, aborted = 0, duringWrite = false;
      const writable = {kind:'file',name:'test.puml',
        getFile:async () => new File([disk],'test.puml',{lastModified:1}),
        requestPermission:async opts => opts.mode === 'readwrite' ? mode : 'granted',
        createWritable:async () => {
          let staged;
          return {write:async data => { writes++; staged = data; if (duringWrite) disk += "\r\n' extern"; },
            close:async () => { closed++; disk = staged; },abort:async () => { aborted++; }};
        }};
      await openSingle(writable);
      click('btn-edit');
      press(bar('a'),'ArrowRight');
      const toSave = state.rawText;
      await pollCurrentFile();
      check('Auto-Reload bleibt bei vorhandenem Entwurf aus und es gibt keinen automatischen Schreibzugriff',
        state.rawText === toSave && !writes && disk === original && id('file-status').textContent.includes('pausiert'));
      await saveEdit();
      check('Verweigerte Freigabe lässt den Entwurf intakt',!writes && state.rawText === toSave && !id('edit-save').disabled);
      mode = 'granted';
      disk = original.replace('[Frei]','[Extern]');
      await saveEdit();
      check('Auch bei gleichem Zeitstempel keine externe Änderung überschreiben',!writes && state.rawText === toSave &&
        id('edit-hint').textContent.includes('geändert'));
      click('edit-discard'); click('edit-confirm-discard');
      for (let i=0; i<100 && pollSequence !== null; i++) await new Promise(resolve => setTimeout(resolve,10));
      check('Bekannter Konflikt lädt nach Verwerfen auch bei gleichem Zeitstempel den externen Stand',
        !editor && state.rawText === disk && !writes && lastModified===1);
      disk = original;
      await openSingle(writable);
      click('btn-edit');
      press(bar('a'),'ArrowRight');
      duringWrite = true;
      await saveEdit();
      check('Parallele Änderung während des Schreibens bricht vor close ab',!closed && aborted === 1 && disk.includes('extern'));
      duringWrite = false;
      disk = original;
      await saveEdit();
      check('Bewusst gespeicherte Datei ist genau der Entwurf',closed === 1 && disk === toSave &&
        disk.startsWith('\uFEFF') && id('edit-save').disabled && id('edit-undo').disabled);
      click('btn-edit');
      check('Bearbeitung beendet und Auto-Reload wieder verfügbar',id('edit-tools').hidden && !id('btn-reload').disabled);
      const unsorted = 'Project starts 2026-03-26\n-- Eins --\n[A] starts D+3 and requires 1 day\n[B] happens D+2\n-- Zwei --\n[C] requires 2 days';
      loadSnapshot('sortierung.puml',unsorted);
      const rows = () => [...main().querySelectorAll('[data-row]')].map(el => el.dataset.row).join('');
      check('Quellreihenfolge bleibt voreingestellt',rows()==='ABC');
      click('chk-chronological');
      check('Sortieren ändert nur die Darstellung im Abschnitt',rows()==='BAC' && state.rawText===unsorted);
      click('btn-export-pdf');
      change('print-profile','detail');
      const outputRows = [...printPlan.svg.querySelectorAll('text')].filter(el =>
        +el.getAttribute('x') < printPlan.labelW && /^[ABC]$/.test(el.textContent));
      check('Die Druckansicht übernimmt die chronologische Reihenfolge der Abschnitte',
        outputRows.sort((a,b) => +a.getAttribute('y') - +b.getAttribute('y')).map(el=>el.textContent).join('') === 'BAC' &&
        state.rawText===unsorted);
      click('print-close');
      click('btn-edit');
      press(bar('B'),'ArrowRight');
      press(bar('B'),'ArrowRight');
      check('Die Reihenfolge folgt neuen Terminen im Editiermodus',rows()==='ABC');
      click('edit-discard'); click('edit-confirm-discard');
      check('Verwerfen stellt auch die vorherige Sortierung her',rows()==='BAC' && state.rawText===unsorted);
      click('chk-chronological');
      const duplicateArrows = original.replace('[a] -> [Frei]',"[a] -> [Frei] /' erster '/\r\n[a] -> [Frei] /' zweiter '/");
      loadSnapshot('doppelt.puml',duplicateArrows);
      click('btn-edit');
      const matches = () => [...main().querySelectorAll('.dep-arrow[data-from="a"][data-to="Frei"]')];
      tap(matches()[1]);
      check('Die zweite gleichnamige Linie bleibt eindeutig markiert',matches().length === 2 &&
        !matches()[0].classList.contains('edit-first') && matches()[1].classList.contains('edit-first'));
      click('edit-remove');
      check('Klick auf den zweiten Pfeil respektiert die Quellzeile',
        state.rawText===duplicateArrows.replace("[a] -> [Frei] /' zweiter '/"," /' zweiter '/"));
      click('edit-undo');
      click('btn-edit');
      loadSnapshot('Beispiel',original);
      click('btn-edit');
      tap(bar('a')); tap(bar('Frei'));
      tap(arrow('a','Frei'));
      check('Verbindung mit zusätzlichem Zeichenpfeil eindeutig wählbar',!id('edit-only-arrow').hidden);
      click('edit-only-arrow');
      check('Nur den grafischen Anteil entfernen',!state.rawText.includes('->') && state.graph.nodes.get('Frei').afterTask === 'a');
      click('edit-undo');
      tap(arrow('a','Frei'));
      click('edit-remove');
      check('Termin und zusätzliche Linie gemeinsam entfernen',!state.rawText.includes('->') && !arrow('a','Frei'));
      click('edit-discard'); click('edit-confirm-discard');
      check('Verwerfen stellt auch die Pfeildarstellung wieder her',!id('chk-timed').checked);
      click('btn-edit'); tap(bar('a')); tap(bar('B'));
      check('Momentaufnahme lässt sich im Browser übernehmen',!id('edit-save').hidden && id('edit-save').textContent === 'Übernehmen');
      click('edit-save');
      click('btn-edit');
      check('Entwurf der Momentaufnahme bleibt in der normalen Ansicht sichtbar',!editor &&
        arrow('a','B') && state.rawText.includes("[B] starts at [a]'s end"));
      if (editor) { click('edit-discard'); click('edit-confirm-discard'); }
      if (id('chk-timed').checked) click('chk-timed');
      click('btn-demo'); click('btn-edit');
      change('edit-kind','EA');
      tap(bar('spike0')); tap(bar('spike10'));
      check('Anleitung aus dem Beispiel verbindet die beiden Spikes',arrow('spike0','spike10')?.dataset.kind === 'EA' &&
        state.graph.nodes.get('spike10').afterTask === 'spike0');
      const previewFile = document.createElement('iframe');
      const loaded = new Promise(resolve => { previewFile.onload = resolve; });
      let html;
      try {
        dl = blob => { html = blob; };
        click('btn-export-html');
      } finally { dl = oldDownload; }
      previewFile.srcdoc = await html.text();
      document.body.append(previewFile);
      await loaded;
      const previewDoc = previewFile.contentDocument;
      check('Exportierter Entwurf enthält die neue Bindung und die Bedienung ohne Dateizugriff',
        previewFile.contentWindow.eval('state.rawText') === state.rawText &&
        previewDoc.querySelector('#svg-wrap >svg .dep-arrow[data-from="spike0"][data-to="spike10"]') &&
        previewDoc.getElementById('btn-export-html').getClientRects().length &&
        !previewDoc.getElementById('btn-edit').getClientRects().length && editDirty());
      previewFile.remove();
      check('Rückgängig funktioniert bei Fokus auf dem Beziehungstyp',
        !press(id('edit-kind'),'z',{ctrlKey:true}) && !editDirty() && !arrow('spike0','spike10'));
      if (editDirty()) click('edit-undo');
      id('edit-with-arrows').checked = true;
      press(bar('workshop'),'ArrowRight');
      check('Abweichende Folgetermine sind im Entwurf nachvollziehbar',
        id('edit-hint').textContent.includes('20 von 23') && id('edit-effects')?.textContent.includes('Doc draft') &&
        id('edit-effects').textContent.includes('Migration script'));
      click('edit-undo');
      check('Keine alten Bewegungsdaten nach Rückgängig',!id('edit-effects')?.textContent && id('edit-changes').hidden);
      click('btn-edit');
    }
    click('btn-demo');
    processInput('Project starts 2026-01-01\n'+Array.from({length:350},(_,i) => '[Zeile '+i+'] requires 1 day').join('\n'));
    const sticky = document.querySelectorAll('.sticky-overlay *').length;
    check('Großer Plan mit reduzierten Overlays',main().querySelectorAll('[data-key]').length === 350 &&
      sticky < main().querySelectorAll('*').length);
  } catch(e) { fail.push(e.stack || String(e)); }
  return {count,fail};
}

// DevTools-Pipe ohne Netzwerkport. Auf die tatsächlichen Datei- und iframe-
// Ereignisse warten, damit der Test auch auf langsamen CI-Maschinen stabil läuft.
// Das echte FileSystemFileHandle lebt ausschließlich im privaten Speicher
// des kurzlebigen Chromium-Profils. Keine Nutzerdaten und keine Dateiauswahl.
async function storageCheck() {
  let phase = 'Verzeichnis';
  try {
    const directory = await navigator.storage.getDirectory();
    phase = 'Testdatei';
    const handle = await directory.getFileHandle('probe.puml',{create:true});
    const original = '\uFEFF@startgantt\r\nProject starts 2027-01-03\r\n[A] requires 2 days\r\n[B] requires 3 days\r\n@endgantt';
    const stream = await handle.createWritable();
    await stream.write(original);
    await stream.close();
    phase = 'Datei öffnen';
    await openSingle(handle);
    byId('btn-edit').click();
    for (const key of ['A','B']) {
      const bar = document.querySelector('#svg-wrap >svg [data-key="'+key+'"]');
      bar.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    }
    const saved = state.rawText;
    phase = 'Speichern';
    await saveEdit();
    const message = byId('edit-hint').textContent;
    const disk = await readPlanFile(await handle.getFile());
    const correct = saved !== original && !editDirty() && disk === saved &&
      disk.startsWith('\uFEFF') && disk.split('\r\n').length === 5;
    byId('btn-edit').click();
    phase = 'Wieder öffnen';
    await loadCurrentFile();
    return {correct,message,reloaded:state.graph.nodes.get('B').afterTask === 'A',
      visible:!!document.querySelector('#svg-wrap >svg .dep-arrow[data-from="A"][data-to="B"]')};
  } catch (e) { return {error:phase+' · '+String(e),phase}; }
}

async function runBrowser() {
  const file = path.join(tmp,'check.html');
  fs.writeFileSync(file,read('plantuml-renderer.html').replace(/^<link .*$/gm,''));
  const child = spawn(chrome, ['--headless','--disable-gpu','--no-first-run','--disable-background-networking',
    '--window-size=1440,960','--user-data-dir='+path.join(tmp,'chromium'),'--remote-debugging-pipe','about:blank'],
    { stdio:['ignore','ignore','pipe','pipe','pipe'] });
  const pending = new Map();
  let buffer = '', seq = 0, log = '';
  const errors = [];
  const finished = new Promise((resolve,reject) => {
    child.once('error',reject);
    // Beim exit-Ereignis können Chrome-Hilfsprozesse noch ins Profil schreiben.
    // close kommt erst, wenn auch die zugehörigen Pipes geschlossen sind.
    child.once('close',resolve);
  });
  const timer = setTimeout(() => child.kill('SIGKILL'),60000);
  child.stderr.setEncoding('utf8').on('data',s => { log = (log+s).slice(-1800); });
  child.stdio[4].setEncoding('utf8').on('data',s => {
    const packets = (buffer+s).split('\0');
    buffer = packets.pop();
    for (const packet of packets) {
      const msg = JSON.parse(packet);
      if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
      const waiter = pending.get(msg.id);
      if (!waiter) continue;
      pending.delete(msg.id);
      if (msg.error) waiter.reject(new Error(msg.error.message));
      else waiter.resolve(msg.result);
    }
  });
  function send(method,params = {},sessionId) {
    return new Promise((resolve,reject) => {
      const id = ++seq;
      pending.set(id,{resolve,reject});
      child.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
    });
  }
  async function test() {
    const {targetId} = await send('Target.createTarget',{url:'about:blank'});
    const {sessionId} = await send('Target.attachToTarget',{targetId,flatten:true});
    const call = (method,params) => send(method,params,sessionId);
    await call('Runtime.enable');
    await call('Page.enable');
    await call('Page.navigate',{url:pathToFileURL(file).href});
    async function evaluate(expression) {
      const reply = await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
      if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description || reply.exceptionDetails.text);
      return reply.result.value;
    }
    while (!await evaluate('location.protocol==="file:" && document.readyState==="complete"'))
      await new Promise(resolve => setTimeout(resolve,25));
    const shots = process.argv.includes('--screenshots') && fs.mkdtempSync(path.join(os.tmpdir(),'gantt-ui-'));
    async function screenshot(name) {
      if (!shots) return;
      const {data} = await call('Page.captureScreenshot',{format:'png'});
      fs.writeFileSync(path.join(shots,name+'.png'),Buffer.from(data,'base64'));
    }
    if (shots) console.log('Bildschirmfotos in',shots);
    await screenshot('start');
    const report = await evaluate('('+browserChecks.toString()+')('+JSON.stringify(source)+')');
    // Echte Mausereignisse prüfen insbesondere Pointer-Capture, den Klick
    // nach dem Loslassen und die Aktualisierung noch vor dem Ablegen.
    const dragText = "Project starts 2027-01-04\n-- Kern --\n[Plan] requires 4 days\n[Prototyp] starts at [Plan]'s end and requires 2 days"+
      "\n[Abgabe] happens at [Prototyp]'s end\n[Start] starts D+3 and requires 3 days\n[Plan] -> [Start]";
    await evaluate("loadSnapshot('ziehen.puml',"+JSON.stringify(dragText)+"); byId('btn-zoom-100').click(); byId('edit-with-arrows').checked=true; byId('btn-edit').click()");
    const check = (name,ok) => { report.count++; if (!ok) report.fail.push(name); };
    const position = key => evaluate(`(() => {
      const r=document.querySelector('#svg-wrap >svg [data-key="${key}"] .bar-shape').getBoundingClientRect();
      return {x:r.x+r.width/2,y:r.y+r.height/2};
    })()`);
    const mouse = (type,p,dx=0) => call('Input.dispatchMouseEvent',{
      type,x:p.x+dx,y:p.y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,
    });
    const origin = await position('Plan');
    await mouse('mousePressed',origin);
    await mouse('mouseMoved',origin,28);
    check('Mausvorschau bewegt Aufgabe, abhängigen Meilenstein und Zeichenpfeil-Ziel',
      await evaluate(`state.rawText===${JSON.stringify(dragText)} &&
        document.querySelector('#svg-wrap > svg [data-key="Plan"]').dataset.start==='2027-01-06' &&
        document.querySelector('#svg-wrap > svg [data-key="Abgabe"]').dataset.ms==='2027-01-12' &&
        document.querySelector('#svg-wrap > svg [data-key="Start"]').dataset.start==='2027-01-09'`));
    check('Während des Ziehens verändert eine Radgeste weder Maßstab noch Zieltermin',await evaluate(`(() => {
      const wrap = byId('svg-wrap'), scale = state.ppd, left = wrap.scrollLeft;
      const event = new WheelEvent('wheel',{ctrlKey:true, deltaY:-100, cancelable:true, bubbles:true});
      wrap.dispatchEvent(event);
      return event.defaultPrevented && state.ppd === scale && wrap.scrollLeft === left && editor.drag?.days === 2;
    })()`));
    await mouse('mouseReleased',origin,28);
    check('Loslassen übernimmt genau einen Schritt und beginnt keine neue Verbindung',
      await evaluate("editor.undo.length===1 && !editor.first && !editor.drag && !editor.preview && state.rawText.includes('starts 2027-01-06')"));
    const again = await position('Plan');
    await mouse('mousePressed',again);
    await mouse('mouseMoved',again,42);
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await mouse('mouseReleased',again,42);
    check('Escape während des Ziehens verwirft ausschließlich die Vorschau',
      await evaluate("editor.undo.length===1 && !editor.drag && !editor.preview && document.querySelector('#svg-wrap > svg [data-key=Plan]').dataset.start==='2027-01-06'"));
    await evaluate("byId('edit-undo').click();byId('btn-edit').click()");

    await evaluate("byId('btn-recent').hidden=true; byId('search-notes').checked=false; byId('btn-demo').click(); byId('btn-fit-page').click(); document.activeElement.blur()");
    // Über einem echten Balken darf auch die Browser-Zustellung des Rads
    // keinen anderen Bezugspunkt liefern als die feste Zeitachse.
    await evaluate("byId('btn-zoom-100').click(); byId('svg-wrap').scrollLeft=220; byId('svg-wrap').scrollTop=90");
    const barCentre = `(() => {
      const r = document.querySelector('#svg-wrap > svg [data-key="qa"] .bar-shape').getBoundingClientRect();
      return {x:r.x+r.width/2, y:r.y+r.height/2, ppd:state.ppd};
    })()`;
    const anchor = await evaluate(barCentre);
    await call('Input.dispatchMouseEvent',{type:'mouseWheel', x:anchor.x, y:anchor.y, modifiers:2, deltaY:-100, deltaX:0});
    const zoomed = await evaluate(`new Promise(resolve => {
      let frames = 0;
      function measure() {
        if (state.ppd !== 14 || ++frames > 60) resolve(${barCentre});
        else requestAnimationFrame(measure);
      }
      requestAnimationFrame(measure);
    })`);
    report.count++;
    if (zoomed.ppd <= anchor.ppd || Math.abs(zoomed.x-anchor.x)>1 || Math.abs(zoomed.y-anchor.y)>1)
      report.fail.push('Strg und Mausrad verschieben den Balken unter der Maus '+JSON.stringify({anchor,zoomed}));
    await evaluate("byId('svg-wrap').scrollTop=0; byId('btn-fit-page').click()");
    await screenshot('demo');
    if (shots) {
      await evaluate("byId('toggle-summary').click(); byId('search').value='QA sweep'; searchProject(); byId('focus-mode').value='both'; render()");
      await screenshot('analyse');
      await evaluate("byId('toggle-summary').click(); clearSelection()");
      await evaluate("byId('btn-edit').click();document.querySelector('#svg-wrap >svg [data-key=workshop]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
      await screenshot('bearbeiten');
      await call('Emulation.setDeviceMetricsOverride',{width:920,height:720,deviceScaleFactor:1,mobile:false});
      await evaluate("byId('edit-cancel').click();document.querySelector('#svg-wrap >svg .dep-arrow[data-from=workshop][data-to=spec]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
      await screenshot('bearbeiten-klein');
      await call('Emulation.clearDeviceMetricsOverride');
      await evaluate("byId('btn-edit').click();byId('btn-fit-page').click()");
    }
    const snapshot = await evaluate(`(async () => {
      let copy;
      const save = dl;
      try {
        dl = blob => { copy = blob; };
        byId('btn-export-html').click();
        return await copy.text();
      } finally { dl = save; }
    })()`);
    // Format und Seitenzahl der Vorschau mit der Chromium-Druckengine abgleichen.
    await evaluate("byId('btn-zoom-100').click(); byId('btn-export-pdf').click()");
    await screenshot('vorschau');
    for (const [width,height] of [[1024,768],[390,810]]) {
      await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      const fits = await evaluate(`new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => {
        const dialog = byId('print-preview'), options = byId('print-options');
        const view = byId('print-frame').contentDocument;
        const sheet = view.querySelector('.print-page').getBoundingClientRect();
        resolve(dialog.scrollWidth <= dialog.clientWidth && options.scrollWidth <= options.clientWidth &&
          sheet.width > 140 && sheet.bottom <= byId('print-frame').clientHeight + 1);
      })))`);
      if (!fits) report.fail.push('Vorschau bei '+width+' × '+height+' nicht vollständig bedienbar');
      report.count++;
      await screenshot('vorschau-'+width);
    }
    await call('Emulation.clearDeviceMetricsOverride');
    const printJobs = await evaluate(`(async () => {
      const doc = byId('print-frame').contentDocument;
      const snapshot = (name,w,h) => ({ name,w,h,html:doc.documentElement.outerHTML,
        pages:doc.querySelectorAll('.print-page').length });
      const jobs = [];
      for (const [size,w,h] of [['A4',297,210],['A3',420,297],['A2',594,420],['A1',841,594],['A0',1189,841]]) {
        const input = byId('print-paper');
        input.value = size;
        input.dispatchEvent(new Event('change',{bubbles:true}));
        if (size === 'A4' && byId('print-zoom')) {
          byId('print-next').click();
          byId('print-zoom').value = '200';
          byId('print-zoom').dispatchEvent(new Event('change'));
        }
        jobs.push(snapshot(size === 'A4' ? 'druck' : 'druck-'+size,w,h));
      }
      choosePrintProfile('overview');
      byId('print-version').value = '2.1';
      const canvas = document.createElement('canvas');
      canvas.width = 450;
      canvas.height = 140;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#126365';
      ctx.fillRect(0,0,450,140);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 84px sans-serif';
      ctx.fillText('DEMO',90,100);
      const logo = await new Promise(resolve => canvas.toBlob(resolve));
      await changePrintLogo(logo);
      jobs.push(snapshot('druck-logo',297,210));
      choosePrintProfile('week');
      await changePrintLogo(null);
      jobs.push(snapshot('wochenplan',297,210));
      byId('print-close').click();
      processInput(${JSON.stringify(read('examples/lichterfest.puml'))});
      byId('btn-zoom-100').click();
      byId('btn-export-pdf').click();
      jobs.push(snapshot('lichterfest',297,210));
      return jobs;
    })()`);
    const {frameTree} = await call('Page.getFrameTree');
    for (const job of printJobs) {
      await call('Page.setDocumentContent',{frameId:frameTree.frame.id,html:'<!DOCTYPE html>'+job.html});
      await evaluate('document.fonts.ready.then(() => true)');
      const {data} = await call('Page.printToPDF',{preferCSSPageSize:true,printBackground:true});
      const pdf = Buffer.from(data,'base64');
      const raw = pdf.toString('latin1');
      const pages = (raw.match(/\/Type\s*\/Page\b/g) || []).length;
      const boxes = [...raw.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)];
      if (shots) fs.writeFileSync(path.join(shots,job.name+'.pdf'),pdf);
      const expected = {druck:2,'druck-logo':2,wochenplan:4};
      if (pages !== job.pages || pages !== (expected[job.name] ?? 1))
        report.fail.push(job.name+' hat '+pages+' Seiten, Vorschau '+job.pages);
      if (job.name === 'druck-logo' && !raw.includes('/Subtype /Image')) report.fail.push('Das PDF enthält kein Logo');
      if (!boxes.length || boxes.some(([,w,h]) => Math.abs(+w - job.w*72/25.4) > 1.5 || Math.abs(+h - job.h*72/25.4) > 1.5))
        report.fail.push(job.name+' hat unerwartete Blattmaße '+boxes[0]?.[0]);
      report.count += 2;
    }
    // Den Export noch einmal als unabhängige Datei statt nur in srcdoc öffnen.
    const exported = path.join(tmp,'export.html');
    fs.writeFileSync(exported,snapshot);
    await call('Page.navigate',{url:pathToFileURL(exported).href});
    while (!await evaluate('location.pathname.endsWith("/export.html") && document.readyState==="complete"'))
      await new Promise(resolve => setTimeout(resolve,25));
    const opened = await evaluate(`({
      source:state.rawText,
      live:[...document.querySelectorAll('.io-ctrl')].some(el => el.getClientRects().length > 0),
      tasks:document.querySelectorAll('#svg-wrap > svg [data-key]').length,
      access:currentFileHandle || dirHandle
    })`);
    if (opened.source !== source || opened.live || opened.tasks !== 37 || opened.access)
      report.fail.push('Unabhängige HTML-Datei entspricht nicht der festgehaltenen Demo');
    check('Tastenkürzel E öffnet in interaktiven Kopien keinen Editor', await evaluate(
      "document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'e',bubbles:true})); !editor && byId('edit-tools').hidden"));
    report.count++;
    // Manche Chromium-Versionen stellen privaten Dateispeicher erst an
    // einem lokalen HTTP-Ursprung bereit. Nur die Testkopie ausliefern.
    async function fileCheck(url) {
      await call('Page.navigate',{url});
      while (!await evaluate('location.href==='+JSON.stringify(url)+' && document.readyState==="complete"'))
        await new Promise(resolve => setTimeout(resolve,25));
      return evaluate('('+storageCheck.toString()+')()');
    }
    let result = await fileCheck(pathToFileURL(file).href);
    if (result.error && ['Verzeichnis','Testdatei'].includes(result.phase)) {
      console.log('Privater Dateispeicher bei file://',result.error,'· prüfe über Loopback');
      const local = require('node:http').createServer((req,res) => {
        if (req.url !== '/check.html') { res.writeHead(404).end(); return; }
        res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(fs.readFileSync(file));
      });
      await new Promise((resolve,reject) => local.once('error',reject).listen(0,'127.0.0.1',resolve));
      try { result = await fileCheck('http://127.0.0.1:'+local.address().port+'/check.html'); }
      finally { local.close(); }
    }
    check('Echtes Datei-Handle speichert UTF-8 und CRLF vollständig · '+(result.error || result.message),result.correct);
    check('Datei nach dem Speichern wieder geladen',result.reloaded);
    check('Neue Verbindung nach dem Speichern sichtbar',result.visible);
    console.log('Chromium:',report.count,'Prüfungen');
    if (report.fail.length || errors.length) throw new Error([...report.fail,...errors].join('\n'));
  }
  try {
    await Promise.race([test(),finished.then(() => { throw new Error('Chromium unerwartet beendet. '+log); })]);
  } finally {
    if (child.pid && child.exitCode === null && !child.signalCode && child.stdio[3].writable) {
      // Das Profil vor dem Aufräumen regulär schließen. Das Timeout bleibt
      // als Absicherung aktiv, falls der Browser nicht mehr reagiert.
      send('Browser.close').catch(() => child.kill());
    }
    await finished.catch(() => {});
    clearTimeout(timer);
  }
}
// Unter Linux können einzelne Dateien noch während des ersten Löschversuchs
// erscheinen. Asynchron erneut einlesen und dabei nur das eigene Profil löschen.
runBrowser().finally(() => fs.promises.rm(tmp,{recursive:true,force:true,maxRetries:6,retryDelay:200})).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
