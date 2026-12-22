## Why

Eine Abhängigkeit soll sich direkt im sichtbaren Projektplan anlegen, prüfen und lösen lassen. Beim Verschieben eines Vorgangs müssen auch die Termine seiner Nachfolger stimmen.

## What Changes

- Ein eigener Editiermodus verbindet zwei angeklickte Vorgänge über Anfang oder Ende. Der Benutzer kann eine Beziehung auswählen und lösen.
- Ziehen oder Pfeiltasten verschieben Vorgänge in Tagesschritten. Der Plan berechnet die abhängige Kette neu und zeigt Abweichungen einzelner Termine.
- Ein Entwurf lässt sich vor dem Speichern prüfen, zurücknehmen, verwerfen oder als PlantUML-Datei kopieren.

## Capabilities

### New Capabilities

- `dependency-editing` für die lokale Bearbeitung eines Gantt-Plans.

### Modified Capabilities

Die Leseansicht kann wahlweise nach Datum sortieren und alle Terminpfeile einblenden. Die bisherige Reihenfolge bleibt voreingestellt.

## Impact

Der Editiermodus ergänzt die lokale HTML-Datei und die Prüfungen für Node.js und Chromium. Die Freigabe zum Schreiben erfolgt erst beim ausdrücklichen Speichern. Interaktive HTML-Kopien behalten die Leseansicht.
