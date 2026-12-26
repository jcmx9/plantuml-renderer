## Why

Beim Zoomen geht die Stelle im Projekt verloren. Die Schaltflächen ändern bisher den Maßstab ohne die Scrollposition nachzuführen. Die Radgeste hängt vom getroffenen SVG-Element ab. Außerdem verteilen sich die Funktionen für die Ansicht über zwei Bereiche.

## What Changes

- Die Zeitachse behält beim Zoomen den Tag in der Mitte oder unter dem Zeiger bei. Die Höhe der Zeitachse darf wechseln, ohne die Aufgabe aus dem Blick zu schieben.
- Die linke Leiste bündelt Suche, Treffer, Details, Anzeige, Kennzahlen und Präsentation. Der Plan nutzt die volle Höhe ab der Zeitachse. Das Layout mit großer Schrift bekommt eine eindeutige Bezeichnung.

## Capabilities

### New Capabilities

- `plan-navigation` stellt stabile Zoompositionen und einen gemeinsamen Ort für die Anzeigeoptionen bereit.

## Impact

Die Änderungen gelten für die lokale Anwendung und für neu exportierte interaktive Pläne. Die Quelldatei bleibt unverändert.
