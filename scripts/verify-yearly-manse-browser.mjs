import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(path.join(process.env.RUNNER_TEMP,"unlog-browser","package.json"));
const {chromium}=require("playwright");
const dir="stabilization-results";
const fixtures=JSON.parse(fs.readFileSync(dir+"/manse-fixtures.json","utf8"));
const root="http://127.0.0.1:4173/unlog-web/";
const css=[...fs.readFileSync("out/index.html","utf8").matchAll(/<link[^>]+href="([^"]+\.css)"[^>]*>/g)].map(m=>m[1]);
assert.ok(css.length>0,"actual Pages CSS missing");
const browser=await chromium.launch();
const result=[];
try {
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const page=await browser.newPage({viewport});
  await page.goto(root);
  for(const [id,html] of Object.entries(fixtures)){
   await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">'+css.map(h=>'<link rel="stylesheet" href="'+h+'">').join("")+'</head><body><div class="app-viewport"><div class="app-frame"><div class="app-shell"><main class="app-scroll"><div class="mx-5">'+html+'</div></main></div></div></div></body></html>',{waitUntil:"networkidle"});
   await page.evaluate(()=>document.fonts.ready);
   const r=await page.evaluate(()=>{
    const labels=[...document.querySelectorAll("p")].filter(p=>p.className.includes("text-[#514A70]")&&p.className.includes("leading-5"));
    const columns=labels.map(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();const range=document.createRange();range.selectNodeContents(el);const text=range.getBoundingClientRect();return {text:el.textContent,font:getComputedStyle(el).fontSize,lineHeight:getComputedStyle(el).lineHeight,overflow:el.scrollWidth>el.clientWidth+1,contained:text.left>=p.left-1&&text.right<=p.right+1&&r.width>0&&r.height>0};});
    const title=[...document.querySelectorAll("p")].find(p=>p.textContent==="✦ 나의 만세력");
    const frame=document.querySelector(".app-frame").getBoundingClientRect();
    return {columns,titleSize:getComputedStyle(title).fontSize,frameWidth:frame.width,fontLoaded:document.fonts.check('14px NanumSquare')};
   });
   assert.equal(r.columns.length,8);assert.equal(r.titleSize,"16px");assert.equal(r.frameWidth,viewport.width===390?390:430);assert.ok(r.fontLoaded);
   for(const c of r.columns){assert.equal(c.font,"14px");assert.equal(c.lineHeight,"20px");assert.equal(c.overflow,false);assert.equal(c.contained,true);}
   await page.screenshot({path:dir+"/manse-"+viewport.width+"-"+id+".png"});
   result.push({viewport,id,...r});console.log("PASS YEARLY MANSE "+viewport.width+" "+id+" 8 labels 14px no overflow");
  }
  await page.close();
 }
}finally{await browser.close();}
fs.writeFileSync(dir+"/manse-layout.json",JSON.stringify(result,null,2));
