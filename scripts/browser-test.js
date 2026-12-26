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
    inside.getElementById('btn-zoom-100').click();
    inside.getElementById('chk-notes').click();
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
    click('btn-export-pdf');
    const pages = () => [...id('print-frame').contentDocument.querySelectorAll('.print-page')];
    await new Promise(resolve => setTimeout(resolve, 0));
    check('Automatische A4-Vorschau mit wiederholtem Kopf, Beschriftungen und Seitenzahlen',
      id('print-preview').open && pages().length > 1 && pages().every((page, i) =>
        page.querySelectorAll('use').length >= 4 && [...page.querySelectorAll('use')].every(el => el.getBBox().width > 0)
        && page.textContent.includes((i + 1) + ' / ' + pages().length)));
    check('Zeitachse pro Druckseite', pages().every(page => page.querySelector('.print-axis text')?.textContent === '2026'));
    const breaks = printLayout(printPlan,8,true).columns.slice(1).map(([x]) => x);
    check('Kein angeschnittener Balkentext am Seitenumbruch',
      ![...printPlan.svg.querySelectorAll('text')].some(text => {
        if (+text.getAttribute('y') < printPlan.hdrH) return false;
        const box = text.getBBox();
        return breaks.some(x => box.x < x && box.x + box.width > x);
      }));
    check('Meilensteinbeschriftungen bleiben bei ihrer Raute',
      printPlan.labels.filter(l => l.label === 'QA gate').every(l => l.el.textContent && !breaks.some(x => l.anchor<x && l.x>=x)));
    change('print-mode', 'single');
    change('print-title', 'Titel <Probe>', 'input');
    click('print-numbers');
    check('Eine A4-Seite mit eigenem Titel ohne Seitennummern', pages().length === 1
      && pages()[0].textContent.includes('Titel <Probe>') && !pages()[0].textContent.includes('1 / 1'));
    click('print-close');
    check('Zurück aus der Vorschau', !id('print-preview').open && state.rawText === demo);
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
    processInput('Project starts 2026-01-01\n'+Array.from({length:350},(_,i) => '[Zeile '+i+'] requires 1 day').join('\n'));
    const sticky = document.querySelectorAll('.sticky-overlay *').length;
    check('Großer Plan mit reduzierten Overlays',main().querySelectorAll('[data-key]').length === 350 &&
      sticky < main().querySelectorAll('*').length);
  } catch(e) { fail.push(e.stack); }
  return {count,fail};
}

// DevTools-Pipe ohne Netzwerkport. Auf die tatsächlichen Datei- und iframe-
// Ereignisse warten, damit der Test auch auf langsamen CI-Maschinen stabil läuft.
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
      if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description);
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
    // Vorschau mit der Druckengine abgleichen, ohne den Druckdialog des Systems zu öffnen.
    const printable = await evaluate(`(() => {
      byId('btn-zoom-100').click();
      byId('print-mode').value='auto';
      byId('print-numbers').checked=true;
      byId('btn-export-pdf').click();
      const doc = byId('print-frame').contentDocument;
      return { html:doc.documentElement.outerHTML, pages:doc.querySelectorAll('.print-page').length };
    })()`);
    await screenshot('vorschau');
    const {frameTree} = await call('Page.getFrameTree');
    await call('Page.setDocumentContent',{frameId:frameTree.frame.id,html:'<!DOCTYPE html>'+printable.html});
    const {data} = await call('Page.printToPDF',{preferCSSPageSize:true,printBackground:true});
    const pdf = Buffer.from(data,'base64');
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
    if (shots) fs.writeFileSync(path.join(shots,'druck.pdf'),pdf);
    if (pages !== printable.pages || pages < 2)
      report.fail.push('PDF hat '+pages+' Seiten, Vorschau '+printable.pages);
    report.count++;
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
    report.count++;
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
