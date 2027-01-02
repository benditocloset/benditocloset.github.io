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
ACERVO = {'0': [311, 1904, 2718, 5150, 6174, 7351, 8420, 9632, 1618, 2468, 3579, 5813], '1': [512, 808, 4096, 9001, 1618, 2468, 3579, 5813, 77, 1234, 3030, 7777], '2': [5, 11, 23, 42, 77, 101, 202, 303, 404, 505, 606, 707]}
SEEDS = [[311, 1904, 2718, 5150, 6174, 7351, 8420, 9632], [512, 808, 4096, 9001, 1618, 2468, 3579, 5813], [77, 1234, 3030, 7777, 1950, 2911, 4404, 6886], [905, 2024, 6060, 8128, 1121, 3712, 5432, 7070], [4242, 1313, 2600, 9393, 1001, 3456, 5678, 8765], [1717, 3141, 6502, 8086, 1357, 2580, 4711, 9119]]
OBRAS_META = json.load(open('galeria/obras.json', encoding='utf-8'))
SIZES = [["A4", 9, "21 × 29,7 cm"], ["A3", 14, "29,7 × 42 cm"], ["50x70", 19, "50 × 70 cm"]]

ATLP={"selva":"Atelier Selva","musica":"Atelier Vinil","carnaval":"Atelier Confete","pop":"Atelier Cereja","urbana":"Atelier Muro","desenho":"Atelier Grafite","danca":"Atelier Compasso","pinturas":"Atelier Fim de Tarde","rio":"Atelier Fim de Tarde","porto":"Atelier Fim de Tarde","minimal":"Atelier Silêncio","abstratos":"Atelier Silêncio","moda":"Atelier Cetim","surreal":"Atelier Lua","mistica":"Atelier Lua"}
LDGAL='<script type="application/ld+json">'+json.dumps({"@context":"https://schema.org","@type":"CollectionPage","name":"Bendita Galeria","url":"https://benditocloset.pt/galeria/","inLanguage":"pt-PT","description":"Obras de arte digitais para imprimir em casa, em alta resolução, desde 9 €.","isPartOf":{"@id":"https://benditocloset.pt/#site"},"mainEntity":{"@type":"ItemList","numberOfItems":len(OBRAS_META),"itemListElement":[{"@type":"ListItem","position":i+1,"item":{"@type":"VisualArtwork","name":o["t"],"url":"https://benditocloset.pt/galeria/?o="+o["id"],"image":"https://benditocloset.pt/galeria/obras/"+o["id"]+".jpg","artform":"Impressão digital","creator":{"@type":"Organization","name":ATLP.get(o["c"],"Bendita Galeria")+" · Bendita Galeria"},"offers":{"@type":"AggregateOffer","priceCurrency":"EUR","lowPrice":SIZES[0][1],"highPrice":SIZES[-1][1],"availability":"https://schema.org/InStock","hasMerchantReturnPolicy":{"@type":"MerchantReturnPolicy","applicableCountry":["PT", "ES", "FR", "IT", "DE", "NL", "BE", "LU", "IE", "AT", "DK", "SE", "FI", "PL", "CZ", "SK", "SI", "HR", "HU", "RO", "BG", "GR", "CY", "MT", "EE", "LV", "LT"],"returnPolicyCategory":"https://schema.org/MerchantReturnNotPermitted","merchantReturnLink":"https://benditocloset.pt/galeria/"}}}} for i,o in enumerate(OBRAS_META)]}},ensure_ascii=False).replace("</","<\\/")+'</script>'

G = {
 "pt": {"title": "Bendita Galeria · Bendito Closet", "eyebrow": "Bendito Closet · Arte", "h1a": "Bendita", "h1b": "Galeria",
  "lead": "Obras da nossa coleção, prontas a imprimir. Escolha a obra e o tamanho e receba o ficheiro em alta resolução logo depois de pagar.",
  "play": "Ainda não sabe o seu mood? Jogue aqui", "from": "desde 9 €", "no": "nº", "pick": "Escolha o tamanho", "buy": "Comprar e descarregar",
  "legal": "Ficheiro digital em JPG, entregue logo após o pagamento. Ao comprar, pede a entrega imediata e deixa de ter o direito de livre resolução de 14 dias.",
  "frame": "Como emoldurar", "frameT": "A4 cabe numa moldura de 30 × 40 cm com passe-partout. A3 fica lindo numa moldura de 40 × 50 cm, fina, dourada ou de madeira clara. 50 × 70 pede uma moldura simples, sem passe-partout, ou impressão em canvas.",
  "canvas": "Também pode imprimir em canvas ou papel fotográfico em qualquer loja de impressão: o ficheiro é seu.", "back": "← Ver todas as obras",
  "thanks": "Obrigada! A sua obra está pronta.", "dl": "Descarregar o ficheiro", "dlwait": "A preparar o ficheiro em alta resolução…", "dlhelp": "No telemóvel, se o ficheiro abrir numa página, toque sem soltar na imagem e escolha guardar.", "mail": "Enviámos também o link por e-mail.", "err": "Não foi possível abrir o pagamento. Tente de novo.", "notpaid": "Ainda não recebemos este pagamento.",
  "names": ai.T["pt"]["n"], "tags": ai.T["pt"]["tag"], "yours": "A sua obra", "mine": "Leve a sua obra para casa"},
 "br": {"title": "Bendita Galeria · Bendito Closet", "eyebrow": "Bendito Closet · Arte", "h1a": "Bendita", "h1b": "Galeria",
  "lead": "Obras da nossa coleção, prontas para imprimir. Escolha a obra e o tamanho e receba o arquivo em alta resolução assim que pagar.",
  "play": "Ainda não sabe o seu mood? Jogue aqui", "from": "a partir de 9 €", "no": "nº", "pick": "Escolha o tamanho", "buy": "Comprar e baixar",
  "legal": "Arquivo digital em JPG, entregue logo após o pagamento. Ao comprar, você pede a entrega imediata e deixa de ter o direito de arrependimento de 14 dias.",
  "frame": "Como emoldurar", "frameT": "A4 cabe numa moldura de 30 × 40 cm com passe-partout. A3 fica lindo numa moldura de 40 × 50 cm, fina, dourada ou de madeira clara. 50 × 70 pede uma moldura simples, sem passe-partout, ou impressão em canvas.",
  "canvas": "Também dá para imprimir em canvas ou papel fotográfico em qualquer gráfica: o arquivo é seu.", "back": "← Ver todas as obras",
  "thanks": "Obrigada! Sua obra está pronta.", "dl": "Baixar o arquivo", "dlwait": "Preparando o arquivo em alta resolução…", "dlhelp": "No celular, se o arquivo abrir numa página, segure o dedo na imagem e escolha salvar.", "mail": "Também mandamos o link por e-mail.", "err": "Não foi possível abrir o pagamento. Tente de novo.", "notpaid": "Ainda não recebemos esse pagamento.",
  "names": ai.T["br"]["n"], "tags": ai.T["br"]["tag"], "yours": "Sua obra", "mine": "Leve sua obra para casa"},
 "en": {"title": "Bendita Gallery · Bendito Closet", "eyebrow": "Bendito Closet · Art", "h1a": "Bendita", "h1b": "Gallery",
  "lead": "Works from our collection, ready to print. Pick the work and the size and get the high-resolution file right after paying.",
  "play": "Don't know your mood yet? Play here", "from": "from €9", "no": "no.", "pick": "Choose the size", "buy": "Buy and download",
  "legal": "Digital PNG file, delivered right after payment. By buying, you ask for immediate delivery and lose the 14-day right of withdrawal.",
  "frame": "How to frame it", "frameT": "A4 fits a 30 × 40 cm frame with a mount. A3 looks lovely in a slim 40 × 50 cm frame, gold or light wood. 50 × 70 calls for a simple frame with no mount, or a canvas print.",
  "canvas": "You can also print it on canvas or photo paper at any print shop: the file is yours.", "back": "← See all works",
  "thanks": "Thank you! Your artwork is ready.", "dl": "Download the file", "dlwait": "Preparing the high-resolution file…", "dlhelp": "On a phone, if the file opens in a page, press and hold the image and choose save.", "mail": "We've also emailed you the link.", "err": "We couldn't open the payment. Please try again.", "notpaid": "We haven't received this payment yet.",
  "names": ai.T["en"]["n"], "tags": ai.T["en"]["tag"], "yours": "Your artwork", "mine": "Take your artwork home"},
 "es": {"title": "Bendita Galería · Bendito Closet", "eyebrow": "Bendito Closet · Arte", "h1a": "Bendita", "h1b": "Galería",
  "lead": "Obras de nuestra colección, listas para imprimir. Elige la obra y el tamaño y recibe el archivo en alta resolución nada más pagar.",
  "play": "¿Aún no sabes tu mood? Juega aquí", "from": "desde 9 €", "no": "n.º", "pick": "Elige el tamaño", "buy": "Comprar y descargar",
  "legal": "Archivo digital en JPG, entregado justo después del pago. Al comprar, pides la entrega inmediata y pierdes el derecho de desistimiento de 14 días.",
  "frame": "Cómo enmarcarla", "frameT": "El A4 cabe en un marco de 30 × 40 cm con paspartú. El A3 queda precioso en un marco fino de 40 × 50 cm, dorado o de madera clara. El 50 × 70 pide un marco sencillo, sin paspartú, o impresión en lienzo.",
  "canvas": "También puedes imprimirla en lienzo o papel fotográfico en cualquier imprenta: el archivo es tuyo.", "back": "← Ver todas las obras",
  "thanks": "¡Gracias! Tu obra está lista.", "dl": "Descargar el archivo", "dlwait": "Preparando el archivo en alta resolución…", "dlhelp": "En el móvil, si el archivo se abre en una página, mantén pulsada la imagen y elige guardar.", "mail": "También te hemos enviado el enlace por e-mail.", "err": "No se pudo abrir el pago. Inténtalo de nuevo.", "notpaid": "Aún no hemos recibido este pago.",
  "names": ai.T["es"]["n"], "tags": ai.T["es"]["tag"], "yours": "Tu obra", "mine": "Llévate tu obra a casa"},
 "fr": {"title": "Bendita Galerie · Bendito Closet", "eyebrow": "Bendito Closet · Art", "h1a": "Bendita", "h1b": "Galerie",
  "lead": "Des œuvres de notre collection, prêtes à imprimer. Choisissez l'œuvre et le format et recevez le fichier haute résolution dès le paiement.",
  "play": "Vous ne connaissez pas encore votre mood ? Jouez ici", "from": "dès 9 €", "no": "n°", "pick": "Choisissez le format", "buy": "Acheter et télécharger",
  "legal": "Fichier numérique JPG, livré dès le paiement. En achetant, vous demandez la livraison immédiate et renoncez au droit de rétractation de 14 jours.",
  "frame": "Comment l'encadrer", "frameT": "L'A4 tient dans un cadre 30 × 40 cm avec passe-partout. L'A3 est superbe dans un cadre fin 40 × 50 cm, doré ou en bois clair. Le 50 × 70 demande un cadre simple, sans passe-partout, ou une impression sur toile.",
  "canvas": "Vous pouvez aussi l'imprimer sur toile ou papier photo dans n'importe quelle imprimerie : le fichier est à vous.", "back": "← Voir toutes les œuvres",
  "thanks": "Merci ! Votre œuvre est prête.", "dl": "Télécharger le fichier", "dlwait": "Préparation du fichier haute résolution…", "dlhelp": "Sur téléphone, si le fichier s'ouvre dans une page, appuyez longuement sur l'image et choisissez enregistrer.", "mail": "Nous vous avons aussi envoyé le lien par e-mail.", "err": "Impossible d'ouvrir le paiement. Réessayez.", "notpaid": "Nous n'avons pas encore reçu ce paiement.",
  "names": ai.T["fr"]["n"], "tags": ai.T["fr"]["tag"], "yours": "Votre œuvre", "mine": "Emportez votre œuvre"},
 "de": {"title": "Bendita Galerie · Bendito Closet", "eyebrow": "Bendito Closet · Kunst", "h1a": "Bendita", "h1b": "Galerie",
  "lead": "Werke aus unserer Sammlung, fertig zum Drucken. Wähle Werk und Größe und erhalte die hochauflösende Datei direkt nach dem Bezahlen.",
  "play": "Du kennst deinen Mood noch nicht? Hier spielen", "from": "ab 9 €", "no": "Nr.", "pick": "Größe wählen", "buy": "Kaufen und herunterladen",
  "legal": "Digitale JPG-Datei, direkt nach der Zahlung geliefert. Mit dem Kauf verlangst du die sofortige Lieferung und verlierst das 14-tägige Widerrufsrecht.",
  "frame": "So rahmst du es", "frameT": "A4 passt in einen Rahmen 30 × 40 cm mit Passepartout. A3 wirkt schön in einem schmalen Rahmen 40 × 50 cm, gold oder helles Holz. 50 × 70 braucht einen schlichten Rahmen ohne Passepartout oder einen Leinwanddruck.",
  "canvas": "Du kannst es auch in jeder Druckerei auf Leinwand oder Fotopapier drucken: Die Datei gehört dir.", "back": "← Alle Werke ansehen",
  "thanks": "Danke! Dein Werk ist fertig.", "dl": "Datei herunterladen", "dlwait": "Die hochauflösende Datei wird vorbereitet…", "dlhelp": "Öffnet sich die Datei am Handy auf einer Seite, halte das Bild gedrückt und wähle Speichern.", "mail": "Den Link haben wir dir auch per E-Mail geschickt.", "err": "Die Zahlung konnte nicht geöffnet werden. Bitte versuche es erneut.", "notpaid": "Diese Zahlung ist noch nicht eingegangen.",
  "names": ai.T["de"]["n"], "tags": ai.T["de"]["tag"], "yours": "Dein Werk", "mine": "Nimm dein Werk mit nach Hause"},
 "it": {"title": "Bendita Galleria · Bendito Closet", "eyebrow": "Bendito Closet · Arte", "h1a": "Bendita", "h1b": "Galleria",
  "lead": "Opere della nostra collezione, pronte da stampare. Scegli l'opera e il formato e ricevi il file ad alta risoluzione subito dopo il pagamento.",
  "play": "Non conosci ancora il tuo mood? Gioca qui", "from": "da 9 €", "no": "n.", "pick": "Scegli il formato", "buy": "Compra e scarica",
  "legal": "File digitale JPG, consegnato subito dopo il pagamento. Acquistando, chiedi la consegna immediata e rinunci al diritto di recesso di 14 giorni.",
  "frame": "Come incorniciarla", "frameT": "L'A4 sta in una cornice 30 × 40 cm con passe-partout. L'A3 è bellissimo in una cornice sottile 40 × 50 cm, dorata o in legno chiaro. Il 50 × 70 vuole una cornice semplice, senza passe-partout, o una stampa su tela.",
  "canvas": "Puoi anche stamparla su tela o carta fotografica in qualsiasi copisteria: il file è tuo.", "back": "← Vedi tutte le opere",
  "thanks": "Grazie! La tua opera è pronta.", "dl": "Scarica il file", "dlwait": "Preparazione del file ad alta risoluzione…", "dlhelp": "Sul telefono, se il file si apre in una pagina, tieni premuta l'immagine e scegli salva.", "mail": "Ti abbiamo inviato il link anche per e-mail.", "err": "Impossibile aprire il pagamento. Riprova.", "notpaid": "Non abbiamo ancora ricevuto questo pagamento.",
  "names": ai.T["it"]["n"], "tags": ai.T["it"]["tag"], "yours": "La tua opera", "mine": "Porta a casa la tua opera"},
}

ADD = {'pt': ('Obra original da Bendita Galeria, com curadoria de Marianna Werneck. Todos os direitos reservados: o ficheiro é para uso pessoal e não pode ser revendido.', 'Como fica na parede', 'Banco de galeria de 120 cm, para ter noção do tamanho.'), 'br': ('Obra original da Bendita Galeria, com curadoria de Marianna Werneck. Todos os direitos reservados: o arquivo é para uso pessoal e não pode ser revendido.', 'Como fica na parede', 'Banco de galeria de 120 cm, para ter noção do tamanho.'), 'en': ('An original Bendita Gallery work, curated by Marianna Werneck. All rights reserved: the file is for personal use and may not be resold.', 'How it looks on the wall', 'A 120 cm gallery bench, for a sense of scale.'), 'es': ('Obra original de la Bendita Galería, con curaduría de Marianna Werneck. Todos los derechos reservados: el archivo es para uso personal y no se puede revender.', 'Cómo queda en la pared', 'Banco de galería de 120 cm, para hacerse una idea del tamaño.'), 'fr': ('Œuvre originale de la Bendita Galerie, sélectionnée par Marianna Werneck. Tous droits réservés : le fichier est réservé à un usage personnel et ne peut pas être revendu.', 'Le rendu au mur', 'Un banc de galerie de 120 cm, pour se faire une idée de la taille.'), 'de': ('Ein Originalwerk der Bendita Galerie, kuratiert von Marianna Werneck. Alle Rechte vorbehalten: Die Datei ist für den privaten Gebrauch und darf nicht weiterverkauft werden.', 'So wirkt es an der Wand', 'Eine 120 cm lange Galeriebank, damit du die Größe einschätzen kannst.'), 'it': ('Opera originale della Bendita Galleria, a cura di Marianna Werneck. Tutti i diritti riservati: il file è per uso personale e non può essere rivenduto.', 'Come sta sulla parete', 'Una panca da galleria di 120 cm, per capire le dimensioni.')}
for _k,(_r,_w,_wn) in ADD.items(): G[_k].update(rights=_r, wall=_w, walln=_wn)
ADD2 = {'pt': ('Na sala','Na galeria','Sofá de 220 cm, para ter noção do tamanho.',' · acervo do Mood de Arte'),
 'br': ('Na sala','Na galeria','Sofá de 220 cm, para ter noção do tamanho.',' · acervo do Mood de Arte'),
 'en': ('In the living room','In the gallery','A 220 cm sofa, for a sense of scale.',' · Art Mood collection'),
 'es': ('En el salón','En la galería','Sofá de 220 cm, para hacerse una idea del tamaño.',' · colección Mood de Arte'),
 'fr': ('Au salon','En galerie','Un canapé de 220 cm, pour se faire une idée de la taille.',' · collection Mood d’Art'),
 'de': ('Im Wohnzimmer','In der Galerie','Ein 220 cm langes Sofa, damit du die Größe einschätzen kannst.',' · Kunst-Mood-Sammlung'),
 'it': ('In salotto','In galleria','Un divano di 220 cm, per capire le dimensioni.',' · collezione Mood d’Arte')}
for _k,(_a,_b,_c,_d) in ADD2.items(): G[_k].update(vsala=_a, vgal=_b, sofan=_c, acervo=_d)
ADD3 = {'pt': ('Descarregar só a obra (até 3000 px)','Sem margem, para sites que imprimem e emolduram online e pedem imagens até 3000 × 3000 px. Para 50 × 70 numa gráfica, use o ficheiro grande.'),
 'br': ('Baixar só a obra (até 3000 px)','Sem margem, para sites que imprimem e emolduram online e pedem imagens até 3000 × 3000 px. Para 50 × 70 numa gráfica, use o arquivo grande.'),
 'en': ('Download the artwork only (up to 3000 px)','No margin, for online print-and-frame sites that ask for images up to 3000 × 3000 px. For 50 × 70 at a print shop, use the large file.'),
 'es': ('Descargar solo la obra (hasta 3000 px)','Sin margen, para webs que imprimen y enmarcan online y piden imágenes de hasta 3000 × 3000 px. Para 50 × 70 en una imprenta, usa el archivo grande.'),
 'fr': ('Télécharger l’œuvre seule (jusqu’à 3000 px)','Sans marge, pour les sites qui impriment et encadrent en ligne et demandent des images jusqu’à 3000 × 3000 px. Pour un 50 × 70 en imprimerie, utilisez le grand fichier.'),
 'de': ('Nur das Werk herunterladen (bis 3000 px)','Ohne Rand, für Online-Druck- und Rahmendienste, die Bilder bis 3000 × 3000 px verlangen. Für 50 × 70 in der Druckerei die große Datei nehmen.'),
 'it': ('Scarica solo l’opera (fino a 3000 px)','Senza margine, per i siti che stampano e incorniciano online e chiedono immagini fino a 3000 × 3000 px. Per il 50 × 70 in tipografia, usa il file grande.')}
for _k,(_a,_b) in ADD3.items(): G[_k].update(dl2=_a, dl2help=_b)
ADD4 = {'pt': ('Descarregar para moldura 25 × 30 cm','Já na proporção das molduras de 25 × 30 cm dos sites de quadros online (como a Sticker Mule): escolha «Retrato» e nada fica cortado.'),
 'br': ('Baixar para moldura 25 × 30 cm','Já na proporção das molduras de 25 × 30 cm dos sites de quadros online (como a Sticker Mule): escolha «Retrato» e nada fica cortado.'),
 'en': ('Download for a 25 × 30 cm frame','Already in the proportion of the 25 × 30 cm frames sold by online framing sites (such as Sticker Mule): choose "Portrait" and nothing gets cropped.'),
 'es': ('Descargar para marco de 25 × 30 cm','Ya en la proporción de los marcos de 25 × 30 cm de las webs de cuadros online (como Sticker Mule): elige «Vertical» y no se corta nada.'),
 'fr': ('Télécharger pour un cadre 25 × 30 cm','Déjà au format des cadres 25 × 30 cm des sites d’encadrement en ligne (comme Sticker Mule) : choisissez « Portrait » et rien n’est coupé.'),
 'de': ('Für einen 25 × 30 cm Rahmen herunterladen','Schon im Format der 25 × 30 cm Rahmen von Online-Rahmendiensten (wie Sticker Mule): „Hochformat“ wählen, dann wird nichts abgeschnitten.'),
 'it': ('Scarica per cornice 25 × 30 cm','Già nella proporzione delle cornici 25 × 30 cm dei siti di quadri online (come Sticker Mule): scegli «Verticale» e non si taglia nulla.')}
for _k,(_a,_b) in ADD4.items(): G[_k].update(dl3=_a, dl3help=_b)
EXTRA = EXTRA_ARTE + r'''
.gal{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}
@media(min-width:700px){.gal{grid-template-columns:repeat(4,1fr)}}
.gal button{border:0;background:none;padding:0;text-align:left;cursor:pointer;font:inherit;color:inherit}
.fr{background:#141414;padding:4px;box-shadow:0 16px 26px -14px rgba(0,0,0,.45)}
.fr canvas{display:block;width:100%;height:auto;background:#FCFBF8;border:14px solid #FCFBF8}
.gal .nm{display:block;font-family:"Bodoni Moda",serif;font-size:18px;margin:9px 0 1px}
.gal small{color:var(--muted);font-size:12px;letter-spacing:.04em}
.pv{max-width:280px;margin:10px auto 18px}
.sizes{display:grid;gap:10px;margin:10px 0 14px}
.sizes button{display:flex;justify-content:space-between;align-items:center;border:1px solid var(--line);background:#fff;border-radius:14px;padding:15px 16px;font:500 15px "DM Sans",sans-serif;color:var(--ink);cursor:pointer}
.sizes button[aria-pressed="true"]{border-color:#5A0F24;box-shadow:0 0 0 2px #5A0F24 inset}
.sizes b{font-weight:600}.sizes em{font-style:normal;color:var(--muted);font-size:13px;margin-left:8px}
.vw{display:flex;gap:8px;margin:0 0 10px}.vw button{flex:1;border:1px solid var(--line);background:#fff;border-radius:999px;padding:10px 12px;font:600 13px "DM Sans",sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--ink);cursor:pointer}.vw button[aria-pressed="true"]{background:#1C1517;color:#fff;border-color:#1C1517}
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
<meta name="description" content="Bendita Galeria: mais de 90 obras de arte digitais para imprimir em casa, de Pop Art, arte urbana, desenho de atelier, música, Carnaval, Porto e Rio. Em alta resolução, A4, A3 ou 50 × 70, desde 9 €.">
<meta property="og:title" content="Bendita Galeria · Bendito Closet">
<meta property="og:description" content="Mais de 80 obras de arte para imprimir em casa, em alta resolução, desde 9 €.">
<meta property="og:image" content="https://benditocloset.pt/galeria/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
__LDGAL__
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
    <div class="vw" id="vw"><button type="button" data-v="sala" aria-pressed="true" data-t="vsala"></button><button type="button" data-v="gal" aria-pressed="false" data-t="vgal"></button></div>
    <canvas id="room" width="1000" height="1000" style="width:100%;display:block;border-radius:14px"></canvas>
    <p class="legal" id="walln" data-t="sofan"></p>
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
    <a class="btn" id="pdl2" hidden data-t="dl2" style="margin-top:10px"></a>
    <p class="legal" id="pdl2h" hidden data-t="dl2help"></p>
    <a class="btn" id="pdl3" hidden data-t="dl3" style="margin-top:10px"></a>
    <p class="legal" id="pdl3h" hidden data-t="dl3help"></p>
    <p class="legal" data-t="dlhelp"></p>
    <p class="legal" data-t="mail"></p>
    <div class="tips"><h3 data-t="frame"></h3><p data-t="frameT"></p><p data-t="canvas"></p></div>
  </section>
</main>
__FOOT__
<div class="toast" id="toast" role="status"></div>
<script src="/cookies.js" defer></script><script src="/lg.js" defer></script>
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
/* as obras do jogo são quadradas (como no cartão do resultado): ficam ao centro do papel, com margem creme */
function sq(c,x,y,w,h){const d=Math.min(w,h),k=d/760;c.fillStyle="#FCFBF8";c.fillRect(x,y,w,h);c.save();c.translate(x+(w-d)/2,y+(h-d)/2);c.scale(k,k);art(c,0,0,760,760);c.restore()}
function paint(cv,m,s){const c=cv.getContext("2d");S=m;SEED=s;sq(c,0,0,cv.width,cv.height);
  c.save();c.globalAlpha=.32;c.fillStyle="#fff";c.font=`600 ${Math.round(cv.width*.045)}px "DM Sans", sans-serif`;c.textAlign="center";c.translate(cv.width/2,cv.height/2);c.rotate(-Math.PI/7);
  for(let y=-cv.height;y<=cv.height;y+=cv.height*.22)c.fillText("BENDITO CLOSET · BENDITO CLOSET",0,y);c.restore()}
/* a parede da galeria: parede branca, foco de luz, chão de cimento, banco de madeira (120 cm) e o quadro no tamanho real, com placa de museu */
function room(){if(!CUR)return;if(VIEW==="sala")return sala();const cv=$("#room"),c=cv.getContext("2d"),W=cv.width,H=cv.height,cm=W/280,fy0=H*.8;
  let g=c.createLinearGradient(0,0,0,fy0);g.addColorStop(0,"#F4F3F0");g.addColorStop(1,"#E4E2DD");c.fillStyle=g;c.fillRect(0,0,W,fy0);
  g=c.createLinearGradient(0,fy0,0,H);g.addColorStop(0,"#B9B6B0");g.addColorStop(1,"#8F8C87");c.fillStyle=g;c.fillRect(0,fy0,W,H-fy0);
  for(let k=0;k<1800;k++){c.fillStyle=`rgba(${Math.random()<.5?255:60},${Math.random()<.5?255:60},${Math.random()<.5?255:60},.05)`;c.fillRect(Math.random()*W,fy0+Math.random()*(H-fy0),2,2)}
  c.fillStyle="rgba(0,0,0,.12)";c.fillRect(0,fy0,W,3);
  const z=SIZES[SZ][0],dim=LAND()?{"A4":[29.7,21],"A3":[42,29.7],"50x70":[70,50]}[z]:{"A4":[21,29.7],"A3":[29.7,42],"50x70":[50,70]}[z],fr=1.6,mat=Math.max(5,dim[0]*.14);
  const fw=(dim[0]+2*fr+2*mat)*cm,fh=(dim[1]+2*fr+2*mat)*cm,cx=W*.46,eye=fy0-132*cm,fx=cx-fw/2,fyy=eye-fh/2;
  /* foco de luz */
  c.fillStyle="#1C1C1C";c.fillRect(W*.12,0,W*.76,6);const lx=cx,ly=8;c.fillStyle="#222";c.beginPath();c.ellipse(lx,ly+16,14,22,-.35,0,7);c.fill();
  g=c.createRadialGradient(cx,fyy+fh*.35,10,cx,fyy+fh*.35,Math.max(fw,fh)*1.25);g.addColorStop(0,"rgba(255,246,224,.85)");g.addColorStop(.55,"rgba(255,246,224,.25)");g.addColorStop(1,"rgba(255,246,224,0)");c.fillStyle=g;c.fillRect(0,0,W,fy0);
  g=c.createLinearGradient(lx,ly,lx,fyy);g.addColorStop(0,"rgba(255,248,230,.35)");g.addColorStop(1,"rgba(255,248,230,0)");c.fillStyle=g;c.beginPath();c.moveTo(lx-6,ly+26);c.lineTo(fx-fw*.25,fyy+fh*.2);c.lineTo(fx+fw*1.25,fyy+fh*.2);c.lineTo(lx+6,ly+26);c.fill();
  /* quadro: moldura preta fina, passe-partout largo, obra */
  c.save();c.shadowColor="rgba(0,0,0,.28)";c.shadowBlur=24;c.shadowOffsetX=6;c.shadowOffsetY=12;c.fillStyle="#141414";c.fillRect(fx,fyy,fw,fh);c.restore();
  c.fillStyle="#141414";c.fillRect(fx,fyy,fw,fh);c.fillStyle="rgba(255,255,255,.18)";c.fillRect(fx,fyy,fw,1.5);
  const ix=fx+fr*cm,iy=fyy+fr*cm,iw=fw-2*fr*cm,ih=fh-2*fr*cm;c.fillStyle="#FCFBF8";c.fillRect(ix,iy,iw,ih);
  g=c.createLinearGradient(ix,iy,ix,iy+1.5*cm);g.addColorStop(0,"rgba(0,0,0,.18)");g.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(ix,iy,iw,1.5*cm);
  const ax=ix+mat*cm,ay=iy+mat*cm,aw=dim[0]*cm,ah=dim[1]*cm;c.fillStyle="rgba(0,0,0,.25)";c.fillRect(ax-1,ay-1,aw+2,ah+2);
  drawWork(c,ax,ay,aw,ah);
  /* placa de museu */
  const px=fx+fw+8*cm,py=eye+fh*.18;c.save();c.shadowColor="rgba(0,0,0,.15)";c.shadowBlur=6;c.shadowOffsetY=2;c.fillStyle="#FFFFFF";c.fillRect(px,py,26*cm,13*cm);c.restore();
  c.fillStyle="#111";c.textAlign="left";c.font=`600 ${Math.round(2.3*cm)}px 'DM Sans', sans-serif`;c.fillText(String(CUR.t).toUpperCase().slice(0,22),px+2*cm,py+4.2*cm);
  c.fillStyle="#555";c.font=`400 ${Math.round(1.9*cm)}px 'DM Sans', sans-serif`;c.fillText("Bendita Galeria",px+2*cm,py+7.4*cm);c.fillText(SIZES[SZ][2],px+2*cm,py+10.4*cm);
  /* banco de galeria, para a escala */
  const bw=120*cm,bx=cx-bw/2,bt=fy0-45*cm;c.save();c.filter="blur(8px)";c.fillStyle="rgba(0,0,0,.25)";c.fillRect(bx+2*cm,fy0-2*cm,bw,5*cm);c.restore();
  g=c.createLinearGradient(0,bt,0,bt+6*cm);g.addColorStop(0,"#C49A6C");g.addColorStop(1,"#9C7550");c.fillStyle=g;c.fillRect(bx,bt,bw,6*cm);
  c.fillStyle="#1A1A1A";c.fillRect(bx+8*cm,bt+6*cm,2.5*cm,39*cm);c.fillRect(bx+bw-10.5*cm,bt+6*cm,2.5*cm,39*cm);c.fillRect(bx+8*cm,fy0-14*cm,bw-16*cm,2*cm);
  c.fillStyle="rgba(17,17,17,.7)";c.font="600 22px 'DM Sans', sans-serif";c.textAlign="left";c.fillText("BENDITA GALERIA",22,H-24);c.textAlign="right";c.fillText(SIZES[SZ][2],W-22,H-24)}
let VIEW="sala";
$("#vw").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;VIEW=b.dataset.v;document.querySelectorAll("#vw button").forEach(x=>x.setAttribute("aria-pressed",x===b));$("#walln").textContent=U[VIEW==="sala"?"sofan":"walln"];room()});
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function grad(c,x0,y0,x1,y1,a,b){const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g}
/* a sala: parede de cal quente, chão de carvalho, sofá de linho de 220 cm, mesa de apoio e oliveira; o quadro no tamanho real, 25 cm acima do sofá */
function sala(){const cv=$("#room"),c=cv.getContext("2d"),W=cv.width,H=cv.height,cm=W/320,fy0=H*.84;
  c.fillStyle=grad(c,0,0,0,fy0,"#EFE8DE","#E2D8CB");c.fillRect(0,0,W,fy0);
  for(let k=0;k<2600;k++){c.fillStyle=`rgba(${Math.random()<.5?255:120},${Math.random()<.5?250:110},${Math.random()<.5?240:100},.045)`;c.fillRect(Math.random()*W,Math.random()*fy0,2,2)}
  /* luz da janela, da esquerda */
  let g=c.createRadialGradient(W*.1,fy0*.25,10,W*.1,fy0*.25,W*.9);g.addColorStop(0,"rgba(255,250,238,.55)");g.addColorStop(1,"rgba(255,250,238,0)");c.fillStyle=g;c.fillRect(0,0,W,fy0);
  /* rodapé e chão de carvalho */
  c.fillStyle="#F4EFE7";c.fillRect(0,fy0-10*cm,W,10*cm);c.fillStyle="rgba(0,0,0,.08)";c.fillRect(0,fy0-10*cm,W,2);
  c.fillStyle=grad(c,0,fy0,0,H,"#B88B5E","#8E6542");c.fillRect(0,fy0,W,H-fy0);
  c.strokeStyle="rgba(60,35,15,.18)";c.lineWidth=1.5;for(let i=-20;i<40;i++){const x0=W/2+i*60;c.beginPath();c.moveTo(W/2+(x0-W/2)*.45,fy0);c.lineTo(x0+(x0-W/2)*.6,H);c.stroke()}
  for(let k=0;k<900;k++){c.fillStyle="rgba(70,40,15,.06)";c.fillRect(Math.random()*W,fy0+Math.random()*(H-fy0),Math.random()*30+6,1.2)}
  const cx=W*.5;
  /* quadro */
  const z=SIZES[SZ][0],dim=LAND()?{"A4":[29.7,21],"A3":[42,29.7],"50x70":[70,50]}[z]:{"A4":[21,29.7],"A3":[29.7,42],"50x70":[50,70]}[z],fr=1.6,mat=Math.max(5,dim[0]*.14);
  const fw=(dim[0]+2*fr+2*mat)*cm,fh=(dim[1]+2*fr+2*mat)*cm,backTop=fy0-86*cm,fx=cx-fw/2,fyy=backTop-25*cm-fh;
  c.save();c.shadowColor="rgba(60,40,20,.30)";c.shadowBlur=22;c.shadowOffsetX=5;c.shadowOffsetY=12;c.fillStyle="#141414";c.fillRect(fx,fyy,fw,fh);c.restore();
  c.fillStyle="#141414";c.fillRect(fx,fyy,fw,fh);c.fillStyle="rgba(255,255,255,.18)";c.fillRect(fx,fyy,fw,1.5);
  const ix=fx+fr*cm,iy=fyy+fr*cm,iw=fw-2*fr*cm,ih=fh-2*fr*cm;c.fillStyle="#FCFBF8";c.fillRect(ix,iy,iw,ih);
  g=c.createLinearGradient(ix,iy,ix,iy+1.5*cm);g.addColorStop(0,"rgba(0,0,0,.18)");g.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(ix,iy,iw,1.5*cm);
  const ax=ix+mat*cm,ay=iy+mat*cm,aw=dim[0]*cm,ah=dim[1]*cm;c.fillStyle="rgba(0,0,0,.25)";c.fillRect(ax-1,ay-1,aw+2,ah+2);drawWork(c,ax,ay,aw,ah);
  /* oliveira num vaso de barro, à esquerda */
  const px=cx-138*cm,pb=fy0;c.fillStyle=grad(c,px-16*cm,0,px+16*cm,0,"#B5643E","#8A4529");rr(c,px-17*cm,pb-38*cm,34*cm,38*cm,5*cm);c.fill();
  c.strokeStyle="#5A4632";c.lineWidth=2.2*cm;c.lineCap="round";c.beginPath();c.moveTo(px,pb-38*cm);c.bezierCurveTo(px-6*cm,pb-80*cm,px+8*cm,pb-110*cm,px+2*cm,pb-150*cm);c.stroke();
  c.lineWidth=1*cm;[[-1,120],[1,100],[-1,140],[1,135],[0,160]].forEach(([d,h])=>{c.beginPath();c.moveTo(px+2*cm,pb-h*cm+20*cm);c.quadraticCurveTo(px+d*18*cm,pb-h*cm,px+d*30*cm,pb-h*cm-8*cm);c.stroke()});
  const rs=n=>{let x=Math.sin(n*99.7)*1e4;return x-Math.floor(x)};
  for(let i=0;i<260;i++){const a=rs(i)*6.283,r=rs(i+7)*27*cm,lx=px+2*cm+Math.cos(a)*r*1.1,ly=pb-140*cm+Math.sin(a)*r*.9;c.save();c.translate(lx,ly);c.rotate(a);c.fillStyle=["#7C8B5E","#94A273","#6A7A50","#A9B28A"][i%4];c.beginPath();c.ellipse(0,0,3.6*cm,1*cm,0,0,7);c.fill();c.restore()}
  /* sofá de linho */
  const sw=220*cm,sx=cx-sw/2,arm=18*cm,seatY=fy0-44*cm,legH=10*cm;
  c.save();c.filter="blur(14px)";c.fillStyle="rgba(50,30,10,.38)";c.fillRect(sx+8*cm,fy0-6*cm,sw-16*cm,9*cm);c.restore();
  c.save();c.filter="blur(20px)";c.fillStyle="rgba(60,40,20,.18)";c.fillRect(sx+10*cm,backTop+4*cm,sw-20*cm,30*cm);c.restore();
  c.fillStyle="#6B4A2E";[sx+10*cm,sx+sw-14*cm].forEach(x=>{c.fillRect(x,fy0-legH,4*cm,legH)});
  const lin1="#E7DCCB",lin2="#CDBFA9";
  c.fillStyle=grad(c,0,backTop,0,seatY,lin1,lin2);rr(c,sx+arm-4*cm,backTop,sw-2*arm+8*cm,seatY-backTop+10*cm,6*cm);c.fill();
  for(let k=0;k<3;k++){const bw=(sw-2*arm)/3,bx=sx+arm+k*bw;c.fillStyle=grad(c,0,backTop+4*cm,0,seatY,"#EDE3D3","#D3C5AF");rr(c,bx+1.5*cm,backTop+5*cm,bw-3*cm,seatY-backTop-2*cm,7*cm);c.fill();c.strokeStyle="rgba(120,95,60,.25)";c.lineWidth=2;c.stroke()}
  c.fillStyle=grad(c,0,seatY,0,fy0-legH,"#D9CCB6","#BBAA90");rr(c,sx+4*cm,seatY+6*cm,sw-8*cm,fy0-legH-seatY-6*cm,6*cm);c.fill();
  for(let k=0;k<3;k++){const bw=(sw-2*arm)/3,bx=sx+arm+k*bw;c.fillStyle=grad(c,0,seatY-4*cm,0,seatY+12*cm,"#F1E8DA","#D6C8B1");rr(c,bx+1*cm,seatY-4*cm,bw-2*cm,16*cm,5*cm);c.fill();c.strokeStyle="rgba(120,95,60,.22)";c.lineWidth=2;c.stroke()}
  [sx,sx+sw-arm].forEach((x,i)=>{c.fillStyle=grad(c,x,0,x+arm,0,i?"#D2C4AE":"#EAE0D0",i?"#E6DBC9":"#CDBFA8");rr(c,x,seatY-22*cm,arm,fy0-legH-seatY+22*cm,8*cm);c.fill();c.fillStyle="rgba(255,255,255,.25)";rr(c,x+2*cm,seatY-21*cm,arm-4*cm,4*cm,3*cm);c.fill()});
  /* almofadas */
  [[sx+arm+8*cm,-7,"#B5643E",36],[sx+arm+40*cm,4,"#EFE7DA",33],[sx+sw-arm-44*cm,-4,"#6E7A57",35]].forEach(([x,rot,col,s])=>{c.save();c.translate(x+s*cm/2,seatY-s*cm*.30);c.rotate(rot*Math.PI/180);c.shadowColor="rgba(0,0,0,.22)";c.shadowBlur=12;c.shadowOffsetY=5;c.fillStyle=col;rr(c,-s*cm/2,-s*cm/2,s*cm,s*cm*.9,9*cm);c.fill();c.shadowColor="transparent";c.strokeStyle="rgba(0,0,0,.10)";c.lineWidth=1.5;c.beginPath();c.moveTo(-s*cm*.25,s*cm*.05);c.quadraticCurveTo(0,s*cm*.12,s*cm*.25,s*cm*.02);c.stroke();c.restore()});
  /* mesa de apoio com jarra e livros, à direita */
  const tx=cx+134*cm,tt=fy0-55*cm;c.fillStyle="#3B2A1E";c.fillRect(tx-2*cm,tt,4*cm,55*cm);c.fillRect(tx-14*cm,fy0-3*cm,28*cm,3*cm);
  c.fillStyle=grad(c,0,tt-3*cm,0,tt+2*cm,"#6E4E36","#4A3324");c.beginPath();c.ellipse(tx,tt,18*cm,3.5*cm,0,0,7);c.fill();
  c.fillStyle="#9E1420";c.fillRect(tx-15*cm,tt-6*cm,20*cm,3*cm);c.fillStyle="#E9E1D4";c.fillRect(tx-14*cm,tt-9*cm,18*cm,3*cm);
  c.fillStyle=grad(c,tx+4*cm,0,tx+16*cm,0,"#F7F3EC","#D9D2C6");c.beginPath();c.ellipse(tx+10*cm,tt-10*cm,7*cm,10*cm,0,0,7);c.fill();
  c.strokeStyle="#6B5A44";c.lineWidth=.6*cm;[[-9,-38],[3,-46],[12,-34]].forEach(([dx,dy])=>{c.beginPath();c.moveTo(tx+10*cm,tt-18*cm);c.quadraticCurveTo(tx+(10+dx/2)*cm,tt+(dy/2-18)*cm,tx+(10+dx)*cm,tt+(dy-10)*cm);c.stroke()});
  c.fillStyle="rgba(17,17,17,.7)";c.font="600 22px 'DM Sans', sans-serif";c.textAlign="left";c.fillText("BENDITA GALERIA",22,H-24);c.textAlign="right";c.fillStyle="rgba(255,255,255,.85)";c.fillText(SIZES[SZ][2],W-22,H-24)}
const num=s=>String(s).padStart(4,"0"),title=(m,s)=>U.names[m]+" "+U.no+" "+num(s);
const ATL={"selva":"Atelier Selva","musica":"Atelier Vinil","carnaval":"Atelier Confete","pop": "Atelier Cereja", "urbana": "Atelier Muro", "desenho": "Atelier Grafite", "danca": "Atelier Compasso", "pinturas": "Atelier Fim de Tarde", "rio": "Atelier Fim de Tarde", "porto": "Atelier Fim de Tarde", "minimal": "Atelier Silêncio", "abstratos": "Atelier Silêncio", "moda": "Atelier Cetim", "surreal": "Atelier Lua", "mistica": "Atelier Lua"};const OBRAS=__OBRAS__,CATS={selva:{pt:"Selva Bendita · tropical",en:"Selva Bendita · tropical",es:"Selva Bendita · tropical",fr:"Selva Bendita · tropical",de:"Selva Bendita · tropisch",it:"Selva Bendita · tropicale"},pop:{pt:"Pop Art",en:"Pop Art",es:"Pop Art",fr:"Pop Art",de:"Pop Art",it:"Pop Art"},urbana:{pt:"Arte urbana · preto e branco",en:"Urban art · black & white",es:"Arte urbano · blanco y negro",fr:"Art urbain · noir et blanc",de:"Urban Art · Schwarz-Weiß",it:"Arte urbana · bianco e nero"},desenho:{pt:"Desenho de atelier",en:"Atelier drawings",es:"Dibujo de taller",fr:"Dessins d'atelier",de:"Atelierzeichnungen",it:"Disegni d'atelier"},musica:{pt:"Música",en:"Music",es:"Música",fr:"Musique",de:"Musik",it:"Musica"},carnaval:{pt:"Carnaval",en:"Carnival",es:"Carnaval",fr:"Carnaval",de:"Karneval",it:"Carnevale"},danca:{pt:"Dança",en:"Dance",es:"Danza",fr:"Danse",de:"Tanz",it:"Danza"},pinturas:{pt:"Cenas e cores",en:"Scenes & colour",es:"Escenas y color",fr:"Scènes et couleurs",de:"Szenen & Farben",it:"Scene e colori"},moda:{pt:"Moda",en:"Fashion",es:"Moda",fr:"Mode",de:"Mode",it:"Moda"},rio:{pt:"Rio de Janeiro",en:"Rio de Janeiro",es:"Río de Janeiro",fr:"Rio de Janeiro",de:"Rio de Janeiro",it:"Rio de Janeiro"},abstratos:{pt:"Abstratos",en:"Abstract",es:"Abstractos",fr:"Abstraits",de:"Abstrakt",it:"Astratti"},porto:{pt:"Porto",en:"Porto",es:"Oporto",fr:"Porto",de:"Porto",it:"Porto"},mistica:{pt:"Místicos",en:"Mystic",es:"Místicos",fr:"Mystiques",de:"Mystisch",it:"Mistici"},surreal:{pt:"Surreal",en:"Surreal",es:"Surreal",fr:"Surréaliste",de:"Surreal",it:"Surreale"},minimal:{pt:"Minimalistas",en:"Minimalist",es:"Minimalistas",fr:"Minimalistes",de:"Minimalistisch",it:"Minimalisti"}};
const NOVN={pt:"Novidades",en:"New works",es:"Novedades",fr:"Nouveautés",de:"Neu",it:"Novità"};const NOVAS=["gatos-glam-rock","reggae-ao-por-do-sol","a-cruzeta-vermelha","ribeira-dourada","o-azulejo-unico","pescadores-de-copacabana","gesto-vermelho","por-do-sol-no-arpoador","azulejo-interrompido","arcos-de-ouro","colinas-ao-sol","linha-de-ouro","vermelho-profundo"];
const catName=c=>c==="novas"?(NOVN[LANG==="br"?"pt":LANG]||NOVN.pt):(CATS[c]||{})[LANG==="br"?"pt":LANG]||CATS[c].pt;
const IMGS={};function imgOf(id){if(!IMGS[id]){const im=new Image();im.src="/galeria/obras/"+id+".jpg";IMGS[id]=im}return IMGS[id]}
function drawImg(c,im,x,y,w,h,cover){if(!im.naturalWidth)return;const r=(cover?Math.max:Math.min)(w/im.naturalWidth,h/im.naturalHeight),iw=im.naturalWidth*r,ih=im.naturalHeight*r;c.drawImage(im,x+(w-iw)/2,y+(h-ih)/2,iw,ih)}
/* a obra dentro da moldura: imagem fixa ou obra gerada pelo jogo */
function drawWork(c,x,y,w,h){if(CUR.o){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();drawImg(c,imgOf(CUR.o),x,y,w,h,true);c.restore()}else{S=CUR.m;SEED=CUR.s;sq(c,x,y,w,h)}}
function grid(){const g=$("#gal");g.innerHTML="";const order=["selva","novas","moda","desenho","pop","urbana","musica","carnaval","danca","pinturas","porto","rio","mistica","surreal","minimal","abstratos"];
  order.forEach(cat=>{const h=document.createElement("div");h.className="lbl2";h.style.gridColumn="1/-1";h.textContent=catName(cat);g.appendChild(h);
    (cat==="novas"?NOVAS.map(id=>OBRAS.find(o=>o.id===id)).filter(Boolean):OBRAS.filter(o=>o.c===cat)).forEach(o=>{const b=document.createElement("button");b.type="button";
      b.innerHTML=`<div class="fr"><img src="/galeria/obras/${o.id}.jpg" alt="${o.t}" loading="lazy" style="display:block;width:100%;aspect-ratio:${o.w}/${o.h};object-fit:cover;background:#FCFBF8;border:14px solid #FCFBF8;box-sizing:border-box"></div><span class="nm">${o.t}</span><small style="display:block;color:#5A0F24;letter-spacing:.04em">${ATL[o.c]||""}</small><small>${U.from}</small>`;
      b.addEventListener("click",()=>openO(o.id));g.appendChild(b)})});
  /* acervo: obras abstratas geradas pelo jogo, numeradas */
  Object.entries(ACERVO).forEach(([m,list])=>{m=+m;const h=document.createElement("div");h.className="lbl2";h.style.gridColumn="1/-1";h.textContent=U.names[m]+U.acervo;g.appendChild(h);
  list.forEach(s=>{const b=document.createElement("button");b.type="button";b.innerHTML=`<div class="fr"><canvas width="300" height="424"></canvas></div><span class="nm">${title(m,s)}</span><small>${U.from}</small>`;
    paint(b.querySelector("canvas"),m,s);b.addEventListener("click",()=>open(m,s,false));g.appendChild(b)})})}
let CUR=null,SZ=1;const ACERVO=__ACERVO__;
function sizes(){$("#sizes").innerHTML=SIZES.map((z,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===SZ}"><span><b>${z[0]}</b><em>${z[2]}</em></span><b>${z[1]} €</b></button>`).join("")}
$("#sizes").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;SZ=+b.dataset.i;sizes();room()});
function pvShow(){const cv=$("#pv");if(CUR.o){const l=LAND();if(cv.width!==(l?735:520)){cv.width=l?735:520;cv.height=l?520:735}}else if(cv.width!==520){cv.width=520;cv.height=735}const c=cv.getContext("2d");c.fillStyle="#FCFBF8";c.fillRect(0,0,cv.width,cv.height);if(CUR.o){const im=imgOf(CUR.o);const go=()=>{c.fillStyle="#FCFBF8";c.fillRect(0,0,cv.width,cv.height);drawImg(c,im,0,0,cv.width,cv.height,true);room()};im.complete?go():im.addEventListener("load",go,{once:true})}else paint(cv,CUR.m,CUR.s)}
function LAND(){const o=CUR&&CUR.o&&OBRAS.find(x=>x.id===CUR.o);return !!(o&&o.w>o.h)}
const GEVS={};function GEV(id,k){if(!id)return;const c=GEVS[id]||[0,0];c[k]++;GEVS[id]=c}
function gevSend(){const ks=Object.keys(GEVS);if(!ks.length)return;const b=JSON.stringify({v:GEVS,d:window.bcDono?1:0});for(const k of ks)delete GEVS[k];try{navigator.sendBeacon(API+"/galeria/ev",new Blob([b],{type:"text/plain"}))}catch(e){}}
addEventListener("pagehide",gevSend);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")gevSend()});
function openO(id){const o=OBRAS.find(x=>x.id===id);if(!o)return;GEV(id,0);CUR={o:id,t:o.t};$("#oney").textContent=(ATL[o.c]?ATL[o.c]+" · ":"")+catName(o.c);$("#onen").textContent=o.t;$("#onet").textContent="";sizes();show("one");pvShow();room();history.replaceState(null,"","?o="+id)}
function open(m,s,mine){CUR={m,s,t:title(m,s)};$("#oney").textContent=mine?U.yours:U.eyebrow;$("#onen").textContent=title(m,s);$("#onet").textContent=U.tags[m];sizes();show("one");pvShow();room();history.replaceState(null,"","?m="+m+"&s="+s)}
$("#back").addEventListener("click",()=>{history.replaceState(null,"",location.pathname);show("list")});
$("#buy").addEventListener("click",async()=>{const b=$("#buy");b.disabled=true;const body=CUR.o?{o:CUR.o,t:SIZES[SZ][0],lang:LANG}:{m:CUR.m,s:CUR.s,t:SIZES[SZ][0],lang:LANG};
  try{if(CUR&&CUR.o){GEV(CUR.o,1);gevSend()}const r=await fetch(API+"/galeria/comprar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const o=await r.json();if(o.url){try{window.bcEv&&bcEv("galeria")}catch(x){}location.href=o.url;return}toast(U.err)}catch(e){toast(U.err)}b.disabled=false});
/* ficheiro para imprimir: papel creme, obra inteira ao centro, legenda pequena por baixo */
const PX={"A4":[2480,3508],"A3":[2923,4134],"50x70":[2953,4134]};
function printFile(t,label,draw,land){const [W,H]=land?[...(PX[t]||PX.A3)].reverse():PX[t]||PX.A3,cv=document.createElement("canvas");cv.width=W;cv.height=H;const c=cv.getContext("2d");
  c.fillStyle="#FBF8F2";c.fillRect(0,0,W,H);const mg=Math.round(W*.06),bt=Math.round(W*.09),aw=W-2*mg,ah=H-mg-bt;draw(c,mg,mg,aw,ah);
  c.fillStyle="#6B5E57";c.textAlign="center";c.font=`500 ${Math.round(W*.0125)}px "DM Sans", sans-serif`;c.fillText((label+" · Bendita Galeria · Bendito Closet · "+new Date().getFullYear()).toUpperCase(),W/2,H-bt*.42);
  return cv}
const b64=s=>{s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";return Uint8Array.from(atob(s),ch=>ch.charCodeAt(0))};
async function unlock(id,k){const buf=new Uint8Array(await (await fetch("/galeria/obras/"+id+".bin",{cache:"no-cache"})).arrayBuffer());
  const key=await crypto.subtle.importKey("raw",b64(k),"AES-GCM",false,["decrypt"]);const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:buf.slice(0,12)},key,buf.slice(12));
  const im=new Image();im.src=URL.createObjectURL(new Blob([plain],{type:"image/jpeg"}));await im.decode();return im}
function deliver3(draw,iw,ih,name){const cv=document.createElement("canvas");cv.width=2500;cv.height=3000;const c=cv.getContext("2d");c.fillStyle="#FBF8F2";c.fillRect(0,0,2500,3000);
  const k=Math.min(2340/iw,2840/ih),w=Math.round(iw*k),h=Math.round(ih*k);c.save();c.translate((2500-w)/2,(3000-h)/2);draw(c,w,h);c.restore();
  cv.toBlob(b=>{const a=$("#pdl3");a.href=URL.createObjectURL(b);a.download=name;a.hidden=false;$("#pdl3h").hidden=false},"image/jpeg",.95)}
function deliver2(draw,iw,ih,name){const k=3000/Math.max(iw,ih),cv=document.createElement("canvas");cv.width=Math.round(iw*k);cv.height=Math.round(ih*k);const c=cv.getContext("2d");c.fillStyle="#FCFBF8";c.fillRect(0,0,cv.width,cv.height);draw(c,cv.width,cv.height);
  cv.toBlob(b=>{const a=$("#pdl2");a.href=URL.createObjectURL(b);a.download=name;a.hidden=false;$("#pdl2h").hidden=false},"image/jpeg",.95)}
function deliver(cv,name,label){cv.toBlob(b=>{const u=URL.createObjectURL(b),a=$("#pdl");a.href=u;a.download=name;a.hidden=false;const im=$("#pimg");im.src=u;im.hidden=false;$("#pst").textContent=label},"image/jpeg",.95)}
async function entregarObra(o){const w=OBRAS.find(x=>x.id===o.o);if(!o.k){$("#pst").textContent=U.notpaid;return}const im=await unlock(o.o,o.k);
      deliver(printFile(o.t,w.t,(c,x,y,ww,hh)=>drawImg(c,im,x,y,ww,hh,false),w.w>w.h),"bendita-galeria-"+o.o+"-"+o.t+".jpg",w.t+" · "+o.t);
      deliver2((c,ww,hh)=>c.drawImage(im,0,0,ww,hh),im.naturalWidth,im.naturalHeight,"bendita-galeria-"+o.o+"-3000px.jpg");
      deliver3((c,ww,hh)=>c.drawImage(im,0,0,ww,hh),im.naturalWidth,im.naturalHeight,"bendita-galeria-"+o.o+"-moldura-25x30.jpg")}
/* Obra de presente para quem se inscreve (pop-up dos 10% ou conta nova): escolhe uma de 6 e descarrega em alta resolução (17/12/2026) */
const PRESENTE=["batom-pop","arco-e-sol","esplanada-ao-por-do-sol","perolas-da-lua","aquarela-organica","flores-na-toalha"];
const PT_TXT={pt:["Um presente para si","Escolha uma obra da Bendita Galeria. É sua, em alta resolução, para descarregar e imprimir onde quiser, até 50 × 70. Não enviamos a obra impressa.","Quero esta","Este presente já foi usado ou não existe."],br:["Um presente para você","Escolha uma obra da Bendita Galeria. É sua, em alta resolução, para baixar e imprimir onde quiser, até 50 × 70. Não enviamos a obra impressa.","Quero esta","Este presente já foi usado ou não existe."],en:["A gift for you","Pick a work from the Bendita Gallery. It's yours, in high resolution, to download and print wherever you like, up to 50 × 70. We don't send a printed copy.","I want this one","This gift has already been used or doesn't exist."],es:["Un regalo para ti","Elige una obra de la Bendita Galería. Es tuya, en alta resolución, para descargar e imprimir donde quieras, hasta 50 × 70. No enviamos la obra impresa.","Quiero esta","Este regalo ya se ha usado o no existe."],fr:["Un cadeau pour vous","Choisissez une œuvre de la Bendita Galerie. Elle est à vous, en haute résolution, à télécharger et imprimer où vous voulez, jusqu'en 50 × 70. Nous n'envoyons pas l'œuvre imprimée.","Je veux celle-ci","Ce cadeau a déjà été utilisé ou n'existe pas."],de:["Ein Geschenk für dich","Wähle ein Werk aus der Bendita Galerie. Es gehört dir, in hoher Auflösung, zum Herunterladen und Drucken, wo du willst, bis 50 × 70. Wir verschicken kein gedrucktes Werk.","Dieses will ich","Dieses Geschenk wurde schon benutzt oder existiert nicht."],it:["Un regalo per te","Scegli un'opera della Bendita Galleria. È tua, in alta risoluzione, da scaricare e stampare dove vuoi, fino a 50 × 70. Non spediamo l'opera stampata.","Voglio questa","Questo regalo è già stato usato o non esiste."]};
async function presente(tok){const T2=PT_TXT[LANG]||PT_TXT.pt;
  const pedir=async o=>{const r=await fetch(API+"/galeria/presente",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(o?{t:tok,o}:{t:tok})});return r.json()};
  let r0={};try{r0=await pedir()}catch(e){}
  if(r0.o&&r0.k){show("paid");await (document.fonts?document.fonts.ready:Promise.resolve());await entregarObra(r0);return}
  grid();const g=$("#gal");const box=document.createElement("div");box.style.cssText="grid-column:1/-1;background:#F3ECE3;border:1px solid #E2D8CC;padding:18px;margin-bottom:18px;text-align:center";
  if(!r0.ok){box.innerHTML=`<p>${T2[3]}</p>`;g.prepend(box);return}
  box.innerHTML=`<h2 style="font:400 30px 'Bodoni Moda',Georgia,serif;margin:0 0 6px">${T2[0]}</h2><p style="margin:0 0 14px">${T2[1]}</p><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px" id="presg"></div>`;
  g.prepend(box);scrollTo({top:box.getBoundingClientRect().top+scrollY-90});
  $("#presg").innerHTML=PRESENTE.map(id=>{const o=OBRAS.find(x=>x.id===id);return o?`<button type="button" data-pres="${id}" style="background:none;border:0;padding:0;cursor:pointer;font:inherit"><img src="/galeria/obras/${id}.jpg" alt="" style="width:100%;aspect-ratio:3/4;object-fit:cover;border:8px solid #FCFBF8;box-sizing:border-box"><span style="display:block;margin:4px 0 2px">${o.t}</span><small style="text-decoration:underline">${T2[2]}</small></button>`:""}).join("");
  $("#presg").addEventListener("click",async e=>{const b=e.target.closest("[data-pres]");if(!b)return;const r=await pedir(b.dataset.pres);if(r.o&&r.k){show("paid");await (document.fonts?document.fonts.ready:Promise.resolve());await entregarObra(r)}else alert(T2[3])})}
/* Campanha Closet da Dani (27/12/2026): quem compra uma peça do closet escolhe uma obra da Selva Bendita; a Marianna imprime em 30 × 40 e envia com a encomenda */
const SELVA=["selva-tucano","selva-arara-azul","selva-beija-flor","selva-onca-pintada","selva-mico-leao","selva-papagaios","selva-vitoria-regia","selva-flamingos"];
const SV_TXT={pt:["O seu presente","Obrigada por comprar no Closet da Dani! Escolha uma obra da coleção Selva Bendita: vamos imprimi-la em 30 × 40 cm e enviá-la consigo, junto com a encomenda.","Quero esta","Obrigada! Vamos imprimir esta obra em 30 × 40 cm e enviá-la com a sua encomenda:","Este presente já foi usado ou não existe."],
br:["Seu presente","Obrigada por comprar no Closet da Dani! Escolha uma obra da coleção Selva Bendita: vamos imprimir em 30 × 40 cm e enviar junto com a sua encomenda.","Quero esta","Obrigada! Vamos imprimir esta obra em 30 × 40 cm e enviar com a sua encomenda:","Este presente já foi usado ou não existe."],
en:["Your gift","Thank you for buying from Closet da Dani! Pick a work from the Selva Bendita collection: we'll print it at 30 × 40 cm and send it with your order.","I want this one","Thank you! We'll print this work at 30 × 40 cm and send it with your order:","This gift has already been used or doesn't exist."],
es:["Tu regalo","¡Gracias por comprar en el Closet da Dani! Elige una obra de la colección Selva Bendita: la imprimiremos en 30 × 40 cm y te la enviaremos con tu pedido.","Quiero esta","¡Gracias! Imprimiremos esta obra en 30 × 40 cm y la enviaremos con tu pedido:","Este regalo ya se ha usado o no existe."],
fr:["Votre cadeau","Merci pour votre achat dans le Closet da Dani ! Choisissez une œuvre de la collection Selva Bendita : nous l'imprimerons en 30 × 40 cm et l'enverrons avec votre commande.","Je veux celle-ci","Merci ! Nous imprimerons cette œuvre en 30 × 40 cm et l'enverrons avec votre commande :","Ce cadeau a déjà été utilisé ou n'existe pas."],
de:["Dein Geschenk","Danke für deinen Kauf im Closet da Dani! Wähle ein Werk aus der Kollektion Selva Bendita: Wir drucken es in 30 × 40 cm und schicken es mit deiner Bestellung.","Dieses möchte ich","Danke! Wir drucken dieses Werk in 30 × 40 cm und schicken es mit deiner Bestellung:","Dieses Geschenk wurde schon eingelöst oder existiert nicht."],
it:["Il tuo regalo","Grazie per aver acquistato nel Closet da Dani! Scegli un'opera della collezione Selva Bendita: la stamperemo in 30 × 40 cm e la spediremo con il tuo ordine.","Voglio questa","Grazie! Stamperemo quest'opera in 30 × 40 cm e la spediremo con il tuo ordine:","Questo regalo è già stato usato o non esiste."]};
async function selvaPresente(tok){const T2=SV_TXT[LANG]||SV_TXT.pt;
  const pedir=async o=>{const r=await fetch(API+"/galeria/selva",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(o?{t:tok,o}:{t:tok})});return r.json()};
  let r0={};try{r0=await pedir()}catch(e){}
  grid();const g=$("#gal");const box=document.createElement("div");box.style.cssText="grid-column:1/-1;background:#F3ECE3;border:1px solid #E2D8CC;padding:18px;margin-bottom:18px;text-align:center";g.prepend(box);
  const feito=o=>{const ob=OBRAS.find(x=>x.id===o)||{t:o};box.innerHTML=`<h2 style="font:400 30px 'Bodoni Moda',Georgia,serif;margin:0 0 6px">${T2[0]}</h2><p>${T2[3]}</p><img src="/galeria/obras/${o}.jpg" alt="" style="width:min(320px,80%);border:10px solid #FCFBF8;box-sizing:border-box"><p style="margin:8px 0 0"><b>${ob.t}</b></p>`};
  if(!r0.ok){box.innerHTML=`<p>${T2[4]}</p>`;return}
  if(r0.o){feito(r0.o);scrollTo({top:box.getBoundingClientRect().top+scrollY-90});return}
  box.innerHTML=`<h2 style="font:400 30px 'Bodoni Moda',Georgia,serif;margin:0 0 6px">${T2[0]}</h2><p style="margin:0 0 14px">${T2[1]}</p><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px" id="selg"></div>`;
  scrollTo({top:box.getBoundingClientRect().top+scrollY-90});
  $("#selg").innerHTML=SELVA.map(id=>{const o=OBRAS.find(x=>x.id===id);return o?`<button type="button" data-sel="${id}" style="background:none;border:0;padding:0;cursor:pointer;font:inherit"><img src="/galeria/obras/${id}.jpg" alt="" style="width:100%;aspect-ratio:2/3;object-fit:cover;border:8px solid #FCFBF8;box-sizing:border-box"><span style="display:block;margin:4px 0 2px">${o.t}</span><small style="text-decoration:underline">${T2[2]}</small></button>`:""}).join("");
  $("#selg").addEventListener("click",async e=>{const b=e.target.closest("[data-sel]");if(!b)return;const r=await pedir(b.dataset.sel);if(r.ok&&r.o){feito(r.o);scrollTo({top:box.getBoundingClientRect().top+scrollY-90})}else box.innerHTML=`<p>${T2[4]}</p>`})}
async function paid(id){show("paid");
  try{const r=await fetch(API+"/galeria/ficheiro",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({s:id,lang:LANG})});const o=await r.json();
    if(!o.ok){$("#pst").textContent=U.notpaid;return}
    await (document.fonts?document.fonts.ready:Promise.resolve());
    if(o.o){await entregarObra(o)}
    else{deliver(printFile(o.t,title(o.m,o.s),(c,x,y,ww,hh)=>{S=o.m;SEED=o.s;const d=Math.min(ww,hh),k=d/760;c.save();c.translate(x+(ww-d)/2,y+(hh-d)/2);c.scale(k,k);art(c,0,0,760,760);c.restore()}),"bendita-galeria-"+num(o.s)+"-"+o.t+".jpg",title(o.m,o.s)+" · "+o.t);
      deliver2((c,ww)=>{S=o.m;SEED=o.s;const k=ww/760;c.save();c.scale(k,k);art(c,0,0,760,760);c.restore()},3000,3000,"bendita-galeria-"+num(o.s)+"-3000px.jpg");
      deliver3((c,ww)=>{S=o.m;SEED=o.s;const k=ww/760;c.save();c.scale(k,k);art(c,0,0,760,760);c.restore()},3000,3000,"bendita-galeria-"+num(o.s)+"-moldura-25x30.jpg")}}
  catch(e){$("#pst").textContent=U.notpaid}}
/* ligação de configuração da dona: grava as chaves das obras no servidor (só a primeira gravação vale) */
if(location.hash.startsWith("#chaves=")){(async()=>{let ok=0,n=0,err="";try{const K=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(8).replace(/-/g,"+").replace(/_/g,"/")))));
  for(const [o,k] of Object.entries(K)){n++;try{const r=await fetch(API+"/galeria/chave",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({o,k})});const j=await r.json();if(j.ok||j.existe)ok++;else err=JSON.stringify(j)}catch(e){err=String(e)}}}catch(e){err=String(e)}
  history.replaceState(null,"",location.pathname);alert("Bendita Galeria: "+ok+" de "+n+" obras prontas a vender."+(err?" Erro: "+err:""))})()}
const pid=qs.get("pago");
if(pid&&/^cs_(live|test)_[A-Za-z0-9]{20,}$/.test(pid))paid(pid);
else if(/^[A-Za-z0-9_-]{20,64}$/.test(qs.get("presente")||""))presente(qs.get("presente"));
else if(/^[A-Za-z0-9_-]{20,64}$/.test(qs.get("selva")||""))selvaPresente(qs.get("selva"));
else{grid();const oo=qs.get("o"),mm=qs.get("m"),ss=+qs.get("s");if(oo)openO(oo);else if(mm!==null&&+mm>=0&&+mm<6&&ss>0)open(+mm,ss,qs.get("meu")==="1")}
document.fonts&&document.fonts.ready.then(()=>{if(CUR&&!$("#one").hidden){pvShow();room()}});
})();
</script>
</body>
</html>
'''
html = (PAGE.replace("__CSS__", css).replace("__EXTRA__", EXTRA).replace("__HEADTAIL__", headtail).replace("__FOOT__", foot)
        .replace("__LANGSEL__", LANGSEL).replace("__L__", json.dumps(G, ensure_ascii=False)).replace("__LOC__", json.dumps(oi.LOCALE))
        .replace("__SW__", json.dumps(ai.SW)).replace("__SEEDS__", json.dumps(SEEDS)).replace("__SIZES__", json.dumps(SIZES, ensure_ascii=False))
        .replace("__LANGLINE__", LANGLINE).replace("__OBRAS__", json.dumps(OBRAS_META, ensure_ascii=False)).replace("__LDGAL__", LDGAL).replace("__ART__", ART).replace("__ACERVO__", json.dumps(ACERVO)))
os.makedirs("galeria", exist_ok=True)
open("galeria/index.html", "w", encoding="utf-8").write(html)
print(len(html))
