# Gera signos/index.html reaproveitando o CSS e o rodapé do quiz /estilo/
import re
src = open('estilo/index.html', encoding='utf-8').read()
css = re.search(r'(@font-face[\s\S]*?\[hidden\]\{display:none!important\})', src).group(1)
headtail = re.search(r'(<link rel="stylesheet" href="/maison.css[^\n]*\n<script>\(function\(\)\{var H[^\n]*</script>)', src).group(1)
foot = re.search(r'(<footer>[^\n]*</footer>)', src).group(1)

EXTRA = r'''
.signs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px}
@media(min-width:620px){.signs{grid-template-columns:repeat(4,1fr)}}
.sg{border:1px solid var(--line);background:#fff;border-radius:14px;padding:14px 8px 12px;cursor:pointer;font:inherit;color:var(--ink);display:grid;justify-items:center;gap:2px;transition:transform .15s,border-color .15s}
.sg:hover{transform:translateY(-2px);border-color:var(--ink)}
.sg .gl{font-size:30px;line-height:1;color:var(--rose);font-family:"Segoe UI Symbol","Apple Symbols",serif}
.sg b{font-family:"Bodoni Moda",serif;font-weight:400;font-size:18px}
.sg small{font-size:11px;color:var(--muted)}
.deck{display:flex;justify-content:center;gap:clamp(10px,3vw,22px);margin:26px 0 10px;perspective:1200px}
.card{width:clamp(96px,27vw,170px);aspect-ratio:7/12;position:relative;cursor:pointer;border:0;padding:0;background:none;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.2,.7,.2,1)}
.card:nth-child(1){transform:rotate(-6deg) translateY(10px)}.card:nth-child(3){transform:rotate(6deg) translateY(10px)}
.card:hover{translate:0 -8px}
.card .f,.card .b{position:absolute;inset:0;border-radius:12px;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 18px 30px -16px rgba(28,21,23,.7)}
.card .b{background:#5A0F24;border:2px solid #C9A45C;display:grid;place-items:center;background-image:radial-gradient(circle at 50% 50%,rgba(201,164,92,.22) 0 22%,transparent 23%),repeating-linear-gradient(45deg,rgba(201,164,92,.12) 0 2px,transparent 2px 14px)}
.card .b span{font-family:"Bodoni Moda",serif;font-style:italic;color:#E9CF94;font-size:clamp(22px,6vw,34px)}
.card .f{transform:rotateY(180deg);background:#FBF6EC;border:2px solid #C9A45C;display:grid;grid-template-rows:auto 1fr auto;justify-items:center;padding:10px 6px;color:#5A0F24}
.card .f i{font-style:normal;font-family:"Bodoni Moda",serif;font-size:14px;letter-spacing:.1em}
.card .f svg{width:70%;align-self:center}
.card .f em{font-family:"Bodoni Moda",serif;font-size:clamp(12px,3.2vw,17px);text-align:center;line-height:1.1}
.card.up{transform:rotateY(180deg) scale(1.08)!important;z-index:2}
.card.out{opacity:.25;pointer-events:none;transition:opacity .5s,transform .8s}
.hint{text-align:center;color:var(--muted);font-size:14px;margin:6px 0 0}
.read{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 18px 16px;margin:18px 0}
.read h3{font-family:"Bodoni Moda",serif;font-weight:400;font-size:24px;margin:0 0 6px}
.read p{margin:0 0 10px;font-size:15.5px}
.read .k{font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:var(--rose);font-weight:600}
.fun{font-size:12px;color:var(--muted);margin-top:14px}
.res-card.st{aspect-ratio:9/16;max-width:360px}
.pcs .luck{position:relative}.pcs .luck::after{content:"Peça da sorte";position:absolute;top:8px;left:8px;background:#5A0F24;color:#F3DFA8;font-size:10px;letter-spacing:.12em;text-transform:uppercase;padding:4px 8px;border-radius:99px}
'''

SIGNS = [
 # id, nome, glifo, datas, elemento, estilo (2 partes), leitura, peças
 ("carneiro","Carneiro","♈","21/3 a 19/4","Fogo",("A","pioneira"),"Chega primeiro e decide depressa. O seu guarda-roupa pede cor forte, couro e botas que aguentam o ritmo.",["zara-casaco-vermelho","moschino-coturnos-bordo","guess-biker","seaside-botas-verniz"]),
 ("touro","Touro","♉","20/4 a 20/5","Terra",("Luxo","confortável"),"Toque macio, qualidade que se sente e peças para a vida toda. Não compra muito: compra bem.",["pelo-camel","rl-camisola-azul","gucci-gframe","zara-botas-camurca"]),
 ("gemeos","Gémeos","♊","21/5 a 20/6","Ar",("Duas","em uma"),"Muda de ideias e de look no mesmo dia, e ainda bem. Peças que se transformam são a sua cara.",["salsa-dupla-face","shein-slingback-tricolor","ck-bolsa-prata","zara-bomber-organza"]),
 ("caranguejo","Caranguejo","♋","21/6 a 22/7","Água",("Romântica","de alma"),"Flores, pérolas e tecidos que abraçam. O seu estilo tem memória e muito coração.",["natura-vestido-floral","shein-blusa-rosa","zara-slingback-perolas","primark-bolsa-brocado"]),
 ("leao","Leão","♌","23/7 a 22/8","Fogo",("Feita para","o holofote"),"Dourado, brilho e óculos de diva. Quando entra, a sala repara, e você gosta disso.",["shein-body-dourado","golden-goose-superstar","versace-oculos","pelo-rosa"]),
 ("virgem","Virgem","♍","23/8 a 22/9","Terra",("Impecável","sempre"),"Linhas limpas, tons neutros e nada fora do sítio. A elegância está nos detalhes que só você vê.",["zara-gabardina","guess-casaco-1","guess-bolsa-aba","aboutyou-botins-camurca"]),
 ("balanca","Balança","♎","23/9 a 22/10","Ar",("Harmonia","chique"),"Tudo combina, tudo tem proporção. Gosta de beleza em cada peça, do sapato aos óculos.",["vestido-lantejoulas-nude","sandalia-prata","gucci-oculos-web","guess-bolsa-laranja"]),
 ("escorpiao","Escorpião","♏","23/10 a 21/11","Água",("Mistério","magnético"),"Tons escuros, um toque de animal print e um olhar que diz tudo. Ninguém lhe fica indiferente.",["guess-casaco-2","body-leopardo","guess-bolsa-preta","primark-botas-atacadores"]),
 ("sagitario","Sagitário","♐","22/11 a 21/12","Fogo",("Sempre","de malas feitas"),"Neve hoje, praia amanhã. O seu closet é um passaporte: peças para ir longe e voltar com histórias.",["siroko-oculos-esqui","moschino-botas-neve","blueman-saida-praia","vestido-rio"]),
 ("capricornio","Capricórnio","♑","22/12 a 19/1","Terra",("Clássica","com poder"),"Escolhe peças que trabalham tanto quanto você. Discretas, de marca e feitas para durar.",["prada-oculos-pr-c05s","pepe-parka","valentino-mala-tachas","zara-botas-camurca"]),
 ("aquario","Aquário","♒","20/1 a 18/2","Ar",("Original","do futuro"),"Mistura o que ninguém mistura e fica bem. Ténis com tecnologia, cor inesperada, zero regras.",["versace-casaco","nike-mind-002","shein-body-azul","adidas-bolsa"]),
 ("peixes","Peixes","♓","19/2 a 20/3","Água",("Sonhadora","e brilhante"),"Seda, franjas e lantejoulas que parecem água. Veste-se como quem vive dentro de um filme.",["sarong-bali-seda","kimono-dourado-ibiza","shein-bomber-lantejoulas","pullbear-pantalona-lantejoulas"]),
]
CARDS = [
 ("imperatriz","III","A Imperatriz","Abundância","É tempo de investir em si. Escolha uma peça que vai usar durante anos.",["gucci-gframe","prada-oculos-pr-c05s","valentino-mala-tachas","guess-casaco-1"],
  '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3"><path d="M18 70 L24 34 L38 52 L50 26 L62 52 L76 34 L82 70 Z"/><path d="M18 78 H82"/><circle cx="24" cy="30" r="4"/><circle cx="50" cy="22" r="4"/><circle cx="76" cy="30" r="4"/></svg>'),
 ("estrela","XVII","A Estrela","Brilho","Vem aí uma fase luminosa. Não esconda o brilho: use-o.",["shein-body-dourado","vestido-lantejoulas-nude","golden-goose-superstar","sandalia-prata"],
  '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3"><path d="M50 12 L59 40 L88 40 L64 57 L73 86 L50 68 L27 86 L36 57 L12 40 L41 40 Z"/></svg>'),
 ("sol","XIX","O Sol","Alegria","Dias leves e muita cor. Saia de casa com algo que a faça sorrir.",["ch-espadrilles-tartan","vestido-rio","kimono-dourado-ibiza","asics-noosa"],
  '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3"><circle cx="50" cy="50" r="18"/><path d="M50 10V22M50 78V90M10 50H22M78 50H90M22 22L30 30M70 70L78 78M78 22L70 30M30 70L22 78"/></svg>'),
 ("lua","XVIII","A Lua","Intuição","Confie no que sente ao primeiro olhar. Aquela peça que não lhe sai da cabeça? É essa.",["guess-bolsa-preta","zara-bomber-organza","body-leopardo","guess-casaco-2"],
  '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3"><path d="M62 14 A36 36 0 1 0 86 62 A28 28 0 1 1 62 14 Z"/></svg>'),
 ("roda","X","A Roda da Fortuna","Mudança","A sorte gira a seu favor. Experimente o que nunca usou.",["salsa-dupla-face","shein-slingback-tricolor","nike-mind-002","zara-casaco-vermelho"],
  '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3"><circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="8"/><path d="M50 16V84M16 50H84M26 26L74 74M74 26L26 74"/></svg>'),
 ("mundo","XXI","O Mundo","Viagem","Há uma viagem no seu caminho. Faça a mala com peças que contam histórias.",["siroko-oculos-esqui","moschino-botas-neve","zara-gabardina","pepe-parka"],
  '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3"><circle cx="50" cy="50" r="34"/><ellipse cx="50" cy="50" rx="14" ry="34"/><path d="M16 50H84M22 32H78M22 68H78"/></svg>'),
]
import json
S = {s[0]: {"n": s[1], "g": s[2], "d": s[3], "e": s[4], "t": s[5], "r": s[6], "p": s[7]} for s in SIGNS}
C = {c[0]: {"num": c[1], "n": c[2], "k": c[3], "m": c[4], "p": c[5], "svg": c[6]} for c in CARDS}

html = rf'''<!DOCTYPE html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>O oráculo da Dona Bendita · Bendito Closet</title>
<meta name="description" content="Faça a sua leitura astral e descubra, além de uma dica do universo, qual é o melhor look para si, com peças do Bendito Closet.">
<meta property="og:title" content="O oráculo da Dona Bendita · Bendito Closet">
<meta property="og:description" content="A sua leitura astral, uma dica do universo e o melhor look para si. Descubra e partilhe no story.">
<meta property="og:image" content="https://benditocloset.pt/estilo/og.jpg">
<meta name="theme-color" content="#1C1517">
<link rel="icon" href="/favicon.ico">
<link rel="canonical" href="https://benditocloset.pt/signos/">
<style>
{css}
{EXTRA}
</style>
{headtail}
</head>
<body>
<div class="top"><a href="/">← <b>BENDITO</b> CLOSET</a><a class="sp" href="/estilo/">Quiz de estilo</a></div>
<main>
  <section id="intro">
    <div class="eyebrow">Jogo · Novo</div>
    <h1>O oráculo da <em>Dona Bendita</em></h1>
    <p class="lead">Faça a sua leitura astral: escolha o seu signo, tire uma carta do tarô e descubra, além de uma dica do universo, qual é o melhor look para si.</p>
    <div class="signs" id="signs"></div>
    <p class="fun">Só por diversão: os astros sugerem, quem escolhe é você.</p>
  </section>
  <section id="draw" hidden>
    <div class="eyebrow" id="dsg"></div>
    <h2>Concentre-se no seu closet… <em>e escolha uma carta.</em></h2>
    <div class="deck" id="deck"></div>
    <p class="hint" id="hint">Toque numa das cartas.</p>
    <button class="back" type="button" id="back">← Outro signo</button>
  </section>
  <section id="res" hidden>
    <div class="eyebrow" id="rey"></div>
    <h1 id="rname"></h1>
    <div class="read">
      <div class="k" id="rk1"></div><p id="rtxt"></p>
      <div class="k" id="rk2"></div><h3 id="rcard"></h3><p id="rmsg"></p>
    </div>
    <canvas class="res-card st" id="cv" width="1080" height="1920" aria-label="O meu estilo pelos astros"></canvas>
    <div class="acts">
      <button class="btn dark" type="button" id="save">Guardar para o story</button>
      <button class="btn" type="button" id="share">Desafiar uma amiga</button>
      <button class="btn" type="button" id="again">Tirar outra carta</button>
    </div>
    <div class="lbl">O melhor look para si</div>
    <div class="pcs" id="pcs"></div>
    <p class="fun">Só por diversão: os astros sugerem, quem escolhe é você.</p>
  </section>
</main>
{foot}
<div class="toast" id="toast" role="status"></div>
<script>
(function(){{
const $=s=>document.querySelector(s);
const qs=new URLSearchParams(location.search);
const S={json.dumps(S, ensure_ascii=False)};
const C={json.dumps(C, ensure_ascii=False)};
const CK=Object.keys(C);
let P={{}},SG=null,CD=null,HAND=[];
const fmt=v=>(Math.round(v*100)/100).toLocaleString("pt-PT",{{minimumFractionDigits:v%1?2:0}})+" €";
function toast(m){{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("on"),3200)}}
function shuffle(a){{a=a.slice();for(let i=a.length-1;i>0;i--){{const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}}return a}}
const IMG={{}},READY=new Set();
function img(src){{if(IMG[src])return IMG[src];const i=new Image();IMG[src]=i;i.src="/"+src;return i}}
function ready(src){{const i=img(src);if(READY.has(src))return Promise.resolve();const p=i.decode?i.decode():new Promise((r,j)=>{{if(i.complete&&i.naturalWidth)r();else{{i.onload=r;i.onerror=j}}}});return p.then(()=>READY.add(src)).catch(()=>{{}})}}

$("#signs").innerHTML=Object.entries(S).map(([k,s])=>`<button type="button" class="sg" data-s="${{k}}"><span class="gl">${{s.g}}&#xFE0E;</span><b>${{s.n}}</b><small>${{s.d}}</small></button>`).join("");
$("#signs").addEventListener("click",e=>{{const b=e.target.closest(".sg");if(b)pick(b.dataset.s)}});
function show(id){{["intro","draw","res"].forEach(x=>$("#"+x).hidden=x!==id);scrollTo({{top:0}})}}
function pick(k){{SG=k;HAND=shuffle(CK).slice(0,3);$("#dsg").textContent=S[k].g+"︎  "+S[k].n+" · "+S[k].e;
  $("#deck").innerHTML=HAND.map(c=>`<button type="button" class="card" data-c="${{c}}" aria-label="Carta virada"><div class="b"><span>DB</span></div><div class="f"><i>${{C[c].num}}</i>${{C[c].svg}}<em>${{C[c].n}}</em></div></button>`).join("");
  $("#hint").textContent="Toque numa das cartas.";show("draw")}}
$("#deck").addEventListener("click",e=>{{const b=e.target.closest(".card");if(!b||CD)return;CD=b.dataset.c;
  document.querySelectorAll(".card").forEach(x=>x.classList.add(x===b?"up":"out"));
  $("#hint").textContent=C[CD].n+"…";
  setTimeout(()=>{{history.replaceState(null,"","?s="+SG+"&c="+CD);result()}},1500)}});
$("#back").addEventListener("click",()=>{{CD=null;history.replaceState(null,"",location.pathname);show("intro")}});
$("#again").addEventListener("click",()=>{{CD=null;pick(SG)}});

function pieces(){{const base=S[SG].p.filter(id=>P[id]).slice(0,3);const luck=C[CD].p.find(id=>P[id]&&!base.includes(id));return {{base,luck}}}}
function result(){{const s=S[SG],c=C[CD];
  $("#rey").textContent=s.g+"︎  "+s.n+" + "+c.n;
  $("#rname").innerHTML=`${{s.t[0]}} <em>${{s.t[1]}}</em>`;
  $("#rk1").textContent="O seu signo · "+s.n;$("#rtxt").textContent=s.r;
  $("#rk2").textContent="A dica do universo · "+c.k;$("#rcard").textContent=c.n;$("#rmsg").textContent=c.m;
  const {{base,luck}}=pieces();const ids=luck?[...base,luck]:base;
  $("#pcs").innerHTML=ids.map(id=>{{const p=P[id];return `<a href="/?peca=${{id}}&utm_source=signos"${{id===luck?' class="luck"':''}}><img src="/${{p.foto}}" alt="${{(p.marca+" "+p.nome).replace(/"/g,"")}}" loading="lazy"><small>${{p.marca}}</small><b>${{fmt(p.preco)}}</b></a>`}}).join("");
  show("res");draw();Promise.all(ids.map(id=>ready(P[id].foto))).then(()=>requestAnimationFrame(draw))}}

function cover(c,i,x,y,w,h){{const r=Math.max(w/i.naturalWidth,h/i.naturalHeight),iw=i.naturalWidth*r,ih=i.naturalHeight*r;c.drawImage(i,x+(w-iw)/2,y+(h-ih)*0.25,iw,ih)}}
function spaced(c,t,x,y,sp){{let w=0;for(const ch of t)w+=c.measureText(ch).width+sp;w-=sp;let sx=x-w/2;c.textAlign="left";for(const ch of t){{c.fillText(ch,sx,y);sx+=c.measureText(ch).width+sp}}}}
function draw(){{if(!SG||!CD)return;const c=$("#cv").getContext("2d"),s=S[SG],cd=C[CD],G="#D9B76A";
  const g=c.createLinearGradient(0,0,0,1920);g.addColorStop(0,"#2A0710");g.addColorStop(1,"#5A0F24");c.fillStyle=g;c.fillRect(0,0,1080,1920);
  c.fillStyle="rgba(217,183,106,.55)";for(let k=0;k<70;k++){{const x=(k*397)%1080,y=(k*613)%1920,r=k%5?1.6:3;c.beginPath();c.arc(x,y,r,0,7);c.fill()}}
  c.strokeStyle=G;c.lineWidth=3;c.strokeRect(40,40,1000,1840);c.lineWidth=1;c.strokeRect(54,54,972,1812);
  c.fillStyle=G;c.font='400 34px "Bodoni Moda", serif';spaced(c,"BENDITO CLOSET",540,130,14);
  c.font='600 28px "DM Sans", sans-serif';spaced(c,"O ORÁCULO DA DONA BENDITA",540,190,8);
  c.textAlign="center";c.fillStyle="#F6E9D2";c.font='400 120px "Segoe UI Symbol","Apple Symbols",serif';c.fillText(s.g+"︎",540,350);
  c.font='400 44px "DM Sans", sans-serif';c.fillText(s.n.toUpperCase()+"  ·  "+cd.n.toUpperCase(),540,430);
  c.font='400 118px "Bodoni Moda", serif';c.fillText(s.t[0],540,590);
  c.font='italic 400 128px "Bodoni Moda", serif';c.fillStyle=G;c.fillText(s.t[1],540,730);
  const {{base,luck}}=pieces();const ids=(luck?[...base,luck]:base).slice(0,3);
  const L=[[120,850,260,340,-5],[410,820,260,340,1.5],[700,860,260,340,5]];
  ids.forEach((id,n)=>{{const p=P[id],i=img(p.foto),[x,y,w,h,r]=L[n];c.save();c.translate(x+w/2,y+h/2);c.rotate(r*Math.PI/180);
    c.shadowColor="rgba(0,0,0,.5)";c.shadowBlur=30;c.shadowOffsetY=14;c.fillStyle="#FBF6EC";c.fillRect(-w/2-12,-h/2-12,w+24,h+80);c.shadowColor="transparent";
    if(READY.has(p.foto)&&i.naturalWidth){{c.save();c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();cover(c,i,-w/2,-h/2,w,h);c.restore()}}else{{c.fillStyle="#ddd";c.fillRect(-w/2,-h/2,w,h)}}
    c.fillStyle="#5A0F24";c.font='600 20px "DM Sans", sans-serif';c.textAlign="center";let lab=(p.marca||"").toUpperCase();while(c.measureText(lab).width>w-8&&lab.length>4)lab=lab.slice(0,-2)+"…";c.fillText(lab,0,h/2+42);c.restore()}});
  c.fillStyle="#F6E9D2";c.textAlign="center";c.font='italic 400 46px "Bodoni Moda", serif';
  const words=cd.m.split(" ");let line="",y=1420;for(const w of words){{const t=line?line+" "+w:w;if(c.measureText(t).width>860){{c.fillText(line,540,y);line=w;y+=62}}else line=t}}c.fillText(line,540,y);
  c.fillStyle=G;c.font='500 34px "DM Sans", sans-serif';c.fillText("Descubra o seu em benditocloset.pt/signos",540,1780)}}
async function blob(){{return new Promise(r=>$("#cv").toBlob(r,"image/png"))}}
$("#save").addEventListener("click",async()=>{{const {{base,luck}}=pieces();await Promise.all([...base,luck].filter(Boolean).map(id=>ready(P[id].foto)));draw();const b=await blob();const f=new File([b],"o-meu-oraculo-bendito.png",{{type:"image/png"}});
  if(navigator.canShare&&navigator.canShare({{files:[f]}})){{try{{await navigator.share({{files:[f]}});toast("Imagem pronta! Publique no story e marque @benditocloset.pt");return}}catch(e){{if(e.name==="AbortError")return}}}}
  const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast("Imagem pronta! Publique no story e marque @benditocloset.pt")}});
$("#share").addEventListener("click",async()=>{{const s=S[SG],u="https://benditocloset.pt/signos/",txt=`Sou ${{s.n}} e tirei ${{C[CD].n}}: o meu estilo é "${{s.t[0]}} ${{s.t[1]}}". E o seu?`;
  if(navigator.share){{try{{await navigator.share({{text:txt,url:u}});return}}catch(e){{if(e.name==="AbortError")return}}}}
  try{{await navigator.clipboard.writeText(txt+" "+u);toast("Link copiado. Cole na conversa com a sua amiga.")}}catch(e){{}}}});

fetch("/",{{cache:"no-cache"}}).then(r=>r.text()).then(h=>{{
  const m=h.match(/const PECAS = (\[[\s\S]*?\n\]);/);const all=m?Function('"use strict";return '+m[1])():[];
  all.filter(p=>p.status==="disponivel"&&!p.mesma&&(p.foto||(p.fotos&&p.fotos[0]))).forEach(p=>P[p.id]={{id:p.id,marca:p.marca,nome:p.nome,preco:p.preco,foto:(p.foto||p.fotos[0]).replace(/^\//,"")}});
  const s=qs.get("s"),c=qs.get("c");if(S[s]&&C[c]){{SG=s;CD=c;result()}}
  document.fonts&&document.fonts.ready.then(()=>{{if(CD)draw()}});
}});
}})();
</script>
</body>
</html>
'''
open('signos/index.html', 'w', encoding='utf-8').write(html)
print(len(html))
