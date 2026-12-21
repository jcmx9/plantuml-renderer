# Stabile Renderer-Ansicht – Implementation Plan

**Ziel** Alle fünf Review-Befunde für Ansicht und CI beseitigen.
**Architektur** Die Einzeldatei verwaltet den Zustand, Node.js prüft die Abläufe ohne neue Abhängigkeiten.
**Spec** [Anforderungen](specs/renderer-view/spec.md)

## Global Constraints
Deutsche Oberfläche, identische Exportlogik, unveränderte PlantUML-Syntax.

## Review Focus
- Reload zwischen Mausrad und verzögertem Speichern
- Gleichnamige Abschnitte bei gesperrtem Speicher
- Unvollständige Jahre während der Eingabe
- Exakt 3650 Tage und Überschreitung auf beiden Seiten
- Fehlende lokale Zusatzdatei bei vorhandener Demo

### Task 1: Ansicht und Prüfungen
- [x] In scripts/smoke-test.js fehlschlagende Regressionstests für Reload, Dateiwechsel und beide Datumsfelder ergänzen. Fehlende Demo in einer temporären Kopie prüfen.
- [x] In plantuml-renderer.html beim Reload den Zoom bewahren und die aktive Datei ohne Speicher erkennen.
- [x] Beide Datumsfelder vor dem Laden sperren, Eingaben gemeinsam prüfen und verworfene Werte zurücksetzen.
- [x] In scripts/smoke-test.js nur die lokale Zusatzdatei optional behandeln.
- [x] Beide READMEs und VERSION mit der HTML-Version abgleichen. Smoke-Test, ShellCheck, Konsistenzprüfung, Chromium und OpenSpec prüfen. Änderungen gemeinsam committen.
