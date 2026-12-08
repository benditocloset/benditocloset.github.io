# Gera signos/index.html reaproveitando o CSS e o rodapé do quiz /estilo/
import re
src = open('estilo/index.html', encoding='utf-8').read()
css = re.search(r'(@font-face[\s\S]*?\[hidden\]\{display:none!important\})', src).group(1)
headtail = re.search(r'(<link rel="stylesheet" href="/maison.css[^\n]*\n<script>\(function\(\)\{var H[^\n]*</script>)', src).group(1)
foot = re.search(r'(<footer>[^\n]*</footer>)', src).group(1)

EXTRA = r'''
.signs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px}
@media(min-width:620px){.signs{grid-template-columns:repeat(4,1fr)}}
.form{display:grid;gap:14px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px;margin-top:6px}
.form label{display:grid;gap:6px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:600;color:var(--muted)}
.form input,.form select{font:400 16px "DM Sans",sans-serif;padding:12px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);width:100%}
.dmy{display:grid;grid-template-columns:1fr 1.6fr 1.2fr;gap:8px}.form select{font:400 16px "DM Sans",sans-serif;padding:12px 8px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);width:100%}
.form .row2{display:grid;grid-template-columns:1fr 1.4fr;gap:12px}
.form .chk{display:flex;align-items:center;gap:8px;text-transform:none;letter-spacing:0;font-weight:500;font-size:14px}
.form .chk input{width:auto}
.priv{font-size:12.5px;color:var(--muted);margin:0}
.sky{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 0}
#wheel{display:grid;place-items:center;margin:6px 0 10px}#wheel svg{width:min(100%,320px);height:auto}
.sky span{border:1px solid var(--line);background:#fff;border-radius:99px;padding:6px 12px;font-size:13px}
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
.pcs .luck{position:relative}.pcs .luck::after{content:"Peça de Vénus";position:absolute;top:18px;left:18px;z-index:1;background:#5A0F24;color:#F3DFA8;font-size:10px;letter-spacing:.12em;text-transform:uppercase;padding:4px 8px;border-radius:99px}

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
.nl{margin:22px 0;background:#5A0F24;color:#FBF3E6;border-radius:16px;padding:20px 18px;display:grid;gap:10px}
.nl .k{font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#E9CF94;font-weight:600}
.nl h3{font-family:"Bodoni Moda",serif;font-weight:400;font-size:24px;margin:0;color:#FBF3E6}
.nl p{margin:0;font-size:14.5px;color:#F3E2CC}
.nl input[type=email]{font:400 16px "DM Sans",sans-serif;padding:12px;border:1px solid #C9A45C;border-radius:10px;background:#FBF6EC;color:#1C1517;width:100%}
.nl label{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;color:#F3E2CC}
.nl button{background:#E9CF94;color:#3A0A17;border:0;border-radius:999px;padding:14px 18px;font:600 14px "DM Sans";letter-spacing:.04em;cursor:pointer}
.nl .msg{font-size:13px;color:#F3DFA8;min-height:1em}
.nl .note{font-size:12px!important;color:#E6CFB8!important;margin:0}
.top a{white-space:nowrap}.top .lg,html.maison .top .lg{background:transparent!important;color:inherit!important;border:1px solid currentColor!important;opacity:.85;border-radius:999px!important;padding:5px 8px!important;font:600 12px "DM Sans",sans-serif!important;letter-spacing:.06em;margin-left:6px;width:auto!important}.top .lg option{color:#111}
html.maison .nl h3,.nl h3{color:#FBF3E6!important}html.maison .nl .k,.nl .k{color:#E9CF94!important}html.maison .nl p,.nl p{color:#F3E2CC!important}html.maison .nl button,.nl button{background:#E9CF94!important;color:#3A0A17!important;border:0!important}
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
VEN = {"carneiro":"gosta de comprar por impulso e de cores que se veem ao longe. Um vermelho nunca falha.","touro":"ama tecidos nobres, couro bom e joias que duram. Prefere pouco e muito bom.","gemeos":"adora misturar estilos e mudar de visual. Peças versáteis fazem-na feliz.","caranguejo":"veste-se com memória: peças herdadas, pérolas e tudo o que tem história.","leao":"precisa de brilho. Dourado, lantejoulas e um acessório que faça entrada.","virgem":"escolhe a qualidade, o corte perfeito e os tons neutros bem combinados.","balanca":"tem o olho mais elegante do zodíaco. Proporção, harmonia e nada em excesso.","escorpiao":"prefere o preto, o couro e um toque de mistério que seduz.","sagitario":"gosta de peças com história de viagem, estampados e liberdade para se mexer.","capricornio":"investe em clássicos de marca que atravessam décadas.","aquario":"ama o que é diferente, futurista ou difícil de encontrar.","peixes":"sonha em seda, transparências e cores de água."}
WK = ["Esta semana pede organização: comece pelo armário e pelo que já não lhe serve. Arrumar fora ajuda a arrumar por dentro.","É uma semana de encontros: alguém do passado pode voltar a aparecer, e as conversas trazem boas ideias. Esteja pronta para dizer sim a um convite.","A semana favorece decisões. Aquilo que anda a adiar ganha clareza a meio da semana: confie no primeiro instinto.","Semana de brilho pessoal: vão reparar em si. Use isso a seu favor no trabalho e mostre o que sabe fazer.","O ritmo abranda e o corpo pede descanso. Reserve uma noite só para si, sem culpa.","Dinheiro e escolhas inteligentes em destaque: compre menos e melhor, e invista no que dura.","Uma semana criativa: experimente combinações novas, no look e na vida. O que parece arriscado pode ser a melhor ideia.","Semana de afetos: cuide de quem gosta e deixe-se cuidar. Um gesto pequeno vai ter um grande efeito."]
DAILY = ["Comece o dia a fazer uma coisa só para si, nem que sejam cinco minutos.","Diga não a algo que não quer fazer. O seu tempo também é precioso.","Beba mais água do que ontem e saia um pouco ao sol.","Mande uma mensagem a alguém de quem tem saudades.","Arrume uma gaveta. A cabeça agradece.","Use hoje a peça que anda a guardar para uma ocasião especial: a ocasião é hoje.","Antes de responder com pressa, respire fundo três vezes.","Elogie alguém com sinceridade. A energia volta para si.","Faça a tarefa que anda a adiar logo de manhã e o resto do dia fica leve.","Desligue o telemóvel uma hora e repare no que muda.","Escreva três coisas pelas quais está grata hoje.","Caminhe um pouco mais do que o costume, de preferência sem destino.","Peça ajuda: não tem de carregar tudo sozinha.","Hoje vale a pena ouvir mais e falar menos.","Escolha uma cor que lhe dê energia e use-a em algum detalhe.","Perdoe um erro seu. Ninguém acerta sempre.","Planeie uma coisa boa para o fim de semana e espere por ela com alegria.","Cuide da pele e do cabelo com calma: o ritual também é descanso.","Diga em voz alta o que quer para este mês.","Faça uma escolha pequena com o coração, não com a cabeça.","Afaste-se de uma conversa que só lhe tira energia.","Experimente um caminho diferente para casa.","Guarde um momento do dia numa fotografia só para si.","Sorria para um desconhecido. É contagioso.","Deixe a casa um pouco mais bonita: flores, uma vela, uma música.","Reveja um objetivo antigo e dê-lhe um passo, por pequeno que seja.","Dê uma peça que já não usa: o que sai abre espaço ao que entra.","Durma meia hora mais cedo.","Ligue a alguém que a faz rir.","Hoje, vista-se para si e não para os outros.","Confie: o que é seu está a caminho."]
SUNI = {"carneiro":"Carneiro, nasceu para abrir caminho.","touro":"Touro, nasceu para o que é bom e dura.","gemeos":"Gémeos, nasceu para ser duas, ou mais.","caranguejo":"Caranguejo, nasceu para cuidar, e para ser cuidada.","leao":"Leão, nasceu para brilhar.","virgem":"Virgem, nasceu para a perfeição dos detalhes.","balanca":"Balança, nasceu para a beleza.","escorpiao":"Escorpião, nasceu para intrigar.","sagitario":"Sagitário, nasceu para ir longe.","capricornio":"Capricórnio, nasceu para chegar ao topo.","aquario":"Aquário, nasceu para inventar o futuro.","peixes":"Peixes, nasceu para sonhar acordada."}
MOON = {"carneiro":"veste-se depressa e por impulso, e acerta quase sempre.","touro":"precisa de sentir o tecido: se não for macio, não é para si.","gemeos":"o humor muda e o look acompanha. Ter opções acalma-a.","caranguejo":"as peças com história são as que mais a fazem feliz.","leao":"sente-se bem quando é notada. Um detalhe que brilha chega.","virgem":"fica tranquila quando tudo está no sítio, do botão à bainha.","balanca":"precisa de um look em harmonia para se sentir em paz.","escorpiao":"gosta de guardar um segredo no look, só para si.","sagitario":"liberdade acima de tudo: nada que aperte ou prenda.","capricornio":"sente-se segura com peças clássicas e bem feitas.","aquario":"sente-se em casa quando ninguém tem um look igual ao seu.","peixes":"veste o que sente, e o que sente muda como as marés."}
ASC = {"carneiro":"à primeira vista, parece decidida e cheia de energia.","touro":"passa calma e uma elegância natural.","gemeos":"parece leve, curiosa e sempre com boa conversa.","caranguejo":"transmite doçura e confiança logo de início.","leao":"entra e a sala repara. É inevitável.","virgem":"impecável à primeira vista, sem esforço aparente.","balanca":"encanta pela graça e pela simpatia.","escorpiao":"tem um olhar intenso que ninguém esquece.","sagitario":"parece sempre pronta para uma aventura.","capricornio":"impõe respeito antes de dizer uma palavra.","aquario":"tem um ar diferente que ninguém consegue copiar.","peixes":"parece saída de um sonho, suave e misteriosa."}
WEEK = {"imperatriz":"A Imperatriz chega para lembrar que merece o melhor. Esta semana pede abundância e cuidado consigo: um convite inesperado pode pedir um look à altura. Invista numa peça que vai usar durante anos.","estrela":"A Estrela anuncia uma semana luminosa. As atenções viram-se para si, e não há razão para se esconder. Escolha o brilho: um dourado, uma lantejoula, um sapato que reflita a luz.","sol":"O Sol traz dias leves e boa disposição. É uma semana para sair, rir e dizer sim aos planos de última hora. Cor e conforto vão ser os seus melhores amigos.","lua":"A Lua pede que confie na sua intuição. Esta semana, a resposta está no que sente ao primeiro olhar. Tons escuros e um toque de mistério vão dar-lhe força.","roda":"A Roda da Fortuna gira a seu favor e traz mudanças boas. É a semana certa para experimentar o que nunca usou e sair da rotina. Arrisque: a sorte gosta de quem ousa.","mundo":"O Mundo abre-lhe caminhos, e pode haver uma viagem ou um passeio especial à vista. Esta semana, pense em peças práticas que contam histórias e vão consigo a qualquer lado."}
ELEM = {"Fogo":"Com o seu fogo, não tenha medo de exagerar um bocadinho.","Terra":"Com os pés na terra, escolha qualidade antes de quantidade.","Ar":"Com a leveza do ar, brinque com as combinações.","Água":"Com a sensibilidade da água, vista o que a faz sentir bem."}
CITIES = [("Lisboa, Portugal",38.72,-9.14,"Europe/Lisbon"),("Porto, Portugal",41.15,-8.61,"Europe/Lisbon"),("Braga, Portugal",41.55,-8.42,"Europe/Lisbon"),("Coimbra, Portugal",40.21,-8.43,"Europe/Lisbon"),("Aveiro, Portugal",40.64,-8.65,"Europe/Lisbon"),("Faro, Portugal",37.02,-7.93,"Europe/Lisbon"),("Funchal, Madeira",32.65,-16.91,"Atlantic/Madeira"),("Ponta Delgada, Açores",37.74,-25.67,"Atlantic/Azores"),("Rio de Janeiro, Brasil",-22.91,-43.17,"America/Sao_Paulo"),("São Paulo, Brasil",-23.55,-46.63,"America/Sao_Paulo"),("Belo Horizonte, Brasil",-19.92,-43.94,"America/Sao_Paulo"),("Brasília, Brasil",-15.79,-47.88,"America/Sao_Paulo"),("Salvador, Brasil",-12.97,-38.5,"America/Bahia"),("Recife, Brasil",-8.05,-34.9,"America/Recife"),("Luanda, Angola",-8.84,13.23,"Africa/Luanda"),("Madrid, Espanha",40.42,-3.7,"Europe/Madrid"),("Paris, França",48.86,2.35,"Europe/Paris"),("Londres, Reino Unido",51.51,-0.13,"Europe/London")]
S = {s[0]: {"n": s[1], "g": s[2], "d": s[3], "e": s[4], "t": s[5], "r": s[6], "p": s[7], "i": SUNI[s[0]], "mo": MOON[s[0]], "as": ASC[s[0]], "ve": VEN[s[0]]} for s in SIGNS}
import importlib.util, os
_sp = importlib.util.spec_from_file_location("oi", os.path.join(os.path.dirname(os.path.abspath(__file__)), "oraculo_i18n.py")); oi = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(oi)
BASE = {s[0]: {"g": s[2], "e": s[4], "p": s[7]} for s in SIGNS}
PTL = {"signs": {s[0]: [s[1], s[5][0], s[5][1], s[6], SUNI[s[0]], MOON[s[0]], ASC[s[0]], VEN[s[0]]] for s in SIGNS}, "elem": ELEM, "wk": WK, "daily": DAILY, "months": oi.PT_MONTHS, "ui": oi.PT_UI_SIGNOS}
L = dict(pt=PTL, **oi.SIGNOS)
TB = {"pt":"Tirar uma carta do tarô →","br":"Tirar uma carta do tarô →","en":"Draw a tarot card →","es":"Sacar una carta del tarot →","fr":"Tirer une carte du tarot →","de":"Eine Tarotkarte ziehen →","it":"Pesca una carta dei tarocchi →"}
for _k in L: L[_k]["ui"] = dict(L[_k]["ui"], tarotbtn=TB[_k])
LANGSEL = "".join(f'<option value="{k}">{v}</option>' for k, v in oi.LANGS)
C = {c[0]: {"num": c[1], "n": c[2], "k": c[3], "m": c[4], "p": c[5], "svg": c[6], "w": WEEK[c[0]]} for c in CARDS}

html = rf'''<!DOCTYPE html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>O oráculo da Madame Bendita · Bendito Closet</title>
<meta name="description" content="Faça a sua leitura astral e descubra, além de uma dica do universo, qual é o melhor look para si, com peças do Bendito Closet.">
<meta property="og:title" content="O oráculo da Madame Bendita · Bendito Closet">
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
<div class="top"><a href="/">← <b>BENDITO</b> CLOSET</a><a class="sp" href="/tarot/" data-t="nav">Tarô</a><select class="lg" id="lg" aria-label="Idioma · Language">{LANGSEL}</select></div>
<main>
  <section id="intro">
    <div class="eyebrow" data-t="eyebrow">Jogo · Novo</div>
    <h1><span data-t="h1a">O oráculo da</span> <em data-t="h1b">Madame Bendita</em></h1>
    <p class="lead" data-t="lead"></p>
    <form class="form" id="fm">
      <label><span data-t="dob">Data de nascimento</span><div class="dmy"><select id="fdd" data-ta="day" required><option value="" data-t="day">Dia</option></select><select id="fdm" data-ta="month" required><option value="" data-t="month">Mês</option></select><select id="fdy" data-ta="year" required><option value="" data-t="year">Ano</option></select></div></label>
      <div class="row2">
        <label><span data-t="hour">Hora</span><input type="time" id="fh"></label>
        <label><span data-t="city">Cidade onde nasceu</span><input id="fc" list="fcl" autocomplete="off" data-tp="cityph"><datalist id="fcl"></datalist></label>
      </div>
      <label class="chk"><input type="checkbox" id="fnh"> <span data-t="nohour">Não sei a hora em que nasci</span></label>
      <button class="btn rose" type="submit" data-t="submit">Ver a minha leitura →</button>
      <p class="priv" data-t="priv1"></p>
      <p class="priv" data-t="priv2"></p>
    </form>
    <p class="fun" data-t="fun"></p>
  </section>
  <section id="res" hidden>
    <div class="eyebrow" id="rey"></div>
    <h1 id="rname"></h1>
    <div class="read">
      <div class="k" data-t="mymap">O seu mapa</div><div id="wheel"></div><p class="priv" id="rnote"></p>
      <h3 id="rsun"></h3><p id="rtxt"></p><p id="rmoon"></p><p id="rasc"></p><p id="rven"></p>
      <div class="k" id="rk3"></div><p id="rweek"></p>
      <div class="k" id="rk4"></div><p id="rday"></p>
      <div class="k" data-t="lookweek">O look da semana</div><p id="rlook"></p>
    </div>
    <canvas class="res-card st" id="cv" width="1080" height="1920" data-ta="aria"></canvas>
    <div class="acts">
      <button class="btn dark" type="button" id="save" data-t="save"></button>
      <button class="btn" type="button" id="share" data-t="share"></button>
      <button class="btn" type="button" id="again" data-t="again"></button>
      <a class="btn rose" href="/tarot/" data-t="tarotbtn"></a>
    </div>
    <form class="nl" id="nl">
      <div class="k" data-t="nlk"></div>
      <h3 data-t="nlh"></h3>
      <p data-t="nlp"></p>
      <input type="email" id="nle" data-tp="nlph" required>
      <button type="submit" data-t="nlb"></button>
      <p class="note" data-t="nlc"></p>
      <div class="msg" id="nlm" role="status"></div>
    </form>
    <div class="lbl" data-t="best">O melhor look para si</div>
    <div class="pcs" id="pcs"></div>
    <p class="fun" data-t="fun"></p>
  </section>
</main>
{foot}
<div class="toast" id="toast" role="status"></div>
<script src="/cookies.js" defer></script><script src="/lg.js" defer></script><script src="/insc.js" defer></script>
<script src="/som.js?v=8" defer></script>
<script>
(function(){{
const $=s=>document.querySelector(s);
const qs=new URLSearchParams(location.search);
const L={json.dumps(L, ensure_ascii=False)},BASE={json.dumps(BASE, ensure_ascii=False)},LOC={json.dumps(oi.LOCALE)};
const LG=Object.keys(L);
let LANG=(()=>{{try{{const q=qs.get("lang");if(LG.includes(q)){{localStorage.setItem("bc-or-lang",q);return q}}const o=localStorage.getItem("bc-or-lang");if(LG.includes(o))return o;const nav=(navigator.languages||[navigator.language||"pt"]).map(String);const br=nav.some(l=>/^pt-br/i.test(l));const sv=localStorage.getItem("bc-lang");if(sv==="pt")return br?"br":"pt";if(LG.includes(sv))return sv;if(br)return "br";const h=nav.map(l=>l.slice(0,2).toLowerCase()).find(l=>LG.includes(l));return h||"en"}}catch(e){{return "pt"}}}})();
const D=L[LANG],U=D.ui,F=(t,o)=>t.replace(/\{{(\w+)\}}/g,(m,k)=>o[k]!==undefined?o[k]:m);
const S={{}};Object.keys(BASE).forEach(k=>{{const a=D.signs[k],b=BASE[k];S[k]={{n:a[0],g:b.g,e:b.e,p:b.p,t:[a[1],a[2]],r:a[3],i:a[4],mo:a[5],as:a[6],ve:a[7],pt:L.pt.signs[k][0]}}}});
document.documentElement.lang=LOC[LANG];document.title=U.title;
document.querySelectorAll("[data-t]").forEach(e=>e.textContent=U[e.dataset.t]);
document.querySelectorAll("[data-tp]").forEach(e=>e.placeholder=U[e.dataset.tp]);
document.querySelectorAll("[data-ta]").forEach(e=>e.setAttribute("aria-label",U[e.dataset.ta]));
{{const sel=$("#lg");sel.value=LANG;sel.addEventListener("change",()=>{{const v=sel.value;try{{localStorage.setItem("bc-or-lang",v);if(v!=="br")localStorage.setItem("bc-lang",v);else localStorage.setItem("bc-lang","pt")}}catch(e){{}}const u=new URL(location.href);u.searchParams.delete("lang");location.replace(u.toString())}})}}
const C={json.dumps(C, ensure_ascii=False)};
const CK=Object.keys(C);
let P={{}},SG=null,CD=null,HAND=[];
const fmt=v=>(Math.round(v*100)/100).toLocaleString(LOC[LANG],{{minimumFractionDigits:v%1?2:0}})+" €";
function toast(m){{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("on"),3200)}}
function shuffle(a){{a=a.slice();for(let i=a.length-1;i>0;i--){{const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}}return a}}
const IMG={{}},READY=new Set();
function img(src){{if(IMG[src])return IMG[src];const i=new Image();IMG[src]=i;i.src="/"+src;return i}}
function ready(src){{const i=img(src);if(READY.has(src))return Promise.resolve();const p=i.decode?i.decode():new Promise((r,j)=>{{if(i.complete&&i.naturalWidth)r();else{{i.onload=r;i.onerror=j}}}});return p.then(()=>READY.add(src)).catch(()=>{{}})}}

const CITIES={json.dumps(CITIES, ensure_ascii=False)};
const ORD=["carneiro","touro","gemeos","caranguejo","leao","virgem","balanca","escorpiao","sagitario","capricornio","aquario","peixes"];
let MO=null,AS=null,VE=null;
const PLACES={{}};CITIES.forEach(c=>PLACES[c[0]]={{lat:c[1],lon:c[2],tz:c[3]}});
function fillList(names){{$("#fcl").innerHTML=names.map(n=>`<option value="${{n.replace(/"/g,"&quot;")}}"></option>`).join("")}}
fillList(CITIES.map(c=>c[0]));
async function geo(q){{try{{const r=await fetch("https://geocoding-api.open-meteo.com/v1/search?count=6&language=pt&format=json&name="+encodeURIComponent(q));const j=await r.json();
  return (j.results||[]).filter(x=>x.timezone).map(x=>{{const n=[x.name,x.admin1&&x.admin1!==x.name?x.admin1:null,x.country].filter(Boolean).join(", ");PLACES[n]={{lat:x.latitude,lon:x.longitude,tz:x.timezone}};return n}})}}catch(e){{return []}}}}
let gT=null;$("#fc").addEventListener("input",e=>{{const q=e.target.value.trim();clearTimeout(gT);if(q.length<3||PLACES[q])return;gT=setTimeout(async()=>{{const n=await geo(q.split(",")[0]);if(n.length)fillList(n)}},300)}});
{{const MS=D.months;
  $("#fdd").innerHTML+=Array.from({{length:31}},(_,i)=>`<option value="${{i+1}}">${{i+1}}</option>`).join("");
  $("#fdm").innerHTML+=MS.map((m,i)=>`<option value="${{i+1}}">${{m}}</option>`).join("");
  $("#fdy").innerHTML+=Array.from({{length:96}},(_,i)=>2015-i).map(y=>`<option value="${{y}}">${{y}}</option>`).join("")}}
$("#fnh").addEventListener("change",e=>{{$("#fh").disabled=e.target.checked}});
function sunSign(m,d){{const lim=[20,19,21,20,21,21,23,23,23,23,22,22];const i=(d>=lim[m-1])?m:m-1;return ORD[(i+9)%12]}}
function tzOff(tz,y,m,d,hh,mm){{try{{const f=new Intl.DateTimeFormat("en-US",{{timeZone:tz,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}});
  let ut=Date.UTC(y,m-1,d,hh,mm);for(let k=0;k<2;k++){{const p={{}};f.formatToParts(new Date(ut)).forEach(x=>p[x.type]=x.value);const loc=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute);ut=Date.UTC(y,m-1,d,hh,mm)-(loc-ut)}}
  return (Date.UTC(y,m-1,d,hh,mm)-ut)/3600000}}catch(e){{return 0}}}}
const rad=x=>x*Math.PI/180,norm=x=>((x%360)+360)%360,signOf=l=>ORD[Math.floor(norm(l)/30)];
function moonLon(D){{return 218.316+13.176396*D+6.289*Math.sin(rad(134.963+13.064993*D))}}
function sky(ds,hs,city){{const [y,m,d]=ds.split("-").map(Number);const sun=sunSign(m,d);let moon=null,asc=null;
  let hh=12,mm=0;if(hs){{[hh,mm]=hs.split(":").map(Number)}}
  const off=city?tzOff(city.tz,y,m,d,hh,mm):0;const ut=Date.UTC(y,m-1,d,hh,mm)-off*3600000;const D=(ut-Date.UTC(2000,0,1,12))/86400000;
  if(hs||signOf(moonLon(D-.5))===signOf(moonLon(D+.5)))moon=signOf(moonLon(D));
  if(hs&&city){{const ram=norm(280.46061837+360.98564736629*D+city.lon),e=rad(23.4393),la=rad(city.lat);
    asc=signOf(Math.atan2(Math.cos(rad(ram)),-(Math.sin(rad(ram))*Math.cos(e)+Math.tan(la)*Math.sin(e)))*180/Math.PI)}}
  const ven=signOf(venusLon(D));return {{sun,moon,asc,ven,lon:{{sun:null,moon:hs||moon?norm(moonLon(D)):null,asc:asc?null:null}}}}}}
function venusLon(D){{const T=D/36525,r=rad;
  function helio(a,e,I,L,wb,O){{const M=r(norm(L-wb));let E=M;for(let k=0;k<8;k++)E=M+e*Math.sin(E);const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E);
    const w=r(wb-O),o=r(O),i=r(I);const xo=x*Math.cos(w)-y*Math.sin(w),yo=x*Math.sin(w)+y*Math.cos(w);
    return [xo*Math.cos(o)-yo*Math.cos(i)*Math.sin(o),xo*Math.sin(o)+yo*Math.cos(i)*Math.cos(o)]}}
  const v=helio(0.72333566,0.00677672,3.39467605,181.97909950+58517.81538729*T,131.60246718,76.67984255);
  const ea=helio(1.00000261,0.01671123,0,100.46457166+35999.37244981*T,102.93768193,0);
  return norm(Math.atan2(v[1]-ea[1],v[0]-ea[0])*180/Math.PI)}}
window.__sky=sky;window.__tz=tzOff;
$("#fm").addEventListener("submit",async e=>{{e.preventDefault();const dd=+$("#fdd").value,dm=+$("#fdm").value,dy=+$("#fdy").value;if(!dd||!dm||!dy)return;const ds=`${{dy}}-${{String(dm).padStart(2,"0")}}-${{String(dd).padStart(2,"0")}}`;const hs=$("#fnh").checked?"":$("#fh").value;
  const q=$("#fc").value.trim();let city=PLACES[q]||null;
  if(!city&&q){{const n=await geo(q.split(",")[0]);city=n.length?PLACES[n[0]]:null;if(n.length)$("#fc").value=n[0]}}
  const r=sky(ds,hs,city);MO=r.moon;AS=r.asc;VE=r.ven;SG=r.sun;history.replaceState(null,"","?s="+SG+(MO?"&m="+MO:"")+(AS?"&a="+AS:"")+"&v="+VE);result();try{{window.bcSom&&bcSom.sparkle()}}catch(e){{}};try{{window.bcEv&&bcEv("mapa")}}catch(x){{}}if(hs&&q&&!city)toast(U.citynf)}});
function skyChips(){{const s=S[SG];return [F(U.sun,{{s:s.n}}),MO?F(U.moon,{{s:S[MO].n}}):null,AS?F(U.asc,{{s:S[AS].n}}):null,VE?F(U.ven,{{s:S[VE].n}}):null].filter(Boolean)}}
function weekLbl(){{const t=new Date(),dw=(t.getDay()+6)%7,a=new Date(t);a.setDate(t.getDate()-dw);const b=new Date(a);b.setDate(a.getDate()+6);
  const M=D.months;
  return a.getMonth()===b.getMonth()?F(U.wk1,{{a:a.getDate(),b:b.getDate(),m:M[b.getMonth()]}}):F(U.wk2,{{a:a.getDate(),ma:M[a.getMonth()],b:b.getDate(),mb:M[b.getMonth()]}})}}
function show(id){{["intro","res"].forEach(x=>$("#"+x).hidden=x!==id);scrollTo({{top:0}})}}
$("#again").addEventListener("click",()=>{{history.replaceState(null,"",location.pathname);show("intro")}});
const WK=D.wk,DAILY=D.daily;
function weekNo(){{const t=new Date(),j=new Date(t.getFullYear(),0,1);return Math.floor(((t-j)/86400000+j.getDay()+6)/7)}}
function dayNo(){{const t=new Date();return Math.floor((Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())-Date.UTC(t.getFullYear(),0,0))/86400000)}}
function daily(){{const i=ORD.indexOf(SG);return DAILY[(dayNo()+i*5)%DAILY.length]}}
function wheel(){{const G="#C9A45C",B="#5A0F24",cx=160,cy=160;let h=`<svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg"><circle cx="${{cx}}" cy="${{cy}}" r="150" fill="#FBF6EC" stroke="${{G}}" stroke-width="2"/><circle cx="${{cx}}" cy="${{cy}}" r="112" fill="none" stroke="${{G}}"/><circle cx="${{cx}}" cy="${{cy}}" r="58" fill="none" stroke="${{G}}" stroke-dasharray="2 4"/>`;
  const asc=AS?ORD.indexOf(AS):0,rot=a=>180-((a-asc*30)%360);
  for(let k=0;k<12;k++){{const a1=rad(rot(k*30));h+=`<line x1="${{cx+112*Math.cos(a1)}}" y1="${{cy-112*Math.sin(a1)}}" x2="${{cx+150*Math.cos(a1)}}" y2="${{cy-150*Math.sin(a1)}}" stroke="${{G}}"/>`;
    const am=rad(rot(k*30+15)),hl=[SG,MO,AS,VE].includes(ORD[k]);h+=`<text x="${{cx+131*Math.cos(am)}}" y="${{cy-131*Math.sin(am)+7}}" text-anchor="middle" font-size="20" fill="${{hl?B:"#B9A68A"}}" font-family="Segoe UI Symbol,Apple Symbols,serif">${{S[ORD[k]].g}}&#xFE0E;</text>`}}
  const pl=[["☉",SG,0],["☽",MO,1],["♀",VE,2]].filter(x=>x[1]);
  pl.forEach(([g,k,n])=>{{const a=rad(rot(ORD.indexOf(k)*30+8+n*7)),r=86-n*14;h+=`<circle cx="${{cx+r*Math.cos(a)}}" cy="${{cy-r*Math.sin(a)}}" r="13" fill="${{B}}"/><text x="${{cx+r*Math.cos(a)}}" y="${{cy-r*Math.sin(a)+6}}" text-anchor="middle" font-size="16" fill="#F3DFA8" font-family="Segoe UI Symbol,Apple Symbols,serif">${{g}}&#xFE0E;</text>`}});
  if(AS)h+=`<line x1="${{cx-150}}" y1="${{cy}}" x2="${{cx-58}}" y2="${{cy}}" stroke="${{B}}" stroke-width="2"/><text x="${{cx-100}}" y="${{cy-6}}" text-anchor="middle" font-size="12" fill="${{B}}" font-family="DM Sans,sans-serif">ASC</text>`;
  return h+`<text x="${{cx}}" y="${{cy+5}}" text-anchor="middle" font-size="15" font-style="italic" fill="${{B}}" font-family="Bodoni Moda,serif">${{U.sky}}</text></svg>`}}
function pieces(){{const base=S[SG].p.filter(id=>P[id]).slice(0,3);const pool=VE?S[VE].p:(MO?S[MO].p:[]);const luck=pool.find(id=>P[id]&&!base.includes(id));return {{base,luck}}}}
function result(){{const s=S[SG];
  $("#rey").textContent=skyChips().join(" · ");
  $("#rname").innerHTML=`${{s.t[0]}} <em>${{s.t[1]}}</em>`;
  $("#rsun").textContent=s.i;$("#rtxt").textContent=s.r;
  $("#rmoon").textContent=MO?F(U.rmoon,{{s:S[MO].n,t:S[MO].mo}}):"";$("#rasc").textContent=AS?F(U.rasc,{{s:S[AS].n,t:S[AS].as}}):"";
  $("#wheel").innerHTML=wheel();$("#rven").textContent=VE?F(U.rven,{{s:S[VE].n,t:S[VE].ve}}):"";
  $("#rnote").textContent=AS?"":(MO?U.note1:U.note2);$("#rk4").textContent=U.today;$("#rday").textContent=daily();
  $("#rk3").textContent=F(U.week,{{w:weekLbl()}});$("#rweek").textContent=WK[(weekNo()+ORD.indexOf(SG)*3)%WK.length]+" "+D.elem[s.e];
  const {{base,luck}}=pieces();const ids=luck?[...base,luck]:base;
  const nm=(LANG==="pt"||LANG==="br")?ids.map(id=>P[id].nome.replace(/ · nel[ae]$/,"").replace(/^./,x=>x.toLowerCase())+" "+P[id].marca):[...new Set(ids.map(id=>P[id].marca))];$("#rlook").textContent=F(U.look,{{l:(nm.length>1?nm.slice(0,-1).join(", ")+U.and+nm[nm.length-1]:nm[0])}});
  $("#pcs").innerHTML=ids.map(id=>{{const p=P[id];return `<a href="/?peca=${{id}}&utm_source=signos"${{id===luck?' class="luck"':''}}><img src="/${{p.foto}}" alt="${{(p.marca+" "+p.nome).replace(/"/g,"")}}" loading="lazy"><small>${{p.marca}}</small><span class="nm">${{p.nome.replace(/ · nel[ae]$/,"")}}</span><b>${{fmt(p.preco)}}</b></a>`}}).join("");
  show("res");try{{window.bcSom&&bcSom.musica({{"Fogo":"dance","Terra":"calm","Ar":"pop","Água":"dream"}}[s.e]||"dance",document.querySelector("#res .read"),SG+MO+AS)}}catch(e){{}}draw();Promise.all(ids.map(id=>ready(P[id].foto))).then(()=>requestAnimationFrame(draw))}}

function cover(c,i,x,y,w,h){{const r=Math.max(w/i.naturalWidth,h/i.naturalHeight),iw=i.naturalWidth*r,ih=i.naturalHeight*r;c.drawImage(i,x+(w-iw)/2,y+(h-ih)*0.25,iw,ih)}}
function spaced(c,t,x,y,sp){{let w=0;for(const ch of t)w+=c.measureText(ch).width+sp;w-=sp;let sx=x-w/2;c.textAlign="left";for(const ch of t){{c.fillText(ch,sx,y);sx+=c.measureText(ch).width+sp}}}}
function draw(){{if(!SG)return;const c=$("#cv").getContext("2d"),s=S[SG],G="#D9B76A";
  const g=c.createLinearGradient(0,0,0,1920);g.addColorStop(0,"#2A0710");g.addColorStop(1,"#5A0F24");c.fillStyle=g;c.fillRect(0,0,1080,1920);
  c.fillStyle="rgba(217,183,106,.55)";for(let k=0;k<70;k++){{const x=(k*397)%1080,y=(k*613)%1920,r=k%5?1.6:3;c.beginPath();c.arc(x,y,r,0,7);c.fill()}}
  c.strokeStyle=G;c.lineWidth=3;c.strokeRect(40,40,1000,1840);c.lineWidth=1;c.strokeRect(54,54,972,1812);
  c.fillStyle=G;c.font='400 34px "Bodoni Moda", serif';spaced(c,"BENDITO CLOSET",540,130,14);
  c.font='600 28px "DM Sans", sans-serif';spaced(c,U.cvbrand,540,190,8);
  c.textAlign="center";c.fillStyle="#F6E9D2";c.font='400 120px "Segoe UI Symbol","Apple Symbols",serif';c.fillText(s.g+"\uFE0E",540,350);
  c.font='400 32px "DM Sans", sans-serif';{{const ch=skyChips().map(x=>x.toUpperCase()),one=ch.join("  ·  ");if(c.measureText(one).width<940)c.fillText(one,540,430);else{{c.fillText(ch.slice(0,2).join("  ·  "),540,415);c.fillText(ch.slice(2).join("  ·  "),540,458)}}}}
  {{let f=118;c.font=`400 ${{f}}px "Bodoni Moda", serif`;while(c.measureText(s.t[0]).width>920&&f>60){{f-=4;c.font=`400 ${{f}}px "Bodoni Moda", serif`}}c.fillText(s.t[0],540,590)}}
  {{let f=128;c.font=`italic 400 ${{f}}px "Bodoni Moda", serif`;while(c.measureText(s.t[1]).width>920&&f>60){{f-=4;c.font=`italic 400 ${{f}}px "Bodoni Moda", serif`}}c.fillStyle=G;c.fillText(s.t[1],540,730)}}
  const {{base,luck}}=pieces();const ids=(luck?[...base,luck]:base).slice(0,3);
  const L=[[120,850,260,340,-5],[410,820,260,340,1.5],[700,860,260,340,5]];
  ids.forEach((id,n)=>{{const p=P[id],i=img(p.foto),[x,y,w,h,r]=L[n];c.save();c.translate(x+w/2,y+h/2);c.rotate(r*Math.PI/180);
    c.shadowColor="rgba(0,0,0,.5)";c.shadowBlur=30;c.shadowOffsetY=14;c.fillStyle="#FBF6EC";c.fillRect(-w/2-12,-h/2-12,w+24,h+80);c.shadowColor="transparent";
    if(READY.has(p.foto)&&i.naturalWidth){{c.save();c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();cover(c,i,-w/2,-h/2,w,h);c.restore()}}else{{c.fillStyle="#ddd";c.fillRect(-w/2,-h/2,w,h)}}
    c.fillStyle="#5A0F24";c.font='600 20px "DM Sans", sans-serif';c.textAlign="center";let lab=(p.marca||"").toUpperCase();while(c.measureText(lab).width>w-8&&lab.length>4)lab=lab.slice(0,-2)+"…";c.fillText(lab,0,h/2+42);c.restore()}});
  c.fillStyle="#F6E9D2";c.textAlign="center";c.font='italic 400 46px "Bodoni Moda", serif';
  c.fillStyle=G;c.font='600 26px "DM Sans", sans-serif';spaced(c,U.cvtoday,540,1360,6);c.textAlign="center";c.fillStyle="#F6E9D2";c.font='italic 400 46px "Bodoni Moda", serif';const words=daily().split(" ");let line="",y=1420;for(const w of words){{const t=line?line+" "+w:w;if(c.measureText(t).width>860){{c.fillText(line,540,y);line=w;y+=62}}else line=t}}c.fillText(line,540,y);
  c.fillStyle=G;c.font='500 34px "DM Sans", sans-serif';c.fillText(U.cvcta,540,1780)}}
$("#nl").addEventListener("submit",e=>{{e.preventDefault();const em=$("#nle").value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){{$("#nlm").textContent=U.nlneed;return}}
  try{{fetch("https://formsubmit.co/ajax/ola@benditocloset.pt",{{method:"POST",headers:{{"Content-Type":"application/json","Accept":"application/json"}},body:JSON.stringify({{email:em,signo:S[SG].pt,lua:MO?S[MO].pt:"",ascendente:AS?S[AS].pt:"",lingua:LANG,origem:"Oráculo da Madame Bendita",consentimento:"Sim",_subject:"Nova inscrição na previsão astral semanal",_template:"table",_captcha:"false"}}),keepalive:true}}).catch(()=>{{}})}}catch(x){{}}
  try{{window.bcEv&&bcEv("previsao")}}catch(x){{}}$("#nl").innerHTML='<div class="k">'+U.nlok_k+'</div><h3>'+U.nlok_h+'</h3><p>'+F(U.nlok_p,{{s:S[SG].n}})+'</p>'}});
async function blob(){{return new Promise(r=>$("#cv").toBlob(r,"image/png"))}}
$("#save").addEventListener("click",async()=>{{const {{base,luck}}=pieces();await Promise.all([...base,luck].filter(Boolean).map(id=>ready(P[id].foto)));draw();const b=await blob();const f=new File([b],U.file,{{type:"image/png"}});
  if(navigator.canShare&&navigator.canShare({{files:[f]}})){{try{{await navigator.share({{files:[f]}});toast(U.saved);return}}catch(e){{if(e.name==="AbortError")return}}}}
  const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(U.saved)}});
$("#share").addEventListener("click",async()=>{{const s=S[SG],u="https://benditocloset.pt/signos/",txt=F(U.sharetxt,{{c:skyChips().join(", "),t:(s.t[0]+" "+s.t[1]).trim()}});
  if(navigator.share){{try{{await navigator.share({{text:txt,url:u}});return}}catch(e){{if(e.name==="AbortError")return}}}}
  try{{await navigator.clipboard.writeText(txt+" "+u);toast(U.copied)}}catch(e){{}}}});

fetch("/",{{cache:"no-cache"}}).then(r=>r.text()).then(h=>{{
  const m=h.match(/const PECAS = (\[[\s\S]*?\n\]);/);const all=m?Function('"use strict";return '+m[1])():[];
  all.filter(p=>p.status==="disponivel"&&!p.mesma&&(p.foto||(p.fotos&&p.fotos[0]))).forEach(p=>P[p.id]={{id:p.id,marca:p.marca,nome:p.nome,preco:p.preco,foto:(p.foto||p.fotos[0]).replace(/^\//,"")}});
  const s=qs.get("s");if(S[s]){{SG=s;MO=S[qs.get("m")]?qs.get("m"):null;AS=S[qs.get("a")]?qs.get("a"):null;VE=S[qs.get("v")]?qs.get("v"):null;result()}}
  document.fonts&&document.fonts.ready.then(()=>{{if(SG)draw()}});
}});
}})();
</script>
</body>
</html>
'''
open('signos/index.html', 'w', encoding='utf-8').write(html)
print(len(html))
