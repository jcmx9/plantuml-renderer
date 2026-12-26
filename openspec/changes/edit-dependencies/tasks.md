# Editiermodus – Implementation Plan

**Ziel** Im Gantt-Diagramm Abhängigkeiten bearbeiten und Termine mit ihren Nachfolgern verschieben.

**Architektur** Die lokale HTML-Einzeldatei verwendet ES2022, das bestehende SVG und die lokale Datei-API. Der Entwurf durchläuft bei jeder Änderung die bestehende Berechnung. Die [Spezifikation](specs/dependency-editing/spec.md) und die [Entscheidungen](design.md) legen das Verhalten fest.

## Global Constraints

Alle Änderungen gehören auf `feat/dependency-editor`. Deutsche UI, keine externen Abhängigkeiten, dokumentierte PlantUML-Formen und kein automatisches Schreiben. Die App behält die externe Versionsverwaltung bei.

## Review Focus

- Gleichnamige Labels, Aliase und verkettete Anweisungen
- Mehrfachanker, Pausen und Tagesgrenzen
- Gleichzeitige Dateiänderungen und abgelehnte Schreibfreigabe
- Fehlklicks nach dem Ziehen und Tastaturfokus
- Entwürfe in der Demo und in exportierten Dateien

### Task 1: Terminbeziehungen und Quelltext

- [x] In `scripts/smoke-test.js` Datum, Dauer und Originaltext für AA, AE, EA und EE vor und nach dem Lösen prüfen. Die Tests müssen zunächst an der fehlenden Bearbeitungsfunktion scheitern.
- [x] In `plantuml-renderer.html` die Quellbereiche erfassen. `editPlan(text, change)` gibt den geprüften Text für Verknüpfen, Lösen und Verschieben zurück. Die Eingabe bleibt bei einem Fehler erhalten.
- [x] Verzweigte Folgeketten, Datumsgrenzen, Abstände und abgewiesene Änderungen mit `node scripts/smoke-test.js` prüfen. Alle Tests müssen bestehen.

### Task 2: Interaktion und Dateiablauf

- [x] Bearbeitung und Bestätigung in die linke Leiste verschieben. Einstieg mit E bei eingeklappter Leiste und Bedienung bei minimaler Breite in Chromium prüfen.
- [x] Ergänzung auf Nutzerwunsch. Zeichenpfeile beim Verschieben optional einbeziehen und eine chronologische Anzeige pro Abschnitt testen.

- [x] In `scripts/browser-test.js` die fehlende Bearbeitungsleiste und die drei Bedienabläufe im echten Chromium nachweisen.
- [x] In `plantuml-renderer.html` Auswahl, Tastatur, Pfeile und Ziehen mit `editPlan` verbinden. Die Vorschau zeigt Nachfolger und ausgewählte Beziehung. Rückgängig und Verwerfen stellen den Plan wieder her.
- [x] Schreiben und Konfliktprüfung für eine geöffnete Datei, Kopie für die Demo, Sperre für Auto-Reload und Wechsel umsetzen. Abbruch, Konflikt und Erfolg mit isolierten Testdateien prüfen.
- [x] `node scripts/browser-test.js` und `node scripts/smoke-test.js` müssen ohne Fehler durchlaufen.

### Task 3: Dokumentation und Abnahme

- [x] `example.puml`, Offline-Demo, beide READMEs, Version und Roadmap zusammen aktualisieren. Die Funktion soll sich am Beispiel nachspielen lassen.
- [x] Node-Tests in fünf Zeitzonen, Chromium, ShellCheck, `scripts/check-consistency.sh`, `openspec validate --all --strict` sowie `git diff --check` ausführen und die Darstellung prüfen.
- [x] Die zusammengehörige Änderung im eigenen Branch bündeln und unabhängig von der Renderer-Roadmap zur Prüfung vorlegen.

## Abnahme nach dem Review

- [x] AE und EE erhalten bei getrennten Anweisungen Pausen und Position im Abschnitt.
- [x] Ein Zeichenpfeil zurück zum Vorgänger führt bei der Verschiebung zu keinem doppelten Versatz.
- [x] Zwei gleich gezeichnete Pfeile lassen sich über ihre Zeilen unterscheiden.
- [x] Das Verwerfen nach erkanntem Schreibkonflikt lädt auch bei gleichem Zeitstempel die externe Fassung.
- [x] Gleiche Anzeigenamen und ausgeblendete Meilensteine ändern die Zuordnung gemeinsam dargestellter Aufgaben beim Sortieren nicht.
- [x] Tastenkürzel erreichen den Entwurf nach Betätigung von Auswahlfeld und Checkbox. Textfelder behalten ihre üblichen Kürzel.
- [x] Beim Ziehen bleibt der Maßstab bis zum Loslassen stabil. Eine Radgeste mit Strg verändert die Verschiebung um zwei Tage im Chromium-Test nicht.
