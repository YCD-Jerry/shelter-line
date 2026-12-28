// node photo.cjs url beats prefix [hold cam per beat]
const c=require('/home/user/shelter-line/skills/dancing-line-fan-level/scripts/common.cjs');
(async()=>{const [url,beats,pre]=process.argv.slice(2);const L=beats.split(',').map(s=>{const [b,cam]=s.split('@');return{b:+b,cam:cam&&cam.split('/').map(Number)}});const br=await c.launch();
const {page}=await c.openGame(br,url,{mute:true,auto:true,debug:true,from:c.fromBar(L[0].b,4),at:L[0].b,fixed:true},{viewport:{width:960,height:640},scale:1,clock:true});
for(const [i,{b,cam}] of L.entries()){await page.evaluate(b=>window.__review.hold&&window.__review.hold(b),b);await c.advance(page,b);
await page.evaluate((cam)=>{const V=window.__review;V.scene.traverse(o=>{if(/way|sign|cent|%|percent|gem|crown|mark|corner|ring|glint/.test(o.name||''))o.visible=false;});V.line.visible=false;for(const o of V.ignore)if(o!==V.world.sky)o.visible=false;if(cam){const h=V.pathAt(V.beat());V.camOverride({pos:[h.x+cam[0],cam[1],h.z+cam[2]],look:[h.x+cam[3],cam[4],h.z+cam[5]],fov:cam[6]||40});}else V.camOverride(null);document.querySelectorAll('body > *:not(canvas)').forEach(e=>{if(!e.querySelector||!e.querySelector('canvas'))e.style.opacity=0;});},cam);
await c.shoot(page,`${pre}${b}_${i}.jpg`);}await br.close();})().catch(e=>{console.error(e.message);process.exit(1)});
