# Gera arte/index.html: "Qual é o seu mood de arte?"
import re, json, os, importlib.util
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
src = open('estilo/index.html', encoding='utf-8').read()
css = re.search(r'(@font-face[\s\S]*?\[hidden\]\{display:none!important\})', src).group(1)
headtail = re.search(r'(<link rel="stylesheet" href="/maison.css[^\n]*\n<script>\(function\(\)\{var H[^\n]*</script>)', src).group(1)
foot = re.search(r'(<footer>[^\n]*</footer>)', src).group(1)
_sp = importlib.util.spec_from_file_location("oi", "scripts/oraculo_i18n.py"); oi = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(oi)
LANGSEL = "".join(f'<option value="{k}">{v}</option>' for k, v in oi.LANGS)

_sp2 = importlib.util.spec_from_file_location("ai", "scripts/arte_i18n.py"); ai = importlib.util.module_from_spec(_sp2); _sp2.loader.exec_module(ai)
T = ai.T

EXTRA = r'''
.top a{white-space:nowrap}.top .lg,html.maison .top .lg{background:transparent!important;color:inherit!important;border:1px solid currentColor!important;opacity:.85;border-radius:999px!important;padding:5px 8px!important;font:600 12px "DM Sans",sans-serif!important;letter-spacing:.06em;margin-left:6px;width:auto!important}.top .lg option{color:#111}
.day{background:#1C1517;color:#F6E9D2;border-radius:16px;padding:18px;margin:16px 0}
.day .k{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#D9B76A;font-weight:600}
.day p{font-family:"Bodoni Moda",serif;font-style:italic;font-size:24px;line-height:1.25;margin:8px 0 0;color:#fff}
html.maison .day p{color:#fff!important}
.step h2{font-family:"Bodoni Moda",serif;font-weight:400;font-size:26px;margin:6px 0 12px}
.lbl2{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--rose);font-weight:600;margin:18px 0 8px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
@media(min-width:620px){.grid{grid-template-columns:repeat(5,1fr)}}
.grid button{border:1px solid var(--line);background:#fff;border-radius:10px;padding:0 0 6px;cursor:pointer;text-align:center;font:500 11px "DM Sans",sans-serif;color:var(--ink);overflow:hidden}
.grid button img{width:100%;aspect-ratio:4/5;object-fit:cover;display:block;margin-bottom:5px;background:#eee}
.grid button small{display:block;padding:0 4px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-size:9.5px}
.opts{display:grid;gap:10px}
.opts button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:15px 18px;font:500 16px "DM Sans",sans-serif;color:var(--ink);cursor:pointer;text-align:left}
.opts button:hover,.grid button:hover{border-color:var(--rose)}
.none{margin-top:12px;background:none;border:0;text-decoration:underline;color:var(--muted);font:500 14px "DM Sans",sans-serif;cursor:pointer;padding:6px 0}
.backb{background:none;border:0;color:var(--muted);font:500 13px "DM Sans",sans-serif;cursor:pointer;padding:0;margin-bottom:6px}
.adv{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px;margin:14px 0;display:grid;gap:10px}
.adv p{margin:0;font-size:16px}.adv .ti{font-family:"Bodoni Moda",serif;font-size:22px;font-style:italic}.adv .rule{font-size:13px;color:var(--muted)}
.res-card.st{aspect-ratio:9/16;max-width:360px;width:100%;display:block;margin:16px auto;border-radius:12px;box-shadow:0 20px 40px -20px rgba(28,21,23,.6)}
.acts{display:grid;gap:10px;margin:14px 0}
.fun{font-size:12px;color:var(--muted);margin-top:14px}
.nl{margin:6px 0 0;background:#5A0F24;color:#FBF3E6;border-radius:16px;padding:20px 18px;display:grid;gap:10px}
.nl .k{font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#E9CF94;font-weight:600}
.nl h3{font-family:"Bodoni Moda",serif;font-weight:400;font-size:24px;margin:0;color:#FBF3E6}
.nl p{margin:0;font-size:14.5px;color:#F3E2CC}
.nl input[type=email]{font:400 16px "DM Sans",sans-serif;padding:12px;border:1px solid #C9A45C;border-radius:10px;background:#FBF6EC;color:#1C1517;width:100%;box-sizing:border-box}
.nl label{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;color:#F3E2CC}
.nl button{background:#E9CF94;color:#3A0A17;border:0;border-radius:999px;padding:14px 18px;font:600 14px "DM Sans";letter-spacing:.04em;cursor:pointer}
.nl .msg{font-size:13px;color:#F3DFA8;min-height:1em}
.nl .note{font-size:12px!important;color:#E6CFB8!important;margin:0}
html.maison .nl h3{color:#FBF3E6!important}html.maison .nl .k{color:#E9CF94!important}html.maison .nl p,html.maison .nl label{color:#F3E2CC!important}html.maison .nl button{background:#E9CF94!important;color:#3A0A17!important;border:0!important}
'''
EXTRA += r'''
.prog{display:flex;gap:6px;margin:6px 0 4px}.prog i{flex:1;height:4px;border-radius:4px;background:var(--line)}.prog i.on{background:var(--rose)}
.stepn{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted);font-weight:600}
.opts,html.maison .opts{grid-template-columns:1fr!important;display:grid!important}.opts button{display:flex!important;align-items:center;gap:12px;text-align:left;border-radius:18px!important}
.sw{display:inline-flex;gap:0;flex:0 0 auto;border-radius:999px;overflow:hidden;border:1px solid rgba(0,0,0,.12)}.sw b{width:22px;height:22px;display:block}
.rname,html.maison .rname{font-family:"Bodoni Moda",serif!important;font-weight:400;font-size:46px!important;line-height:1.05;margin:4px 0;letter-spacing:0!important;text-transform:none!important}
.rtag{font-family:"Bodoni Moda",serif;font-style:italic;font-size:22px;margin:0 0 10px;color:var(--rose)}
.pcs{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:10px 0}@media(min-width:620px){.pcs{grid-template-columns:repeat(4,1fr)}}
.pcs a{display:block;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fff;color:var(--ink);text-decoration:none;font-size:12px}
.pcs img{width:100%;aspect-ratio:4/5;object-fit:cover;display:block;background:#eee}.pcs span{display:block;padding:6px 8px 2px;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}.pcs em{display:block;padding:0 8px 8px;font-style:normal}
'''
PAGE = r'''<!DOCTYPE html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Qual é o seu mood de arte? · Bendito Closet</title>
<meta name="description" content="Abstrata, minimalista, pop, impressionista, surrealista ou contemporânea? Descubra o seu mood de arte e as peças do Bendito Closet que combinam com ele.">
<meta property="og:title" content="Qual é o seu mood de arte? · Bendito Closet">
<meta property="og:description" content="5 perguntas, 1 minuto: descubra a sua arte e o look que combina com ela.">
<meta property="og:image" content="https://benditocloset.pt/estilo/og.jpg">
<meta name="theme-color" content="#1C1517">
<link rel="icon" href="/favicon.ico">
<link rel="canonical" href="https://benditocloset.pt/arte/">
<style>
__CSS__
__EXTRA__
</style>
__HEADTAIL__
</head>
<body>
<div class="top"><a href="/">← <b>BENDITO</b> CLOSET</a><a class="sp" href="/signos/" data-t="nav">Oráculo</a><select class="lg" id="lg" aria-label="Idioma · Language">__LANGSEL__</select></div>
<main>
  <section id="intro">
    <div class="eyebrow" data-t="eyebrow"></div>
    <h1><span data-t="h1a"></span> <em data-t="h1b"></em></h1>
    <p class="lead" data-t="lead"></p>
    <button class="btn rose" type="button" id="go" data-t="start"></button>
    <p class="fun" data-t="fun"></p>
  </section>
  <section id="qz" class="step" hidden>
    <button class="backb" type="button" id="qback" data-t="back"></button>
    <div class="stepn" id="stepn"></div>
    <div class="prog" id="prog"><i></i><i></i><i></i><i></i><i></i></div>
    <h2 id="qt"></h2><div class="opts" id="qo"></div>
  </section>
  <section id="res" hidden>
    <div class="eyebrow" data-t="resk"></div>
    <div class="rname" id="rn"></div>
    <p class="rtag" id="rt"></p>
    <canvas class="res-card st" id="cv" width="1080" height="1920" data-ta="aria"></canvas>
    <style>#quero,#galb{display:flex;width:100%;box-sizing:border-box;justify-content:center;text-align:center;padding:17px 14px;border-radius:0;font:600 13px "DM Sans",sans-serif;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;white-space:nowrap}#quero{background:#1C1517;color:#fff;border:1px solid #1C1517;margin:20px 0 10px}#galb{background:#fff;color:#1C1517;border:1px solid #1C1517;margin:0 0 6px}</style>
    <a id="quero" href="/galeria/"></a>
    <a id="galb" href="/galeria/"></a>
    <div class="adv"><p id="rd"></p><p class="rule"><b data-t="tipk"></b> · <span id="rtip"></span></p></div>
    <div class="lbl2" data-t="piecesk"></div>
    <div class="pcs" id="pcs"></div>
    <div class="acts">
      <button class="btn dark" type="button" id="save" data-t="save"></button>
      <button class="btn" type="button" id="share" data-t="share"></button>
      <button class="btn" type="button" id="again" data-t="again"></button>
    </div>
    <form class="nl" id="nl">
      <div class="k" data-t="nlk"></div><h3 data-t="nlh"></h3><p data-t="nlp"></p>
      <input type="email" id="nle" autocomplete="email" data-tp="nlph">
      <button type="submit" data-t="nlgo"></button>
      <p class="note" data-t="nlc"></p>
      <div class="msg" id="nlm" role="status"></div>
    </form>
    <p class="fun" data-t="fun"></p>
  </section>
</main>
__FOOT__
<div class="toast" id="toast" role="status"></div>
<script src="/cookies.js" defer></script><script src="/lg.js" defer></script><script src="/insc.js" defer></script>
<script src="/som.js?v=8" defer></script>
<script>
(function(){
const $=s=>document.querySelector(s),qs=new URLSearchParams(location.search);
const L=__L__,LOC=__LOC__,LG=Object.keys(L),SW=__SW__,POOL=__POOL__;
let LANG=(()=>{try{const q=qs.get("lang");if(LG.includes(q)){localStorage.setItem("bc-or-lang",q);return q}const o=localStorage.getItem("bc-or-lang");if(LG.includes(o))return o;const nav=(navigator.languages||[navigator.language||"pt"]).map(String);const br=nav.some(l=>/^pt-br/i.test(l));const sv=localStorage.getItem("bc-lang");if(sv==="pt")return br?"br":"pt";if(LG.includes(sv))return sv;if(br)return "br";const h=nav.map(l=>l.slice(0,2).toLowerCase()).find(l=>LG.includes(l));return h||"en"}catch(e){return "pt"}})();
const U=L[LANG],F=(t,o)=>t.replace(/\{(\w+)\}/g,(m,k)=>o[k]!==undefined?o[k]:m);
document.documentElement.lang=LOC[LANG];document.title=U.title;
document.querySelectorAll("[data-t]").forEach(e=>e.textContent=U[e.dataset.t]);
document.querySelectorAll("[data-ta]").forEach(e=>e.setAttribute("aria-label",U[e.dataset.ta]));
document.querySelectorAll("[data-tp]").forEach(e=>e.placeholder=U[e.dataset.tp]);
{const sel=$("#lg");sel.value=LANG;sel.addEventListener("change",()=>{const v=sel.value;try{localStorage.setItem("bc-or-lang",v);localStorage.setItem("bc-lang",v==="br"?"pt":v)}catch(e){}const u=new URL(location.href);u.searchParams.delete("lang");location.replace(u.toString())})}
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("on"),3200)}
function show(id){["intro","qz","res"].forEach(x=>$("#"+x).hidden=x!==id);scrollTo({top:0})}
let Q=0,ANS=[],S=0,SEED=1,P={};
const IMG={},READY=new Set();
function img(src){if(IMG[src])return IMG[src];const i=new Image();IMG[src]=i;i.src="/"+src;return i}
function ready(src){const i=img(src);if(READY.has(src))return Promise.resolve();const p=i.decode?i.decode():new Promise((r,j)=>{if(i.complete&&i.naturalWidth)r();else{i.onload=r;i.onerror=j}});return p.then(()=>READY.add(src)).catch(()=>{})}
const nm=p=>p.nome.replace(/ · nel[ae]$/,"");
function ask(){const q=Q;$("#stepn").textContent=F(U.step,{n:q+1});$("#qt").textContent=U.q[q];
  document.querySelectorAll("#prog i").forEach((e,i)=>e.classList.toggle("on",i<=q));
  const order=[0,1,2,3,4,5].sort((a,b)=>((a*7+q*3)%6)-((b*7+q*3)%6));
  $("#qo").innerHTML=order.map(i=>`<button type="button" data-i="${i}">${q===1?`<span class="sw">${SW[i].map(c=>`<b style="background:${c}"></b>`).join("")}</span>`:""}<span>${U.o[q][i]}</span></button>`).join("");show("qz")}
$("#go").addEventListener("click",()=>{Q=0;ANS=[];ask()});
$("#qback").addEventListener("click",()=>{if(Q===0){show("intro");return}Q--;ANS.pop();ask()});
$("#qo").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;ANS[Q]=+b.dataset.i;if(Q<4){Q++;ask()}else{finish()}});
$("#again").addEventListener("click",()=>{history.replaceState(null,"",location.pathname);show("intro")});
function finish(){const c=[0,0,0,0,0,0];ANS.forEach((a,i)=>c[a]+=(i===4?1.5:1));let best=0;c.forEach((v,i)=>{if(v>c[best]||(v===c[best]&&ANS.lastIndexOf(i)>ANS.lastIndexOf(best)))best=i});
  S=best;SEED=ANS.reduce((h,a,i)=>h*7+a+i,13)+Date.now()%100000;history.replaceState(null,"","?m="+S+"&s="+SEED);result();try{window.bcEv&&bcEv("arte")}catch(x){}}
function look(){return(POOL[S]||[]).filter(id=>P[id]).slice(0,4)}
function result(){$("#rn").textContent=U.n[S];$("#rt").textContent=U.tag[S];$("#rd").textContent=U.d[S];$("#rtip").textContent=U.tip[S];
  $("#pcs").innerHTML=look().map(id=>{const p=P[id];return `<a href="/?peca=${p.id}&utm_source=arte"><img src="/${p.foto}" alt="" loading="lazy"><span>${p.marca}</span><em>${nm(p)} · ${p.preco} €</em></a>`}).join("");
  {const GT={pt:"Ver a galeria · desde 9 €",br:"Ver a galeria · desde 9 €",en:"See the gallery · from €9",es:"Ver la galería · desde 9 €",fr:"Voir la galerie · dès 9 €",de:"Zur Galerie · ab 9 €",it:"Vedi la galleria · da 9 €"};const g=$("#galb");g.textContent=GT[LANG]||GT.pt;g.href="/galeria/";const QT={pt:"Quero este quadro em casa",br:"Quero este quadro em casa",en:"I want this artwork at home",es:"Quiero este cuadro en casa",fr:"Je veux ce tableau chez moi",de:"Dieses Bild will ich",it:"Voglio questo quadro"};const q=$("#quero");q.textContent=QT[LANG]||QT.pt;q.href="/galeria/?m="+S+"&s="+SEED+"&meu=1"}
  show("res");try{window.bcSom&&bcSom.musica(["abstract","calm","pop","dream","surreal","dance"][S],document.querySelector("#res .adv"),S+"-"+SEED)}catch(e){}draw();Promise.all(look().map(id=>ready(P[id].foto))).then(()=>requestAnimationFrame(draw))}
function rng(s){return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function art(c,x,y,w,h){const r=rng(SEED),pal=SW[S],R=(a,b)=>a+r()*(b-a);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  if(S===0){/* abstrata: cinco famílias de obra, escolhidas pela semente */
    const hv=Math.imul(SEED,2654435761)>>>0,fam=hv%5;
    const PA=[["#E8132B","#2E5BD8","#F6C431"],["#C8553D","#2D3047","#E8C07D"],["#0F7173","#F05D23","#E7D7C1"],["#B5446E","#6B9AC4","#F2C14E"],["#1B1B1E","#D8572A","#C9B79C"],["#3D5A80","#EE6C4D","#98C1D9"]],P=PA[(hv>>>4)%PA.length];
    const BG=["#F3EEE4","#EFE6D8","#F6F1EA","#E9E3D7"][(hv>>>8)%4];c.fillStyle=BG;c.fillRect(x,y,w,h);
    if(fam===0){for(let k=0;k<26;k++){c.globalAlpha=R(.55,.95);c.strokeStyle=P[k%3];c.lineCap="round";c.lineWidth=R(10,70);c.beginPath();const sx=x+R(0,w),sy=y+R(0,h);c.moveTo(sx,sy);c.bezierCurveTo(sx+R(-260,260),sy+R(-260,260),sx+R(-260,260),sy+R(-260,260),sx+R(-300,300),sy+R(-300,300));c.stroke()}
      for(let k=0;k<40;k++){c.globalAlpha=R(.5,1);c.fillStyle=k%5?"#111":P[k%3];c.beginPath();c.arc(x+R(0,w),y+R(0,h),R(3,14),0,7);c.fill()}}
    else if(fam===1){/* campos de cor, à maneira de Rothko */const n=2+Math.floor(r()*2);let yy=y+h*.07;const hh=(h*.86-(n-1)*h*.04)/n;
      for(let k=0;k<n;k++){c.fillStyle=P[k%3];for(let q=0;q<14;q++){c.globalAlpha=.08;const e=q*2.2;c.fillRect(x+w*.09+e,yy+e,w*.82-2*e,hh-2*e)}c.globalAlpha=.85;c.fillRect(x+w*.09+18,yy+18,w*.82-36,hh-36);yy+=hh+h*.04}}
    else if(fam===2){/* círculos e linhas, à maneira de Kandinsky */for(let k=0;k<7;k++){const cx=x+R(.15,.85)*w,cy=y+R(.15,.85)*h,rr=R(.05,.2)*w;for(let q=3;q>0;q--){c.globalAlpha=.85;c.fillStyle=P[(k+q)%3];c.beginPath();c.arc(cx,cy,rr*q/3,0,7);c.fill()}}
      c.globalAlpha=1;c.strokeStyle="#111";for(let k=0;k<9;k++){c.lineWidth=R(2,8);c.beginPath();c.moveTo(x+R(0,w),y+R(0,h));c.lineTo(x+R(0,w),y+R(0,h));c.stroke()}
      c.fillStyle="#111";for(let k=0;k<3;k++){c.beginPath();const tx=x+R(.1,.9)*w,ty=y+R(.1,.9)*h,s=R(20,50);c.moveTo(tx,ty-s);c.lineTo(tx+s,ty+s);c.lineTo(tx-s,ty+s);c.fill()}}
    else if(fam===3){/* recortes orgânicos, à maneira de Matisse */for(let k=0;k<9;k++){c.globalAlpha=1;c.fillStyle=k%4===3?"#111":P[k%3];c.save();c.translate(x+R(.1,.9)*w,y+R(.1,.9)*h);c.rotate(R(0,6.3));const s=R(.08,.18)*w;c.beginPath();c.moveTo(0,-s*1.6);
        for(let q=0;q<5;q++){const a=-1.4+q*.7;c.quadraticCurveTo(s*1.2*Math.cos(a)+s*.3,s*Math.sin(a)*1.6,s*.25,(q-2)*s*.6+s*.3)}c.quadraticCurveTo(-s*.9,0,0,-s*1.6);c.fill();c.restore()}}
    else{/* blocos em diagonal com linhas finas */c.save();c.translate(x+w/2,y+h/2);c.rotate(R(-.5,.5));for(let k=0;k<12;k++){c.globalAlpha=R(.7,1);c.fillStyle=P[k%3];c.fillRect(R(-.6,.4)*w,R(-.6,.4)*h,R(.1,.35)*w,R(.05,.2)*h)}
      c.globalAlpha=1;c.strokeStyle="#111";c.lineWidth=3;for(let k=0;k<6;k++){c.beginPath();const yy=R(-.5,.5)*h;c.moveTo(-w,yy);c.lineTo(w,yy+R(-40,40));c.stroke()}c.restore()}
    c.globalAlpha=1}
  else if(S===1){/* minimalista: seis composições calmas */
    const hv=Math.imul(SEED,2654435761)>>>0,fam=hv%6;
    const PM=[["#F4EFE6","#D8C8AE","#1C1A1A"],["#EFE8DC","#B8603E","#2A2725"],["#ECEAE4","#9AA58E","#26282A"],["#F2ECE4","#C9A07A","#5A4A42"],["#E8E4DC","#8C9DAA","#1E2328"],["#F3EDE2","#D9B48F","#7A2E2A"]],M=PM[(hv>>>5)%PM.length];
    c.fillStyle=M[0];c.fillRect(x,y,w,h);const ink=M[2],tone=M[1];
    if(fam===0){c.fillStyle=tone;c.fillRect(x+R(.1,.3)*w,y+R(.45,.6)*h,w*R(.35,.5),h*.32);c.fillStyle=ink;c.beginPath();c.arc(x+R(.55,.75)*w,y+R(.22,.38)*h,w*R(.07,.11),0,7);c.fill();c.strokeStyle=ink;c.lineWidth=4;c.beginPath();const ly=y+R(.4,.5)*h;c.moveTo(x+w*.08,ly);c.lineTo(x+w*.92,ly);c.stroke()}
    else if(fam===1){/* arco e sol */const ax=x+w*R(.3,.5),aw=w*R(.28,.36),ab=y+h*.8;c.fillStyle=tone;c.beginPath();c.moveTo(ax,ab);c.lineTo(ax,ab-aw*1.2);c.arc(ax+aw/2,ab-aw*1.2,aw/2,Math.PI,0);c.lineTo(ax+aw,ab);c.fill();c.fillStyle=ink;c.beginPath();c.arc(x+w*R(.65,.8),y+h*R(.18,.3),w*.05,0,7);c.fill();c.fillRect(x+w*.1,ab,w*.8,3)}
    else if(fam===2){/* pedras em equilíbrio */let yy=y+h*.85;const n=3+Math.floor(r()*2);for(let k=0;k<n;k++){const rw=w*(.3-k*.05)*R(.9,1.1),rh=rw*R(.38,.5);c.fillStyle=k%2?tone:ink;c.beginPath();c.ellipse(x+w/2+R(-12,12),yy-rh/2,rw/2,rh/2,R(-.06,.06),0,7);c.fill();yy-=rh*.95}c.fillStyle=ink;c.fillRect(x+w*.15,y+h*.85,w*.7,2)}
    else if(fam===3){/* uma só linha que ondula */c.strokeStyle=ink;c.lineWidth=w*.012;c.lineCap="round";c.beginPath();const a=R(.04,.08)*h,f=R(1.5,3),ph=R(0,6);for(let t=0;t<=100;t++){const px=x+w*(.1+.8*t/100),py=y+h*.55+a*Math.sin(ph+t/100*f*6.28);t?c.lineTo(px,py):c.moveTo(px,py)}c.stroke();c.fillStyle=tone;c.beginPath();c.arc(x+w*R(.3,.7),y+h*.3,w*.09,0,7);c.fill()}
    else if(fam===4){/* meias-luas Bauhaus */const s=w*.22;const cells=[[.28,.3],[.5,.5],[.72,.7]];cells.forEach(([u,v],k)=>{c.fillStyle=k===1?ink:tone;c.beginPath();const cx=x+w*u,cy=y+h*v,a0=[0,Math.PI/2,Math.PI][k];c.moveTo(cx,cy);c.arc(cx,cy,s,a0,a0+Math.PI);c.fill()})}
    else{/* horizonte e um ponto */const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,M[0]);g.addColorStop(.62,tone);g.addColorStop(.62,M[0]);g.addColorStop(1,M[0]);c.fillStyle=g;c.fillRect(x,y,w,h);c.fillStyle=ink;c.beginPath();c.arc(x+w*R(.25,.75),y+h*.62-w*.06,w*.025,0,7);c.fill();c.fillRect(x+w*.08,y+h*.62,w*.84,2)}}
  else if(S===2){/* pop art em serigrafia: o mesmo objeto de moda repetido em 4 quadros, cada um com as suas cores e a tinta preta desacertada */
    for(let q=0;q<5;q++)r();
    const PF=(Math.imul(SEED^23831,2246822519)>>>5)%3;
    if(PF===0){/* banda desenhada: duas mulheres de perfil numa conversa cult, balões e pontos Ben-Day */
      const PD={pt:[["Moda é arte que se veste.","Então hoje sou uma galeria."],["Isto é Bauhaus?","É o meu casaco de 1987."],["Menos é mais.","Vintage é sempre mais."],["Viste a exposição?","Querida, eu sou a exposição."],["O que é arte?","Tudo o que tem história."],["Leste o livro?","Li a capa. Era de época."]],
        br:[["Moda é arte que se veste.","Então hoje sou uma galeria."],["Isso é Bauhaus?","É meu casaco de 1987."],["Menos é mais.","Vintage é sempre mais."],["Você viu a exposição?","Querida, eu sou a exposição."],["O que é arte?","Tudo o que tem história."],["Leu o livro?","Li a capa. Era de época."]],
        en:[["Fashion is art you wear.","Then today I'm a gallery."],["Is that Bauhaus?","It's my 1987 coat."],["Less is more.","Vintage is always more."],["Did you see the show?","Darling, I am the show."],["What is art?","Anything with a story."],["Did you read the book?","I read the cover. It was vintage."]],
        es:[["La moda es arte que se viste.","Entonces hoy soy una galería."],["¿Eso es Bauhaus?","Es mi abrigo de 1987."],["Menos es más.","Lo vintage siempre es más."],["¿Viste la exposición?","Querida, yo soy la exposición."],["¿Qué es el arte?","Todo lo que tiene historia."],["¿Leíste el libro?","Leí la portada. Era de época."]],
        fr:[["La mode, c'est de l'art qu'on porte.","Alors aujourd'hui, je suis une galerie."],["C'est du Bauhaus ?","C'est mon manteau de 1987."],["Moins, c'est mieux.","Le vintage, c'est toujours plus."],["Tu as vu l'expo ?","Chérie, l'expo, c'est moi."],["L'art, c'est quoi ?","Tout ce qui a une histoire."],["Tu as lu le livre ?","J'ai lu la couverture. Elle était vintage."]],
        de:[["Mode ist Kunst zum Anziehen.","Dann bin ich heute eine Galerie."],["Ist das Bauhaus?","Das ist mein Mantel von 1987."],["Weniger ist mehr.","Vintage ist immer mehr."],["Hast du die Ausstellung gesehen?","Darling, ich bin die Ausstellung."],["Was ist Kunst?","Alles, was eine Geschichte hat."],["Hast du das Buch gelesen?","Nur das Cover. Es war vintage."]],
        it:[["La moda è arte da indossare.","Allora oggi sono una galleria."],["È Bauhaus?","È il mio cappotto del 1987."],["Meno è meglio.","Il vintage è sempre di più."],["Hai visto la mostra?","Cara, la mostra sono io."],["Cos'è l'arte?","Tutto ciò che ha una storia."],["Hai letto il libro?","Ho letto la copertina. Era vintage."]]};
      const CAP={pt:"Mais tarde, na galeria…",br:"Mais tarde, na galeria…",en:"Later, at the gallery…",es:"Más tarde, en la galería…",fr:"Plus tard, à la galerie…",de:"Später, in der Galerie…",it:"Più tardi, in galleria…"};
      const hs=Math.imul(SEED,2654435761)>>>0,lg=(typeof LANG!=="undefined"&&PD[LANG])?LANG:"pt",dl=PD[lg][(hs>>>5)%6];
      const BG=[["#FFE23D","#F2B800"],["#7FD6E8","#3AA9C9"],["#FF9EC4","#F0609A"],["#B9F18C","#7CC94E"]][hs%4];
      c.fillStyle=BG[0];c.fillRect(x,y,w,h);c.fillStyle=BG[1];const dd=w/48;for(let u=0;u<w+dd;u+=dd)for(let v=0,row=0;v<h+dd;v+=dd*.87,row++){c.beginPath();c.arc(x+u+(row%2)*dd/2,y+v,dd*.26,0,7);c.fill()}
      c.globalAlpha=.25;c.strokeStyle="#fff";c.lineWidth=w*.02;for(let a=0;a<24;a++){const an=a/24*6.283;c.beginPath();c.moveTo(x+w/2,y+h*.62);c.lineTo(x+w/2+Math.cos(an)*w,y+h*.62+Math.sin(an)*w);c.stroke()}c.globalAlpha=1;
      const FACE="M40 18Q58 12 63 28Q64 36 66 40L72 48Q73 50.5 68 51.5Q69 54 67 56Q70 58 68.5 61Q66 63 67 66Q66 72 58 74L57 100H22L30 72Q18 62 18 44Q18 24 40 18Z",
        LIPS="M66.6 56Q71.5 56.6 70.4 58.6Q71.4 60.4 67.6 61.2Q65.6 59 66.6 56Z",EAR="M30 48a4 4 0 1 0 0.1 0z",
        HAIR=["M12 50Q8 12 42 9Q68 8 67 31Q60 24 49 26Q44 40 35 45L38 76Q14 74 12 50Z","M14 44Q12 14 42 10Q66 8 66 30Q58 22 46 24Q40 30 34 34Q26 38 24 46Q4 52 2 70Q0 82 8 88Q-6 70 14 44Z"];
      const hairC=[["#111","#2E4DD8"],["#FFD400","#E0A800"]];
      const person=(px,flip,hi,hc,sc)=>{c.save();c.translate(px,y+h*.38);c.scale(flip*sc,sc);c.translate(-45,0);
        const skin=new Path2D(FACE);c.fillStyle="#FFD9C7";c.fill(skin);c.save();c.clip(skin);c.fillStyle="#F59AA0";for(let u=0;u<100;u+=3.2)for(let v=0;v<100;v+=3.2){c.beginPath();c.arc(u,v,.75,0,7);c.fill()}c.restore();
        c.fillStyle=hc[0];c.fill(new Path2D(HAIR[hi]));c.strokeStyle=hc[1];c.lineWidth=1.6;for(let q=0;q<4;q++){c.beginPath();c.moveTo(24+q*7,16+q*2);c.quadraticCurveTo(18+q*6,40,22+q*5,62);c.stroke()}
        c.fillStyle="#E8132B";c.fill(new Path2D(LIPS));c.beginPath();c.arc(31,58,3.4,0,7);c.fill();
        c.strokeStyle="#111";c.lineWidth=2.2;c.lineJoin="round";c.stroke(skin);c.stroke(new Path2D(HAIR[hi]));c.lineWidth=1.6;c.stroke(new Path2D(LIPS));
        c.lineWidth=2;c.beginPath();c.moveTo(52,34);c.quadraticCurveTo(57,31,61,35);c.stroke();c.lineWidth=1.4;for(let q=0;q<3;q++){c.beginPath();c.moveTo(57+q*1.8,32.6+q*.3);c.lineTo(59.5+q*2.4,30+q*.6);c.stroke()}
        c.lineWidth=1.8;c.beginPath();c.moveTo(51,25);c.quadraticCurveTo(56,22,61,25);c.stroke();c.restore()};
      const sc=w/100*.62,h0=(hs>>>3)%2;person(x+w*.2,1,h0,hairC[h0],sc);person(x+w*.8,-1,1-h0,hairC[1-h0],sc);
      /* balões */
      const balloon=(bx,by,bw,txt,tx,ty)=>{c.font=`700 ${Math.round(w*.042)}px "DM Sans", sans-serif`;const words=txt.toUpperCase().split(" "),lines=[];let cur="";words.forEach(wd=>{const t=cur?cur+" "+wd:wd;if(c.measureText(t).width>bw*.78&&cur){lines.push(cur);cur=wd}else cur=t});lines.push(cur);
        const lh=w*.05,bh=lines.length*lh+w*.06;c.fillStyle="#fff";c.strokeStyle="#111";c.lineWidth=w*.007;c.beginPath();c.ellipse(bx,by,bw/2,bh/2+w*.02,0,0,7);c.fill();c.stroke();
        c.beginPath();c.moveTo(bx-bw*.08,by+bh*.4);c.lineTo(tx,ty);c.lineTo(bx+bw*.08,by+bh*.45);c.fill();c.stroke();c.fillStyle="#fff";c.fillRect(bx-bw*.09,by+bh*.3,bw*.18,bh*.12);
        c.fillStyle="#111";c.textAlign="center";c.textBaseline="middle";lines.forEach((l,i)=>c.fillText(l,bx,by-(lines.length-1)*lh/2+i*lh));c.textBaseline="alphabetic"};
      balloon(x+w*.3,y+h*.2,w*.5,dl[0],x+w*.33,y+h*.38+33*sc);balloon(x+w*.7,y+h*.36,w*.5,dl[1],x+w*.67,y+h*.38+40*sc);
      c.font=`700 ${Math.round(w*.03)}px "DM Sans", sans-serif`;const cap=CAP[lg].toUpperCase(),cw=c.measureText(cap).width+w*.05;c.fillStyle="#FFF4B0";c.strokeStyle="#111";c.lineWidth=w*.006;c.fillRect(x+w*.03,y+w*.03,cw,w*.065);c.strokeRect(x+w*.03,y+w*.03,cw,w*.065);c.fillStyle="#111";c.textAlign="left";c.fillText(cap,x+w*.055,y+w*.074);
      c.lineWidth=w*.014;c.strokeRect(x+w*.007,y+w*.007,w-w*.014,h-w*.014);c.restore();return}
    const MOT=[
      [["M38 56h24v34h-24z",0],["M35 50h30v7h-30z",2],["M41 50V28Q41 18 50 11L59 19V50z",1]],
      [["M8 74Q9 64 24 61Q42 58 56 46Q64 39 73 40L86 43Q91 46 88 54L84 70Q60 67 40 73Q22 78 9 76z",0],["M40 63Q55 52 71 47Q78 47 81 51Q69 57 59 61Q49 65 40 63z",2],["M79 67L86 67L84 93L81 93z",1]],
      [["M7 37Q7 31 13 31H87Q93 31 93 37V40H7z",1],["M11 41Q12 37 17 37H42Q47 37 46 42L44 56Q42 65 32 65H24Q14 65 13 56z",0],["M89 41Q88 37 83 37H58Q53 37 54 42L56 56Q58 65 68 65H76Q86 65 87 56z",0],["M46 40Q50 35 54 40V44Q50 40 46 44z",1]],
      [["M24 47Q24 41 30 41H70Q76 41 76 47V86Q76 92 70 92H30Q24 92 24 86z",0],["M28 63H72V86Q72 88 70 88H30Q28 88 28 86z",2],["M42 33H58V41H42z",1],["M37 13H63V33H37z",1],["M36 68H64V80H36z",3]],
      [["M8 52Q21 35 34 35Q42 35 50 42Q58 35 66 35Q79 35 92 52Q71 54 50 54Q29 54 8 52z",0],["M8 52Q29 57 50 57Q71 57 92 52Q81 77 50 79Q19 77 8 52z",0],["M14 53Q32 56 50 56Q68 56 86 53Q68 61 50 61Q32 61 14 53z",3]],
      [["M17 44H83L89 88Q89 93 84 93H16Q11 93 11 88z",0],["M17 44H83L81 60Q50 72 19 60z",2],["M47 60a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0z",1]]];
    const HANDLE="M31 44Q31 15 50 15Q69 15 69 44",SHADOW=[["M56 57h6v33h-6zM55 21L59 19V50h-4z"],["M60 69Q74 66 84 70L83 64Q70 62 60 66z"],["M30 58Q36 62 44 50L44 56Q42 65 32 65zM70 58Q76 62 84 50L86 56Q84 65 74 65z"],["M66 47H76V86Q76 92 70 92H66z"],["M44 66Q50 70 56 66Q50 76 44 66z"],["M70 60H83L89 88Q89 93 84 93H74z"]];
    const PALS=[["#FF4FA3","#FFE23D","#2BC4D8","#FF7A1A"],["#2BC4D8","#FF4FA3","#FFE23D","#7A3CFF"],["#FFE23D","#E8132B","#FF4FA3","#1E7BFF"],["#FF7A1A","#7A3CFF","#9BF04B","#FFE23D"],["#9BF04B","#FF2FA0","#1E7BFF","#FFE23D"],["#7A3CFF","#FFE23D","#FF7A1A","#2BC4D8"],["#E8132B","#2BC4D8","#FFE23D","#FFFFFF"],["#1E7BFF","#FF7A1A","#FF4FA3","#9BF04B"]];
    const mi=[0,2,3,4,5][(Math.imul(SEED^40503,2654435761)>>>13)%5],order=PALS.map((p,i)=>[r(),i]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]),rot=R(-.18,.18);
    if(PF===2){/* um só objeto gigante, à maneira dos anúncios pop: pontos Ben-Day, faixa de cor e sombra preta */
      const P=PALS[order[0]],T0=c.getTransform();c.fillStyle=P[0];c.fillRect(x,y,w,h);
      c.fillStyle="rgba(0,0,0,.13)";const dd=w/40;for(let u=0;u<w+dd;u+=dd)for(let v=0,row=0;v<h+dd;v+=dd*.87,row++){c.beginPath();c.arc(x+u+(row%2)*dd/2,y+v,dd*.22,0,7);c.fill()}
      c.fillStyle=P[3];c.beginPath();c.moveTo(x,y+h*.72);c.lineTo(x+w,y+h*.36);c.lineTo(x+w,y+h*.56);c.lineTo(x,y+h*.92);c.fill();
      const s=w/100*.82;c.translate(x+w/2,y+h/2);c.rotate(rot);c.scale(s,s);c.translate(-50,-52);
      c.save();c.translate(3.2,3.2);c.fillStyle="#111";MOT[mi].forEach(([d])=>c.fill(new Path2D(d)));if(mi===5){c.strokeStyle="#111";c.lineWidth=7;c.stroke(new Path2D(HANDLE))}c.restore();
      if(mi===5){c.strokeStyle=P[1];c.lineWidth=7;c.lineCap="round";c.stroke(new Path2D(HANDLE))}
      MOT[mi].forEach(([d,ci])=>{c.fillStyle=ci===3?"#FFFFFF":P[1+((ci+1)%3)];c.fill(new Path2D(d))});
      c.fillStyle="#111";SHADOW[mi].forEach(d=>c.fill(new Path2D(d)));c.strokeStyle="#111";c.lineWidth=2.2;c.lineJoin="round";MOT[mi].forEach(([d])=>c.stroke(new Path2D(d)));if(mi===5)c.stroke(new Path2D(HANDLE));
      c.setTransform(T0);c.lineWidth=w*.014;c.strokeStyle="#111";c.strokeRect(x+w*.007,y+w*.007,w-w*.014,h-w*.014);c.restore();return}
    const T0=c.getTransform();c.fillStyle="#F6F1E8";c.fillRect(x,y,w,h);const gut=w*.012,pw=(w-gut*3)/2,ph=(h-gut*3)/2;
    for(let k=0;k<4;k++){const P=PALS[order[k]],px=x+gut+(k%2)*(pw+gut),py=y+gut+Math.floor(k/2)*(ph+gut),s=Math.min(pw,ph)/100*.86;
      c.save();c.beginPath();c.rect(px,py,pw,ph);c.clip();c.fillStyle=P[0];c.fillRect(px,py,pw,ph);
      const place=(dx,dy)=>{c.setTransform(T0);c.translate(px+pw/2+dx,py+ph/2+dy);c.rotate(rot);c.scale(s,s);c.translate(-50,-52)};
      const T=c.getTransform();
      /* cores, desacertadas */
      place(R(-5,5)*s,R(-4,4)*s);if(mi===5){c.strokeStyle=P[1];c.lineWidth=7;c.lineCap="round";c.stroke(new Path2D(HANDLE))}
      MOT[mi].forEach(([d,ci])=>{c.fillStyle=ci===3?"#FFFFFF":P[1+((ci+k)%3)];c.fill(new Path2D(d))});
      /* tinta preta: contornos e sombras */
      place(0,0);c.globalAlpha=.92;c.fillStyle="#111";SHADOW[mi].forEach(d=>c.fill(new Path2D(d)));c.globalAlpha=1;
      c.strokeStyle="#111";c.lineJoin="round";c.lineWidth=2.6;MOT[mi].forEach(([d])=>c.stroke(new Path2D(d)));if(mi===5){c.lineWidth=2.4;c.stroke(new Path2D(HANDLE))}
      c.setTransform(T);
      /* grão da serigrafia */
      for(let q=0;q<140;q++){c.globalAlpha=R(.05,.18);c.fillStyle=q%4?"#111":"#fff";c.fillRect(px+R(0,pw),py+R(0,ph),R(1,3),R(1,3))}
      for(let q=0;q<5;q++){c.globalAlpha=R(.04,.09);c.fillStyle="#111";c.fillRect(px,py+R(0,ph),pw,R(1,4))}
      c.globalAlpha=1;c.restore()}}
  else if(S===3){const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,"#FBE7D9");g.addColorStop(.45,"#F6D6E2");g.addColorStop(.55,"#BFE0E6");g.addColorStop(1,"#7FB7B0");c.fillStyle=g;c.fillRect(x,y,w,h);
    c.globalAlpha=.85;c.fillStyle="#FFE9A8";c.beginPath();c.arc(x+w*R(.3,.7),y+h*.3,w*.09,0,7);c.fill();
    const sky=["#F6C6D0","#FFF3C4","#C9B6E4","#FBE0C8"],water=["#9FD8CB","#8CB8D8","#C9B6E4","#FFF3C4","#B7D9A8"],lily=["#F6C6D0","#FFFFFF","#E89AB0"];
    for(let k=0;k<900;k++){const py=y+R(0,h),isW=py>y+h*.5;c.globalAlpha=R(.35,.75);c.fillStyle=(isW?water:sky)[Math.floor(r()*4)];c.save();c.translate(x+R(0,w),py);c.rotate(isW?R(-.15,.15):R(0,3));c.beginPath();c.ellipse(0,0,isW?R(16,34):R(10,22),R(3,7),0,0,7);c.fill();c.restore()}
    for(let k=0;k<9;k++){const lx=x+R(.08,.92)*w,ly=y+R(.6,.95)*h;c.globalAlpha=.9;c.fillStyle="#5E9C6E";c.beginPath();c.ellipse(lx,ly,R(30,52),R(10,16),0,0,7);c.fill();c.fillStyle=lily[k%3];c.beginPath();c.arc(lx+R(-8,8),ly-6,R(7,11),0,7);c.fill()}}
  else if(S===4){const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,"#0B1030");g.addColorStop(.6,"#16204A");g.addColorStop(1,"#3F7D5C");c.fillStyle=g;c.fillRect(x,y,w,h);
    c.fillStyle="#F6E9C8";for(let k=0;k<70;k++){c.globalAlpha=R(.3,1);c.beginPath();c.arc(x+R(0,w),y+R(0,h*.6),R(1,3),0,7);c.fill()}c.globalAlpha=1;
    c.fillStyle="#D4AF37";c.beginPath();c.arc(x+w*R(.6,.75),y+h*R(.18,.28),w*.1,0,7);c.fill();
    c.fillStyle="#0B1030";c.beginPath();c.moveTo(x,y+h*.72);for(let k=0;k<=10;k++){c.lineTo(x+k*w/10,y+h*(.72+.03*Math.sin(k*1.3+r())))}c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.fill();
    for(let k=0;k<3;k++){const cx=x+w*R(.15,.85),cy=y+h*R(.35,.6),rr=w*R(.05,.09);const gg=c.createRadialGradient(cx-rr/3,cy-rr/3,2,cx,cy,rr);gg.addColorStop(0,"#FFFFFF");gg.addColorStop(1,"#D4AF37");c.fillStyle=gg;c.beginPath();c.arc(cx,cy,rr,0,7);c.fill();c.fillStyle="rgba(212,175,55,.35)";c.beginPath();c.ellipse(cx,cy+rr*2.2,rr*.4,rr*1.3,0,0,7);c.fill()}}
  else{c.fillStyle="#141414";c.fillRect(x,y,w,h);for(let k=0;k<6;k++){const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,"#E6E8EA");g.addColorStop(.5,"#8D9196");g.addColorStop(1,"#C0C4C8");c.globalAlpha=R(.55,.9);c.fillStyle=k%3===1?"#6E1423":g;c.save();c.translate(x+R(.1,.9)*w,y+R(.1,.9)*h);c.rotate(R(0,3));const s=R(.18,.42)*w;if(k%2)c.fillRect(-s/2,-s/2,s,s*R(.4,1));else{c.beginPath();c.arc(0,0,s/2,0,7);c.fill()}c.restore()}
    c.globalAlpha=1;c.strokeStyle="#FF2D6F";c.shadowColor="#FF2D6F";c.shadowBlur=24;c.lineWidth=8;c.beginPath();c.moveTo(x+w*.1,y+h*R(.6,.8));c.bezierCurveTo(x+w*.4,y+h*.2,x+w*.6,y+h*.95,x+w*.9,y+h*R(.2,.4));c.stroke();c.shadowBlur=0}
  c.restore();c.globalAlpha=1}
function spaced(c,t,x,y,sp){let w=0;for(const ch of t)w+=c.measureText(ch).width+sp;w-=sp;let sx=x-w/2;c.textAlign="left";for(const ch of t){c.fillText(ch,sx,y);sx+=c.measureText(ch).width+sp}c.textAlign="center"}
function cover(c,i,x,y,w,h){const r=Math.max(w/i.naturalWidth,h/i.naturalHeight),iw=i.naturalWidth*r,ih=i.naturalHeight*r;c.drawImage(i,x+(w-iw)/2,y+(h-ih)*0.3,iw,ih)}
function fit(c,t,style,size,mw){let f=size;c.font=style.replace("#",f);while(c.measureText(t).width>mw&&f>24){f-=2;c.font=style.replace("#",f)}return f}
function draw(){const c=$("#cv").getContext("2d");
  c.fillStyle="#F4ECE0";c.fillRect(0,0,1080,1920);
  c.textAlign="center";c.fillStyle="#5A0F24";c.font='400 34px "Bodoni Moda", serif';spaced(c,"BENDITO CLOSET",540,110,14);
  c.font='600 26px "DM Sans", sans-serif';spaced(c,U.cvbrand,540,162,7);
  const ax=160,ay=220,aw=760,ah=760;c.save();c.shadowColor="rgba(0,0,0,.35)";c.shadowBlur=40;c.shadowOffsetY=20;c.fillStyle="#2A1E14";c.fillRect(ax-46,ay-46,aw+92,ah+92);c.restore();
  const fg=c.createLinearGradient(ax-46,ay-46,ax+aw+46,ay+ah+46);fg.addColorStop(0,"#C9A45C");fg.addColorStop(.5,"#F1DBA0");fg.addColorStop(1,"#A8843E");c.fillStyle=fg;c.fillRect(ax-40,ay-40,aw+80,ah+80);c.fillStyle="#FBF6EC";c.fillRect(ax-16,ay-16,aw+32,ah+32);
  art(c,ax,ay,aw,ah);
  c.fillStyle="#FFFFFF";c.fillRect(300,1050,480,92);c.strokeStyle="#D8CDBB";c.lineWidth=2;c.strokeRect(300,1050,480,92);c.fillStyle="#1C1517";c.font='600 22px "DM Sans", sans-serif';c.fillText(U.n[S].toUpperCase()+" · "+new Date().getFullYear(),540,1088);c.fillStyle="#6B5E57";c.font='400 20px "DM Sans", sans-serif';c.fillText(U.cvwork,540,1122);
  c.fillStyle="#1C1517";fit(c,U.n[S],'400 #px "Bodoni Moda", serif',110,940);c.fillText(U.n[S],540,1270);
  c.fillStyle="#9E1420";fit(c,U.tag[S],'italic 400 #px "Bodoni Moda", serif',50,940);c.fillText(U.tag[S],540,1338);
  const ids=look().slice(0,3);c.fillStyle="#5A0F24";c.font='600 22px "DM Sans", sans-serif';if(ids.length)spaced(c,U.cvlook,540,1406,8);
  const pw=250,ph=300,gap=40,tot=ids.length*pw+(ids.length-1)*gap;ids.forEach((id,k)=>{const p=P[id],i=img(p.foto),x=540-tot/2+k*(pw+gap)+pw/2,y=1440+ph/2,rot=[-3,1.5,-1.5][k]*Math.PI/180;
    c.save();c.translate(x,y);c.rotate(rot);c.shadowColor="rgba(0,0,0,.25)";c.shadowBlur=20;c.shadowOffsetY=8;c.fillStyle="#fff";c.fillRect(-pw/2-10,-ph/2-10,pw+20,ph+56);c.shadowColor="transparent";
    if(READY.has(p.foto)&&i.naturalWidth){c.save();c.beginPath();c.rect(-pw/2,-ph/2,pw,ph);c.clip();cover(c,i,-pw/2,-ph/2,pw,ph);c.restore()}else{c.fillStyle="#ddd";c.fillRect(-pw/2,-ph/2,pw,ph)}
    c.fillStyle="#5A0F24";c.font='600 17px "DM Sans", sans-serif';let lab=(p.marca||"").toUpperCase();while(c.measureText(lab).width>pw-8&&lab.length>4)lab=lab.slice(0,-2)+"…";c.fillText(lab,0,ph/2+32);c.restore()});
  c.fillStyle="#5A0F24";c.font='500 32px "DM Sans", sans-serif';c.fillText(U.cvcta,540,1860)}
async function blob(){return new Promise(r=>$("#cv").toBlob(r,"image/png"))}
$("#save").addEventListener("click",async()=>{await Promise.all(look().map(id=>ready(P[id].foto)));draw();const b=await blob();const f=new File([b],U.file,{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});toast(U.saved);return}catch(e){if(e.name==="AbortError")return}}
  const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(U.saved)});
$("#share").addEventListener("click",async()=>{const u="https://benditocloset.pt/arte/",txt=F(U.sharetxt,{s:U.n[S]});
  if(navigator.share){try{await navigator.share({text:txt,url:u});return}catch(e){if(e.name==="AbortError")return}}
  try{await navigator.clipboard.writeText(txt+" "+u);toast(U.copied)}catch(e){}});
$("#nle").addEventListener("input",()=>{$("#nlm").textContent=""});
$("#nl").addEventListener("submit",e=>{e.preventDefault();const em=$("#nle").value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){$("#nlm").textContent=U.nlneed;return}
  try{fetch("https://formsubmit.co/ajax/ola@benditocloset.pt",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({email:em,lingua:LANG,origem:"Jogo do mood de arte",mood:U.n[S],consentimento:"Sim",_subject:"Nova inscrição no Bendito Closet (jogo do mood de arte)",_template:"table",_captcha:"false"}),keepalive:true}).catch(()=>{})}catch(x){}
  try{window.bcEv&&bcEv("artenl")}catch(x){}$("#nl").hidden=true;toast(U.nlok)});
fetch("/",{cache:"no-cache"}).then(r=>r.text()).then(h=>{
  const m=h.match(/const PECAS = (\[[\s\S]*?\n\]);/);const all=m?Function('"use strict";return '+m[1])():[];
  all.filter(p=>p.status==="disponivel"&&!p.mesma&&(p.foto||(p.fotos&&p.fotos[0]))).forEach(p=>P[p.id]={id:p.id,marca:p.marca,nome:p.nome,preco:p.preco,foto:(p.foto||p.fotos[0]).replace(/^\//,"")});
  const mm=+qs.get("m"),ss=+qs.get("s");if(qs.get("m")!==null&&mm>=0&&mm<6){S=mm;SEED=ss||7;result()}
  document.fonts&&document.fonts.ready.then(()=>{if(!$("#res").hidden)draw()});
});
})();
</script>
</body>
</html>
'''
html = (PAGE.replace("__CSS__", css).replace("__EXTRA__", EXTRA).replace("__HEADTAIL__", headtail).replace("__FOOT__", foot)
        .replace("__LANGSEL__", LANGSEL).replace("__L__", json.dumps(T, ensure_ascii=False)).replace("__LOC__", json.dumps(oi.LOCALE))
        .replace("__SW__", json.dumps(ai.SW)).replace("__POOL__", json.dumps(ai.POOL)))
os.makedirs("arte", exist_ok=True)
open("arte/index.html", "w", encoding="utf-8").write(html)
print(len(html))
