## Why

Nach einem Reload geht der Zoom verloren. Ohne lokalen Speicher können eingeklappte Abschnitte zur nächsten Datei wandern. Außerdem kann der Datumsfilter einen anderen Zeitraum anzeigen als das Diagramm. Die CI übersieht eine fehlende Beispieldatei.

## What Changes

- Zoom und Abschnitte beim Neuladen derselben Datei erhalten.
- Datumsfelder erst mit einem Diagramm freigeben und abgelehnte Eingaben zurücksetzen.
- Die kanonische Demo im Smoke-Test voraussetzen.

## Capabilities

### New Capabilities

- `renderer-view` dokumentiert die bestehenden Anforderungen an Anzeige und Regressionstests.

## Impact

Betroffen sind die Einzeldatei, die beiden READMEs und der Smoke-Test. Parser und Dateiformat bleiben unverändert.
