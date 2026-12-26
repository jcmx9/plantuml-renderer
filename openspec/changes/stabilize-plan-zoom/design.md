## Context

Der Nutzer verliert beim Vergrößern und Verkleinern die Stelle im Plan. Bei einer neuen Zoomstufe kann der Kopf mehr oder weniger Zeilen enthalten. Die linke Spalte ist fest, die Notizen scrollen mit der Zeitachse.

## Decisions

- Vor dem Zoom den Abstand zur festen Aufgabenspalte und die Scrollposition einmal messen. Für die Schaltflächen die Mitte der sichtbaren Zeitachse verwenden. Bei Strg und Mausrad die Zeigerposition relativ zum Fenster des Plans messen. Über Aufgaben und Notizen gilt ebenfalls die Mitte.
- Nach dem Zeichnen die neue Position aus dem Tag samt Tagesbruchteil bestimmen. Ist der Plan schon vertikal gescrollt, die Änderung der Kopfhöhe ausgleichen. Am Plananfang bleibt die erste Zeile sichtbar. Die Grafik merkt sich den Bezugspunkt für den Rückweg nach einem Zoom bis an den Rand. Eine neue Scrollposition, eine andere Breite, eine Bewegung des Zeigers oder ein neues Diagramm setzen ihn zurück. An den Rändern begrenzt der Browser die möglichen Scrollpositionen.
- Kleine Radbewegungen ändern den Maßstab entsprechend ihrer Stärke. Reines Scrollen und horizontale Gesten ändern ihn nicht. **Gesamt** bleibt der bewusste Weg zurück zum ganzen Projekt.
- **Kennzahlen** und **Präsentieren** stehen zusammen unter **Darstellung**. Die Kennzahlen öffnen sich links. **Große Schrift** bezeichnet das dauerhaft wählbare Layout. **Präsentieren** blendet die Seitenleiste vorübergehend aus.
- Die Zeitachse ist der obere Rand des Arbeitsbereichs. Links unter der Dateiauswahl stehen Suche, Treffer und Details. Strg+F und ⌘F öffnen bei Bedarf die Seitenleiste. Die Präsentation hat eine Navigation am unteren Rand. Hinweise bleiben bei eingeklappter Seitenleiste unterhalb des Plans erreichbar.

## Risks / Trade-offs

Eine Position nahe am Rand lässt sich beim Verkleinern nur halten, solange noch genügend Inhalt zum Scrollen vorhanden ist. Die Ansicht soll keine leeren Tage anfügen, um das zu erzwingen.
