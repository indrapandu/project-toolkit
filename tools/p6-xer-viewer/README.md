# P6 XER Viewer Gantt Chart

Explore a Primavera P6 XER schedule in your browser: WBS, activity table, relationships, and Gantt chart in one view.

![M1100 selected, with Gantt relationships and the activity details pane](media/preview.png)

*Select an activity to inspect its dates, duration, float, predecessors, and successors alongside the Gantt chart.*

**Demo video (89 s, Bahasa Indonesia captions):** [media/p6-xer-viewer-demo.mp4](media/p6-xer-viewer-demo.mp4). Captions in Indonesian and English and the recording scripts are in [demo-video/](demo-video/).

## Quick start

1. Download [P6 XER Viewer.html](P6%20XER%20Viewer.html) using GitHub's **Download raw file** button, or extract the repository ZIP.
2. Open the downloaded HTML in a desktop browser.
3. Click **Import XER** and select your `.xer` file, or drag it into the viewer.

No file handy? Click **Load sample schedule** on the start screen, or open a file from [samples/](samples/):

| Sample | Contents |
|---|---|
| [KRN-OFB_Project_Schedule.xer](samples/KRN-OFB_Project_Schedule.xer) | Fictional regional headquarters tower (Kirana Tower): 51 activities, 77 relationships, 7-day calendar. A native P6 export in Windows-1252 encoding. |
| [demo-process-unit.xer](samples/demo-process-unit.xer) | Small fictional process unit: 24 activities across engineering, procurement, construction, and commissioning. |

Sample dates and float are illustrative. They demonstrate the viewer and are not validated P6 import templates.

## Review and share

- Expand the WBS, search activities or WBS names (press `/` or `Ctrl+F`, `Esc` clears), and filter by status, total float, or **Critical only** (the imported P6 critical rule).
- **Data date** (status bar) jumps the Gantt to the project data date; a legend explains bar colours.
- Select an activity to inspect dates, duration, float, predecessors, and successors.
- Use **Track Backward / Forward** to add linked activities around your selection.
- Zoom the timeline and resize the table/Gantt divider to reveal more columns. The table opens wide enough to show every column until you move the divider.
- **Settings → WBS row colours** switches between a soft tint (default) and the classic P6 palette. Excel exports keep the P6 palette.
- **M1 Origin** changes the month-number origin; it is not a baseline comparison.

| Export | What it contains |
|---|---|
| **HTML - Full schedule** | All imported activities, including those hidden by filters or collapsed WBS groups. |
| **HTML - Filtered subset** | Current results, including pinned activities, and relationships between included activities. |
| **Excel - Results + link context** | Schedule tables, normalized data, relationships, and export information. No Gantt graphics. |

Exported HTML includes schedule data and can be reopened without the original XER. Review it before sharing. Excel can also include linked activity identifiers outside your results and diagnostics from the full imported schedule.

## Folder contents

```
p6-xer-viewer/
├── P6 XER Viewer.html   the viewer: one self-contained file
├── samples/             example XER files
├── media/               preview image, cover slide and demo video
├── demo-video/          scripts, storyboard and captions for the demo video
└── tests/               optional Playwright regression and load-test scripts
```

## Requirements and limits

Use a modern desktop browser. P6, add-ins, and a server are not required. Parsing and export run locally, without external script or stylesheet dependencies. Browser storage retains display preferences and project-specific M1 origins.

This viewer **does not calculate CPM or reschedule activities**. Dates, float, and path indicators come from the imported data. Hours-to-days conversion uses calendar information or a marked fallback. WBS duration represents a calendar span, not working duration. Check **Diagnostics** and **Settings** for assumptions.

The configured import limit is 128 MiB, or 8 MiB without local Web Worker support; these are not performance guarantees.

## Verification

Tested in Chromium (Playwright) with the supplied sample, including the status, critical, data-date, shortcut, and WBS colour features, plus a 25,000-activity synthetic file (about 1.2 s import, no errors). Earlier manual checks in Chrome/ Edge on Windows covered: import, WBS controls, search, float filtering, activity details, link tracking, zoom, resizing, invalid-file handling, HTML download/reopening, and Excel download. No application JavaScript errors or HTTP/HTTPS requests occurred in the tested local viewer workflows. Excel ZIP/XML structure and exported values were checked.

Other browsers and large-file capacity remain untested.

Created by [Indra Pandu Prasetyo](https://www.linkedin.com/in/indrapandu).
