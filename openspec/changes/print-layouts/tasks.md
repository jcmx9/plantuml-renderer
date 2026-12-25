# Drucklayouts für Gantt-Pläne – Implementation Plan

**Ziel** Die sechs vereinbarten Verbesserungen in der lokalen Druckvorschau umsetzen.

**Architektur** Das vorhandene SVG wird bei Bedarf für die Druckbreite neu gezeichnet. Seiten und Miniaturen verwenden die gleiche Druckgrafik. HTML, CSS und ES2022 bleiben in einer Datei.

**Spezifikation** [Drucklayouts](specs/print-layouts/spec.md) und [Entscheidungen](design.md).

## Global Constraints

Deutsche Bedienung, keine zusätzlichen Abhängigkeiten und keine Änderung der PlantUML-Sprache. Obergrenze 80 Seiten. Der Druckdialog bleibt erhalten. Der Editor bleibt im eigenen Branch.

## Review Focus

- Zeitfenster und Markierungen bei Auto-Reload während der Druckvorschau
- Sehr lange Abschnitte, Unterabschnitte und verwaiste Überschriften
- Mindestschrift, Tagesgrenzen und Papiermaß bei extremem Zoom
- Tastatur, Miniaturen und Druck bei vergrößerter Vorschau
- Eingebettete Bilder, abgebrochene Ladevorgänge und fremde Projektdaten

### Task 1: Papier und Seitenwechsel

- [x] In `scripts/smoke-test.js` Maße, Aufteilung und Abschnittsgrenzen zuerst gegen die alte Berechnung prüfen.
- [x] In `plantuml-renderer.html` Papiermaße, verfügbare Fläche, Fuß und optimierte Zeilenwechsel in `printLayout` berechnen. Bei gleichem Seitenbedarf an Abschnitten umbrechen.
- [x] `node scripts/smoke-test.js` muss auch bei hoher Mindestschrift, leeren Zeilen und der Seitengrenze bestehen.

### Task 2: Zeitachse und Profile

- [x] Mit `scripts/browser-test.js` fehlende Formate, Profile und die falsche Seitenzahl nachweisen.
- [x] Den angezeigten Plan beim Öffnen mit Anzeigeoptionen sichern. In `plantuml-renderer.html` die Zeitachse ohne Änderungen an der Ansicht neu berechnen und in die gewählte Druckfläche setzen.
- [x] Den Sprintplan bei 100 Prozent und 8 pt mit zwei A4-Seiten und einer A3-Seite prüfen. Auflösung, Tagesgrenzen, Markierungen und erneutes Laden mit Node und Chromium prüfen.

### Task 3: Vorschau und Dokumentangaben

- [x] In `scripts/browser-test.js` zunächst fehlende Miniaturen, Seitennavigation, Zoom und Kopf- und Fußzeilen nachweisen.
- [x] In `plantuml-renderer.html` Vorschaufenster, Tastatursteuerung, Ansichtszoom sowie Titel, Datum, Version und lokales Logo umsetzen. Fehler beim Bildladen und das Schließen berücksichtigen.
- [x] Den Druck aller fünf Papiergrößen mit der Chromium-Druckengine prüfen. Miniaturen, Zoom, Eingabefehler, Schließen und erneutes Öffnen müssen die vorgesehene Ausgabe erhalten.

### Task 4: Dokumentation und Abnahme

- [x] `example.puml`, Offline-Demo, beide READMEs, Versionsangaben und Roadmap zusammen aktualisieren.
- [x] In fünf Zeitzonen, Chromium, ShellCheck, Versionsprüfung und OpenSpec prüfen. Druckseiten mit Poppler nachmessen, Text und gerenderte Seiten vergleichen.
- [x] Änderungen gemäß AGENTS.md gemeinsam committen, den Druck-Branch prüfen lassen und über einen Pull Request bereitstellen. Zusätzlich mit dem Editor prüfen.
- [x] Mit Chromium den Meilenstein am ersten Tag und die Fußzeile mit 80 Zeichen Planversion prüfen. Beim Wochenplan alle vier A4-Seiten mit Poppler auf Zeitabschnitte, Vorgänge und Seitennummern kontrollieren.
- [x] Einen Jahresplan mit 120 Aufgaben über 365 Tage auf 30 PDF-Seiten und die separate Auswahl der Seiten 2 und 30 prüfen. Namen, Zeitraum, Wochenwechsel und Raute am Anfang kontrollieren.
