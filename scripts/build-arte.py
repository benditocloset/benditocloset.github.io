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
    <a class="btn rose" id="quero" href="/galeria/"></a>
    <a class="btn" id="galb" href="/galeria/"></a>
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
<script src="/cookies.js" defer></script>
<script src="/som.js?v=7" defer></script>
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
  {const GT={pt:"Conheça a nossa galeria · quadros desde 9 €",br:"Conheça nossa galeria · quadros a partir de 9 €",en:"Visit our gallery · prints from €9",es:"Conoce nuestra galería · cuadros desde 9 €",fr:"Découvrez notre galerie · tableaux dès 9 €",de:"Entdecke unsere Galerie · Bilder ab 9 €",it:"Scopri la nostra galleria · quadri da 9 €"};const g=$("#galb");g.textContent=GT[LANG]||GT.pt;g.href="/galeria/";const QT={pt:"Quero este quadro · ver como fica em casa",br:"Quero este quadro · ver como fica em casa",en:"I want this artwork · see it at home",es:"Quiero este cuadro · ver cómo queda en casa",fr:"Je veux ce tableau · le voir chez moi",de:"Ich will dieses Bild · bei mir zu Hause ansehen",it:"Voglio questo quadro · vederlo a casa"};const q=$("#quero");q.textContent=QT[LANG]||QT.pt;q.href="/galeria/?m="+S+"&s="+SEED+"&meu=1"}
  show("res");try{window.bcSom&&bcSom.musica(["abstract","calm","pop","dream","surreal","dance"][S],document.querySelector("#res .adv"),S+"-"+SEED)}catch(e){}draw();Promise.all(look().map(id=>ready(P[id].foto))).then(()=>requestAnimationFrame(draw))}
function rng(s){return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function art(c,x,y,w,h){const r=rng(SEED),pal=SW[S],R=(a,b)=>a+r()*(b-a);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  if(S===0){c.fillStyle="#F3EEE4";c.fillRect(x,y,w,h);for(let k=0;k<26;k++){c.globalAlpha=R(.55,.95);c.strokeStyle=pal[k%3];c.lineCap="round";c.lineWidth=R(10,70);c.beginPath();const sx=x+R(0,w),sy=y+R(0,h);c.moveTo(sx,sy);c.bezierCurveTo(sx+R(-260,260),sy+R(-260,260),sx+R(-260,260),sy+R(-260,260),sx+R(-300,300),sy+R(-300,300));c.stroke()}
    for(let k=0;k<40;k++){c.globalAlpha=R(.5,1);c.fillStyle=k%5?"#111":pal[k%3];c.beginPath();c.arc(x+R(0,w),y+R(0,h),R(3,14),0,7);c.fill()}}
  else if(S===1){c.fillStyle="#F4EFE6";c.fillRect(x,y,w,h);c.fillStyle="#D8C8AE";c.fillRect(x+R(.1,.3)*w,y+R(.45,.6)*h,w*R(.35,.5),h*.32);c.fillStyle="#1C1A1A";c.beginPath();c.arc(x+R(.55,.75)*w,y+R(.22,.38)*h,w*R(.07,.11),0,7);c.fill();c.strokeStyle="#1C1A1A";c.lineWidth=4;c.beginPath();const ly=y+R(.4,.5)*h;c.moveTo(x+w*.08,ly);c.lineTo(x+w*.92,ly);c.stroke()}
  else if(S===2){const cols=["#FF3EA5","#19C3C9","#E8F03A","#FF7A00"];const n=2;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const bx=x+i*w/n,by=y+j*h/n;c.fillStyle=cols[(i+j*2+Math.floor(r()*4))%4];c.fillRect(bx,by,w/n,h/n);c.fillStyle="rgba(0,0,0,.18)";for(let u=0;u<w/n;u+=22)for(let v=0;v<h/n;v+=22){c.beginPath();c.arc(bx+u+11,by+v+11,4+((u+v)%3),0,7);c.fill()}}
    c.strokeStyle="#111";c.lineWidth=10;c.strokeRect(x+5,y+5,w-10,h-10);c.beginPath();c.moveTo(x+w/2,y);c.lineTo(x+w/2,y+h);c.moveTo(x,y+h/2);c.lineTo(x+w,y+h/2);c.stroke();
    c.fillStyle="#fff";c.strokeStyle="#111";c.lineWidth=6;const bx=x+w*.12,by=y+h*.1,bw=w*.42,bh=h*.16;c.beginPath();c.ellipse(bx+bw/2,by+bh/2,bw/2,bh/2,0,0,7);c.fill();c.stroke();c.fillStyle="#111";c.font='700 46px "DM Sans", sans-serif';c.textAlign="center";c.fillText("WOW!",bx+bw/2,by+bh/2+16)}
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
