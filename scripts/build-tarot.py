# Gera tarot/index.html: "Pergunte às cartas" (3 cartas: o momento, o que pede atenção, o conselho)
import re, json
src = open('estilo/index.html', encoding='utf-8').read()
css = re.search(r'(@font-face[\s\S]*?\[hidden\]\{display:none!important\})', src).group(1)
headtail = re.search(r'(<link rel="stylesheet" href="/maison.css[^\n]*\n<script>\(function\(\)\{var H[^\n]*</script>)', src).group(1)
foot = re.search(r'(<footer>[^\n]*</footer>)', src).group(1)

I = {  # ícones em traço
 "louco": '<path d="M50 14 a10 10 0 1 1 0.1 0"/><path d="M50 34 V62 M50 44 L32 56 M50 44 L70 34 M50 62 L36 86 M50 62 L64 86"/><path d="M70 34 l10-12"/>',
 "mago": '<path d="M30 30 c10-14 30-14 40 0 c-10 14-30 14-40 0 Z"/><path d="M50 50 V88 M38 88 H62"/><circle cx="50" cy="30" r="5"/>',
 "imperatriz": '<path d="M18 70 L24 34 L38 52 L50 26 L62 52 L76 34 L82 70 Z"/><path d="M18 78 H82"/>',
 "imperador": '<rect x="28" y="40" width="44" height="44"/><path d="M28 40 L50 18 L72 40"/><path d="M42 84 V62 H58 V84"/>',
 "enamorados": '<path d="M50 84 C20 62 14 44 26 32 C36 22 48 28 50 38 C52 28 64 22 74 32 C86 44 80 62 50 84 Z"/>',
 "carro": '<path d="M16 66 H84 L76 46 H24 Z"/><circle cx="30" cy="72" r="8"/><circle cx="70" cy="72" r="8"/><path d="M40 46 L46 32 H62 L66 46"/>',
 "forca": '<path d="M24 50 C24 22 76 22 76 50 C76 78 24 78 24 50 Z"/><path d="M14 50 C30 36 70 64 86 50"/>',
 "eremita": '<path d="M50 14 L62 34 H38 Z"/><rect x="40" y="34" width="20" height="26"/><path d="M50 60 V88"/><path d="M44 46 h12"/>',
 "roda": '<circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="8"/><path d="M50 16V84M16 50H84M26 26L74 74M74 26L26 74"/>',
 "estrela": '<path d="M50 12 L59 40 L88 40 L64 57 L73 86 L50 68 L27 86 L36 57 L12 40 L41 40 Z"/>',
 "lua": '<path d="M62 14 A36 36 0 1 0 86 62 A28 28 0 1 1 62 14 Z"/>',
 "sol": '<circle cx="50" cy="50" r="18"/><path d="M50 10V22M50 78V90M10 50H22M78 50H90M22 22L30 30M70 70L78 78M78 22L70 30M30 70L22 78"/>',
}
CARDS = [
 ("louco","0","O Louco","Novo começo","Há quanto tempo não faz algo pela primeira vez?","O Louco pede coragem para dar o primeiro passo, mesmo sem saber o caminho todo. Largue o que já não lhe serve e abra espaço para o novo. O que parece um risco pode ser a melhor história da sua vida.",["pelo-rosa","shein-slingback-tricolor","versace-casaco"]),
 ("mago","I","O Mago","Poder pessoal","Já reparou em tudo o que consegue fazer com o que já tem?","O Mago lembra que as ferramentas estão todas nas suas mãos. Não espere pelo momento perfeito: comece com o que tem, onde está. A sua palavra e a sua presença têm mais força do que imagina.",["gucci-gframe","guess-bolsa-aba","zara-gabardina"]),
 ("imperatriz","III","A Imperatriz","Abundância","Quando foi a última vez que se colocou em primeiro lugar?","A Imperatriz fala de cuidado, beleza e prosperidade. É tempo de nutrir os seus projetos e de se tratar com o mesmo carinho que dá aos outros. O que semear agora vai florescer.",["pelo-camel","valentino-mala-tachas","natura-vestido-floral"]),
 ("imperador","IV","O Imperador","Estrutura","As suas bases estão firmes ou anda a construir sobre areia?","O Imperador pede ordem, foco e decisão. Organize a rotina, defina limites e assuma o comando da sua vida. A disciplina de hoje é a liberdade de amanhã.",["guess-casaco-1","prada-oculos-pr-c05s","moschino-coturnos-bordo"]),
 ("enamorados","VI","Os Enamorados","Escolhas","Está a escolher com o coração ou com medo?","Os Enamorados trazem uma escolha importante. Ouça o que sente de verdade e escolha o que está de acordo com quem é. Quando a decisão vem do coração, o caminho aparece.",["vestido-vermelho-longo","zara-slingback-perolas","shein-blusa-rosa"]),
 ("carro","VII","O Carro","Avanço","O que a está a impedir de seguir em frente?","O Carro anuncia movimento e vitória. Pegue nas rédeas, alinhe o que pensa com o que faz e avance sem olhar para trás. A estrada está aberta para si.",["guess-biker","nike-mind-002","seaside-botas-verniz"]),
 ("forca","VIII","A Força","Coragem serena","Tem sido gentil consigo nos dias difíceis?","A Força não é gritar mais alto: é ter calma quando tudo à volta treme. A sua delicadeza é a sua maior força. Respire, confie e siga com doçura e firmeza.",["guess-casaco-2","body-leopardo","guess-bolsa-preta"]),
 ("eremita","IX","O Eremita","Pausa","Quando foi a última vez que ficou em silêncio consigo?","O Eremita pede uma pausa para olhar para dentro. Nem todas as respostas estão lá fora: algumas só aparecem no silêncio. Tire um tempo só seu e a luz vai mostrar o caminho.",["rl-camisola-azul","zara-botas-camurca","pepe-parka"]),
 ("roda","X","A Roda da Fortuna","Mudança","Está pronta para deixar a vida surpreendê-la?","A Roda gira e traz viragens a seu favor. O que parecia parado começa a mexer-se. Esteja atenta às oportunidades e diga sim ao inesperado.",["salsa-dupla-face","ch-espadrilles-tartan","zara-casaco-vermelho"]),
 ("estrela","XVII","A Estrela","Esperança","Ainda acredita nos sonhos que guardou na gaveta?","A Estrela traz esperança e renovação depois de uma fase difícil. É hora de voltar a sonhar e de mostrar o seu brilho sem pedir licença. O universo está a conspirar a seu favor.",["shein-body-dourado","vestido-lantejoulas-nude","golden-goose-superstar"]),
 ("lua","XVIII","A Lua","Intuição","O que é que a sua intuição já lhe disse e ainda não ouviu?","A Lua fala do que está escondido e do que se sente sem explicar. Nem tudo está claro agora, e está tudo bem. Confie no que sente e deixe que o tempo revele o resto.",["zara-bomber-organza","shein-sapatos-lantejoulas","pullbear-pantalona-lantejoulas"]),
 ("sol","XIX","O Sol","Alegria","O que a faz sorrir sem esforço?","O Sol traz luz, clareza e alegria. É um bom momento para celebrar, mostrar-se e partilhar o que tem de melhor. Deixe-se ver: o seu brilho aquece quem está à volta.",["vestido-rio","kimono-dourado-ibiza","asics-noosa"]),
]
import importlib.util, os
_sp = importlib.util.spec_from_file_location("oi", os.path.join(os.path.dirname(os.path.abspath(__file__)), "oraculo_i18n.py")); oi = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(oi)

ADV = {
 "pt":{"and":" e ","m":"As três cartas respondem juntas. Em baixo, o que cada uma lhe diz.","c":{"louco":"arrisque o primeiro passo","mago":"use o que já tem nas mãos","imperatriz":"cuide de si","imperador":"defina os seus limites","enamorados":"escolha com o coração","carro":"avance com decisão","forca":"mantenha a calma","eremita":"reserve um tempo para si","roda":"aceite a mudança que está a chegar","estrela":"acredite que vem coisa boa","lua":"confie no que sente","sol":"deixe-se brilhar"}},
 "br":{"and":" e ","m":"As três cartas respondem juntas. Abaixo, o que cada uma diz para você.","c":{"louco":"arrisque o primeiro passo","mago":"use o que já tem nas mãos","imperatriz":"cuide de você","imperador":"defina os seus limites","enamorados":"escolha com o coração","carro":"avance com decisão","forca":"mantenha a calma","eremita":"reserve um tempo para você","roda":"aceite a mudança que está chegando","estrela":"acredite que vem coisa boa","lua":"confie no que sente","sol":"deixe-se brilhar"}},
 "en":{"and":" and ","m":"The three cards answer together. Below, what each one tells you.","c":{"louco":"take the first step","mago":"use what you already have","imperatriz":"look after yourself","imperador":"set your limits","enamorados":"choose with your heart","carro":"move forward decisively","forca":"stay calm","eremita":"take some time for yourself","roda":"welcome the change that's coming","estrela":"trust that good things are coming","lua":"trust what you feel","sol":"let yourself shine"}},
 "es":{"and":" y ","m":"Las tres cartas responden juntas. Abajo, lo que te dice cada una.","c":{"louco":"da el primer paso","mago":"usa lo que ya tienes en las manos","imperatriz":"cuídate","imperador":"pon tus límites","enamorados":"elige con el corazón","carro":"avanza con decisión","forca":"mantén la calma","eremita":"reserva un tiempo para ti","roda":"acepta el cambio que llega","estrela":"cree que viene algo bueno","lua":"confía en lo que sientes","sol":"déjate brillar"}},
 "fr":{"and":" et ","m":"Les trois cartes répondent ensemble. Ci-dessous, ce que chacune vous dit.","c":{"louco":"osez le premier pas","mago":"utilisez ce que vous avez déjà en main","imperatriz":"prenez soin de vous","imperador":"posez vos limites","enamorados":"choisissez avec le cœur","carro":"avancez avec détermination","forca":"gardez votre calme","eremita":"prenez du temps pour vous","roda":"accueillez le changement qui arrive","estrela":"croyez que du bon arrive","lua":"fiez-vous à ce que vous ressentez","sol":"laissez-vous briller"}},
 "de":{"and":" und ","m":"Die drei Karten antworten gemeinsam. Unten steht, was dir jede einzelne sagt.","c":{"louco":"wag den ersten Schritt","mago":"nutze, was du schon hast","imperatriz":"kümmere dich um dich","imperador":"setz deine Grenzen","enamorados":"wähle mit dem Herzen","carro":"geh entschlossen voran","forca":"bleib ruhig","eremita":"nimm dir Zeit für dich","roda":"nimm die kommende Veränderung an","estrela":"glaub an das Gute","lua":"vertrau deinem Gefühl","sol":"lass dich strahlen"}},
 "it":{"and":" e ","m":"Le tre carte rispondono insieme. Qui sotto, cosa ti dice ciascuna.","c":{"louco":"fai il primo passo","mago":"usa ciò che hai già in mano","imperatriz":"prenditi cura di te","imperador":"metti i tuoi limiti","enamorados":"scegli con il cuore","carro":"vai avanti con decisione","forca":"mantieni la calma","eremita":"prenditi del tempo per te","roda":"accogli il cambiamento che arriva","estrela":"credi che arriverà qualcosa di bello","lua":"fidati di ciò che senti","sol":"lasciati brillare"}},
}
L = dict(pt={"cards": {c[0]: [c[2], c[3], c[4], c[5]] for c in CARDS}, "ui": oi.PT_UI_TAROT}, **oi.TAROT)
MB = {"pt":"Fazer o meu mapa astral →","br":"Fazer meu mapa astral →","en":"Get my birth chart →","es":"Hacer mi carta astral →","fr":"Faire mon thème astral →","de":"Mein Horoskop erstellen →","it":"Fai il mio tema natale →"}
for _k in L: L[_k]["ui"] = dict(L[_k]["ui"], mapabtn=MB[_k])
LANGSEL = "".join(f'<option value="{k}">{v}</option>' for k, v in oi.LANGS)
C = {c[0]: {"num": c[1], "n": c[2], "k": c[3], "q": c[4], "m": c[5], "p": c[6], "svg": '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3">' + I[c[0]] + '</svg>'} for c in CARDS}

EXTRA = r'''
.form{display:grid;gap:14px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px;margin-top:6px}
.form label{display:grid;gap:6px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:600;color:var(--muted)}
.form textarea{font:400 16px "DM Sans",sans-serif;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);min-height:90px;resize:vertical}
.priv{font-size:12.5px;color:var(--muted);margin:0}
.fan{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin:22px 0 8px;perspective:1200px}
.card{width:clamp(70px,21vw,120px);aspect-ratio:7/12;position:relative;cursor:pointer;border:0;padding:0;background:none;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.2,.7,.2,1),opacity .4s}
.card:hover{translate:0 -6px}
.card .f,.card .b{position:absolute;inset:0;border-radius:10px;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 14px 24px -14px rgba(28,21,23,.7)}
.card .b{background:#5A0F24;border:2px solid #C9A45C;display:grid;place-items:center;background-image:radial-gradient(circle at 50% 50%,rgba(201,164,92,.22) 0 22%,transparent 23%),repeating-linear-gradient(45deg,rgba(201,164,92,.12) 0 2px,transparent 2px 12px)}
.card .b span{font-family:"Bodoni Moda",serif;font-style:italic;color:#E9CF94;font-size:clamp(16px,4.5vw,26px)}
.card .f{transform:rotateY(180deg);background:#FBF6EC;border:2px solid #C9A45C;display:grid;grid-template-rows:auto 1fr auto;justify-items:center;padding:8px 4px;color:#5A0F24}
.card .f i{font-style:normal;font-family:"Bodoni Moda",serif;font-size:12px;letter-spacing:.1em}
.card .f svg{width:70%;align-self:center}
.card .f em{font-family:"Bodoni Moda",serif;font-size:clamp(10px,2.8vw,14px);text-align:center;line-height:1.1}
.card.up{transform:rotateY(180deg)}
.card.gone{opacity:0;pointer-events:none;transform:scale(.8)}
.hint{text-align:center;color:var(--muted);font-size:14px;margin:6px 0 0}
.spread{display:grid;gap:16px;margin:18px 0}
.rd{display:grid;grid-template-columns:96px 1fr;gap:14px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px}
.rd .card{width:96px;cursor:default}.rd .card:hover{translate:none}
.rd .k{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--rose);font-weight:600}
.rd h3{font-family:"Bodoni Moda",serif;font-weight:400;font-size:22px;margin:4px 0 6px}
.rd .q{font-style:italic;margin:0 0 6px}
.rd p{margin:0;font-size:15px}
.ans{background:#1C1517;color:#F6E9D2;border-radius:16px;padding:18px 18px 16px;margin:0 0 14px}
.ans .k{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#D9B76A;font-weight:600}
.ans .aq{font-style:italic;margin:6px 0 10px;color:#d8cdc6}
.ans .av{font-family:"Bodoni Moda",serif;font-size:30px;line-height:1.15;margin:2px 0 6px;color:#fff}
.ans .av.lg{font-size:21px;line-height:1.35;font-style:italic}
.ans p{margin:0;font-size:15px;color:#e9dccd}
.ans .al{margin-top:8px;font-size:13px;color:#cbb9a6}
html.maison .ans .av{color:#fff!important}
.fun{font-size:12px;color:var(--muted);margin-top:14px}
.res-card.st{aspect-ratio:9/16;max-width:360px}

.pcs{display:grid;grid-template-columns:repeat(2,1fr);gap:22px 16px;margin-top:16px}
@media(min-width:620px){.pcs{grid-template-columns:repeat(4,1fr)}}
.pcs a{display:block;background:#FFFDF8;padding:10px 10px 14px;box-shadow:0 16px 28px -16px rgba(28,21,23,.55),0 1px 3px rgba(28,21,23,.15);text-decoration:none;color:var(--ink);transition:transform .2s;position:relative}
.pcs a:nth-child(4n+1){transform:rotate(-3deg)}.pcs a:nth-child(4n+2){transform:rotate(2.5deg) translateY(6px)}.pcs a:nth-child(4n+3){transform:rotate(2deg)}.pcs a:nth-child(4n){transform:rotate(-2deg) translateY(6px)}
.pcs a:hover{transform:rotate(0) scale(1.03);z-index:2}
.pcs a::before{content:"";position:absolute;top:-9px;left:50%;width:70px;height:20px;margin-left:-35px;background:rgba(214,190,150,.6);transform:rotate(-3deg)}
.pcs img{width:100%;aspect-ratio:4/5;object-fit:cover;display:block;border-radius:0;background:#eee}
.pcs small{display:block;margin-top:10px;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);text-align:center}
.pcs .nm{display:block;font-family:"Bodoni Moda",serif;font-style:italic;font-size:15px;line-height:1.2;text-align:center;margin-top:2px}
.pcs b{display:block;text-align:center;font-size:14px;margin-top:4px;color:var(--rose)}
/*POL_DONE*/
.top a{white-space:nowrap}.top .lg,html.maison .top .lg{background:transparent!important;color:inherit!important;border:1px solid currentColor!important;opacity:.85;border-radius:999px!important;padding:5px 8px!important;font:600 12px "DM Sans",sans-serif!important;letter-spacing:.06em;margin-left:6px;width:auto!important}.top .lg option{color:#111}
'''

html = rf'''<!DOCTYPE html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Pergunte às cartas · O tarô da Madame Bendita</title>
<meta name="description" content="Faça uma pergunta, tire três cartas do tarô da Madame Bendita e receba a sua mensagem, com a peça do closet para vestir essa energia.">
<meta property="og:title" content="Pergunte às cartas · O tarô da Madame Bendita">
<meta property="og:description" content="Faça uma pergunta, tire três cartas e receba a sua mensagem.">
<meta property="og:image" content="https://benditocloset.pt/estilo/og.jpg">
<meta name="theme-color" content="#1C1517">
<link rel="icon" href="/favicon.ico">
<link rel="canonical" href="https://benditocloset.pt/tarot/">
<style>
{css}
{EXTRA}
</style>
{headtail}
</head>
<body>
<div class="top"><a href="/">← <b>BENDITO</b> CLOSET</a><a class="sp" href="/signos/" data-t="nav">Leitura astral</a><select class="lg" id="lg" aria-label="Idioma · Language">{LANGSEL}</select></div>
<main>
  <section id="intro">
    <div class="eyebrow" data-t="eyebrow">Jogo · Novo</div>
    <h1><span data-t="h1a">Pergunte às</span> <em data-t="h1b">cartas</em></h1>
    <p class="lead" data-t="lead"></p>
    <form class="form" id="fm">
      <label><span data-t="qlabel">A sua pergunta</span><textarea id="fq" maxlength="200" data-tp="qph"></textarea></label>
      <button class="btn rose" type="submit" data-t="shuffle">Baralhar as cartas →</button>
      <p class="priv" data-t="priv"></p>
    </form>
    <p class="fun" data-t="fun"></p>
  </section>
  <section id="draw" hidden>
    <div class="eyebrow" id="qshow"></div>
    <h2><span data-t="choose_a">Escolha</span> <em data-t="choose_b">três cartas.</em></h2>
    <div class="fan" id="fan"></div>
    <p class="hint" id="hint"></p>
  </section>
  <section id="res" hidden>
    <div class="eyebrow" data-t="spread">A sua tiragem</div>
    <h1 id="rname"></h1>
    <div class="ans" id="ans" hidden></div>
    <div class="spread" id="spread"></div>
    <canvas class="res-card st" id="cv" width="1080" height="1920" data-ta="aria"></canvas>
    <div class="acts">
      <button class="btn dark" type="button" id="save" data-t="save"></button>
      <button class="btn" type="button" id="share" data-t="share"></button>
      <button class="btn" type="button" id="again" data-t="again"></button>
      <a class="btn rose" href="/signos/" data-t="mapabtn"></a>
    </div>
    <div class="lbl" data-t="wear">Para vestir esta energia</div>
    <div class="pcs" id="pcs"></div>
    <p class="fun" data-t="fun"></p>
  </section>
</main>
{foot}
<div class="toast" id="toast" role="status"></div>
<script src="/cookies.js" defer></script><script src="/lg.js" defer></script>
<script src="/som.js?v=8" defer></script>
<script>
(function(){{
const $=s=>document.querySelector(s);
const qs=new URLSearchParams(location.search);
const C={json.dumps(C, ensure_ascii=False)},ADV={json.dumps(ADV, ensure_ascii=False)},L={json.dumps(L, ensure_ascii=False)},LOC={json.dumps(oi.LOCALE)};
const LG=Object.keys(L);
let LANG=(()=>{{try{{const q=qs.get("lang");if(LG.includes(q)){{localStorage.setItem("bc-or-lang",q);return q}}const o=localStorage.getItem("bc-or-lang");if(LG.includes(o))return o;const nav=(navigator.languages||[navigator.language||"pt"]).map(String);const br=nav.some(l=>/^pt-br/i.test(l));const sv=localStorage.getItem("bc-lang");if(sv==="pt")return br?"br":"pt";if(LG.includes(sv))return sv;if(br)return "br";const h=nav.map(l=>l.slice(0,2).toLowerCase()).find(l=>LG.includes(l));return h||"en"}}catch(e){{return "pt"}}}})();
const U=L[LANG].ui,F=(t,o)=>t.replace(/\{{(\w+)\}}/g,(m,k)=>o[k]!==undefined?o[k]:m);
Object.keys(C).forEach(k=>{{const a=L[LANG].cards[k];C[k].n=a[0];C[k].k=a[1];C[k].q=a[2];C[k].m=a[3]}});
document.documentElement.lang=LOC[LANG];document.title=U.title;
document.querySelectorAll("[data-t]").forEach(e=>e.textContent=U[e.dataset.t]);
document.querySelectorAll("[data-tp]").forEach(e=>e.placeholder=U[e.dataset.tp]);
document.querySelectorAll("[data-ta]").forEach(e=>e.setAttribute("aria-label",U[e.dataset.ta]));
{{const sel=$("#lg");sel.value=LANG;sel.addEventListener("change",()=>{{const v=sel.value;try{{localStorage.setItem("bc-or-lang",v);if(v!=="br")localStorage.setItem("bc-lang",v);else localStorage.setItem("bc-lang","pt")}}catch(e){{}}const u=new URL(location.href);u.searchParams.delete("lang");location.replace(u.toString())}})}}
const CK=Object.keys(C),POS=U.pos;
const Y={{louco:1,mago:1,imperatriz:1,imperador:0,enamorados:0,carro:1,forca:0,eremita:-1,roda:1,estrela:1,lua:-1,sol:1}};let Q="";
const SORTE=/euro ?milh|euromill|lotaria|loteria|lotería|loterie|lotteri|lotto|totoloto|raspadinha|mega.?sena|aposta|apuesta|scommess|wette|gamble|gambling|betting|casino|cassino|bingo|sorteio|sorteo|jackpot|jogar|jogo|pr[eé]mio|premio|prize|win the|ganhar? na|ganar la|gagner au|vincere al|gewinnen/i;
const ABERTA=/^[¿¡"«“'\s]*(?:(?:eu )?(?:quero|queria|gostaria de) saber,?\s*|i(?:'d like| want) to know,?\s*|quiero saber,?\s*|je veux savoir,?\s*|ich möchte wissen,?\s*|voglio sapere,?\s*)?[¿]?(?:qu['’]|(?:o ?que|qu[eé]|quoi|como|cómo|comment|quando|cuándo|quand|onde|dónde|où|aonde|para onde|pra onde|quem|quién|qui|qual|quais|cuál|cuáles|quel|quelle|quels|quelles|por ?qu[eê]|porqu[eê]|pourquoi|quanto|quantos|quantas|cuánto|combien|what|how|when|where|who|which|why|tell me|diga|me diga|diz|was|wie|wann|wo|wer|welche[rsnm]?|warum|wieso|cosa|che|come|dove|chi|quale|quali|perché)(?=[\s,?!.:\-]|$))/i;
function esc(t){{return t.replace(/[&<>"]/g,ch=>({{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}})[ch])}}
function answer(){{const a=$("#ans");if(!Q){{a.hidden=true;return}}const s=PICK.reduce((t,k)=>t+(Y[k]||0),0);let v,m,l="";
  const A=ADV[LANG]||ADV.pt;
  if(SORTE.test(Q)){{v=U.vlot;m=U.mlot;l=U.llot}}
  else if(ABERTA.test(Q.trim())){{const ps=PICK.map(k=>A.c[k]);const t=ps.slice(0,-1).join(", ")+A.and+ps[ps.length-1]+".";v=t.charAt(0).toUpperCase()+t.slice(1);m=A.m}}
  else if(s>=2){{v=U.v2;m=U.m2}}
  else if(s===1){{v=U.v1;m=U.m1}}
  else if(s===0){{v=U.v0;m=U.m0}}
  else{{v=U.vn;m=U.mn}}
  a.innerHTML=`<div class="k">${{U.ansq}}</div><p class="aq">«${{esc(Q)}}»</p><div class="k">${{U.ansr}}</div><div class="av${{v.length>40?" lg":""}}">${{v}}</div><p>${{m}}</p>${{l?`<p class="al">${{l}}</p>`:""}}`;a.hidden=false}}
let P={{}},PICK=[],DECK=[];
const fmt=v=>(Math.round(v*100)/100).toLocaleString(LOC[LANG],{{minimumFractionDigits:v%1?2:0}})+" €";
function toast(m){{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("on"),3200)}}
function shuffle(a){{a=a.slice();for(let i=a.length-1;i>0;i--){{const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}}return a}}
const IMG={{}},READY=new Set();
function img(src){{if(IMG[src])return IMG[src];const i=new Image();IMG[src]=i;i.src=src.startsWith("data:")?src:"/"+src;return i}}
function ready(src){{const i=img(src);if(READY.has(src))return Promise.resolve();const p=i.decode?i.decode():new Promise((r,j)=>{{if(i.complete&&i.naturalWidth)r();else{{i.onload=r;i.onerror=j}}}});return p.then(()=>READY.add(src)).catch(()=>{{}})}}
function show(id){{["intro","draw","res"].forEach(x=>$("#"+x).hidden=x!==id);scrollTo({{top:0}})}}
const face=(c,up)=>`<div class="b"><span>DB</span></div><div class="f"><i>${{C[c].num}}</i>${{C[c].svg}}<em>${{C[c].n}}</em></div>`;

$("#fm").addEventListener("submit",e=>{{e.preventDefault();const q=$("#fq").value.trim();Q=q;$("#qshow").textContent=q?"«"+q+"»":U.yourq;
  PICK=[];DECK=shuffle(CK);$("#fan").innerHTML=DECK.map(c=>`<button type="button" class="card" data-c="${{c}}" aria-label="${{U.flipped}}">${{face(c)}}</button>`).join("");
  $("#hint").textContent=F(U.leftn,{{n:3}});show("draw")}});
$("#fan").addEventListener("click",e=>{{const b=e.target.closest(".card");if(!b||PICK.length>=3||b.classList.contains("up"))return;
  PICK.push(b.dataset.c);b.classList.add("up");try{{window.bcSom&&bcSom.chime()}}catch(e){{}}const f=3-PICK.length;$("#hint").textContent=f?(f>1?F(U.leftn,{{n:f}}):U.left1):U.spoke;
  if(!f){{document.querySelectorAll("#fan .card:not(.up)").forEach(x=>x.classList.add("gone"));setTimeout(()=>{{history.replaceState(null,"","?t="+PICK.join("."));result();try{{window.bcSom&&bcSom.sparkle()}}catch(e){{}};try{{window.bcEv&&bcEv("tarot")}}catch(x){{}}}},1600)}}}});
$("#again").addEventListener("click",()=>{{history.replaceState(null,"",location.pathname);$("#fq").value="";Q="";show("intro")}});

function lucky(){{const out=[];PICK.forEach(c=>{{const id=C[c].p.find(x=>P[x]&&!out.includes(x));if(id)out.push(id)}});return out}}
function result(){{
  {{const lc=w=>LANG==="de"?w:w.toLowerCase();$("#rname").innerHTML=`${{C[PICK[0]].k}}, ${{lc(C[PICK[1]].k)}} <em>${{U.and}} ${{lc(C[PICK[2]].k)}}</em>`}}
  answer();$("#spread").innerHTML=PICK.map((c,i)=>`<div class="rd"><div class="card up">${{face(c)}}</div><div><div class="k">${{F(U.cardn,{{n:i+1,p:POS[i]}})}}</div><h3>${{C[c].n}}</h3><p class="q">${{C[c].q}}</p><p>${{C[c].m}}</p></div></div>`).join("");
  const ids=lucky();
  $("#pcs").innerHTML=ids.map(id=>{{const p=P[id];return `<a href="/?peca=${{id}}&utm_source=tarot"><img src="/${{p.foto}}" alt="${{(p.marca+" "+p.nome).replace(/"/g,"")}}" loading="lazy"><small>${{p.marca}}</small><span class="nm">${{p.nome.replace(/ · nel[ae]$/,"")}}</span><b>${{fmt(p.preco)}}</b></a>`}}).join("");
  show("res");try{{const sc=PICK.reduce((t,k)=>t+(Y[k]||0),0);window.bcSom&&bcSom.musica(sc>=2?"dance":sc===1?"pop":sc===0?"dream":"mystic",$("#ans"),PICK.join("."))}}catch(e){{}}draw();Promise.all(ids.map(id=>ready(P[id].foto))).then(()=>requestAnimationFrame(draw))}}

function spaced(c,t,x,y,sp){{let w=0;for(const ch of t)w+=c.measureText(ch).width+sp;w-=sp;let sx=x-w/2;c.textAlign="left";for(const ch of t){{c.fillText(ch,sx,y);sx+=c.measureText(ch).width+sp}}}}
function cover(c,i,x,y,w,h){{const r=Math.max(w/i.naturalWidth,h/i.naturalHeight),iw=i.naturalWidth*r,ih=i.naturalHeight*r;c.drawImage(i,x+(w-iw)/2,y+(h-ih)*0.25,iw,ih)}}
function svgImg(c){{const s=C[c].svg.replace('stroke="currentColor"','stroke="#5A0F24"').replace("<svg ",'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" ');return img("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s))}}
function draw(){{if(PICK.length<3)return;const c=$("#cv").getContext("2d"),G="#D9B76A";
  const g=c.createLinearGradient(0,0,0,1920);g.addColorStop(0,"#2A0710");g.addColorStop(1,"#5A0F24");c.fillStyle=g;c.fillRect(0,0,1080,1920);
  c.fillStyle="rgba(217,183,106,.55)";for(let k=0;k<70;k++){{const x=(k*397)%1080,y=(k*613)%1920,r=k%5?1.6:3;c.beginPath();c.arc(x,y,r,0,7);c.fill()}}
  c.strokeStyle=G;c.lineWidth=3;c.strokeRect(40,40,1000,1840);c.lineWidth=1;c.strokeRect(54,54,972,1812);
  c.fillStyle=G;c.font='400 34px "Bodoni Moda", serif';spaced(c,"BENDITO CLOSET",540,130,14);
  c.font='600 28px "DM Sans", sans-serif';spaced(c,U.cvbrand,540,190,8);
  c.textAlign="center";c.fillStyle="#F6E9D2";c.font='italic 400 96px "Bodoni Moda", serif';c.fillText(U.cvtitle,540,330);
  let pend=false;
  PICK.forEach((k,n)=>{{const x=130+n*290,y=430,w=240,h=410;c.save();c.translate(x+w/2,y+h/2);c.rotate((n-1)*4*Math.PI/180);
    c.shadowColor="rgba(0,0,0,.5)";c.shadowBlur=30;c.shadowOffsetY=14;c.fillStyle="#FBF6EC";c.fillRect(-w/2,-h/2,w,h);c.shadowColor="transparent";
    c.strokeStyle="#C9A45C";c.lineWidth=4;c.strokeRect(-w/2+10,-h/2+10,w-20,h-20);
    c.fillStyle="#5A0F24";c.font='400 30px "Bodoni Moda", serif';c.textAlign="center";c.fillText(C[k].num,0,-h/2+60);
    const si=svgImg(k);if(si.complete&&si.naturalWidth)c.drawImage(si,-80,-90,160,160);else{{pend=true;si.onload=()=>requestAnimationFrame(draw)}}
    c.font='400 30px "Bodoni Moda", serif';const nm=C[k].n;if(c.measureText(nm).width>w-30){{const p=nm.split(" ");const m=Math.ceil(p.length/2);c.fillText(p.slice(0,m).join(" "),0,h/2-70);c.fillText(p.slice(m).join(" "),0,h/2-34)}}else c.fillText(nm,0,h/2-46);
    c.restore();
    c.fillStyle=G;c.font='600 22px "DM Sans", sans-serif';{{let f=22;c.font=`600 ${{f}}px "DM Sans", sans-serif`;let t=POS[n].toUpperCase();while(c.measureText(t).width+3*t.length>280&&f>14){{f--;c.font=`600 ${{f}}px "DM Sans", sans-serif`}}spaced(c,t,x+w/2,y+h+80,f>18?3:1)}}c.textAlign="center"}});
  c.fillStyle="#F6E9D2";{{const kw=PICK.map(k=>C[k].k).join(" · ");let fs=64;c.font=`italic 400 ${{fs}}px "Bodoni Moda", serif`;while(c.measureText(kw).width>900&&fs>46){{fs-=2;c.font=`italic 400 ${{fs}}px "Bodoni Moda", serif`}}if(c.measureText(kw).width<=900)c.fillText(kw,540,1080);else{{const a=PICK.map(k=>C[k].k);c.fillText(a[0]+" · "+a[1],540,1050);c.fillText(a[2],540,1050+fs*1.1)}}}}
  const ids=lucky();const L=[[150,1170,230,300,-4],[425,1150,230,300,1],[700,1175,230,300,4]];
  ids.slice(0,3).forEach((id,n)=>{{const p=P[id],i=img(p.foto),[x,y,w,h,r]=L[n];c.save();c.translate(x+w/2,y+h/2);c.rotate(r*Math.PI/180);
    c.shadowColor="rgba(0,0,0,.5)";c.shadowBlur=24;c.shadowOffsetY=10;c.fillStyle="#FBF6EC";c.fillRect(-w/2-10,-h/2-10,w+20,h+64);c.shadowColor="transparent";
    if(READY.has(p.foto)&&i.naturalWidth){{c.save();c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();cover(c,i,-w/2,-h/2,w,h);c.restore()}}else{{c.fillStyle="#ddd";c.fillRect(-w/2,-h/2,w,h)}}
    c.fillStyle="#5A0F24";c.font='600 18px "DM Sans", sans-serif';c.textAlign="center";let lab=(p.marca||"").toUpperCase();while(c.measureText(lab).width>w-8&&lab.length>4)lab=lab.slice(0,-2)+"…";c.fillText(lab,0,h/2+36);c.restore()}});
  c.fillStyle=G;c.textAlign="center";c.font='500 34px "DM Sans", sans-serif';c.fillText(U.cvcta,540,1780)}}
async function blob(){{return new Promise(r=>$("#cv").toBlob(r,"image/png"))}}
$("#save").addEventListener("click",async()=>{{await Promise.all(lucky().map(id=>ready(P[id].foto)));draw();const b=await blob();const f=new File([b],U.file,{{type:"image/png"}});
  if(navigator.canShare&&navigator.canShare({{files:[f]}})){{try{{await navigator.share({{files:[f]}});toast(U.saved);return}}catch(e){{if(e.name==="AbortError")return}}}}
  const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(U.saved)}});
$("#share").addEventListener("click",async()=>{{const u="https://benditocloset.pt/tarot/",txt=F(U.sharetxt,{{c:PICK.map(k=>C[k].n).join(", ")}});
  if(navigator.share){{try{{await navigator.share({{text:txt,url:u}});return}}catch(e){{if(e.name==="AbortError")return}}}}
  try{{await navigator.clipboard.writeText(txt+" "+u);toast(U.copied)}}catch(e){{}}}});

fetch("/",{{cache:"no-cache"}}).then(r=>r.text()).then(h=>{{
  const m=h.match(/const PECAS = (\[[\s\S]*?\n\]);/);const all=m?Function('"use strict";return '+m[1])():[];
  all.filter(p=>p.status==="disponivel"&&!p.mesma&&(p.foto||(p.fotos&&p.fotos[0]))).forEach(p=>P[p.id]={{id:p.id,marca:p.marca,nome:p.nome,preco:p.preco,foto:(p.foto||p.fotos[0]).replace(/^\//,"")}});
  const t=(qs.get("t")||"").split(".").filter(k=>C[k]);if(t.length===3){{PICK=t;result()}}
  document.fonts&&document.fonts.ready.then(()=>{{if(PICK.length===3)draw()}});
}});
}})();
</script>
</body>
</html>
'''
import os
os.makedirs('tarot', exist_ok=True)
open('tarot/index.html', 'w', encoding='utf-8').write(html)
print(len(html))
