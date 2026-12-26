## ADDED Requirements

### Requirement: Druckfläche und Aufteilung
Der Renderer SHALL A4, A3, A2, A1 und A0 quer als Blattgröße verwenden und die Mindestschrift in der automatischen Ausgabe einhalten.

#### Scenario: Wochenübergreifende Übersicht
- **WHEN** der Sprint-Beispielplan bei 100 Prozent mit dem Profil Übersicht und mindestens 8 pt ausgegeben wird
- **THEN** stehen alle 90 Tage auf jeder der zwei A4-Seiten und alle Vorgänge passen auf ein A3-Blatt

#### Scenario: Seitenwechsel
- **WHEN** mehrere Seiten notwendig sind
- **THEN** decken die Seiten den Zeitraum und alle sichtbaren Zeilen lückenlos ab und nutzen nach Möglichkeit Abschnittsgrenzen ohne zusätzliche Seite

#### Scenario: Meilenstein am Zeitfensterrand
- **WHEN** ein Meilenstein auf dem ersten Tag der Seite liegt und neben der Raute genügend Platz ist
- **THEN** bleibt seine Beschriftung sichtbar, während die Beschriftung eines am Seitenwechsel endenden Balkens auf der vorherigen Seite bleibt

#### Scenario: Wiederholte Namensspalte
- **WHEN** ein Plan einen Meilenstein am ersten Tag enthält und über mehrere Zeitabschnitte gedruckt wird
- **THEN** erscheinen der Name und die Abschnittsüberschriften auch auf den weiteren Seiten und die Raute nur im ersten Zeitabschnitt

#### Scenario: Letzter Balken mit innenliegendem Text
- **WHEN** der letzte Balken genau an der oberen Grenze des gewählten Zeitfensters endet und seine Beschriftung innen steht
- **THEN** bleiben die Anzahl Tage in der Ansicht und die Zeitangabe im Druck ohne zusätzlichen Randtag erhalten

#### Scenario: Eine Seite
- **WHEN** das Einpassen auf eine Seite kleinere Schrift erfordert
- **THEN** kann der Benutzer die tatsächliche Schriftgröße vor dem Druck erkennen

#### Scenario: Wochenplanung
- **WHEN** der Zeitbereich in der Wochenplanung auf mehrere Blätter verteilt wird
- **THEN** beginnt ein neuer Zeitabschnitt nach Möglichkeit an einem Montag, ohne die Seitenzahl zu erhöhen

### Requirement: Profile und Vorschau
Die Druckvorschau SHALL die Profile Übersicht, Wochenplanung, Detailplanung und Wandplan, alle Seiten als Miniaturen und eine Zoomsteuerung anbieten.

#### Scenario: Profilwechsel und Vorschauzoom
- **WHEN** der Benutzer das Profil wechselt, zu einer Miniatur springt und hineinzoomt
- **THEN** bleiben Bildschirmplan und Quelldatei unverändert und der Vorschauzoom verändert keine gedruckten Seiten

#### Scenario: Geteilte Zeilen und neue Dateiversion
- **WHEN** die Ansicht eingeklappte Abschnitte, eine Auswahl oder geteilte Zeilen enthält und während der Vorschau neu geladen wird
- **THEN** behält die Ausgabe die beim Öffnen sichtbare Fassung mit allen Anzeigeoptionen

### Requirement: Dokumentangaben
Der Renderer SHALL Titel, Zeitraum, Planversion, Datum, Seitennummer und ein optionales Firmenlogo für die Ausgabe unterstützen.

#### Scenario: Vertrauliche Angaben und Firmenlogo
- **WHEN** der Benutzer die Angaben oder das Logo hinzufügt und die Vorschau dann schließt
- **THEN** enthalten nur die gewünschten Druckseiten diese Angaben und keine der Eingaben gelangt in die Quelle, HTML-Kopien oder nachfolgende Projekte

#### Scenario: Lange Versionsangabe
- **WHEN** die Planversion zu breit für die Fußzeile ist
- **THEN** wird nur die Planversion gekürzt und Standdatum sowie Seitennummer bleiben vollständig lesbar

#### Scenario: Fehler bei der Bildauswahl
- **WHEN** ein ungültiges Bild ausgewählt wird
- **THEN** bleibt der Plan druckbar und der Benutzer kann die Ursache erkennen und ein anderes Bild wählen
