# Demo video: render notes and QA

Output: [`../media/p6-xer-viewer-demo.mp4`](../media/p6-xer-viewer-demo.mp4) (Bahasa Indonesia, burned-in captions).
Captions: [`captions/`](captions/) holds `.srt` and `.vtt` in Indonesian (`id`) and English (`en`).
Plan and storyboard: [`storyboard.md`](storyboard.md). All on-screen text: [`content/script.id.json`](content/script.id.json), [`content/script.en.json`](content/script.en.json).

## Rebuild

Needs Node.js with Playwright (Chromium) and ffmpeg with libx264. Run from this folder:

```sh
node record.js            # drives the real viewer, writes build/frames, build/marks.json, build/log.json
node compose.js id        # cards + recording + captions -> build/id/p6-xer-viewer-demo.id.mp4, captions/*.id.srt/.vtt
node compose.js en        # English version -> build/en/p6-xer-viewer-demo.en.mp4, captions/*.en.srt/.vtt
cp build/id/p6-xer-viewer-demo.id.mp4 ../media/p6-xer-viewer-demo.mp4
python3 lint_video.py captions/p6-xer-viewer-demo.id.srt captions/p6-xer-viewer-demo.en.srt --fps 30
```

`record.js` stops with an error if the viewer shows a count that differs from the captions (51, 5, 19, 2 and 5 activities), if a JavaScript error occurs, or if any HTTP(S) request is made. A take is real time (about 66 s plus 10 s of setup). `compose.js` takes about 2 minutes per language on a 4-core container.

`build/` is not committed. The English MP4 is not committed to keep the repository small (about 12 MB); render it with `node compose.js en`.

## How it is made

- **Capture:** Playwright opens `P6 XER Viewer.html` from disk at 1920x1080 and records through the Chrome DevTools screencast (JPEG quality 92, about 22 captured frames per second, resampled to 30 fps CFR). The screencast sends a frame only when the screen changes, so each frame is held until the next one.
- **Cursor:** a drawn arrow follows the real mouse events; a short ring marks each click (so the viewer sees where the click happened).
- **Punch-ins:** a CSS `scale()` on `<body>` during the take, so Chromium renders text sharp at 2x. Clicks still go through real mouse events.
- **Holds:** each caption stays until it can be read at 16 characters per second (longest of ID and EN) plus 0.4 s; `compose.js` refuses to render a caption faster than 17 cps.
- **Cards and captions:** `overlay.html` rendered to PNG by Playwright (Bricolage Grotesque 700 headlines, Inter body and captions), joined with 0.4 s crossfades and 0.2 s caption fades in ffmpeg.
- **Encode:** H.264 High, CRF 23, `-tune stillimage`, yuv420p, 30 fps, `+faststart`, no audio track.

## QA (ID final, rendered and inspected 2026-12-05)

| Check | Result |
|---|---|
| ffprobe | 1920x1080, 30 fps, 89.07 s, h264 High, yuv420p, no audio stream (by design: no voiceover), 11.7 MB (about 1.1 Mbit/s) |
| English render | 88.37 s, 11.6 MB, same checks; not committed |
| Black frames (`blackdetect d=0.1`) | 0 segments |
| Frozen frames (`freezedetect d=6`) | only the two outro cards (1:14 to 1:29), which are static by design |
| Recorder log | 0 JavaScript errors, 0 HTTP(S) requests; all five count assertions passed |
| Caption lint (`lint_video.py`, ID + EN srt) | 0 hard-gate hits, 0 quality-lock hits; numbers match between ID and EN |
| Caption format | at most 2 lines, at most 42 characters per line; max 16.1 cps; events 2.2 to 7.0 s (17 per language) |
| Stills | contact sheet (1 frame/s) and a still mid-caption for every event, at 1080p and scaled to 720p: no clipped text, no fallback font, no overlap of captions with the toast or the status-bar numbers |
| Toasts on screen | the viewer's own messages only ("Ready", import counts, tracking, data date, export); no error messages |
| Data | only the fictional KRN-OFB sample from the repository; no personal data on screen |

## Delivery gate (human-grade-video)

```
Gate: human-grade-video   Video: p6-xer-viewer-demo v1.0 (ID)
Read as: 90-second screen demo for planners and reviewers who receive .xer files, 16:9, sound off,
         asking them to download the HTML file and open their own .xer.
Core message: Buka jadwal P6 (.xer) langsung di browser, tanpa P6, tanpa upload.
Versions checked: ID 16:9 (stills, contact sheet, full render); EN 16:9 (render, lint, captions)
Hard gate
  H-01 PASS  12 beats read in order (problem, answer, start, load, find, filter, inspect, trace,
             time/colour, share, privacy, action); subject stated in the first card at 0:00
  H-02 PASS  every figure read from the viewer on screen; recorder asserts 51, 5, 19, 2, 5
  H-03 PASS  counts are labelled on screen by the viewer's status bar and toast; sample is
             labelled "fiktif"; no dated or external metrics shown
  H-04 PASS  lint across ID/EN srt: 0 number mismatches
  H-05 PASS  lint: no em dashes, emoji, markdown or placeholders
  H-06 PASS  stills of every caption at 1080p and 720p; blackdetect 0
  H-07 PASS  captions 42 px Inter 500 on #0F172A at 90% (white text, over 15:1); card text 36 px or larger;
             max 16.1 cps; no flashing
  H-08 PASS  no logos, people or invented screens; the viewer itself is recorded
  H-09 PASS  ends on the action: download P6 XER Viewer.html from the repository and import a .xer
  H-10 PASS  rendered and inspected here; NOT VERIFIED on a phone screen or in a GitHub/LinkedIn player
  H-11 N-A   no audio
Purpose gate
  P-07 0.4 s crossfades between cards and screen: soften the change from type to UI, no motion added
  P-11 punch-ins (7 moves): make 13 px UI text legible at 720p; each rests before the caption is read
Motion system: cursor ease-in-out 450-900 ms; punch-in 600-900 ms ease-in-out; caption fade 200 ms
Liveliness: accent #1f6fb2 only on the kicker rule and the link; motif: the viewer's own red critical bars
Quality locks: one visual system (overlay.html); text and screen in sync from recorder marks;
               scene lengths vary 3.9 to 11 s
Open items: see "Known limitations" below
```

## Known limitations

- Full-screen scenes (S04, S06, S08) are legible at 1080p; at 720p the viewer's own 13 px table text is soft. The captions carry the numbers, and the detail scenes use punch-ins.
- After **Track Backward** the viewer greys that button out (it has been used for this selection), which looks like a disabled state.
- The Clear Tracking, Reset and close-panel clicks (0:52.6 to 0:54.5) have no caption, to keep the video under 90 s.
- The demo shows **HTML - Full schedule** export only; the Excel and filtered HTML options are shown in the menu but not clicked.
- Capture runs at about 22 frames per second, so fast cursor moves are slightly less smooth than 30 fps.
- The viewer's **Diagnostics (1)** button is red throughout: the sample has one import diagnostic. It is part of the real viewer state and is not explained in the video.
