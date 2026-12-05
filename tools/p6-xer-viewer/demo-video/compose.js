/* Compose the demo video from the recording made by record.js.
   Usage (from this folder): node compose.js [id|en ...]   (default: id en)
   Needs Playwright (Chromium) and ffmpeg with libx264 on PATH.
   Output: build/<lang>/p6-xer-viewer-demo.<lang>.mp4, captions/p6-xer-viewer-demo.<lang>.srt/.vtt, build/timeline.<lang>.json */
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');

const HERE = __dirname, BUILD = path.join(HERE, 'build');
const FPS = 30, X = 0.4;                         // crossfade between cards and screen, seconds
const CPS = 17;                                   // card reading time
const TOP = new Set(['c12']);                     // captions placed at the top (bottom of frame shows the status bar)
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['id', 'en'];
const ff = args => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {stdio: 'inherit'});
const flat = s => s.replace(/\n/g, ' ');
const read = s => Math.max(1.5, flat(s).length / CPS + 0.35);

function screenVideo() {
  const out = path.join(BUILD, 'screen.mp4');
  const {end, frames} = JSON.parse(fs.readFileSync(path.join(BUILD, 'frames.json'), 'utf8'));
  // The screencast only sends a frame when the screen changes: each frame lasts until the next one.
  const list = [];
  const t0 = Math.max(0, frames[0].t);
  frames.forEach((f, i) => {
    const next = i + 1 < frames.length ? frames[i + 1].t : end;
    const dur = Math.max(0.001, next - Math.max(f.t, 0) - (i === 0 ? -t0 : 0));
    list.push(`file 'frames/${f.file}'`, `duration ${dur.toFixed(4)}`);
  });
  list.push(`file 'frames/${frames[frames.length - 1].file}'`);
  fs.writeFileSync(path.join(BUILD, 'frames.txt'), list.join('\n'));
  ff(['-f', 'concat', '-safe', '0', '-i', path.join(BUILD, 'frames.txt'), '-vf', `fps=${FPS},format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-t', end.toFixed(3), out]);
  return {file: out, seconds: end};
}

const srtTime = s => { const ms = Math.round(s * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };

(async () => {
  const marks = JSON.parse(fs.readFileSync(path.join(BUILD, 'marks.json'), 'utf8'));
  const screen = screenVideo();
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1920, height: 1080}});
  await page.goto('file://' + encodeURI(path.join(HERE, 'overlay.html')));

  for (const lang of langs) {
    const S = JSON.parse(fs.readFileSync(path.join(HERE, 'content', `script.${lang}.json`), 'utf8'));
    const dir = path.join(BUILD, lang); fs.mkdirSync(dir, {recursive: true});
    const shot = async (file, kind, data, opts, transparent) => {
      const fonts = await page.evaluate(([k, d, o]) => window.render(k, d, o), [kind, data, {...opts, lang}]);
      if (fonts.length < 5) throw new Error('fonts not loaded: ' + fonts.join(', '));
      await page.screenshot({path: path.join(dir, file), omitBackground: transparent});
      return path.join(dir, file);
    };

    // ---- cards: duration from reading time of their caption events ----
    const C = S.cards;
    const cardSpec = [
      {key: 'introA', png: await shot('introA.png', 'intro', C.intro, {state: 'a'}), srt: [C.intro.srt[0]]},
      {key: 'introB', png: await shot('introB.png', 'intro', C.intro, {state: 'b'}), srt: [C.intro.srt[1]]},
      {key: 'outro1', png: await shot('outro1.png', 'outro1', C.outro1), srt: C.outro1.srt},
      {key: 'outro2', png: await shot('outro2.png', 'outro2', C.outro2), srt: C.outro2.srt},
    ];
    for (const c of cardSpec) c.dur = c.srt.reduce((a, s) => a + read(s), 0) + X;

    // ---- timeline: introA, introB, screen, outro1, outro2, joined with crossfades of X ----
    const segs = [cardSpec[0], cardSpec[1], {key: 'screen', dur: screen.seconds}, cardSpec[2], cardSpec[3]];
    let len = segs[0].dur; segs[0].start = 0;
    for (let i = 1; i < segs.length; i++) { segs[i].start = len - X; segs[i].offset = len - X; len = len + segs[i].dur - X; }
    const total = len, T = segs[2].start;

    // ---- caption events ----
    const events = [];
    for (const c of cardSpec) {
      let t = c.start + (c.key === 'introA' ? 0.2 : X);
      for (const s of c.srt) { const d = read(s) - 0.1; events.push({start: t, end: t + d, text: s, card: true}); t += read(s); }
    }
    const ids = Object.keys(S.cues);
    ids.forEach((id, i) => {
      const start = T + Math.max(marks[id], X + 0.1);
      const nextStart = i + 1 < ids.length ? T + marks[ids[i + 1]] : T + screen.seconds - X;
      const end = Math.min(nextStart - 0.15, start + 7);
      events.push({id, start, end, text: S.cues[id], pos: TOP.has(id) ? 'top' : 'bottom'});
    });
    events.sort((a, b) => a.start - b.start);
    for (const e of events) {
      const cps = flat(e.text).length / (e.end - e.start);
      if (cps > CPS + 1e-6) throw new Error(`${lang} caption too fast (${cps.toFixed(1)} cps): ${flat(e.text)}`);
    }

    // ---- caption PNGs (screen cues only; cards already show their text) ----
    const caps = [];
    for (const e of events.filter(e => !e.card)) caps.push({...e, png: await shot(`${e.id}.png`, 'caption', e.text, {pos: e.pos}, true)});

    // ---- ffmpeg graph ----
    const inputs = [], fc = [];
    const addImg = (png, dur) => { inputs.push('-loop', '1', '-framerate', String(FPS), '-t', dur.toFixed(3), '-i', png); return inputs.filter(x => x === '-i').length - 1; };
    const idx = {};
    idx.introA = addImg(cardSpec[0].png, cardSpec[0].dur);
    idx.introB = addImg(cardSpec[1].png, cardSpec[1].dur);
    inputs.push('-i', screen.file); idx.screen = inputs.filter(x => x === '-i').length - 1;
    idx.outro1 = addImg(cardSpec[2].png, cardSpec[2].dur);
    idx.outro2 = addImg(cardSpec[3].png, cardSpec[3].dur);
    segs.forEach(s => fc.push(`[${idx[s.key]}:v]fps=${FPS},format=yuv420p,setsar=1,settb=AVTB[s_${s.key}]`));
    let prev = 's_introA';
    segs.slice(1).forEach((s, i) => { const out = `x${i}`; fc.push(`[${prev}][s_${s.key}]xfade=transition=fade:duration=${X}:offset=${s.offset.toFixed(3)}[${out}]`); prev = out; });
    caps.forEach((c, i) => {
      const d = c.end - c.start, k = addImg(c.png, d);
      fc.push(`[${k}:v]format=rgba,fade=t=in:st=0:d=0.2:alpha=1,fade=t=out:st=${(d - 0.2).toFixed(3)}:d=0.2:alpha=1,setpts=PTS-STARTPTS+${c.start.toFixed(3)}/TB[c${i}]`);
      fc.push(`[${prev}][c${i}]overlay=0:0:eof_action=pass:enable='between(t,${c.start.toFixed(3)},${c.end.toFixed(3)})'[o${i}]`);
      prev = `o${i}`;
    });
    fc.push(`[${prev}]format=yuv420p[vout]`);
    const outMp4 = path.join(dir, `p6-xer-viewer-demo.${lang}.mp4`);
    ff([...inputs, '-filter_complex', fc.join(';'), '-map', '[vout]', '-t', total.toFixed(3), '-r', String(FPS),
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-tune', 'stillimage', '-profile:v', 'high', '-level', '4.1',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', outMp4]);

    // ---- captions files ----
    const capDir = path.join(HERE, 'captions'); fs.mkdirSync(capDir, {recursive: true});
    const srt = events.map((e, i) => `${i + 1}\n${srtTime(e.start)} --> ${srtTime(e.end)}\n${e.text}\n`).join('\n');
    fs.writeFileSync(path.join(capDir, `p6-xer-viewer-demo.${lang}.srt`), srt);
    const vtt = 'WEBVTT\n\n' + events.map(e => `${srtTime(e.start).replace(',', '.')} --> ${srtTime(e.end).replace(',', '.')}\n${e.text}\n`).join('\n');
    fs.writeFileSync(path.join(capDir, `p6-xer-viewer-demo.${lang}.vtt`), vtt);
    fs.writeFileSync(path.join(BUILD, `timeline.${lang}.json`), JSON.stringify({total, screenStart: T, segs: segs.map(({key, start, dur}) => ({key, start, dur})), events}, null, 2));
    console.log(`${lang}: ${total.toFixed(2)} s -> ${outMp4} (${(fs.statSync(outMp4).size / 1048576).toFixed(2)} MB)`);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
