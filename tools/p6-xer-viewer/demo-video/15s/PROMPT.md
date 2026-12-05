# Prompt: render the 15-second P6 XER Viewer demo locally

Copy everything below the line into Claude Code (or another coding agent) on the machine that will render. Replace `<REPO_URL>` with the GitHub URL you point it to.

---

Render a 15-second screen demo of P6 XER Viewer on this machine. Follow the storyboard exactly; do not add scenes, cards, music or text.

## Source

- Repository: `<REPO_URL>`, branch `claude/p6-xer-demo-video-1796474294` (this branch has a welcome-screen fix the recording needs). Clone it, or fetch and check out that branch if it is already cloned.
- Viewer: `tools/p6-xer-viewer/P6 XER Viewer.html` (one self-contained file, opened from disk with `file://`).
- Input file: `tools/p6-xer-viewer/samples/KRN-OFB_Project_Schedule.xer` (fictional sample).
- Read first, in this order:
  1. `tools/p6-xer-viewer/demo-video/15s/storyboard.md`: step timings, actions, caption style, motion rules. This is the spec.
  2. `tools/p6-xer-viewer/demo-video/15s/script.en.json`: the six captions and the counts that must appear. All on-screen text comes from this file only.
  3. `tools/p6-xer-viewer/demo-video/record.js` and `compose.js`: the earlier 89-second pipeline. Reuse its techniques (DevTools screencast capture, drawn cursor and click ring, count assertions, caption PNGs from `overlay.html`, ffmpeg overlay), but write new files for this version. Do not modify or delete the old ones.

## What to build

Create in `tools/p6-xer-viewer/demo-video/15s/`:
- `record.js`: Playwright (Chromium), viewport 1920x1080, `deviceScaleFactor: 1`, `acceptDownloads: true`. Open the viewer, wait for the welcome screen, then run the six steps on the timings in the storyboard (schedule actions against a clock started at the first captured frame, so every step starts at its time ±0.15 s).
  - Step 1 must use the real import path: `const [fc] = await Promise.all([page.waitForEvent('filechooser'), <click #btnImport>]); await fc.setFiles(<path to the .xer>)`. Do not click `#btnSample`.
  - Selectors: `#btnImport`, `#btnExpand`, search by pressing `/` then typing into `#fName`, `Escape` to clear, `#btnCritical`, the row `#tableCanvas .row` that contains `C3120` (click in the Activity Name column, x about 420), `#detailsPane`, `#btnExportLayout`, `#btnExportCsv` (hover only), `#btnExportHtmlFiltered` (click). The status bar count is `#stCounts`, the toast text is `#stMsg`.
  - Move the mouse with real `page.mouse.move` steps (ease-in-out, 350 to 550 ms per move, a move every 16 ms) and click with `mouse.down`/`mouse.up`, so the drawn cursor and click ring follow real events.
  - Assert, and stop with an error if any fails: `#stCounts` shows `51 / 51` after import, `5 / 51` after typing `piling`, `19 / 51` after Critical only; `#dpTitle` is `C3120`; the export fires a download and `#stMsg` starts with `HTML exported`; no page errors; no HTTP(S) requests.
  - Write the frames, their timestamps and the actual step start times to `demo-video/15s/build/` (git-ignored).
- `compose.js`: build a 30 fps CFR video from the frames, overlay one caption plate per step (style in the storyboard: bottom left, `#0F172A` at 90%, step number in `#7FB2E5`, text white, Inter 42 px, one line), cut it to exactly 15.0 s, and write the `.srt` and `.vtt` from the actual step start times. Use the Inter files in `demo-video/fonts/`.

## Smoothness

The point of rendering locally is smooth motion. Capture with the DevTools screencast (`Page.startScreencast`, JPEG quality 95, `everyNthFrame: 1`) and log the average captured frames per second.
- If the average is 28 fps or more, use it.
- If it is lower, run the browser headed in a 1920x1080 window (`headless: false`, `--window-size=1920,1080`, `--app=<file url>` so no browser chrome shows) and record that window with OBS or ffmpeg screen capture (`gdigrab` on Windows, `avfoundation` on macOS, `x11grab` on Linux) at 60 fps while `record.js` drives it; then compose from that recording instead. Tell me which path you used and why.
- Do not use Playwright `recordVideo`: its VP8 output blurs the 13 px UI text.

## Output

- `tools/p6-xer-viewer/media/p6-xer-viewer-demo-15s.mp4`: 1920x1080, H.264 High, yuv420p, 30 fps (60 fps allowed if captured at 60), 14.8 to 15.0 s, no audio track, `-movflags +faststart`, target under 5 MB (CRF 20 to 24, `-tune stillimage`).
- `tools/p6-xer-viewer/demo-video/15s/captions/p6-xer-viewer-demo-15s.en.srt` and `.en.vtt`.
- In `tools/p6-xer-viewer/README.md`, change the demo-video line so it links the 15-second file: `**Demo video (15 s):** [media/p6-xer-viewer-demo-15s.mp4](media/p6-xer-viewer-demo-15s.mp4)`. Leave the rest of the README as it is.

## QA before you report

1. `ffprobe` line: size, fps, duration, codec, no audio.
2. `blackdetect` and `freezedetect` (`d=1.5`): no black frames; no freeze longer than 1.5 s except the last 1 s.
3. Extract one still at the middle of each step at 1920x1080 and one at 1280x720; look at all twelve yourself. Check that the caption text is complete, sits clear of the toast and the status-bar count, shows no fallback font, and that the step's action is visible (filtered rows, red critical rows, open Details panel, open export menu or export toast).
4. Caption timing: every caption on screen at least 1.8 s; step text at most 17 characters per second.
5. Nothing on screen except the viewer, the cursor, the click ring and the captions: no browser chrome, no OS dialog, no desktop, no personal data.

Report: the output paths, duration, file size, capture method and measured capture fps, the QA results with evidence, and anything that does not match the storyboard. Commit and push the new files to the same branch only after I confirm the video.
