# P6 XER Viewer: 15-second step demo (v2)

Revision of the 89-second video, requested changes:
- on-screen text in English;
- no intro or outro cards: the video opens on the viewer;
- the schedule is opened with **Import XER** (a real `.xer` file), not **Load sample schedule**;
- 15 seconds maximum, steps only, no explanation of details.

**Reading this as:** a 15-second loop for GitHub, LinkedIn and the repo README, 16:9, sound off, showing the six steps from `.xer` file to export.
**Core message:** Import a P6 `.xer` and work with it in the browser, step by step.

Text: [`script.en.json`](script.en.json) (single source of the six step captions and the expected counts).
Render instructions for the local run: [`PROMPT.md`](PROMPT.md).

## Storyboard

1920x1080, 30 fps. Times in seconds. The caption changes exactly at each step start.

| Step | Time | Action on screen (real viewer) | Caption | Check |
|---|---|---|---|---|
| 1 | 0.0 to 2.6 | Viewer is open on its welcome screen; cursor rests mid-screen. 0.2: cursor moves to **Import XER** (top left). 0.8: click. The file `samples/KRN-OFB_Project_Schedule.xer` is passed to the file chooser (the OS dialog is not shown). The schedule appears with the import toast "Imported KRN-OFB_Project_Schedule.xer: 51 activities, 77 relationships. 2 diagnostics · windows-1252." Hold. (The **Diagnostics (2)** button turns red: this is the real import state of the sample and is left as is.) | **1** Import your .xer file | status bar `51 / 51` |
| 2 | 2.6 to 4.6 | 2.8: cursor to **Expand All**, 3.2: click. Every WBS level opens; table left, Gantt right. Hold. | **2** Expand the WBS | rows visible under every WBS |
| 3 | 4.6 to 7.4 | 4.9: press `/` (search box focuses). 5.1: type `piling` at about 75 ms per key. Rows filter to 5. Hold. 7.1: press `Esc` (search clears). | **3** Search with / | `5 / 51` while filtered |
| 4 | 7.4 to 9.6 | 7.6: cursor to **Critical only**, 8.0: click. Only critical activities stay (red bars). Hold. | **4** Filter critical activities | `19 / 51` |
| 5 | 9.6 to 12.2 | 9.8: cursor to the row **C3120 Bored Piling - 240 Piles** (Activity Name column), 10.3: click. The Details panel opens on the right; its relationship lines show in the Gantt. Cursor drifts to the Predecessors (3) / Successors (1) area of the panel and rests. | **5** Click an activity for its links | Details panel visible, title `C3120` |
| 6 | 12.2 to 15.0 | 12.4: cursor to **Export Layout**, 12.8: click; the menu shows HTML - Full schedule, HTML - Filtered subset, Excel. 13.2: cursor passes Excel, 13.6: click **HTML - Filtered subset**. Toast "HTML exported: current results only, 19 activities." Hold to 15.0, last frame rests. | **6** Export to HTML or Excel | download event fires; toast visible |

Cut from the 89-second version on purpose: Track Forward/Backward, zoom, Data date, legend, privacy card, repo link card. The README keeps the link; the video only shows steps.

## Caption style

- One caption plate, bottom left, 48 px from the left edge, bottom edge at y = 1030 (above the status bar, clear of the toasts at bottom right).
- Plate `#0F172A` at 90% opacity, radius 8 px, padding 14 px 26 px.
- Step number: Inter 600 42 px in `#7FB2E5` (viewer blue, lightened for the dark plate), then 20 px gap, then text in Inter 500 42 px white. One line only.
- Caption cuts on step change; 150 ms fade in on step 1 only. No other overlays, no intro or end card, no music.

## Motion

- Cursor: drawn arrow, ease-in-out moves of 350 to 550 ms; a 300 ms ring on each click.
- No punch-ins (there is no time for them at 2 to 3 seconds per step). If step 5 is unreadable at 720p, a single 1.5x punch-in on the Details panel from 10.6 to 12.0 is allowed.
- Every step ends with at least 0.8 s of rest before the next caption.

## Facts shown

All from the fictional KRN-OFB sample shipped in `samples/`: 51 activities and 77 relationships (import toast), 5 matches for "piling", 19 critical activities, C3120 with 3 predecessors and 1 successor. The video makes no claims beyond what the viewer shows.
