## Context

Das automatische Datumsfenster und der Zoom lassen sich unabhängig voneinander einstellen. Chrome meldet beim Tippen auch unvollständige Jahreszahlen.

## Decisions

Die geladene Datei bestimmt die Ansicht. Ihr Handle steht auch bei blockiertem Speicher zur Verfügung. Der Dateiname bleibt der Schlüssel für gespeicherte Einstellungen. Ein Reload darf den aktuellen Zoom behalten, auch wenn die letzte Änderung noch nicht gespeichert wurde. Im Fit-Modus berechnet die Anwendung die Skala erneut.

Beide Felder verwenden dieselbe Prüfung. Unfertige Jahreszahlen dürfen bis zum Verlassen des Felds stehen bleiben. Abgelehnte Eingaben ändern weder Zeitraum noch Zoom. Der Smoke-Test erlaubt nur für die lokale Zusatzdatei ein Überspringen.
