# PlantUML Gantt Renderer

> Current version: **v26.12.4** (2026-12-23) · German version: [README.md](README.md)

Open `plantuml-renderer.html` in your browser to view [PlantUML Gantt plans](https://plantuml.com/de/gantt-diagram), move tasks and edit dependencies. Everything runs on your device without Java or a PlantUML server. The plan stays a regular `.puml` file you can also edit in your usual text editor.

[Example plan](example.puml) · [Product roadmap](openspec/roadmap.md) · [Implementation and checks](openspec/changes/plan-renderer-roadmap/tasks.md)

![Project overview with a selected task and its dependencies](screenshot.png)

## Features

### Opening and checking plans

- **Datei öffnen** opens a plan. You can also drop a single `.puml` file onto the window or use **Ordner wählen** to switch between files. **Beispiel ansehen** opens the offline demo.
- **Auto-Reload** checks for changes every second while the browser has a live file handle. Reopen a **Momentaufnahme** (snapshot) to see changes. **Zuletzt** reopens the most recent linked file with your permission.
- **Diagnostics** separate errors, schedule conflicts and hints. Click an entry to see the original source line and the affected task. The renderer shows the parts of an incomplete plan it can resolve. Dismissing the banner hides the markers until the next load.
- If processing fails, the last chart stays visible. Export remains disabled until the source and chart match again.

### Visualisation

- **Standard, Kompakt, Große Schrift, Druck and Hoher Kontrast** control font size, row height and colours. Explicit task colours remain intact.
- The **time axis** adapts to the zoom level. It can show years, quarters, months, calendar weeks, days, project days and weekdays. The header and left column stay visible while scrolling.
- Shading identifies closed days and a line marks today. The right column previews notes. Hovering over a bar reveals the full note even with that column hidden.
- **Abhängigkeiten** shows straight or rounded connectors. Lines route around bars, diamonds and outer labels where space permits.
- **Alle Terminpfeile** shows timing constraints even without a drawn arrow. **Chronologisch sortieren** automatically orders rows by their earliest date within each section and subsection. Ties keep their source order. Undated rows come last. Items sharing a row stay together.

### Edit dependencies and dates

Press **E** or choose **Bearbeiten** below the search field on the left. **E** also opens a collapsed sidebar. Use the sidebar to select a relationship and to review, undo or save changes. Click the predecessor in the chart, then the successor. **Shift+click** on the predecessor starts directly from the reading view. For keyboard access, use Tab followed by Enter or Space.

| German label | Predecessor | Successor |
|---|---|---|
| EA (FS) | Finish | Start |
| AA (SS) | Start | Start |
| EE (FF) | Finish | Finish |
| AE (SF) | Start | Finish |

- To **unlink**, click an arrow and confirm. The dates stay in place. If a constraint and a drawn arrow share the same line, you can remove just the drawing. **Esc** cancels a selection or drag.
- **Drag** a bar or diamond, or use **← / →** to move by one day. Zoom stays fixed throughout the drag. The plan recalculates the entire successor chain. **Pfeilziele mitziehen** includes branches connected only by a drawn arrow. Clear it to follow timing constraints alone.
- **Termin- und Quelltextänderungen** lists changed lines and shows where pauses, working-day offsets or fixed ends affected the last move. **Ctrl+Z** or **⌘Z** undoes up to 50 steps in the current draft.
- To connect a milestone as the successor, choose EA. Unlink first to change a relationship type or when the requested offset cannot be safely expressed in PlantUML. Ambiguous changes leave the source intact.
- Editing pauses file changes and automatic reloads. **Speichern** (**Ctrl+S** or **⌘S**) requests write access. If the file has changed externally, you can keep your draft with **Kopie herunterladen**. In the demo or a snapshot, the shortcut downloads a `.puml` copy and **Übernehmen** keeps changes in memory only. Interactive HTML copies are for viewing and sharing.
- **Druckvorschau / PDF** includes unsaved changes, visible relationships and the current sort order. Close the preview to continue editing the draft.

### Search and navigation

- **Ctrl+F** or **⌘F** opens search on the left, even if the sidebar is collapsed. Search display names, aliases, sections and optionally notes. Matches and details of the selected item appear below the search field. Enter or ↓ advances, Shift+Enter or ↑ goes back. Search opens collapsed sections and reaches matches outside the current date range. **Esc** restores the previous view.
- **Von** is the first day and **Bis** is the exclusive upper bound. You can set a range of up to 3,650 days. The day count below the zoom buttons shows how far each arrow moves. **Heute** centres the current day. **Gesamt** fits the entire project to the window.
- **+**, **−** and **100 %** keep the day at the centre of the visible timeline in place. **Ctrl+wheel** zooms at the pointer. At an edge, reversing the zoom takes you back to your spot. The current scale appears below the buttons. 100% equals 14 pixels per day. Reloading the same file preserves zoom and collapsed sections.
- **Tab** visits sections, tasks, milestones and links. Enter or Space toggles a section or selects a task. Click to pin a highlight and click again or press Esc to release it.
- Under **Darstellung** in the sidebar, the **Große Schrift** layout increases text size and keeps the controls visible. **Präsentieren** hides the sidebar and diagnostics and enters full screen when available. Choose **Präsentation beenden** below the chart or press Esc to restore the previous view.

### Assessing dates

- Click a metric in **Darstellung → Kennzahlen** to filter the plan. The overview lists up to three upcoming milestones. Only tasks past their last day with explicit progress below 100% count as overdue. Tasks without progress data have unknown status.
- Select a task and choose direct neighbours, all predecessors, all successors or both chains under **Fokus**. Solid lines indicate timing constraints. Dashed lines represent purely visual links. Rows stay in place.
- **Kritischer Pfad (BETA)** marks critical tasks in red and small positive float with dashed orange outlines. The threshold is adjustable. Details show total float, latest dates and driving successors.
- Float is calculated in calendar days using existing durations and lags up to the end of the connected component. It does not reschedule pauses, closed days or fixed dates after a shift. When no reliable finish-to-start chain exists, the renderer omits the numerical estimate.

### Sharing and printing

| Output | Included information |
|---|---|
| **HTML mit Bedienung** | Search, zoom, controls and interactive re-export remain available in the copy. It includes the **full source** with comments, links and hidden notes. The file list and folder access stay local. |
| **SVG** | The current chart with visible names, note previews and highlights. Source text, link destinations, file lists, hidden notes and tooltip metadata are omitted. |
| **PNG** | The same graphic at up to four times the original resolution. Very large plans are scaled down to fit image limits. |
| **Druckvorschau / PDF** | A4 through A0 landscape. The preview captures the current date range, selection and collapsed sections. Each page repeats the time axis and row labels. |

Check visible labels and notes before sharing.

### Saving a project plan as a PDF

Open **Druckvorschau / PDF** and choose a profile. You can then change the paper and minimum font size. The preview shows the page count and smallest chart text. At 100% zoom with the standard layout, the Sprint demo in the overview profile takes two A4 sheets or one A3 sheet.

| Profile | Defaults | Page layout |
|---|---|---|
| Übersicht | A4 · 8 pt | Fits the entire date range to the page width when possible. |
| Wochenplanung | A4 · 9 pt | Leaves room for calendar weeks and starts new time ranges on Mondays when possible. |
| Detailplanung | A3 · 9 pt | Shows individual days. |
| Wandplan | A1 · 14 pt | Uses large text for reading from a distance. |

- **Automatisch** redraws the timeline for the paper. **Bildschirmmaßstab** uses the day width from the screen. Both split between whole days and rows, preferring section boundaries when the page count stays the same. If you exceed 80 pages, choose larger paper or a smaller minimum font size.
- **Eine Seite** scales the entire view onto a single sheet. Text can become very small.
- **Miniaturen**, the page selector, Page Up/Down and zoom only control the preview. All pages are printed. If the source file changes, reopen the preview for the new version.
- **Kopf- und Fußzeile** can include the project title, date range per page, plan version, revision date and page number. When space is limited, only the version is shortened to keep the date and page number visible. The date defaults to today. Clear it to omit the date. You can add a local logo (PNG or JPEG up to 4 MB). The logo and your entries last only for this preview.
- Click **Drucken / PDF speichern** and choose **Save as PDF** in the print dialog. Keep the chosen paper size, check that the scale is 100% and disable browser headers and footers.

### Local settings

When possible, the browser remembers file and directory access, layout, switches and the float threshold. It stores the time window, zoom and collapsed sections by filename. The app also works with storage blocked. Interactive copies load their own embedded view. The optional Source Sans 3 font comes from Google Fonts. A system font is used offline.

---

## Installation & start

### Bootstrap (macOS/Linux, recommended)

One command for install **and** update — clones into `~/.local/share/plantuml-renderer` or updates an existing installation via `git pull`:

```bash
curl -fsSL https://raw.githubusercontent.com/jcmx9/plantuml-renderer/main/scripts/install.sh | bash
```

Different target directory: set `PLANTUML_RENDERER_DIR=/path/to/target` before `bash` (`… | PLANTUML_RENDERER_DIR=/path bash`). Requires `git`.

Start (local Python web server in the install directory, opens the browser):

```bash
~/.local/share/plantuml-renderer/scripts/serve.sh            # port 8000
PORT=8080 ~/.local/share/plantuml-renderer/scripts/serve.sh  # different port
```

The server only listens on `127.0.0.1`; stop with Ctrl+C. Requires `python3`.

### Get via Git (manual — updates via `git pull`)

```bash
# one-time clone (into current path; directory should be empty)
git clone https://github.com/jcmx9/plantuml-renderer.git .
# alternative SSH: git clone git@github.com:jcmx9/plantuml-renderer.git .

# update later
git pull
```

### Alternative: direct download

Grab the latest release asset (`plantuml-renderer.html`) from [github.com/jcmx9/plantuml-renderer/releases/latest](https://github.com/jcmx9/plantuml-renderer/releases/latest) — no other files needed. Direct link to the current file:

```bash
curl -fLO https://github.com/jcmx9/plantuml-renderer/releases/latest/download/plantuml-renderer.html
```

```powershell
Invoke-WebRequest https://github.com/jcmx9/plantuml-renderer/releases/latest/download/plantuml-renderer.html -OutFile plantuml-renderer.html
```

> **Caution:** Do not save GitHub's file view (`github.com/…/blob/main/plantuml-renderer.html`) via "Save page as" — that stores the GitHub web page (several MB, full of `<link rel="dns-prefetch">`/`modulepreload` elements) instead of the renderer. Opened locally, it pulls in loads of GitHub resources and ends up in *"Whoa there! You have triggered an abuse detection mechanism."* The real file starts with `<!DOCTYPE html>` / `<html lang="de">`.

---

### Option 1: double-click (simplest)

```bash
open plantuml-renderer.html      # macOS
xdg-open plantuml-renderer.html  # Linux
start plantuml-renderer.html     # Windows
```

If your browser restricts direct file access, open a snapshot or use the local server.

### Option 2: local Python web server (recommended)

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open in the browser:

```
http://localhost:8000/plantuml-renderer.html
```

For directory access and automatic updates we recommend a current Chromium browser. The UI shows the available access mode.

### First steps

1. Click **Beispiel ansehen** and search for `middle`.
2. Choose **Alle Vorgänger** under **Fokus** to trace the dependencies. Esc restores the previous view.
3. Press **E**, choose **EA**, click **Spike T+0** and then **Spike T+10**. Drag the first bar to the right and watch both dates move. Try **Rückgängig** (undo) and **Verwerfen** (discard).
4. Open your own file or choose a folder. With auto-reload enabled, changes made in your text editor appear when you leave edit mode.

---

## Quick reference

### Required frame

```puml
@startgantt
title Project name
Project starts 2026-01-01

@endgantt
```

### Non-working days

```puml
saturday are closed
sunday are closed
```

### Tasks

| Keyword | Example |
|---|---|
| Absolute start + duration | `[Name] starts 2026-01-05 and lasts 5 days` |
| Absolute start + end | `[Name] starts 2026-01-05 and ends 2026-01-10` |
| Duration only (from `Project starts`) | `[Name] lasts 3 days` |
| Relative to predecessor | `[B] starts at [A]'s end and lasts 2 days` |
| With offset | `[B] starts at [A]'s end + 2 days and lasts 5 days` |
| Direct succession | `then [Name] lasts 3 days` |
| Alias (reference key) | `[Long name] as [alias] lasts 1 week` |

> `lasts` and `requires` are synonyms.

### Milestones

```puml
[M] happens 2026-06-30
[M] happens at [Task]'s end
[M] happens at [Task]'s end + 5 days
[M] happens on 3 days after [Task]'s end
```

### Dependency arrows

```puml
[A] -> [B]
```

Draws a visual arrow; does **not** shift any date. For a real scheduling dependency use `starts at [A]'s end`.

### Modifiers

```puml
[Task] is colored in #2980b9
[Task] is colored in #2980b9/white
[Task] is 75% completed
```

### Structure & comments

```puml
-- Phase 1 --
-- Detail [2] --
' Single-line comment
/' Block
   comment '/
```

### Notes

```puml
[Task] lasts 3 days
note bottom
First line.
Second line.
end note
```

### Minimal example

```puml
@startgantt
title Sprint Q3
Project starts 2026-07-01
saturday are closed
sunday are closed

-- Planning --
[Kickoff]     as [ko]  lasts 1 day
[Tech spec]   as [ts]  starts at [ko]'s end and lasts 3 days

-- Implementation --
[Backend API] as [api] starts at [ts]'s end and lasts 10 days
[Frontend]    as [fe]  starts at [ts]'s end and lasts 8 days

[api] is 50% completed
[api] -> [fe]

[Acceptance] happens at [api]'s end

@endgantt
```

---

## PlantUML syntax reference

This table lists **every construct supported by the renderer**. Anything not listed here is either silently ignored or reported as a warning. Order follows the chart layout (source order = row order).

### Project frame

| Syntax | Effect |
|---|---|
| `@startgantt` / `@enduml` / `@endgantt` | Diagram brackets (ignored, accepted for PlantUML compatibility). |
| `title Project label` | Title in the top-left header cell. |
| `Project starts 2026-01-01` | Anchor for `[X] lasts N days` tasks and the project-day scale (`T1, T2…`). |
| `saturday are closed` | Weekday as non-working day (`monday|…|sunday`). Skipped by `addWorkDays`. |
| `2026-12-25 is closed` | Single calendar day as non-working day (same behaviour). |
| `2026-12-24 to 2026-12-26 are closed` | Date range as non-working days (range is expanded into `closedDates`). |
| `2026-05-23 is open` | Reopen override: keeps a single day open even when e.g. `saturday are closed` applies. |

### Tasks

| Syntax | Meaning |
|---|---|
| `[Name] starts 2026-01-01 and ends 2026-01-10` | Absolute start and end dates; the end day is included (as in PlantUML). |
| `[Name] starts 2026-01-01 and lasts 5 days` | Absolute start and duration in calendar days plus task-specific pauses. |
| `[Name] starts 2026-01-01` | Start date with a separate duration line for the same task. The default duration is one day. |
| `[Name] starts 2026-01-01 and lasts 2 weeks` | Duration in weeks (= 14 days). |
| `[Name] requires 1 week and 4 days` | Compound duration (= 11 days; PlantUML doc standard). |
| `[A] requires 5 days then [B] requires 3 days` | Single-line chaining: two tasks on one line. |
| `[A] requires 5 days then` (with follow-up line) | Multi-line succession: trailing `then`, next line is the successor. |
| `[Name] starts D+5 and requires 3 days` | `D+n` notation: relative to `Project starts` (D+0). |
| `[Name] ends D+10 and requires 2 days` | `D+n` also in the `ends` context. |
| `[Name] ends 2026-07-15` | Standalone `ends` — start derived from default duration 1. |
| `[Name] ends 2026-07-20 and requires 5 days` | `ends` anchor with duration: start computed backwards. |
| `[Span] occurs from [M1] to [M2]` | Task span between two milestones (or tasks). |
| `[Name] lasts 5 days` | Implicit start at `Project starts`. |
| `then [Name] lasts 3 days` | Starts right after the previously defined task. |
| `[Name] starts at [Other]'s end and lasts 3 days` | Relative constraint on the end of `[Other]`. |
| `[Name] starts at [Other]'s end + 2 days and lasts 5 days` | With offset (`+ N days/weeks`). |
| `[Name] starts at [Other]'s start and lasts 4 days` | Starts simultaneously with `[Other]`. |
| `[Name] starts 3 days after [Other]'s end and lasts 2 days` | Alternative `N days/weeks after` form. Offset is **calendar-day** (PlantUML spec). |
| `[Name] starts 3 working days after [Other]'s end and lasts 2 days` | Same, but the offset skips closed days (working-day arithmetic). |
| `[Name] starts at [Other]'s end and ends 2026-04-30` | Relative start + absolute end. |
| `[Name] starts 1 day before [Other]'s start` | Backward constraint (start relative-before pivot). |
| `[Name] starts 2 days before [Other]'s end and lasts 5 days` | Backward + duration. |
| `[Name] requires 5 days and ends at [Other]'s end` | Duration + end-anchor (start derived backwards). |
| `[Name] starts 1 day before [Y]'s start and ends at [Y]'s end` | Start and end anchored to the same pivot (doc example). |

> **Synonym:** `requires` is a 1:1 substitute for `lasts` everywhere (PlantUML doc standard). Example: `[Name] requires 5 days` ≡ `[Name] lasts 5 days`.

### Milestones

| Syntax | Meaning |
|---|---|
| `[Done] happens 2026-06-30` | Milestone at an absolute date. |
| `[Done] happens at [X]'s end` | At the end of a task. |
| `[Done] happens at [X]'s end + 5 days` | With positive offset. |
| `[Done] happens at [X]'s start` | At the start of a task. |
| `[Done] happens on 3 days after [X]'s end` | Alternative offset spelling. |
| `[Kickoff] happens on 5 days before [X]'s start` | Backward form (PlantUML doc-verified, milestones only). |

### Dependency arrows

| Syntax | Meaning |
|---|---|
| `[A] -> [B]` | Visual arrow from task A to task B; also a CPM edge. Does **not** shift any date. For real constraints, use `[B] starts at [A]'s end …`. |

### Modifiers (apply to the most recently defined item)

| Syntax | Meaning |
|---|---|
| `[A] is colored in #2980b9` | Bar/diamond fill. Hex colour. |
| `[A] is colored in #2980b9/white` | Fill plus text colour (`/` as separator). |
| `[A] is 75% completed` | Progress overlay (semi-transparent dark block on the bar). |
| `[A] links to [[https://example.com]]` | Hyperlink on the bar/milestone and the label-column text. Opens in a new tab. **Double** square brackets around the URL (PlantUML convention). |
| `[B] displays on same row as [A]` | Task/milestone B shares the row with A (no own label, own bar). |
| `[A] pauses on 2026-06-15` | Pause day (PlantUML directive). Task end shifts later by the number of pause days inside its range. |
| `[A] pauses on monday` | Pause weekday — every occurrence inside the task range is skipped. |

### Structure

| Syntax | Meaning |
|---|---|
| `-- Phase 1 --` | Section header (full-width dark bar). **Clickable** → collapse/expand. |
| `-- Detail [2] --` | Subsection (lighter bar with thin accent). Not clickable, but hides with its section. |
| `[Display] as [alias] starts …` | Alias trick: `[alias]` is the referenced ID, `Display` is the rendered label text. |

### Comments (internal, not rendered)

| Syntax | Meaning |
|---|---|
| `' Comment until end of line` | Single-line code comment (PlantUML convention). No effect on the render. |
| `/' Block comment '/` | Multi-line block comment; anything between the delimiters is ignored. |

### Diagram notes (visible in the chart)

| Syntax | Meaning |
|---|---|
| `note bottom` `…text…` `end note` | Multi-line note after a task/milestone. Attaches automatically to the most recently defined task/milestone; rendered in the right-hand notes column as the first line + ` …`. The hover tooltip shows the full text with line breaks. |

### Practical tips

- **Order.** Tasks follow source order by default. Chronological display leaves the file and the meaning of `then` intact.
- **Aliases for long names:** `[Implementation of the auth component] as [auth] starts …` keeps later references short.
- **Timing constraints** drive the schedule. A visual arrow by itself does not move dates.

---

## Versioning

Saving or accepting a draft clears the undo stack. Use Git for long-term versioning.

1. Turn the `.puml` folder into a Git repo with `git init`.
2. Work in an editor with a Git panel — **VSCodium** (FOSS build of VSCode, with a PlantUML extension + built-in Source Control tab), VSCode, or any JetBrains IDE works fine.
3. Commit when you reach a milestone; `git push` for backup/sync.
4. Inspect an older version: `git checkout <commit> -- file.puml` → the renderer polls and re-renders automatically.

This "renderer = view, Git = manager" split keeps the renderer lean and uses established tools.

---

## Example file

[Lichterfest am See](examples/lichterfest.puml) shows a festival project with 12 tasks and 4 milestones. Open the plan and choose **HTML mit Bedienung** to share an interactive copy.

The repository ships [`example.puml`](example.puml) — a complete sprint example with parallel streams that exercises virtually every supported syntax form: section + subsection, alias form, absolute and relative task constraints, multiple milestone variants, `then` form, `->` arrows, `is N% completed` / `is colored in #hex/textColor` modifiers, code and block comments, and a multi-line `note bottom` note.

Open **Beispiel ansehen** and enable **Kritischer Pfad**. Select **QA sweep** to see its float and driving successor.

---

## Checks

Every pull request to `main` runs the CI (`.github/workflows/ci.yml`). Run the same checks locally:

```bash
node scripts/smoke-test.js          # JS syntax, parser, critical path, date semantics, example.puml
node scripts/browser-test.js        # Chromium, local files, controls and output
shellcheck scripts/*.sh             # shell scripts
scripts/check-consistency.sh        # version identical everywhere, README parity
```

The browser test runs Chrome with a temporary profile. Set `CHROME` to use another Chromium executable. `node scripts/browser-test.js --screenshots` also saves screenshots and test PDFs from A4 through A0 in a temporary directory.

---

## Browser compatibility

| Access available in the browser | Workflow |
|---|---|
| File and directory pickers with read access | Single file or directory, automatic reload and reopening with permission |
| Writable file | Save a draft directly to the open file after granting permission |
| File picker without persistent access | Snapshot from the picker or drag and drop, reopen to see changes |
| No project file | Open the offline example and previously exported files |

---

## Licence

MIT — see [LICENSE](LICENSE).
