## ADDED Requirements

### Requirement: Orientierung beim Zoomen
Der Renderer SHALL beim Ändern des Maßstabs die sichtbare Position im Rahmen der verfügbaren Scrollfläche erhalten.

#### Scenario: Schaltflächen nach dem Scrollen
- **WHEN** ein Benutzer im horizontal und vertikal verschobenen Plan mit Plus, Minus oder 100 Prozent zoomt
- **THEN** bleibt der Tag in der Mitte der sichtbaren Zeitachse an seinem Platz und eine Änderung der Kopfhöhe verschiebt die betrachtete Zeile nur an den Scrollgrenzen

#### Scenario: Zoom am Zeiger
- **WHEN** ein Benutzer über der Zeitachse mit Strg und dem Mausrad zoomt
- **THEN** bleibt derselbe Zeitpunkt unter dem Zeiger, unabhängig vom getroffenen Grafikelement, und reines Scrollen verändert den Maßstab nicht

#### Scenario: Fenster und Ränder
- **WHEN** die Achse zu schmal zum Scrollen wird oder der zulässige Maßstab erreicht ist
- **THEN** bleibt die Position innerhalb des Plans und manuell gewählte Datumsgrenzen bleiben erhalten

### Requirement: Gemeinsame Anzeigeoptionen
Der Renderer SHALL Kennzahlen, Darstellung und Präsentationsstart ausschließlich in der linken Leiste anbieten.

#### Scenario: Arbeiten und Weitergeben
- **WHEN** ein Plan in der Anwendung oder als interaktive HTML-Kopie geöffnet ist
- **THEN** lassen sich die Kennzahlen links aufklappen und die Präsentation links starten, während die Suche über dem Diagramm verfügbar bleibt
