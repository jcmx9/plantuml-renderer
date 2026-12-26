## Why

Die bisherige automatische A4-Ausgabe verteilt den Sprint-Beispielplan bei 100 % auf vier Seiten. Die letzte Seite zeigt nur zwei Meilensteine. Beim erzwungenen Einpassen auf ein Blatt sinkt die Schrift auf etwa 5,5 pt.

## What Changes

- Fünf Papiergrößen von A4 bis A0 quer, vier Druckprofile und eine an die Blattbreite angepasste Zeitachse.
- Seitenwechsel bevorzugt zwischen Abschnitten. Eine Vorschau mit Miniaturen, Seitenauswahl und Zoom macht das Ergebnis vor dem Druck überprüfbar.
- Wiederholte Kopf- und Fußzeilen mit Titel, Zeitraum, Version, Stand, Seitenzahl und optionalem Firmenlogo.

## Capabilities

### New Capabilities

- `print-layouts` für lesbare Projektpläne auf Papier und als PDF im Druckdialog.

## Impact

Der Renderer bleibt eine lokal ausführbare HTML-Datei. Die Ausgabe verwendet die SVG-Grafik und den Browserdruck. Quelle und Editor bleiben unverändert.
