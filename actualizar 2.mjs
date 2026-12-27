// Actualizador: datos, modelos, laboratorio y predicciones
import fs from 'fs';
const L={E0:'Premier League',SP1:'LaLiga',D1:'Bundesliga',I1:'Serie A',F1:'Ligue 1'},C={E0:'PL',SP1:'PD',D1:'BL1',I1:'SA',F1:'FL1'},S={m:[],fx:[],h:[]},err=[];
if(fs.existsSync('data.json')){const o=JSON.parse(fs.readFileSync('data.json'));S.m=o.m||[];S.h=o.h||[];S.cal=o.cal}
const day=s=>{const[d,m,y]=s.split('/').map(Number);return Date.UTC(y<100?2000+y:y,m-1,d)/864e5},ds=d=>new Date(d*864e5).toLocaleDateString('es-ES',{timeZone:'UTC'});

function csv(t){const r=t.replace(/^\uFEFF/,'').replace(/[<>&"]/g,'').split(/\r?\n/).map(x=>x.split(',')),H=r.shift();let n=0;
for(const x of r){const o={};H.forEach((h,i)=>o[h]=x[i]);if(!L[o.Div]||!o.Date)continue;
const q=k=>+o['B365'+k]||+o['Avg'+k]||0,played=o.FTHG!==''&&o.FTHG!=null;
const m=[o.Div,day(o.Date),o.HomeTeam,o.AwayTeam,played?+o.FTHG:null,played?+o.FTAG:null,q('H'),q('D'),q('A'),q('>2.5'),q('<2.5')];
const a=played?S.m:S.fx,i=a.findIndex(z=>z[0]==m[0]&&z[1]==m[1]&&z[2]==m[2]&&z[3]==m[3]);i<0?a.push(m):a[i]=m;n++}
S.m.sort((a,b)=>a[1]-b[1]);return n}

// Fuerzas de ataque y defensa con más peso a lo reciente (semivida de 180 días)
function fit(ms,t){const T={},g=n=>T[n]||(T[n]={a:1,d:1,n:0});let w=ms.map(m=>Math.pow(.5,(t-m[1])/180)),sh=0,sa=0,sw=0;
ms.forEach((m,i)=>{sh+=w[i]*m[4];sa+=w[i]*m[5];sw+=w[i];g(m[2]).n++;g(m[3]).n++});const h=sh/sw,a=sa/sw;
for(let it=0;it<8;it++){const s={};for(const n in T)s[n]=[2,2,2,2];
ms.forEach((m,i)=>{const H=T[m[2]],A=T[m[3]],x=s[m[2]],y=s[m[3]],W=w[i];
x[0]+=W*m[4];x[1]+=W*h*A.d;x[2]+=W*m[5];x[3]+=W*a*A.a;y[0]+=W*m[5];y[1]+=W*a*H.d;y[2]+=W*m[4];y[3]+=W*h*H.a});
for(const n in T){T[n].a=s[n][0]/s[n][1];T[n].d=s[n][2]/s[n][3]}}return{T,h,a}}

// Matriz de marcadores Poisson con corrección Dixon-Coles
function pred(f,hn,an){const H=f.T[hn],A=f.T[an];if(!H||!A||H.n<6||A.n<6)return null;
const l=f.h*H.a*A.d,u=f.a*A.a*H.d,po=(k,x)=>{let p=Math.exp(-x);for(let i=1;i<=k;i++)p*=x/i;return p},rho=-.08;
const p=[0,0,0,0,0],sc=[];let b=0,s=0;
for(let i=0;i<11;i++)for(let j=0;j<11;j++){let v=po(i,l)*po(j,u);
if(!i&&!j)v*=1-l*u*rho;else if(!i&&j==1)v*=1+l*rho;else if(i==1&&!j)v*=1+u*rho;else if(i==1&&j==1)v*=1-rho;
s+=v;p[i>j?0:i==j?1:2]+=v;p[i+j>2?3:4]+=v;if(i&&j)b+=v;sc.push([v,i+'-'+j])}
return{p:p.map(x=>x/s),b:b/s,sc:sc.sort((x,y)=>y[0]-x[0]).slice(0,3),l,u}}

const MK=['Local','Empate','Visitante','Más de 2,5','Menos de 2,5'];
const won=(k,h,a)=>[h>a,h==a,h<a,h+a>2,h+a<3][k];
const stat=b=>{let n=b.length,pr=0,g=0,lo=0,pk=0,dd=0,w=0,br=0,ll=0,sq=0;
for(const x of b){const r=x.y?x.o-1:-1;pr+=r;sq+=r*r;r>0?(g+=r,w++):lo++;pk=Math.max(pk,pr);dd=Math.max(dd,pk-pr);br+=(x.p-x.y)**2;ll-=Math.log(Math.max(1e-6,x.y?x.p:1-x.p))}
const y=n?pr/n:0,se=n>1?Math.sqrt((sq/n-y*y)/n):9;return{n,pr,y,hit:w/n,pf:lo?g/lo:0,dd,br:br/n,ll:ll/n,lo:y-1.96*se,hi:y+1.96*se}};

function mc(b){if(!b.length)return 1;let neg=0;for(let s=0;s<500;s++){let t=0;for(let i=0;i<b.length;i++){const x=b[Math.random()*b.length|0];t+=x.y?x.o-1:-1}if(t<0)neg++}return neg/500}


function lab(){const lib=[],cal={};for(const d in L){const ms=S.m.filter(m=>m[0]==d),P=[],E={};let f,nx=0;
for(const m of ms){if(m[1]>=nx){const past=ms.filter(x=>x[1]<m[1]&&x[1]>m[1]-730);f=past.length>=200?fit(past,m[1]):null;nx=m[1]+14}
const e=1/(1+10**(-((E[m[2]]??1500)+65-(E[m[3]]??1500))/400)),r=f&&pred(f,m[2],m[3]);
if(r)P.push([m,r.p,mix(r.p,e)]);const g=20*((m[4]>m[5]?1:m[4]==m[5]?.5:0)-e);E[m[2]]=(E[m[2]]??1500)+g;E[m[3]]=(E[m[3]]??1500)-g}
const bins=[0,1,2,3,4].map(()=>[0,0,0]);let bm=0,bk=0,n=0;
for(const[m,,q]of P){const y=+(m[4]>m[5]),b=bins[Math.min(4,q[0]*5|0)];b[0]+=q[0];b[1]+=y;b[2]++;if(m[6]&&m[7]&&m[8]){const k=(1/m[6])/(1/m[6]+1/m[7]+1/m[8]);bm+=(q[0]-y)**2;bk+=(k-y)**2;n++}}
cal[d]={bins:bins.map(b=>[b[0]/b[2]||0,b[1]/b[2]||0,b[2]]),bm:bm/n,bk:bk/n};
for(const[mod,i,ks]of[['Dixon-Coles',1,[0,1,2,3,4]],['Dixon-Coles + Elo',2,[0,1,2]]])for(const k of ks)for(const u of[.03,.06,.1]){const b=[];
P.forEach((x,j)=>{const m=x[0],o=m[6+k],p=x[i][k];if(o>1&&p*o-1>=u)b.push({o,p,y:+won(k,m[4],m[5]),j})});
const cut=P.length*.7,tr=stat(b.filter(x=>x.j<cut)),te=stat(b.filter(x=>x.j>=cut)),a=stat(b);
let s=tr.y<=0||te.y<=0?'Descartada':te.n>=50&&tr.n>=100&&te.lo>0?'Validada':'Experimental';
if(s=='Validada'&&stat(b.slice(-50)).y<-.1)s='Suspendida';
lib.push({d,mod,i,k,u,s,n:a.n,w:Math.round((a.hit||0)*a.n),pr:a.pr,y:a.y,ev:b.reduce((t,x)=>t+x.p*x.o-1,0)/(b.length||1),dd:a.dd,pf:a.pf,br:a.br||0,ll:a.ll||0,te:{y:te.y,n:te.n,lo:te.lo,hi:te.hi},risk:mc(b)})}
cal[d].E=E}return{lib,cal}}
function mix(p,e){const x=p[1];return[(p[0]+(1-x)*e)/2,x,(p[2]+(1-x)*(1-e))/2,p[3],p[4]]}

const base='https://www.football-data.co.uk/',now=Date.now(),dt=new Date(),y=dt.getUTCFullYear()-(dt.getUTCMonth()<6?1:0),sc=a=>String(a%100).padStart(2,'0')+String((a+1)%100).padStart(2,'0');
async function get(u,h){const r=await fetch(u,{headers:h,signal:AbortSignal.timeout(30000)});if(!r.ok)throw new Error(r.status);return r}
let ok=0;const first=!S.m.length;
for(const u of[...Array.from({length:first?5:1},(_,i)=>y-(first?4-i:0)).flatMap(a=>Object.keys(L).map(d=>`mmz4281/${sc(a)}/${d}.csv`)),'fixtures.csv'])
try{ok+=csv(await(await get(base+u)).text())}catch(e){err.push(`football-data.co.uk: fallo en ${u} (${e.message})`)}

// Calendario completo (football-data.org, clave gratuita)
const cal=[],tok=process.env.FD_TOKEN,clean=s=>String(s).replace(/[<>&"]/g,'');
if(!tok)err.push('Falta la clave FD_TOKEN: el calendario está incompleto.');
else for(const d in L)try{const j=await(await get(`https://api.football-data.org/v4/competitions/${C[d]}/matches`,{'X-Auth-Token':tok})).json();
for(const x of j.matches)cal.push({l:d,id:x.id,t:x.utcDate,j:x.matchday,s:x.status,h:clean(x.homeTeam.shortName||x.homeTeam.name),a:clean(x.awayTeam.shortName||x.awayTeam.name),g:x.score.fullTime.home==null?null:[x.score.fullTime.home,x.score.fullTime.away]});ok++}
catch(e){err.push(`Calendario ${L[d]}: fallo (${e.message})`)}
if(!ok){console.error(err);process.exit(1)}

// Empareja nombres entre las dos fuentes usando fecha y marcador
const V={};for(const c of cal)if(c.g)for(const m of S.m)if(m[0]==c.l&&Math.abs(m[1]-Date.parse(c.t)/864e5)<=1.5&&m[4]==c.g[0]&&m[5]==c.g[1])for(const[n,z]of[[c.h,m[2]],[c.a,m[3]]]){const v=V[c.l+n]??={};v[z]=(v[z]||0)+1}
const nm=(d,n)=>V[d+n]?Object.entries(V[d+n]).sort((a,b)=>b[1]-a[1])[0][0]:n;
if(!cal.length)for(const x of S.fx)cal.push({l:x[0],t:new Date(x[1]*864e5+43200000).toISOString(),s:'SCHEDULED',h:x[2],a:x[3],g:null});

const R=lab(),F={};
for(const c of cal){const t=Date.parse(c.t);if(!['SCHEDULED','TIMED'].includes(c.s)||t<now||t>now+10*864e5)continue;
const d=c.l,h=nm(d,c.h),a=nm(d,c.a),day_=Math.floor(t/864e5);
const od=S.fx.find(x=>x[0]==d&&x[2]==h&&x[3]==a&&Math.abs(x[1]-day_)<=1);if(od)c.o=od.slice(6);
const ms=S.m.filter(m=>m[0]==d&&m[1]>day_-730);if(ms.length<200)continue;const r=pred(F[d]??=fit(ms,day_),h,a);if(!r)continue;
const E=R.cal[d].E,q=mix(r.p,1/(1+10**(-((E[h]??1500)+65-(E[a]??1500))/400)));Object.assign(c,{p:q,b:r.b,x:r.sc[0][1],xg:[r.l,r.u]});
if(!c.o)continue;const picks=[];
for(const st of R.lib)if(st.d==d&&st.s=='Validada'){const p=(st.i==1?r.p:q)[st.k],o=c.o[st.k],ev=p*o-1;if(o>1&&ev>=st.u)picks.push({k:st.k,o,p,ev,mod:st.mod,y:st.te.y,n:st.te.n})}
c.r=picks.sort((a,b)=>b.ev-a.ev)[0]||null;
if(!S.h.some(z=>z.h==h&&z.a==a&&z.t==day_))S.h.unshift({d,h,a,t:day_,at:dt.toISOString(),p:q,bets:c.r?[[c.r.k,c.r.o]]:[]})}
for(const z of S.h){const m=S.m.find(m=>m[0]==z.d&&m[2]==z.h&&m[3]==z.a&&Math.abs(m[1]-z.t)<=1);if(m){z.g=[m[4],m[5]];z.pl=z.bets.reduce((s,[k,o])=>s+(won(k,...z.g)?o-1:-1),0)}}
for(const d in R.cal)delete R.cal[d].E;
const n=Object.fromEntries(Object.keys(L).map(d=>[d,[S.m.filter(m=>m[0]==d).length,cal.filter(c=>c.l==d).length]]));
fs.writeFileSync('data.json',JSON.stringify({upd:dt.toISOString(),err,n,m:S.m,cal,lib:R.lib,q:R.cal,h:S.h}));
console.log('Histórico y calendario por liga:',n,'Errores:',err);
