## Context

Der Nutzer hat die Druckvorschau und die beiden Vergleichsmuster für A4 und A3 ausgewählt. Die Beispiele enthalten denselben Zeitraum von 90 Tagen. Der Browser druckt die Seiten des Vorschaufensters über seinen eigenen Druckdialog.

## Decisions

- A4 bis A0 werden im Querformat über ihre Maße in Millimetern festgelegt. Je Seite bleiben 5 mm Rand und je Achse 1 mm Rundungsreserve. Seitenformat und Grafikbereich stammen aus derselben Berechnung.
- **Übersicht** beginnt mit A4 und 8 pt. **Wochenplanung** hält Kalenderwochen lesbar, **Detailplanung** zeigt Tage und **Wandplan** nutzt größere Schrift auf A1. Papier und Mindestschrift lassen sich anschließend ändern.
- Die Automatik berechnet die Zeitachse für den gewählten Zeitraum neu. Sie verwendet denselben Renderer und den beim Öffnen eingefrorenen Plan. Auf großen Blättern nutzt sie freie Höhe für größere Schrift. Die Wochenplanung trennt möglichst am Montag. **Bildschirmmaßstab** übernimmt die Tagesbreite der Ansicht. Bei **Eine Seite** darf die Schrift kleiner werden. Die Vorschau nennt den tatsächlichen Wert.
- Ganze Aufgabenzeilen und Tage bilden die kleinsten Einheiten. Eine Überschrift bleibt möglichst bei ihrer ersten Zeile. Bei gleicher Seitenzahl sind Umbrüche vor einem Abschnitt am günstigsten, vor einem Unterabschnitt günstiger als zwischen Aufgaben. Zwei Unterabschnittswechsel sind dabei gleichwertig mit einem Abschnittswechsel und einer Trennung zwischen Aufgaben. Im Gleichstand gewinnen ähnlich hoch gefüllte Seiten.
- Die Vorschau enthält eine gemeinsame, bereinigte Vektorgrafik. Miniaturen, Zoom und Seitenauswahl betreffen ausschließlich die Vorschau. Die Druckausgabe hat wiederholte Achsen und Zeilennamen sowie konfigurierbare Kopf- und Fußzeilen.
- Der Nutzer kann ein lokales PNG oder JPEG laden. Nur die neu kodierten Bildpunkte werden gedruckt. Das Logo und die eingegebenen Kopfdaten werden beim Schließen verworfen. Die Planversion steht unabhängig von der Renderer-Version im Fuß.

- Bei einem horizontalen Seitenwechsel stammen die wiederholten Zeilennamen aus denselben Ebenen wie die fixierte Spalte der Ansicht. Ein angeschnittener Teil einer Raute am Projektanfang wird dadurch nicht wiederholt. Platz für eine Außenbeschriftung wird nur reserviert, wenn sie außerhalb des Balkens liegt.

## Risks / Trade-offs

- Ein Plan mit zu vielen Teilseiten erhält bei mehr als 80 Seiten eine sichtbare Erklärung. Größeres Papier oder eine andere Aufteilung ermöglicht einen erneuten Versuch.
- Der Druckdialog kann die gewünschte Papiergröße und Skalierung überschreiben. Die Vorschau nennt das Format und empfiehlt 100 Prozent. Die Druckvorschau verändert keine Quelldatei.
