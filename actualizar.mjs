// Descarga los datos, conserva el histórico y registra predicciones (usa las mismas fórmulas que index.html)
import fs from 'fs';
const html=fs.readFileSync('index.html','utf8');
const code=html.slice(html.indexOf('const day=s=>'),html.indexOf('// Walk Forward'));
const L={E0:1,SP1:1,D1:1,I1:1,F1:1},S={m:[],fx:[],h:[]};
if(fs.existsSync('data.json'))Object.assign(S,JSON.parse(fs.readFileSync('data.json')));
const {csv,fit,pred}=new Function('L','S',code+';return{csv,fit,pred}')(L,S);
const now=new Date(),y=now.getUTCFullYear()-(now.getUTCMonth()<6?1:0),code2=a=>String(a%100).padStart(2,'0')+String((a+1)%100).padStart(2,'0');
const first=!S.m.length,base='https://www.football-data.co.uk/',err=[];let ok=0;
async function get(u){try{const r=await fetch(base+u,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw r.status;const n=csv(await r.text());ok+=n}catch(e){err.push('Fallo al descargar '+u+' ('+e+')')}}
for(let a=first?y-4:y;a<=y;a++)for(const d in L)await get(`mmz4281/${code2(a)}/${d}.csv`);
S.fx=[];await get('fixtures.csv');
if(!ok){console.error(err);process.exit(1)}
const today=Math.floor(Date.now()/864e5);
for(const x of S.fx){if(x[1]<today||S.h.some(h=>h.h==x[2]&&h.a==x[3]&&h.t==x[1]))continue;
const ms=S.m.filter(m=>m[0]==x[0]&&m[1]<x[1]&&m[1]>x[1]-730);if(ms.length<200)continue;
const r=pred(fit(ms,x[1]),x[2],x[3]);if(!r)continue;
S.h.unshift({d:x[0],h:x[2],a:x[3],t:x[1],p:r.p,at:now.toISOString(),bets:x.slice(6).map((o,k)=>[k,o]).filter(([k,o])=>o>1&&r.p[k]*o>=1.03)})}
fs.writeFileSync('data.json',JSON.stringify({upd:now.toISOString(),err,m:S.m,fx:S.fx,h:S.h}));
console.log('Partidos:',S.m.length,'Próximos:',S.fx.length,'Errores:',err.length);
