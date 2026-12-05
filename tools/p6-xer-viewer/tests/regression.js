/* Regression test for P6 XER Viewer. Needs Playwright: npm i playwright && node tests/regression.js
   Loads the embedded sample (KRN-OFB, 51 activities) and checks filters, shortcuts, data-date jump,
   WBS colours, HTML export/reopen, responsive overflow, network requests and JS errors. */
const {chromium}=require('playwright');const fs=require('fs');
const path=require('path'),os=require('os');
const V='file://'+path.resolve(__dirname,'..','P6 XER Viewer.html').split('/').map(encodeURIComponent).join('/').replace('%3A',':');
const OUT=os.tmpdir();
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++;};
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1600,height:900},acceptDownloads:true});const p=await ctx.newPage();
 const errs=[],reqs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 p.on('request',r=>{if(/^https?:/.test(r.url()))reqs.push(r.url())});
 await p.goto(V);
 ok(await p.isVisible('#btnSample'),'sample button on welcome');
 await p.click('#btnSample');await p.waitForSelector('#tableCanvas .row');
 const cnt=async()=>(await p.textContent('#stCounts')).replace(/\s+/g,' ').trim();
 ok(/51 \/ 51/.test(await cnt()),'sample loads 51 acts: '+await cnt());
 await p.click('#btnExpand');
 await p.selectOption('#fStatus','TK_NotStart');await p.waitForTimeout(300);
 const c1=await cnt();ok(/\d+ \/ 51/.test(c1),'status filter: '+c1);
 const expect=await p.evaluate(()=>P6.State.model.activities.filter(a=>a.status==='TK_NotStart').length);
 ok(c1.includes(expect+' / 51'),'status count matches model ('+expect+')');
 await p.selectOption('#fStatus','');
 await p.click('#btnCritical');await p.waitForTimeout(300);
 const c2=await cnt();const ec=await p.evaluate(()=>P6.State.model.activities.filter(a=>a.isCritical===true).length);
 ok(c2.includes(ec+' / 51')&&ec>0,'critical-only: '+c2+' expected '+ec);
 ok(await p.getAttribute('#btnCritical','aria-pressed')==='true','aria-pressed true');
 await p.click('#btnReset');await p.waitForTimeout(300);
 ok(/51 \/ 51/.test(await cnt())&&await p.getAttribute('#btnCritical','aria-pressed')==='false','reset clears new filters');
 // shortcuts
 await p.click('#tableBody');await p.keyboard.press('/');
 ok(await p.evaluate(()=>document.activeElement.id)==='fName','"/" focuses search');
 await p.keyboard.type('lift');await p.waitForTimeout(400);ok(!/51 \/ 51/.test(await cnt()),'search filters: '+await cnt());
 await p.keyboard.press('Escape');await p.waitForTimeout(400);await p.click('#btnExpand');await p.waitForTimeout(200);ok(/51 \/ 51/.test(await cnt())&&(await p.inputValue('#fName'))==='','Esc clears search; Expand All restores 51/51');
 await p.keyboard.press('Control+f');ok(await p.evaluate(()=>document.activeElement.id)==='fName','Ctrl+F focuses search');
 // data date
 await p.evaluate(()=>{document.getElementById('ganttBody').scrollLeft=900});
 await p.click('#btnDataDate');await p.waitForTimeout(300);
 const sl=await p.evaluate(()=>document.getElementById('ganttBody').scrollLeft);ok(sl<900,'Data Date scrolls gantt back (scrollLeft '+sl+')');ok(/data date/i.test(await p.textContent('#stMsg')),'Data Date status message');
 // WBS style
 const bg=()=>p.evaluate(()=>document.querySelector('#tableCanvas .row.grow').style.backgroundColor);
 const soft=await bg();
 await p.click('#btnSettings');await p.selectOption('#settingsPanel select >> nth=-1','classic').catch(async()=>{});
 const sel=await p.evaluateHandle(()=>[...document.querySelectorAll('#settingsPanel select')].find(s=>[...s.options].some(o=>o.value==='classic')));
 await sel.asElement().selectOption('classic');
 await p.click('text=Apply settings');await p.waitForTimeout(400);
 const classic=await bg();ok(soft!==classic,'WBS style toggles ('+soft+' -> '+classic+')');
 await p.click('#btnSettings');const s2=await p.evaluateHandle(()=>[...document.querySelectorAll('#settingsPanel select')].find(s=>[...s.options].some(o=>o.value==='classic')));await s2.asElement().selectOption('soft');await p.click('text=Apply settings');await p.waitForTimeout(300);
 // export html + reopen, ensure no sample bloat
 await p.selectOption('#fStatus','TK_NotStart');await p.waitForTimeout(300);
 await p.click('#btnExportLayout');
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#btnExportHtml')]);
 const out=path.join(OUT,'p6-xer-export.html');await dl.saveAs(out);
 const html=fs.readFileSync(out,'utf8');ok(!html.includes('id="sampleXer"'),'export strips embedded sample');
 const p2=await ctx.newPage();p2.on('pageerror',e=>errs.push('p2 '+e));await p2.goto('file://'+out);await p2.waitForSelector('#tableCanvas .row');
 ok(/51 \/ 51|\d+ \/ 51/.test((await p2.textContent('#stCounts'))),'exported file reopens: '+(await p2.textContent('#stCounts')).replace(/\s+/g,' '));
 ok(await p2.inputValue('#fStatus')==='TK_NotStart','status filter restored from export');
 // screenshots
 await p.selectOption('#fStatus','');await p.waitForTimeout(300);
 await p.click('text=M100').catch(()=>{});await p.waitForTimeout(300);
 await p.screenshot({path:path.join(OUT,'p6-after-1600.png')});
 for(const w of [1280,1024,768]){await p.setViewportSize({width:w,height:800});await p.waitForTimeout(400);await p.screenshot({path:path.join(OUT,`p6-after-${w}.png`)});
   ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow at '+w);}
 ok(reqs.length===0,'no http requests');ok(errs.length===0,'no JS errors '+JSON.stringify(errs));
 console.log(fails?'FAILURES: '+fails:'ALL PASS');await b.close();process.exit(fails?1:0);})();
