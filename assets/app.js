(()=>{"use strict";
const $=s=>document.querySelector(s),app=$("#app"),KEY="nurseq1";
const esc=s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let D=[],sel=new Set(),term="",len=20,S=null,tick=null;
let P={st:{},bm:[],xp:0,best:0,day:{d:"",n:0}};
try{Object.assign(P,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
const today=()=>new Date().toISOString().slice(0,10);
const lvl=x=>(x/200|0)+1;
function head(){$("#xp").textContent="Level "+lvl(P.xp)+" · "+P.xp+" XP"}
const th=$("#th");th.onclick=()=>{const r=document.documentElement,d=r.dataset.theme==="dark"||(!r.dataset.theme&&matchMedia("(prefers-color-scheme:dark)").matches);r.dataset.theme=d?"light":"dark"};
fetch("data/questions.json").then(r=>r.json()).then(d=>{D=d;home()}).catch(()=>app.innerHTML="<p>Could not load data/questions.json. Serve the site over http (GitHub Pages or <code>python -m http.server</code>).</p>");
const weeks=()=>[...new Set(D.map(q=>q.w))].sort((a,b)=>(parseInt(a.match(/\d+/))||0)-(parseInt(b.match(/\d+/))||0));
const pool=()=>D.filter(q=>(!sel.size||sel.has(q.w))&&(!term||(q.q+q.o.join(" ")+q.r+q.t+q.w).toLowerCase().includes(term)));
const stat=q=>P.st[q.id]||[0,0,0];
const MODES=[
["learn","Learn","Instant feedback with rationale and NCLEX tip",p=>p],
["cards","Flashcards","Flip to see the answer, rationale and tip",p=>p],
["exam","Exam simulator","Timed, no feedback until the end",p=>p],
["speed","Speed round","60 seconds. Build a streak",p=>p],
["surv","Survival","Three lives. How far can you go?",p=>p],
["case","Case studies","Scenario questions only",p=>p.filter(q=>q.c)],
["miss","Missed questions","Questions you got wrong",p=>p.filter(q=>stat(q)[1]&&!stat(q)[2])],
["bm","Bookmarks","Questions you saved",p=>p.filter(q=>P.bm.includes(q.id))]];
function home(){clearInterval(tick);S=null;head();const p=pool(),wk=weeks();
if(P.day.d!==today()){P.day={d:today(),n:0}}
const done=D.filter(q=>stat(q)[2]).length;
let h=`<h1>Practice NCLEX-style questions</h1><p class="mu">${D.length.toLocaleString()} questions across ${wk.length} topics, each with a rationale and an NCLEX tip.</p>
<div class="card"><b>Daily goal:</b> ${Math.min(P.day.n,20)}/20 questions · <b>Mastered:</b> ${done}/${D.length}<div class="bar"><i style="width:${done/D.length*100}%"></i></div></div>
<div class="row"><input type="search" id="se" placeholder="Search topics, terms, drugs…" value="${esc(term)}"><select id="ln"><option value="10">10 questions</option><option value="20">20</option><option value="50">50</option><option value="9999">All</option></select></div>
<h3>Choose weeks</h3><div class="chips">${wk.map(w=>`<button class="chip${sel.has(w)?" on":""}" data-w="${esc(w)}">${esc(w)} (${D.filter(q=>q.w===w).length})</button>`).join("")}</div>
<h3>Choose a game</h3><div class="g">${MODES.map(m=>{const n=m[3](p).length;return `<button class="card mode" data-m="${m[0]}"${n?"":" disabled"}><b>${m[1]}</b><span>${m[2]}</span><br><span><b style="display:inline">${n}</b> available</span></button>`}).join("")}</div>`;
app.innerHTML=h;$("#ln").value=len;$("#ln").onchange=e=>len=+e.target.value;
$("#se").oninput=e=>{term=e.target.value.toLowerCase().trim();const c=e.target.selectionStart;home();const s=$("#se");s.focus();s.setSelectionRange(c,c)};
app.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{const w=b.dataset.w;sel.has(w)?sel.delete(w):sel.add(w);home()});
app.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>start(b.dataset.m))}
function start(m){const f=MODES.find(x=>x[0]===m)[3];let l=shuf(f(pool()));
const n=m==="exam"?Math.min(len,l.length):m==="speed"||m==="surv"?l.length:Math.min(len,l.length);l=l.slice(0,n);
S={m,l,i:0,ok:0,tot:0,xp:0,st:0,lives:3,sel:[],done:false,flip:false,miss:[],by:{},t0:Date.now(),left:m==="speed"?60:m==="exam"?Math.round(n*72):0};
if(S.left){tick=setInterval(()=>{S.left--;const t=$("#tm");if(t)t.textContent=fmt(S.left);if(S.left<=0)end()},1e3)}
draw()}
const fmt=s=>(s/60|0)+":"+String(s%60).padStart(2,"0");
const letters=a=>a.map(i=>String.fromCharCode(65+i)).join(", ");
function bar(){const sat=S.tot?Math.round(S.ok/S.tot*100)+"%":"–";
return `<div class="st"><div><b>${S.i+1}/${S.l.length}</b><span>${S.m==="surv"?"❤".repeat(S.lives)+" lives":"question"}</span></div><div><b>${sat}</b><span>accuracy</span></div><div><b>${S.st}</b><span>streak</span></div>${S.left?`<div><b id="tm">${fmt(S.left)}</b><span>time left</span></div>`:""}</div><div class="bar"><i style="width:${S.i/S.l.length*100}%"></i></div>`}
function draw(){if(!S||S.i>=S.l.length)return end();const q=S.l[S.i],multi=q.a.length>1,fb=S.done&&S.m!=="exam";
S.ord=S.ordI===S.i?S.ord:shuf(q.o.map((_,i)=>i));S.ordI=S.i;
let h=bar()+(q.c?`<div class="card case"><b>Case.</b> ${esc(q.c.replace(/^Case set[^.]*\.\s*/i,""))}</div>`:"")+`<div class="card"><p class="mu">${esc(q.w)}${q.t?" · "+esc(q.t.slice(0,70)):""}</p><h3>${esc(q.q)}</h3>`;
if(S.m==="cards"){h+=S.flip?`<div class="fb g"><b>Answer:</b> ${q.a.map(i=>esc(q.o[i])).join("; ")}</div><p>${esc(q.r)}</p><div class="tp"><b>NCLEX tip:</b> ${esc(q.n)}</div><div class="row"><button class="btn" id="gt">Got it</button><button class="btn alt" id="ag">Review again</button></div>`:`<p class="mu">Think of the answer, then flip.</p><button class="btn" id="fl">Show answer</button>`}
else{if(multi)h+=`<p class="mu">Select all that apply.</p>`;
S.ord.forEach(i=>{let c="o";if(fb){if(q.a.includes(i))c+=" g";else if(S.sel.includes(i))c+=" x"}else if(S.sel.includes(i))c+=" s";h+=`<button class="${c}" data-i="${i}">${esc(q.o[i])}</button>`});
if(!S.done&&(multi||S.m==="exam"))h+=`<button class="btn" id="sb">${multi?"Submit":"Confirm"}</button>`;
if(fb)h+=`<div class="fb ${S.good?"g":"x"}" aria-live="polite"><b>${S.good?"Correct. ":"Not quite. "}</b>${S.good?"":"Answer: "+letters(q.a.map(i=>S.ord.indexOf(i)))}</div><p>${esc(q.r)}</p><div class="tp"><b>NCLEX tip:</b> ${esc(q.n)}</div><button class="btn" id="nx">Next</button>`}
h+=`<p><button class="chip" id="bk">${P.bm.includes(q.id)?"★ Saved":"☆ Bookmark"}</button> <button class="chip" id="qt">Quit</button></p></div>`;app.innerHTML=h;
$("#bk").onclick=()=>{const k=P.bm.indexOf(q.id);k>-1?P.bm.splice(k,1):P.bm.push(q.id);save();$("#bk").textContent=P.bm.includes(q.id)?"★ Saved":"☆ Bookmark"};$("#qt").onclick=()=>end();
if(S.m==="cards"){const f=$("#fl");if(f)f.onclick=()=>{S.flip=true;draw()};const g=$("#gt");if(g)g.onclick=()=>{rec(q,true);adv()};const a=$("#ag");if(a)a.onclick=()=>{rec(q,false);adv()};return}
app.querySelectorAll(".o").forEach(b=>b.onclick=()=>{if(S.done)return;const i=+b.dataset.i;if(multi||S.m==="exam"){const k=S.sel.indexOf(i);if(!multi)S.sel=[i];else k>-1?S.sel.splice(k,1):S.sel.push(i);draw()}else{S.sel=[i];grade(q)}});
const sb=$("#sb");if(sb)sb.onclick=()=>grade(q);const nx=$("#nx");if(nx)nx.onclick=adv}
function rec(q,ok){const s=P.st[q.id]||[0,0,0];ok?s[0]++:s[1]++;s[2]=ok?1:0;P.st[q.id]=s;P.day.n++;S.tot++;S.by[q.w]=S.by[q.w]||[0,0];S.by[q.w][1]++;
if(ok){S.ok++;S.st++;S.by[q.w][0]++;const x=S.m==="exam"?5:10+Math.min(S.st,5)*2;S.xp+=x;P.xp+=x;P.best=Math.max(P.best,S.st)}else{S.st=0;S.miss.push(q)}save();head()}
function grade(q){S.good=S.sel.length===q.a.length&&q.a.every(i=>S.sel.includes(i));S.done=true;rec(q,S.good);
if(S.m==="surv"&&!S.good&&--S.lives<=0)return end();
if(S.m==="speed"||S.m==="exam"){return adv()}draw()}
function adv(){S.i++;S.sel=[];S.done=false;S.flip=false;draw()}
function end(){clearInterval(tick);if(!S)return home();const p=S.tot?Math.round(S.ok/S.tot*100):0,m=S.miss;
let h=`<h1>Round complete</h1><div class="card"><p><b>${S.ok}</b> of <b>${S.tot}</b> correct (${p}%). You earned <b>${S.xp}</b> XP. Longest streak: ${P.best}.</p>${p>=80?"<p>Strong round. Keep spacing your practice.</p>":"<p>Review the rationales below, then replay the missed set.</p>"}`;
const by=Object.entries(S.by);if(by.length>1)h+=by.map(([w,v])=>`<div class="mu">${esc(w)}: ${v[0]}/${v[1]}</div><div class="bar"><i style="width:${v[0]/v[1]*100}%"></i></div>`).join("");
h+=`<div class="row"><button class="btn" id="hm">Back to games</button><button class="btn alt" id="rp">Play again</button></div></div>`;
if(m.length)h+=`<h3>Review your ${m.length} missed</h3><div class="card">`+m.map(q=>`<details><summary>${esc(q.q)}</summary>${q.c?`<p class="case">${esc(q.c)}</p>`:""}<p><b>Answer:</b> ${q.a.map(i=>esc(q.o[i])).join("; ")}</p><p>${esc(q.r)}</p><div class="tp"><b>NCLEX tip:</b> ${esc(q.n)}</div></details>`).join("")+`</div>`;
const mode=S.m;app.innerHTML=h;S=null;$("#hm").onclick=home;$("#rp").onclick=()=>start(mode)}
document.addEventListener("keydown",e=>{if(!S||e.target.matches("input,select"))return;const q=S.l[S.i];if(!q)return;
if(e.key==="Enter"||e.key===" "){const b=$("#nx")||$("#sb")||$("#fl")||$("#gt");if(b){e.preventDefault();b.click()}}
else if(/^[1-6]$/.test(e.key)&&S.m!=="cards"&&!S.done){const b=app.querySelectorAll(".o")[+e.key-1];if(b)b.click()}});
})();
