## ADDED Requirements

### Requirement: Diagnose und Weitergabe
Der Renderer MUST ursprüngliche Zeilen anzeigen und Exporte auf den gewählten Inhalt begrenzen.

#### Scenario: Fehlende Referenz
- **WHEN** eine Referenz nach einem mehrzeiligen Kommentar fehlt
- **THEN** führt die Diagnose zur richtigen Originalzeile und zur betroffenen Aufgabe

#### Scenario: Grafik ohne eingebetteten Quelltext
- **WHEN** bei ausgeblendeten Notizen eine SVG- oder PNG-Datei erzeugt wird
- **THEN** enthält sie weder Quelltext noch Notizmetadaten oder fremde Dateinamen

#### Scenario: Eindeutige HTML-Ausgabe
- **WHEN** der Benutzer die Ausgabe in der App oder einer weitergegebenen Kopie öffnet
- **THEN** steht genau eine HTML-Ausgabe mit vollständiger Bedienung der Leseansicht zur Verfügung

#### Scenario: Interaktive Kopie
- **WHEN** eine interaktive Kopie separat geöffnet wird
- **THEN** enthält sie die gewählte Quelle mit der exportierten Ansicht und benötigt keinen Zugriff auf die Arbeitsdateien

#### Scenario: Erneute Weitergabe
- **WHEN** der Benutzer in einer Kopie die Ansicht anpasst und erneut HTML mit Bedienung wählt
- **THEN** bleiben Quelle, aktuelle Einstellungen und Bedienung erhalten

#### Scenario: Fehlgeschlagene Verarbeitung
- **WHEN** nach einem Fehler noch die vorige Grafik sichtbar ist
- **THEN** bleibt die Ausgabe gesperrt, bis Grafik und Quelle wieder übereinstimmen

#### Scenario: Ausgeblendete Diagnose
- **WHEN** der Benutzer die Diagnose schließt
- **THEN** verschwinden Banner, Quellvorschau und Fehlermarkierungen bis zum nächsten Laden

### Requirement: Navigation und Analyse
Der Renderer MUST den Plan lokal öffnen, durchsuchen und die zeitlichen Auswirkungen nachvollziehbar darstellen.

#### Scenario: Suche außerhalb der Ansicht
- **WHEN** ein Treffer außerhalb des Zeitfensters in einer eingeklappten Sektion liegt
- **THEN** lässt er sich zeigen und die vorherige Ansicht wiederherstellen

#### Scenario: Terminrisiken
- **WHEN** eine Aufgabe auf einer kürzeren Seitenkette liegt
- **THEN** zeigt der Renderer ihren komponentenbezogenen Puffer und hebt auf Wunsch die Nachfolger hervor

#### Scenario: Unvollständige Angaben
- **WHEN** keine Fortschrittsangabe oder keine belastbare Terminkette vorliegt
- **THEN** fließt ein fehlender Fortschritt nicht als null Prozent in die Auswertung ein und ein unbekannter Puffer bleibt ohne Zahlenwert

#### Scenario: Zeitfenster
- **WHEN** der Benutzer nach dem Zoomen oder Scrollen blättert
- **THEN** bleibt die Anzahl Tage je Schritt über Monats-, Quartals- und Jahresgrenzen gleich

#### Scenario: Einzeldatei und Dateiwechsel
- **WHEN** eine Datei geöffnet oder abgelegt wird
- **THEN** ist erkennbar, ob automatische Aktualisierung verfügbar ist, und frühere Lesevorgänge überschreiben keine neuere Auswahl

### Requirement: Lesbare Ausgabe
Der Renderer MUST eine tastaturbedienbare Ansicht, Präsentation und lesbare Druckaufteilung bieten.

#### Scenario: Großer Plan
- **WHEN** ein Plan die verfügbare Fläche bei der gewählten Mindestschrift überschreitet
- **THEN** zeigt die automatische Vorschau mehrere beschriftete Seiten an

#### Scenario: Abhängigkeiten
- **WHEN** eine Verbindung an benachbarten Balken und deren Beschriftungen vorbeiführt
- **THEN** wählt der Renderer bei geraden und abgerundeten Pfeilen eine verfügbare freie Spur

#### Scenario: Tastatur und Scrollen
- **WHEN** die Achsen beim Scrollen sichtbar bleiben und der Plan neu gezeichnet wird
- **THEN** entstehen keine doppelten Tabstopps und der Fokus bleibt beim zugehörigen Element

#### Scenario: Präsentation
- **WHEN** die Präsentation beendet wird
- **THEN** kehrt der Renderer zur gewählten Ansicht des aktuellen Plans zurück
