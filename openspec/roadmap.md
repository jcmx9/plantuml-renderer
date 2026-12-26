# Produkt-Roadmap für den PlantUML Gantt Renderer

Stand 25. Dezember 2026 · Version 26.12.3 · Ausgangspunkt [PR #3](https://github.com/jcmx9/plantuml-renderer/pull/3)

Die Reihenfolge folgt der täglichen Arbeit mit einem Plan. Zuerst muss die Quelle stimmen. Dann lassen sich Termine finden und beurteilen. Für die Weitergabe müssen Darstellung und Inhalt überprüfbar sein. Die Nummern entsprechen den Produktvorschlägen. Die Spalte Aufwand vergleicht den Umfang der Änderungen untereinander.

## 1 · Verlässlich prüfen und weitergeben

| ID | Ergebnis | Abnahme | Aufwand |
|---|---|---|---|
| 02 | Fehler, Konflikte und Hinweise getrennt prüfen | Warnung zu „Tech spec“ öffnet die Originalzeile und markiert die Aufgabe. Ausblenden räumt auch die Fehlermarkierungen auf. | Mittel |
| 01 | Interaktives HTML, SVG und PNG exportieren | HTML enthält Bedienelemente und Quelle. SVG und PNG zeigen nur die sichtbare Grafik ohne Quelltext, versteckte Notizen oder Linkziele. Die Dateiliste bleibt lokal. | Mittel |
| T3 | Browserabläufe automatisch prüfen | Chromium prüft den echten Renderer und exportierte Dateien ohne zusätzliche App-Abhängigkeiten. | Mittel |

## 2 · Im Projekt navigieren

| ID | Ergebnis | Abnahme | Aufwand |
|---|---|---|---|
| 11 | Einzeldatei, Drag & Drop, Beispiel und letzter Zugriff | Die Oberfläche zeigt, ob die Datei überwacht wird. Die Demo funktioniert offline. | Klein |
| 03 | Links nach Aufgaben, Aliasen, Meilensteinen, Abschnitten und optional in Notizen suchen | Strg+F oder ⌘F öffnet die Suche. Treffer und Details bleiben neben dem Plan. Auch Ziele außerhalb des Fensters und in eingeklappten Abschnitten sind erreichbar. Escape stellt die vorherige Ansicht wieder her. | Mittel |
| 09 | Heute, Blättern, Zoom und Gesamt | Der Zoom hält den Tag in der sichtbaren Mitte oder am Mauszeiger. Blättern behält die Tageszahl über Zeitumstellungen und Jahreswechsel. | Klein |
| 07 | Präsentation links unter Darstellung | Die Zeitachse beginnt oben. Hinweise und Präsentationssteuerung stehen unter dem Plan. Große Schrift, Vollbild falls möglich und Rückkehr zur vorherigen Ansicht. | Klein |
| T2 | Per Tastatur durch den Plan gehen | Jedes interaktive Ziel ist einmal erreichbar. Nach Neuzeichnen bleibt der Fokus auf dem passenden Element. | Mittel |

## 3 · Terminfolgen verstehen

| ID | Ergebnis | Abnahme | Aufwand |
|---|---|---|---|
| 04 | Direkte Nachbarn, Vorgänger, Nachfolger oder gesamte Ketten verfolgen | Der Fokus erhält die Zeilenpositionen und unterscheidet visuelle Pfeile von zeitlichen Beziehungen. | Mittel |
| 05 | Kritischen Pfad erklären | Puffer, späteste Termine und bestimmende Nachfolger passen zur jeweiligen Komponente. Bei fehlender Grundlage gibt es keine scheinpräzise Zahl. Die Warnschwelle ist einstellbar. | Mittel |
| 10 | Kompakte Projektübersicht | Klickbare Kennzahlen führen zu Aufgaben, Meilensteinen und Konflikten. Fehlende Fortschrittsdaten gelten als unbekannt. | Mittel |

## 4 · Große Pläne darstellen und drucken

| ID | Ergebnis | Abnahme | Aufwand |
|---|---|---|---|
| 12 | Standard, Kompakt, große Schrift, Druck und hoher Kontrast | Eigene Aufgabenfarben bleiben erhalten. Eingebettete Ansichten übernehmen das gewählte Layout. | Mittel |
| 06 | Lesbare Pfeile | Tests bei 4, 8, 14 und 30 Pixeln pro Tag prüfen Hindernisse einschließlich Beschriftungen nach der Spurwahl. | Groß |
| T1 | Kleine fixierte Kopf- und Beschriftungsbereiche | Die fixierten Bereiche enthalten keine Kopien aller Balken und Pfeile. Ein großer Testplan prüft die Knotenzahl. | Mittel |
| 08 | Druckvorschau und PDF | Querformat A4 bis A0, vier Profile, Abschnittswechsel, einstellbare Mindestschrift, Miniaturen, Zoom und Dokumentangaben. | Groß |

## Prüfumfang

Die folgenden Fälle bilden die Abnahme für Version 26.12.3. Die automatisierten Tests stehen in [smoke-test.js](../scripts/smoke-test.js) und [browser-test.js](../scripts/browser-test.js). Sie arbeiten mit der öffentlichen Demo und Testplänen.

| ID | Geprüft | Grenze der Prüfung |
|---|---|---|
| 01 | SVG ohne versteckte Testinhalte, PNG dekodiert, genau eine HTML-Option in der App und in zwei aufeinanderfolgenden interaktiven Kopien mit geändertem Zoom und Notizen | Kein Test mit fremden SVG-Editoren |
| 02 | Originalzeilen nach Kommentaren und Verkettungen, Kategorien, Sprung und Ausblenden | Keine Prüfung aller denkbaren Syntaxfehler |
| 03 | Anzeigename, Alias, Abschnitt, optionale Notizen, geteilte Zeile, Treffer außerhalb des Fensters und Rückkehr | Keine Messung der Suchzeit bei sehr großen Dateien |
| 04 | Direkte und transitive Beziehungen, Zyklen, optische und terminliche Pfeile, Fokus in Exporten | Keine automatische Neuplanung |
| 05 | Seitenketten, Teilprojekte, bestimmende Nachfolger, Schwelle, feste Endtermine mit Startanker, fehlende oder widersprüchliche Daten | Kalenderdauern und Abstände bleiben bei der Pufferberechnung fest |
| 06 | Balken, Rauten und Außenbeschriftungen bei vier Zoomstufen in beiden Pfeilstilen, gemeinsame Zeilen und Randspuren | Bei engen Stellen können sich Pfeile eine Spur teilen |
| 07 | Kennzahlen und Präsentation in der Seitenleiste, Auswahl nach Rückkehr und Dateiwechsel | Kein physischer Beamer oder Betriebssystem-Vollbilddialog |
| 08 | A4 bis A0, Mindestschrift, Abschnitte, Wochenwechsel, vier A4-Seiten mit zwei Zeitabschnitten, Meilenstein am ersten Tag und Datum bei langer Planversion | Kein physischer Drucker, höchstens 80 Seiten in der Vorschau |
| 09 | Zeitumstellung, Jahreswechsel, Zoom am Zeiger und in der Mitte, wiederholte kleine Bewegungen, Planränder, Kopfzeilen, 400 Pixel Breite, Blättern und Datumsgrenzen | Keine Prüfung jeder Zeitzone |
| 10 | Anklickbare Kennzahlen, expliziter und unbekannter Fortschritt, nächste Meilensteine, Puffergruppen | Keine gewichtete Fortschrittsberechnung |
| 11 | Offline-Demo, Datei, Drop, Momentaufnahme, letzter Zugriff, verspätete Lesevorgänge und blockierter Speicher | Dateizugriffe mit Testdateien und simulierten Handles, keine Systemdialoge |
| 12 | Fünf Layouts, explizite Balkenfarben und Übernahme in interaktive Kopie | Keine vollständige Prüfung aller Farbkombinationen |
| T1 | Fixierte Bereiche beim Scrollen und Knotenzahl bei 350 Aufgaben | Kein Speicherprofil für beliebig große Pläne |
| T2 | Benannte Schaltflächen, Tabstopps, Eingabe, Leertaste, Escape und Fokus nach Neuzeichnen | Kein Test mit Screenreader |
| T3 | Separates Browserprofil, lokale Testkopien, Einbindung in CI | Kein browserübergreifender Test |

## Drucklayouts in 26.12.3

Die [Druckvorschau](changes/print-layouts/proposal.md) erweitert Punkt 08. Der Sprintplan zeigt in der Übersicht bei 100 % Zoom und Standardlayout 37 Vorgänge über 90 Tage auf zwei A4-Seiten oder einem A3-Blatt. Auf A4 beginnt die zweite Seite mit „Reference forms“. Im Profil Wochenplanung bevorzugt ein neuer Zeitabschnitt einen Montag. Die Vorschau hält die beim Öffnen sichtbare Fassung bis zum Schließen fest.

## Freigabe

Alle 15 Punkte sind auf dem Feature-Branch umgesetzt. Der [OpenSpec-Arbeitsplan](changes/plan-renderer-roadmap/tasks.md) führt Umsetzung und Tests. Jede Änderung bleibt lokal im Browser nutzbar. Änderungen an der Eingabesprache gehören nicht zu diesem Vorhaben. Die Freigabe erfolgt nach erfolgreicher CI und Review über einen Pull Request.
