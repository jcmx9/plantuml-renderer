# PlantUML Gantt Renderer

> Aktuelle Version: **v26.12.4** (2026-12-23) · English version: [README.en.md](README.en.md)

Öffne `plantuml-renderer.html` im Browser, um [PlantUML-Gantt-Pläne](https://plantuml.com/de/gantt-diagram) anzusehen, Termine zu verschieben und Abhängigkeiten zu bearbeiten. Alles läuft lokal ohne Java oder PlantUML-Server. Die Datei bleibt eine normale `.puml`, die du auch in deinem Texteditor bearbeiten kannst.

[Beispielplan](example.puml) · [Produkt-Roadmap](openspec/roadmap.md) · [Umsetzung und Prüfungen](openspec/changes/plan-renderer-roadmap/tasks.md)

![Projektübersicht mit ausgewählter Aufgabe und ihren Abhängigkeiten](screenshot.png)

## Features

### Pläne öffnen und prüfen

- **Datei öffnen** lädt einen Plan. Du kannst auch eine einzelne `.puml`-Datei ins Fenster ziehen oder über **Ordner wählen** zwischen Dateien wechseln. **Beispiel ansehen** funktioniert offline.
- **Auto-Reload** prüft bei aktivem Lesezugriff jede Sekunde, ob sich die Datei geändert hat. Bei einer **Momentaufnahme** lädst du Änderungen durch erneutes Öffnen. **Zuletzt** öffnet die letzte verknüpfte Datei nach Freigabe.
- **Diagnose** trennt Fehler, Terminkonflikte und Hinweise. Klicke einen Eintrag an, um die Originalzeile und die betroffene Aufgabe zu sehen. Bei unvollständigen Eingaben bleiben auflösbare Teile sichtbar. Das Schließen des Banners blendet auch die Fehlermarkierungen bis zum nächsten Laden aus.
- Bei einem schweren Fehler bleibt die letzte Grafik stehen. Die Ausgabe ist gesperrt, bis Quelle und Grafik wieder zusammenpassen.

### Visualisierung

- **Standard, Kompakt, Große Schrift, Druck und Hoher Kontrast** ändern Schrift, Zeilenhöhen und Farben. Individuelle Farben aus dem Plan bleiben erhalten.
- Die **Zeitachse** passt sich dem Zoom an. Sie zeigt je nach Maßstab Jahre, Quartale, Monate, Kalenderwochen, Tage, Projekttage oder Wochentage. Kopf und linke Spalte bleiben beim Scrollen sichtbar.
- Schattierungen zeigen arbeitsfreie Tage, eine Linie markiert heute. Notizen erscheinen rechts als Vorschau. Die vollständige Notiz steht im Tooltip, auch bei ausgeblendeter Notizspalte.
- **Abhängigkeiten** lassen sich mit geraden oder abgerundeten Verbindungen anzeigen. Die Linien weichen Balken, Rauten und Außenbeschriftungen nach Möglichkeit aus.
- **Alle Terminpfeile** zeigt auch Bindungen ohne eingezeichneten Pfeil. **Chronologisch sortieren** ordnet die Zeilen in jedem Abschnitt und Unterabschnitt automatisch nach ihrem frühesten Termin. Bei Gleichstand gilt die Quellreihenfolge. Unbekannte Termine folgen am Schluss. Gemeinsam dargestellte Vorgänge bleiben zusammen.

### Abhängigkeiten und Termine bearbeiten

Drücke **E** oder wähle links unter dem Suchfeld **Bearbeiten**. **E** öffnet auch eine eingeklappte Seitenleiste. Dort wählst du die Beziehung und kannst Änderungen prüfen, zurücknehmen und speichern. Klicke im Plan zuerst den Vorgänger und dann den Nachfolger an. **Umschalt+Klick** auf den Vorgänger startet direkt aus der Leseansicht. Mit der Tastatur wählst du einen Vorgang über Tab und Eingabe oder Leertaste.

| Typ | Vorgänger | Nachfolger |
|---|---|---|
| EA | Ende | Anfang |
| AA | Anfang | Anfang |
| EE | Ende | Ende |
| AE | Anfang | Ende |

- **Lösen** geht per Klick auf einen Pfeil und Bestätigung. Dabei bleiben die aktuellen Termine erhalten. Liegen Terminbindung und Zeichenpfeil übereinander, kannst du auch nur den Zeichenpfeil löschen. **Esc** bricht die Auswahl oder das Ziehen ab.
- **Verschieben** geht durch Ziehen eines Balkens oder einer Raute und mit **← / →** in Tagesschritten. Beim Ziehen bleibt der Zoom bis zum Loslassen fest. Die Terminberechnung folgt der ganzen Kette. **Pfeilziele mitziehen** nimmt zusätzlich Zweige mit, die allein über Zeichenpfeile verbunden sind. Schalte die Option aus, um nur Terminbindungen zu folgen.
- **Termin- und Quelltextänderungen** zeigt, welche Zeilen sich ändern und welche Termine beim letzten Verschieben wegen Pausen, Arbeitsabständen oder festen Enden anders folgen. **Strg+Z** oder **⌘Z** nimmt bis zu 50 Schritte im offenen Entwurf zurück.
- Ein neuer Anschluss an einen Meilenstein als Nachfolger ist mit EA möglich. Löse eine bestehende Bindung zuerst, wenn du den Typ ändern möchtest oder sich der gewünschte Abstand nicht sicher als PlantUML ausdrücken lässt. Bei mehrdeutigen Angaben bleibt die Quelle erhalten.
- Während der Bearbeitung pausieren Dateiwechsel und Auto-Reload. **Speichern** (**Strg+S** oder **⌘S**) fordert Schreibzugriff an. Bei erkannten externen Änderungen bleibt der Entwurf für **Kopie herunterladen** verfügbar. In der Demo oder einer Momentaufnahme lädt das Tastenkürzel eine `.puml`-Kopie herunter. **Übernehmen** hält Änderungen dort nur im Arbeitsspeicher. Interaktive HTML-Kopien sind zum Lesen und Weitergeben gedacht.
- **Druckvorschau / PDF** zeigt auch ungespeicherte Änderungen. Sie übernimmt die sichtbaren Beziehungen und die gewählte Sortierung. Beim Schließen bleibt der Entwurf zum Weiterbearbeiten erhalten.

### Suchen und navigieren

- **Strg+F** oder **⌘F** öffnet die Suche links, auch bei eingeklappter Seitenleiste. Suche nach Anzeigenamen, Aliasen, Abschnitten und optional in Notizen. Unter dem Suchfeld stehen die Treffer und die Details zur Auswahl. Eingabe oder ↓ springt vor, Umschalt+Eingabe oder ↑ zurück. Die Suche öffnet eingeklappte Abschnitte und erreicht Ziele außerhalb des aktuellen Zeitfensters. **Esc** stellt die vorige Ansicht wieder her.
- **Von** ist der erste Tag, **Bis** die exklusive obere Grenze. Du kannst bis zu 3.650 Tage einstellen. Die Tageszahl unter den Zoomknöpfen zeigt die Schrittweite. Mit den Pfeilen blätterst du um diesen Zeitraum. **Heute** zentriert den aktuellen Tag. **Gesamt** passt das ganze Projekt an die Fensterbreite an.
- **+**, **−** und **100 %** halten den Tag in der Mitte der sichtbaren Zeitachse. **Strg+Mausrad** zoomt am Mauszeiger. Am Rand kannst du direkt zurückzoomen, um deine Stelle wiederzufinden. Unter den Tasten steht der aktuelle Maßstab. 100 % entsprechen 14 Pixeln pro Tag. Beim Neuladen derselben Datei bleiben Zoom und eingeklappte Abschnitte erhalten.
- **Tab** erreicht Abschnitte, Aufgaben, Meilensteine und Links. Eingabe oder Leertaste klappt einen Abschnitt um oder wählt eine Aufgabe aus. Ein Klick fixiert die Hervorhebung, ein zweiter Klick oder Esc hebt sie auf.
- Links unter **Darstellung** vergrößert das Layout **Große Schrift** die Ansicht mit allen Bedienelementen. **Präsentieren** blendet Seitenleiste und Diagnose aus und wechselt nach Möglichkeit ins Vollbild. Mit **Präsentation beenden** unter dem Plan oder Esc kehrst du zur vorherigen Ansicht zurück.

### Termine beurteilen

- Unter **Darstellung → Kennzahlen** kannst du den Plan mit einem Klick auf eine Zahl filtern. Die Liste zeigt bis zu drei kommende Meilensteine. Als überfällig gelten nur Aufgaben mit verstrichenem Endtag und ausdrücklich angegebenem Fortschritt unter 100 %. Ohne Fortschrittsangabe bleibt der Status unbekannt.
- Wähle eine Aufgabe und unter **Fokus** direkte Nachbarn, alle Vorgänger, alle Nachfolger oder beide Ketten. Durchgezogene Linien zeigen zeitliche Beziehungen, gestrichelte rein visuelle Pfeile. Die Zeilen bleiben an ihrem Platz.
- **Kritischer Pfad (BETA)** markiert kritische Aufgaben rot und knappen positiven Puffer orange gestrichelt. Die Schwelle ist einstellbar. Details zeigen Gesamtpuffer, späteste Termine und bestimmende Nachfolger.
- Die Berechnung verwendet Kalendertage, bestehende Dauern und Abstände bis zum Ende der jeweiligen zusammenhängenden Teilkette. Sie plant Pausen, arbeitsfreie Tage und Fixtermine bei einer Verschiebung nicht neu. Fehlt eine belastbare Ende-Start-Kette, zeigt der Renderer keinen Zahlenwert.

### Weitergeben und drucken

| Ausgabe | Enthaltene Informationen |
|---|---|
| **HTML mit Bedienung** | Suche, Zoom, Schalter und erneuter interaktiver Export bleiben in der Kopie verfügbar. Sie enthält die **vollständige Quelle** mit Kommentaren, Links und ausgeblendeten Notizen. Dateiliste und Ordnerzugriff bleiben lokal. |
| **SVG** | Die Grafik der aktuellen Ansicht mit sichtbaren Namen, Notizvorschauen und Hervorhebungen. Quelltext, Linkziele, Dateiliste, ausgeblendete Notizen und Tooltip-Metadaten entfallen. |
| **PNG** | Dieselbe Grafik als Bild, bis zu vierfach aufgelöst. Große Pläne werden auf ein für die Bildausgabe geeignetes Maß verkleinert. |
| **Druckvorschau / PDF** | A4 bis A0 quer. Die Vorschau hält die aktuelle Ansicht samt Zeitraum, Auswahl und eingeklappten Abschnitten fest. Jede Seite wiederholt Zeitachse und Zeilennamen. |

Prüfe vor der Weitergabe, ob die sichtbaren Beschriftungen und Notizen für die Empfänger bestimmt sind.

### Einen Projektplan als PDF speichern

Öffne **Druckvorschau / PDF** und wähle ein Profil. Papier und Mindestschrift kannst du anschließend ändern. Die Vorschau zeigt die tatsächliche Seitenzahl und die kleinste Schrift im Plan. Bei der Sprint-Demo mit 100 % Zoom und Standardlayout ergibt die Übersicht zwei Seiten auf A4 oder eine auf A3.

| Profil | Vorgabe | Aufteilung |
|---|---|---|
| Übersicht | A4 · 8 pt | Passt möglichst den ganzen Zeitraum in die Blattbreite ein. |
| Wochenplanung | A4 · 9 pt | Lässt Platz für Kalenderwochen und trennt möglichst zum Montag. |
| Detailplanung | A3 · 9 pt | Zeigt einzelne Tage. |
| Wandplan | A1 · 14 pt | Nutzt große Schrift zum Lesen aus der Entfernung. |

- **Automatisch** zeichnet die Zeitachse für das Blatt neu. **Bildschirmmaßstab** übernimmt die Tagesbreite aus der Ansicht. Beide teilen den Plan bei Bedarf zwischen ganzen Tagen und Zeilen auf. Bei gleicher Seitenzahl haben Abschnittsgrenzen Vorrang. Bei mehr als 80 Seiten hilft größeres Papier oder eine kleinere Mindestschrift.
- **Eine Seite** passt die gesamte Ansicht auf ein Blatt ein. Dabei kann die Schrift sehr klein werden.
- **Miniaturen**, Seitenauswahl, Bild auf/ab und Zoom steuern nur die Vorschau. Gedruckt werden alle Seiten. Ändert sich die Quelldatei, öffne für den neuen Stand die Vorschau erneut.
- **Kopf- und Fußzeile** zeigen auf Wunsch Projekttitel, Zeitraum je Seite, Planversion, Stand und Seitenzahl. Bei wenig Platz wird die Planversion gekürzt, damit Stand und Seitenzahl lesbar bleiben. Als Stand ist das heutige Datum vorbelegt. Lösche das Datum, um es wegzulassen. Ein lokales Logo (PNG oder JPEG bis 4 MB) wird als Bild eingefügt. Logo und Eingaben gelten nur für die geöffnete Vorschau.
- Wähle **Drucken / PDF speichern** und im Druckdialog **Als PDF speichern**. Übernimm das Papierformat, prüfe den Maßstab von 100 % und schalte die Kopf- und Fußzeilen des Browsers aus.

### Lokale Einstellungen

Der Browser merkt sich nach Möglichkeit Verzeichnis- und Dateizugriff, Layout, Schalter und Puffergrenze. Zeitfenster, Zoom und eingeklappte Abschnitte werden nach Dateiname gespeichert. Bei blockiertem Speicher kannst du weiterarbeiten. Interaktive Kopien laden ihre Ansicht aus der Datei. Die optionale Schrift Source Sans 3 stammt von Google Fonts. Offline nutzt die Anwendung eine Systemschrift.

---

## Installation & Start

### Bootstrap (macOS/Linux, empfohlen)

Ein Befehl für Installation **und** Update — klont nach `~/.local/share/plantuml-renderer` bzw. aktualisiert eine bestehende Installation per `git pull`:

```bash
curl -fsSL https://raw.githubusercontent.com/jcmx9/plantuml-renderer/main/scripts/install.sh | bash
```

Anderes Zielverzeichnis: `PLANTUML_RENDERER_DIR=/pfad/zum/ziel` vor `bash` setzen (`… | PLANTUML_RENDERER_DIR=/pfad bash`). Voraussetzung: `git`.

Starten (lokaler Python-Webserver im Installationsverzeichnis, öffnet den Browser):

```bash
~/.local/share/plantuml-renderer/scripts/serve.sh            # Port 8000
PORT=8080 ~/.local/share/plantuml-renderer/scripts/serve.sh  # anderer Port
```

Der Server lauscht nur auf `127.0.0.1`; beenden mit Strg+C. Voraussetzung: `python3`.

### Holen via Git (manuell — Updates per `git pull`)

```bash
# einmalig klonen (in den aktuellen Pfad; Verzeichnis sollte leer sein)
git clone https://github.com/jcmx9/plantuml-renderer.git .
# alternativ SSH: git clone git@github.com:jcmx9/plantuml-renderer.git .

# später aktualisieren
git pull
```

### Alternative: Direkt-Download

Letztes Release-Asset (`plantuml-renderer.html`) von [github.com/jcmx9/plantuml-renderer/releases/latest](https://github.com/jcmx9/plantuml-renderer/releases/latest) herunterladen — keine weiteren Dateien nötig. Direkter Link auf die jeweils aktuelle Datei:

```bash
curl -fLO https://github.com/jcmx9/plantuml-renderer/releases/latest/download/plantuml-renderer.html
```

```powershell
Invoke-WebRequest https://github.com/jcmx9/plantuml-renderer/releases/latest/download/plantuml-renderer.html -OutFile plantuml-renderer.html
```

> **Achtung:** Nicht die GitHub-Ansicht der Datei (`github.com/…/blob/main/plantuml-renderer.html`) per „Seite speichern unter" sichern — das speichert die GitHub-Webseite (mehrere MB, voller `<link rel="dns-prefetch">`/`modulepreload`-Elemente) statt des Renderers. Lokal geöffnet lädt sie massenhaft GitHub-Ressourcen nach und endet in *„Whoa there! You have triggered an abuse detection mechanism."* Die echte Datei beginnt mit `<!DOCTYPE html>` / `<html lang="de">`.

---

### Variante 1: Doppelklick (einfachste Form)

```bash
open plantuml-renderer.html      # macOS
xdg-open plantuml-renderer.html  # Linux
start plantuml-renderer.html     # Windows
```

Falls der Browser den direkten Dateizugriff einschränkt, öffne eine Momentaufnahme oder nutze den lokalen Server.

### Variante 2: Lokaler Python-Webserver (empfohlen)

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Dann im Browser öffnen:

```
http://localhost:8000/plantuml-renderer.html
```

Für Ordnerzugriff und automatische Aktualisierung empfehlen wir einen aktuellen Chromium-Browser. Die Oberfläche zeigt den verfügbaren Zugriffsmodus an.

### Erste Schritte

1. Klicke **Beispiel ansehen** und suche nach `middle`.
2. Wähle **Alle Vorgänger** unter **Fokus** und verfolge die Abhängigkeiten. Esc stellt die vorige Ansicht wieder her.
3. Drücke **E**, wähle **EA** und klicke auf **Spike T+0** und **Spike T+10**. Ziehe den ersten Balken nach rechts. Beide Termine folgen. Probiere **Rückgängig** und **Verwerfen** aus.
4. Öffne eine eigene Datei oder wähle einen Ordner. Bei aktivem Auto-Reload siehst du nach dem Verlassen des Editiermodus auch Änderungen aus deinem Texteditor.

---

## Kurzreferenz

### Pflichtrahmen

```puml
@startgantt
title Projektname
Project starts 2026-01-01

@endgantt
```

### Nicht-Arbeitstage

```puml
saturday are closed
sunday are closed
```

### Tasks

| Schlüsselwort | Beispiel |
|---|---|
| Absoluter Start + Dauer | `[Name] starts 2026-01-05 and lasts 5 days` |
| Absoluter Start + Ende | `[Name] starts 2026-01-05 and ends 2026-01-10` |
| Nur Dauer (ab `Project starts`) | `[Name] lasts 3 days` |
| Relativ zu Vorgänger | `[B] starts at [A]'s end and lasts 2 days` |
| Mit Offset | `[B] starts at [A]'s end + 2 days and lasts 5 days` |
| Direkte Nachfolge | `then [Name] lasts 3 days` |
| Alias (Referenzschlüssel) | `[Langer Name] as [alias] lasts 1 week` |

> `lasts` und `requires` sind Synonyme.

### Meilensteine

```puml
[M] happens 2026-06-30
[M] happens at [Task]'s end
[M] happens at [Task]'s end + 5 days
[M] happens on 3 days after [Task]'s end
```

### Abhängigkeitspfeile

```puml
[A] -> [B]
```

Zeigt einen visuellen Pfeil; verschiebt **kein** Datum. Für echte Terminabhängigkeit `starts at [A]'s end` verwenden.

### Modifier

```puml
[Task] is colored in #2980b9
[Task] is colored in #2980b9/white
[Task] is 75% completed
```

### Gliederung & Kommentare

```puml
-- Phase 1 --
-- Detail [2] --
' Einzeiliger Kommentar
/' Block-
   Kommentar '/
```

### Notizen

```puml
[Task] lasts 3 days
note bottom
Erste Zeile.
Zweite Zeile.
end note
```

### Minimalbeispiel

```puml
@startgantt
title Sprint Q3
Project starts 2026-07-01
saturday are closed
sunday are closed

-- Planung --
[Kickoff]     as [ko]  lasts 1 day
[Tech-Spec]   as [ts]  starts at [ko]'s end and lasts 3 days

-- Umsetzung --
[Backend-API] as [api] starts at [ts]'s end and lasts 10 days
[Frontend]    as [fe]  starts at [ts]'s end and lasts 8 days

[api] is 50% completed
[api] -> [fe]

[Abnahme] happens at [api]'s end

@endgantt
```

---

## PlantUML-Syntax-Referenz

Diese Tabelle zeigt **alle Konstrukte, die der Renderer unterstützt**. Alles, was hier nicht steht, wird stillschweigend ignoriert oder als Warnung gemeldet. Die Reihenfolge entspricht dem Layout im Chart (Source-Order = Zeilen-Order).

### Projekt-Rahmen

| Syntax                                  | Wirkung                                                                      |
| --------------------------------------- | ---------------------------------------------------------------------------- | --- | -------------------------------------------- |
| `@startgantt` / `@enduml` / `@endgantt` | Diagramm-Klammer (ignoriert, akzeptiert für PlantUML-Kompatibilität).        |
| `title Projektbezeichnung`              | Titel oben in der Label-Spalte des SVG-Headers.                              |
| `Project starts 2026-01-01`             | Anker für `[X] lasts N days`-Tasks und für die Projekttag-Skala (`T1, T2…`). |
| `saturday are closed`                   | Wochentag als Nicht-Arbeitstag (`monday                                      | …   | sunday`). Wird in`addWorkDays` übersprungen. |
| `2026-12-25 is closed`                  | Einzelner Kalendertag als Nicht-Arbeitstag (gleiches Verhalten).             |
| `2026-12-24 to 2026-12-26 are closed`   | Datums-Bereich als Nicht-Arbeitstage (Range expandiert in `closedDates`).    |
| `2026-05-23 is open`                    | Reopen-Override: einzelner Tag bleibt offen, auch wenn z. B. `saturday are closed` greift. |

### Tasks

| Syntax                                                      | Bedeutung                                          |
| ----------------------------------------------------------- | -------------------------------------------------- |
| `[Name] starts 2026-01-01 and ends 2026-01-10`              | Absolute Start- und End-Daten; der Endtag zählt mit (wie in PlantUML). |
| `[Name] starts 2026-01-01 and lasts 5 days`                 | Absoluter Start und Dauer in Kalendertagen, zuzüglich individueller Pausen. |
| `[Name] starts 2026-01-01` | Starttermin mit separater Dauerzeile für denselben Vorgang. Ohne Dauer gilt ein Tag. |
| `[Name] starts 2026-01-01 and lasts 2 weeks`                | Dauer in Wochen (= 14 Tage).                       |
| `[Name] requires 1 week and 4 days`                         | Compound-Duration (= 11 Tage; PlantUML-Doku-Standard). |
| `[A] requires 5 days then [B] requires 3 days`              | Single-Line-Chaining: zwei Tasks in einer Zeile.   |
| `[A] requires 5 days then` (mit Folge-Zeile)                | Multi-Line-Succession: `then` am Zeilenende, nächste Zeile ist Nachfolger. |
| `[Name] starts D+5 and requires 3 days`                     | `D+n`-Notation: relative zu `Project starts` (D+0). |
| `[Name] ends D+10 and requires 2 days`                      | `D+n` auch im `ends`-Kontext.                       |
| `[Name] ends 2026-07-15`                                    | Standalone-`ends` — Start ergibt sich aus Default-Dauer 1. |
| `[Name] ends 2026-07-20 and requires 5 days`                | `ends`-Anker mit Dauer: Start rückwärts berechnet.  |
| `[Span] occurs from [M1] to [M2]`                           | Task-Span zwischen zwei Milestones (oder Tasks).    |
| `[Name] lasts 5 days`                                       | Implizit ab `Project starts`.                      |
| `then [Name] lasts 3 days`                                  | Beginnt direkt nach dem zuletzt definierten Task.  |
| `[Name] starts at [Other]'s end and lasts 3 days`           | Relative Abhängigkeit auf das Ende von `[Other]`.  |
| `[Name] starts at [Other]'s end + 2 days and lasts 5 days`  | Mit Offset (`+ N days/weeks`).                     |
| `[Name] starts at [Other]'s start and lasts 4 days`         | Beginnt zeitgleich mit `[Other]`.                  |
| `[Name] starts 3 days after [Other]'s end and lasts 2 days` | Alternative Schreibweise mit `N days/weeks after`. Offset **kalendarisch** (PlantUML-Spec). |
| `[Name] starts 3 working days after [Other]'s end and lasts 2 days` | Wie zuvor, aber Offset zählt nur Arbeitstage (überspringt closed-Tage). |
| `[Name] starts at [Other]'s end and ends 2026-04-30`        | Mischung relativ-/absolut-Ende.                    |
| `[Name] starts 1 day before [Other]'s start`                | Backward-Constraint (relativer Start vor Pivot).   |
| `[Name] starts 2 days before [Other]'s end and lasts 5 days` | Backward + Dauer.                                  |
| `[Name] requires 5 days and ends at [Other]'s end`          | Dauer + End-Anker (Start rückwärts berechnet).     |
| `[Name] starts 1 day before [Y]'s start and ends at [Y]'s end` | Start- und End-Anker kombiniert (Doku-Beispiel). |

> **Synonym:** `requires` ist überall ein 1:1-Ersatz für `lasts` (PlantUML-Doku-Standard). Beispiel: `[Name] requires 5 days` ≡ `[Name] lasts 5 days`.

### Meilensteine

| Syntax                                     | Bedeutung                        |
| ------------------------------------------ | -------------------------------- |
| `[Done] happens 2026-06-30`                | Milestone an absolutem Datum.    |
| `[Done] happens at [X]'s end`              | Am Ende eines Tasks.             |
| `[Done] happens at [X]'s end + 5 days`     | Mit positivem Offset.            |
| `[Done] happens at [X]'s start`            | Am Anfang eines Tasks.           |
| `[Done] happens on 3 days after [X]'s end` | Alternative Offset-Schreibweise. |
| `[Kickoff] happens on 5 days before [X]'s start` | Backward-Form (PlantUML-doku-belegt, nur für Milestones). |

### Abhängigkeitspfeile

| Syntax       | Bedeutung                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[A] -> [B]` | Visueller Pfeil von Task A nach Task B im Chart; zusätzlich CPM-Kante. Verschiebt **kein** Datum. Für echte Constraints `[B] starts at [A]'s end …` verwenden. |

### Modifier (auf zuletzt definiertes Item)

| Syntax                                 | Bedeutung                                                                                                                               |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `[A] is colored in #2980b9`            | Bar-/Diamond-Fill. Hex-Farbe.                                                                                                           |
| `[A] is colored in #2980b9/white`      | Fill plus Textfarbe (`/` als Trenner).                                                                                                  |
| `[A] is 75% completed`                 | Progress-Overlay (halbtransparenter dunkler Block auf der Bar).                                                                         |
| `[A] links to [[https://example.com]]` | Hyperlink auf Bar/Milestone und Label-Spalten-Text. Öffnet im neuen Tab. **Doppelte** eckige Klammern um die URL (PlantUML-Konvention). |
| `[B] displays on same row as [A]` | Task/Milestone B teilt sich die Y-Zeile mit A (kein eigenes Label, eigene Bar). |
| `[A] pauses on 2026-06-15`             | Pause-Tag (PlantUML-Direktive). Task-Ende verschiebt sich um die Pause-Tage nach hinten. |
| `[A] pauses on monday`                 | Pause-Wochentag — alle Vorkommen werden im Task-Zeitraum übersprungen. |

### Strukturierung

| Syntax                          | Bedeutung                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `-- Phase 1 --`                 | Section-Header (dunkler Balken über volle Breite). **Klickbar** → ein-/ausklappbar.              |
| `-- Detail [2] --`              | Subsection (heller Balken, schmaler Akzent). Nicht klickbar, aber wird mit Section ausgeblendet. |
| `[Display] as [alias] starts …` | Alias-Trick: `[alias]` ist die referenzierbare ID, `Display` der angezeigte Label-Text.          |

### Kommentare (intern, nicht gerendert)

| Syntax                       | Bedeutung                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| `' Kommentar bis Zeilenende` | Einzeiliger Code-Kommentar (PlantUML-Konvention). Hat keinen Einfluss auf den Render. |
| `/' Block-Kommentar '/`      | Mehrzeiliger Block-Kommentar; alles dazwischen wird ignoriert.                        |

### Diagramm-Notizen (im Chart sichtbar)

| Syntax                            | Bedeutung                                                                                                                                                                                                                                 |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `note bottom` `…Text…` `end note` | Mehrzeilige Notiz nach einem Task/Milestone. Hängt automatisch am zuletzt definierten Task/Milestone, wird in der rechten Notiz-Spalte als erste Zeile + `…` gerendert; der Tooltip beim Hover zeigt den vollen Text mit Zeilenumbrüchen. |

### Tipps zur Praxis

- **Reihenfolge.** In der Voreinstellung gilt die Quellreihenfolge. Die chronologische Ansicht lässt den Quelltext und die Bedeutung von `then` unverändert.
- **Aliasse für lange Namen:** `[Implementierung der Auth-Komponente] as [auth] starts …` macht spätere Referenzen kurz.
- **Zeitliche Abhängigkeiten** steuern den Plan. Ein visueller Pfeil allein verschiebt keine Termine.

---

## Versionierung

Mit dem Speichern oder Übernehmen endet die Rückgängig-Liste. Für dauerhafte Versionen eignet sich Git.

1. `.puml`-Ordner mit `git init` zum Repo machen.
2. In einem Editor mit Git-Panel arbeiten — **VSCodium** (FOSS-Build von VSCode, mit PlantUML-Extension + eingebauter Source-Control-Tab), VSCode oder JetBrains IDEs sind alle geeignet.
3. Beim Speichern committen wenn Meilenstein erreicht; `git push` für Backup/Sync.
4. Alte Version anschauen: `git checkout <commit> -- file.puml` → Renderer pollt, rendert automatisch.

Diese Trennung "Renderer = View, Git = Verwalter" hält den Renderer schlank und nutzt etablierte Tools.

---

## Beispiel-Datei

[Lichterfest am See](examples/lichterfest.puml) zeigt die Vorbereitung eines Festivals mit 12 Aufgaben und 4 Meilensteinen. Öffne den Plan und wähle **HTML mit Bedienung**, um eine interaktive Kopie weiterzugeben.

Im Repo liegt [`example.puml`](example.puml) — ein vollständiges Sprint-Beispiel mit parallelen Streams, das praktisch jede unterstützte Syntax-Form einmal zeigt: Section + Subsection, Alias-Form, absolute und relative Task-Constraints, mehrere Milestone-Varianten, `then`-Form, `->`-Pfeile, `is N% completed` / `is colored in #hex/textColor`-Modifier, Code- und Block-Kommentare sowie eine mehrzeilige `note bottom`-Notiz.

Öffne **Beispiel ansehen** und aktiviere **Kritischer Pfad**. Wähle anschließend **QA sweep**, um den Puffer für diese Aufgabe und den bestimmenden Nachfolger zu sehen.

---

## Prüfungen

Jeder Pull Request auf `main` durchläuft die CI (`.github/workflows/ci.yml`). Lokal laufen dieselben Prüfungen so:

```bash
node scripts/smoke-test.js          # JS-Syntax, Parser, kritischer Pfad, Datums-Semantik, example.puml
node scripts/browser-test.js        # Chromium, lokale Dateien, Bedienung und Ausgabe
shellcheck scripts/*.sh             # Shell-Skripte
scripts/check-consistency.sh        # Version an allen Stellen gleich, README-Parität
```

Der Browsertest verwendet Chrome mit einem temporären Profil. Mit `CHROME` lässt sich ein anderer Chromium-Pfad angeben. `node scripts/browser-test.js --screenshots` speichert zusätzlich Ansichten und Test-PDFs von A4 bis A0 im temporären Verzeichnis.

---

## Browser-Kompatibilität

| Zugriff im Browser | Arbeitsweise |
|---|---|
| Datei- und Ordnerauswahl mit Lesezugriff | Einzeldatei oder Ordner, Auto-Reload und erneuter Zugriff nach Freigabe |
| Datei mit Schreibzugriff | Entwurf nach Bestätigung direkt in der geöffneten Datei speichern |
| Dateiauswahl ohne dauerhaften Zugriff | Momentaufnahme über Dateiauswahl oder Drag & Drop, Änderungen durch erneutes Öffnen laden |
| Ohne Projektdatei | Offline-Beispiel und zuvor exportierte Dateien öffnen |

---

## Lizenz

MIT — siehe [LICENSE](LICENSE).
