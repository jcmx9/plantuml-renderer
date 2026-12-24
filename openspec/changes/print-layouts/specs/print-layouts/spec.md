## ADDED Requirements

### Requirement: Druckfläche und Aufteilung
Der Renderer SHALL A4, A3, A2, A1 und A0 quer als Blattgröße verwenden und die Mindestschrift in der automatischen Ausgabe einhalten.

#### Scenario: Wochenübergreifende Übersicht
- **WHEN** der Sprint-Beispielplan bei 100 Prozent mit dem Profil Übersicht und mindestens 8 pt ausgegeben wird
- **THEN** stehen alle 90 Tage auf jeder der zwei A4-Seiten und alle Vorgänge passen auf ein A3-Blatt

#### Scenario: Seitenwechsel
- **WHEN** mehrere Seiten notwendig sind
- **THEN** decken die Seiten den Zeitraum und alle sichtbaren Zeilen lückenlos ab und nutzen nach Möglichkeit Abschnittsgrenzen ohne zusätzliche Seite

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

#### Scenario: Fehler bei der Bildauswahl
- **WHEN** ein ungültiges Bild ausgewählt wird
- **THEN** bleibt der Plan druckbar und der Benutzer kann die Ursache erkennen und ein anderes Bild wählen
