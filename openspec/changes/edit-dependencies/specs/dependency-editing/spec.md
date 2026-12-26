## ADDED Requirements

### Requirement: Beziehungen direkt im Diagramm bearbeiten
Der Renderer SHALL im Editiermodus die Wahl von Anfang–Anfang, Anfang–Ende, Ende–Anfang und Ende–Ende sowie das Lösen einer ausgewählten Verbindung ermöglichen.

#### Scenario: Bearbeitung in der Seitenleiste
- **WHEN** der Benutzer bei ausgeblendeter Seitenleiste die Bearbeitung mit E beginnt
- **THEN** öffnet sich die Leiste links und enthält Beziehungstyp, Rückmeldungen, Bestätigungen und Speichern, während die Zeitachse oben bleibt

#### Scenario: Anlegen
- **WHEN** der Benutzer den Typ wählt und zuerst den Vorgänger und danach den Nachfolger anklickt
- **THEN** richten sich die betroffenen Termine nach den gewählten Ankern und der Plan zeigt die Verbindung

#### Scenario: Auswahl und Löschen
- **WHEN** der Benutzer eine bestehende Verbindung auswählt und deren Entfernung bestätigt
- **THEN** bleibt der aktuelle Termin erhalten und die gewählte Verbindung entfällt

#### Scenario: Mehrfach gezeichneter Pfeil
- **WHEN** zwischen denselben Vorgängen mehr als ein Zeichenpfeil steht
- **THEN** löscht der Editor nur den Pfeil der ausgewählten Quellzeile und erhält benachbarte Kommentare

#### Scenario: Fehler vermeiden
- **WHEN** ein Duplikat, eine Selbstbeziehung, ein Zyklus oder eine nicht sicher darstellbare Änderung droht
- **THEN** bleibt der Plan unverändert und der Benutzer erhält eine Erklärung

### Requirement: Folgeaufgaben mitnehmen
Der Renderer SHALL Vorgänge mit ihren zeitlich abhängigen Nachfolgern über alle Ebenen verschieben.

#### Scenario: Verzögerung einer Kette
- **WHEN** ein Vorgang auf der Zeitachse oder per Tastatur verschoben wird
- **THEN** folgen Aufgaben und Meilensteine gemäß ihren Terminankern und unabhängige Termine bleiben erhalten

#### Scenario: Fester Maßstab beim Ziehen
- **WHEN** der Benutzer während einer Verschiebung eine Zoomgeste ausführt
- **THEN** bleiben Tagesbreite und Zieltermin der Vorschau bis zum Loslassen oder Abbruch von der Geste unberührt

#### Scenario: Nur über Pfeile verbundene Folgekette
- **WHEN** hinter einer Aufgabe ein Zeichenpfeil zu einem weiteren Zweig führt
- **THEN** verschiebt die Geste standardmäßig auch diesen Zweig genau einmal, sofern der Benutzer Zeichenpfeile nicht ausnimmt

#### Scenario: Abweichende Folgetermine
- **WHEN** ein fester Endpunkt, ein Arbeitstageabstand oder eine Pause die Verschiebung eines Nachfolgers verändert
- **THEN** zeigt der Entwurf die Zahl tatsächlich verschobener Vorgänge und listet die abweichenden Termine mit der jeweiligen Veränderung auf

### Requirement: Chronologisch sortierbare Ansicht
Der Renderer SHALL Aufgaben und Meilensteine auf Wunsch je Abschnitt und Unterabschnitt chronologisch anzeigen.

#### Scenario: Datumsänderung bei aktiver Sortierung
- **WHEN** ein Starttermin oder ein Meilenstein einen anderen Vorgang zeitlich überholt
- **THEN** passt sich seine Zeile automatisch an, ohne die Quelldatei umzusortieren oder Abschnittsgrenzen zu überschreiten

### Requirement: Entwürfe schützen
Der Renderer SHALL einen Entwurf bis zur ausdrücklichen Entscheidung des Benutzers von der Originaldatei trennen.

#### Scenario: Parallele Änderungen
- **WHEN** sich die Datei vor dem Speichern extern geändert hat
- **THEN** bleiben sowohl das externe Original als auch der lokale Entwurf erhalten und Auto-Reload liest die geänderte Datei nach dem Verwerfen auch bei unverändertem Zeitstempel neu

#### Scenario: Offline bearbeiten
- **WHEN** das Beispiel oder eine Momentaufnahme bearbeitet wird
- **THEN** kann der Benutzer eine PlantUML-Kopie herunterladen oder Änderungen zurücknehmen

#### Scenario: Druckvorschau bei einem offenen Entwurf
- **WHEN** der Benutzer den noch ungespeicherten Entwurf zum Drucken öffnet
- **THEN** übernimmt die Vorschau die sichtbaren Beziehungen und die gewählte Sortierung und lässt die Datei und die Rückgängig-Funktion unverändert

#### Scenario: Lesemodus
- **WHEN** der Editiermodus aus ist oder eine interaktive HTML-Kopie geöffnet wurde
- **THEN** bleiben die gewohnten Klickaktionen erhalten und die Datei wird nicht beschrieben
