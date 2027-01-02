import { chromium } from "playwright";
// #79: con partida guardada, los dos botones del Modo historia caben dentro de la tarjeta y de la pantalla (móvil vertical).
import { seeded } from "./e2e-util.mjs";
const URL=process.argv[2]||"http://localhost:4173/"; let fallos=0;
const b=await chromium.launch();
for(const [n,W,H] of [["se-v",375,667],["i14-v",390,844],["p7-v",412,915],["ipad-v",820,1180],["lap",1366,768]]){
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:W<1000,isMobile:W<1000});
await seeded(ctx); await ctx.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, r=>r.abort());
 const p=await ctx.newPage();
 await p.goto(URL);await p.waitForSelector(".nx-mode.s-story");
 // usa una partida guardada de verdad: se genera arrancando historia una vez
 for(let i=0;i<6&&!(await p.$(".nx-historia"));i++){await p.click(".nx-mode.s-story .ms-cta").catch(()=>{});await p.waitForTimeout(600);}
 await p.waitForSelector(".nx-historia iframe.on",{timeout:30000});
 const fr=()=>p.frames().find(x=>x.url().includes("clasico.html"));
 await fr().locator("#franchise-grid > *").first().click();await fr().locator("#season-grid > *").first().click();await fr().locator("#queen-grid > *").first().click();await fr().locator("#btn-start").click();
 await p.waitForTimeout(800);
 for(let i=0;i<40;i++){ await fr().evaluate(()=>{const q=s=>document.querySelector(s);for(const s of ["#story-go","#story-next","#hub-skip",".dlg"]){const e=q(s);if(e){e.click();return}}}).catch(()=>{}); await p.waitForTimeout(150); if(await fr().evaluate(()=>!!localStorage.getItem("dftc-story-save")).catch(()=>false))break;} await p.reload();await p.waitForSelector(".nx-mode.s-story .ms-cta.alt");await p.waitForTimeout(800);
 const m=await p.evaluate(()=>{const c=document.querySelector(".nx-mode.s-story").getBoundingClientRect();const a=document.querySelector(".nx-mode.s-story .ms-cta.alt").getBoundingClientRect();return {card:[Math.round(c.left),Math.round(c.right)],alt:[Math.round(a.left),Math.round(a.right)],vw:innerWidth}});
 const c=m.card,a=m.alt,ok=c[0]>=0&&c[1]<=m.vw&&a[0]>=c[0]&&a[1]<=c[1];console.log(ok?"ok":"FALLO",n,JSON.stringify(m));if(!ok)fallos++;
 await ctx.close();
}
await b.close();
if(fallos){console.log("FALLO: botón cortado o tarjeta fuera de pantalla");process.exit(1);}
