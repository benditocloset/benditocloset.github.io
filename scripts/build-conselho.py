# Gera conselho/index.html: "O conselho da Dona Bendita" (já se priorizou hoje?)
import re, json, os, importlib.util
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
src = open('estilo/index.html', encoding='utf-8').read()
css = re.search(r'(@font-face[\s\S]*?\[hidden\]\{display:none!important\})', src).group(1)
headtail = re.search(r'(<link rel="stylesheet" href="/maison.css[^\n]*\n<script>\(function\(\)\{var H[^\n]*</script>)', src).group(1)
foot = re.search(r'(<footer>[^\n]*</footer>)', src).group(1)
_sp = importlib.util.spec_from_file_location("oi", "scripts/oraculo_i18n.py"); oi = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(oi)
LANGSEL = "".join(f'<option value="{k}">{v}</option>' for k, v in oi.LANGS)

T = {}
T["pt"] = {
 "title":"O conselho da Dona Bendita · Bendito Closet","nav":"Oráculo","eyebrow":"Novo · O conselho da Dona Bendita","h1a":"Já se priorizou","h1b":"hoje?",
 "lead":"Há quanto tempo namora aquela peça? Conte à Dona Bendita e receba o seu conselho, com uma autorização oficial para deixar de esperar pelo momento certo.",
 "todayk":"O conselho de hoje","start":"Pedir o meu conselho →",
 "q1":"Qual é a peça que anda a namorar?","q1fav":"As suas favoritas","q1bags":"Malas e bolsas","q1ele":"Unissex · nele","q1all":"Todas as peças","q1none":"Ainda não escolhi: quero só o conselho",
 "q2":"Há quanto tempo a namora?","t":["Há dias","Há semanas","Há meses","Há anos"],
 "q3":"O que a faz esperar?","o":["O preço","A culpa","O que os outros vão dizer","O momento certo"],
 "ti":["Há dias? Ainda está no início do namoro.","Há semanas? Já não é capricho, é desejo.","Há meses? Esse namoro já merece ficar oficial.","Há anos? Chega de namorar a vitrine."],
 "oa":["O preço assusta? Em segunda mão, a mesma marca custa uma fração. Faça as contas com calma: se cabe no bolso sem apertar o mês, não é loucura, é escolha.","A culpa veste mal. Quantas vezes já disse sim a todos menos a si? Uma peça que vai usar durante anos não é capricho: é cuidado consigo.","Quem vai usar é você. A opinião dos outros não entra no seu armário: escolha o que a faz sentir-se bem ao espelho.","O momento certo é só uma desculpa bem vestida. Ele não chega sozinho: é você que o escolhe."],
 "piece":"E a peça que escolheu, {p}, continua à sua espera.","rule":"Uma regra da Dona Bendita: só se couber no bolso, sem dívidas e sem culpa.",
 "resk":"O conselho da Dona Bendita","resh1":"Pode deixar de","resh2":"esperar.",
 "see":"Ver a peça","save":"Guardar para o story","share":"Desafiar uma amiga","again":"Pedir outro conselho","back":"← Voltar",
 "cvbrand":"O CONSELHO DA DONA BENDITA","cvk":"AUTORIZAÇÃO OFICIAL","cv1":"Está autorizada","cv2":"a deixar de namorar a vitrine.","cvstamp":"APROVADO · DONA BENDITA","cvcta":"Peça o seu em benditocloset.pt/conselho","cvnone":"O momento certo é agora.",
 "file":"o-meu-conselho-bendito.png","saved":"Imagem pronta! Publique no story e marque @benditocloset.pt","sharetxt":"A Dona Bendita autorizou-me a deixar de namorar a vitrine. Já se priorizou hoje?","copied":"Link copiado. Cole na conversa com a sua amiga.",
 "fun":"Só por diversão: a Dona Bendita aconselha, quem decide é você.","aria":"A minha autorização da Dona Bendita",
 "daily":["Hoje, a primeira da lista é você.","Use a peça boa num dia normal. Os dias normais também merecem.","Diga sim a um desejo pequeno, sem pedir desculpa.","Pare de guardar o perfume para ocasiões especiais.","Marque um café consigo mesma.","Troque um «um dia» por uma data.","Vista-se para a mulher que quer ser, não para a que tem pressa.","Faça uma coisa só porque lhe apetece.","O seu desejo não precisa de justificação.","Cuide de si como cuida dos outros.","Escolha devagar. Hoje não há pressa.","Dê-se um elogio antes de sair de casa.","Não espere pelo momento certo: crie-o.","Hoje, o espelho está do seu lado."]
}
T["br"] = dict(T["pt"], **{
 "lead":"Há quanto tempo você namora aquela peça? Conte para a Dona Bendita e receba o seu conselho, com uma autorização oficial para parar de esperar o momento certo.",
 "q1":"Qual é a peça que você está namorando?","q1fav":"Suas favoritas","q1ele":"Unissex · nele","q1all":"Todas as peças","q1none":"Ainda não escolhi: quero só o conselho",
 "q2":"Há quanto tempo você namora essa peça?","q3":"O que faz você esperar?",
 "ti":["Há dias? Ainda está no começo do namoro.","Há semanas? Já não é capricho, é desejo.","Há meses? Esse namoro já merece ficar oficial.","Há anos? Chega de namorar a vitrine."],
 "oa":["O preço assusta? De segunda mão, a mesma marca custa uma fração. Faça as contas com calma: se cabe no bolso sem apertar o mês, não é loucura, é escolha.","A culpa veste mal. Quantas vezes você já disse sim para todo mundo menos para você? Uma peça que vai usar por anos não é capricho: é cuidado com você.","Quem vai usar é você. A opinião dos outros não entra no seu armário: escolha o que te faz se sentir bem no espelho.","O momento certo é só uma desculpa bem vestida. Ele não chega sozinho: é você que escolhe."],
 "piece":"E a peça que você escolheu, {p}, continua te esperando.","resh1":"Pode parar de",
 "save":"Salvar para o story","cv2":"a parar de namorar a vitrine.","cvcta":"Peça o seu em benditocloset.pt/conselho","file":"meu-conselho-bendito.png",
 "sharetxt":"A Dona Bendita me autorizou a parar de namorar a vitrine. Você já se priorizou hoje?","aria":"Minha autorização da Dona Bendita",
 "daily":["Hoje, a primeira da lista é você.","Use a peça boa num dia comum. Os dias comuns também merecem.","Diga sim a um desejo pequeno, sem pedir desculpa.","Pare de guardar o perfume para ocasiões especiais.","Marque um café com você mesma.","Troque um \"um dia\" por uma data.","Vista-se para a mulher que você quer ser, não para a que está com pressa.","Faça uma coisa só porque deu vontade.","O seu desejo não precisa de justificativa.","Cuide de você como cuida dos outros.","Escolha devagar. Hoje não tem pressa.","Faça um elogio a você antes de sair de casa.","Não espere o momento certo: crie o seu.","Hoje, o espelho está do seu lado."]})
T["en"] = {
 "title":"Dona Bendita's advice · Bendito Closet","nav":"Oracle","eyebrow":"New · Dona Bendita's advice","h1a":"Have you put yourself first","h1b":"today?",
 "lead":"How long have you been eyeing that piece? Tell Dona Bendita and get her advice, plus an official permission to stop waiting for the right moment.",
 "todayk":"Today's advice","start":"Get my advice →",
 "q1":"Which piece have you been eyeing?","q1fav":"Your favourites","q1bags":"Bags","q1ele":"Unisex · on him","q1all":"All pieces","q1none":"I haven't chosen yet: just the advice",
 "q2":"How long have you been eyeing it?","t":["For days","For weeks","For months","For years"],
 "q3":"What's holding you back?","o":["The price","Guilt","What others will say","The right moment"],
 "ti":["For days? The romance is just starting.","For weeks? It's no longer a whim, it's desire.","For months? This romance deserves to go official.","For years? Time to stop staring at the window."],
 "oa":["Worried about the price? Pre-loved, the same brand costs a fraction. Do the maths calmly: if it fits your budget without squeezing the month, it isn't madness, it's a choice.","Guilt doesn't suit you. How often have you said yes to everyone but yourself? A piece you'll wear for years isn't a whim: it's taking care of yourself.","You're the one wearing it. Other people's opinions don't live in your wardrobe: choose what makes you feel good in the mirror.","The right moment is just a well-dressed excuse. It doesn't arrive on its own: you choose it."],
 "piece":"And the piece you chose, {p}, is still waiting for you.","rule":"One rule from Dona Bendita: only if it fits your budget, no debt and no guilt.",
 "resk":"Dona Bendita's advice","resh1":"You can stop","resh2":"waiting.",
 "see":"See the piece","save":"Save for your story","share":"Challenge a friend","again":"Ask for more advice","back":"← Back",
 "cvbrand":"DONA BENDITA'S ADVICE","cvk":"OFFICIAL PERMISSION","cv1":"You are allowed","cv2":"to stop staring at the window.","cvstamp":"APPROVED · DONA BENDITA","cvcta":"Get yours at benditocloset.pt/conselho","cvnone":"The right moment is now.",
 "file":"my-bendito-advice.png","saved":"Image ready! Post it on your story and tag @benditocloset.pt","sharetxt":"Dona Bendita gave me permission to stop staring at the shop window. Have you put yourself first today?","copied":"Link copied. Paste it in the chat with your friend.",
 "fun":"Just for fun: Dona Bendita advises, you decide.","aria":"My permission from Dona Bendita",
 "daily":["Today, you're first on the list.","Wear the good piece on an ordinary day. Ordinary days deserve it too.","Say yes to a small wish, without apologising.","Stop saving your perfume for special occasions.","Book a coffee date with yourself.","Swap a \"one day\" for a date.","Dress for the woman you want to be, not the one in a hurry.","Do something just because you feel like it.","Your wish doesn't need a justification.","Look after yourself the way you look after others.","Choose slowly. There's no rush today.","Pay yourself a compliment before leaving home.","Don't wait for the right moment: create it.","Today, the mirror is on your side."]
}
T["es"] = {
 "title":"El consejo de Dona Bendita · Bendito Closet","nav":"Oráculo","eyebrow":"Nuevo · El consejo de Dona Bendita","h1a":"¿Ya te has priorizado","h1b":"hoy?",
 "lead":"¿Cuánto tiempo llevas mirando esa prenda? Cuéntaselo a Dona Bendita y recibe su consejo, con un permiso oficial para dejar de esperar el momento perfecto.",
 "todayk":"El consejo de hoy","start":"Pedir mi consejo →",
 "q1":"¿Qué prenda llevas tiempo mirando?","q1fav":"Tus favoritas","q1bags":"Bolsos","q1ele":"Unisex · en él","q1all":"Todas las prendas","q1none":"Aún no he elegido: solo quiero el consejo",
 "q2":"¿Desde cuándo la miras?","t":["Desde hace días","Desde hace semanas","Desde hace meses","Desde hace años"],
 "q3":"¿Qué te hace esperar?","o":["El precio","La culpa","Lo que dirán","El momento perfecto"],
 "ti":["¿Días? El romance acaba de empezar.","¿Semanas? Ya no es capricho, es deseo.","¿Meses? Este romance merece hacerse oficial.","¿Años? Se acabó mirar el escaparate."],
 "oa":["¿Te asusta el precio? De segunda mano, la misma marca cuesta una fracción. Haz cuentas con calma: si cabe en tu bolsillo sin apretar el mes, no es una locura, es una elección.","La culpa no te queda bien. ¿Cuántas veces has dicho sí a todos menos a ti? Una prenda que usarás durante años no es un capricho: es cuidarte.","Quien la va a llevar eres tú. La opinión de los demás no entra en tu armario: elige lo que te hace sentir bien frente al espejo.","El momento perfecto es solo una excusa bien vestida. No llega solo: lo eliges tú."],
 "piece":"Y la prenda que elegiste, {p}, sigue esperándote.","rule":"Una regla de Dona Bendita: solo si cabe en tu bolsillo, sin deudas y sin culpa.",
 "resk":"El consejo de Dona Bendita","resh1":"Puedes dejar de","resh2":"esperar.",
 "see":"Ver la prenda","save":"Guardar para el story","share":"Retar a una amiga","again":"Pedir otro consejo","back":"← Volver",
 "cvbrand":"EL CONSEJO DE DONA BENDITA","cvk":"PERMISO OFICIAL","cv1":"Tienes permiso","cv2":"para dejar de mirar el escaparate.","cvstamp":"APROBADO · DONA BENDITA","cvcta":"Pide el tuyo en benditocloset.pt/conselho","cvnone":"El momento perfecto es ahora.",
 "file":"mi-consejo-bendito.png","saved":"¡Imagen lista! Publícala en tu story y etiqueta a @benditocloset.pt","sharetxt":"Dona Bendita me dio permiso para dejar de mirar el escaparate. ¿Ya te has priorizado hoy?","copied":"Enlace copiado. Pégalo en la conversación con tu amiga.",
 "fun":"Solo por diversión: Dona Bendita aconseja, tú decides.","aria":"Mi permiso de Dona Bendita",
 "daily":["Hoy, la primera de la lista eres tú.","Ponte la prenda buena un día cualquiera. Los días normales también lo merecen.","Di sí a un deseo pequeño, sin pedir perdón.","Deja de guardar el perfume para ocasiones especiales.","Queda para tomar un café contigo misma.","Cambia un «algún día» por una fecha.","Vístete para la mujer que quieres ser, no para la que tiene prisa.","Haz algo solo porque te apetece.","Tu deseo no necesita justificación.","Cuídate como cuidas a los demás.","Elige despacio. Hoy no hay prisa.","Hazte un cumplido antes de salir de casa.","No esperes el momento perfecto: créalo.","Hoy, el espejo está de tu lado."]
}
T["fr"] = {
 "title":"Le conseil de Dona Bendita · Bendito Closet","nav":"Oracle","eyebrow":"Nouveau · Le conseil de Dona Bendita","h1a":"Vous êtes-vous fait passer en premier","h1b":"aujourd'hui ?",
 "lead":"Depuis combien de temps lorgnez-vous cette pièce ? Confiez-vous à Dona Bendita et recevez son conseil, avec une autorisation officielle d'arrêter d'attendre le bon moment.",
 "todayk":"Le conseil du jour","start":"Recevoir mon conseil →",
 "q1":"Quelle pièce lorgnez-vous ?","q1fav":"Vos favoris","q1bags":"Sacs","q1ele":"Unisexe · sur lui","q1all":"Toutes les pièces","q1none":"Je n'ai pas encore choisi : juste le conseil",
 "q2":"Depuis combien de temps ?","t":["Quelques jours","Quelques semaines","Quelques mois","Des années"],
 "q3":"Qu'est-ce qui vous fait attendre ?","o":["Le prix","La culpabilité","Le regard des autres","Le bon moment"],
 "ti":["Quelques jours ? L'histoire ne fait que commencer.","Quelques semaines ? Ce n'est plus un caprice, c'est un désir.","Quelques mois ? Cette histoire mérite de devenir officielle.","Des années ? Il est temps d'arrêter de lécher la vitrine."],
 "oa":["Le prix vous fait peur ? En seconde main, la même marque coûte une fraction du prix. Faites vos comptes au calme : si cela rentre dans votre budget sans serrer le mois, ce n'est pas une folie, c'est un choix.","La culpabilité ne vous va pas. Combien de fois avez-vous dit oui à tout le monde sauf à vous ? Une pièce que vous porterez des années n'est pas un caprice : c'est prendre soin de vous.","C'est vous qui allez la porter. L'avis des autres n'entre pas dans votre dressing : choisissez ce qui vous fait du bien devant le miroir.","Le bon moment n'est qu'une excuse bien habillée. Il n'arrive pas tout seul : c'est vous qui le choisissez."],
 "piece":"Et la pièce que vous avez choisie, {p}, vous attend toujours.","rule":"Une règle de Dona Bendita : seulement si cela rentre dans votre budget, sans dettes et sans culpabilité.",
 "resk":"Le conseil de Dona Bendita","resh1":"Vous pouvez arrêter","resh2":"d'attendre.",
 "see":"Voir la pièce","save":"Enregistrer pour la story","share":"Défier une amie","again":"Demander un autre conseil","back":"← Retour",
 "cvbrand":"LE CONSEIL DE DONA BENDITA","cvk":"AUTORISATION OFFICIELLE","cv1":"Vous êtes autorisée","cv2":"à arrêter de lécher la vitrine.","cvstamp":"APPROUVÉ · DONA BENDITA","cvcta":"Recevez le vôtre sur benditocloset.pt/conselho","cvnone":"Le bon moment, c'est maintenant.",
 "file":"mon-conseil-bendito.png","saved":"Image prête ! Publiez-la en story et identifiez @benditocloset.pt","sharetxt":"Dona Bendita m'a autorisée à arrêter de lécher la vitrine. Et vous, vous êtes-vous fait passer en premier aujourd'hui ?","copied":"Lien copié. Collez-le dans la conversation avec votre amie.",
 "fun":"Juste pour s'amuser : Dona Bendita conseille, vous décidez.","aria":"Mon autorisation de Dona Bendita",
 "daily":["Aujourd'hui, la première sur la liste, c'est vous.","Portez la belle pièce un jour ordinaire. Les jours ordinaires le méritent aussi.","Dites oui à une petite envie, sans vous excuser.","Arrêtez de garder votre parfum pour les grandes occasions.","Prenez un café en tête-à-tête avec vous-même.","Remplacez un « un jour » par une date.","Habillez-vous pour la femme que vous voulez être, pas pour celle qui est pressée.","Faites quelque chose juste parce que vous en avez envie.","Votre désir n'a pas besoin de justification.","Prenez soin de vous comme vous prenez soin des autres.","Choisissez lentement. Aujourd'hui, rien ne presse.","Faites-vous un compliment avant de sortir.","N'attendez pas le bon moment : créez-le.","Aujourd'hui, le miroir est de votre côté."]
}
T["de"] = {
 "title":"Der Rat von Dona Bendita · Bendito Closet","nav":"Orakel","eyebrow":"Neu · Der Rat von Dona Bendita","h1a":"Hast du heute an","h1b":"dich gedacht?",
 "lead":"Wie lange schaust du schon nach diesem einen Teil? Erzähl es Dona Bendita und hol dir ihren Rat, mit einer offiziellen Erlaubnis, nicht länger auf den richtigen Moment zu warten.",
 "todayk":"Der Rat für heute","start":"Meinen Rat holen →",
 "q1":"Nach welchem Teil schaust du schon so lange?","q1fav":"Deine Favoriten","q1bags":"Taschen","q1ele":"Unisex · an ihm","q1all":"Alle Teile","q1none":"Noch nichts ausgesucht: nur den Rat",
 "q2":"Seit wann?","t":["Seit Tagen","Seit Wochen","Seit Monaten","Seit Jahren"],
 "q3":"Was hält dich zurück?","o":["Der Preis","Das schlechte Gewissen","Was die anderen sagen","Der richtige Moment"],
 "ti":["Seit Tagen? Die Romanze fängt gerade erst an.","Seit Wochen? Das ist keine Laune mehr, das ist Sehnsucht.","Seit Monaten? Diese Romanze darf offiziell werden.","Seit Jahren? Schluss mit dem Schaufensterbummel."],
 "oa":["Der Preis schreckt dich ab? Second-Hand kostet dieselbe Marke nur einen Bruchteil. Rechne in Ruhe nach: Wenn es ins Budget passt, ohne den Monat zu sprengen, ist es kein Wahnsinn, sondern eine Entscheidung.","Das schlechte Gewissen steht dir nicht. Wie oft hast du schon zu allen Ja gesagt, nur nicht zu dir? Ein Teil, das du jahrelang trägst, ist keine Laune: Es ist Selbstfürsorge.","Tragen wirst du es. Die Meinung der anderen hat in deinem Kleiderschrank nichts verloren: Wähl, was dir vor dem Spiegel guttut.","Der richtige Moment ist nur eine gut gekleidete Ausrede. Er kommt nicht von allein: Du wählst ihn."],
 "piece":"Und das Teil, das du ausgesucht hast, {p}, wartet noch auf dich.","rule":"Eine Regel von Dona Bendita: nur, wenn es ins Budget passt, ohne Schulden und ohne schlechtes Gewissen.",
 "resk":"Der Rat von Dona Bendita","resh1":"Du darfst aufhören","resh2":"zu warten.",
 "see":"Teil ansehen","save":"Für die Story speichern","share":"Eine Freundin herausfordern","again":"Neuen Rat holen","back":"← Zurück",
 "cvbrand":"DER RAT VON DONA BENDITA","cvk":"OFFIZIELLE ERLAUBNIS","cv1":"Du darfst ab sofort","cv2":"aufhören, nur ins Schaufenster zu schauen.","cvstamp":"GENEHMIGT · DONA BENDITA","cvcta":"Hol dir deinen auf benditocloset.pt/conselho","cvnone":"Der richtige Moment ist jetzt.",
 "file":"mein-bendito-rat.png","saved":"Bild fertig! Poste es in deiner Story und markiere @benditocloset.pt","sharetxt":"Dona Bendita hat mir erlaubt, nicht länger nur ins Schaufenster zu schauen. Hast du heute an dich gedacht?","copied":"Link kopiert. Füge ihn in den Chat mit deiner Freundin ein.",
 "fun":"Nur zum Spaß: Dona Bendita rät, du entscheidest.","aria":"Meine Erlaubnis von Dona Bendita",
 "daily":["Heute stehst du ganz oben auf der Liste.","Trag das gute Teil an einem ganz normalen Tag. Auch normale Tage verdienen es.","Sag Ja zu einem kleinen Wunsch, ohne dich zu entschuldigen.","Hör auf, dein Parfum für besondere Anlässe aufzuheben.","Verabrede dich zum Kaffee mit dir selbst.","Tausch ein „irgendwann“ gegen ein Datum.","Kleide dich für die Frau, die du sein willst, nicht für die, die es eilig hat.","Tu etwas, nur weil du Lust darauf hast.","Dein Wunsch braucht keine Rechtfertigung.","Kümmere dich um dich, wie du dich um andere kümmerst.","Wähle langsam. Heute gibt es keine Eile.","Mach dir ein Kompliment, bevor du aus dem Haus gehst.","Warte nicht auf den richtigen Moment: Schaff ihn dir.","Heute ist der Spiegel auf deiner Seite."]
}
T["it"] = {
 "title":"Il consiglio di Dona Bendita · Bendito Closet","nav":"Oracolo","eyebrow":"Novità · Il consiglio di Dona Bendita","h1a":"Ti sei messa al primo posto","h1b":"oggi?",
 "lead":"Da quanto tempo guardi quel capo? Raccontalo a Dona Bendita e ricevi il suo consiglio, con un permesso ufficiale per smettere di aspettare il momento giusto.",
 "todayk":"Il consiglio di oggi","start":"Chiedi il mio consiglio →",
 "q1":"Quale capo guardi da tempo?","q1fav":"I tuoi preferiti","q1bags":"Borse","q1ele":"Unisex · su di lui","q1all":"Tutti i capi","q1none":"Non ho ancora scelto: voglio solo il consiglio",
 "q2":"Da quanto tempo?","t":["Da giorni","Da settimane","Da mesi","Da anni"],
 "q3":"Cosa ti fa aspettare?","o":["Il prezzo","Il senso di colpa","Cosa diranno gli altri","Il momento giusto"],
 "ti":["Da giorni? La storia è appena cominciata.","Da settimane? Non è più un capriccio, è desiderio.","Da mesi? Questa storia merita di diventare ufficiale.","Da anni? Basta guardare la vetrina."],
 "oa":["Il prezzo ti spaventa? Di seconda mano, lo stesso marchio costa una frazione. Fai i conti con calma: se rientra nel budget senza stringere il mese, non è una follia, è una scelta.","Il senso di colpa non ti dona. Quante volte hai detto sì a tutti tranne che a te? Un capo che indosserai per anni non è un capriccio: è prenderti cura di te.","A indossarlo sei tu. L'opinione degli altri non entra nel tuo armadio: scegli ciò che ti fa stare bene davanti allo specchio.","Il momento giusto è solo una scusa ben vestita. Non arriva da solo: lo scegli tu."],
 "piece":"E il capo che hai scelto, {p}, ti sta ancora aspettando.","rule":"Una regola di Dona Bendita: solo se rientra nel budget, senza debiti e senza sensi di colpa.",
 "resk":"Il consiglio di Dona Bendita","resh1":"Puoi smettere","resh2":"di aspettare.",
 "see":"Vedi il capo","save":"Salva per la story","share":"Sfida un'amica","again":"Chiedi un altro consiglio","back":"← Indietro",
 "cvbrand":"IL CONSIGLIO DI DONA BENDITA","cvk":"PERMESSO UFFICIALE","cv1":"Sei autorizzata","cv2":"a smettere di guardare la vetrina.","cvstamp":"APPROVATO · DONA BENDITA","cvcta":"Chiedi il tuo su benditocloset.pt/conselho","cvnone":"Il momento giusto è adesso.",
 "file":"il-mio-consiglio-bendito.png","saved":"Immagine pronta! Pubblicala nella story e tagga @benditocloset.pt","sharetxt":"Dona Bendita mi ha autorizzata a smettere di guardare la vetrina. Ti sei messa al primo posto oggi?","copied":"Link copiato. Incollalo nella chat con la tua amica.",
 "fun":"Solo per gioco: Dona Bendita consiglia, tu decidi.","aria":"Il mio permesso di Dona Bendita",
 "daily":["Oggi la prima della lista sei tu.","Indossa il capo bello in un giorno qualunque. Anche i giorni normali lo meritano.","Di' sì a un piccolo desiderio, senza chiedere scusa.","Smetti di conservare il profumo per le occasioni speciali.","Datti appuntamento per un caffè con te stessa.","Cambia un «un giorno» con una data.","Vestiti per la donna che vuoi essere, non per quella che ha fretta.","Fai qualcosa solo perché ti va.","Il tuo desiderio non ha bisogno di giustificazioni.","Prenditi cura di te come ti prendi cura degli altri.","Scegli con calma. Oggi non c'è fretta.","Fatti un complimento prima di uscire di casa.","Non aspettare il momento giusto: crealo.","Oggi lo specchio è dalla tua parte."]
}
NEW2 = {'pt': ('Quero receber →', 'Ao tocar em «Quero receber», aceita receber e-mails do Bendito Closet. Pode cancelar quando quiser.', 'Escreva o seu e-mail, ou continue sem e-mail.'), 'br': ('Quero receber →', 'Ao tocar em "Quero receber", você aceita receber e-mails do Bendito Closet. Pode cancelar quando quiser.', 'Digite seu e-mail, ou continue sem e-mail.'), 'en': ('Sign me up →', 'By tapping "Sign me up", you agree to receive e-mails from Bendito Closet. You can unsubscribe at any time.', 'Enter your e-mail, or continue without e-mail.'), 'es': ('Quiero recibirlo →', 'Al tocar «Quiero recibirlo», aceptas recibir e-mails de Bendito Closet. Puedes darte de baja cuando quieras.', 'Escribe tu e-mail, o continúa sin e-mail.'), 'fr': ("Je m'inscris →", "En touchant « Je m'inscris », vous acceptez de recevoir des e-mails de Bendito Closet. Désinscription à tout moment.", 'Indiquez votre e-mail, ou continuez sans e-mail.'), 'de': ('Anmelden →', 'Mit „Anmelden“ stimmst du zu, E-Mails von Bendito Closet zu erhalten. Abmeldung jederzeit möglich.', 'Gib deine E-Mail ein oder mach ohne E-Mail weiter.'), 'it': ('Iscrivimi →', 'Toccando «Iscrivimi», accetti di ricevere e-mail da Bendito Closet. Puoi disiscriverti quando vuoi.', 'Scrivi la tua e-mail, oppure continua senza e-mail.')}
for k in T: T[k].update({'pt': {'nlk': 'Grátis · toda a segunda-feira', 'nlh': 'Receba o conselho da Dona Bendita no seu e-mail', 'nlp': 'Um conselho por semana para se priorizar, e as peças novas do closet antes de todos.', 'nlph': 'O seu e-mail', 'nlc': 'Aceito receber e-mails do Bendito Closet. Posso cancelar quando quiser.', 'nlgo': 'Continuar →', 'nlskip': 'Continuar sem e-mail', 'nlneed': 'Escreva o seu e-mail e marque a caixa, ou continue sem e-mail.', 'nlok': 'Está inscrita! O conselho da Dona Bendita chega ao seu e-mail toda a segunda-feira.'}, 'br': {'nlk': 'Grátis · toda segunda-feira', 'nlh': 'Receba o conselho da Dona Bendita no seu e-mail', 'nlp': 'Um conselho por semana para você se priorizar, e as peças novas do closet antes de todo mundo.', 'nlph': 'Seu e-mail', 'nlc': 'Aceito receber e-mails do Bendito Closet. Posso cancelar quando quiser.', 'nlgo': 'Continuar →', 'nlskip': 'Continuar sem e-mail', 'nlneed': 'Digite seu e-mail e marque a caixa, ou continue sem e-mail.', 'nlok': 'Inscrição feita! O conselho da Dona Bendita chega no seu e-mail toda segunda-feira.'}, 'en': {'nlk': 'Free · every Monday', 'nlh': "Get Dona Bendita's advice in your inbox", 'nlp': 'One piece of advice a week to put yourself first, plus new pieces from the closet before anyone else.', 'nlph': 'Your e-mail', 'nlc': 'I agree to receive e-mails from Bendito Closet. I can unsubscribe at any time.', 'nlgo': 'Continue →', 'nlskip': 'Continue without e-mail', 'nlneed': 'Enter your e-mail and tick the box, or continue without e-mail.', 'nlok': "You're in! Dona Bendita's advice arrives in your inbox every Monday."}, 'es': {'nlk': 'Gratis · cada lunes', 'nlh': 'Recibe el consejo de Dona Bendita en tu e-mail', 'nlp': 'Un consejo a la semana para priorizarte, y las prendas nuevas del closet antes que nadie.', 'nlph': 'Tu e-mail', 'nlc': 'Acepto recibir e-mails de Bendito Closet. Puedo darme de baja cuando quiera.', 'nlgo': 'Continuar →', 'nlskip': 'Continuar sin e-mail', 'nlneed': 'Escribe tu e-mail y marca la casilla, o continúa sin e-mail.', 'nlok': '¡Ya estás inscrita! El consejo de Dona Bendita llega a tu e-mail cada lunes.'}, 'fr': {'nlk': 'Gratuit · chaque lundi', 'nlh': 'Recevez le conseil de Dona Bendita par e-mail', 'nlp': 'Un conseil par semaine pour penser à vous, et les nouvelles pièces du dressing en avant-première.', 'nlph': 'Votre e-mail', 'nlc': "J'accepte de recevoir des e-mails de Bendito Closet. Désinscription à tout moment.", 'nlgo': 'Continuer →', 'nlskip': 'Continuer sans e-mail', 'nlneed': 'Indiquez votre e-mail et cochez la case, ou continuez sans e-mail.', 'nlok': 'Vous êtes inscrite ! Le conseil de Dona Bendita arrive par e-mail chaque lundi.'}, 'de': {'nlk': 'Gratis · jeden Montag', 'nlh': 'Der Rat von Dona Bendita per E-Mail', 'nlp': 'Ein Rat pro Woche, um an dich zu denken, und die neuen Teile aus dem Closet vor allen anderen.', 'nlph': 'Deine E-Mail', 'nlc': 'Ich möchte E-Mails von Bendito Closet erhalten. Abmeldung jederzeit möglich.', 'nlgo': 'Weiter →', 'nlskip': 'Ohne E-Mail weiter', 'nlneed': 'Gib deine E-Mail ein und setze das Häkchen, oder mach ohne E-Mail weiter.', 'nlok': 'Du bist dabei! Der Rat von Dona Bendita kommt jeden Montag per E-Mail.'}, 'it': {'nlk': 'Gratis · ogni lunedì', 'nlh': 'Ricevi il consiglio di Dona Bendita via e-mail', 'nlp': 'Un consiglio a settimana per metterti al primo posto, e i nuovi capi del closet in anteprima.', 'nlph': 'La tua e-mail', 'nlc': 'Accetto di ricevere e-mail da Bendito Closet. Posso disiscrivermi quando voglio.', 'nlgo': 'Continua →', 'nlskip': 'Continua senza e-mail', 'nlneed': 'Scrivi la tua e-mail e spunta la casella, oppure continua senza e-mail.', 'nlok': 'Sei iscritta! Il consiglio di Dona Bendita arriva nella tua e-mail ogni lunedì.'}}[k])
for k in T: T[k].update({'nlgo':NEW2[k][0],'nlc':NEW2[k][1],'nlneed':NEW2[k][2]})
for k, v in T.items():
    assert set(v) == set(T["pt"]), (k, set(v) ^ set(T["pt"]))
    assert len(v["daily"]) == 14 and len(v["t"]) == 4 and len(v["o"]) == 4 and len(v["ti"]) == 4 and len(v["oa"]) == 4, k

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

PAGE = '''<!DOCTYPE html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>O conselho da Dona Bendita · Bendito Closet</title>
<meta name="description" content="Já se priorizou hoje? Conte à Dona Bendita há quanto tempo namora aquela peça e receba o seu conselho, com uma autorização oficial para deixar de esperar pelo momento certo.">
<meta property="og:title" content="O conselho da Dona Bendita · Bendito Closet">
<meta property="og:description" content="Já se priorizou hoje? Peça o seu conselho à Dona Bendita.">
<meta property="og:image" content="https://benditocloset.pt/estilo/og.jpg">
<meta name="theme-color" content="#1C1517">
<link rel="icon" href="/favicon.ico">
<link rel="canonical" href="https://benditocloset.pt/conselho/">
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
    <div class="day"><div class="k" data-t="todayk"></div><p id="today"></p></div>
    <button class="btn rose" type="button" id="go" data-t="start"></button>
    <p class="fun" data-t="fun"></p>
  </section>
  <section id="s0" class="step" hidden>
    <button class="backb" type="button" data-back="intro" data-t="back"></button>
    <form class="nl" id="nl">
      <div class="k" data-t="nlk"></div><h3 data-t="nlh"></h3><p data-t="nlp"></p>
      <input type="email" id="nle" autocomplete="email" data-tp="nlph">
      <button type="submit" data-t="nlgo"></button>
      <p class="note" data-t="nlc"></p>
      <div class="msg" id="nlm" role="status"></div>
    </form>
    <button class="none" type="button" id="skip" data-t="nlskip"></button>
  </section>
  <section id="s1" class="step" hidden>
    <button class="backb" type="button" data-back="intro" data-t="back"></button>
    <h2 data-t="q1"></h2>
    <div id="favs" hidden><div class="lbl2" data-t="q1fav"></div><div class="grid" id="gf"></div></div>
    <div class="lbl2" data-t="q1bags"></div><div class="grid" id="gb"></div>
    <div id="eles" hidden><div class="lbl2" data-t="q1ele"></div><div class="grid" id="ge"></div></div>
    <div class="lbl2" data-t="q1all"></div><div class="grid" id="ga"></div>
    <button class="none" type="button" id="nonep" data-t="q1none"></button>
  </section>
  <section id="s2" class="step" hidden>
    <button class="backb" type="button" data-back="s1" data-t="back"></button>
    <h2 data-t="q2"></h2><div class="opts" id="o2"></div>
  </section>
  <section id="s3" class="step" hidden>
    <button class="backb" type="button" data-back="s2" data-t="back"></button>
    <h2 data-t="q3"></h2><div class="opts" id="o3"></div>
  </section>
  <section id="res" hidden>
    <div class="eyebrow" data-t="resk"></div>
    <h1><span data-t="resh1"></span> <em data-t="resh2"></em></h1>
    <div class="adv"><p class="ti" id="rti"></p><p id="roa"></p><p id="rpc"></p><p class="rule" data-t="rule"></p></div>
    <canvas class="res-card st" id="cv" width="1080" height="1920" data-ta="aria"></canvas>
    <div class="acts">
      <a class="btn rose" id="see" href="/" data-t="see"></a>
      <button class="btn dark" type="button" id="save" data-t="save"></button>
      <button class="btn" type="button" id="share" data-t="share"></button>
      <button class="btn" type="button" id="again" data-t="again"></button>
    </div>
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
const L=__L__,LOC=__LOC__,LG=Object.keys(L);
let LANG=(()=>{try{const q=qs.get("lang");if(LG.includes(q)){localStorage.setItem("bc-or-lang",q);return q}const o=localStorage.getItem("bc-or-lang");if(LG.includes(o))return o;const nav=(navigator.languages||[navigator.language||"pt"]).map(String);const br=nav.some(l=>/^pt-br/i.test(l));const sv=localStorage.getItem("bc-lang");if(sv==="pt")return br?"br":"pt";if(LG.includes(sv))return sv;if(br)return "br";const h=nav.map(l=>l.slice(0,2).toLowerCase()).find(l=>LG.includes(l));return h||"en"}catch(e){return "pt"}})();
const U=L[LANG],F=(t,o)=>t.replace(/\\{(\\w+)\\}/g,(m,k)=>o[k]!==undefined?o[k]:m);
document.documentElement.lang=LOC[LANG];document.title=U.title;
document.querySelectorAll("[data-t]").forEach(e=>e.textContent=U[e.dataset.t]);
document.querySelectorAll("[data-ta]").forEach(e=>e.setAttribute("aria-label",U[e.dataset.ta]));
{const sel=$("#lg");sel.value=LANG;sel.addEventListener("change",()=>{const v=sel.value;try{localStorage.setItem("bc-or-lang",v);localStorage.setItem("bc-lang",v==="br"?"pt":v)}catch(e){}const u=new URL(location.href);u.searchParams.delete("lang");location.replace(u.toString())})}
const dayNo=()=>{const t=new Date();return Math.floor((Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())-Date.UTC(t.getFullYear(),0,0))/86400000)};
$("#today").textContent=U.daily[dayNo()%U.daily.length];
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("on"),3200)}
function show(id){["intro","s0","s1","s2","s3","res"].forEach(x=>$("#"+x).hidden=x!==id);scrollTo({top:0})}
document.querySelectorAll("[data-back]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.back)));
let P={},ALL=[],PC=null,TI=0,OB=0;
const IMG={},READY=new Set(),url=f=>/^https?:/.test(f)?f:"/"+f,esc=t=>String(t).replace(/[&<>"]/g,c=>"&#"+c.charCodeAt(0)+";");
function img(src){if(IMG[src])return IMG[src];const i=new Image();IMG[src]=i;if(/^https?:/.test(src))i.crossOrigin="anonymous";i.src=url(src);return i}
function ready(src){const i=img(src);if(READY.has(src))return Promise.resolve();const p=i.decode?i.decode():new Promise((r,j)=>{if(i.complete&&i.naturalWidth)r();else{i.onload=r;i.onerror=j}});return p.then(()=>READY.add(src)).catch(()=>{})}
const nm=p=>p.nome.replace(/ · nel[ae]$/,"");
const tile=p=>`<button type="button" data-id="${esc(p.id)}"><img src="${esc(url(p.foto))}" alt="" loading="lazy"><small>${esc(p.marca)}</small></button>`;
let SUB=false;try{SUB=localStorage.getItem("bc-conselho-nl")==="1"}catch(e){}
document.querySelectorAll("[data-tp]").forEach(e=>e.placeholder=U[e.dataset.tp]);
$("#go").addEventListener("click",()=>show(SUB?"s1":"s0"));
$("#skip").addEventListener("click",()=>show("s1"));
$("#nle").addEventListener("input",()=>{$("#nlm").textContent=""});
$("#nl").addEventListener("submit",e=>{e.preventDefault();const em=$("#nle").value.trim();if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(em)){$("#nlm").textContent=U.nlneed;return}$("#nlm").textContent="";
  try{fetch("https://formsubmit.co/ajax/ola@benditocloset.pt",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({email:em,lingua:LANG,origem:"Conselho da Dona Bendita",consentimento:"Sim",_subject:"Nova inscrição no conselho semanal da Dona Bendita",_template:"table",_captcha:"false"}),keepalive:true}).catch(()=>{})}catch(x){}
  try{window.bcEv&&bcEv("conselhonl")}catch(x){}try{localStorage.setItem("bc-conselho-nl","1")}catch(x){}SUB=true;toast(U.nlok);show("s1")});
$("#nonep").addEventListener("click",()=>{PC=null;show("s2")});
document.addEventListener("click",e=>{const b=e.target.closest(".grid button");if(!b)return;PC=b.dataset.id;show("s2")});
$("#o2").innerHTML=U.t.map((t,i)=>`<button type="button" data-i="${i}">${t}</button>`).join("");
$("#o3").innerHTML=U.o.map((t,i)=>`<button type="button" data-i="${i}">${t}</button>`).join("");
$("#o2").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;TI=+b.dataset.i;show("s3")});
$("#o3").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;OB=+b.dataset.i;result();try{window.bcEv&&bcEv("conselho")}catch(x){}});
$("#again").addEventListener("click",()=>{PC=null;show("intro")});
function result(){
  $("#rti").textContent=U.ti[TI];$("#roa").textContent=U.oa[OB];
  const p=PC&&P[PC];$("#rpc").textContent=p?F(U.piece,{p:nm(p).replace(/^./,x=>x.toLowerCase())+" "+p.marca}):"";$("#rpc").hidden=!p;
  const a=$("#see");if(p){a.href="/?peca="+p.id+"&utm_source=conselho";a.hidden=false}else{a.href="/#loja";a.hidden=false}
  show("res");try{window.bcSom&&bcSom.musica(["pop","dance","rock","dance"][OB]||"dance",document.querySelector("#res .adv"),String(PC)+TI+OB)}catch(e){}draw();if(p)ready(p.foto).then(()=>requestAnimationFrame(draw))}
function spaced(c,t,x,y,sp){let w=0;for(const ch of t)w+=c.measureText(ch).width+sp;w-=sp;let sx=x-w/2;c.textAlign="left";for(const ch of t){c.fillText(ch,sx,y);sx+=c.measureText(ch).width+sp}c.textAlign="center"}
function cover(c,i,x,y,w,h){const r=Math.max(w/i.naturalWidth,h/i.naturalHeight),iw=i.naturalWidth*r,ih=i.naturalHeight*r;c.drawImage(i,x+(w-iw)/2,y+(h-ih)*0.3,iw,ih)}
function wrap(c,t,x,y,mw,lh){const ws=t.split(" ");let line="",n=0;for(const w of ws){const tt=line?line+" "+w:w;if(c.measureText(tt).width>mw&&line){c.fillText(line,x,y+n*lh);line=w;n++}else line=tt}c.fillText(line,x,y+n*lh);return n+1}
function fit(c,t,style,size,mw){let f=size;c.font=style.replace("#",f);while(c.measureText(t).width>mw&&f>30){f-=2;c.font=style.replace("#",f)}return f}
function stamp(c,x,y,r){c.save();c.translate(x,y);c.rotate(-12*Math.PI/180);c.strokeStyle="rgba(158,20,32,.85)";c.fillStyle="rgba(158,20,32,.85)";c.lineWidth=5;c.beginPath();c.arc(0,0,r,0,7);c.stroke();c.lineWidth=2;c.beginPath();c.arc(0,0,r-14,0,7);c.stroke();
  c.font='600 22px "DM Sans", sans-serif';const t=U.cvstamp,step=(Math.PI*1.7)/t.length;for(let k=0;k<t.length;k++){c.save();c.rotate(-Math.PI*0.85+k*step);c.translate(0,-(r-36));c.textAlign="center";c.fillText(t[k],0,8);c.restore()}
  c.font='italic 400 54px "Bodoni Moda", serif';c.textAlign="center";c.fillText("DB",0,18);c.restore()}
function draw(){const c=$("#cv").getContext("2d"),G="#D9B76A",CR="#F6E9D2";
  c.fillStyle="#F4ECE0";c.fillRect(0,0,1080,1920);
  c.strokeStyle="#C9A45C";c.lineWidth=3;c.strokeRect(40,40,1000,1840);c.lineWidth=1;c.strokeRect(54,54,972,1812);
  c.textAlign="center";c.fillStyle="#5A0F24";c.font='400 34px "Bodoni Moda", serif';spaced(c,"BENDITO CLOSET",540,130,14);
  c.font='600 26px "DM Sans", sans-serif';spaced(c,U.cvbrand,540,186,7);
  c.fillStyle="#9E1420";c.font='600 28px "DM Sans", sans-serif';spaced(c,U.cvk,540,300,10);
  c.fillStyle="#1C1517";fit(c,U.cv1,'400 #px "Bodoni Moda", serif',96,920);c.fillText(U.cv1,540,410);
  c.fillStyle="#5A0F24";c.font='italic 400 64px "Bodoni Moda", serif';const n=wrap(c,U.cv2,540,500,900,76);
  const p=PC&&P[PC],y0=520+n*76;
  if(p){const i=img(p.foto),w=520,h=650,x=280;c.save();c.translate(540,y0+h/2+20);c.rotate(-2*Math.PI/180);c.shadowColor="rgba(0,0,0,.25)";c.shadowBlur=30;c.shadowOffsetY=14;c.fillStyle="#fff";c.fillRect(-w/2-18,-h/2-18,w+36,h+110);c.shadowColor="transparent";
    if(READY.has(p.foto)&&i.naturalWidth){c.save();c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();cover(c,i,-w/2,-h/2,w,h);c.restore()}else{c.fillStyle="#ddd";c.fillRect(-w/2,-h/2,w,h)}
    c.fillStyle="#5A0F24";c.font='600 24px "DM Sans", sans-serif';c.textAlign="center";c.fillText((p.marca||"").toUpperCase(),0,h/2+56);c.restore()}
  else{c.fillStyle="#1C1517";c.font='italic 400 80px "Bodoni Moda", serif';c.fillText(U.cvnone,540,y0+300)}
  c.fillStyle="#1C1517";c.font='italic 400 42px "Bodoni Moda", serif';const daily=U.daily[dayNo()%U.daily.length];wrap(c,daily,540,1560,860,56);
  stamp(c,PC&&P[PC]?830:840,PC&&P[PC]?1330:1380,112);
  c.fillStyle="#5A0F24";c.font='500 32px "DM Sans", sans-serif';c.fillText(U.cvcta,540,1790)}
async function blob(){return new Promise(r=>$("#cv").toBlob(r,"image/png"))}
$("#save").addEventListener("click",async()=>{if(PC&&P[PC])await ready(P[PC].foto);draw();const b=await blob();const f=new File([b],U.file,{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});toast(U.saved);return}catch(e){if(e.name==="AbortError")return}}
  const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(U.saved)});
$("#share").addEventListener("click",async()=>{const u="https://benditocloset.pt/conselho/",txt=U.sharetxt;
  if(navigator.share){try{await navigator.share({text:txt,url:u});return}catch(e){if(e.name==="AbortError")return}}
  try{await navigator.clipboard.writeText(txt+" "+u);toast(U.copied)}catch(e){}});
/* Peças da loja (lista PECAS) + peças dos closets (sobem as donas; vêm do worker, já sem as que estão em pausa ou em verificação) */
let LOJA=[],EST=null;
function montar(){
  const o=EST||{},fora=new Set([].concat(o.vendidas||[],o.reservadas||[],o.colab||[],o.emprestadas||[])),ST={},ids=new Set(LOJA.map(p=>p.id));
  const all=LOJA.concat((o.closet||[]).filter(p=>p&&p.id&&!ids.has(p.id)));
  all.forEach(p=>{if(!p.mesma)ST[p.id]=p.status==="disponivel"&&!fora.has(p.id)});
  P={};ALL=[];
  all.filter(p=>ST[p.mesma||p.id]&&(p.foto||(p.fotos&&p.fotos[0]))).sort((a,b)=>(b.novo||"").localeCompare(a.novo||"")).forEach(p=>{P[p.id]={id:p.id,marca:p.marca||"",nome:p.nome||"",cat:p.cat,ele:!!p.mesma,foto:(p.foto||p.fotos[0]).replace(/^\\//,"")};ALL.push(P[p.id])});
  let fav=[];try{fav=JSON.parse(localStorage.getItem("bc-fav")||"[]").filter(id=>P[id])}catch(e){}
  $("#favs").hidden=!fav.length;$("#gf").innerHTML=fav.map(id=>tile(P[id])).join("");
  $("#gb").innerHTML=ALL.filter(p=>p.cat==="bolsas"&&!p.ele).map(tile).join("");
  const EL=ALL.filter(p=>p.ele);$("#eles").hidden=!EL.length;$("#ge").innerHTML=EL.map(tile).join("");
  $("#ga").innerHTML=ALL.filter(p=>p.cat!=="bolsas"&&!p.ele).map(tile).join("");
}
fetch("/",{cache:"no-cache"}).then(r=>r.text()).then(h=>{
  const m=h.match(/const PECAS = (\\[[\\s\\S]*?\\n\\]);/);LOJA=m?Function('"use strict";return '+m[1])():[];montar();
  document.fonts&&document.fonts.ready.then(()=>{if(!$("#res").hidden)draw()});
});
fetch("https://bendito-provador-ia.nn45hn9bvr.workers.dev/pecas/estado",{cache:"no-store"}).then(r=>r.json()).then(o=>{EST=o;if(LOJA.length)montar()}).catch(()=>{});
})();
</script>
</body>
</html>
'''
html = (PAGE.replace("__CSS__", css).replace("__EXTRA__", EXTRA).replace("__HEADTAIL__", headtail).replace("__FOOT__", foot)
        .replace("__LANGSEL__", LANGSEL).replace("__L__", json.dumps(T, ensure_ascii=False)).replace("__LOC__", json.dumps(oi.LOCALE)))
os.makedirs("conselho", exist_ok=True)
open("conselho/index.html", "w", encoding="utf-8").write(html)
print(len(html))
