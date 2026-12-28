// Uma página própria para cada peça (SEO): /peca/<id>/index.html, mais a lista /peca/.
// Corre sozinho dentro de gerar-catalogo.js. Uso direto: node scripts/paginas-pecas.js
// Depois de mudar peças (preço, estado, fotos) no index.html, correr: node scripts/gerar-catalogo.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const SITE = "https://benditocloset.pt";
const CAT = { casacos: "Casacos", bolsas: "Bolsas", sapatos: "Sapatos", roupas: "Roupas", acessorios: "Acessórios" };
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const curto = (s, n) => { s = String(s).replace(/\s+/g, " ").trim(); if (s.length <= n) return s; const c = s.slice(0, n - 1); return c.slice(0, c.lastIndexOf(" ")).replace(/[\s,·;:–-]+$/, "") + "…"; };
const nomeLimpo = n => String(n || "").replace(/\s*·\s*(nela|nele)\s*$/i, "");
const mini = f => { const t = "img/t/" + path.basename(f).replace(/\.[a-z]+$/i, ".jpg"); return fs.existsSync(path.join(root, t)) ? t : f; };

function lerPecas() {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const m = html.match(/const PECAS = (\[[\s\S]*?\n\]);/);
  if (!m) throw new Error("Lista PECAS não encontrada");
  const P = vm.runInNewContext(m[1]);
  for (const a of P.filter(p => p.mesma)) { const o = P.find(x => x.id === a.mesma); if (!o) continue;
    const fo = o.fotos || [o.foto]; o.fotos = fo.concat((a.fotos || [a.foto]).filter(f => f && !fo.includes(f))); }
  // ordem da loja: as novidades (antes de versace-oculos) aparecem primeiro
  const L = P.filter(p => !p.mesma && p.foto), k = L.findIndex(p => p.id === "versace-oculos");
  return k > 0 ? L.slice(0, k).reverse().concat(L.slice(k)) : L;
}
const condicao = d => { const t = (d || "").toLowerCase(), s = t.replace(/nunca usad\w*/g, "");
  if (/usad|seminov|sinais de uso|marcas de uso/.test(s)) return "used"; if (/nunca usad|com etiqueta|\bnov[oa]s?\b/.test(t)) return "new"; return "used"; };

const CSS = `*{box-sizing:border-box}body{margin:0;background:#F7F3EC;color:#1C1517;font:300 16px/1.6 Jost,system-ui,sans-serif}a{color:inherit}
header{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid #E6DCCF;background:#F7F3EC;position:sticky;top:0;z-index:2}
header .logo{font:500 13px Jost,sans-serif;letter-spacing:.34em;text-transform:uppercase;text-decoration:none}header nav a{font-size:13px;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;margin-left:16px}
main{max-width:1080px;margin:0 auto;padding:18px 20px 40px}.mig{font-size:12.5px;letter-spacing:.06em;color:#6F625C;margin:0 0 14px}.mig a{text-decoration:none}
.peca{display:grid;grid-template-columns:1.15fr 1fr;gap:34px;align-items:start}@media(max-width:760px){.peca{grid-template-columns:1fr;gap:18px}}
.fotos{display:grid;gap:10px}.fotos img{width:100%;height:auto;display:block;background:#EFE7DD}
.info{position:sticky;top:84px}.marca{font-size:12px;letter-spacing:.28em;text-transform:uppercase;margin:0}
h1{font:400 clamp(30px,5vw,44px)/1.08 "Bodoni Moda",Georgia,serif;margin:6px 0 10px}.preco{font:400 26px "Bodoni Moda",Georgia,serif;margin:0 0 4px}
.bol{display:flex;align-items:center;gap:5px;margin:-4px 0 14px;font-size:13px}.bol i{display:inline-block;width:10px;height:10px;border-radius:50%;border:1px solid #1C1517}.bol i.on{background:#1C1517}.bol span{margin-left:6px}.estado{display:inline-block;font-size:11.5px;letter-spacing:.18em;text-transform:uppercase;border:1px solid #1C1517;padding:4px 10px;margin:6px 0 14px}.estado.v{background:#1C1517;color:#fff}
.det{margin:0 0 18px}.bt{display:block;text-align:center;text-decoration:none;padding:15px 18px;font-size:13px;letter-spacing:.2em;text-transform:uppercase;margin:0 0 10px;border:1px solid #1C1517}
.bt.p{background:#1C1517;color:#fff}.notas{font-size:14px;color:#4D423E;border-top:1px solid #E6DCCF;margin-top:18px;padding-top:14px}.notas p{margin:0 0 8px}
h2{font:400 28px "Bodoni Moda",Georgia,serif;margin:46px 0 14px}.rel{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
.rel a{text-decoration:none}.rel img{width:100%;aspect-ratio:2/3;object-fit:cover;object-position:top;display:block;background:#EFE7DD}.rel small{display:block;font-size:11px;letter-spacing:.18em;text-transform:uppercase;margin-top:8px}.rel span{display:block;font-size:14px;line-height:1.35}.rel b{font-weight:500}
footer{border-top:1px solid #E6DCCF;padding:26px 20px;text-align:center;font-size:13px;color:#6F625C}footer a{margin:0 8px}`;

function cabeca({ titulo, desc, url, img, extra, noindex }) {
  return `<!doctype html>
<html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}">${noindex ? '\n<meta name="robots" content="noindex,follow">' : ""}
<meta property="og:site_name" content="Bendito Closet"><meta property="og:locale" content="pt_PT"><meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}">${extra || ""}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="192x192" href="/img/favicon-192.png"><link rel="apple-touch-icon" href="/img/app-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;1,6..96,400&family=Jost:wght@300;400;500&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
<header><a class="logo" href="/">Bendito Closet</a><nav><a href="/peca/">Peças</a><a href="/revista/">Revista</a></nav></header>`;
}
const RODAPE = `<footer><p>Moda pre-loved de marca · peças únicas · envio para Portugal e União Europeia</p><p><a href="/">Loja</a><a href="/peca/">Todas as peças</a><a href="https://wa.me/351936796783">WhatsApp +351 936 796 783</a><a href="/encomenda/">Seguir a encomenda</a><a href="/privacidade/">Privacidade</a></p><p>© 2026 Bendito Closet</p></footer>
</body></html>
`;
/* Estado da peça em 5 bolinhas (27/12/2026), com a mesma regra da loja (index.html, ESTADO) */
function estadoDe(p) {
  const d = (p.detalhe || "").toLowerCase();
  if (/ótimo estado|otimo estado/.test(d)) return "otimo";
  if (/marcas|falha|fios soltos|desgaste|sinais de uso|bom estado|defeito/.test(d.replace(/sem (defeitos?|marcas|falhas?|sinais de uso|desgaste)/g, ""))) return "bom";
  if (/nunca usad|\bnov[oa]s?\b|com etiqueta|na caixa/.test(d) && !/usad[oa]s? (uma|\d|duas|tr[eê]s|poucas)/.test(d)) return "novo";
  if (/usad|como nov|seminov/.test(d)) return "otimo";
  return "";
}
function bolinhas(p) {
  const e = estadoDe(p); if (!e) return "";
  const n = { novo: 5, otimo: 4, bom: 3 }[e], t = { novo: "Novo · nunca usado", otimo: "Em ótimo estado", bom: "Em bom estado" }[e];
  const uso = ((p.detalhe || "").match(/usad[oa]s? (uma vez|\d+ vezes|duas vezes|tr[eê]s vezes|poucas vezes|algumas vezes)/i) || [])[0];
  let b = ""; for (let k = 0; k < 5; k++) b += `<i class="${k < n ? "on" : ""}"></i>`;
  return `<p class="bol" aria-label="${t}">${b}<span>${t}${uso ? " · " + uso : ""}</span></p>`;
}
function cartao(p) {
  return `<a href="/peca/${esc(p.id)}/"><img src="/${esc(mini(p.foto))}" alt="${esc(p.marca + " " + nomeLimpo(p.nome))}" loading="lazy" width="300" height="375"><small>${esc(p.marca)}</small><span>${esc(nomeLimpo(p.nome))}</span><b>${esc(p.preco)} €</b></a>`;
}

function gerar() {
  const L = lerPecas(), disp = L.filter(p => p.status === "disponivel");
  const dir = path.join(root, "peca");
  // limpar páginas de peças que já não existem
  if (fs.existsSync(dir)) for (const d of fs.readdirSync(dir)) { const f = path.join(dir, d); if (fs.statSync(f).isDirectory() && !L.some(p => p.id === d)) fs.rmSync(f, { recursive: true }); }
  fs.mkdirSync(dir, { recursive: true });
  for (const p of L) {
    const nome = nomeLimpo(p.nome), vendida = p.status !== "disponivel", url = `${SITE}/peca/${p.id}/`;
    const fotos = (p.fotos && p.fotos.length ? p.fotos : [p.foto]).filter(Boolean);
    const cat = CAT[p.cat] || "Peças";
    const titulo = curto(`${p.marca} ${nome} · ${p.preco} € · pre-loved`, 62) + " | Bendito Closet";
    const desc = curto(`${p.marca} ${nome} em segunda mão por ${p.preco} €. ${(p.detalhe || "").replace(/\s*·\s*/g, ", ")}. Peça única, envio para Portugal e UE.`, 158);
    /* Peças de um closet (26/12/2026): a página leva para o closet da dona, com as outras peças dela primeiro */
    const CLN = { "dani-schutte": "Closet da Dani" }, cln = p.closet && CLN[p.closet];
    const doCl = cln ? disp.filter(x => x.id !== p.id && x.closet === p.closet) : [];
    const rel = cln ? doCl.concat(disp.filter(x => x.id !== p.id && x.cat === p.cat && x.closet !== p.closet)).slice(0, Math.max(6, doCl.length)) : disp.filter(x => x.id !== p.id && x.cat === p.cat).slice(0, 6);
    if (rel.length < 6) rel.push(...disp.filter(x => x.id !== p.id && x.cat !== p.cat && !rel.includes(x)).slice(0, 6 - rel.length));
    const ld = { "@context": "https://schema.org", "@graph": [
      { "@type": "Product", "@id": url + "#peca", name: `${p.marca} ${nome}`, sku: p.id, brand: { "@type": "Brand", name: p.marca }, category: cat,
        image: fotos.map(f => `${SITE}/${f}`), description: `${nome}. ${p.detalhe || ""}`.trim(), url,
        offers: { "@type": "Offer", price: Number(p.preco).toFixed(2), priceCurrency: "EUR", url,
          availability: vendida ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
          itemCondition: condicao(p.detalhe) === "new" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
          seller: { "@type": "OnlineStore", name: "Bendito Closet", url: SITE + "/" },
          shippingDetails: require("./seo-envio.js").ENVIO, hasMerchantReturnPolicy: require("./seo-envio.js").DEVOLUCAO } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Bendito Closet", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: cat, item: `${SITE}/peca/#${p.cat}` },
        { "@type": "ListItem", position: 3, name: `${p.marca} ${nome}`, item: url }] }] };
    const extra = `\n<meta property="og:type" content="product"><meta property="product:price:amount" content="${Number(p.preco).toFixed(2)}"><meta property="product:price:currency" content="EUR"><meta property="product:availability" content="${vendida ? "out of stock" : "in stock"}">\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
    const wa = `https://wa.me/351936796783?text=${encodeURIComponent(`Olá! Tenho interesse na peça ${p.marca} ${nome} (${p.preco} €): ${url}`)}`;
    const html = cabeca({ titulo, desc, url, img: `${SITE}/${fotos[0]}`, extra, noindex: vendida }) + `
<main>
<p class="mig"><a href="/">Bendito Closet</a> › ${cln ? `<a href="/closet/?d=${esc(p.closet)}">${esc(cln)}</a>` : `<a href="/peca/#${esc(p.cat)}">${esc(cat)}</a> › ${esc(p.marca)}`}</p>
<article class="peca">
<div class="fotos">${fotos.map((f, i) => `<img src="/${esc(f)}" alt="${esc(`${p.marca} ${nome}${i ? " – foto " + (i + 1) : ""} · Bendito Closet`)}"${i ? ' loading="lazy"' : ' fetchpriority="high"'}>`).join("")}</div>
<div class="info">
${cln ? `<p class="marca"><a href="/closet/?d=${esc(p.closet)}" style="color:inherit">${esc(cln)}</a>${p.marca && p.marca !== "Sem marca" ? " · " + esc(p.marca) : ""}</p>` : `<p class="marca">${esc(p.marca)}</p>`}
<h1>${esc(nome)}</h1>
<p class="preco">${esc(p.preco)} €</p>
<span class="estado${vendida ? " v" : ""}">${vendida ? "Vendida" : "Peça única · disponível"}</span>${vendida ? "" : bolinhas(p)}
<p class="det">${esc(p.detalhe || "")}</p>
${vendida ? `<p>Esta peça já encontrou uma nova casa. Veja abaixo outras peças parecidas.</p><a class="bt p" href="/">Ver as peças disponíveis</a>` : `<a class="bt p" href="/?peca=${encodeURIComponent(p.id)}">Comprar</a><a class="bt" href="${esc(wa)}" rel="noopener">Perguntar pelo WhatsApp</a>`}
<div class="notas">${cln ? `<p><b>Do ${esc(cln)}:</b> peça de um closet, verificada e enviada pelo Bendito Closet. Pode juntar no mesmo saco com as peças da loja e pagar tudo de uma vez, também com Klarna · não entra em descontos nem cupões.</p>` : `<p><b>Pre-loved de marca:</b> peça original, em segunda mão, com curadoria da Marianna Werneck.</p>`}<p><b>Envio:</b> Portugal e União Europeia, com seguimento.</p><p><b>Devolução:</b> 14 dias depois de receber. <a href="/#devolucoes">Como funciona</a></p></div>
</div>
</article>
<h2>${cln ? "Mais do " + esc(cln) : (vendida ? "Peças parecidas" : "Também pode gostar")}</h2>
${cln ? `<p><a class="bt" href="/closet/?d=${esc(p.closet)}" style="display:inline-block;margin:0 0 18px">Ver o ${esc(cln)} →</a></p>` : ""}<div class="rel">${rel.map(cartao).join("")}</div>
</main>
` + RODAPE;
    fs.mkdirSync(path.join(dir, p.id), { recursive: true });
    fs.writeFileSync(path.join(dir, p.id, "index.html"), html);
  }
  // Lista de todas as peças disponíveis, por categoria
  const blocos = Object.keys(CAT).map(c => { const lst = disp.filter(p => p.cat === c); return lst.length ? `<h2 id="${c}">${CAT[c]}</h2><div class="rel">${lst.map(cartao).join("")}</div>` : ""; }).join("\n");
  const idx = cabeca({ titulo: "Todas as peças pre-loved de marca | Bendito Closet", desc: curto(`Todas as peças disponíveis no Bendito Closet: casacos, bolsas, sapatos, roupas e acessórios de marca em segunda mão. ${disp.length} peças únicas, envio para Portugal e UE.`, 158), url: `${SITE}/peca/`, img: `${SITE}/img/og-bendito.jpg` }) + `
<main><p class="mig"><a href="/">Bendito Closet</a> › Todas as peças</p><h1>Todas as peças</h1><p>${disp.length} peças únicas de marca, em segunda mão. Cada uma existe uma única vez: quando sai, sai.</p>
${blocos}
</main>
` + RODAPE;
  fs.writeFileSync(path.join(dir, "index.html"), idx);
  return { total: L.length, disp: disp.length };
}
module.exports = { gerar };
if (require.main === module) { const r = gerar(); console.log(`peca/: ${r.total} páginas (${r.disp} disponíveis)`); }
