## Context

Die App bleibt eine lokale HTML-Datei. Der externe Editor schreibt die Quelle. Die [PlantUML-Dokumentation](https://plantuml.com/de/gantt-diagram) bleibt maßgeblich. Alle Bedienfunktionen liegen im Renderer.

## Decisions

- Die Zeitnavigation verwendet die gezoomte Fensterbreite als Schrittweite. Der Zeitraum wird in Tagen angezeigt. Eine Schaltfläche **Gesamt** übernimmt die automatische Anpassung.
- **HTML mit Bedienung** steht in der Hauptansicht und in jeder interaktiven Kopie zur Verfügung. Beim erneuten Export werden Quelle und Ansicht aktualisiert. **HTML · nur Grafik** enthält ausschließlich die sichtbare Grafik.

- Originalzeilen bleiben bei der Vorverarbeitung erhalten. Warnungen und Navigation nutzen dieselbe Herkunft.
- Der bestehende CPM liefert die Analyse pro Komponente. Die Ansicht zeigt die Berechnungsgrenzen und belässt das BETA-Badge. Die interaktive Auswahl ist vorübergehend.
- Der interaktive Export startet mit einer sauberen Oberfläche und der gewählten Quelle. Bereinigte Dateien übernehmen nur sichtbare Grafik. Dieser Unterschied ist vor dem Download sichtbar.
- Das Haupt-SVG bleibt die Referenz für Layout, Druck und Export. Fixierte Ausschnitte enthalten nur die benötigten Elemente. Browserprüfungen laufen außerhalb der App.
- Die Suche verändert das Zeitfenster und eingeklappte Abschnitte nur vorübergehend. Die dauerhaft gespeicherte Ansicht bleibt beim Durchgehen von Treffern erhalten.
- Die Berechnung verwendet die aufgelösten Kalenderdauern und Abstände. Fehlende Fortschrittswerte, unauflösbare Termine und widersprüchliche Komponenten begründen keine Prognosen.
- Die Druckvorschau hält den sichtbaren Stand beim Öffnen fest. Zeilen und Tagesgrenzen bestimmen die Aufteilung. Jede Seite beschriftet die eigenen Zeitabschnitte. Bei mehr als 80 Seiten kann der Benutzer die Schriftgröße, den Zeitraum oder den Zoom ändern.
- Die Anwendung schreibt keine Projektdaten in die Quelldatei. Ein später abgeschlossener Lesevorgang darf eine neuere Auswahl nicht ersetzen.
- Bei einem relativen Start und festem Ende bestimmt der Vorgänger den Start. Die Rückwärtsrechnung aus Dauer und Ende greift nur ohne Startanker.
- Der früheste Termin des vollständigen Plans bestimmt den abgeleiteten Projektbeginn in Ansicht und Druck. Ein ausgeblendeter Meilenstein verändert die Zählung der Projekttage nicht.
