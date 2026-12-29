// Gera catalogo.csv (feed de produtos para o Meta Commerce Manager / Instagram Shopping)
// a partir da lista PECAS do index.html.  Uso: node scripts/gerar-catalogo.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const m = html.match(/const PECAS = (\[[\s\S]*?\n\]);/);
if (!m) throw new Error("Lista PECAS não encontrada");
const PECAS = vm.runInNewContext(m[1]);
// Bendito é unissex: as entradas "mesma" (fotos nele) não são produtos à parte; as fotos juntam-se à peça real
for (const a of PECAS.filter(p => p.mesma)) { const o = PECAS.find(x => x.id === a.mesma); if (!o) continue;
  const fo = o.fotos || [o.foto]; o.fotos = fo.concat((a.fotos || [a.foto]).filter(f => f && !fo.includes(f))); }
for (let i = PECAS.length - 1; i >= 0; i--) if (PECAS[i].mesma) PECAS.splice(i, 1);
const SITE = "https://benditocloset.pt";
const condicao = d => {
  const t = (d || "").toLowerCase();
  const semNunca = t.replace(/nunca usad\w*/g, "");
  if (/usad|seminov|sinais de uso|marcas de uso/.test(semNunca)) return "used";  // já foi usada
  if (/nunca usad|com etiqueta|\bnov[oa]s?\b/.test(t)) return "new";            // nunca usada / com etiqueta
  return "used";
};
const csv = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
const cols = ["id","title","description","availability","condition","price","link","image_link","additional_image_link","brand"];
const linhas = [cols.join(",")];
let n = 0;
for (const p of PECAS) {
  if (!p.foto) continue;                      // sem foto não entra no catálogo
  const extra = (p.fotos || []).filter(f => f !== p.foto).map(f => `${SITE}/${f}`).join(",");
  linhas.push([
    p.id,
    `${p.marca} – ${p.nome}`.slice(0, 200),
    `${p.nome}. ${(p.detalhe || "").replace(/[.\s]*$/, ".")} Peça única, em segunda mão, da loja Bendito Closet. Compra pelo WhatsApp.`.slice(0, 9999),
    p.status === "disponivel" ? "in stock" : "out of stock",
    condicao(p.detalhe),
    `${Number(p.preco).toFixed(2)} EUR`,
    `${SITE}/?peca=${encodeURIComponent(p.id)}`,
    `${SITE}/${p.foto}`,
    extra,
    p.marca,
  ].map(csv).join(","));
  n++;
}
fs.writeFileSync(path.join(root, "catalogo.csv"), linhas.join("\n") + "\n");
console.log(`catalogo.csv: ${n} peças`);

// ── SEO para o Google: sitemap.xml + dados estruturados (JSON-LD) no index.html ──
const hoje = new Date().toISOString().slice(0, 10);
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const paginas = ["/", "/looks/", "/lookbook/", "/lojas/", "/portfolio/", "/collab/", "/imprensa/", "/imprensa/natal/", "/closet-da-lu/", "/vender/", "/match/", "/galeria/", "/arte/"];
const disp = PECAS.filter(p => p.foto && p.status === "disponivel");
const urls = [...paginas.map(u => SITE + u), SITE + "/peca/", ...disp.map(p => `${SITE}/peca/${encodeURIComponent(p.id)}/`)];
fs.writeFileSync(path.join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(u => `  <url><loc>${esc(u)}</loc><lastmod>${hoje}</lastmod></url>`).join("\n") + `\n</urlset>\n`);
const PAISES = ["PT","ES","FR","IT","DE","NL","BE","LU","IE","AT","DK","SE","FI","PL","CZ","SK","SI","HR","HU","RO","BG","GR","CY","MT","EE","LV","LT","CH","NO","GB"];
// Avaliações reais publicadas no site (const AVALIACOES do index.html), na ficha da loja
const AVAL = (() => { try { const m = fs.readFileSync(path.join(root, "index.html"), "utf8").match(/const AVALIACOES = (\[[\s\S]*?\]);/); return m ? JSON.parse(m[1].replace(/,\s*\]$/, "]")) : []; } catch (e) { return []; } })();
const AVAL_LD = AVAL.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: (AVAL.reduce((a, r) => a + r.estrelas, 0) / AVAL.length).toFixed(1), reviewCount: AVAL.length, bestRating: 5, worstRating: 1 },
  review: AVAL.map(r => ({ "@type": "Review", author: { "@type": "Person", name: r.nome }, reviewRating: { "@type": "Rating", ratingValue: r.estrelas, bestRating: 5 }, reviewBody: r.texto })) } : {};
const DEVOLUCAO = { "@type": "MerchantReturnPolicy", applicableCountry: PAISES,
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: 14,
  returnMethod: "https://schema.org/ReturnByMail", returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
  merchantReturnLink: SITE + "/#devolucoes" };
const ld = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": SITE + "/#site", name: "Bendito Closet", alternateName: ["Bendito Closet Portugal", "benditocloset.pt"],
      url: SITE + "/", inLanguage: "pt-PT", publisher: { "@id": SITE + "/#loja" } },
    { "@type": "OnlineStore", "@id": SITE + "/#loja", name: "Bendito Closet", url: SITE + "/",
      logo: SITE + "/img/logo-quadrado.png", image: SITE + "/img/og-bendito.jpg",
      description: "Boutique online de moda pre-loved de marca, em segunda mão: bolsas, casacos, roupas, sapatos e acessórios. Peças únicas, envio para Portugal e toda a União Europeia.",
      areaServed: "European Union", hasMerchantReturnPolicy: DEVOLUCAO, ...AVAL_LD, sameAs: ["https://www.instagram.com/benditocloset.pt/"],
      legalName: "Título Decimal, Unipessoal Lda", taxID: "PT516449362", vatID: "PT516449362", foundingDate: "2026",
      founder: { "@type": "Person", name: "Marianna Werneck" },
      address: { "@type": "PostalAddress", addressLocality: "Ermesinde", addressCountry: "PT" },
      email: "ola@benditocloset.pt", telephone: "+351936796783",
      contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: "ola@benditocloset.pt", telephone: "+351936796783", availableLanguage: ["Portuguese", "English", "Spanish"] },
      paymentAccepted: "Cartão, MB WAY, Apple Pay, Google Pay, Klarna (pagamento processado pela Stripe)", currenciesAccepted: "EUR",
      subjectOf: { "@type": "NewsArticle", headline: "Brasileira perde emprego e transforma closet em negócio", publisher: { "@type": "Organization", name: "Público" }, datePublished: "2026-12-09", url: "https://www.publico.pt/2026/12/09/publico-brasil/noticia/natal-segunda-mao-brasileira-perde-emprego-transforma-closet-negocio-2197626" } },
    { "@type": "ItemList", name: "Peças disponíveis", itemListElement: disp.map((p, i) => ({
      "@type": "ListItem", position: i + 1, item: {
        "@type": "Product", name: `${p.marca} – ${p.nome}`, sku: p.id, brand: { "@type": "Brand", name: p.marca },
        image: (p.fotos && p.fotos.length ? p.fotos : [p.foto]).map(f => `${SITE}/${f}`),
        description: `${p.nome}. ${p.detalhe || ""}`.trim(),
        url: `${SITE}/peca/${encodeURIComponent(p.id)}/`,
        offers: { "@type": "Offer", price: Number(p.preco).toFixed(2), priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
          itemCondition: condicao(p.detalhe) === "new" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
          url: `${SITE}/peca/${encodeURIComponent(p.id)}/`, seller: { "@id": SITE + "/#loja" },
          hasMerchantReturnPolicy: DEVOLUCAO, shippingDetails: require("./seo-envio.js").ENVIO } } })) }
  ]
};
const bloco = `<script type="application/ld+json" id="ld">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
let novo = html.replace(/<script type="application\/ld\+json" id="ld">[\s\S]*?<\/script>/, bloco);
if (novo === html && !html.includes('id="ld"')) novo = html.replace("</head>", bloco + "\n</head>");
fs.writeFileSync(path.join(root, "index.html"), novo);
console.log(`sitemap.xml: ${urls.length} links · JSON-LD: ${disp.length} produtos`);

// Página própria de cada peça (SEO): peca/<id>/index.html
const pg = require("./paginas-pecas.js").gerar();
console.log(`peca/: ${pg.total} páginas (${pg.disp} disponíveis)`);

// Bendito Match (/match): peças disponíveis, uma por peça real, com a primeira foto que não seja da Marianna
{
  const tam = d => { const m = /tamanho ([^·,]+)/i.exec(d || ""); return m ? m[1].trim() : ""; };
  const FORA_MATCH = ["closet-da-lu", "lu"];   // closets que não entram no Match (26/12/2026: só o da Lu fica de fora)
  const lista = PECAS.filter(p => p.status === "disponivel" && p.foto && !FORA_MATCH.includes(p.closet)).map(p => {
    const fotos = (p.fotos || [p.foto]).filter(f => f && !/marianna/i.test(f));
    return { id: p.id, marca: p.marca, nome: p.nome, cat: p.cat, preco: p.preco, tam: tam(p.detalhe), foto: fotos[0] || "" };
  }).filter(p => p.foto);
  fs.mkdirSync(path.join(root, "match"), { recursive: true });
  fs.writeFileSync(path.join(root, "match", "pecas.json"), JSON.stringify(lista));
  /* Peças de closets guardadas na lista da loja (ex.: Closet da Dani): a página /closet/?d=… junta-as às que a dona sobe */
  const pc = {};
  PECAS.filter(p => p.closet && !p.vend && p.foto).forEach(p => { (pc[p.closet] = pc[p.closet] || []).push({ id: p.id, cat: p.cat, tam: tam(p.detalhe), marca: p.marca, nome: p.nome, preco: p.preco, foto: "/" + p.foto, status: p.status === "vendido" ? "vendido" : "disponivel", novo: p.novo || "" }); });
  Object.values(pc).forEach(l => l.sort((a, b) => (Date.parse(b.novo) || 0) - (Date.parse(a.novo) || 0)));
  fs.mkdirSync(path.join(root, "closet"), { recursive: true });
  fs.writeFileSync(path.join(root, "closet", "pecas-site.json"), JSON.stringify(pc));
  console.log("match/pecas.json: " + lista.length + " peças");
}
