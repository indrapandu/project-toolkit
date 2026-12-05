/* Deterministic screen recording of P6 XER Viewer for the demo video.
   Usage (from this folder): node record.js
   Needs Playwright with Chromium (require('playwright')).
   Output: build/frames/*.jpg, build/frames.json (frame times), build/marks.json (caption marks), build/log.json.
   Every caption hold is computed from the caption length in content/script.*.json, so the screen waits
   for the reader. Assertions stop the run if the viewer shows numbers that differ from the captions. */
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');

const HERE = __dirname;
const VIEWER = path.resolve(HERE, '..', 'P6 XER Viewer.html');
const URL = 'file://' + encodeURI(VIEWER);
const BUILD = path.join(HERE, 'build'), FRAMES = path.join(BUILD, 'frames');
const W = 1920, H = 1080;
const CPS = 16;                       // reading speed used for holds (captions lint allows 17)
const scripts = ['id', 'en'].map(l => JSON.parse(fs.readFileSync(path.join(HERE, 'content', `script.${l}.json`), 'utf8')));
const need = id => Math.max(1.6, Math.max(...scripts.map(s => s.cues[id].replace(/\n/g, ' ').length)) / CPS + 0.4);

const CURSOR_INIT = `
addEventListener('DOMContentLoaded', () => {
  const c = document.createElement('div');
  c.id = '__demoCursor';
  c.innerHTML = '<svg width="26" height="34" viewBox="0 0 26 34" xmlns="http://www.w3.org/2000/svg"><path d="M2 2 L2 27 L8.5 21 L13 31.5 L17.5 29.5 L13 19.5 L22 19.5 Z" fill="#111827" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
  Object.assign(c.style, {position: 'fixed', left: '0', top: '0', width: '26px', height: '34px', zIndex: '2147483647',
    pointerEvents: 'none', transform: 'translate(-200px,-200px)', margin: '-2px 0 0 -2px'});
  document.documentElement.appendChild(c);
  const ring = document.createElement('div');
  Object.assign(ring.style, {position: 'fixed', left: '0', top: '0', width: '36px', height: '36px', margin: '-18px 0 0 -18px',
    borderRadius: '50%', border: '3px solid #1f6fb2', opacity: '0', zIndex: '2147483646', pointerEvents: 'none'});
  document.documentElement.appendChild(ring);
  addEventListener('mousemove', e => { c.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; }, true);
  addEventListener('mousedown', e => {
    ring.getAnimations().forEach(a => a.cancel());
    ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px';
    ring.animate([{opacity: 0.85, transform: 'scale(0.4)'}, {opacity: 0, transform: 'scale(1.1)'}], {duration: 380, easing: 'ease-out'});
  }, true);
  document.documentElement.style.overflow = 'hidden';
  window.__zoom = (x, y, w, ms) => {
    const b = document.body, s = ${W} / w;
    b.style.transformOrigin = '0 0';
    b.style.transition = 'transform ' + ms + 'ms cubic-bezier(.45,0,.25,1)';
    b.style.transform = s === 1 ? 'scale(1) translate(0px,0px)' : 'scale(' + s + ') translate(' + (-x) + 'px,' + (-y) + 'px)';
  };
});`;

(async () => {
  fs.rmSync(BUILD, {recursive: true, force: true});
  fs.mkdirSync(FRAMES, {recursive: true});
  const browser = await chromium.launch();
  const ctx = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 1, acceptDownloads: true});
  await ctx.addInitScript(CURSOR_INIT);
  const p = await ctx.newPage();
  const errors = [], requests = [];
  p.on('pageerror', e => errors.push(String(e)));
  p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  p.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });

  await p.goto(URL);
  await p.waitForSelector('#btnSample', {state: 'visible'});
  await p.waitForTimeout(800);

  // ---- capture ----
  const cdp = await ctx.newCDPSession(p);
  const frames = [];
  let n = 0;
  cdp.on('Page.screencastFrame', async f => {
    const file = String(n++).padStart(6, '0') + '.jpg';
    fs.writeFileSync(path.join(FRAMES, file), Buffer.from(f.data, 'base64'));
    frames.push({file, ts: f.metadata.timestamp});
    try { await cdp.send('Page.screencastFrameAck', {sessionId: f.sessionId}); } catch (_) {}
  });
  const mouse = {x: 1310, y: 780};
  await p.mouse.move(mouse.x, mouse.y);
  await cdp.send('Page.startScreencast', {format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1});
  await p.waitForTimeout(300);
  const t0 = Date.now() / 1000;
  const marks = {};
  const now = () => Date.now() / 1000 - t0;
  const mark = id => { marks[id] = now(); console.log(`${now().toFixed(2)}s  ${id}`); };
  const wait = ms => p.waitForTimeout(ms);
  const holdUntil = async id => { const left = need(id) - (now() - marks[id]); if (left > 0) await wait(left * 1000); };

  // ---- helpers ----
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  async function moveTo(x, y) {
    const d = Math.hypot(x - mouse.x, y - mouse.y);
    const ms = Math.min(900, Math.max(450, d * 0.6)), steps = Math.round(ms / 16);
    const sx = mouse.x, sy = mouse.y;
    for (let i = 1; i <= steps; i++) {
      const k = ease(i / steps);
      await p.mouse.move(sx + (x - sx) * k, sy + (y - sy) * k);
      await wait(16);
    }
    mouse.x = x; mouse.y = y;
  }
  async function center(sel) {
    const b = await p.locator(sel).first().boundingBox();
    if (!b) throw new Error('not visible: ' + sel);
    return [b.x + b.width / 2, b.y + b.height / 2];
  }
  async function clickAt(x, y, pause = 250) {
    await moveTo(x, y); await wait(pause);
    await p.mouse.down(); await wait(70); await p.mouse.up();
  }
  const click = async (sel, pause) => clickAt(...await center(sel), pause);
  const zoom = async (x, y, w, ms = 700) => { await p.evaluate(([a, b, c, d]) => window.__zoom(a, b, c, d), [x, y, w, ms]); await wait(ms + 150); };
  const counts = async () => (await p.textContent('#stCounts')).replace(/\s+/g, ' ').trim();
  const expectCount = async (re, what) => { const c = await counts(); if (!re.test(c)) throw new Error(`${what}: status bar shows "${c}"`); console.log('   ', what, '->', c); };
  async function wheel(sel, dy, steps, dx = 0) {
    const [x, y] = await center(sel); await moveTo(x, y);
    for (let i = 0; i < steps; i++) { await p.mouse.wheel(dx, dy); await wait(45); }
  }

  // ---- S03 welcome ----
  await wait(600); mark('c01');
  await wait(700);
  await moveTo(...await center('#btnSample'));
  await holdUntil('c01');
  await click('#btnSample', 150);
  // ---- S04 loaded ----
  await p.waitForSelector('#tableCanvas .row');
  await wait(250); mark('c02');
  await expectCount(/51 \/ 51/, 'sample loaded');
  await wait(700);
  // ---- S05 expand (same caption) ----
  await click('#btnExpand');
  await wait(700);
  await wheel('#tableBody', 70, 10);
  await wait(500);
  await wheel('#tableBody', -70, 10);
  await holdUntil('c02');
  // ---- S06 search ----
  await zoom(0, 0, 1040);
  mark('c04');
  await moveTo(268, 230);
  await wait(300);
  await p.keyboard.press('/');
  await wait(450);
  await p.keyboard.type('piling', {delay: 130});
  await wait(500);
  await expectCount(/^Activities: 5 \/ 51$/, 'search piling');
  await holdUntil('c04');
  mark('c05');
  await p.keyboard.press('Escape');
  await wait(500);
  await holdUntil('c05');
  // ---- S07 critical only ----
  await zoom(0, 0, W);
  mark('c06');
  await click('#btnCritical');
  await wait(500);
  await expectCount(/^Activities: 19 \/ 51$/, 'critical only');
  await moveTo(560, 1062);
  await holdUntil('c06');
  // ---- S08 details ----
  const row = p.locator('#tableCanvas .row', {hasText: 'C3120'}).first();
  const rb = await row.boundingBox();
  await clickAt(420, rb.y + rb.height / 2);
  await p.waitForSelector('#detailsPane:not(.hidden)');
  mark('c07');
  await wait(500);
  await zoom(960, 330, 960, 800);
  await moveTo(1500, 560);
  await holdUntil('c07');
  await zoom(960, 498, 960, 800);
  mark('c08');
  await moveTo(1450, 820);
  await holdUntil('c08');
  // ---- S09 tracking ----
  await zoom(0, 0, W);
  mark('c09');
  await click('#btnTrackFwd');
  await wait(400);
  await expectCount(/^Activities: 2 \/ 51$/, 'track forward');
  await wait(1000);
  await click('#btnTrackBwd');
  await wait(400);
  await expectCount(/^Activities: 5 \/ 51$/, 'track backward');
  await holdUntil('c09');
  await click('#btnTrackClear', 150);
  await wait(250);
  await click('#btnReset', 150);
  await wait(250);
  await click('#dpClose', 150);
  await wait(300);
  await expectCount(/51 \/ 51/, 'reset');
  // ---- S10 zoom, data date, legend ----
  mark('c11');
  await click('#btnZoomIn');
  await wait(300);
  await click('#btnZoomIn', 120);
  await wait(350);
  await wheel('#ganttBody', 0, 14, 140);
  await wait(300);
  await click('#btnDataDate');
  await wait(400);
  await holdUntil('c11');
  await zoom(960, 540, 960, 800);
  mark('c12');
  await moveTo(1180, 1046);
  await wait(500);
  await moveTo(1330, 1046);
  await wait(500);
  await moveTo(1430, 1046);
  await holdUntil('c12');
  // ---- S11 export ----
  await zoom(0, 0, 960, 900);
  mark('c13');
  await click('#btnExportLayout');
  await wait(500);
  for (const id of ['#btnExportHtmlFiltered', '#btnExportCsv']) { await moveTo(...await center(id)); await wait(300); }
  const dl = p.waitForEvent('download');
  await click('#btnExportHtml');
  const d = await dl;
  console.log('    download:', d.suggestedFilename());
  await wait(300);
  await zoom(0, 0, W, 700);
  await holdUntil('c13');
  await wait(300);
  mark('end');

  await cdp.send('Page.stopScreencast');
  await wait(200);
  const tEnd = marks.end;
  const out = frames.map(f => ({file: f.file, t: +(f.ts - t0).toFixed(4)})).filter((f, i, a) => i === a.length - 1 || a[i + 1].t > 0);
  fs.writeFileSync(path.join(BUILD, 'frames.json'), JSON.stringify({end: tEnd, frames: out}, null, 0));
  fs.writeFileSync(path.join(BUILD, 'marks.json'), JSON.stringify(marks, null, 2));
  fs.writeFileSync(path.join(BUILD, 'log.json'), JSON.stringify({errors, requests, frames: out.length, seconds: tEnd}, null, 2));
  console.log(`frames ${out.length}, ${tEnd.toFixed(2)} s, avg ${(out.length / tEnd).toFixed(1)} fps; JS errors ${errors.length}; http requests ${requests.length}`);
  await browser.close();
  if (errors.length || requests.length) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
