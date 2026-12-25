// The wait by the lake (shared/wait/lake.js) without a browser: does the bar always go forward, does the number make sense, whatever the song says of itself? A second.
//   node levels/your-name/tools/wait.mjs      exit 1: something is wrong

globalThis.document={}; const { Lake } = await import('../shared/wait/lake.js'); let T=0; const words=[]; const g=new Proxy({},{get:(o,k)=>k==='fillText'?(s)=>words.push(s):k in o?o[k]:(...a)=>({addColorStop(){}}),set:(o,k,v)=>(o[k]=v,true)});
function run(name,K,total,past,secs){T=0;const L=new Lake({getContext:()=>g,width:0,height:0},(m)=>{if(m.met)met=T});L.now=()=>T;let met=0,prev=0,still=0,most=0,bad=0;L.say({size:[1280,720,1],words:{left:'{n}s',soon:'soon',near:'near',x:1,y:1,size:17,font:'a'},begin:{past},show:true});const out=[];
 for(;T<total+6&&!met;T+=1/60){if(T<total){if(Math.round(T*60)%6===0)L.say({k:K(T/total),secs:secs?secs(T):undefined})}else if(!L.done)L.say({k:1,done:true});words.length=0;L.frame();if(!Number.isFinite(L.x)||!Number.isFinite(L.left)||L.x<prev-1e-9)bad++;if(L.x-prev<1e-5)still+=1/60;else still=0;if(T<total)most=Math.max(most,still);prev=L.x;if(Math.round(T*60)%Math.round(total*60/8)===0)out.push(words.join('|'))}
 if(bad||most>1||!met||out.some(w=>/NaN|undefined|Infinity/.test(w)))process.exitCode=1;
 console.log(name,'| wrong',bad,'longest stand',most.toFixed(1)+'s','met after',(met-total).toFixed(1),'\n  ',out.join('  '))}
const past=[0,2,4,6,8,10,12,14,16,18,20];
run('known, true',t=>t,20,past,t=>20-t); run('known, no secs',t=>t,20,past); run('first time',t=>t<.2?t*3:.6+(t-.2)*.46,60,null,t=>12);
run('known but 3x longer',t=>Math.floor(t*6)/6,60,past,t=>Math.max(1,20-t)); run('busy 15 s',t=>t<.3?t:t<.8?.3:t,30,past,t=>30-t); run('NaN secs',t=>t,20,past,()=>NaN);
