import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const require=createRequire(import.meta.url);
let playwright;
try { playwright=require('playwright'); }
catch { playwright=require(process.env.PLAYWRIGHT_MODULE || '/Users/sola/.agents/skills/gstack/node_modules/playwright'); }
const browser=await playwright.chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
const assets=JSON.parse(await readFile(path.join(here,'assets.json'),'utf8'));
await mkdir(path.join(here,'../exports'),{recursive:true});
const results=[];
for(const a of assets){
 await page.setViewportSize({width:a.width,height:a.height});
 await page.goto(pathToFileURL(path.join(here,a.id+'.html')).href);
 await page.evaluate(()=>document.fonts.ready);
 const layout=await page.evaluate(()=>{const root=document.querySelector('article');const r=root.getBoundingClientRect();return [...root.querySelectorAll('h1,.eyebrow,.support,header,footer,.hero,.step,.url-field')].map(el=>{const b=el.getBoundingClientRect();return {tag:el.className||el.tagName,text:el.textContent.slice(0,70),x:b.x,y:b.y,w:b.width,h:b.height,overflow:b.x<r.x||b.y<r.y||b.right>r.right+1||b.bottom>r.bottom+1};});});
 if(layout.some(x=>x.overflow)) throw new Error(`${a.id}: content overflow ${JSON.stringify(layout.filter(x=>x.overflow))}`);
 await page.screenshot({path:path.join(here,'../exports',a.id+'.png'),fullPage:false});
 results.push({...a,layout});
 console.log(a.id);
}
await page.setViewportSize({width:1220,height:1700});
await page.goto(pathToFileURL(path.join(here,'gallery.html')).href);
await page.waitForFunction(()=>[...document.querySelectorAll('img')].every(x=>x.complete));
await page.screenshot({path:path.join(here,'../asset-review.png'),fullPage:true});
await writeFile(path.join(here,'../layout-check.json'),JSON.stringify(results,null,2));
await browser.close();
console.log(`Exported ${results.length} PNGs. Layout bounds passed.`);
