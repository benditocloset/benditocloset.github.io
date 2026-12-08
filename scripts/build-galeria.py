# Gera galeria/index.html: "Bendita Galeria", obras digitais do jogo do mood de arte, à venda em ficheiro para imprimir.
import re, json, os, importlib.util
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
src = open('estilo/index.html', encoding='utf-8').read()
css = re.search(r'(@font-face[\s\S]*?\[hidden\]\{display:none!important\})', src).group(1)
headtail = re.search(r'(<link rel="stylesheet" href="/maison.css[^\n]*\n<script>\(function\(\)\{var H[^\n]*</script>)', src).group(1)
foot = re.search(r'(<footer>[^\n]*</footer>)', src).group(1)
_sp = importlib.util.spec_from_file_location("oi", "scripts/oraculo_i18n.py"); oi = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(oi)
_sp2 = importlib.util.spec_from_file_location("ai", "scripts/arte_i18n.py"); ai = importlib.util.module_from_spec(_sp2); _sp2.loader.exec_module(ai)
LANGSEL = "".join(f'<option value="{k}">{v}</option>' for k, v in oi.LANGS)
arte_src = open('scripts/build-arte.py', encoding='utf-8').read()
ART = arte_src[arte_src.index('function rng'):arte_src.index('function draw()')]
LANGLINE = re.search(r'\nlet LANG=.*\n', arte_src).group(0).strip()
EXTRA_ARTE = re.search(r"EXTRA = r'''([\s\S]*?)'''", arte_src).group(1)

# 4 obras por estilo, sempre as mesmas (a pessoa também pode trazer a sua: ?m=&s=)
SEEDS = [[311, 1904, 2718, 5150, 6174, 7351, 8420, 9632], [512, 808, 4096, 9001, 1618, 2468, 3579, 5813], [77, 1234, 3030, 7777, 1950, 2911, 4404, 6886], [905, 2024, 6060, 8128, 1121, 3712, 5432, 7070], [4242, 1313, 2600, 9393, 1001, 3456, 5678, 8765], [1717, 3141, 6502, 8086, 1357, 2580, 4711, 9119]]
SIZES = [["A4", 9, "21 × 29,7 cm"], ["A3", 14, "29,7 × 42 cm"], ["50x70", 19, "50 × 70 cm"]]

G = {
 "pt": {"title": "Bendita Galeria · Bendito Closet", "eyebrow": "Bendito Closet · Arte", "h1a": "Bendita", "h1b": "Galeria",
  "lead": "Obras únicas, criadas pelo jogo do mood de arte, prontas a imprimir. Escolha a obra e o tamanho e receba o ficheiro em alta resolução logo depois de pagar.",
  "play": "Ainda não sabe o seu mood? Jogue aqui", "from": "desde 9 €", "no": "nº", "pick": "Escolha o tamanho", "buy": "Comprar e descarregar",
  "legal": "Ficheiro digital em PNG, entregue logo após o pagamento. Ao comprar, pede a entrega imediata e deixa de ter o direito de livre resolução de 14 dias.",
  "frame": "Como emoldurar", "frameT": "A4 cabe numa moldura de 30 × 40 cm com passe-partout. A3 fica lindo numa moldura de 40 × 50 cm, fina, dourada ou de madeira clara. 50 × 70 pede uma moldura simples, sem passe-partout, ou impressão em canvas.",
  "canvas": "Também pode imprimir em canvas ou papel fotográfico em qualquer loja de impressão: o ficheiro é seu.", "back": "← Ver todas as obras",
  "thanks": "Obrigada! A sua obra está pronta.", "dl": "Descarregar o ficheiro", "dlwait": "A preparar o ficheiro em alta resolução…", "dlhelp": "No telemóvel, se o ficheiro abrir numa página, toque sem soltar na imagem e escolha guardar.", "mail": "Enviámos também o link por e-mail.", "err": "Não foi possível abrir o pagamento. Tente de novo.", "notpaid": "Ainda não recebemos este pagamento.",
  "names": ai.T["pt"]["n"], "tags": ai.T["pt"]["tag"], "yours": "A sua obra", "mine": "Leve a sua obra para casa"},
 "br": {"title": "Bendita Galeria · Bendito Closet", "eyebrow": "Bendito Closet · Arte", "h1a": "Bendita", "h1b": "Galeria",
  "lead": "Obras únicas, criadas pelo jogo do mood de arte, prontas para imprimir. Escolha a obra e o tamanho e receba o arquivo em alta resolução assim que pagar.",
  "play": "Ainda não sabe o seu mood? Jogue aqui", "from": "a partir de 9 €", "no": "nº", "pick": "Escolha o tamanho", "buy": "Comprar e baixar",
  "legal": "Arquivo digital em PNG, entregue logo após o pagamento. Ao comprar, você pede a entrega imediata e deixa de ter o direito de arrependimento de 14 dias.",
  "frame": "Como emoldurar", "frameT": "A4 cabe numa moldura de 30 × 40 cm com passe-partout. A3 fica lindo numa moldura de 40 × 50 cm, fina, dourada ou de madeira clara. 50 × 70 pede uma moldura simples, sem passe-partout, ou impressão em canvas.",
  "canvas": "Também dá para imprimir em canvas ou papel fotográfico em qualquer gráfica: o arquivo é seu.", "back": "← Ver todas as obras",
  "thanks": "Obrigada! Sua obra está pronta.", "dl": "Baixar o arquivo", "dlwait": "Preparando o arquivo em alta resolução…", "dlhelp": "No celular, se o arquivo abrir numa página, segure o dedo na imagem e escolha salvar.", "mail": "Também mandamos o link por e-mail.", "err": "Não foi possível abrir o pagamento. Tente de novo.", "notpaid": "Ainda não recebemos esse pagamento.",
  "names": ai.T["br"]["n"], "tags": ai.T["br"]["tag"], "yours": "Sua obra", "mine": "Leve sua obra para casa"},
 "en": {"title": "Bendita Gallery · Bendito Closet", "eyebrow": "Bendito Closet · Art", "h1a": "Bendita", "h1b": "Gallery",
  "lead": "One-of-a-kind works created by the art mood game, ready to print. Pick the work and the size and get the high-resolution file right after paying.",
  "play": "Don't know your mood yet? Play here", "from": "from €9", "no": "no.", "pick": "Choose the size", "buy": "Buy and download",
  "legal": "Digital PNG file, delivered right after payment. By buying, you ask for immediate delivery and lose the 14-day right of withdrawal.",
  "frame": "How to frame it", "frameT": "A4 fits a 30 × 40 cm frame with a mount. A3 looks lovely in a slim 40 × 50 cm frame, gold or light wood. 50 × 70 calls for a simple frame with no mount, or a canvas print.",
  "canvas": "You can also print it on canvas or photo paper at any print shop: the file is yours.", "back": "← See all works",
  "thanks": "Thank you! Your artwork is ready.", "dl": "Download the file", "dlwait": "Preparing the high-resolution file…", "dlhelp": "On a phone, if the file opens in a page, press and hold the image and choose save.", "mail": "We've also emailed you the link.", "err": "We couldn't open the payment. Please try again.", "notpaid": "We haven't received this payment yet.",
  "names": ai.T["en"]["n"], "tags": ai.T["en"]["tag"], "yours": "Your artwork", "mine": "Take your artwork home"},
 "es": {"title": "Bendita Galería · Bendito Closet", "eyebrow": "Bendito Closet · Arte", "h1a": "Bendita", "h1b": "Galería",
  "lead": "Obras únicas, creadas por el juego del mood artístico, listas para imprimir. Elige la obra y el tamaño y recibe el archivo en alta resolución nada más pagar.",
  "play": "¿Aún no sabes tu mood? Juega aquí", "from": "desde 9 €", "no": "n.º", "pick": "Elige el tamaño", "buy": "Comprar y descargar",
  "legal": "Archivo digital en PNG, entregado justo después del pago. Al comprar, pides la entrega inmediata y pierdes el derecho de desistimiento de 14 días.",
  "frame": "Cómo enmarcarla", "frameT": "El A4 cabe en un marco de 30 × 40 cm con paspartú. El A3 queda precioso en un marco fino de 40 × 50 cm, dorado o de madera clara. El 50 × 70 pide un marco sencillo, sin paspartú, o impresión en lienzo.",
  "canvas": "También puedes imprimirla en lienzo o papel fotográfico en cualquier imprenta: el archivo es tuyo.", "back": "← Ver todas las obras",
  "thanks": "¡Gracias! Tu obra está lista.", "dl": "Descargar el archivo", "dlwait": "Preparando el archivo en alta resolución…", "dlhelp": "En el móvil, si el archivo se abre en una página, mantén pulsada la imagen y elige guardar.", "mail": "También te hemos enviado el enlace por e-mail.", "err": "No se pudo abrir el pago. Inténtalo de nuevo.", "notpaid": "Aún no hemos recibido este pago.",
  "names": ai.T["es"]["n"], "tags": ai.T["es"]["tag"], "yours": "Tu obra", "mine": "Llévate tu obra a casa"},
 "fr": {"title": "Bendita Galerie · Bendito Closet", "eyebrow": "Bendito Closet · Art", "h1a": "Bendita", "h1b": "Galerie",
  "lead": "Des œuvres uniques, créées par le jeu du mood artistique, prêtes à imprimer. Choisissez l'œuvre et le format et recevez le fichier haute résolution dès le paiement.",
  "play": "Vous ne connaissez pas encore votre mood ? Jouez ici", "from": "dès 9 €", "no": "n°", "pick": "Choisissez le format", "buy": "Acheter et télécharger",
  "legal": "Fichier numérique PNG, livré dès le paiement. En achetant, vous demandez la livraison immédiate et renoncez au droit de rétractation de 14 jours.",
  "frame": "Comment l'encadrer", "frameT": "L'A4 tient dans un cadre 30 × 40 cm avec passe-partout. L'A3 est superbe dans un cadre fin 40 × 50 cm, doré ou en bois clair. Le 50 × 70 demande un cadre simple, sans passe-partout, ou une impression sur toile.",
  "canvas": "Vous pouvez aussi l'imprimer sur toile ou papier photo dans n'importe quelle imprimerie : le fichier est à vous.", "back": "← Voir toutes les œuvres",
  "thanks": "Merci ! Votre œuvre est prête.", "dl": "Télécharger le fichier", "dlwait": "Préparation du fichier haute résolution…", "dlhelp": "Sur téléphone, si le fichier s'ouvre dans une page, appuyez longuement sur l'image et choisissez enregistrer.", "mail": "Nous vous avons aussi envoyé le lien par e-mail.", "err": "Impossible d'ouvrir le paiement. Réessayez.", "notpaid": "Nous n'avons pas encore reçu ce paiement.",
  "names": ai.T["fr"]["n"], "tags": ai.T["fr"]["tag"], "yours": "Votre œuvre", "mine": "Emportez votre œuvre"},
 "de": {"title": "Bendita Galerie · Bendito Closet", "eyebrow": "Bendito Closet · Kunst", "h1a": "Bendita", "h1b": "Galerie",
  "lead": "Einzigartige Werke aus dem Kunst-Mood-Spiel, fertig zum Drucken. Wähle Werk und Größe und erhalte die hochauflösende Datei direkt nach dem Bezahlen.",
  "play": "Du kennst deinen Mood noch nicht? Hier spielen", "from": "ab 9 €", "no": "Nr.", "pick": "Größe wählen", "buy": "Kaufen und herunterladen",
  "legal": "Digitale PNG-Datei, direkt nach der Zahlung geliefert. Mit dem Kauf verlangst du die sofortige Lieferung und verlierst das 14-tägige Widerrufsrecht.",
  "frame": "So rahmst du es", "frameT": "A4 passt in einen Rahmen 30 × 40 cm mit Passepartout. A3 wirkt schön in einem schmalen Rahmen 40 × 50 cm, gold oder helles Holz. 50 × 70 braucht einen schlichten Rahmen ohne Passepartout oder einen Leinwanddruck.",
  "canvas": "Du kannst es auch in jeder Druckerei auf Leinwand oder Fotopapier drucken: Die Datei gehört dir.", "back": "← Alle Werke ansehen",
  "thanks": "Danke! Dein Werk ist fertig.", "dl": "Datei herunterladen", "dlwait": "Die hochauflösende Datei wird vorbereitet…", "dlhelp": "Öffnet sich die Datei am Handy auf einer Seite, halte das Bild gedrückt und wähle Speichern.", "mail": "Den Link haben wir dir auch per E-Mail geschickt.", "err": "Die Zahlung konnte nicht geöffnet werden. Bitte versuche es erneut.", "notpaid": "Diese Zahlung ist noch nicht eingegangen.",
  "names": ai.T["de"]["n"], "tags": ai.T["de"]["tag"], "yours": "Dein Werk", "mine": "Nimm dein Werk mit nach Hause"},
 "it": {"title": "Bendita Galleria · Bendito Closet", "eyebrow": "Bendito Closet · Arte", "h1a": "Bendita", "h1b": "Galleria",
  "lead": "Opere uniche, create dal gioco del mood artistico, pronte da stampare. Scegli l'opera e il formato e ricevi il file ad alta risoluzione subito dopo il pagamento.",
  "play": "Non conosci ancora il tuo mood? Gioca qui", "from": "da 9 €", "no": "n.", "pick": "Scegli il formato", "buy": "Compra e scarica",
  "legal": "File digitale PNG, consegnato subito dopo il pagamento. Acquistando, chiedi la consegna immediata e rinunci al diritto di recesso di 14 giorni.",
  "frame": "Come incorniciarla", "frameT": "L'A4 sta in una cornice 30 × 40 cm con passe-partout. L'A3 è bellissimo in una cornice sottile 40 × 50 cm, dorata o in legno chiaro. Il 50 × 70 vuole una cornice semplice, senza passe-partout, o una stampa su tela.",
  "canvas": "Puoi anche stamparla su tela o carta fotografica in qualsiasi copisteria: il file è tuo.", "back": "← Vedi tutte le opere",
  "thanks": "Grazie! La tua opera è pronta.", "dl": "Scarica il file", "dlwait": "Preparazione del file ad alta risoluzione…", "dlhelp": "Sul telefono, se il file si apre in una pagina, tieni premuta l'immagine e scegli salva.", "mail": "Ti abbiamo inviato il link anche per e-mail.", "err": "Impossibile aprire il pagamento. Riprova.", "notpaid": "Non abbiamo ancora ricevuto questo pagamento.",
  "names": ai.T["it"]["n"], "tags": ai.T["it"]["tag"], "yours": "La tua opera", "mine": "Porta a casa la tua opera"},
}

ADD = {'pt': ('Obra original da Bendita Galeria, com curadoria de Marianna Werneck. Todos os direitos reservados: o ficheiro é para uso pessoal e não pode ser revendido.', 'Como fica na parede', 'Sofá de 2 lugares, para ter noção do tamanho.'), 'br': ('Obra original da Bendita Galeria, com curadoria de Marianna Werneck. Todos os direitos reservados: o arquivo é para uso pessoal e não pode ser revendido.', 'Como fica na parede', 'Sofá de 2 lugares, para ter noção do tamanho.'), 'en': ('An original Bendita Gallery work, curated by Marianna Werneck. All rights reserved: the file is for personal use and may not be resold.', 'How it looks on the wall', 'A two-seater sofa, for a sense of scale.'), 'es': ('Obra original de la Bendita Galería, con curaduría de Marianna Werneck. Todos los derechos reservados: el archivo es para uso personal y no se puede revender.', 'Cómo queda en la pared', 'Sofá de dos plazas, para hacerse una idea del tamaño.'), 'fr': ('Œuvre originale de la Bendita Galerie, sélectionnée par Marianna Werneck. Tous droits réservés : le fichier est réservé à un usage personnel et ne peut pas être revendu.', 'Le rendu au mur', 'Un canapé deux places, pour se faire une idée de la taille.'), 'de': ('Ein Originalwerk der Bendita Galerie, kuratiert von Marianna Werneck. Alle Rechte vorbehalten: Die Datei ist für den privaten Gebrauch und darf nicht weiterverkauft werden.', 'So wirkt es an der Wand', 'Ein Zweisitzer-Sofa, damit du die Größe einschätzen kannst.'), 'it': ('Opera originale della Bendita Galleria, a cura di Marianna Werneck. Tutti i diritti riservati: il file è per uso personale e non può essere rivenduto.', 'Come sta sulla parete', 'Un divano a due posti, per capire le dimensioni.')}
for _k,(_r,_w,_wn) in ADD.items(): G[_k].update(rights=_r, wall=_w, walln=_wn)
EXTRA = EXTRA_ARTE + r'''
.gal{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}
@media(min-width:700px){.gal{grid-template-columns:repeat(4,1fr)}}
.gal button{border:0;background:none;padding:0;text-align:left;cursor:pointer;font:inherit;color:inherit}
.fr{background:linear-gradient(135deg,#C9A45C,#F1DBA0 50%,#A8843E);padding:7px;box-shadow:0 14px 24px -14px rgba(28,21,23,.7)}
.fr canvas{display:block;width:100%;height:auto;background:#FBF6EC;border:5px solid #FBF6EC}
.gal .nm{display:block;font-family:"Bodoni Moda",serif;font-size:18px;margin:9px 0 1px}
.gal small{color:var(--muted);font-size:12px;letter-spacing:.04em}
.pv{max-width:280px;margin:10px auto 18px}
.sizes{display:grid;gap:10px;margin:10px 0 14px}
.sizes button{display:flex;justify-content:space-between;align-items:center;border:1px solid var(--line);background:#fff;border-radius:14px;padding:15px 16px;font:500 15px "DM Sans",sans-serif;color:var(--ink);cursor:pointer}
.sizes button[aria-pressed="true"]{border-color:#5A0F24;box-shadow:0 0 0 2px #5A0F24 inset}
.sizes b{font-weight:600}.sizes em{font-style:normal;color:var(--muted);font-size:13px;margin-left:8px}
.legal{font-size:12.5px;color:var(--muted);margin:10px 0 0}
.tips{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px 18px;margin:16px 0;font-size:15px}
.tips h3{font-family:"Bodoni Moda",serif;font-weight:400;font-size:21px;margin:0 0 6px}
.tips p{margin:6px 0 0}
.done img{width:100%;max-width:420px;display:block;margin:14px auto;box-shadow:0 18px 30px -16px rgba(0,0,0,.6)}
'''

PAGE = r'''<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Bendita Galeria · Bendito Closet</title>
<meta name="description" content="Obras únicas criadas pelo jogo do mood de arte do Bendito Closet, em ficheiro digital para imprimir em A4, A3 ou 50 × 70.">
<meta property="og:title" content="Bendita Galeria · Bendito Closet">
<meta property="og:description" content="Obras únicas, prontas a imprimir, desde 9 €.">
<meta property="og:image" content="https://benditocloset.pt/estilo/og.jpg">
<meta name="theme-color" content="#1C1517">
<link rel="icon" href="/favicon.ico">
<link rel="canonical" href="https://benditocloset.pt/galeria/">
<style>
__CSS__
__EXTRA__
</style>
__HEADTAIL__
</head>
<body>
<div class="top"><a href="/">← <b>BENDITO</b> CLOSET</a><a class="sp" href="/arte/">Arte</a><select class="lg" id="lg" aria-label="Idioma · Language">__LANGSEL__</select></div>
<main>
  <section id="list">
    <div class="eyebrow" data-t="eyebrow"></div>
    <h1><span data-t="h1a"></span> <em data-t="h1b"></em></h1>
    <p class="lead" data-t="lead"></p>
    <a class="btn" href="/arte/" data-t="play"></a>
    <div class="gal" id="gal"></div>
  </section>
  <section id="one" hidden>
    <button class="backb" type="button" id="back" data-t="back"></button>
    <div class="eyebrow" id="oney"></div>
    <div class="rname" id="onen"></div>
    <p class="rtag" id="onet"></p>
    <div class="fr pv"><canvas id="pv" width="520" height="735"></canvas></div>
    <div class="lbl2" data-t="wall"></div>
    <canvas id="room" width="1000" height="1000" style="width:100%;display:block;border-radius:14px"></canvas>
    <p class="legal" data-t="walln"></p>
    <div class="lbl2" data-t="pick"></div>
    <div class="sizes" id="sizes"></div>
    <button class="btn rose" type="button" id="buy" data-t="buy"></button>
    <p class="legal" data-t="legal"></p>
    <p class="legal" data-t="rights"></p>
    <div class="tips"><h3 data-t="frame"></h3><p data-t="frameT"></p><p data-t="canvas"></p></div>
  </section>
  <section id="paid" class="done" hidden>
    <div class="eyebrow" data-t="eyebrow"></div>
    <h1 data-t="thanks"></h1>
    <p id="pst" data-t="dlwait"></p>
    <img id="pimg" alt="" hidden>
    <a class="btn rose" id="pdl" hidden data-t="dl"></a>
    <p class="legal" data-t="dlhelp"></p>
    <p class="legal" data-t="mail"></p>
    <div class="tips"><h3 data-t="frame"></h3><p data-t="frameT"></p><p data-t="canvas"></p></div>
  </section>
</main>
__FOOT__
<div class="toast" id="toast" role="status"></div>
<script src="/cookies.js" defer></script>
<script>
(function(){
const $=s=>document.querySelector(s),qs=new URLSearchParams(location.search),API="https://bendito-provador-ia.nn45hn9bvr.workers.dev";
const L=__L__,LOC=__LOC__,LG=Object.keys(L),SW=__SW__,SEEDS=__SEEDS__,SIZES=__SIZES__;
__LANGLINE__
const U=L[LANG];let S=0,SEED=7;
document.documentElement.lang=LOC[LANG];document.title=U.title;
document.querySelectorAll("[data-t]").forEach(e=>e.textContent=U[e.dataset.t]);
const lg=$("#lg");lg.value=LANG;lg.addEventListener("change",()=>{try{localStorage.setItem("bc-or-lang",lg.value)}catch(e){}location.reload()});
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("on"),3200)}
function show(id){["list","one","paid"].forEach(x=>$("#"+x).hidden=x!==id);scrollTo({top:0})}
__ART__
function paint(cv,m,s){const c=cv.getContext("2d"),k=cv.width/760;S=m;SEED=s;c.save();c.setTransform(k,0,0,k,0,0);art(c,0,0,760,760*cv.height/cv.width);c.restore();
  c.save();c.globalAlpha=.32;c.fillStyle="#fff";c.font=`600 ${Math.round(cv.width*.045)}px "DM Sans", sans-serif`;c.textAlign="center";c.translate(cv.width/2,cv.height/2);c.rotate(-Math.PI/7);
  for(let y=-cv.height;y<=cv.height;y+=cv.height*.22)c.fillText("BENDITO CLOSET · BENDITO CLOSET",0,y);c.restore()}
/* a sala: parede com luz, chão de madeira, sofá de 2 lugares (150 cm), mesinha com planta e o quadro no tamanho real */
function room(){if(!CUR)return;const cv=$("#room"),c=cv.getContext("2d"),W=cv.width,H=cv.height,cm=W/260,fy0=H*.82;
  let g=c.createLinearGradient(0,0,0,fy0);g.addColorStop(0,"#F3EBDF");g.addColorStop(1,"#E2D3C0");c.fillStyle=g;c.fillRect(0,0,W,fy0);
  g=c.createRadialGradient(W*.2,-H*.1,10,W*.2,-H*.1,W*.9);g.addColorStop(0,"rgba(255,248,232,.75)");g.addColorStop(1,"rgba(255,248,232,0)");c.fillStyle=g;c.fillRect(0,0,W,fy0);
  g=c.createLinearGradient(0,fy0,0,H);g.addColorStop(0,"#B8916B");g.addColorStop(1,"#8E6A4C");c.fillStyle=g;c.fillRect(0,fy0,W,H-fy0);
  c.strokeStyle="rgba(70,45,25,.25)";c.lineWidth=2;for(let k=-12;k<=12;k++){c.beginPath();c.moveTo(W/2+k*18,fy0);c.lineTo(W/2+k*150,H);c.stroke()}
  c.fillStyle="#F7F2EA";c.fillRect(0,fy0-9*cm,W,9*cm);c.fillStyle="rgba(0,0,0,.08)";c.fillRect(0,fy0-1.5*cm,W,1.5*cm);
  const rr=(x,y,w,h,r,f)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.fillStyle=f;c.fill()};
  const sw=150*cm,sx=(W-sw)/2-20*cm,sb=fy0+4*cm,st=sb-78*cm;
  c.save();c.filter="blur(10px)";c.fillStyle="rgba(40,25,15,.35)";c.beginPath();c.ellipse(sx+sw/2,sb,sw*.55,6*cm,0,0,7);c.fill();c.restore();
  const vg=(y0,y1,a,b)=>{const q=c.createLinearGradient(0,y0,0,y1);q.addColorStop(0,a);q.addColorStop(1,b);return q};
  rr(sx+6*cm,st,sw-12*cm,42*cm,9*cm,vg(st,st+42*cm,"#9A7563","#6E4F41"));
  rr(sx+10*cm,st+6*cm,sw/2-12*cm,34*cm,8*cm,vg(st,st+40*cm,"#A9826F","#7C5A4A"));rr(sx+sw/2+2*cm,st+6*cm,sw/2-12*cm,34*cm,8*cm,vg(st,st+40*cm,"#A9826F","#7C5A4A"));
  rr(sx+8*cm,st+38*cm,sw-16*cm,22*cm,7*cm,vg(st+38*cm,st+60*cm,"#A27C69","#74543F"));
  rr(sx,st+26*cm,16*cm,42*cm,7*cm,vg(st+26*cm,st+68*cm,"#8C6857","#5E4236"));rr(sx+sw-16*cm,st+26*cm,16*cm,42*cm,7*cm,vg(st+26*cm,st+68*cm,"#8C6857","#5E4236"));
  rr(sx+4*cm,st+58*cm,sw-8*cm,12*cm,5*cm,"#5E4236");c.fillStyle="#2E2018";c.fillRect(sx+10*cm,sb-8*cm,3*cm,8*cm);c.fillRect(sx+sw-13*cm,sb-8*cm,3*cm,8*cm);
  const tx=sx+sw+18*cm;c.save();c.filter="blur(6px)";c.fillStyle="rgba(40,25,15,.3)";c.beginPath();c.ellipse(tx+18*cm,sb,22*cm,4*cm,0,0,7);c.fill();c.restore();
  rr(tx,sb-50*cm,36*cm,4*cm,2*cm,"#C9A27A");c.fillStyle="#9C7A58";c.fillRect(tx+16*cm,sb-46*cm,4*cm,46*cm);
  rr(tx+9*cm,sb-72*cm,18*cm,22*cm,4*cm,vg(sb-72*cm,sb-50*cm,"#EFE7DB","#CDBFAE"));
  [[0,-95,26],[-14,-86,20],[14,-84,21],[-6,-108,18],[9,-104,17]].forEach(([dx,dy,r])=>{c.fillStyle=dy<-100?"#5F8A55":"#4B7444";c.beginPath();c.ellipse(tx+18*cm+dx*cm,sb+dy*cm,r*cm*.7,r*cm*.45,dx/40,0,7);c.fill()});
  const z=SIZES[SZ][0],dim={"A4":[21,29.7],"A3":[29.7,42],"50x70":[50,70]}[z],fr=3,mat=dim[0]*.07,fw=(dim[0]+2*fr)*cm,fh=(dim[1]+2*fr)*cm,fx=sx+sw/2-fw/2,fyy=st-22*cm-fh;
  c.save();c.shadowColor="rgba(40,25,15,.45)";c.shadowBlur=30;c.shadowOffsetX=10;c.shadowOffsetY=16;c.fillStyle="#7A5A30";c.fillRect(fx,fyy,fw,fh);c.restore();
  g=c.createLinearGradient(fx,fyy,fx+fw,fyy+fh);g.addColorStop(0,"#E3C57F");g.addColorStop(.5,"#B8914B");g.addColorStop(1,"#8C6A32");c.fillStyle=g;c.fillRect(fx,fyy,fw,fh);
  c.fillStyle="rgba(255,255,255,.35)";c.fillRect(fx,fyy,fw,.5*cm);c.fillRect(fx,fyy,.5*cm,fh);
  const ix=fx+fr*cm,iy=fyy+fr*cm,iw=dim[0]*cm,ih=dim[1]*cm;c.fillStyle="#FBF8F2";c.fillRect(ix,iy,iw,ih);
  const ax=ix+mat*cm,ay=iy+mat*cm,aw=iw-2*mat*cm,ah=ih-2*mat*cm;S=CUR[0];SEED=CUR[1];c.save();c.beginPath();c.rect(ax,ay,aw,ah);c.clip();c.translate(ax,ay);c.scale(aw/760,aw/760);art(c,0,0,760,760*ah/aw);c.restore();
  g=c.createLinearGradient(ix,iy,ix,iy+2*cm);g.addColorStop(0,"rgba(0,0,0,.22)");g.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(ix,iy,iw,2*cm);
  g=c.createLinearGradient(ix,iy,ix+2*cm,iy);g.addColorStop(0,"rgba(0,0,0,.15)");g.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(ix,iy,2*cm,ih);
  c.fillStyle="rgba(28,21,23,.75)";c.font="600 24px 'DM Sans', sans-serif";c.textAlign="left";c.fillText(SIZES[SZ][2],22,40)}
const num=s=>String(s).padStart(4,"0"),title=(m,s)=>U.names[m]+" "+U.no+" "+num(s);
function grid(){const g=$("#gal");g.innerHTML="";SEEDS.forEach((ss,m)=>ss.forEach(s=>{const b=document.createElement("button");b.type="button";
  b.innerHTML=`<div class="fr"><canvas width="380" height="537"></canvas></div><span class="nm">${title(m,s)}</span><small>${U.from}</small>`;
  b.addEventListener("click",()=>open(m,s));g.appendChild(b);paint(b.querySelector("canvas"),m,s)}))}
let CUR=null,SZ=1;
function sizes(){$("#sizes").innerHTML=SIZES.map((z,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===SZ}"><span><b>${z[0]}</b><em>${z[2]}</em></span><b>${z[1]} €</b></button>`).join("")}
$("#sizes").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;SZ=+b.dataset.i;sizes();room()});
function open(m,s,mine){CUR=[m,s];$("#oney").textContent=mine?U.yours:U.eyebrow;$("#onen").textContent=title(m,s);$("#onet").textContent=U.tags[m];paint($("#pv"),m,s);sizes();show("one");room();
  history.replaceState(null,"","?m="+m+"&s="+s)}
$("#back").addEventListener("click",()=>{history.replaceState(null,"",location.pathname);show("list")});
$("#buy").addEventListener("click",async()=>{const b=$("#buy");b.disabled=true;
  try{const r=await fetch(API+"/galeria/comprar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({m:CUR[0],s:CUR[1],t:SIZES[SZ][0],lang:LANG})});const o=await r.json();if(o.url){try{window.bcEv&&bcEv("galeria")}catch(x){}location.href=o.url;return}toast(U.err)}catch(e){toast(U.err)}b.disabled=false});
/* ficheiro para imprimir: papel creme, obra ao centro, legenda por baixo */
const PX={"A4":[2480,3508],"A3":[2923,4134],"50x70":[2953,4134]};
function printFile(m,s,t){const [W,H]=PX[t]||PX.A3,cv=document.createElement("canvas");cv.width=W;cv.height=H;const c=cv.getContext("2d");
  c.fillStyle="#FBF8F2";c.fillRect(0,0,W,H);const mg=Math.round(W*.06),bt=Math.round(W*.09),aw=W-2*mg,ah=H-mg-bt;
  S=m;SEED=s;const k=aw/760;c.save();c.beginPath();c.rect(mg,mg,aw,ah);c.clip();c.translate(mg,mg);c.scale(k,k);art(c,0,0,760,ah/k);c.restore();
  c.fillStyle="#6B5E57";c.textAlign="center";c.font=`500 ${Math.round(W*.0125)}px "DM Sans", sans-serif`;c.fillText((U.names[m]+" · "+U.no+" "+num(s)+" · Bendita Galeria · Bendito Closet · "+new Date().getFullYear()).toUpperCase(),W/2,H-bt*.42);
  return cv}
async function paid(id){show("paid");
  try{const r=await fetch(API+"/galeria/ficheiro",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({s:id,lang:LANG})});const o=await r.json();
    if(!o.ok){$("#pst").textContent=U.notpaid;return}
    await (document.fonts?document.fonts.ready:Promise.resolve());
    const cv=printFile(o.m,o.s,o.t);cv.toBlob(b=>{const u=URL.createObjectURL(b),a=$("#pdl");a.href=u;a.download="bendita-galeria-"+U.names[o.m].toLowerCase().replace(/[^a-z]+/gi,"-")+"-"+num(o.s)+"-"+o.t+".png";a.hidden=false;
      const im=$("#pimg");im.src=u;im.hidden=false;$("#pst").textContent=title(o.m,o.s)+" · "+o.t},"image/png")}
  catch(e){$("#pst").textContent=U.notpaid}}
const pid=qs.get("pago");
if(pid&&/^cs_(live|test)_[A-Za-z0-9]{20,}$/.test(pid))paid(pid);
else{grid();const mm=qs.get("m"),ss=+qs.get("s");if(mm!==null&&+mm>=0&&+mm<6&&ss>0)open(+mm,ss,qs.get("meu")==="1")}
document.fonts&&document.fonts.ready.then(()=>{if(!pid&&!$("#list").hidden)grid();if(CUR&&!$("#one").hidden)paint($("#pv"),CUR[0],CUR[1])});
})();
</script>
</body>
</html>
'''
html = (PAGE.replace("__CSS__", css).replace("__EXTRA__", EXTRA).replace("__HEADTAIL__", headtail).replace("__FOOT__", foot)
        .replace("__LANGSEL__", LANGSEL).replace("__L__", json.dumps(G, ensure_ascii=False)).replace("__LOC__", json.dumps(oi.LOCALE))
        .replace("__SW__", json.dumps(ai.SW)).replace("__SEEDS__", json.dumps(SEEDS)).replace("__SIZES__", json.dumps(SIZES, ensure_ascii=False))
        .replace("__LANGLINE__", LANGLINE).replace("__ART__", ART))
os.makedirs("galeria", exist_ok=True)
open("galeria/index.html", "w", encoding="utf-8").write(html)
print(len(html))
