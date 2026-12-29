import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve(import.meta.dirname,'..');
const mime={'.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/index.html'; fs.readFile(path.join(root,p),(e,d)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(d)})});
await new Promise(r=>server.listen(0,r)); const port=server.address().port;
const b=await chromium.launch({executablePath:'/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',args:['--no-sandbox']});
let pass=0,fail=0; const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};
const shotDir='/home/hatch/workspace/note-drafts/world-newyear-games/screenshots';
fs.mkdirSync(shotDir,{recursive:true});
for(const vp of [{name:'pc',width:1280,height:900},{name:'phone',width:390,height:844}]){
 const ctx=await b.newContext({viewport:vp,hasTouch:vp.name==='phone',isMobile:vp.name==='phone'});
 const page=await ctx.newPage(); const errors=[],external=[];
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('request',r=>{const u=r.url(); if(!u.startsWith(`http://127.0.0.1:${port}`)&&!u.startsWith('data:'))external.push(u)});
 await page.goto(`http://127.0.0.1:${port}/`); await page.waitForTimeout(700);
 await page.screenshot({path:`${shotDir}/${vp.name}-01-catalog.png`});
 ok(vp.name+' catalog 8 cards', await page.locator('#catalog-grid article').count()===8);
 // hero play real tap
 const hb=await page.locator('#hero-play-btn').boundingBox();
 await page.mouse.click(hb.x+hb.width/2,hb.y+hb.height/2); await page.waitForTimeout(400);
 ok(vp.name+' baucua stage', await page.locator('#bc-roll').count()===1);
 // bet + roll
 await page.locator('.bc-tile').first().click();
 await page.locator('#bc-roll').click(); await page.waitForTimeout(1000);
 ok(vp.name+' baucua rolled msg', (await page.locator('#play-stage').innerText()).includes('チップ'));
 await page.screenshot({path:`${shotDir}/${vp.name}-02-baucua.png`});
 const games=[['yutnori','#yut-toss'],['fukuwarai','#fuku-canvas'],['grapes','#grape-start'],['vasilopita','.vasi-slice'],['tombola','#tomb-draw'],['firstfooting','.ff-opt'],['waves','.wave-btn']];
 let i=3;
 for(const [gid,sel] of games){
   await page.locator(`[data-gid="${gid}"]`).click(); await page.waitForTimeout(300);
   ok(vp.name+' '+gid+' renders', await page.locator(sel).count()>0);
   if(gid==='yutnori'){await page.locator('#yut-toss').click(); await page.waitForTimeout(300); ok(vp.name+' yut toss log', (await page.locator('#play-stage').innerText()).includes('マス進む'));}
   if(gid==='fukuwarai'){
     const piece=page.locator('.fuku-piece').first(); const bb=await piece.boundingBox();
     await page.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2); await page.mouse.down();
     await page.mouse.move(bb.x+80,bb.y+60,{steps:8}); await page.mouse.up(); await page.waitForTimeout(200);
     await page.locator('#fuku-score-btn').click(); await page.waitForTimeout(200);
     ok(vp.name+' fuku score', (await page.locator('#play-stage').innerText()).includes('福笑いスコア'));
   }
   if(gid==='grapes'){
     await page.locator('.grape-btn').first().click(); await page.waitForTimeout(200);
     ok(vp.name+' grape blocked before start', (await page.locator('#play-stage').innerText()).includes('0 粒'));
     await page.locator('#grape-start').click(); await page.waitForTimeout(300);
     await page.locator('.grape-btn').nth(1).click(); await page.waitForTimeout(200);
     ok(vp.name+' grape wrong month blocked', (await page.locator('#play-stage').innerText()).includes('0 粒'));
     await page.locator('.grape-btn').first().click(); await page.waitForTimeout(200);
     ok(vp.name+' grape correct month', (await page.locator('#play-stage').innerText()).includes('1 粒'));
     await page.locator('#grape-start').click();
   }
   if(gid==='vasilopita'){await page.locator('.vasi-slice').first().click(); await page.waitForTimeout(200); ok(vp.name+' vasi opened', await page.locator('.vasi-slice[disabled]').count()>=1);}
   if(gid==='tombola'){await page.locator('#tomb-draw').click(); await page.waitForTimeout(200); ok(vp.name+' tomb drawn', (await page.locator('#play-stage').innerText()).includes('残り89'));}
   if(gid==='firstfooting'){
     await page.locator('[data-ans="salt"]').click(); await page.waitForTimeout(200);
     ok(vp.name+' ff wrong judged', (await page.locator('#play-stage').innerText()).includes('正解は'));
     await page.locator('#ff-next').click(); await page.waitForTimeout(200);
     await page.locator('[data-ans="salt"]').click(); await page.waitForTimeout(200);
     ok(vp.name+' ff correct judged', (await page.locator('#play-stage').innerText()).includes('正解！'));
   }
   if(gid==='waves'){await page.locator('.wave-btn').nth(6).click(); await page.waitForTimeout(200); ok(vp.name+' waves done', (await page.locator('#play-stage').innerText()).includes('波7'));}
   await page.screenshot({path:`${shotDir}/${vp.name}-${String(i).padStart(2,'0')}-${gid}.png`}); i++;
 }
 // print studio all sheets
 await page.locator('[data-tab="print"]').click(); await page.waitForTimeout(400);
 for(const gid of ['baucua','yutnori','fukuwarai','grapes','vasilopita','tombola','firstfooting','waves']){
   await page.locator(`#print-game-selector [data-pid="${gid}"]`).click(); await page.waitForTimeout(250);
   const txt=await page.locator('#print-sheet').innerText();
   ok(vp.name+' print '+gid+' 5cm', txt.includes('5cm'));
 }
 await page.locator('#print-game-selector [data-pid="baucua"]').click(); await page.waitForTimeout(300);
 await page.screenshot({path:`${shotDir}/${vp.name}-10-print.png`});
 // guides off keeps pieces
 await page.locator('#print-game-selector [data-pid="fukuwarai"]').click(); await page.waitForTimeout(200);
 await page.locator('#toggle-guides').click(); await page.waitForTimeout(200);
 ok(vp.name+' guides off keeps pieces', (await page.locator('#print-sheet').innerText()).includes('切り抜いて'));
 await page.locator('#toggle-guides').click();
 // print PDF 1 page
 await page.emulateMedia({media:'print'});
 const pdf=await page.pdf({format:'A4',printBackground:true});
 fs.writeFileSync(`/tmp/nyg-print-${vp.name}.pdf`,pdf);
 const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;
 console.log(vp.name,'pdf pages approx',pages,'bytes',pdf.length);
 ok(vp.name+' print pdf 1 page',pages===1);
 await page.emulateMedia({media:'screen'});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
 ok(vp.name+' no h-overflow',!overflow);
 console.log(vp.name,'errors',errors,'external',external);
 ok(vp.name+' errors 0',errors.length===0);
 ok(vp.name+' external 0',external.length===0);
 await ctx.close();
}
await b.close(); server.close();
console.log(`TOTAL ${pass} pass ${fail} fail`);
process.exit(fail?1:0);
