## Context

Die Leseansicht und der externe Editor bleiben verfügbar. Der Benutzer möchte im Plan arbeiten und die Auswirkungen auf Folgeaufgaben sofort sehen. Der eigene Branch `feat/dependency-editor` baut auf dem Stand der Renderer-Roadmap auf.

## Decisions

- Eine Verschiebung umfasst standardmäßig auch über Zeichenpfeile erreichbare Zweige. Die Option **Pfeilziele mitziehen** lässt sich abwählen. Die Geste ändert dann nur zeitlich gekoppelte Vorgänge. Ein Zeichenpfeil selbst bleibt ohne Terminwirkung beim Lesen.
- **Chronologisch sortieren** ordnet die Anzeige nach dem frühesten sichtbaren Datum einer Zeile. Die Zuordnung gemeinsam dargestellter Vorgänge folgt immer der Quellreihenfolge. Ist ein Meilenstein ausgeblendet, übernehmen seine sichtbaren Zeilenpartner seinen Platz im Abschnitt. Abschnitte und Unterabschnitte bilden jeweils Grenzen. Unbekannte Termine stehen am Ende. Die Quelle und die Bedeutung von `then` bleiben unberührt.

- `E` oder **Bearbeiten** öffnet den Modus in der linken Seitenleiste. Dort stehen die Auswahl der Beziehung, die Vorschau, die Bestätigungen und die Speicherfunktionen. Der erste Klick im Plan wählt den Vorgänger, der zweite den Nachfolger. Die Buchstaben stehen in dieser Reihenfolge jeweils für Anfang oder Ende. Die Voreinstellung EA entspricht dem üblichen Anschluss nach einer Aufgabe.
- Die [PlantUML-Gantt-Dokumentation](https://plantuml.com/de/gantt-diagram) zeigt Startanker im Abschnitt über Abhängigkeiten und Endanker im komplexen Beispiel. Der Renderer verwendet für AA und EA den Start, für AE und EE das Ende des Nachfolgers. Endtermine sind intern exklusiv. Ein reiner Zeichenpfeil hat keine Terminwirkung.
- Der Parser liefert die Herkunft der betroffenen Anweisungen. Bei mehrfach gezeichneten Pfeilen identifiziert die Originalzeile den gewählten Pfeil. Die erste Definition eines Vorgangs bestimmt weiterhin seine Position im Abschnitt. Der erneut eingelesene Entwurf muss die beabsichtigte Änderung ergeben, einschließlich unveränderter Pausen und Reihenfolge. Ein eigenes Dateiformat würde die direkte Weiterverwendung der Pläne erschweren.
- Die Terminberechnung erfasst auch verdeckte Folgetermine. Die Vorschau zählt Vorgänge mit geändertem Anfang oder Ende. Unter **Termin- und Quelltextänderungen** stehen Abweichungen durch Pausen, Arbeitsabstände und gebundene Endpunkte sowie die geänderten Zeilen des Entwurfs.
- Beim Ziehen eines gebundenen Vorgangs ändert der Editor nach Möglichkeit den Abstand zum Vorgänger. Bei einem nicht sicher darstellbaren Abstand, etwa einem zusätzlichen Versatz bei festem Ende, bleibt der Entwurf unverändert. Neue Bindungen mit einem Meilenstein als Nachfolger sind auf EA beschränkt.
- Beim Lösen wird der aktuelle Termin festgehalten. Ein zusätzlicher Zeichenpfeil für dasselbe Paar kann getrennt entfernt werden. Bei mehrdeutigen Quellstellen, unzulässigen Zyklen oder nicht sicher darstellbaren Änderungen bleibt der Entwurf unverändert.
- Der Arbeitsstand bleibt bis zum Speichern lokal im Speicher. Dateiwechsel und automatisches Neuladen dürfen ihn nicht ersetzen. **Speichern** prüft die Ausgangsdatei und fordert erst dann Schreibzugriff an, wenn der Benutzer dies auslöst. Eine Kopie steht auch für die Offline-Demo zur Verfügung.

## Risks / Trade-offs

- Bei paralleler Bearbeitung kann die Quelldatei zwischen Prüfung und Abschluss des Schreibens geändert werden. Der Editor prüft den Inhalt direkt vor der Freigabe des Schreibvorgangs und bietet bei erkannten Konflikten eine Kopie an.
- Die vorhandene PlantUML-Teilmenge kann nicht jede freie Terminverschiebung ausdrücken. In solchen Fällen erhält der Benutzer einen Hinweis zum Lösen der Bindung. Abweichende Schreibweisen werden nicht erzeugt.
