# P6 XER Viewer demo video: plan and storyboard

**Reading this as:** a 90-second screen demo of P6 XER Viewer for planners, reviewers and clients who receive `.xer` files, played on GitHub/LinkedIn at 16:9 with sound off, asking them to download the HTML file and open their own `.xer`.

**Core message:** Open a P6 schedule (.xer) right in the browser: no P6, no upload.
(ID: *Buka jadwal P6 (.xer) langsung di browser, tanpa P6, tanpa upload.*)

## Decisions

| # | Decision | Reason |
|---|---|---|
| D-01 | Engine: Playwright (Chromium) screen capture through the Chrome DevTools screencast, composed with ffmpeg. No Remotion. | The video is a real screen recording; cards and captions are static overlays, so ffmpeg covers composition without a Node project. |
| D-02 | Punch-ins are done inside the browser (CSS `transform: scale()` on `<body>`), not by upscaling video. | Chromium re-rasterises text at the zoomed scale, so 13 px UI text stays sharp at 720p. Layout and hit-testing are unchanged. |
| D-03 | No voiceover. Burned-in captions in Bahasa Indonesia; `.srt`/`.vtt` in ID and EN. | No local TTS of acceptable quality; target platforms autoplay muted. |
| D-04 | All on-screen text comes from `content/script.<lang>.json`. Caption timing comes from the recorder's action log (`build/marks.json`), not hand-typed timecodes. | One source for text; captions stay in sync with the real clicks. |
| D-05 | Visual system: background `#F8FAFC`, text `#0F172A`, muted `#475569`, accent `#1f6fb2` (viewer blue, used only for the kicker rule and link); Bricolage Grotesque 700 for card headlines, Inter 400/500 for body and captions. Caption plate `#0F172A` at 90% opacity, white Inter 500 42 px, bottom-left. | Matches the viewer, contrast > 7:1, avoids the toast area (bottom right). |
| D-06 | Motion system: cursor moves with ease-in-out over 450 to 900 ms depending on distance; punch-in and punch-out 700 ms ease-in-out; captions fade 200 ms; card-to-screen joins are 300 ms crossfades. No other effects, no sound. | One focal point at a time; the screen rests while each caption is read. |
| D-07 | Viewer fix made during this work: on the welcome screen the table/Gantt splitter (z-index 20) was drawn over the centred text and blocked the **Load sample schedule** button at 1920 px. `#welcome` now uses z-index 25. | Found while recording; a one-value CSS fix to the real viewer, not a recording trick. |

## Beat sheet and storyboard

Timecodes are from the rendered ID video (`build/timeline.id.json`); caption times come from the recorder's marks.

| Scene | Time | What the viewer learns | On screen (real viewer, 1920x1080) | Caption (ID) |
|---|---|---|---|---|
| S01 | 0:00.0 to 0:04.8 | `.xer` files need P6, which many reviewers do not have. | Card, state A: kicker and problem line. | (card) Jadwal P6 sering dikirim sebagai file .xer. Tidak semua reviewer punya P6 untuk membukanya. |
| S02 | 0:04.4 to 0:09.0 | This tool opens `.xer` in a browser, without P6 or upload. | Card, state B: headline and subline build in below the problem line. | (card) Buka jadwal P6 (.xer) langsung di browser. Tanpa P6, tanpa upload. Cukup satu file HTML. |
| S03 | 0:09.2 to 0:15.1 | You just open the HTML file; a sample is built in. | Welcome screen. Cursor moves to **Load sample schedule**, rests, clicks. | Buka file HTML-nya di browser. Untuk mencoba, klik Load sample schedule. |
| S04 | 0:15.3 to 0:21.4 | The sample loads at once (51 activities, 77 relationships); the full WBS opens with table and Gantt side by side. | Import toast with the counts; **Expand All**; table scrolls down and back. | Contoh KRN-OFB (fiktif): 51 aktivitas, 77 relasi. Expand All membuka semua WBS. |
| S05 | 0:21.6 to 0:28.1 | Search by keyboard, clear with Esc. | Punch-in on the toolbar. `/` focuses search, "piling" is typed, rows filter to 5 / 51. Esc clears. | Tekan / lalu ketik untuk mencari aktivitas atau nama WBS. / Esc menghapus pencarian. |
| S06 | 0:28.3 to 0:34.1 | Critical only uses the P6 rule stored in the file. | Punch-out; click **Critical only**; cursor points at the status bar: 19 / 51. | Critical only: 19 dari 51 aktivitas, menurut aturan kritis P6 di file. |
| S07 | 0:34.3 to 0:45.4 | One click shows dates, float and the logic around an activity. | Click C3120 Bored Piling; punch-in on the Gantt bar and Details, then pan down to predecessors (3) and successor (1), FS, lag 0h. | Klik aktivitas: tanggal, durasi, float tampil di panel Details. / Di bawahnya: predecessor dan successor, lengkap dengan jenis relasi dan lag. |
| S08 | 0:45.6 to 0:54.5 | Tracking isolates the linked chain. | Punch-out. **Track Forward** (2 / 51), **Track Backward** (5 / 51); then **Clear Tracking**, **Reset** and the Details close button, without a caption. | Track Forward menambah successor. Track Backward menambah predecessor. |
| S09 | 0:54.7 to 1:07.5 | Timeline scale and status date are one click away; colours have a key. | Zoom in twice, scroll the Gantt away, **Data date** jumps back; punch-in on the legend and zoom controls. | Zoom mengatur skala timeline. Data date kembali ke tanggal status. / Legenda: merah kritis, oranye float < 14 hari, hijau lainnya. |
| S10 | 1:07.6 to 1:13.9 | Results can be shared as HTML or Excel. | Punch-in on **Export Layout**; cursor passes the options and clicks **HTML - Full schedule**; punch-out shows the "HTML exported" toast. | Export ke HTML (semua atau hasil filter) atau ke Excel untuk dibagikan. |
| S11 | 1:14.0 to 1:21.9 | Nothing leaves the browser; data comes from the file as is. | Card: kicker "Privasi", headline, body. | (card) File .xer Anda tidak diunggah ke mana pun. Tanggal dan float dibaca dari file; viewer tidak menghitung ulang jadwal. |
| S12 | 1:21.5 to 1:29.1 | Action: download the HTML and open your own `.xer`. | Card: headline, repo link and folder. | (card) Unduh P6 XER Viewer.html, buka di browser, lalu impor file .xer Anda. github.com/indrapandu/project-toolkit |

Changes from the first plan, made to stay under 90 seconds: the "loaded" and "Expand All" beats share one caption (one continuous action), and the "Clear Tracking / Reset" caption was dropped (the clicks stay on screen and the buttons are labelled). The two intro cards became one card that builds in two states.

Beat test (read the "learns" column top to bottom): problem, answer, how to start, it loads with the full view, find, filter, inspect logic, trace chain, time and colour, share, privacy, action. The order cannot be shuffled without breaking it.

## Facts on screen and their source

| Claim | Source |
|---|---|
| 51 activities, 77 relationships | Viewer import toast for `samples/KRN-OFB_Project_Schedule.xer` (embedded sample) |
| 19 / 51 critical | Viewer status bar after **Critical only**; the viewer applies the project's P6 critical rule from the file |
| C3120: 3 predecessors, 1 successor, FS, lag 0h | Viewer Details panel |
| 5 / 51 after "piling" search | Viewer status bar |
| Nothing uploaded, offline | Viewer welcome text and README; the recorder also logs every HTTP(S) request (0 expected) |
| No CPM / rescheduling | README "Requirements and limits" |

All schedule data is the fictional KRN-OFB sample shipped in the repository.
