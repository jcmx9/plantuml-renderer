## ADDED Requirements

### Requirement: Dateibezogene Ansicht

Die Anwendung MUST die aktuelle Ansicht beim Neuladen erhalten und Dateigrenzen auch ohne lokalen Speicher erkennen.

#### Scenario: Reload nach Zoom

- **WHEN** eine Datei bei 100 % erneut geladen wird
- **THEN** bleibt der Zoom bei 14 Pixeln pro Tag und ein automatisches Fenster berücksichtigt geänderte Termine

#### Scenario: Dateiwechsel ohne Speicher

- **WHEN** eine andere Datei mit gleichnamigen Abschnitten geöffnet wird und der Speicher blockiert ist
- **THEN** sind diese Abschnitte zunächst aufgeklappt

### Requirement: Gültige Datumsfelder

Die Datumsfelder MUST nach Abschluss der Eingabe den aktiven Zeitraum zeigen.

#### Scenario: Leere Ansicht

- **WHEN** kein Diagramm geladen ist
- **THEN** ist eine Datumseingabe ausgeschlossen

#### Scenario: Zu großes Fenster

- **WHEN** eine Eingabe das manuelle Fenster auf mehr als 3650 Tage vergrößern würde
- **THEN** bleiben beide bisherigen Werte aktiv und die Anwendung meldet die Grenze

### Requirement: Beispieldatei

Der Smoke-Test MUST die kanonische Demo prüfen.

#### Scenario: Fehlende Demo

- **WHEN** example.puml fehlt
- **THEN** endet der Test mit einem Fehler und nennt den Dateinamen
