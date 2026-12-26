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
- **THEN** stehen Suche, Treffer, Fokus, Kennzahlen und Präsentationsstart in der linken Leiste und die Zeitachse beginnt oben im Planbereich

#### Scenario: Aufgabe oder Kennzahl auswählen
- **WHEN** der Benutzer bei nach unten gescrollter Seitenleiste eine Aufgabe oder Kennzahl anklickt
- **THEN** zeigt die offene Leiste die Auswahl mit ihren Details an, während eine eingeklappte Leiste geschlossen bleibt

#### Scenario: Eingeklappte Seitenleiste
- **WHEN** der Benutzer bei ausgeblendeter Seitenleiste Strg+F oder ⌘F drückt
- **THEN** klappt die Leiste auf und der Fokus liegt im Suchfeld

#### Scenario: Hinweise und Präsentation
- **WHEN** Hinweise erscheinen oder der Benutzer eine Präsentation startet
- **THEN** stehen die Hinweise beziehungsweise die Präsentationssteuerung unter dem Plan und die Zeitachse bleibt oben
