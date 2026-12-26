# Orientierung im Plan – Implementation Plan

**Ziel** Die betrachtete Stelle beim Zoomen erhalten und die Anzeigeoptionen links bündeln.

**Architektur** Die vorhandene HTML-Datei nutzt eine gemeinsame Zoomfunktion und die gemessenen SVG-Abmessungen. Die Bedienelemente behalten ihre IDs.

**Spezifikation** [Navigation](specs/plan-navigation/spec.md) und [Entscheidungen](design.md).

## Global Constraints

Keine Änderungen an Parser, Projektdateien, Druckmaßstab oder Speicherformat. Die Bearbeitung bleibt auf dem eigenen Branch.

## Review Focus

Zeitfenster, feststehende Bereiche, wechselnde Kopfzeilen, Scrollgrenzen, schmale Seitenleisten, Tastatur und interaktive HTML-Kopien.

### Task 1: Zoom

- [x] In `scripts/browser-test.js` den Positionsverlust bei Schaltflächen und Radgesten vor der Änderung nachweisen.
- [x] Die Ereignisse in `plantuml-renderer.html` zusammenführen, Bezugspunkt halten und mit manuellen Grenzen und kleinen Bewegungen prüfen.

### Task 2: Bedienung

- [x] In der Browserprüfung die Position der Funktionen in App und Kopie absichern.
- [x] Anzeigeoptionen links zusammenfassen, Kennzahlen bedienbar halten und das Layout für große Schrift klar benennen.
- [x] Die Position der Zeitachse bei Suche, Auswahl, Warnung und Präsentation prüfen. Suche und Treffer links sowie Präsentationssteuerung und Hinweise unten einsetzen. Beide Suchkürzel bei eingeklappter Leiste, die minimale Breite und interaktive HTML-Kopien prüfen.

### Task 3: Abnahme

- [x] Demo, Bildschirmfoto, Anleitungen und Roadmap aktualisieren.
- [x] Node in fünf Zeitzonen, Chromium, ShellCheck, Konsistenz und OpenSpec prüfen.
