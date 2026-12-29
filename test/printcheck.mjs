import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve(import.meta.dirname,'..');
const server=http.createServer((req,res)=>{let p=req.url.split('?')[0]; if(p==='/')p='/index.html'; fs.readFile(path.join(root,p),(e,d)=>{res.writeHead(e?404:200);res.end(d)})});
await new Promise(r=>server.listen(0,r)); const port=server.address().port;
const b=await chromium.launch({executablePath:'/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',args:['--no-sandbox']});
const page=await b.newPage({viewport:{width:1280,height:900}});
await page.goto(`http://127.0.0.1:${port}/`); await page.waitForTimeout(500);
await page.locator('[data-tab="print"]').click();
for(const gid of ['baucua','yutnori','fukuwarai','grapes','vasilopita','tombola','firstfooting','waves']){
 await page.locator(`#print-game-selector [data-pid="${gid}"]`).click(); await page.waitForTimeout(200);
 await page.emulateMedia({media:'print'});
 const m=await page.evaluate(()=>{const sh=document.getElementById('print-sheet');return {client:sh.clientHeight,scroll:sh.scrollHeight}});
 console.log(gid,m, m.scroll<=m.client+2?'OK':'CLIP');
 await page.emulateMedia({media:'screen'});
}
await b.close();server.close();
