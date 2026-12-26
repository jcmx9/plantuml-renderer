# Renderer-Roadmap – Implementation Plan

**Ziel** Alle 15 Punkte der [Roadmap](../../roadmap.md) liefern.
**Architektur** Eine eigenständige HTML-Datei mit SVG, ES2022 und lokaler Datei-API. Tests in Node.js und Chromium.
**Spec** [Projektprüfung](specs/project-inspection/spec.md)

## Global Constraints
Deutsche UI, keine externen Laufzeitabhängigkeiten, kein Schreibzugriff auf Projekte. Die Eingabesprache bleibt gleich. Änderungen mit der Demo und beiden READMEs prüfen.

## Review Focus
- Unvollständige Quellen und mehrzeilige Eingaben
- Eingeklappte Abschnitte und Zeitfenster beim Wechsel der Ansicht
- Vertrauliche Inhalte in exportierten Dateien
- Dichte Abhängigkeiten und geteilte Zeilen
- Tastatur, Druck und Offline-Betrieb

### Task 1: Quelldaten und CPM
- [x] 02 Originalzeilen für Kommentare und Verkettungen im Smoke-Test absichern und im Parser erhalten.
- [x] 05 Puffer und Nachfolger je Komponente berechnen. Seitenzweig, Zyklus und isolierte Aufgaben testen.

### Task 2: Export und Druck
- [x] 01 Ausgabe aus bereinigten DOM-Kopien aufbauen. Datenreste und interaktiven Rundlauf prüfen.
- [x] 01 Erneut exportierte Kopie mit Suche, Zoom und Schaltern öffnen. In der App und beiden Kopien genau eine interaktive HTML-Ausgabe prüfen. Die Grafikformate SVG und PNG separat testen.
- [x] 08 Seitenaufteilung und Vorschau für A4 prüfen, Kopf und linke Spalte wiederholen.

### Task 3: Darstellung
- [x] 06 Pfeile um Hindernisse führen. Vier Zoomstufen mit example.puml prüfen.
- [x] T1/T2 Fixierte Bereiche verkleinern, doppelte Tabstopps vermeiden, Fokus wiederherstellen.

### Task 4: Bedienung
- [x] 02/03 Diagnose mit Suche und Rückkehr verbinden.
- [x] 04/05/10 Ketten, Puffer, Schwelle und filterbare Kennzahlen umsetzen.
- [x] 07/09/12 Präsentation, Zeitwahl und Layoutprofile in Browser und Export prüfen.
- [x] 09 Mehrfache Gesamtansicht und feste Zeiträume entfernen. Einheitliche Schrittweite für Heute und Blättern nach Zoom und Scrollen prüfen.
- [x] 11 Datei, Drop und Offline-Demo einschließlich Ladezustand prüfen.

### Task 5: Integration
- [x] T3 Browserprüfungen in CI integrieren. Demo, Dokumentation und Version abgleichen.
- [x] Smoke-Tests, Chromium, ShellCheck, Konsistenz und OpenSpec prüfen. Review und PR vorbereiten.
