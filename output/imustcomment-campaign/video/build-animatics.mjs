import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const here=path.dirname(fileURLToPath(import.meta.url));
const specs=[
 {id:'animatic-main',duration:25,scenes:[
  {s:0,e:4,k:'The opening',h:'Ah. I must comment on this one.',b:'Original comedy clip: dance → flying slipper → recovery.',tag:'COMEDY FOOTAGE PENDING'},
  {s:4,e:7,k:'That familiar moment',h:'Comments are off.',b:'Open the source video’s share menu. Copy the video link.',tag:'SOURCE CAPTURE PENDING'},
  {s:7,e:13,k:'The next step',h:'Copy. Paste. Open discussion.',b:'Go to imustcomment.space. Paste the public video link and tap Open discussion.',tag:'LIVE INTERACTION CAPTURE PENDING'},
  {s:13,e:19,k:'Your take goes here',h:'Read the takes. Add yours.',b:'Example for the campaign-owned clip: “Na the confidence before the slipper flew 😂”',tag:'EXAMPLE COMMENT · NOT A LIVE POST'},
  {s:19,e:22,k:'Bring your people',h:'Share the discussion.',b:'Copy the discussion URL from the browser and send it to a friend.',tag:'SHARE CAPTURE PENDING'},
  {s:22,e:25,k:'imustcomment',h:'Comments off. Conversation on.',b:'Start or join an independent discussion.',tag:'BRAND END CARD'}]},
 {id:'animatic-short-a',duration:12,scenes:[
  {s:0,e:3,k:'The funny-video hook',h:'The video was funny. I came for the comments.',b:'',tag:'OPENING FOOTAGE PENDING'},
  {s:3,e:9,k:'Comments off?',h:'Copy. Paste. Comment.',b:'Bring the public video link to imustcomment.space.',tag:'LIVE DEMO CAPTURE PENDING'},
  {s:9,e:12,k:'imustcomment',h:'Comments off. Conversation on.',b:'Add your take. Share the discussion.',tag:'BRAND END CARD'}]},
 {id:'animatic-short-b',duration:12,scenes:[
  {s:0,e:3,k:'The say-something hook',h:'They switched off comments. I still have something to say.',b:'',tag:'OPENING FOOTAGE PENDING'},
  {s:3,e:9,k:'Comments off?',h:'Copy. Paste. Comment.',b:'Bring the public video link to imustcomment.space.',tag:'LIVE DEMO CAPTURE PENDING'},
  {s:9,e:12,k:'imustcomment',h:'Comments off. Conversation on.',b:'Add your take. Share the discussion.',tag:'BRAND END CARD'}]}
];
for(const spec of specs){
 const dir=path.join(here,spec.id);await mkdir(dir,{recursive:true});
 await copyFile(path.join(here,'../source/nunito-latin.woff2'),path.join(dir,'nunito.woff2'));
 await copyFile(path.join(here,'../brand-logo.png'),path.join(dir,'logo.png'));
 await copyFile(path.join(here,'node_modules/gsap/dist/gsap.min.js'),path.join(dir,'gsap.min.js'));
 const clips=spec.scenes.map((x,i)=>`<section id="s${i}" class="clip scene" data-start="${x.s}" data-duration="${Math.min(spec.duration,x.e+.3)-x.s}" data-track-index="${i}" style="z-index:${i+1}"><div class="scene-content"><div class="brand"><img src="logo.png" alt=""><span>imustcomment</span></div><p class="kicker">${x.k}</p><h1 class="title">${x.h}</h1><div class="rule"></div><p class="body">${x.b}</p><p class="tag">${x.tag}</p><p class="url">imustcomment.space</p></div></section>`).join('');
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=1080,height=1920"><title>${spec.id} — REVIEW ONLY</title><script src="gsap.min.js"></script><style>
 @font-face{font-family:Nunito;src:url(nunito.woff2);font-weight:200 1000}@font-face{font-family:Impact;src:local('Impact')}*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1920px;overflow:hidden;background:#143fb7;color:#fff8ee;font-family:Nunito,sans-serif}.root{width:100%;height:100%;position:relative;overflow:hidden}.scene{position:absolute;inset:0;background:#143fb7}.scene-content{width:100%;height:100%;padding:165px 88px 265px;display:flex;flex-direction:column;gap:38px}.brand{display:flex;gap:22px;align-items:center;font-size:43px;font-weight:1000;letter-spacing:-1px}.brand img{width:84px;height:84px;background:white;border-radius:15px;padding:5px}.kicker{font-size:28px;font-weight:900;letter-spacing:3px;text-transform:uppercase;margin-top:45px;color:#cbdcff}.title{font-family:Impact,sans-serif;font-style:oblique 12deg;font-size:150px;line-height:.99;letter-spacing:-1px;text-transform:uppercase;font-weight:900;max-width:900px}.rule{height:3px;background:#cbdcff;width:100%;flex-shrink:0}.body{font-size:43px;line-height:1.3;font-weight:800;max-width:880px}.tag{font-size:24px;font-weight:900;letter-spacing:1.4px;color:#cbdcff;line-height:1.4}.url{margin-top:auto;font-size:63px;line-height:1;font-weight:1000;letter-spacing:-2px;border-top:3px solid #cbdcff;padding-top:35px}.review{position:absolute;z-index:100;top:64px;left:88px;font-size:23px;color:#fff8ee;font-weight:900;letter-spacing:1.5px}.footnote{position:absolute;z-index:100;bottom:142px;left:88px;max-width:890px;font-size:27px;line-height:1.3;font-weight:800;color:#fff8ee}
 </style></head><body><div class="root" data-composition-id="main" data-start="0" data-duration="${spec.duration}" data-width="1080" data-height="1920">${clips}<p class="review">ANIMATIC · REVIEW ONLY</p><p class="footnote">Footage and narration pending. This is a timing preview, not a finished ad.</p></div><script>
 window.__timelines=window.__timelines||{};
 const tl=gsap.timeline({paused:true});
 const scenes=${JSON.stringify(spec.scenes)};
 scenes.forEach((s,i)=>{const p='#s'+i;
  if(i>0)tl.from(p,{x:1080,duration:.3,ease:'power3.out'},s.s);
  tl.from(p+' .brand',{y:18,opacity:0,duration:.32,ease:'power2.out'},s.s+.08);
  tl.from(p+' .kicker',{x:-28,opacity:0,duration:.32,ease:'power3.out'},s.s+.14);
  tl.from(p+' .title',{y:55,opacity:0,duration:.42,ease:'expo.out'},s.s+.2);
  tl.from(p+' .rule',{scaleX:0,transformOrigin:'left',duration:.4,ease:'power2.inOut'},s.s+.28);
  tl.from(p+' .body',{y:25,opacity:0,duration:.4,ease:'power2.out'},s.s+.35);
  tl.from(p+' .tag',{x:-20,opacity:0,duration:.3,ease:'power3.out'},s.s+.43);
  tl.from(p+' .url',{y:25,opacity:0,duration:.35,ease:'expo.out'},s.s+.49);
 });window.__timelines.main=tl;
 </script></body></html>`;
 await writeFile(path.join(dir,'index.html'),html);
 await writeFile(path.join(dir,'package.json'),JSON.stringify({private:true,scripts:{check:'hyperframes check .',render:'hyperframes render . --fps 30 --quality standard'}},null,2));
 await copyFile(path.join(here,'DESIGN.md'),path.join(dir,'DESIGN.md'));
 console.log(dir);
}
