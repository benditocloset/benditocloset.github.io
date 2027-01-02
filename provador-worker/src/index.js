// Bendito Closet · ponte segura entre o site e a FASHN (provador virtual com IA)
// Segredos/ligações na Cloudflare: FASHN_KEY (segredo), LIMITS (KV). Opcionais: PER_DAY (3), TOTAL_DAY (40).
const ALLOWED = ["https://benditocloset.pt", "https://www.benditocloset.pt"];
// Instruções para a IA: vestir só a peça da loja (a foto da loja mostra uma modelo; ignorar o resto do look dela)
const KEEP = " Preserve the person's face exactly as in the original photo: same identity, features, skin, expression and hair; do not retouch or change the face. The garment fabric is fully opaque: sleeves and body fully cover the skin underneath, with no tattoos or skin showing through, and the print follows the garment's natural folds without distortion. Keep the hands, phone and accessories unchanged.";
// Se a pessoa estiver de roupa interior ou fato de banho, completar com um básico (t-shirt branca e calças de ganga)
// Casaco por cima de outra peça já provada: o casaco fica ABERTO e a blusa/body continua à vista
const LAYER = "open jacket, unzipped and worn open over the current top, top underneath stays visible; keep the face exactly as in the photo";  // a FASHN pede prompts curtos, tipo "open jacket"
const HINT = {
  watch: " The product is a wristwatch: put it on the person's wrist, replacing any watch or smartwatch they already wear. Adjust the arm pose naturally (for example, one hand resting near the waist or chest with the wrist turned to the camera) so the watch face is clearly visible and sharp. The rest of the body and the face stay the same.",
  glasses: " The product is a pair of sunglasses: place them correctly on the person's face, centred on the eyes, resting on the nose and ears, with both lenses fully visible and the same shape, size and logo as in the product photo. Keep the head facing the camera. Do not change the face shape or features around the glasses.",
  layer: " The product is a jacket or coat: put it ON TOP of what the person is already wearing, worn open at the front, so the top underneath stays visible in the opening. Do not remove or replace the top, trousers or skirt already on the person. Copy the jacket's fabric, sequins or print, colours and length exactly.",
  bag: " Show the whole bag clearly, including its strap or chain, without hiding it behind the arm or phone."
};
const NEVER_BARE = " If no skirt, shorts or trousers are visible on the lower body (bare legs up to the hips, a long shirt or top with nothing underneath, underwear or swimwear), dress the lower body in classic mid-blue straight-leg jeans. If the upper body is only in underwear or swimwear, dress it in a plain white crew-neck t-shirt. Never leave the person partly undressed.";
const FILL = {
  bottoms: " If the person's upper body is in underwear, a bra or swimwear, dress it in a plain white crew-neck t-shirt.",
  shoes: NEVER_BARE,
  bags: NEVER_BARE,
  accessories: NEVER_BARE
};
const KEEP_ACC = " Preserve the person's face exactly as in the original photo: same identity, features, skin, expression and hair; do not retouch or change the face. Keep the clothes, background and phone unchanged.";
const JEANS_BARE = " If the person has nothing on the lower body (bare legs up to the hips, or only underwear or swimwear), dress the lower body in classic mid-blue straight-leg jeans; never leave the person without clothing on the lower body.";
const JEANS_ALL = " Also replace whatever they wear on the lower body (skirt, shorts, dress hem, underwear) with classic mid-blue straight-leg jeans.";
const PROMPT = {
  tops: "Dress the person in the top/jacket from the product photo only, on the upper body. Do not remove, shorten or change anything on the lower body: keep any skirt, sarong, shorts, trousers or the lower part of a dress exactly as it is, with the top worn naturally over it. Keep the person's face, body, pose, hair and background.",
  bottoms: "Dress the person in the trousers/leggings from the product photo only. If the person wears a dress, replace it with these trousers and a simple plain fitted top in a neutral colour. Keep face, body, pose, hair and background.",
  "one-pieces": "Dress the person in the dress/one-piece from the product photo only, replacing their current outfit. Keep face, body, pose, hair and background.",
  shoes: "Put the shoes/sneakers from the product photo on the person's feet only; ignore the rest of the outfit in the product photo. Keep everything else the same.",
  bags: "Add the bag from the product photo to the person, carried naturally on the shoulder or in the hand; ignore the rest of the outfit in the product photo. Keep everything else the same.",
  accessories: "Add only the accessory from the product photo (e.g. watch, sunglasses, scarf) to the person, worn naturally; ignore the rest of the outfit in the product photo. Keep everything else the same.",
  auto: "Dress the person in the main garment from the product photo only. Keep face, body, pose, hair and background."
};
// Aviso à Marianna (1 vez por dia por motivo): o servidor marca, e o navegador de quem viu o aviso envia o e-mail (como a newsletter)
async function avisar(env, motivo) {
  const day = new Date().toISOString().slice(0, 10), k = `aviso:${day}:${motivo}`;
  if (await env.LIMITS.get(k)) return null;
  await env.LIMITS.put(k, "1", { expirationTtl: 172800 });
  return motivo;
}
// Empréstimo de peças: cria o pagamento da caução na Stripe com o valor calculado aqui,
// a partir dos preços publicados no site. Segredo na Cloudflare: STRIPE_KEY (chave restrita, só "Checkout Sessions: escrita").
// Portes de ida e volta por conta da Bendito Closet (decisão de 25/11/2026): o pagamento é só a caução.
const PORTES = { envio: [0, 0], mao: [0, 0] };
const PORTES_NOME = { envio: "Envio para a morada (portes ida e volta pela Bendito Closet)", mao: "Levantamento em mão (Ermesinde)" };
async function pecasDoSite(env) {
  const P = await pecasDoSiteBase();
  if (env && env.LIMITS) { try { const O = await ovrLer(env); for (const id of Object.keys(O)) { const p = P[id], v = O[id]; if (!p || !v) continue; if (v.preco) p.preco = v.preco; if (v.marca) p.marca = v.marca; if (v.tam) p.detalhe = String(p.detalhe || "").replace(/\b(tamanho|número) [^·]+?( ·|$)/, (m, a, b) => a + " " + v.tam + b); } } catch (e) {} }
  if (env && env.LIMITS) { try { for (const p of await cpAprovadas(env)) if (!P[p.id]) P[p.id] = Object.assign({ mesma: "" }, p); } catch (e) {} }
  return P;
}
async function pecasDoSiteBase() {
  const h = await (await fetch("https://benditocloset.pt/?w=" + Math.floor(Date.now() / 300000), { cf: { cacheTtl: 300 } })).text();
  const m = h.match(/const PECAS = (\[[\s\S]*?\n\]);/); const P = {};
  if (!m) return P;
  for (const l of m[1].split("\n")) {
    const id = l.match(/^\s*\{\s*id:"([^"]+)"/); if (!id) continue;
    const g = k => { const r = l.match(new RegExp("\\b" + k + ":\\s*\"([^\"]*)\"")); return r ? r[1] : ""; };
    const pr = l.match(/\bpreco:\s*([\d.]+)/);
    const fo = l.match(/\bfotos?:\s*\[?\s*"([^"]+)"/);
    P[id[1]] = { mesma: g("mesma"), closet: g("closet"), cat: g("cat"), marca: g("marca"), nome: g("nome"), detalhe: g("detalhe"), status: g("status"), preco: pr ? +pr[1] : 0, foto: fo ? fo[1] : "", promo: (l.match(/\bpromo:\s*([\d.]+)/) || [])[1] ? +l.match(/\bpromo:\s*([\d.]+)/)[1] : 0, promoAte: g("promoAte") };
  }
  return P;
}
async function caucao(req, env, j) {
  if (!env.STRIPE_KEY) return j({ error: "sem_chave" }, 503);
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const code = String(b.code || ""), ship = String(b.ship || ""), email = String(b.email || "").trim(), ids = Array.isArray(b.ids) ? b.ids.map(String) : [];
  const d1 = String(b.d1 || ""), d2 = String(b.d2 || "");
  if (!/^BC-[A-Z0-9]{4}$/.test(code) || !PORTES[ship] || !/^\S+@\S+\.\S+$/.test(email) || !ids.length || ids.length > 30 || !/^\d{4}-\d{2}-\d{2}$/.test(d1) || !/^\d{4}-\d{2}-\d{2}$/.test(d2)) return j({ error: "dados" }, 400);
  // A caução é só retida no cartão (não é cobrada). A Stripe mantém a retenção 7 dias: a devolução tem de ser até 6 dias depois do pedido.
  const hoje = new Date(); hoje.setUTCHours(12, 0, 0, 0); const lim = new Date(hoje); lim.setUTCDate(lim.getUTCDate() + 6);
  if (new Date(d2 + "T12:00:00Z") > lim || d2 < d1) return j({ error: "datas" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10), k = `cau:${day}:${ip}`, n = +((await env.LIMITS.get(k)) || 0);
  if (n >= 15) return j({ error: "limite" }, 429);
  await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 });
  const P = await pecasDoSite(env), sel = [];
  const fora = await pecasFora(env);
  for (const id of new Set(ids)) { const p = P[id]; if (!p || p.status === "vendido" || fora.colab.includes(id) || fora.emprestadas.includes(id) || !(p.preco > 0)) return j({ error: "peca", id }, 400); p.id = id; sel.push(p); }
  const cau = Math.round(sel.reduce((a, p) => a + p.preco, 0) * 100);
  const big = sel.some(p => !["roupas", "acessorios"].includes(p.cat));
  const portes = PORTES[ship][big ? 1 : 0] * 2 * 100;
  const lista = sel.map(p => `${p.marca} ${p.nome} (${p.preco} €)`).join("; ");
  const fd = d => d.split("-").reverse().join("/");
  const f = new URLSearchParams();
  f.set("mode", "payment"); f.set("locale", "pt"); f.set("customer_email", email); f.set("client_reference_id", code);
  f.set("success_url", "https://benditocloset.pt/emprestimo/?pago=" + code); f.set("cancel_url", "https://benditocloset.pt/emprestimo/#caucao");
  f.set("line_items[0][quantity]", "1"); f.set("line_items[0][price_data][currency]", "eur"); f.set("line_items[0][price_data][unit_amount]", String(cau));
  f.set("line_items[0][price_data][product_data][name]", "Caução retida no cartão (não é cobrada) · pedido " + code);
  f.set("line_items[0][price_data][product_data][description]", lista.slice(0, 480));
  if (portes) {
    f.set("line_items[1][quantity]", "1"); f.set("line_items[1][price_data][currency]", "eur"); f.set("line_items[1][price_data][unit_amount]", String(portes));
    f.set("line_items[1][price_data][product_data][name]", "Portes ida e volta · " + PORTES_NOME[ship]);
  }
  const meta = { pedido: code, ids: sel.map(p => p.id).join(",").slice(0, 490), pecas: lista.slice(0, 490), datas: fd(d1) + " a " + fd(d2), envio: PORTES_NOME[ship], caucao_eur: (cau / 100).toFixed(2), portes_eur: (portes / 100).toFixed(2) };
  for (const [a, v] of Object.entries(meta)) { f.set(`metadata[${a}]`, v); f.set(`payment_intent_data[metadata][${a}]`, v); }
  f.set("payment_intent_data[description]", "Caução retida · empréstimo " + code + " · " + (cau / 100) + " €");
  f.set("payment_intent_data[capture_method]", "manual");
  f.set("allowed_payment_method_types[0]", "card");
  f.set("custom_text[submit][message]", "A caução fica só retida no seu cartão, não é cobrada. É libertada quando as peças voltam em bom estado, ou automaticamente ao fim de 7 dias.");
  const call = body => fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { "Authorization": "Bearer " + env.STRIPE_KEY, "Content-Type": "application/x-www-form-urlencoded" }, body });
  const r = await call(f.toString()), o = await r.json();
  if (!r.ok || !o.url) return j({ error: "stripe", detail: o.error && o.error.message }, 502);
  return j({ url: o.url, caucao: cau / 100, portes: portes / 100, total: (cau + portes) / 100, retida: true });
}

// Compra de peças: pagamento com o preço do site e só os portes escolhidos pela cliente (calculados aqui).
// Portugal, União Europeia e Reino Unido (Reino Unido aberto a 14/12/2026 por decisão da Marianna; sem Suíça e Noruega).
// Tabela aprovada a 25/11/2026: [roupa e acessórios, sapatos/malas/casacos]; CTT no continente grátis a partir de 100 €.
// Portes grátis acabaram a 17/12/2026 (decisão da Marianna): já não há portes grátis, nem a promoção até 31/12 nem acima de 100 €.
const PORTES_GRATIS_ATE = 0;
// Peças de 100 € ou mais: sem desconto nenhum, nem o cupão de boas-vindas BENDITO10 (decisão de 20/12/2026)
const SEM_DESC_DESDE = 100;
// Promoção de uma peça (ex.: Calendário do Advento, 22/12/2026): cobra promo até promoAte; a peça continua fora dos outros descontos
const pv = p => (p && p.promo > 0 && p.promoAte && Date.now() < Date.parse(p.promoAte)) ? p.promo : p.preco;
const ENVIO = {
  ctt: { n: "Portugal continental · Entrega em casa com seguimento · 2 a 3 dias úteis", p: [9, 11], min: 2, max: 3, c: ["PT"] },
  cex: { n: "Portugal continental · Correos Express · 24h", p: [10, 12], min: 1, max: 1, c: ["PT"] },
  ilhas: { n: "Açores e Madeira · CTT · 3 a 5 dias úteis", p: [9, 12], min: 3, max: 5, c: ["PT"] },
  eu: { n: "União Europeia · DHL ou Correos Express", p: [18, 24], min: 2, max: 6, c: ["ES","FR","IT","DE","NL","BE","LU","IE","AT","DK","SE","FI","PL","CZ","SK","SI","HR","HU","RO","BG","GR","CY","MT","EE","LV","LT"] },
  uk: { n: "Reino Unido · DHL ou Correos Express", p: [18, 24], min: 3, max: 7, c: ["GB"] },
};
// Códigos que o site aplica sozinho → cupões da conta Bendito Closet
// Black Friday prolongada até 14/12 23:59 (decisão de 28/11): BLACKFRIDAY15 e BENDITO10BF passam aos cupões novos BF15DEZ e B10BFDEZ (os antigos expiravam a 29/11)
// Jogo da memória (decisão de 27/11/2026): −5% em todas as compras, somado ao cupão de boas-vindas (1.ª compra) e à Black Friday
const CUPOES = { BENDITO10: "4PD8sCeI", BLACKFRIDAY15: "BF15DEZ", BENDITO10BF: "B10BFDEZ", BLACKFRIDAY15DEZ: "BF15DEZ", BENDITO10BFDEZ: "B10BFDEZ", JOGO5: "JOGO5", JOGO5BF: "JOGO5BF", BENDITO10JOGO5: "BENDITO10JOGO5", BENDITO10JOGO5BF: "BENDITO10JOGO5BF" };
// Depois da Black Friday (14/12/2026 23:59, Lisboa), os códigos com BF passam ao equivalente sem BF
const BF_FIM_MS = Date.UTC(2027, 0, 1, 0, 0, 0);
// Cupões de criadoras de conteúdo (contratos): −pct% nas peças abaixo de 100 €, somam-se aos outros descontos, nunca em peças de closets
const CRIADORAS = { BRU10: { pct: 10, ate: Date.parse("2027-02-01T00:00:00Z"), nome: "Bru Viragino (@bruviragino)" } };
const criaValida = c => { const x = CRIADORAS[c]; return x && Date.now() < x.ate ? c : ""; };
const codigoValido = c => Date.now() < BF_FIM_MS ? c : (/^BLACKFRIDAY15/.test(c) ? "" : c.replace(/BF(DEZ)?$/, ""));
const LOCAIS = ["pt", "en", "es", "fr", "de", "it"];
// ===== Reserva e venda automáticas: cada peça só pode ser paga uma vez =====
// KV "pcs" = { <id da peça>: {s: sessão Stripe, e: e-mail, ate: reservada até (ms), v: 1 se vendida} } — uma só chave, poucas escritas
const RES_MS = 30 * 60 * 1000;
const idsDe = ses => String((ses.metadata && ses.metadata.pecas) || "").split(",").map(x => x.trim()).filter(Boolean);
async function pcsLer(env) { try { return JSON.parse((await env.LIMITS.get("pcs")) || "{}"); } catch (e) { return {}; } }
async function pcsGravar(env, m) { await env.LIMITS.put("pcs", JSON.stringify(m)); }
async function pcGet(env, id) { return (await pcsLer(env))[id] || null; }
async function pcPut(env, id, meta) { const m = await pcsLer(env); m[id] = meta; await pcsGravar(env, m); }
// resolve uma reserva que já passou do prazo: pagou → vendida; não pagou → livre. Devolve [estado, mudou]
async function pcResolver(env, m) {
  if (!m) return ["", false];
  if (m.v) return ["vendido", false];
  if (m.ate > Date.now()) return ["reservado", false];
  try {
    const ses = await stp(env, "checkout/sessions/" + m.s);
    if (ses.payment_status === "paid") { m.v = 1; delete m.ate; return ["vendido", true]; }
    if (ses.status === "open") return ["reservado", false];
  } catch (e) { return ["", false]; }
  return [null, true]; // expirou sem pagar: apagar
}
async function pcEstado(env, id, m) {
  const all = await pcsLer(env); m = all[id];
  const [st, mudou] = await pcResolver(env, m);
  if (mudou) { if (st === null) delete all[id]; else all[id] = m; await pcsGravar(env, all); }
  return st || "";
}
async function pcVendidas(env, ses) { const m = await pcsLer(env); for (const id of idsDe(ses)) m[id] = { s: ses.id, v: 1 }; await pcsGravar(env, m); }
async function pcLibertar(env, ses) { const m = await pcsLer(env); let x = false; for (const id of idsDe(ses)) if (m[id] && m[id].s === ses.id) { delete m[id]; x = true; } if (x) await pcsGravar(env, m); }
async function estadoPecas(req, env, j) {
  const all = await pcsLer(env), out = { vendidas: [], reservadas: [] }; let mudou = false;
  const meuIp = "ip:" + (req.headers.get("CF-Connecting-IP") || "-"); /* 2/1/2027: quem abriu o pagamento não vê as próprias peças como «reservadas» e pode juntar mais peças no saco */
  for (const id of Object.keys(all)) {
    const [st, mu] = await pcResolver(env, all[id]);
    if (mu) { mudou = true; if (st === null) { delete all[id]; continue; } }
    if (st === "vendido") out.vendidas.push(id); else if (st === "reservado" && all[id] && all[id].e !== meuIp) out.reservadas.push(id);
  }
  if (mudou) await pcsGravar(env, all);
  try { const f = await pecasFora(env); out.colab = f.colab; out.emprestadas = f.emprestadas; } catch (e) {}
  out.n = Object.keys(all).length;
  try { out.ovr = await ovrLer(env); } catch (e) {}
  try { out.closet = (await cpAprovadas(env)).map(p => { const o = Object.assign({}, p); if (o.status === "vendido" && !out.vendidas.includes(o.id)) out.vendidas.push(o.id); o.status = "disponivel"; return o; }); } catch (e) {}
  return j(out);
}
// Peças fora da loja: "colab" (a Marianna marca na gestão, KV "colab") e "emprestadas" (caução retida na Stripe, metadata ids).
// Quando a caução é libertada, a peça volta a estar disponível sozinha. Cache de 60 s para não chamar a Stripe a cada visita.
const COLAB_INICIAL = ["adidas-calca-castanha"];
// Peças presas em collab pelo código (não dependem da gestão). 16/12/2026: casaco Adidas bordô (vai para a Bru Viragino) e gabardina Zara (a Bru pediu; dissemos que está em campanha).
const COLAB_FIXO = ["adidas-casaco-bordo", "adidas-casaco-bordo-ele", "zara-casaco-la"]; // 22/12/2026: a gabardina Zara voltou à venda (pedido da Marianna)
async function colabLer(env) { const v = await env.LIMITS.get("colab"); let l = []; try { l = v ? JSON.parse(v) : COLAB_INICIAL.slice(); } catch (e) { l = []; } return [...new Set([...l, ...COLAB_FIXO])]; }
async function pecasFora(env) {
  const ck = new Request("https://cache.bendito/fora"), c = caches.default;
  const hit = await c.match(ck); if (hit) return hit.json();
  const out = { colab: await colabLer(env), emprestadas: [] };
  try {
    const o = await stp(env, "payment_intents?limit=40");
    for (const pi of (o.data || [])) if (pi.status === "requires_capture" && pi.metadata && pi.metadata.ids) out.emprestadas.push(...String(pi.metadata.ids).split(",").filter(Boolean));
  } catch (e) {}
  await c.put(ck, new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=60" } }));
  return out;
}
// 29/12/2026: as páginas dos closets demoravam a abrir; a resposta fica guardada 1 a 2 minutos
async function kvCache(env, key, ttl, fn) {
  try { const hit = await env.LIMITS.get(key); if (hit) return new Response(hit, { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=60", "X-Cache": "hit" } }); } catch (e) {}
  const r = await fn(); if (!r || r.status !== 200) return r;
  const txt = await r.text(); try { await env.LIMITS.put(key, txt, { expirationTtl: ttl }); } catch (e) {}
  return new Response(txt, { status: 200, headers: r.headers });
}

/* 2/1/2027: contas banidas por decisão da Marianna (só o SHA-256 do e-mail fica guardado, nunca o e-mail) */
const BAN_SHA = new Set(["b55b548b6b4fdc321dcb697931b82adcea9f7fc45f1fed13570ad5dd6cb495a1", "a24251bb712c4a24bb67e55a3817addc74f331b37ea126925adfd3397817aa56"]); // 2.º: pediu «Remover» da newsletter a 02/01/2027 e a Marianna mandou banir
async function shaBan(e) { try { const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(e || "").trim().toLowerCase()))); return BAN_SHA.has([...d].map(x => x.toString(16).padStart(2, "0")).join("")); } catch (x) { return false; } }
async function banido(req) { try { const b = await req.clone().json(); const e = String(b.email || "").trim().toLowerCase(); if (!e) return false;
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(e))); return BAN_SHA.has([...d].map(x => x.toString(16).padStart(2, "0")).join("")); } catch (e) { return false; } }
async function limparCacheEstado() { try { await caches.default.delete(new Request("https://cache.bendito/fora")); } catch (e) {} }
async function comprar(req, env, j) {
  if (!env.STRIPE_KEY) return j({ error: "sem_chave" }, 503);
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map(String))] : [];
  const e = ENVIO[String(b.ship || "")], lang = LOCAIS.includes(b.lang) ? b.lang : "pt", rawCode = String(b.code || "").toUpperCase(), cria = criaValida((rawCode.split("+")[1] || "").trim()), code = codigoValido(rawCode.split("+")[0]);
  if (!e || !ids.length || ids.length > 20) return j({ error: "dados" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10), k = `buy:${day}:${ip}`, n = +((await env.LIMITS.get(k)) || 0);
  if (n >= 40) return j({ error: "limite" }, 429);
  await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 });
  /* compra sem conta: a Stripe pede o e-mail no pagamento; a reserva fica presa ao aparelho (IP) */
  const quemCompra = (await quem(env, b.sessao)) || "", quemRes = quemCompra || ("ip:" + ip);
  const P = await pecasDoSite(env), sel = [], antigas = new Set();
  for (const id of ids) {
    const p = P[id]; if (!p || p.status === "vendido" || !(p.preco > 0)) return j({ error: "peca", id }, 409);
    if (!p.self && p.closet && (await env.LIMITS.get("importado:" + id))) return j({ error: "peca", id }, 409);
    { const fo = await pecasFora(env); if (fo.colab.includes(id) || fo.emprestadas.includes(id)) return j({ error: "peca", id }, 409); }
    const st = await pcEstado(env, id), m = await pcGet(env, id);
    if (st === "vendido") return j({ error: "peca", id }, 409);
    if (st === "reservado") { if (m.e !== quemRes) return j({ error: "reservada", id }, 409); antigas.add(m.s); }
    sel.push({ id, ...p });
  }
  // Tudo num só pagamento (20/12/2026): a loja envia as suas peças e cada closet envia as dele; os portes de cada envio somam-se
  for (const p of sel) if (p.self) { try { const c = await cpLer(env, p.id); if (c && c.guardaBendito) p._gb = 1; } catch (e) {} } /* 2/1/2027: peças guardadas com o Bendito seguem no mesmo envio (um só porte) */
  const origemDe = p => (p.self && !p._gb) ? "c:" + (p.closet || p.id) : "bendito";
  const grupos = {}; for (const p of sel) (grupos[origemDe(p)] = grupos[origemDe(p)] || []).push(p);
  const nEnvios = Object.keys(grupos).length;
  const doCloset = sel.some(p => p.self || p.closet), soCloset = sel.every(p => p.self || p.closet), clP = p => !!(p.self || p.closet);
  if (doCloset && quemCompra) for (const p of sel) if (p.self) { const c = await cpLer(env, p.id); if (c && c.email === quemCompra) return j({ error: "propria", id: p.id }, 409); }
  if (doCloset && !["ctt", "ilhas"].includes(String(b.ship))) return j({ error: "envio_closet" }, 409);
  // a mesma cliente a abrir o pagamento outra vez: fecha o pagamento anterior para não pagar duas vezes
  for (const sid of antigas) { try { await stp(env, "checkout/sessions/" + sid + "/expire", "POST"); } catch (e) {} }
  const sub = sel.reduce((a, p) => a + pv(p), 0);
  const portesPeca = {}; let portes = 0;
  for (const [o, ps] of Object.entries(grupos)) {
    let v = e.p[ps.some(p => !["roupas", "acessorios"].includes(p.cat)) ? 1 : 0];
    const subG = ps.reduce((a, p) => a + pv(p), 0);
    if (o === "bendito" && !ps.some(clP) && ((Date.now() < PORTES_GRATIS_ATE && (b.ship === "ctt" || b.ship === "cex")) || (e.gratis && subG >= e.gratis))) v = 0;
    if (o !== "bendito") portesPeca[ps[0].id] = v;  // nos closets quem vende paga a CTT: os portes do envio dela são-lhe devolvidos
    portes += v;
  }
  const f = new URLSearchParams();
  f.set("mode", "payment"); f.set("locale", lang);
  f.set("success_url", "https://benditocloset.pt/?compra=ok&s={CHECKOUT_SESSION_ID}");
  f.set("cancel_url", "https://benditocloset.pt/" + (ids.length === 1 ? "?peca=" + encodeURIComponent(ids[0]) : ""));
  // Peças de closets: o pagamento diz de que closet é a peça e que é enviada pela vendedora
  const donaDe = {};
  for (const p of sel) if (p.self || p.closet) { let c = null; try { c = await cpLer(env, p.id); } catch (e) {} let n = c ? (NICK_DONA[c.k] || c.nick || "") : ""; if (n && !/^closet/i.test(n)) n = "Closet " + n; donaDe[p.id] = n || "Closet"; }
  const CL_TXT = { pt: n => `Peça do ${n} · enviada pela vendedora, através do Bendito Closet`, en: n => `From ${n} · shipped by the seller, through Bendito Closet`, es: n => `Pieza del ${n} · enviada por la vendedora, a través de Bendito Closet`, fr: n => `Pièce du ${n} · envoyée par la vendeuse, via Bendito Closet`, de: n => `Aus dem ${n} · von der Verkäuferin verschickt, über Bendito Closet`, it: n => `Capo del ${n} · spedito dalla venditrice, tramite Bendito Closet` };
  sel.forEach((p, i) => {
    f.set(`line_items[${i}][quantity]`, "1");
    if (donaDe[p.id]) f.set(`line_items[${i}][price_data][product_data][description]`, (CL_TXT[lang] || CL_TXT.pt)(donaDe[p.id]).slice(0, 480));
    f.set(`line_items[${i}][price_data][currency]`, "eur");
    f.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(pv(p) * 100)));
    f.set(`line_items[${i}][price_data][product_data][name]`, (p.marca + " – " + p.nome + (donaDe[p.id] ? " · " + donaDe[p.id] : "")).slice(0, 250));
    if (p.foto) f.set(`line_items[${i}][price_data][product_data][images][0]`, /^https?:\/\//.test(p.foto) ? p.foto : "https://benditocloset.pt/" + p.foto.replace(/^\//, ""));
    f.set(`line_items[${i}][price_data][product_data][metadata][peca]`, p.id);
  });
  f.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
  f.set("shipping_options[0][shipping_rate_data][display_name]", (nEnvios > 1 ? ({ pt: nEnvios + " envios (loja e closet)", en: nEnvios + " parcels (shop and closet)", es: nEnvios + " envíos (tienda y clóset)", fr: nEnvios + " colis (boutique et dressing)", de: nEnvios + " Pakete (Shop und Closet)", it: nEnvios + " spedizioni (negozio e armadio)" }[lang] || nEnvios + " envios") + " · " + e.n : e.n).slice(0, 100));
  f.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(portes * 100));
  f.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", "eur");
  f.set("shipping_options[0][shipping_rate_data][delivery_estimate][minimum][unit]", "business_day");
  f.set("shipping_options[0][shipping_rate_data][delivery_estimate][minimum][value]", String(e.min));
  f.set("shipping_options[0][shipping_rate_data][delivery_estimate][maximum][unit]", "business_day");
  f.set("shipping_options[0][shipping_rate_data][delivery_estimate][maximum][value]", String(e.max));
  e.c.forEach((c, i) => f.set(`shipping_address_collection[allowed_countries][${i}]`, c));
  f.set("phone_number_collection[enabled]", "true");
  f.set("expires_at", String(Math.floor((Date.now() + RES_MS) / 1000) + 10));
  const emailDado = !quemCompra && /^[^@\s]{1,64}@[^@\s]{1,120}\.[^@\s]{2,20}$/.test(String(b.email || "").trim()) ? String(b.email).trim().toLowerCase() : "";
  /* 2/1/2027: o e-mail é pedido na página; o servidor não bloqueia, para não travar quem tem a página antiga aberta (ex.: navegador do Instagram) */
  const cus = quemCompra ? await clienteStripe(env, quemCompra, e.c) : null;
  if (cus) { f.set("customer", cus); f.set("customer_update[shipping]", "auto"); f.set("customer_update[name]", "auto"); }
  else if (quemCompra) f.set("customer_email", quemCompra);
  else { f.set("customer_creation", "always"); if (emailDado) { f.set("customer_email", emailDado); f.set("metadata[email_dado]", emailDado); } }
  // Peças dos closets ficam fora de todos os descontos (17/12/2026): sem cupão e sem campo de código no pagamento
  const caras = sel.some(p => p.preco >= SEM_DESC_DESDE), codBF = /BF(DEZ)?$|^BLACKFRIDAY15/.test(code), codJogo = /JOGO5/.test(code), codB10 = /^BENDITO10/.test(code);
  if (doCloset && !soCloset && (code || cria)) {
    // Loja + closet no mesmo pagamento: o desconto entra só nas peças da loja, direto no preço; as dos closets ficam a preço cheio, sem campo de código
    const fc = cria ? 1 - CRIADORAS[cria].pct / 100 : 1;
    sel.forEach((p, i) => { if (clP(p)) return; const fat = p.preco >= SEM_DESC_DESDE ? 1 : (codBF ? 0.85 : 1) * (codJogo ? 0.95 : 1) * (codB10 ? 0.9 : 1) * fc; f.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(pv(p) * fat * 100))); });
    f.set("metadata[desconto]", [code, cria].filter(Boolean).join(" + ") + " (só nas peças da loja; closets sem desconto)");
    if (cria) { f.set("metadata[cupao_criadora]", cria); f.set("payment_intent_data[metadata][cupao_criadora]", cria); }
  } else if (!doCloset && cria) {
    // Cupão de criadora: o desconto entra direto no preço de cada peça (as de 100 € ou mais ficam sem desconto)
    const fc = 1 - CRIADORAS[cria].pct / 100;
    sel.forEach((p, i) => { const fat = p.preco >= SEM_DESC_DESDE ? 1 : (codBF ? 0.85 : 1) * (codJogo ? 0.95 : 1) * (codB10 ? 0.9 : 1) * fc; f.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(pv(p) * fat * 100))); });
    f.set("metadata[desconto]", (code ? code + " + " : "") + cria); f.set("metadata[cupao_criadora]", cria);
    f.set("payment_intent_data[metadata][cupao_criadora]", cria);
  } else if (!doCloset && caras && code) {
    // Há peças de 100 € ou mais: o desconto entra peça a peça (as caras ficam sem desconto), sem cupão nem campo de código
    sel.forEach((p, i) => { const fat = p.preco >= SEM_DESC_DESDE ? 1 : (codBF ? 0.85 : 1) * (codJogo ? 0.95 : 1) * (codB10 ? 0.9 : 1); f.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(pv(p) * fat * 100))); });
    f.set("metadata[desconto]", code + " (peças de " + SEM_DESC_DESDE + " € ou mais sem desconto)");
  } else if (!doCloset && !caras) { if (CUPOES[code]) f.set("discounts[0][coupon]", CUPOES[code]); else f.set("allow_promotion_codes", "true"); }
  // Verificação Bendito: uma linha de 10 € por peça de closet (sem descontos: o cupão só existe em compras sem closets)
  const vIds = b.verif ? sel.filter(p => clP(p) && /^c-/.test(p.id)).map(p => p.id) : [];
  if (vIds.length) {
    if (!((await env.LIMITS.get("cfg:morada")) || "").trim()) return j({ error: "verif_indisp" }, 409);
    const VN = { pt: "Verificação Bendito", en: "Bendito check", es: "Verificación Bendito", fr: "Vérification Bendito", de: "Bendito-Prüfung", it: "Verifica Bendito" };
    const VD = { pt: "A peça vem primeiro ao Bendito: confirmamos o estado e a descrição antes de seguir para si", en: "The piece comes to Bendito first: we check its condition and description before it goes to you", es: "La pieza pasa primero por Bendito: comprobamos el estado y la descripción antes de enviártela", fr: "La pièce passe d'abord chez Bendito : nous vérifions l'état et la description avant de vous l'envoyer", de: "Das Teil kommt zuerst zu Bendito: Wir prüfen Zustand und Beschreibung, bevor es zu Ihnen geht", it: "Il capo passa prima da Bendito: controlliamo stato e descrizione prima di spedirlo a te" };
    vIds.forEach((id, i) => { const p = sel.find(x => x.id === id), n = sel.length + i;
      f.set(`line_items[${n}][quantity]`, "1"); f.set(`line_items[${n}][price_data][currency]`, "eur"); f.set(`line_items[${n}][price_data][unit_amount]`, String(VERIF_EUR * 100));
      f.set(`line_items[${n}][price_data][product_data][name]`, ((VN[lang] || VN.pt) + " · " + p.marca + " – " + p.nome).slice(0, 250));
      f.set(`line_items[${n}][price_data][product_data][description]`, VD[lang] || VD.pt);
      f.set(`line_items[${n}][price_data][product_data][metadata][verif]`, id); });
    f.set("metadata[verif]", vIds.join(",").slice(0, 490)); f.set("payment_intent_data[metadata][verif]", vIds.join(",").slice(0, 490));
  }
  const lista = sel.map(p => p.id).join(",");
  f.set("metadata[pecas]", lista.slice(0, 490)); f.set("metadata[envio]", e.n); f.set("metadata[portes_eur]", String(portes));
  if (Object.keys(portesPeca).length) { const pp = Object.entries(portesPeca).map(([k, v]) => k + ":" + v).join(",").slice(0, 490); f.set("metadata[portes_pecas]", pp); f.set("payment_intent_data[metadata][portes_pecas]", pp); }
  f.set("payment_intent_data[metadata][pecas]", lista.slice(0, 490)); f.set("payment_intent_data[metadata][envio]", e.n);
  f.set("payment_intent_data[description]", "Bendito Closet · " + sel.map(p => p.marca + " " + p.nome).join("; ").slice(0, 300));
  const criar = async () => { const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { "Authorization": "Bearer " + env.STRIPE_KEY, "Content-Type": "application/x-www-form-urlencoded" }, body: f.toString() }); const o = await r.json().catch(() => ({})); return (r.ok && o.url) ? o : { erro: (o.error && o.error.message) || ("stripe " + r.status) }; };
  let o = await criar(); const erros = [];
  if (o.erro && f.has("discounts[0][coupon]")) {
    /* plano B: o cupão falhou na Stripe → o desconto entra direto no preço de cada peça (o mesmo valor que o site mostra) */
    erros.push("1.ª tentativa (com cupão " + f.get("discounts[0][coupon]") + "): " + o.erro);
    let fat = 1; if (/BF(DEZ)?$|^BLACKFRIDAY15/.test(code)) fat *= 0.85; if (/^BENDITO10/.test(code)) fat *= 0.9; if (/JOGO5/.test(code)) fat *= 0.95;
    f.delete("discounts[0][coupon]");
    sel.forEach((p, i) => f.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(pv(p) * (p.preco >= SEM_DESC_DESDE ? 1 : fat) * 100))));
    if (fat < 1) f.set("metadata[desconto]", code + " (" + Math.round((1 - fat) * 1000) / 10 + "% nos preços)");
    o = await criar();
  }
  if (o.erro) {
    erros.push((erros.length ? "2.ª" : "1.ª") + " tentativa: " + o.erro);
    f.delete("customer_creation"); f.delete("phone_number_collection[enabled]"); f.delete("allow_promotion_codes");
    o = await criar();
  }
  if (erros.length) { try { await mail(env, "ola@benditocloset.pt", (o.erro ? "ERRO no pagamento do site" : "Pagamento aberto com plano B") + " · " + sel.map(p => p.nome).join(", ").slice(0, 80), moldura("Pagamento no site", `<p>${erros.concat(o.erro ? ["Última tentativa: " + o.erro] : ["A última tentativa funcionou e a cliente seguiu para o pagamento."]).map(esc).join("<br>")}</p><p>Peças: ${esc(sel.map(p => p.marca + " " + p.nome).join("; "))}<br>Código: ${esc(code || "—")}</p>`), erros.join("\n") + (o.erro ? "\nÚltima: " + o.erro : "")); } catch (e) {} }
  if (o.erro) return j({ error: "stripe", detail: o.erro }, 502);
  let resOk = true;
  try { const m = await pcsLer(env); for (const p of sel) m[p.id] = { s: o.id, e: quemRes, ate: Date.now() + RES_MS }; await pcsGravar(env, m); } catch (e) { resOk = String(e.message || e); }
  try {
    await somar(env, "checkout");
    const nomes = [], closH = [], eurf = v => (+v || 0).toFixed(2).replace(".", ",") + " €";
    for (const p of sel) {
      let c = null; if (p.self || p.closet) { try { c = await cpLer(env, p.id); } catch (e) {} }
      const dona = c ? (NICK_DONA[c.k] || c.nick || "Closet") : (p.closet ? "closet " + p.closet : "");
      nomes.push(p.marca + " – " + p.nome + " (" + p.preco + " €)" + (dona ? " · do " + (/^closet/i.test(dona) ? dona : "closet " + dona) : ""));
      if (p.self || p.closet) { let pc = c ? comDe(c) : CLOSET_COMISSAO; if (!c && p.closet) { try { const dd = JSON.parse((await env.LIMITS.get("consigna:" + p.closet)) || "null"); if (dd && dd.pct) pc = 100 - dd.pct; } catch (e) {} } const com = Math.round(p.preco * pc) / 100; closH.push(`${p.marca} – ${p.nome}: ${dona || "closet"} · a sua comissão (${pc}%) ${eurf(com)} · a vendedora recebe ${eurf(p.preco - com)}${((c && c.guardaBendito) || p.envia === "bendito") ? " · a peça está contigo e os portes ficam com o Bendito" : " mais os portes"}`); }
    }
    const pcs = nomes.join("; ");
    if (vIds.length) closH.push(`Com Verificação Bendito (+${vIds.length * VERIF_EUR} €): se pagar, a vendedora envia a peça para a sua morada`);
    await mail(env, "ola@benditocloset.pt", (closH.length ? "Alguém está a pagar uma peça de um closet · " : "Alguém está a pagar no site · ") + (sub + portes + vIds.length * VERIF_EUR) + " €", moldura("Pagamento aberto no site", `<p><b>${esc(quemCompra || (emailDado ? emailDado + " (sem conta, deixou o e-mail)" : "Cliente sem conta, não deixou e-mail"))}</b> abriu o pagamento com cartão.</p>${!quemCompra && emailDado ? "<p>Se não pagar em 30 minutos, pode escrever-lhe com o link da peça: ela deixou o e-mail só para isso.</p>" : ""}<p><b>Peças:</b> ${esc(pcs)}<br><b>Portes:</b> ${portes} €</p>${closH.length ? `<p style="background:#FBF3E6;padding:10px 12px"><b>Peça de closet (não é sua):</b><br>${closH.map(esc).join("<br>")}</p>` : ""}<p>Se pagar, recebe o e-mail "Nova encomenda". Se não pagar, as peças voltam a ficar livres sozinhas.</p>`), quemCompra + " abriu o pagamento: " + pcs);
  } catch (e) {}
  return j({ url: o.url, subtotal: sub, portes, verif: vIds.length * VERIF_EUR, pre: !!cus, res: resOk });
}

// ===== Encomendas: a cliente cancela ou pede devolução no site (sem WhatsApp) =====
// Precisa de a chave restrita STRIPE_KEY ter também: Checkout Sessions (leitura), PaymentIntents (leitura), Charges (leitura), Refunds (escrita).
// Regras (decisão da Marianna, 26/11/2026): cancelar antes de a peça ser enviada → reembolso automático na hora.
// Devolver depois de receber → pedido registado; o reembolso sai quando a Marianna marca "Peça recebida" na página de gestão.
const DIAS_DEV = 30; // limite para pedir devolução, contado da compra (14 dias depois de receber + envio)
async function stp(env, path, method = "GET", params = null) {
  const r = await fetch("https://api.stripe.com/v1/" + path, { method, headers: { "Authorization": "Bearer " + env.STRIPE_KEY, "Content-Type": "application/x-www-form-urlencoded" }, body: params ? new URLSearchParams(params).toString() : undefined });
  const o = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((o.error && o.error.message) || ("stripe " + r.status));
  return o;
}
async function hmac(env, msg) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(env.OWNER_TOKEN || "bc")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
  return [...s].slice(0, 16).map(b => b.toString(16).padStart(2, "0")).join("");
}
async function resumoEncomenda(env, ses) {
  const pi = typeof ses.payment_intent === "object" ? ses.payment_intent : (ses.payment_intent ? await stp(env, "payment_intents/" + ses.payment_intent + "?expand[]=latest_charge") : null);
  const ch = pi && typeof pi.latest_charge === "object" ? pi.latest_charge : null;
  const estado = JSON.parse((await env.LIMITS.get("enc:" + ses.id)) || "{}");
  const reemb = ch ? (ch.amount_refunded >= ch.amount ? "total" : ch.amount_refunded > 0 ? "parcial" : "") : "";
  const sd = ses.shipping_details || (ses.collected_information && ses.collected_information.shipping_details) || (ch && ch.shipping) || null, ad = (sd && sd.address) || {};
  const morada = sd ? [sd.name, ad.line1, ad.line2, [ad.postal_code, ad.city].filter(Boolean).join(" "), ad.state, ad.country].filter(Boolean).join(", ") : "";
  const tel = (ses.customer_details && ses.customer_details.phone) || (sd && sd.phone) || "";
  return { morada, tel,
    id: ses.id, ref: ses.id.slice(-8).toUpperCase(), data: new Date(ses.created * 1000).toISOString().slice(0, 10), criado: ses.created,
    total: (ses.amount_total || 0) / 100, portes: ((ses.total_details && ses.total_details.amount_shipping) || 0) / 100, email: (ses.customer_details && ses.customer_details.email) || "", nome: (ses.customer_details && ses.customer_details.name) || "",
    pecas: (pi && pi.description || "").replace(/^Bendito Closet · /, ""), envio: (ses.metadata && ses.metadata.envio) || "",
    last4: ch && ch.payment_method_details && ch.payment_method_details.card ? ch.payment_method_details.card.last4 : "",
    pi: pi ? pi.id : "", recibo: (ch && ch.receipt_url) || "", enviada: !!estado.enviada, enviadaEm: estado.enviada || "", track: estado.track || "", transp: estado.transp || "", problema: estado.problema ? (estado.problema.estado || "pedido") : "", devolucao: estado.devolucao || "", reembolso: estado.reembolso === "total" ? "total" : (reemb || estado.reembolso || "")
  };
}
async function encontrar(req, env, j) {
  if (!env.STRIPE_KEY) return j({ error: "sem_chave" }, 503);
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10), k = `enc:${day}:${ip}`, n = +((await env.LIMITS.get(k)) || 0);
  if (n >= 15) return j({ error: "limite" }, 429);
  await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 });
  try {
    let lista = [];
    if (b.s && /^cs_(live|test)_[A-Za-z0-9]{20,}$/.test(String(b.s))) {
      const ses = await stp(env, "checkout/sessions/" + b.s);
      if (ses.payment_status === "paid") { const r = await resumoEncomenda(env, ses); if (!/^Empr[eé]stimo/i.test(r.pecas)) lista = [r]; }
    } else {
      const email = String(b.email || "").trim().toLowerCase(), l4 = String(b.last4 || "").replace(/\D/g, "");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || l4.length !== 4) return j({ error: "dados" }, 400);
      const o = await stp(env, "checkout/sessions?limit=20&customer_details[email]=" + encodeURIComponent(email));
      for (const ses of (o.data || [])) {
        if (ses.payment_status !== "paid" || Date.now() / 1000 - ses.created > DIAS_DEV * 86400 || !(ses.metadata && ses.metadata.pecas)) continue;
        const r = await resumoEncomenda(env, ses);
        if (r.last4 === l4 && !/^Empr[eé]stimo/i.test(r.pecas)) lista.push(r);
      }
    }
    for (const r of lista) { r.tok = await hmac(env, "enc:" + r.id); delete r.pi; delete r.last4; }
    return j({ encomendas: lista });
  } catch (e) { return j({ error: "stripe", detail: String(e.message || e) }, 502); }
}
async function acaoCliente(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const id = String(b.id || ""), acao = String(b.acao || "");
  if (!/^cs_(live|test)_[A-Za-z0-9]{20,}$/.test(id) || b.tok !== await hmac(env, "enc:" + id) || !["cancelar", "devolver", "problema"].includes(acao)) return j({ error: "dados" }, 400);
  try {
    const ses = await stp(env, "checkout/sessions/" + id);
    const r = await resumoEncomenda(env, ses), est = JSON.parse((await env.LIMITS.get("enc:" + id)) || "{}");
    if (r.reembolso === "total") return j({ ok: true, estado: "ja_reembolsada", encomenda: r });
    if (acao === "cancelar") {
      if (r.enviada) return j({ error: "ja_enviada" }, 409);
      await stp(env, "refunds", "POST", { payment_intent: r.pi, reason: "requested_by_customer", "metadata[motivo]": "cancelada pela cliente no site" });
      est.reembolso = "total"; est.cancelada = new Date().toISOString();
      await pcLibertar(env, ses);
      // peças de closets voltam a ficar à venda e a vendedora é avisada para não enviar
      for (const cid of String((ses.metadata && ses.metadata.pecas) || "").split(",").filter(x => /^c-/.test(x))) { try { const p = await cpLer(env, cid); if (p && p.st === "vendida" && p.venda && p.venda.ses === id) { p.st = "aprovada"; delete p.venda; await cpGravar(env, p);
        await mail(env, p.email, "Venda cancelada: não envie a peça · Bendito Closet", moldura("Venda cancelada", `<p>Olá, ${esc(nomeBonito(p.donaNome))}!</p><p>A cliente cancelou a compra de <b>${esc(p.marca)} – ${esc(p.nome)}</b> antes do envio. <b>Não envie a peça.</b> Ela já voltou a estar à venda no seu closet.</p>`), `A cliente cancelou a compra de ${p.marca} – ${p.nome}. Não envie a peça; já voltou a estar à venda.`); } } catch (e) {} }
      await limparCacheEstado();
      await env.LIMITS.put("enc:" + id, JSON.stringify(est));
      return j({ ok: true, estado: "cancelada", encomenda: { ...r, pi: undefined, last4: undefined, reembolso: "total" } });
    }
    if (acao === "problema") return problemaEntrega(env, j, b, ses, r, est);
    if (Date.now() / 1000 - r.criado > DIAS_DEV * 86400) return j({ error: "prazo" }, 409);
    est.devolucao = "pedida"; est.motivo = String(b.motivo || "").slice(0, 500); est.pedida = new Date().toISOString();
    await env.LIMITS.put("enc:" + id, JSON.stringify(est));
    return j({ ok: true, estado: "devolucao_pedida", encomenda: { ...r, pi: undefined, last4: undefined, devolucao: "pedida" } });
  } catch (e) { return j({ error: "stripe", detail: String(e.message || e) }, 502); }
}
// ===== Problema com a entrega (não chegou, danificada, peça errada) =====
// Travões contra burla: só depois de enviada; "não chegou" só 7 dias depois do envio; um pedido por encomenda;
// conta os pedidos anteriores do mesmo e-mail; o reembolso é sempre a dona que confirma na página de gestão.
const DIAS_PROB = 7, TIPOS_PROB = { nao_chegou: "Não chegou", danificada: "Chegou danificada", errada: "Peça errada" };
// Closets: código que acaba em PT é da CTT; os de outros correios seguem-se no 17TRACK.
function linkSeg(c) { return !c ? "" : /PT$/i.test(c) ? linkTrack("CTT", c) : "https://t.17track.net/pt#nums=" + encodeURIComponent(c); }
function linkTrack(transp, track) { return !track ? "" : transp === "CTT" ? "https://www.ctt.pt/feapl_2/app/open/objectSearch/objectSearch.jspx?objects=" + encodeURIComponent(track) : transp === "Correos Express" ? "https://www.correosexpress.pt" : "https://t.17track.net/pt#nums=" + encodeURIComponent(track); }
async function problemaEntrega(env, j, b, ses, r, est) {
  const tipo = String(b.tipo || "");
  if (!TIPOS_PROB[tipo]) return j({ error: "dados" }, 400);
  if (!r.enviada) return j({ error: "nao_enviada" }, 409);
  if (est.problema) return j({ error: "ja_pedido" }, 409);
  if (Date.now() / 1000 - r.criado > 60 * 86400) return j({ error: "prazo" }, 409);
  const dias = (Date.now() - Date.parse(est.enviada)) / 86400000;
  if (tipo === "nao_chegou" && dias < DIAS_PROB) return j({ error: "cedo", dias: Math.ceil(DIAS_PROB - dias) }, 409);
  const ke = "prob:" + (r.email || "").toLowerCase(), antes = +((await env.LIMITS.get(ke)) || 0);
  await env.LIMITS.put(ke, String(antes + 1), { expirationTtl: 400 * 86400 });
  est.problema = { tipo, motivo: String(b.motivo || "").slice(0, 600), quando: new Date().toISOString(), estado: "pedido", antes };
  await env.LIMITS.put("enc:" + r.id, JSON.stringify(est));
  const tl = linkTrack(est.transp, est.track), eur = v => v.toFixed(2).replace(".", ",") + " €";
  if (env.RESEND_KEY) {
    await mail(env, "ola@benditocloset.pt", "Problema com a entrega · " + r.ref + " · " + TIPOS_PROB[tipo],
      moldura("Problema com a entrega · " + esc(r.ref), `<p><b>${esc(TIPOS_PROB[tipo])}</b></p><p>${esc(r.nome)} · ${esc(r.email)}<br><b>Peças:</b> ${esc(r.pecas)}<br><b>Total:</b> ${eur(r.total)}<br><b>Enviada:</b> ${esc(String(est.enviada).slice(0, 10))} (${Math.floor(dias)} dias) · ${esc(est.transp || "")} ${esc(est.track || "sem código")}</p>${est.problema.motivo ? `<p><b>O que a cliente escreveu:</b><br>${esc(est.problema.motivo)}</p>` : ""}<p><b>Pedidos anteriores deste e-mail:</b> ${antes}${antes ? " ⚠ atenção" : ""}</p><p>Antes de reembolsar: veja o seguimento${tipo !== "nao_chegou" ? " e peça fotos à cliente (pode responder a este e-mail)" : ""}. Depois abra a sua página de gestão das encomendas e carregue em <b>Reembolsar</b> ou <b>Não reembolsar</b>.</p>${tl ? botao(tl, "Ver o seguimento") : ""}`),
      "Problema com a entrega " + r.ref + " · " + TIPOS_PROB[tipo] + "\n" + r.nome + " · " + r.email + "\n" + r.pecas + "\nPedidos anteriores: " + antes, r.email);
    if (r.email) await mail(env, r.email, "Recebemos o seu pedido · encomenda " + r.ref,
      moldura("Recebemos o seu pedido", `<p>Olá${r.nome ? " " + esc(r.nome.split(" ")[0]) : ""},</p><p>Registámos o problema com a encomenda <b>${esc(r.ref)}</b> (${esc(TIPOS_PROB[tipo].toLowerCase())}). Vamos verificar com a transportadora e respondemos em até 2 dias úteis.${tipo !== "nao_chegou" ? " Para ajudar, responda a este e-mail com fotos da peça e da embalagem." : ""}</p><p>Se tiver direito a reembolso, ele é feito para o meio de pagamento que usou.</p>`),
      "Registámos o problema com a encomenda " + r.ref + ". Respondemos em até 2 dias úteis.");
  }
  return j({ ok: true, estado: "problema_pedido", encomenda: { ...r, pi: undefined, last4: undefined, problema: "pedido" } });
}
// Etiqueta de devolução para imprimir (a morada de devolução fica guardada no KV, não no código público)
async function etiqueta(env, url) {
  const id = url.searchParams.get("id") || "", tok = url.searchParams.get("tok") || "";
  if (!/^cs_(live|test)_[A-Za-z0-9]{20,}$/.test(id) || tok !== await hmac(env, "enc:" + id)) return new Response("Link inválido", { status: 403 });
  let morada = (await env.LIMITS.get("cfg:morada")) || "";
  let ses; try { ses = await stp(env, "checkout/sessions/" + id); } catch (e) { return new Response("Erro", { status: 502 }); }
  // Peça de um closet: a devolução vai direto para a vendedora (decisão de 17/12/2026)
  if (url.searchParams.get("tipo") !== "envio") { try { const cps = await cpDaEncomenda(env, ses); if (cps.length) { const v = await vendLer(env, cps[0].email); if (v && v.morada) morada = v.nome + "\n" + v.morada; } } catch (e) {} }
  const sd = (ses.collected_information && ses.collected_information.shipping_details) || ses.shipping_details || {}, a = sd.address || {};
  const rem = [sd.name || (ses.customer_details && ses.customer_details.name) || "", [a.line1, a.line2].filter(Boolean).join(", "), [a.postal_code, a.city].filter(Boolean).join(" "), a.country || ""].filter(Boolean);
  const ref = id.slice(-8).toUpperCase();
  if (url.searchParams.get("tipo") === "envio") {
    const tel = (ses.customer_details && ses.customer_details.phone) || "";
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Etiqueta de envio ${ref}</title><style>body{font:15px/1.45 Helvetica,Arial,sans-serif;color:#111;margin:0;padding:24px;background:#fff}.e{border:2px solid #111;max-width:560px;margin:auto;padding:22px}.k{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#555;margin:14px 0 4px}.big{font-size:22px;font-weight:600}h1{font:400 26px Georgia,serif;margin:0 0 4px}button{margin:18px auto;display:block;border:1px solid #111;background:#111;color:#fff;padding:12px 20px;font:inherit;cursor:pointer}@media print{button{display:none}body{padding:0}}</style><div class="e"><h1>Bendito Closet</h1><div>Encomenda ${esc(ref)}</div><div class="k">Destinatário</div><div class="big">${rem.map(esc).join("<br>")}${tel ? "<br><small>" + esc(tel) + "</small>" : ""}</div><div class="k">Remetente</div><div style="white-space:pre-line">${esc(morada)}</div></div><button onclick="print()">Imprimir</button>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Etiqueta de devolução ${ref}</title><style>body{font:15px/1.45 Helvetica,Arial,sans-serif;color:#111;margin:0;padding:24px;background:#fff}.e{border:2px solid #111;max-width:560px;margin:auto;padding:22px}.k{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#555;margin:14px 0 4px}.big{font-size:20px;font-weight:600;white-space:pre-line}h1{font:400 26px Georgia,serif;margin:0 0 4px}.n{border-top:1px dashed #999;margin-top:18px;padding-top:12px;font-size:13px}button{margin:18px auto;display:block;border:1px solid #111;background:#111;color:#fff;padding:12px 20px;font:inherit;cursor:pointer}@media print{button{display:none}body{padding:0}}</style><div class="e"><h1>Devolução · Bendito Closet</h1><div>Encomenda ${esc(ref)}</div><div class="k">Destinatário</div><div class="big">${esc(morada || "(morada de devolução por configurar)")}</div><div class="k">Remetente</div><div>${rem.map(esc).join("<br>")}</div><div class="n">Portes da devolução pagos pelo remetente. Entregue nos CTT ou na Correos Express e guarde o comprovativo com o código de seguimento. Prazo: 14 dias depois de receber a encomenda. Peça a devolução antes em benditocloset.pt/encomenda.</div></div><button onclick="print()">Imprimir</button>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
// ===== Consignação: peças de outras pessoas vendidas no Bendito (campo closet:"chave" na peça) =====
// A dona de cada closet fica registada no servidor (nome, e-mail, percentagem), nunca no código público.
async function consignaDona(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "json" }, 400); }
  const k = String(b.k || "").toLowerCase(), email = String(b.email || "").trim().toLowerCase(), nome = String(b.nome || "").trim().slice(0, 60), pct = Math.round(+b.pct);
  if (!/^[a-z0-9-]{2,40}$/.test(k) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !nome || !(pct > 0 && pct < 100)) return j({ error: "dados" }, 400);
  if (await env.LIMITS.get("consigna:" + k)) return j({ ok: true, ja: true });
  await env.LIMITS.put("consigna:" + k, JSON.stringify({ nome, email, pct }));
  return j({ ok: true });
}
async function avisarDonas(env, ses) {
  try {
    if (ses.payment_status !== "paid" || !(ses.metadata && ses.metadata.pecas)) return;
    if (await env.LIMITS.get("cons-aviso:" + ses.id)) return;
    const P = await pecasDoSite(env), ids = ses.metadata.pecas.split(",");
    if (!ids.some(id => P[id] && P[id].closet && !P[id].self)) return;
    await env.LIMITS.put("cons-aviso:" + ses.id, "1", { expirationTtl: 400 * 86400 });
    const li = await stp(env, "checkout/sessions/" + ses.id + "/line_items?limit=50&expand[]=data.price.product");
    const pago = {}; for (const l of (li.data || [])) { const pid = l.price && l.price.product && l.price.product.metadata && l.price.product.metadata.peca; if (pid) pago[pid] = (l.amount_total || 0) / 100; }
    const porDona = {};
    for (const id of ids) { const pc = P[id]; if (!pc || !pc.closet || pc.self) continue; (porDona[pc.closet] = porDona[pc.closet] || []).push({ id, nome: pc.marca + " – " + pc.nome, valor: pago[id] != null ? pago[id] : pc.preco }); }
    const dataPag = new Date(Date.now() + (DIAS_DEV + 3) * 86400000).toLocaleDateString("pt-PT", { timeZone: "Europe/Lisbon" });
    const eurf = v => v.toFixed(2).replace(".", ",") + " €";
    for (const [k, lst] of Object.entries(porDona)) {
      const d = JSON.parse((await env.LIMITS.get("consigna:" + k)) || "null"); if (!d) continue;
      const tot = lst.reduce((a, x) => a + x.valor, 0), parte = Math.round(tot * d.pct) / 100;
      const linhas = lst.map(x => `${x.nome}: ${eurf(x.valor)}`);
      const corpo = `<p>Olá, ${esc(d.nome.split(" ")[0])}!</p><p>Boa notícia: vendeu-se no Bendito Closet.</p><p>${linhas.map(esc).join("<br>")}</p><p>Total vendido: ${eurf(tot)}<br>Comissão do Bendito Closet (${100 - d.pct}%): ${eurf(Math.round((tot - parte) * 100) / 100)}</p><p><b>A sua parte (${d.pct}%): ${eurf(parte)}</b></p><p style="font-size:14px;color:#6F625C">O pagamento é feito depois de terminar o prazo de devolução da cliente (14 dias após a entrega), por volta de ${dataPag}. Se a peça for devolvida, volta para o seu closet e avisamos.</p>`;
      const ref = ses.id.slice(-8).toUpperCase();
      await mail(env, d.email, "Vendeu-se uma peça do seu closet · Bendito Closet", moldura("Vendeu-se no seu closet", corpo), `Vendeu-se no Bendito Closet (encomenda ${ref}).\n${linhas.join("\n")}\nTotal vendido: ${eurf(tot)}\nComissão do Bendito Closet (${100 - d.pct}%): ${eurf(Math.round((tot - parte) * 100) / 100)}\nA sua parte (${d.pct}%): ${eurf(parte)}\nPagamento depois do prazo de devolução, por volta de ${dataPag}.`);
      await mail(env, "ola@benditocloset.pt", "Consignação: aviso enviado a " + d.nome, moldura("Consignação", `<p>Encomenda ${esc(ref)}: avisámos ${esc(d.nome)} (${esc(d.email)}).</p><p>${linhas.map(esc).join("<br>")}</p><p>Parte dela (${d.pct}%): <b>${eurf(parte)}</b>, a pagar por volta de ${dataPag}.</p>`), `Consignação ${ref}: ${d.nome} ${eurf(parte)}`);
    }
  } catch (e) {}
}
async function confirmar(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const id = String(b.s || "");
  if (!/^cs_(live|test)_[A-Za-z0-9]{20,}$/.test(id)) return j({ error: "dados" }, 400);
  try {
    const ses = await stp(env, "checkout/sessions/" + id);
    if (ses.payment_status !== "paid") return j({ error: "nao_paga" }, 409);
    const r = await resumoEncomenda(env, ses);
    if (r.reembolso !== "total") { await pcVendidas(env, ses); await limparCacheEstado(); }
    if (/^Empr[eé]stimo/i.test(r.pecas)) return j({ error: "dados" }, 400);
    if (r.reembolso !== "total") { await avisarDonas(env, ses); await avisarVendedoras(env, ses); }
    const k = "conf:" + id, dup = !!(await env.LIMITS.get(k));
    if (!dup) await env.LIMITS.put(k, "1", { expirationTtl: 90 * 86400 });
    const tok = await hmac(env, "enc:" + id);
    const links = { encomenda: "https://benditocloset.pt/encomenda/?s=" + id, devolucao: W + "/etiqueta?id=" + encodeURIComponent(id) + "&tok=" + tok };
    let enviado = false;
    if (!dup && env.RESEND_KEY && r.email) {
      const m = emailCompra(r, links, b.lang === "pt" ? "pt" : (LOCAIS.includes(b.lang) ? "en" : "pt"));
      enviado = await mail(env, r.email, m.assunto, m.html, m.texto);
      let selva = ""; if (r.reembolso !== "total") { try { if (await temPecaDani(env, ses)) selva = await oferecerSelva(env, ses, r); } catch (e) {} }
      const criaV = (ses.metadata || {}).cupao_criadora || "";
      if (criaV) { try { const kc = "cria:" + criaV, lc = JSON.parse(await env.LIMITS.get(kc) || "[]"); lc.push({ d: new Date().toISOString().slice(0, 10), ref: r.ref, total: r.total }); await env.LIMITS.put(kc, JSON.stringify(lc.slice(-500))); } catch (e) {} }
      await mail(env, "ola@benditocloset.pt", (criaV ? "Venda com o cupão " + criaV + " · " : "") + "Nova encomenda " + r.ref + " · " + r.total.toFixed(2).replace(".", ",") + " €",
        moldura("Nova encomenda " + esc(r.ref), `${selva ? `<p style="background:#EEF5EA;padding:10px 12px"><b>Closet da Dani:</b> esta encomenda leva uma obra de presente impressa em 30 × 40 cm. A cliente recebeu o link para escolher; quando escolher, chega-lhe outro e-mail com a obra.</p>` : ""}${criaV ? `<p style="background:#FBF3E6;padding:10px 12px"><b>Venda com o cupão ${esc(criaV)}</b> · ${esc((CRIADORAS[criaV] || {}).nome || "")}</p>` : ""}<p>${esc(r.nome)} · ${esc(r.email)}</p><p><b>Peças:</b> ${esc(r.pecas)}<br><b>Envio:</b> ${esc(r.envio)}<br><b>Total:</b> ${r.total.toFixed(2).replace(".", ",")} €</p>${r.morada ? `<p><b>Enviar para:</b><br>${esc(r.morada)}${r.tel ? "<br>Telefone: " + esc(r.tel) : ""}</p>` : ""}<p>A cliente recebeu o recibo, o link da encomenda e a etiqueta de devolução. As etiquetas de envio e de devolução para imprimir estão na sua página de gestão.</p>${botao(W + "/etiqueta?id=" + encodeURIComponent(id) + "&tok=" + tok + "&tipo=envio", "Etiqueta de envio")}`),
        "Nova encomenda " + r.ref + "\n" + r.nome + " · " + r.email + "\n" + r.pecas + "\n" + r.envio + "\nTotal: " + r.total.toFixed(2) + " €" + (r.morada ? "\nEnviar para: " + r.morada + (r.tel ? " · " + r.tel : "") : ""));
    }
    return j({ dup, enviado, ref: r.ref, email: r.email, nome: r.nome, pecas: r.pecas, total: r.total, envio: r.envio,
      devolucao: links.devolucao, encomenda: links.encomenda });
  } catch (e) { return j({ error: "stripe" }, 502); }
}

// ===== Bendita Galeria: obras digitais do jogo da arte, vendidas em ficheiro (sem envio) =====
const GAL_T = { "A4": 9, "A3": 14, "50x70": 19 };
const GAL_OBRAS = {"gatos-glam-rock": "Os gatos do glam rock", "reggae-ao-por-do-sol": "Reggae ao pôr do sol", "selva-tucano": "Tucano entre bananeiras", "selva-arara-azul": "Arara-azul e hibiscos", "selva-beija-flor": "Beija-flor e maracujá", "selva-onca-pintada": "Onça na selva", "selva-mico-leao": "Mico-leão no ipê", "selva-papagaios": "Papagaios e cajus", "selva-vitoria-regia": "Vitória-régia ao pôr do sol", "selva-flamingos": "Flamingos ao pôr do sol", "vermelho-profundo": "Vermelho profundo", "linha-de-ouro": "Linha de ouro", "arcos-de-ouro": "Arcos de ouro", "colinas-ao-sol": "Colinas ao sol", "gesto-vermelho": "Gesto vermelho", "o-azulejo-unico": "O azulejo único", "pescadores-de-copacabana": "Pescadores de Copacabana", "por-do-sol-no-arpoador": "Pôr do sol no Arpoador", "azulejo-interrompido": "Azulejo interrompido", "ribeira-dourada": "Ribeira dourada", "a-cruzeta-vermelha": "A cruzeta vermelha", "amanhecer-no-rio": "Amanhecer no rio", "africa-em-retalhos": "África em retalhos", "brincos-de-ouro": "Brincos de ouro", "capas-na-lello": "Capas na Lello", "ribeira-em-retalhos": "Ribeira em retalhos", "a-dona-bendita": "A Dona Bendita", "cabide-que-floresce": "O cabide que floresce", "cachorro-quente": "Cachorro-quente", "cachorrinho": "Cachorrinho", "francesinha": "Francesinha", "bifana": "Bifana", "sandes-de-pernil": "Sandes de pernil com queijo", "praca-dos-poveiros": "Praça dos Poveiros", "no-de-veludo": "Nó de veludo", "no-de-joias": "Nó de joias", "birds-dont-need-lyrics": "Birds don't need lyrics", "cinema": "Cinema", "ouca-com-os-olhos": "Ouça com os olhos", "volume-de-domingo": "Volume de domingo", "lado-b": "Lado B é onde eu moro", "saudade-tem-sotaque": "Saudade tem sotaque", "quem-samba-nao-tropeca": "Quem samba não tropeça", "devagar-se-ouve-mais": "Devagar se ouve mais", "sexta-em-rotacao": "Sexta em rotação", "torre-da-semana": "Torre da semana", "friday-on-repeat": "Friday on repeat", "samba-feet": "Samba feet don't trip", "glitter-dress-code": "Glitter is a dress code", "ash-wednesday": "Ash Wednesday can wait", "confetti-in-my-pocket": "Confetti in my pocket", "the-street-is-the-stage": "The street is the stage", "everyone-is-someone-else": "Everyone is someone else tonight", "pena-e-ouro": "Pena e ouro", "oculos-verdes": "Óculos verdes", "balcao-de-botequim": "Balcão de botequim", "mesa-da-tasca": "Mesa da tasca", "o-azulejo-vermelho": "O azulejo vermelho", "casario-a-beira-rio": "Casario à beira-rio", "janela-de-santa-teresa": "Janela de Santa Teresa", "mala-no-plinto": "Mala no plinto", "espatula-e-ouro": "Espátula e ouro", "samba-em-pastel": "Samba em pastel", "salto-a-tinta": "Salto a tinta", "vestido-no-tijolo": "Vestido no tijolo", "perfil-com-perola": "Perfil com pérola", "vestido-de-cauda": "Vestido de cauda", "leque-e-perolas": "Leque e pérolas", "casaco-no-manequim": "Casaco no manequim", "tres-estudos-em-vermelho": "Três estudos em vermelho", "oculos-em-pontos": "Óculos em pontos", "oculos-em-serigrafia": "Óculos em serigrafia", "nove-malas": "Nove malas", "stencil-de-oculos": "Stencil de óculos", "cartazes-rasgados": "Cartazes rasgados", "passadeira-a-noite": "Passadeira à noite", "coracao-de-rua": "Coração de rua", "perolas-e-spray": "Pérolas e spray", "vestido-a-carvao": "Vestido a carvão", "perfume-pop": "Perfume pop", "chiclete-pop": "Chiclete", "vestido-na-janela": "Vestido na janela", "colagem-de-papel": "Colagem de papel", "vestido-numa-linha": "Vestido numa linha", "mesa-de-cetim": "Mesa de cetim", "luvas-ao-vento": "Luvas ao vento", "vestido-de-mar": "Vestido de mar", "pinceladas-terracota": "Pinceladas terracota", "arco-e-sol": "Arco e sol", "esplanada-ao-por-do-sol": "Esplanada ao pôr do sol", "unhas-vermelhas": "Unhas vermelhas", "batom-pop": "Batom pop", "oculos-de-verao": "Óculos de verão", "salto-vermelho": "Salto vermelho", "brinco-de-coracao": "Brinco de coração", "mala-com-ceu": "Mala com céu", "perolas-da-lua": "Pérolas da lua", "cafe-em-lisboa": "Café em Lisboa", "chapeu-terracota": "O chapéu terracota", "maos-de-ouro": "Mãos de ouro", "flamingos": "Flamingos", "flores-na-toalha": "Flores na toalha às riscas", "guarda-sois": "Guarda-sóis", "calcada-copacabana": "Calçada de Copacabana", "mar-e-calcada": "Mar e calçada", "coqueiros": "Coqueiros ao pôr do sol", "aquarela-organica": "Aquarela orgânica", "formas-pastel": "Formas em pastel", "laco": "Laço", "formas-da-terra": "Formas da terra", "no-infinito": "Nó infinito", "no-infinito-noite": "Nó infinito · noite", "ribeira-fim-de-tarde": "Ribeira ao fim da tarde", "fachadas-de-azulejo": "Fachadas de azulejo", "campo-de-papoilas": "Campo de papoilas", "barcos-ao-entardecer": "Barcos ao entardecer", "porta-para-o-ceu": "Porta para o céu", "arco-e-linha": "Arco e linha", "tres-luas": "Três luas", "ceu-no-sapato": "Céu no sapato"};
const GAL_N = ["Abstrata", "Minimalista", "Pop Art", "Impressionista", "Surrealista", "Contemporânea"];
async function galeriaComprar(req, env, j) {
  if (!env.STRIPE_KEY) return j({ error: "sem_chave" }, 503);
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const o = String(b.o || ""), m = +b.m, s = Math.floor(+b.s), t = String(b.t || ""), lang = LOCAIS.includes(b.lang) ? b.lang : "pt";
  const fixa = !!GAL_OBRAS[o];
  if (!GAL_T[t] || (!fixa && (!(m >= 0 && m < 6) || !(s > 0 && s < 1e9)))) return j({ error: "dados" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10), k = `gal:${day}:${ip}`, n = +((await env.LIMITS.get(k)) || 0);
  if (n >= 40) return j({ error: "limite" }, 429);
  await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 });
  const nome = fixa ? `Bendita Galeria · ${GAL_OBRAS[o]} · ficheiro digital ${t}` : `Bendita Galeria · ${GAL_N[m]} nº ${String(s).padStart(4, "0")} · ficheiro digital ${t}`;
  const f = new URLSearchParams();
  f.set("mode", "payment");
  f.set("line_items[0][quantity]", "1");
  f.set("line_items[0][price_data][currency]", "eur");
  f.set("line_items[0][price_data][unit_amount]", String(GAL_T[t] * 100));
  f.set("line_items[0][price_data][product_data][name]", nome);
  f.set("line_items[0][price_data][product_data][metadata][galeria]", fixa ? `${o}-${t}` : `${m}-${s}-${t}`);
  f.set("success_url", "https://benditocloset.pt/galeria/?pago={CHECKOUT_SESSION_ID}");
  f.set("cancel_url", fixa ? `https://benditocloset.pt/galeria/?o=${o}` : `https://benditocloset.pt/galeria/?m=${m}&s=${s}`);
  f.set("locale", { pt: "pt", br: "pt-BR", en: "en", es: "es", fr: "fr", de: "de", it: "it" }[lang] || "auto");
  f.set("custom_text[submit][message]", lang === "pt" || lang === "br" ? "Ficheiro digital entregue logo após o pagamento. Ao pagar, pede a entrega imediata e deixa de ter o direito de livre resolução de 14 dias." : "Digital file delivered right after payment. By paying, you ask for immediate delivery and lose the 14-day right of withdrawal.");
  f.set("metadata[tipo]", "galeria"); f.set("metadata[t]", t);
  if (fixa) f.set("metadata[o]", o); else { f.set("metadata[m]", String(m)); f.set("metadata[s]", String(s)); }
  f.set("payment_intent_data[description]", nome);
  f.set("payment_intent_data[metadata][tipo]", "galeria");
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { "Authorization": "Bearer " + env.STRIPE_KEY, "Content-Type": "application/x-www-form-urlencoded" }, body: f.toString() });
  const res = await r.json();
  if (!r.ok || !res.url) return j({ error: "stripe", detail: res.error && res.error.message }, 502);
  return j({ url: res.url });
}
async function galeriaFicheiro(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const id = String(b.s || "");
  if (!/^cs_(live|test)_[A-Za-z0-9]{20,}$/.test(id)) return j({ error: "dados" }, 400);
  let ses; try { ses = await stp(env, "checkout/sessions/" + id); } catch (e) { return j({ error: "stripe" }, 502); }
  const md = ses.metadata || {};
  if (md.tipo !== "galeria" || ses.payment_status !== "paid") return j({ ok: false });
  const o = GAL_OBRAS[md.o] ? md.o : "", m = +md.m, s = +md.s, t = md.t;
  const chave = o ? await env.LIMITS.get("galkey:" + o) : null;
  const k = "galconf:" + id;
  if (!(await env.LIMITS.get(k))) {
    await env.LIMITS.put(k, "1", { expirationTtl: 400 * 86400 });
    try { await somar(env, "galeriaVenda"); } catch (e) {}
    if (o) try { await galSomar(env, o, 3); } catch (e) {}
    const email = ses.customer_details && ses.customer_details.email, nome = (o ? GAL_OBRAS[o] : `${GAL_N[m]} nº ${String(s).padStart(4, "0")}`) + ` · ${t}`;
    const link = "https://benditocloset.pt/galeria/?pago=" + id, total = ((ses.amount_total || 0) / 100).toFixed(2).replace(".", ",");
    try {
      if (email) await mail(env, email, "A sua obra da Bendita Galeria", moldura("A sua obra está pronta", `<p>Obrigada pela compra da obra <b>${esc(nome)}</b>.</p><p>Pode descarregar o ficheiro em alta resolução sempre que quiser neste link:</p>${botao(link, "Descarregar a obra")}<p style="font-size:13px;color:#6B5E57">Obra original da Bendita Galeria. Todos os direitos reservados: o ficheiro é para uso pessoal e não pode ser revendido.</p>`), "A sua obra " + nome + " está pronta: " + link);
      await mail(env, "ola@benditocloset.pt", "Venda na Bendita Galeria · " + total + " €", moldura("Venda na Bendita Galeria", `<p><b>${esc(email || "")}</b> comprou <b>${esc(nome)}</b> por ${total} €.</p><p>O ficheiro foi entregue no site e o link seguiu por e-mail.</p>`), (email || "") + " comprou " + nome + " por " + total + " €");
    } catch (e) {}
  }
  return o ? j({ ok: true, o, t, k: chave }) : j({ ok: true, m, s, t });
}
// Descarga da dona (21/12/2026): a Marianna descarrega qualquer obra da galeria em alta, sem pagar, com o link privado #dono=… (só o hash do código fica no código)
const DONO_HASH = "fba6407792a984fff6bb3ddcaf76b7ae11740ab9ce5175b912f9639514d75bdd";
async function galeriaDono(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const o = String(b.o || ""), t = String(b.t || "");
  if (!GAL_OBRAS[o] || !t || t.length > 100) return j({ ok: false });
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  const hx = [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
  if (hx !== DONO_HASH) return j({ ok: false });
  const k = await env.LIMITS.get("galkey:" + o); if (!k) return j({ ok: false, erro: "chave" });
  return j({ ok: true, o, t: "A3", k });
}
// a chave de cada obra é gravada uma única vez (a primeira gravação ganha) e nunca é mostrada antes do pagamento
async function galeriaChave(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const o = String(b.o || ""), kk = String(b.k || "");
  if (!GAL_OBRAS[o] || !/^[A-Za-z0-9_-]{43}$/.test(kk)) return j({ error: "dados" }, 400);
  if (await env.LIMITS.get("galkey:" + o)) return j({ ok: false, existe: true });
  await env.LIMITS.put("galkey:" + o, kk);
  return j({ ok: true });
}
// ===== E-mails do site pelo Resend, de ola@benditocloset.pt (segredo RESEND_KEY na Cloudflare) =====
const W = "https://bendito-provador-ia.nn45hn9bvr.workers.dev";
/* 02/01/2027: quando sobem peças novas no Closet da Dani, ela recebe um e-mail automático com a lista (pedido da Marianna).
   O e-mail dela não fica no código: é encontrado nas contas do site pelo SHA-256. Cópia para ola@. */
const DANI_SHA = "9e04aec2f32a5bf39984d7820324ca01f52133f670495d059a95aaf0033b46e4";
const DANI_BASE = ["dani-jaqueta-farm-tucanos","dani-vestido-farm-tropical","dani-jardineira-ganga-branca","dani-botas-ugg-australia","dani-vestido-farm-geometrico","dani-vestido-longo-conchas","dani-vestido-longo-losangos","dani-vestido-open-caramelo","dani-calca-cargo-verde","dani-calca-plissada-farm",
  /* 02/01/2027: estas 12 foram avisadas por e-mail revisto pela Marianna, não pelo aviso automático */ "dani-floral-amarelo-farm","dani-longo-folhas-farm","dani-casaco-ganga-music","dani-casaco-ganga-geometrico","dani-casaco-verde-oliva","dani-blazer-espinha-cinza","dani-vestido-vermelho-fecho","dani-calca-cargo-bege","dani-calca-xadrez-balao","dani-calca-riscas-verde","dani-botas-plataforma-taupe","dani-adidas-la-trainer","dani-vestido-xadrez-dressto","dani-puma-padel","dani-vans-camurca-caramelo"];
async function emailDani(env) {
  const g = await env.LIMITS.get("dani-aviso:email"); if (g) return g;
  const hx = async t => { const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(t || "").trim().toLowerCase()))); return [...d].map(x => x.toString(16).padStart(2, "0")).join(""); };
  for (const pre of ["cli:", "vend:", "cpdo:", "sub:", "presente-email:", "seg:"]) { let cursor; do { const l = await env.LIMITS.list({ prefix: pre, cursor });
    for (const k of l.keys) { const e = k.name.slice(pre.length); if (await hx(e) === DANI_SHA) { await env.LIMITS.put("dani-aviso:email", e.trim().toLowerCase()); return e.trim().toLowerCase(); } }
    cursor = l.list_complete ? null : l.cursor; } while (cursor); }
  for (const pre of ["consigna:", "cp:"]) { let cursor; do { const l = await env.LIMITS.list({ prefix: pre, cursor });
    for (const k of l.keys) { let d = null; try { d = JSON.parse((await env.LIMITS.get(k.name)) || "null"); } catch (e) {}
      if (d && d.email && await hx(d.email) === DANI_SHA) { const e = String(d.email).trim().toLowerCase(); await env.LIMITS.put("dani-aviso:email", e); return e; } }
    cursor = l.list_complete ? null : l.cursor; } while (cursor); }
  return "";
}
async function avisoDani(env) {
  if (!env.LIMITS || !env.RESEND_KEY) return;
  const P = await pecasDoSiteBase();
  const ids = Object.keys(P).filter(id => P[id].closet === "dani-schutte");
  if (!ids.length) return;
  let vistas = null; try { vistas = JSON.parse((await env.LIMITS.get("dani-aviso:vistas")) || "null"); } catch (e) {}
  if (!Array.isArray(vistas)) vistas = []; vistas = [...new Set([...vistas, ...DANI_BASE])];
  const novas = ids.filter(id => !vistas.includes(id));
  if (!novas.length) { if (!(await env.LIMITS.get("dani-aviso:vistas"))) await env.LIMITS.put("dani-aviso:vistas", JSON.stringify(vistas)); return; }
  if (await env.LIMITS.get("dani-aviso:lock")) return;
  await env.LIMITS.put("dani-aviso:lock", "1", { expirationTtl: 900 });
  const esc = t => String(t || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const eur = v => (Number(v) || 0).toLocaleString("pt-PT", { minimumFractionDigits: Number.isInteger(+v) ? 0 : 2, maximumFractionDigits: 2 }) + " €";
  const linhas = novas.map(id => P[id]);
  const url = "https://benditocloset.pt/closet/?d=dani-schutte";
  const assunto = novas.length === 1 ? "Subiu mais uma peça no Closet da Dani" : `Subiram mais ${novas.length} peças no Closet da Dani`;
  const lista = linhas.map(p => `<tr><td style="padding:6px 0;border-bottom:1px solid #eee"><small style="color:#8a7f79;letter-spacing:.1em;text-transform:uppercase;font-size:11px">${esc(p.marca)}</small><br>${esc(p.nome)}</td><td style="padding:6px 0 6px 12px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap"><b>${eur(p.preco)}</b></td></tr>`).join("");
  const html = `<div style="font-family:Georgia,serif;color:#1C1517;max-width:520px;margin:0 auto;line-height:1.6;font-size:16px"><p>Oi, Dani!</p><p>${novas.length === 1 ? "Subiu mais uma peça" : "Subiram mais peças"} no seu closet no Bendito:</p><table style="width:100%;border-collapse:collapse;font-size:15px">${lista}</table><p style="margin:22px 0"><a href="${url}" style="background:#1C1517;color:#F5F0E9;text-decoration:none;padding:12px 20px;display:inline-block;font-size:14px;letter-spacing:.08em">Ver o Closet da Dani</a></p><p><b>Confira os preços.</b> Se quiser mudar o preço, o tamanho ou a marca, você mesma faz isso no seu closet, em 1 minuto:</p><ol style="padding-left:20px;margin:0 0 14px"><li>Abra <b>benditocloset.pt/vender/?entrar=1</b></li><li>Escreva o seu e-mail e toque em «Receber código»</li><li>Escreva o código de 6 números que chega no seu e-mail e toque em «Entrar»</li><li>Debaixo da peça, toque em «Mudar preço», «Mudar tamanho» ou «Mudar marca»</li></ol><p style="margin:0 0 14px"><a href="https://benditocloset.pt/vender/?entrar=1" style="display:inline-block;background:#1C1517;color:#fff;padding:12px 22px;text-decoration:none;letter-spacing:.1em">Mudar os meus preços</a></p><p>O site muda na hora.</p><p>Beijo,<br>Marianna<br><span style="color:#6F625C;font-size:14px">Bendito Closet</span></p></div>`;
  const texto = `Oi, Dani!\n\n${novas.length === 1 ? "Subiu mais uma peça" : "Subiram mais peças"} no seu closet no Bendito:\n${linhas.map(p => `- ${p.marca} · ${p.nome} · ${eur(p.preco)}`).join("\n")}\n\nVeja aqui: ${url}\n\nConfira os preços. Se quiser mudar o preço, o tamanho ou a marca, você mesma faz isso no seu closet: abra benditocloset.pt/vender/?entrar=1, escreva o seu e-mail, toque em «Receber código», escreva o código de 6 números e toque em «Entrar». Debaixo da peça, toque em «Mudar preço», «Mudar tamanho» ou «Mudar marca». O site muda na hora.\n\nBeijo,\nMarianna\nBendito Closet`;
  const para = await emailDani(env);
  let ok;
  if (para) { ok = await mail(env, para, assunto, html, texto); if (ok) await mail(env, "ola@benditocloset.pt", "[Cópia enviada à Dani] " + assunto, html, texto); }
  else ok = await mail(env, "ola@benditocloset.pt", "[Não encontrei o e-mail da Dani no site: reencaminhe-lhe] " + assunto, html, texto);
  if (ok) await env.LIMITS.put("dani-aviso:vistas", JSON.stringify([...new Set([...vistas, ...ids])]));
  await env.LIMITS.delete("dani-aviso:lock");
}
async function avisoDaniTalvez(env) { try { if (await env.LIMITS.get("dani-aviso:t")) return; await env.LIMITS.put("dani-aviso:t", "1", { expirationTtl: 900 }); await avisoDani(env); } catch (e) {} }
/* 02/01/2027 (pedido da Marianna): contrato por peça para as peças guardadas com o Bendito (PECAS com closet:"chave" e envia:"bendito").
   Comissão de 40%: inclui guardar, fotografar, tratar as fotos, descrever, publicar, divulgar, receber o pagamento, embalar e enviar. */
const COMISSAO_GUARDA = 40, CONTRATO_G_V = "G1 · 02/01/2027";
const contratoGUrl = (id, t) => W + "/closet/contrato-guarda/" + id + "?t=" + t;
async function ctgDe(env, id) {
  let c = null; try { c = JSON.parse((await env.LIMITS.get("ctg:" + id)) || "null"); } catch (e) {}
  if (!c) { const agora = new Date().toISOString(); c = { n: "BC-G-" + agora.slice(0, 10).replace(/-/g, "") + "-" + rnd(3).toUpperCase(), t: rnd(12), data: agora, v: CONTRATO_G_V, pct: COMISSAO_GUARDA }; await env.LIMITS.put("ctg:" + id, JSON.stringify(c)); }
  return c;
}
function contratoGuardaHtml(id, p, d, c) {
  const it = (t, x) => `<h3 style="font:600 15px Georgia,serif;margin:18px 0 6px">${t}</h3>${x}`, eur = x => esc(String(x)) + " €";
  const tam = tamDe(p.detalhe), pct = c.pct || COMISSAO_GUARDA;
  return `<p style="font-size:13px;color:#6F625C">Contrato nº <b>${esc(c.n)}</b> · versão ${esc(c.v)}</p>
<p>Entre a <b>Título Decimal, Unipessoal Lda</b>, NIPC 516449362, com sede em Ermesinde, Portugal, que explora a loja Bendito Closet (benditocloset.pt), adiante «Bendito Closet», e <b>${esc(d.nome || "")}</b> (${esc(d.email || "")}), adiante «Vendedora», é celebrado este contrato de venda à consignação com guarda da peça pelo Bendito Closet.</p>
${it("1. A peça", `<p>${esc(p.marca)} – ${esc(p.nome)}${tam ? "<br>Tamanho: " + esc(tam) : ""}<br>Descrição: ${esc(String(p.detalhe || "").replace(/ · do Closet d[ae] [^·]+$/, ""))}<br>Preço de venda atual: <b>${eur(p.preco)}</b><br>Página da peça: benditocloset.pt/?peca=${esc(id)}</p>`)}
${it("2. O que a Vendedora garante", `<p>A Vendedora declara que é a dona legítima da peça, que a peça é original e não é imitação nem réplica, e que entregou a peça ao Bendito Closet no estado em que está descrita.</p>`)}
${it("3. O trabalho do Bendito Closet", `<p>A peça fica guardada com o Bendito Closet. O Bendito Closet faz todo o trabalho de venda: recebe e guarda a peça; fotografa-a e trata as fotos, incluindo a foto de estúdio com modelo; escreve a descrição; define o preço inicial; publica a peça no site; divulga-a no Instagram, em reels, na revista Bendito Edit e na newsletter; recebe o pagamento da cliente através da Stripe, incluindo Klarna; embala e envia a peça à cliente com seguimento; e trata do apoio à cliente e das devoluções.</p>`)}
${it("4. Comissão", `<p>Pelo trabalho descrito no ponto 3, o Bendito Closet fica com <b>${pct}% do preço de venda</b>. A Vendedora recebe <b>${100 - pct}%</b>. Os portes pagos pela cliente ficam com o Bendito Closet, que faz o envio. A peça não entra nos descontos nem nos cupões da loja.</p>`)}
${it("5. Preço, marca e tamanho", `<p>A Vendedora pode mudar o preço, a marca e o tamanho da peça a qualquer momento em benditocloset.pt/vender. A mudança aparece logo no site e vale para as vendas feitas a partir desse momento.</p>`)}
${it("6. Pagamento à Vendedora", `<p>A Vendedora recebe a sua parte por transferência para o IBAN que indicou, depois de a cliente receber a peça e de terminar o prazo de devolução de ${DIAS_DEV_LEGAL} dias.</p>`)}
${it("7. Devoluções", `<p>Se a cliente desistir da compra dentro do prazo legal, devolve a peça ao Bendito Closet. A venda fica sem efeito, a Vendedora não recebe nada por essa venda e a peça volta a estar à venda.</p>`)}
${it("8. Retirar a peça", `<p>A Vendedora pode pedir a devolução da peça a qualquer momento, enquanto não estiver vendida. A entrega é combinada com o Bendito Closet; se a Vendedora pedir que a peça lhe seja enviada, paga os portes desse envio.</p>`)}
${it("9. Início e condições anteriores", `<p>Este contrato vale a partir de 2 de janeiro de 2027 e substitui, para esta peça, as condições anteriores. A Vendedora foi informada por e-mail. Se não concordar com estas condições, pode pedir a devolução das peças não vendidas, sem custos, nos 14 dias seguintes.</p>`)}
${it("10. Dados pessoais", `<p>Os dados da Vendedora são usados só para cumprir este contrato, nos termos do RGPD e da política de privacidade em benditocloset.pt/privacidade.</p>`)}
${it("11. Lei aplicável", `<p>Este contrato rege-se pela lei portuguesa.</p>`)}
<p style="border-top:1px solid #E2D8CC;padding-top:12px;font-size:13px;color:#6F625C">Contrato emitido a ${esc(horaPt(c.data))} (hora de Lisboa).</p>`;
}
async function closetContratoGuarda(env, url) {
  const m = url.pathname.match(/^\/closet\/contrato-guarda\/([a-z0-9-]{3,80})$/), id = m ? m[1] : "";
  let c = null; try { c = id ? JSON.parse((await env.LIMITS.get("ctg:" + id)) || "null") : null; } catch (e) {}
  const P = id ? await pecasDoSite(env) : {}, p = P[id];
  const nf = () => new Response("Contrato não encontrado.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (!c || !p || url.searchParams.get("t") !== c.t) return nf();
  const d = JSON.parse((await env.LIMITS.get("consigna:" + p.closet)) || "null"); if (!d) return nf();
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Contrato ${esc(c.n)} · Bendito Closet</title><style>body{font:15px/1.6 Georgia,serif;color:#1C1517;max-width:720px;margin:30px auto;padding:0 22px}h1{font:400 26px Georgia,serif}.b{font:13px system-ui,sans-serif;background:#1C1517;color:#fff;border:0;padding:11px 16px;cursor:pointer}@media print{.b{display:none}}</style><p style="letter-spacing:.3em;font-size:12px">BENDITO CLOSET</p><h1>Contrato de venda à consignação</h1><p><button class="b" onclick="print()">Guardar em PDF ou imprimir</button></p>${contratoGuardaHtml(id, p, d, c)}`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
/* 02/01/2027 (pedido da Marianna): a dona de um closet pode mudar o preço, a marca e o tamanho das peças dela que estão guardadas com o Bendito
   (no PECAS com closet:"chave" e envia:"bendito"). As alterações ficam no KV "ovr" e o site e o pagamento usam-nas. */
async function ovrLer(env) { try { return JSON.parse((await env.LIMITS.get("ovr")) || "{}") || {}; } catch (e) { return {}; } }
async function chavesDaDona(env, email) {
  const out = []; let cur;
  do { const l = await env.LIMITS.list({ prefix: "consigna:", cursor: cur }); for (const x of l.keys) { let d = null; try { d = JSON.parse((await env.LIMITS.get(x.name)) || "null"); } catch (e) {} if (d && !d.self && d.email === email) out.push(x.name.slice(9)); } cur = l.list_complete ? null : l.cursor; } while (cur);
  return out;
}
const tamDe = d => ((String(d || "").match(/\b(?:tamanho|número) ([^·]+?)(?: ·|$)/) || [])[1] || "").trim();
async function pecasBenditoDe(env, email) {
  const ch = await chavesDaDona(env, email); if (!ch.length) return [];
  const P = await pecasDoSite(env);
  return Object.keys(P).filter(id => ch.includes(P[id].closet)).map(id => { const p = P[id]; const vend = p.status === "vendido";
    return { id, marca: p.marca, nome: p.nome, preco: p.preco, tam: tamDe(p.detalhe), foto: p.foto ? "https://benditocloset.pt/" + p.foto.replace(/^\//, "") : "", vendida: !!vend, envia: p.envia || "" }; });
}
async function closetBendito(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const ps = await pecasBenditoDe(env, email);
  for (const x of ps) if (x.envia === "bendito") { const c = await ctgDe(env, x.id); x.contrato = contratoGUrl(x.id, c.t); x.comissao = c.pct; }
  return j({ ok: true, pecas: ps });
}
async function closetBenditoAcao(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const id = String(b.id || ""), lst = await pecasBenditoDe(env, email), p = lst.find(x => x.id === id);
  if (!p) return j({ error: "peca" }, 404); if (p.vendida) return j({ error: "vendida" }, 409);
  const O = await ovrLer(env), v = O[id] || {}, antes = { preco: p.preco, marca: p.marca, tam: p.tam }; let txt = "";
  if (b.acao === "preco") { const n = Math.round(+b.preco); if (!(n >= 3 && n <= 5000)) return j({ error: "dados" }, 400); v.preco = n; txt = `preço: ${antes.preco} € → ${n} €`; }
  else if (b.acao === "marca") { const mm = limpa(b.marca, 40); if (!mm) return j({ error: "dados" }, 400); if (ehLuxo(mm) && !ehLuxo(antes.marca)) return j({ error: "luxo" }, 409); v.marca = mm; txt = `marca: ${antes.marca} → ${mm}`; }
  else if (b.acao === "tam") { const t = limpa(b.tam, 20); if (!t) return j({ error: "dados" }, 400); v.tam = t; txt = `tamanho: ${antes.tam || "—"} → ${t}`; }
  else return j({ error: "acao" }, 400);
  v.hist = (v.hist || []).concat([{ txt, data: new Date().toISOString() }]).slice(-20); O[id] = v;
  await env.LIMITS.put("ovr", JSON.stringify(O)); await limparCacheEstado();
  try { await mail(env, "ola@benditocloset.pt", "A dona mudou uma peça: " + p.marca + " – " + p.nome, moldura("Alteração numa peça do closet", `<p>${esc(email)} mudou <b>${esc(p.marca)} – ${esc(p.nome)}</b> (${esc(id)}).</p><p>${esc(txt)}</p><p>O site e o pagamento já usam o valor novo. A página de SEO da peça atualiza na próxima vez que correr o gerar-catalogo.</p>`), `${email} mudou ${p.marca} – ${p.nome}: ${txt}`); } catch (e) {}
  return j({ ok: true, preco: v.preco || antes.preco, marca: v.marca || antes.marca, tam: v.tam || antes.tam });
}
async function mail(env, to, assunto, html, texto, responder) {
  if (!env.RESEND_KEY || !to) return false;
  try {
    const corpo = JSON.stringify({ from: "Bendito Closet <ola@benditocloset.pt>", to: [to], reply_to: responder || "ola@benditocloset.pt", subject: assunto, html, text: texto });
    // A Resend aceita 2 e-mails por segundo: se recusar por pressa (429), espera e tenta de novo
    let ult = "";
    for (let t = 0; t < 4; t++) {
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { "Authorization": "Bearer " + env.RESEND_KEY, "Content-Type": "application/json" }, body: corpo });
      if (r.ok) return true;
      ult = r.status + " " + (await r.text().catch(() => "")).slice(0, 300);
      if (r.status !== 429 && r.status < 500) break;
      await new Promise(ok => setTimeout(ok, 1200 * (t + 1)));
    }
    // Avisa a loja quando um e-mail não sai (no máximo 1 aviso por hora), com o erro da Resend
    try { if (!responder || responder !== "aviso") { const k = "mailerr:" + new Date().toISOString().slice(0, 13); if (!(await env.LIMITS.get(k))) { await env.LIMITS.put(k, "1", { expirationTtl: 7200 });
      await fetch("https://api.resend.com/emails", { method: "POST", headers: { "Authorization": "Bearer " + env.RESEND_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ from: "Bendito Closet <ola@benditocloset.pt>", to: ["ola@benditocloset.pt"], subject: "E-mail do site não saiu: " + String(assunto).slice(0, 80), text: "Para: " + to + "\nAssunto: " + assunto + "\nErro: " + ult }) }); } } } catch (e) {}
    return false;
  } catch (e) { return false; }
}
// Estatísticas anónimas do site: só contagens por dia (sem IP, sem e-mail, sem cookies)
const EV_SITE = ["cv", "vis", "pv", "lk", "qr", "provador", "jogo", "saco", "whatsapp", "cartao", "popup", "fav", "mapa", "tarot", "previsao", "conselho", "conselhonl", "arte", "artenl", "playlist", "musica", "galeria"];
const diaLx = (d = new Date()) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" });
// Uma chave por contador (st:<dia>:<evento>), para dois cliques ao mesmo tempo não se apagarem um ao outro
async function somar(env, ev, pagina) {
  const k = "st:" + diaLx() + ":" + ev + (pagina ? ":" + pagina : "");
  const n = +((await env.LIMITS.get(k)) || 0);
  await env.LIMITS.put(k, String(n + 1), { expirationTtl: 400 * 86400 });
}
/* Contagens do relatório agrupadas em memória durante ~25 s e depois gravadas de uma vez (uma escrita por contador).
   A gravação fica agendada com ctx.waitUntil, para não se perder quando o Worker adormece. */
const EV_BUF = {}; let EV_AGENDADO = false;
async function gravarBuf(env) {
  const lote = Object.assign({}, EV_BUF); for (const x in EV_BUF) delete EV_BUF[x]; EV_AGENDADO = false;
  // 22/12/2026: as contagens do relatório (st:) vão todas numa só gravação por lote (stb:), para não esgotar o limite diário de gravações do KV
  const st = {}, outros = {};
  for (const [kk, n] of Object.entries(lote)) (kk.startsWith("st:") ? st : outros)[kk] = n;
  if (Object.keys(st).length) { try { const dia = Object.keys(st)[0].split(":")[1]; await env.LIMITS.put("stb:" + dia + ":" + Date.now() + rnd(2), JSON.stringify(st), { expirationTtl: 400 * 86400 }); } catch (e) {} }
  for (const [kk, n] of Object.entries(outros)) { try { const v = +((await env.LIMITS.get(kk)) || 0); await env.LIMITS.put(kk, String(v + n), { expirationTtl: 400 * 86400 }); } catch (e) {} }
}
function somarBuf(env, ctx, ev, pagina) {
  const k = "st:" + diaLx() + ":" + ev + (pagina ? ":" + pagina : "");
  EV_BUF[k] = (EV_BUF[k] || 0) + 1;
  if (EV_AGENDADO) return;
  EV_AGENDADO = true;
  const p = new Promise(r => setTimeout(r, 25000)).then(() => gravarBuf(env));
  if (ctx && ctx.waitUntil) ctx.waitUntil(p);
}
async function evento(req, env, ctx) {
  const origin = req.headers.get("Origin") || "";
  if (!ALLOWED.includes(origin)) return new Response(null, { status: 204 });
  let b = {}; try { b = JSON.parse(await req.text()); } catch (e) {}
  const evs = (Array.isArray(b.e) ? b.e : [b.e]).map(String).filter(x => EV_SITE.includes(x)).slice(0, 3);
  let p = String(b.p || "/").toLowerCase().replace(/[^a-z0-9/_-]/g, "").slice(0, 40);
  p = p.split("/").filter(Boolean)[0] || "inicio";
  // Aparelho da Marianna: conta à parte, fora dos números da loja
  if (b.d) { for (const ev of evs) { somarBuf(env, ctx, "d_" + ev); if (ev === "pv") somarBuf(env, ctx, "dpg", p); } return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": origin } }); }
  for (const ev of evs) { somarBuf(env, ctx, ev); if (ev === "pv") somarBuf(env, ctx, "pg", p); }
  const pid = String(b.i || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
  if (pid && (evs.includes("saco") || evs.includes("fav"))) somarBuf(env, ctx, (evs.includes("saco") ? "sp" : "fp"), pid);
  // Números de cada peça dos closets (vistas, no saco, favoritas), acumulados, para «O meu closet»
  if (/^c-/.test(pid)) { for (const [ev, l] of [["cv", "v"], ["saco", "s"], ["fav", "f"]]) if (evs.includes(ev)) { const k = "cpn:" + pid + ":" + l; EV_BUF[k] = (EV_BUF[k] || 0) + 1; if (!EV_AGENDADO) { EV_AGENDADO = true; ctx.waitUntil(new Promise(r => setTimeout(r, 25000)).then(() => gravarBuf(env))); } } }
  if (pid && evs.includes("lk")) somarBuf(env, ctx, "lk", pid);
  if (pid && evs.includes("qr")) somarBuf(env, ctx, "qrc", pid);
  const us = (Array.isArray(b.u) ? b.u : []).map(String).filter(x => evs.includes(x) && x !== "pv" && x !== "vis").slice(0, 3);
  for (const ev of us) somarBuf(env, ctx, ev + "_u");
  return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": origin } });
}
async function creditosFashn(env) {
  try { const r = await fetch("https://api.fashn.ai/v1/credits", { headers: { "Authorization": "Bearer " + env.FASHN_KEY } }); const o = await r.json(); return o && o.credits ? o.credits.total : null; } catch (e) { return null; }
}
// Inscrições por e-mail (conselho, previsão, mood de arte, pop-up, revista): guarda a lista do dia e avisa a Marianna
/* 02/01/2027: cancelar a inscrição sozinha, em benditocloset.pt/sair (para os e-mails que saem do Gmail, sem link pessoal).
   Responde sempre «ok», para não revelar se o e-mail estava inscrito; avisa a Marianna para o tirar das listas do Gmail. */
async function sairNewsletter(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const e = String(b.email || "").trim().toLowerCase().slice(0, 200);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return j({ error: "email" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "x", rk = "sairip:" + ip + ":" + new Date().toISOString().slice(0, 10);
  const nr = +(await env.LIMITS.get(rk) || 0); if (nr >= 20) return j({ ok: true });
  await env.LIMITS.put(rk, String(nr + 1), { expirationTtl: 90000 });
  await subGuardar(env, e, { ativo: false, saiu: new Date().toISOString(), via: "pagina-sair" });
  try { await mail(env, "ola@benditocloset.pt", "Newsletter: cancelou a inscrição · " + e, moldura("Cancelou a inscrição", `<p><b>${esc(e)}</b> cancelou a inscrição em benditocloset.pt/sair.</p><p>Os e-mails automáticos do site já não vão para esta pessoa. Nas listas do Gmail (revista, campanhas), tirar este e-mail.</p>`), `${e} cancelou a inscrição. Tirar das listas do Gmail.`); } catch (x) {}
  return j({ ok: true });
}
async function inscricao(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "json" }, 400); }
  const email = String(b.email || "").trim().toLowerCase(), origem = String(b.origem || "site").slice(0, 80), lingua = String(b.lingua || "pt").slice(0, 8);
  if (!/^[^@\s]{1,64}@[^@\s]{1,120}\.[^@\s]{2,24}$/.test(email)) return j({ error: "email" }, 400);
  const ip = req.headers.get("cf-connecting-ip") || "x", dia = diaLx(), rk = "insc-ip:" + dia + ":" + ip;
  const n = +((await env.LIMITS.get(rk)) || 0); if (n >= 10) return j({ ok: true });
  await env.LIMITS.put(rk, String(n + 1), { expirationTtl: 172800 });
  const lk = "insc:" + dia; let lista = []; try { lista = JSON.parse((await env.LIMITS.get(lk)) || "[]"); } catch (e) {}
  if (!lista.some(x => x.email === email && x.origem === origem)) {
    lista.push({ email, origem, lingua, h: new Date().toISOString().slice(11, 16) });
    let pres = ""; if (/^Pop-up/i.test(origem)) pres = await oferecerObra(env, email, lingua);
    await env.LIMITS.put(lk, JSON.stringify(lista.slice(-300)), { expirationTtl: 60 * 60 * 24 * 400 });
    try { await mail(env, "ola@benditocloset.pt", "Nova inscrição: " + email + " (" + origem + ")", moldura("Nova inscrição", `<p><b>${esc(email)}</b></p><p>Onde: ${esc(origem)}<br>Língua: ${esc(lingua)}</p>${pres ? `<p>Obra de presente: ${esc(pres)}</p>` : ""}<p style="font-size:13px;color:#6F625C">A pessoa marcou que aceita receber e-mails.</p>`), "Nova inscrição: " + email + " (" + origem + ")"); } catch (e) {}
  }
  return j({ ok: true });
}
// Obra de presente para quem se inscreve no pop-up dos 10% ou cria conta (17/12/2026): uma por e-mail, escolhe entre 6, em alta resolução
const GAL_PRESENTE = ["batom-pop", "arco-e-sol", "esplanada-ao-por-do-sol", "perolas-da-lua", "aquarela-organica", "flores-na-toalha"];
async function oferecerObra(env, email, lang) {
  try {
    if (await env.LIMITS.get("presente-email:" + email)) return "já tinha recebido antes";
    const t = rnd(24); await env.LIMITS.put("presente:" + t, JSON.stringify({ email, criado: new Date().toISOString() }), { expirationTtl: 400 * 86400 });
    await env.LIMITS.put("presente-email:" + email, t, { expirationTtl: 400 * 86400 });
    const link = "https://benditocloset.pt/galeria/?presente=" + t, pt = !lang || /^(pt|br)/.test(lang);
    const T = pt ? ["Um presente para si: uma obra da Bendita Galeria", "Um presente para si", "Obrigada por se juntar ao Bendito Closet. Como boas-vindas, oferecemos-lhe uma obra de arte da nossa galeria, à sua escolha, em alta resolução, para descarregar e imprimir onde quiser, até 50 × 70, e pendurar em casa. É um ficheiro digital: não enviamos a obra impressa.", "Escolher a minha obra"]
      : ["A gift for you: an artwork from the Bendita Gallery", "A gift for you", "Thank you for joining Bendito Closet. As a welcome, we're giving you an artwork from our gallery, your choice, in high resolution, to download and print wherever you like, up to 50 × 70, and hang at home. It's a digital file: we don't send a printed copy.", "Choose my artwork"];
    const ok = await mail(env, email, T[0], moldura(T[1], `<p>${T[2]}</p>${botao(link, T[3])}`), T[1] + "\n\n" + T[2] + "\n" + link);
    if (ok) { try { await somar(env, "presente_obra"); } catch (e) {} }
    return (ok ? "e-mail enviado" : "o e-mail NÃO saiu") + " · link: " + link;
  } catch (e) { return "erro: " + String(e && e.message || e).slice(0, 120); }
}
// ===== Campanha Closet da Dani (27/12/2026): quem compra uma peça do Closet da Dani escolhe uma obra da Selva Bendita;
// a Marianna imprime-a em 30 × 40 cm e envia-a com a encomenda. A escolha chega-lhe por e-mail. =====
const GAL_SELVA = ["selva-tucano", "selva-arara-azul", "selva-beija-flor", "selva-onca-pintada", "selva-mico-leao", "selva-papagaios", "selva-vitoria-regia", "selva-flamingos"];
async function temPecaDani(env, ses) {
  for (const id of String((ses.metadata && ses.metadata.pecas) || "").split(",").filter(Boolean)) {
    if (/^dani-/.test(id)) return true;
    if (/^c-/.test(id)) { try { const p = await cpLer(env, id); if (p && p.k === "dani-schutte") return true; } catch (e) {} }
  }
  return false;
}
async function oferecerSelva(env, ses, r) {
  const t = rnd(24); await env.LIMITS.put("selva:" + t, JSON.stringify({ email: r.email, nome: r.nome || "", ref: r.ref, ses: ses.id, criado: new Date().toISOString() }), { expirationTtl: 400 * 86400 });
  const link = "https://benditocloset.pt/galeria/?selva=" + t;
  const html = moldura("O seu presente: uma obra de arte", `<p>Olá${r.nome ? " " + esc(r.nome.split(" ")[0]) : ""},</p><p>Obrigada por comprar no Closet da Dani! Como presente, oferecemos-lhe uma obra de arte da coleção <b>Selva Bendita</b>, à sua escolha: vamos imprimi-la em 30 × 40 cm (avaliada em 60 €) e enviá-la consigo, junto com a encomenda <b>${esc(r.ref)}</b>.</p><p style="text-align:center"><img src="https://benditocloset.pt/img/email-selva-bendita.jpg" width="520" alt="Coleção Selva Bendita" style="width:100%;max-width:520px;height:auto;border:0"></p><p style="background:#F7F3EC;padding:12px 14px"><b>Importante:</b> a obra só é enviada se a escolher. Escolha-a antes de a encomenda seguir, no botão abaixo. Sem escolha, a encomenda segue sem a obra.</p>${botao(link, "Escolher a minha obra")}<p style="font-size:13px;color:#6F625C">As obras da Bendita Galeria são arte digital criada com ferramentas de inteligência artificial.</p>`);
  await mail(env, r.email, "O seu presente do Closet da Dani: escolha a sua obra de arte", html, "Obrigada por comprar no Closet da Dani! Escolha a sua obra de presente da coleção Selva Bendita (impressa em 30 × 40 cm e enviada com a encomenda " + r.ref + "): " + link);
  return link;
}
async function galeriaSelva(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const t = String(b.t || ""); if (!/^[A-Za-z0-9_-]{20,64}$/.test(t)) return j({ ok: false });
  const p = JSON.parse((await env.LIMITS.get("selva:" + t)) || "null"); if (!p) return j({ ok: false });
  if (!p.o && b.o) {
    const o = String(b.o); if (!GAL_SELVA.includes(o)) return j({ ok: false });
    p.o = o; p.escolhido = new Date().toISOString(); await env.LIMITS.put("selva:" + t, JSON.stringify(p), { expirationTtl: 400 * 86400 });
    try { await galSomar(env, o, 2); } catch (e) {}
    try { await mail(env, "ola@benditocloset.pt", "Imprimir obra de presente (Closet da Dani): " + GAL_OBRAS[o] + " · encomenda " + p.ref, moldura("Obra de presente para imprimir", `<p>A cliente <b>${esc(p.nome || p.email)}</b> (${esc(p.email)}) escolheu <b>${esc(GAL_OBRAS[o])}</b> como presente da encomenda <b>${esc(p.ref)}</b>.</p><p>Imprimir em <b>30 × 40 cm</b> e enviar junto com a encomenda.</p><p><img src="https://benditocloset.pt/galeria/obras/${esc(o)}.jpg" width="240" alt="" style="width:240px;height:auto"></p>`), p.email + " escolheu " + GAL_OBRAS[o] + " para a encomenda " + p.ref + ". Imprimir em 30 x 40 cm."); } catch (e) {}
  }
  return j({ ok: true, o: p.o || "", escolher: p.o ? undefined : GAL_SELVA });
}
async function galeriaPresente(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const t = String(b.t || ""); if (!/^[A-Za-z0-9_-]{20,64}$/.test(t)) return j({ ok: false });
  const p = JSON.parse((await env.LIMITS.get("presente:" + t)) || "null"); if (!p) return j({ ok: false });
  if (!p.o && b.o) { const o = String(b.o); if (!GAL_PRESENTE.includes(o)) return j({ ok: false }); p.o = o; p.escolhido = new Date().toISOString(); try { await somar(env, "presente_esc"); } catch (e) {} try { await galSomar(env, o, 2); } catch (e) {} await env.LIMITS.put("presente:" + t, JSON.stringify(p), { expirationTtl: 400 * 86400 });
    try { await mail(env, "ola@benditocloset.pt", "Obra de presente escolhida: " + GAL_OBRAS[o], moldura("Obra de presente", `<p><b>${esc(p.email)}</b> escolheu <b>${esc(GAL_OBRAS[o])}</b> como presente de boas-vindas.</p>`), p.email + " escolheu " + GAL_OBRAS[o]); } catch (e) {} }
  if (!p.o) return j({ ok: true, escolher: GAL_PRESENTE });
  const k = await env.LIMITS.get("galkey:" + p.o); if (!k) return j({ ok: false, erro: "chave" });
  return j({ ok: true, o: p.o, t: "50x70", k });
}
async function contasTotal(env) {
  let n = 0, cursor; try { do { const l = await env.LIMITS.list({ prefix: "cli:", cursor }); n += l.keys.length; cursor = l.list_complete ? null : l.cursor; } while (cursor); } catch (e) { return null; }
  return n;
}
async function nomesPecas(m) {
  const ids = Object.keys(m || {}); if (!ids.length) return [];
  let P = {}; try { P = await pecasDoSite(); } catch (e) {}
  return ids.map(id => { const x = P[id] || {}; return { nome: [x.marca, x.nome].filter(Boolean).join(" · ") || id, preco: x.preco || 0, n: m[id] }; }).sort((a, b) => b.n - a.n);
}
async function resumoDia(env, dia) {
  dia = dia || diaLx();
  const o = { pg: {}, sp: {}, fp: {}, lk: {}, qrc: {}, dpg: {} };
  try {
    const soma = (nome, v) => { const partes = nome.split(":"); if (["pg", "sp", "fp", "lk", "qrc", "dpg"].includes(partes[2])) o[partes[2]][partes[3]] = (o[partes[2]][partes[3]] || 0) + v; else o[partes[2]] = (o[partes[2]] || 0) + v; };
    const l = await env.LIMITS.list({ prefix: "st:" + dia + ":" });
    for (const k of l.keys) soma(k.name, +((await env.LIMITS.get(k.name)) || 0));
    // Lotes (stb:) gravados de uma vez desde 22/12/2026
    let cur;
    do { const lb = await env.LIMITS.list({ prefix: "stb:" + dia + ":", cursor: cur }); for (const k of lb.keys) { try { const b = JSON.parse((await env.LIMITS.get(k.name)) || "{}"); for (const [nome, v] of Object.entries(b)) soma(nome, +v || 0); } catch (e) {} } cur = lb.list_complete ? null : lb.cursor; } while (cur);
  } catch (e) {}
  const provador = +((await env.LIMITS.get("all:" + dia)) || 0);
  let provLog = []; try { provLog = JSON.parse((await env.LIMITS.get("provlog:" + dia)) || "[]"); } catch (e) {}
  let provPessoas = 0; try { const l = await env.LIMITS.list({ prefix: "ip:" + dia + ":" }); provPessoas = l.keys.length; } catch (e) {}
  // Atividade da Marianna (aparelhos marcados como dela): fica à parte
  const dona = { pv: o.d_pv || 0, prov: +((await env.LIMITS.get("dprov:" + dia)) || 0), match: o.d_match || 0, pg: o.dpg || {},
    outros: Object.entries(o).filter(([k, v]) => /^d_/.test(k) && !["d_pv", "d_vis", "d_match"].includes(k) && v).map(([k, v]) => [k.slice(2), v]) };
  // Créditos do provador: guarda o valor da primeira contagem do dia para saber quantos se gastaram
  const creditos = await creditosFashn(env); let credUsados = null;
  if (creditos != null && dia === diaLx()) try {
    // ponto de partida: o último valor visto ontem (ou o primeiro de hoje)
    const ont = diaLx(new Date(new Date(dia + "T12:00:00Z").getTime() - 86400000));
    let ini = await env.LIMITS.get("credl:" + ont);
    if (ini == null) { ini = await env.LIMITS.get("credi:" + dia); if (ini == null) await env.LIMITS.put("credi:" + dia, String(creditos), { expirationTtl: 86400 * 5 }); }
    await env.LIMITS.put("credl:" + dia, String(creditos), { expirationTtl: 86400 * 5 });
    if (ini != null) credUsados = Math.max(0, +ini - creditos);
  } catch (e) {}
  let pagos = 0, valor = 0, abertos = 0;
  if (env.STRIPE_KEY) try {
    const ini = Math.floor(new Date(dia + "T00:00:00Z").getTime() / 1000) - 3600;
    const l = await stp(env, "checkout/sessions?limit=100&created[gte]=" + ini);
    for (const ses of (l.data || [])) {
      if (!(ses.metadata && ses.metadata.pecas) || diaLx(new Date(ses.created * 1000)) !== dia) continue;
      if (/^Empr/i.test(ses.metadata.pecas)) continue;
      if (ses.payment_status === "paid") { pagos++; valor += (ses.amount_total || 0) / 100; await avisarDonas(env, ses); await avisarVendedoras(env, ses); } else abertos++;
    }
  } catch (e) {}
  let match = { s: 0, sim: 0, nao: 0, top: [] };
  try {
    const mo = JSON.parse((await env.LIMITS.get("mtd:" + dia)) || "{}");
    const arr = [];
    for (const [id, c] of Object.entries(mo)) { if (id === "_s") { match.s = c; continue; } match.sim += c[0] || 0; match.nao += c[1] || 0; if (c[0]) arr.push([id, c[0]]); }
    arr.sort((a, b) => b[1] - a[1]);
    const nm = await nomesPecas(Object.fromEntries(arr.slice(0, 5)));
    match.top = nm || [];
  } catch (e) {}
  let gal = [];
  try { const go = JSON.parse((await env.LIMITS.get("gev:" + dia)) || "{}"); gal = Object.entries(go).map(([id, c]) => ({ nome: GAL_OBRAS[id] || id, a: c[0] || 0, c: c[1] || 0, p: c[2] || 0, v: c[3] || 0 })).sort((x, y) => (y.v * 100 + y.p * 20 + y.c * 5 + y.a) - (x.v * 100 + x.p * 20 + x.c * 5 + x.a)).slice(0, 8); } catch (e) {}
  // Abra o seu closet: quem abriu closet hoje e que peças foram publicadas
  const closets = { novos: [], pecas: [] };
  try {
    let cur; do { const l = await env.LIMITS.list({ prefix: "vend:", cursor: cur });
      for (const k of l.keys) { const v = JSON.parse((await env.LIMITS.get(k.name)) || "null"); if (v && v.desde && diaLx(new Date(v.desde)) === dia) closets.novos.push(`${v.nome}${v.nick ? " (closet " + v.nick + ")" : ""} · ${v.email}${v.iban ? "" : " · sem IBAN"}`); }
      cur = l.list_complete ? null : l.cursor; } while (cur);
    for (const p of await cpTodas(env)) if (p.criado && diaLx(new Date(p.criado)) === dia) closets.pecas.push(`${p.donaNome}: ${p.marca} – ${p.nome} (${p.preco} €)${p.st === "pendente" ? " · em verificação" : ""}`);
  } catch (e) {}
  return { closets, match, gal, dia, u: Object.fromEntries(Object.entries(o).filter(([k]) => k.endsWith("_u")).map(([k, v]) => [k.slice(0, -2), v])), vis: o.vis || 0, pv: o.pv || 0, pg: o.pg || {}, lk: o.lk || {}, qrc: o.qrc || {}, sp: await nomesPecas(o.sp), fp: await nomesPecas(o.fp), provador, provadorClick: o.provador || 0, jogo: o.jogo || 0, saco: o.saco || 0, fav: o.fav || 0,
    whatsapp: o.whatsapp || 0, cartao: o.cartao || 0, popup: o.popup || 0, mapa: o.mapa || 0, tarot: o.tarot || 0, previsao: o.previsao || 0, conselho: o.conselho || 0, conselhonl: o.conselhonl || 0, arte: o.arte || 0, artenl: o.artenl || 0, playlist: o.playlist || 0, musica: o.musica || 0, galeria: o.galeria || 0, galeriaVenda: o.galeriaVenda || 0, presEnv: o.presente_obra || 0, presEsc: o.presente_esc || 0, checkout: o.checkout || 0, contaNova: o.conta_nova || 0,
    pagos, valor, abertos, creditos, credUsados, dona, provLog, provPessoas, contas: await contasTotal(env), insc: await (async () => { try { return JSON.parse((await env.LIMITS.get("insc:" + dia)) || "[]"); } catch (e) { return []; } })() };
}
function resumoHtml(r) {
  const eur = v => v.toFixed(2).replace(".", ",") + " €";
  const linhas = [
    ["Visitantes (pessoas diferentes)", r.vis], ["Páginas vistas", r.pv],
    ["Provador com IA: fotos geradas", r.provador], ["Jogo da memória: jogos terminados", r.jogo],
    ["Oráculo: visitas à página do mapa astral", r.pg.signos || 0], ["Oráculo: mapas astrais feitos", r.mapa], ["Oráculo: visitas à página do tarô", r.pg.tarot || 0], ["Oráculo: tiragens de tarô feitas", r.tarot], ["Oráculo: inscrições na previsão semanal", r.previsao], ["Conselho da Dona Bendita: visitas à página", r.pg.conselho || 0], ["Conselho da Dona Bendita: conselhos pedidos", r.conselho], ["Conselho da Dona Bendita: inscrições por e-mail", r.conselhonl], ["Bendito Match: visitas à página", r.pg.match || 0], ["Bendito Match: vezes que deslizaram as peças", (r.match && r.match.s) || 0], ["Bendito Match: corações (peças que foram para o saco)", (r.match && r.match.sim) || 0], ["Bendito Match: peças passadas (X)", (r.match && r.match.nao) || 0], ["Abra o seu closet: visitas à página", r.pg.vender || 0], ["Jogo do mood de arte: visitas à página", r.pg.arte || 0], ["Jogo do mood de arte: jogos terminados", r.arte], ["Jogo do mood de arte: inscrições por e-mail", r.artenl], ["Playlist: leitor do Spotify aberto no site", r.playlist], ["Música de hoje: ouvida a partir de um resultado", r.musica || 0], ["Bendita Galeria: pagamentos abertos", r.galeria || 0], ["Bendita Galeria: obras vendidas", r.galeriaVenda || 0], ["Obra de presente: e-mails enviados", r.presEnv || 0], ["Obra de presente: obras escolhidas", r.presEsc || 0],
    ["Peças adicionadas ao saco", r.saco], ["Peças marcadas como favoritas", r.fav], ["Cliques no WhatsApp", r.whatsapp], ["Cliques em pagar com cartão", r.cartao],
    ["Inscrições no pop-up dos 10%", r.popup], ["Contas novas", r.contaNova], ["Pagamentos com cartão abertos", r.checkout],
    ["Vendas pagas", r.pagos + (r.pagos ? " · " + eur(r.valor) : "")],
    ["Contas no site (total)", r.contas == null ? "—" : r.contas],
    ["Créditos do provador (FASHN) que restam", r.creditos == null ? "—" : r.creditos]
  ];
  const top = Object.entries(r.pg).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([p, n]) => `${p}: ${n}`).join(" · ");
  const EVK = { "Oráculo: mapas astrais feitos": "mapa", "Oráculo: tiragens de tarô feitas": "tarot", "Oráculo: inscrições na previsão semanal": "previsao", "Conselho da Dona Bendita: conselhos pedidos": "conselho", "Conselho da Dona Bendita: inscrições por e-mail": "conselhonl", "Jogo do mood de arte: jogos terminados": "arte", "Jogo do mood de arte: inscrições por e-mail": "artenl", "Playlist: leitor do Spotify aberto no site": "playlist", "Música de hoje: ouvida a partir de um resultado": "musica", "Bendita Galeria: pagamentos abertos": "galeria", "Peças adicionadas ao saco": "saco", "Peças marcadas como favoritas": "fav", "Cliques no WhatsApp": "whatsapp", "Cliques em pagar com cartão": "cartao", "Inscrições no pop-up dos 10%": "popup", "Jogo da memória: jogos terminados": "jogo" };
  const uu = r.u || {};
  for (const l of linhas) { const k = EVK[l[0]]; if (k && typeof l[1] === "number" && l[1] > 0) { const n = uu[k] || 0; l[1] = l[1] + (n ? " · " + n + (n === 1 ? " pessoa" : " pessoas") : ""); } }
  const ins = (r.insc || []).map(x => `${x.email} · ${x.origem} · ${x.h}`);
  const insH = ins.length ? `<p style="font-size:14px;margin-top:14px"><b>Inscrições de hoje</b><br>${ins.map(esc).join("<br>")}</p>` : "";
  const pl = a => (a || []).map(x => `${x.nome}${x.preco ? " (" + x.preco + " €)" : ""}${x.n > 1 ? " · " + x.n + " vezes" : ""}`);
  const sp = pl(r.sp), fp = pl(r.fp);
  const mt = pl(r.match && r.match.top);
  const galH = (r.gal && r.gal.length) ? `<p style="font-size:14px;margin-top:14px"><b>Bendita Galeria: as obras que chamaram a atenção hoje</b><br>${r.gal.map(x => esc(x.nome + ": " + [x.a ? x.a + (x.a === 1 ? " vez aberta" : " vezes aberta") : "", x.c ? x.c + " em comprar" : "", x.p ? x.p + (x.p === 1 ? " escolhida como presente" : " vezes escolhida como presente") : "", x.v ? x.v + (x.v === 1 ? " venda" : " vendas") : ""].filter(Boolean).join(" · "))).join("<br>")}</p>` : "";
  const matchH = mt.length ? `<p style="font-size:14px;margin-top:14px"><b>Bendito Match: as mais amadas hoje</b><br>${mt.map(esc).join("<br>")}</p>` : "";
  const LKN = { pecas: "Ver as peças", match: "Bendito Match", vender: "Abra o seu closet", imprensa: "Matéria dos coturnos Moschino", publico: "Saímos no Público", arte: "Mood de arte", galeria: "Bendita Galeria", spotify: "Playlist no Spotify", provador: "Provador com IA", lookbook: "Lookbook Inverno", revista: "Revista Bendito Edit", "closet-da-lu": "Closet da Lu", emprestimo: "Bendito Empresta", whatsapp: "WhatsApp" };
  const lk = Object.entries(r.lk || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${LKN[k] || k}: ${n} ${n === 1 ? "clique" : "cliques"}`);
  const lkH = lk.length ? `<p style="font-size:14px;margin-top:14px"><b>Página de links do Instagram: onde clicaram</b><br>${lk.map(esc).join("<br>")}</p>` : "";
  const QRN = { mesa: "Folheto das mesas (shopping)" };
  const uq = (r.u || {}).qr || 0;
  const qr = Object.entries(r.qrc || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${QRN[k] || "Folheto " + k}: ${n} ${n === 1 ? "leitura" : "leituras"}`);
  const qrH = qr.length ? `<p style="font-size:14px;margin-top:14px"><b>Folhetos: quem apontou a câmara ao QR code</b><br>${qr.map(esc).join("<br>")}${uq ? "<br>" + uq + (uq === 1 ? " pessoa diferente" : " pessoas diferentes") : ""}</p>` : "";
  const sacoH = qrH + matchH + galH + (sp.length ? `<p style="font-size:14px;margin-top:14px"><b>O que puseram no saco hoje</b><br>${sp.map(esc).join("<br>")}</p>` : "") + (fp.length ? `<p style="font-size:14px;margin-top:10px"><b>Favoritas de hoje</b><br>${fp.map(esc).join("<br>")}</p>` : "");
  const cn = (r.closets && r.closets.novos) || [], cpz = (r.closets && r.closets.pecas) || [];
  const closH = (cn.length ? `<p style="font-size:14px;margin-top:14px"><b>Quem abriu closet hoje</b><br>${cn.map(esc).join("<br>")}</p>` : `<p style="font-size:14px;margin-top:14px"><b>Quem abriu closet hoje</b><br>Ninguém.</p>`) + (cpz.length ? `<p style="font-size:14px;margin-top:10px"><b>Peças publicadas nos closets hoje</b><br>${cpz.map(esc).join("<br>")}</p>` : "");
  const ROT = { "Provador com IA: fotos geradas": "Provador com IA: fotos feitas por clientes", "Créditos do provador (FASHN) que restam": "Créditos do provador que restam" };
  const GR = [
    ["Visitas", ["Visitantes (pessoas diferentes)", "Páginas vistas"]],
    ["Compras", ["Vendas pagas", "Pagamentos com cartão abertos", "Cliques em pagar com cartão", "Peças adicionadas ao saco", "Peças marcadas como favoritas", "Cliques no WhatsApp", "Inscrições no pop-up dos 10%", "Contas novas"]],
    ["Bendito Match", ["Bendito Match: visitas à página", "Bendito Match: vezes que deslizaram as peças", "Bendito Match: corações (peças que foram para o saco)", "Bendito Match: peças passadas (X)"]],
    ["Provador e jogos", ["Provador com IA: fotos geradas", "Jogo da memória: jogos terminados", "Jogo do mood de arte: visitas à página", "Jogo do mood de arte: jogos terminados", "Jogo do mood de arte: inscrições por e-mail"]],
    ["Oráculo e Conselho", ["Oráculo: visitas à página do mapa astral", "Oráculo: mapas astrais feitos", "Oráculo: visitas à página do tarô", "Oráculo: tiragens de tarô feitas", "Oráculo: inscrições na previsão semanal", "Conselho da Dona Bendita: visitas à página", "Conselho da Dona Bendita: conselhos pedidos", "Conselho da Dona Bendita: inscrições por e-mail"]],
    ["Bendita Galeria e música", ["Bendita Galeria: pagamentos abertos", "Bendita Galeria: obras vendidas", "Obra de presente: e-mails enviados", "Obra de presente: obras escolhidas", "Playlist: leitor do Spotify aberto no site", "Música de hoje: ouvida a partir de um resultado"]],
    ["Abra o seu closet", ["Abra o seu closet: visitas à página"]],
    ["Conta e créditos", ["Contas no site (total)", "Créditos do provador (FASHN) que restam"]]
  ];
  // Visitas a cada closet (Dani, Lu, …): vêm das páginas vistas
  const NOMES_CL = { "closet-da-lu": "Closet da Lu", "closet-dani-schutte": "Closet da Dani", "closet-da-dani": "Closet da Dani", "closet-brasil": "Closet Brasil", "closet": "Closets (sem nome)" };
  const clv = {}; Object.entries(r.pg || {}).forEach(([k, v]) => { if (/^closet/.test(k) && v) { const nm = NOMES_CL[k] || ("Closet " + k.replace(/^closet-?/, "")); clv[nm] = (clv[nm] || 0) + v; } });
  if (Object.keys(clv).length) GR.splice(GR.length - 1, 0, ["Visitas aos closets (páginas vistas)", Object.keys(clv)]);
  const SEMPRE = ["Visitantes (pessoas diferentes)", "Páginas vistas", "Vendas pagas", "Créditos do provador (FASHN) que restam", "Contas no site (total)"];
  const VAL = Object.fromEntries(linhas);
  Object.assign(VAL, clv);
  if (r.credUsados) VAL["Créditos do provador (FASHN) que restam"] = r.creditos + " · gastos hoje: " + r.credUsados;
  const pc = (r.provLog || []).filter(x => !x.d).map(x => x.h), nf = Math.max(r.provador || 0, pc.length), np = r.provPessoas || 0;
  if (nf) VAL["Provador com IA: fotos geradas"] = nf + (nf === 1 ? " foto" : " fotos") + (np ? " de " + np + (np === 1 ? " pessoa" : " pessoas diferentes") : "") + (pc.length ? " · às " + pc.join(", ") : "");
  const zero = v => v === 0 || v === "0";
  const parados = [];
  const td = (a, b) => `<tr><td style="padding:6px 12px 6px 0;border-bottom:1px solid #EFE7DD">${esc(a)}</td><td style="padding:6px 0;border-bottom:1px solid #EFE7DD;text-align:right"><b>${esc(String(b))}</b></td></tr>`;
  const tab = GR.map(([t, ls]) => { const rows = ls.filter(l => l in VAL && (SEMPRE.includes(l) || !zero(VAL[l]))); if (!rows.length) { parados.push(t); return ""; }
    return `<tr><td colspan="2" style="padding:16px 0 4px;font:600 12px Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#9E1420">${esc(t)}</td></tr>` + rows.map(l => td((x => x.charAt(0).toUpperCase() + x.slice(1))((ROT[l] || l).replace(/^(Bendito Match|Oráculo|Conselho da Dona Bendita|Bendita Galeria|Abra o seu closet): /, "").replace(/^Jogo do mood de arte: /, "Mood de arte: ")), VAL[l])).join(""); }).join("")
    + (parados.length ? `<tr><td colspan="2" style="padding:10px 0;font-size:12.5px;color:#8a7d76">Sem movimento hoje: ${esc(parados.join(", "))}.</td></tr>` : "");
  const dn = r.dona || {}; const dpg = Object.entries(dn.pg || {}).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([p, n]) => `${p} ${n}`).join(" · ");
  const donaL = [dn.pv ? dn.pv + (dn.pv === 1 ? " página vista" : " páginas vistas") + (dpg ? " (" + dpg + ")" : "") : "", dn.prov ? dn.prov + (dn.prov === 1 ? " foto no provador" : " fotos no provador") : "", dn.match ? "testes no Match" : "", ...(dn.outros || []).map(([k, v]) => ({ tarot: "tarô", mapa: "mapa astral", provador: "provador aberto", saco: "peças ao saco", conselho: "conselhos" }[k] || k) + ": " + v)].filter(Boolean);
  const donaH = donaL.length ? `<p style="font-size:13px;margin-top:16px;padding:10px 12px;background:#F4EFE8;color:#6F625C"><b>A sua atividade (não entra nos números acima)</b><br>${donaL.map(esc).join("<br>")}</p>` : "";
  const html = `<table style="width:100%;border-collapse:collapse;font-size:15px">${tab}</table>` + donaH + closH + sacoH + lkH + insH + (top ? `<p style="font-size:13px;color:#6F625C">Páginas mais vistas: ${esc(top)}</p>` : "") +
    `<p style="font-size:12px;color:#8a7d76">Visitantes e cliques contam todas as pessoas, aceitem ou não os cookies (contagem anónima, sem dados pessoais).</p>`;
  const txt = GR.map(([t, ls]) => { const rows = ls.filter(l => l in VAL && (SEMPRE.includes(l) || !zero(VAL[l]))); return rows.length ? t.toUpperCase() + "\n" + rows.map(l => (ROT[l] || l) + ": " + VAL[l]).join("\n") : ""; }).filter(Boolean).join("\n\n") + (parados.length ? "\n\nSem movimento hoje: " + parados.join(", ") + "." : "") + (donaL.length ? "\n\nA sua atividade (não entra nos números): " + donaL.join(" · ") : "") + "\n\nQuem abriu closet hoje:\n" + (cn.length ? cn.join("\n") : "Ninguém.") + (cpz.length ? "\n\nPeças publicadas nos closets hoje:\n" + cpz.join("\n") : "") + (top ? "\nPáginas mais vistas: " + top : "") + (qr.length ? "\n\nFolhetos, quem apontou a câmara ao QR code:\n" + qr.join("\n") : "") + (lk.length ? "\n\nPágina de links do Instagram, onde clicaram:\n" + lk.join("\n") : "") + (mt.length ? "\n\nBendito Match, as mais amadas hoje:\n" + mt.join("\n") : "") + (sp.length ? "\n\nO que puseram no saco hoje:\n" + sp.join("\n") : "") + (fp.length ? "\n\nFavoritas de hoje:\n" + fp.join("\n") : "") + (ins.length ? "\n\nInscrições de hoje:\n" + ins.join("\n") : "");
  return { html, txt };
}
async function enviarResumo(env, dia, parcial) {
  const r = await resumoDia(env, dia), h = resumoHtml(r);
  const d = r.dia.split("-").reverse().join("/");
  const tit = parcial === "n" ? "Resumo completo de ontem (com a noite), " + d : parcial === "m" ? "Resumo da manhã (até às 12h), " + d : parcial === "t" ? "Resumo da tarde (até às 17h), " + d : "Resumo do dia " + d;
  await mail(env, "ola@benditocloset.pt", `${tit}: ${r.vis} visitantes · ${r.pagos} vendas`, moldura(esc(tit), h.html), tit + "\n\n" + h.txt);
  await env.LIMITS.put("resumo-ok:" + (parcial || "d") + ":" + r.dia, "1", { expirationTtl: 60 * 60 * 24 * 10 });
  return r;
}
function moldura(titulo, corpo) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#F7F3EC;padding:26px 12px;font-family:Helvetica,Arial,sans-serif;color:#1C1517;font-size:15px;line-height:1.55"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #1C1517"><tr><td style="padding:30px 26px"><div style="font-family:Georgia,'Times New Roman',serif;font-size:12px;letter-spacing:.34em;text-transform:uppercase;text-align:center">Bendito Closet</div><h1 style="font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:26px;line-height:1.25;margin:22px 0 16px;text-align:center">${titulo}</h1>${corpo}</td></tr></table><p style="font-size:11px;color:#6F625C;margin:14px 0 0;letter-spacing:.08em">benditocloset.pt</p></td></tr></table></body></html>`;
}
const botao = (href, txt) => `<p style="text-align:center;margin:22px 0"><a href="${esc(href)}" style="display:inline-block;border:1px solid #1C1517;padding:13px 24px;color:#1C1517;text-decoration:none;font-size:12px;letter-spacing:.16em;text-transform:uppercase">${esc(txt)}</a></p>`;
const eurTxt = v => Number(v || 0).toFixed(2).replace(".", ",") + " €";
const ETXT = {
  pt: { a: r => "Encomenda " + r.ref + " confirmada · Bendito Closet", t: "Obrigada pela sua compra", ola: n => "Olá" + (n ? " " + n.split(" ")[0] : "") + ",", p1: "A sua encomenda está confirmada. Assim que for enviada, recebe outro e-mail com o código de seguimento (tracking number), que também pode seguir na app Shop.",
    enc: "Encomenda", pec: "Peças", env: "Envio", tot: "Total pago", rec: "Ver o recibo do pagamento", ver: "Ver, cancelar ou devolver",
    canT: "Cancelar", can: "Enquanto a encomenda não for enviada, pode cancelá-la no botão acima. O reembolso é automático.",
    devT: "Devolver", dev: ["Tem 14 dias depois de receber para pedir a devolução, no botão acima.", "Use a etiqueta de devolução: está no link abaixo e também vai impressa dentro da caixa.", "Entregue a encomenda nos CTT ou na Correos Express. Os portes da devolução são pagos por si, no balcão.", "Quando a peça chegar, fazemos o reembolso. A peça tem de voltar no mesmo estado."], recusa: "Se a encomenda for recusada ou não for levantada, o reembolso é feito sem os portes.",
    etq: "Etiqueta de devolução", conta: "Crie a sua conta com este e-mail para ver todas as suas encomendas e comprar mais depressa:", contaB: "A minha conta" },
  en: { a: r => "Order " + r.ref + " confirmed · Bendito Closet", t: "Thank you for your order", ola: n => "Hello" + (n ? " " + n.split(" ")[0] : "") + ",", p1: "Your order is confirmed. As soon as it ships, you'll get another email with the tracking number, which you can also follow in the Shop app.",
    enc: "Order", pec: "Items", env: "Shipping", tot: "Total paid", rec: "View your payment receipt", ver: "View, cancel or return",
    canT: "Cancel", can: "Until your order ships, you can cancel it with the button above. The refund is automatic.",
    devT: "Return", dev: ["You have 14 days after delivery to request a return, with the button above.", "Use the return label: it's at the link below and a printed copy also goes inside the box.", "Drop the parcel at CTT or Correos Express. Return shipping is paid by you at the counter.", "When the piece arrives, we refund you. It must come back in the same condition."], recusa: "If the order is refused or not collected, the refund is made without the shipping cost.",
    etq: "Return label", conta: "Create your account with this email to see all your orders and check out faster:", contaB: "My account" }
};
function emailCompra(r, links, lang) {
  const t = ETXT[lang] || ETXT.pt;
  const linha = (k, v) => `<tr><td style="padding:7px 0;border-bottom:1px solid #E2D8CC;color:#6F625C;font-size:13px;width:36%;vertical-align:top">${esc(k)}</td><td style="padding:7px 0;border-bottom:1px solid #E2D8CC;vertical-align:top">${esc(v)}</td></tr>`;
  const html = moldura(esc(t.t), `<p>${esc(t.ola(r.nome))}</p><p>${esc(t.p1)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0">${linha(t.enc, r.ref)}${linha(t.pec, r.pecas)}${linha(t.env, r.envio)}${linha(t.tot, eurTxt(r.total))}</table>
${r.recibo ? `<p style="text-align:center"><a href="${esc(r.recibo)}" style="color:#1C1517">${esc(t.rec)}</a></p>` : ""}
${botao(links.encomenda, t.ver)}
<p style="font-family:Georgia,serif;font-size:19px;margin:24px 0 6px">${esc(t.canT)}</p><p>${esc(t.can)}</p>
<p style="font-family:Georgia,serif;font-size:19px;margin:24px 0 6px">${esc(t.devT)}</p><ol style="padding-left:20px;margin:0">${t.dev.map(x => `<li style="margin:0 0 6px">${esc(x)}</li>`).join("")}</ol><p style="font-size:14px;color:#6F625C;margin-top:10px">${esc(t.recusa)}</p>
${botao(links.devolucao, t.etq)}
<p style="border-top:1px solid #E2D8CC;padding-top:16px;font-size:14px;color:#6F625C">${esc(t.conta)} <a href="https://benditocloset.pt/conta/" style="color:#1C1517">${esc(t.contaB)}</a></p>`);
  const texto = [t.ola(r.nome), "", t.p1, "", t.enc + ": " + r.ref, t.pec + ": " + r.pecas, t.env + ": " + r.envio, t.tot + ": " + eurTxt(r.total), r.recibo ? t.rec + ": " + r.recibo : "", "", t.ver + ": " + links.encomenda, "", t.canT + ": " + t.can, "", t.devT + ":", ...t.dev.map((x, i) => (i + 1) + ") " + x), t.recusa, "", t.etq + ": " + links.devolucao, "", t.conta + " https://benditocloset.pt/conta/"].join("\n");
  return { assunto: t.a(r), html, texto };
}
function emailEnviada(r, est, link, etq) {
  const html = moldura("A sua encomenda foi enviada", `<p>Olá${r.nome ? " " + esc(r.nome.split(" ")[0]) : ""},</p><p>A encomenda <b>${esc(r.ref)}</b> já está a caminho (${esc(r.pecas)}).</p>
<p style="text-align:center;margin:20px 0 4px;color:#6F625C;font-size:12px;letter-spacing:.2em;text-transform:uppercase">${esc(est.transp)} · Tracking number</p><p style="text-align:center;font-family:Georgia,serif;font-size:24px;margin:0">${esc(est.track)}</p>
${botao(link, "Seguir a encomenda")}
<p>Também pode seguir a encomenda na app Shop (shop.app): toque em adicionar encomenda e cole o código, ou ligue o seu e-mail à app.</p>
<p style="border-top:1px solid #E2D8CC;padding-top:16px;font-size:14px;color:#6F625C">Se quiser devolver: peça a devolução em <a href="https://benditocloset.pt/encomenda/?s=${esc(r.id)}" style="color:#1C1517">A minha encomenda</a> até 14 dias depois de receber, use a <a href="${esc(etq)}" style="color:#1C1517">etiqueta de devolução</a> (também vai impressa dentro da caixa) e entregue nos CTT ou na Correos Express. Os portes da devolução são pagos por si.</p>`);
  const texto = `A encomenda ${r.ref} foi enviada.\nTransportadora: ${est.transp}\nTracking number: ${est.track}\nSeguir: ${link}\nTambém pode seguir na app Shop (shop.app).\n\nDevolver: https://benditocloset.pt/encomenda/?s=${r.id}\nEtiqueta de devolução: ${etq}\nOs portes da devolução são pagos pela cliente.`;
  return { assunto: "A sua encomenda Bendito Closet foi enviada · tracking number " + est.track, html, texto };
}

// Cliente na Stripe com a morada da conta: o pagamento abre com nome, telemóvel e morada preenchidos.
// Precisa de "Customers: escrita" na chave restrita; sem isso, o pagamento abre só com o e-mail preenchido.
async function clienteStripe(env, email, paises) {
  try {
    const p = JSON.parse((await env.LIMITS.get("cli:" + email)) || "{}");
    const prm = { email };
    if (p.nome) prm.name = p.nome;
    if (p.tel) prm.phone = p.tel;
    const pais = /^[A-Z]{2}$/.test(p.pais || "") ? p.pais : (/portugal/i.test(p.pais || "") ? "PT" : "");
    if (p.nome && p.l1 && p.cp && p.cidade && pais && paises.includes(pais)) {
      prm["shipping[name]"] = p.nome; if (p.tel) prm["shipping[phone]"] = p.tel;
      prm["shipping[address][line1]"] = p.l1; if (p.l2) prm["shipping[address][line2]"] = p.l2;
      prm["shipping[address][postal_code]"] = p.cp; prm["shipping[address][city]"] = p.cidade; prm["shipping[address][country]"] = pais;
    }
    if (p.cus) { await stp(env, "customers/" + p.cus, "POST", prm); return p.cus; }
    const c = await stp(env, "customers", "POST", { ...prm, "metadata[origem]": "conta benditocloset.pt" });
    p.cus = c.id; await env.LIMITS.put("cli:" + email, JSON.stringify(p));
    return c.id;
  } catch (e) { return ""; }
}
// ===== Conta de cliente: entrar com um link enviado por e-mail (sem palavra-passe) =====
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
const emailOk = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) && e.length < 200;
// Dona do site: link privado com o token OU sessão da conta ola@benditocloset.pt (entrar em /conta)
async function eDona(req, env) {
  if (env.OWNER_TOKEN && req.headers.get("X-Bendito-Dono") === env.OWNER_TOKEN) return true;
  const s = req.headers.get("X-Bendito-Sessao") || "";
  return !!s && (await quem(env, s)) === "ola@benditocloset.pt";
}
// 22/12/2026: sessões assinadas (HMAC). A sessão nova funciona logo, sem esperar que o armazenamento a mostre de volta.
// As sessões antigas (64 letras) continuam a funcionar como antes.
async function sessHmac(env, txt) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode("sess|" + String(env.OWNER_TOKEN || env.RESEND_KEY || "bc")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(txt)))].slice(0, 20).map(x => x.toString(16).padStart(2, "0")).join("");
}
async function novaSessao(env, email) {
  const body = "e." + btoa(email).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") + "." + (Math.floor(Date.now() / 1000) + 90 * 86400);
  return body + "." + await sessHmac(env, body);
}
const SESS_RX = /^(e\.([A-Za-z0-9_-]{3,300})\.(\d{9,11}))\.([a-f0-9]{40})$/;
async function quem(env, s) {
  s = String(s || "");
  const m = s.match(SESS_RX);
  if (m) {
    if (+m[3] < Date.now() / 1000 || m[4] !== await sessHmac(env, m[1])) return "";
    if (await env.LIMITS.get("sessx:" + m[4])) return "";   // saiu da conta
    let em = ""; try { em = atob(m[2].replace(/-/g, "+").replace(/_/g, "/")); } catch (e) {}
    return emailOk(em) ? em : "";
  }
  return /^[a-f0-9]{64}$/.test(s) ? ((await env.LIMITS.get("sess:" + s)) || "") : "";
}
const LTXT = {
  pt: { c: "O seu código", a: "Entrar na sua conta · Bendito Closet", t: "Entrar na sua conta", p: "Escreva o código no site, ou toque no botão para entrar. Vale durante 30 minutos.", b: "Entrar", n: "Se não foi a Mari que pediu este e-mail, pode ignorá-lo." },
  en: { c: "Your code", a: "Sign in to your account · Bendito Closet", t: "Sign in to your account", p: "Type the code on the website, or tap the button to sign in. Valid for 30 minutes.", b: "Sign in", n: "If you didn't request this email, you can ignore it." },
  es: { c: "Tu código", a: "Entrar en tu cuenta · Bendito Closet", t: "Entrar en tu cuenta", p: "Escribe el código en la web o pulsa el botón para entrar. Vale 30 minutos.", b: "Entrar", n: "Si no has pedido este correo, puedes ignorarlo." },
  fr: { c: "Votre code", a: "Connexion à votre compte · Bendito Closet", t: "Connexion à votre compte", p: "Saisissez le code sur le site, ou touchez le bouton pour vous connecter. Valable 30 minutes.", b: "Me connecter", n: "Si vous n'avez pas demandé cet e-mail, ignorez-le." },
  de: { c: "Ihr Code", a: "Anmeldung bei deinem Konto · Bendito Closet", t: "Bei deinem Konto anmelden", p: "Geben Sie den Code auf der Website ein oder tippen Sie auf den Button. 30 Minuten gültig.", b: "Anmelden", n: "Wenn du diese E-Mail nicht angefordert hast, kannst du sie ignorieren." },
  it: { c: "Il tuo codice", a: "Accedi al tuo account · Bendito Closet", t: "Accedi al tuo account", p: "Scrivi il codice sul sito o tocca il pulsante per accedere. Vale 30 minuti.", b: "Accedi", n: "Se non hai richiesto questa e-mail, puoi ignorarla." }
};
LTXT.pt.n = "Se não pediu este e-mail, pode ignorá-lo.";
const BTXT = {
  pt: ["A sua conta Bendito Closet está criada", "Bem-vinda", "A partir de agora, sempre que entrar com este e-mail, vê todas as suas encomendas num só sítio, cancela ou pede devoluções sem procurar nada, e o pagamento já abre com os seus dados.", "Guarde a sua morada na conta para não ter de a escrever de novo.", "Ver a minha conta"],
  en: ["Your Bendito Closet account is ready", "Welcome", "From now on, whenever you sign in with this email, you'll see all your orders in one place, cancel or request returns without searching, and checkout opens with your details.", "Save your address in your account so you don't have to type it again.", "Go to my account"]
};
async function abrirSessao(env, email, lang) {
  const s = await novaSessao(env, email);
  if (!(await env.LIMITS.get("cli:" + email))) {
    await env.LIMITS.put("cli:" + email, JSON.stringify({ criado: new Date().toISOString() }));
    try { await somar(env, "conta_nova"); await mail(env, "ola@benditocloset.pt", "Nova conta no site: " + email, moldura("Nova conta no site", `<p>Acabou de criar conta: <b>${esc(email)}</b></p><p>Língua: ${esc(String(lang || "pt"))}</p>`), "Nova conta no site: " + email); } catch (e) {}
    const t = BTXT[lang === "pt" ? "pt" : "en"];
    await mail(env, email, t[0], moldura(esc(t[1]), `<p>${esc(t[2])}</p><p>${esc(t[3])}</p>${botao("https://benditocloset.pt/conta/", t[4])}`), t[1] + "\n\n" + t[2] + "\n" + t[3] + "\nhttps://benditocloset.pt/conta/");
    await oferecerObra(env, email, lang);
  }
  return s;
}
// 22/12/2026: códigos de entrada assinados (HMAC). O código deixa de depender de ser lido de volta do armazenamento
// (que estava a devolver «expirado» logo a seguir), mas continua válido só ~30 a 60 minutos e com limite de tentativas.
async function loginHmac(env, txt) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode("login|" + String(env.OWNER_TOKEN || env.RESEND_KEY || "bc")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(txt)));
}
const loginJanela = () => Math.floor(Date.now() / 1800e3);
async function loginCodigo(env, email, w) { const h = await loginHmac(env, "cod|" + email + "|" + w); return String(100000 + (((h[0] << 24) >>> 0) + (h[1] << 16) + (h[2] << 8) + h[3]) % 900000); }
async function loginTok(env, email, w) { const h = await loginHmac(env, "tok|" + email + "|" + w); const e = btoa(email).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); return "s" + w + "." + e + "." + [...h.slice(0, 16)].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function loginTentativa(env, email) { const k = "codn:" + email + ":" + loginJanela(); const n = +((await env.LIMITS.get(k)) || 0); if (n >= 8) return false; await env.LIMITS.put(k, String(n + 1), { expirationTtl: 3700 }); return true; }

async function contaCodigo(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = String(b.email || "").trim().toLowerCase(), c = String(b.codigo || "").replace(/\D/g, "");
  if (!emailOk(email) || c.length !== 6) return j({ error: "dados" }, 400);
  const raw = await env.LIMITS.get("cod:" + email);
  if (!raw) {
    // Sem registo guardado: confere o código assinado desta janela de 30 minutos e da anterior
    if (!(await loginTentativa(env, email))) return j({ error: "expirado" }, 410);
    const w = loginJanela();
    if (c === await loginCodigo(env, email, w) || c === await loginCodigo(env, email, w - 1)) return j({ sessao: await abrirSessao(env, email, b.lang), email });
    return j({ error: "codigo" }, 400);
  }
  const r = JSON.parse(raw);
  if (r.c !== c) {
    r.n++; if (r.n >= 5) { await env.LIMITS.delete("cod:" + email); return j({ error: "expirado" }, 410); }
    await env.LIMITS.put("cod:" + email, JSON.stringify(r), { expirationTtl: 1800 }); return j({ error: "codigo" }, 400);
  }
  await env.LIMITS.delete("cod:" + email); if (r.tok) await env.LIMITS.delete("login:" + r.tok);
  return j({ sessao: await abrirSessao(env, email, b.lang), email });
}
async function contaEntrar(req, env, j) {
  if (!env.RESEND_KEY) return j({ error: "sem_email" }, 503);
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = String(b.email || "").trim().toLowerCase(), lang = LTXT[b.lang] ? b.lang : "pt";
  if (!emailOk(email)) return j({ error: "dados" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10);
  for (const [k, max] of [[`lg:${day}:${ip}`, 10], [`lge:${day}:${email}`, 5]]) {
    const n = +((await env.LIMITS.get(k)) || 0); if (n >= max) return j({ error: "limite" }, 429);
    await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 });
  }
  const tok = await loginTok(env, email, loginJanela()); await env.LIMITS.put("login:" + tok, email, { expirationTtl: 1800 });
  const cod = await loginCodigo(env, email, loginJanela());
  await env.LIMITS.put("cod:" + email, JSON.stringify({ c: cod, n: 0, tok }), { expirationTtl: 1800 });
  const t = LTXT[lang], link = "https://benditocloset.pt/conta/?t=" + tok;
  const ok = await mail(env, email, t.a + " · " + cod, moldura(esc(t.t), `<p style="text-align:center;color:#6F625C;font-size:12px;letter-spacing:.2em;text-transform:uppercase;margin:0">${esc(t.c)}</p><p style="text-align:center;font-family:Georgia,serif;font-size:36px;letter-spacing:.18em;margin:6px 0 18px">${cod}</p><p style="text-align:center">${esc(t.p)}</p>${botao(link, t.b)}<p style="text-align:center;font-size:13px;color:#6F625C">${esc(t.n)}</p>`), t.t + "\n\n" + t.c + ": " + cod + "\n\n" + t.p + "\n" + link + "\n\n" + t.n);
  return ok ? j({ ok: true }) : j({ error: "envio" }, 502);
}
async function contaValidar(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const t = String(b.t || "");
  const ms = t.match(/^s(\d{1,9})\.([A-Za-z0-9_-]{3,200})\.([a-f0-9]{32})$/);
  if (ms) {
    // Link assinado: confere a assinatura e a janela de tempo, sem depender do armazenamento
    const w = +ms[1], now = loginJanela(); let em = ""; try { em = atob(ms[2].replace(/-/g, "+").replace(/_/g, "/")); } catch (e) {}
    if (!emailOk(em) || !(w === now || w === now - 1) || t !== await loginTok(env, em, w)) return j({ error: "expirado" }, 410);
    try { await env.LIMITS.delete("login:" + t); } catch (e) {}
    return j({ sessao: await abrirSessao(env, em, b.lang), email: em });
  }
  if (!/^[a-f0-9]{48}$/.test(t)) return j({ error: "dados" }, 400);
  const email = await env.LIMITS.get("login:" + t); if (!email) return j({ error: "expirado" }, 410);
  await env.LIMITS.delete("login:" + t); await env.LIMITS.delete("cod:" + email);
  return j({ sessao: await abrirSessao(env, email, b.lang), email });
}
async function contaEu(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const perfil = JSON.parse((await env.LIMITS.get("cli:" + email)) || "{}"), encomendas = [];
  if (env.STRIPE_KEY) try {
    const o = await stp(env, "checkout/sessions?limit=30&customer_details[email]=" + encodeURIComponent(email));
    for (const ses of (o.data || [])) {
      if (ses.payment_status !== "paid" || !(ses.metadata && ses.metadata.pecas) || Date.now() / 1000 - ses.created > 400 * 86400) continue;
      const r = await resumoEncomenda(env, ses); if (/^Empr[eé]stimo/i.test(r.pecas)) continue;
      r.tok = await hmac(env, "enc:" + r.id); delete r.pi; delete r.last4; encomendas.push(r);
    }
  } catch (e) {}
  return j({ email, perfil, encomendas });
}
// Favoritos da cliente (lista de ids das peças), guardados na conta
async function contaFav(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const fav = [...new Set((Array.isArray(b.fav) ? b.fav : []).map(String).filter(x => /^[a-z0-9-]{2,60}$/.test(x)))].slice(0, 200);
  const p = JSON.parse((await env.LIMITS.get("cli:" + email)) || "{}"); p.fav = fav;
  await env.LIMITS.put("cli:" + email, JSON.stringify(p));
  return j({ ok: true, fav });
}
async function contaPerfil(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const p = JSON.parse((await env.LIMITS.get("cli:" + email)) || "{}"), d = b.perfil || {};
  for (const k of ["nome", "tel", "l1", "l2", "cp", "cidade"]) p[k] = String(d[k] || "").trim().slice(0, 120);
  p.pais = /^[A-Za-z]{2}$/.test(String(d.pais || "")) ? String(d.pais).toUpperCase() : "PT";
  p.novidades = !!d.novidades; p.atualizado = new Date().toISOString();
  await env.LIMITS.put("cli:" + email, JSON.stringify(p));
  return j({ ok: true, perfil: p });
}
async function contaSair(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const s = String(b.sessao || ""); if (/^[a-f0-9]{64}$/.test(s)) await env.LIMITS.delete("sess:" + s);
  const ms = s.match(SESS_RX); if (ms) await env.LIMITS.put("sessx:" + ms[4], "1", { expirationTtl: 91 * 86400 });
  return j({ ok: true });
}
// Página de gestão da Marianna (link privado com o token de dona)
async function gestao(req, env, url) {
  // Entra com o link de dona (?t=) ou com a conta do site da loja (ola@benditocloset.pt, ?s= sessão)
  const t = url.searchParams.get("t") || "", sTok = url.searchParams.get("s") || "";
  const dona = (env.OWNER_TOKEN && t === env.OWNER_TOKEN) || (sTok && (await quem(env, sTok)) === "ola@benditocloset.pt");
  if (!dona) return new Response("Sem acesso. Entre em benditocloset.pt/conta com o e-mail ola@benditocloset.pt e toque em «Gestão da loja».", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  let msg = "", avisoCliente = null, continue_ = true, cpVolta = false;
  const q = env.OWNER_TOKEN && t === env.OWNER_TOKEN ? "t=" + encodeURIComponent(t) : "s=" + encodeURIComponent(sTok);
  const provaId = url.searchParams.get("prova") || "";
  if (/^c-[a-z0-9-]{3,60}$/.test(provaId)) { const { value: bin, metadata: md } = await env.LIMITS.getWithMetadata("cpprova:" + provaId, "arrayBuffer"); if (!bin) return new Response("Sem prova.", { status: 404 }); return new Response(bin, { headers: { "Content-Type": (md && md.t) || "application/octet-stream", "Cache-Control": "private, no-store" } }); }
  if (req.method === "POST") {
    const f = await req.formData(), id = String(f.get("id") || ""), acao = String(f.get("acao") || "");
    if (acao.startsWith("cp_") || acao.startsWith("cpb_")) { msg = await closetGestaoAcao(env, f); cpVolta = true; }
    if (acao === "morada") { await env.LIMITS.put("cfg:morada", String(f.get("morada") || "").trim().slice(0, 400)); msg = "Morada guardada (devoluções e Verificação Bendito)."; }
    // Reserva em curso (alguém abriu o pagamento e ainda não pagou): fechar o pagamento e soltar a peça já
    if (acao === "soltar" && /^cs_(live|test)_[A-Za-z0-9]{20,}$/.test(id)) {
      try { await stp(env, "checkout/sessions/" + id + "/expire", "POST"); } catch (e) {}
      const m = await pcsLer(env); let x = 0;
      for (const pid of Object.keys(m)) if (m[pid].s === id && !m[pid].v) { delete m[pid]; x++; }
      await pcsGravar(env, m); await limparCacheEstado();
      msg = x ? "Reserva tirada: a peça voltou a estar disponível no site." : "Esta reserva já tinha terminado.";
    }
    if (acao === "colab_sai" || acao === "colab_volta") {
      const pid = String(f.get("peca") || ""), l = await colabLer(env);
      if (/^[a-z0-9-]{2,60}$/.test(pid)) {
        const n = acao === "colab_sai" ? [...new Set([...l, pid])] : l.filter(x => x !== pid);
        await env.LIMITS.put("colab", JSON.stringify(n)); await limparCacheEstado();
        msg = acao === "colab_sai" ? "Peça marcada como «Em collab»: deixa de se poder comprar." : "Peça de volta à venda no site.";
      }
    }
    // Cauções de empréstimo (retidas no cartão): libertar (peças voltaram bem) ou cobrar um valor (dano ou peça não devolvida)
    if (/^pi_[A-Za-z0-9]{10,}$/.test(id) && (acao === "libertar" || acao === "cobrar" || acao === "recusar")) {
      try {
        const pi = await stp(env, "payment_intents/" + id + "?expand[]=latest_charge");
        if (pi.status !== "requires_capture") msg = "Esta caução já não está retida (estado: " + pi.status + ").";
        else {
          const email = pi.receipt_email || (pi.latest_charge && pi.latest_charge.billing_details && pi.latest_charge.billing_details.email) || "";
          const ped = (pi.metadata && pi.metadata.pedido) || "";
          if (acao === "recusar") {
            // Pedido recusado: liberta a caução sem cobrar nada e avisa a pessoa com simpatia
            await stp(env, "payment_intents/" + id + "/cancel", "POST", { cancellation_reason: "requested_by_customer" });
            await limparCacheEstado();
            msg = "Pedido recusado: a caução de " + (pi.amount / 100).toFixed(2) + " € foi libertada e a pessoa recebeu um e-mail.";
            if (env.RESEND_KEY && email) await mail(env, email, "O seu pedido de empréstimo " + ped,
              moldura("Desta vez não foi possível", `<p>Obrigada pelo seu pedido de empréstimo ${esc(ped)} e pelo interesse no Bendito Closet.</p><p>Desta vez não conseguimos aceitar o pedido, por isso libertámos a caução de <b>${(pi.amount / 100).toFixed(2).replace(".", ",")} €</b>: nada foi cobrado e o valor volta a ficar disponível no seu cartão. Alguns bancos levam uns dias a atualizar.</p><p>Fica o convite para uma próxima produção. Pode escrever-nos quando quiser.</p>`),
              "Desta vez não conseguimos aceitar o pedido " + ped + ". A caução foi libertada e nada foi cobrado.");
          } else if (acao === "libertar") {
            await stp(env, "payment_intents/" + id + "/cancel", "POST", { cancellation_reason: "requested_by_customer" });
            await limparCacheEstado();
            msg = "Caução libertada: " + (pi.amount / 100).toFixed(2) + " €. O valor volta ao limite do cartão (o banco pode levar alguns dias a mostrar).";
            if (env.RESEND_KEY && email) await mail(env, email, "Caução libertada · empréstimo " + ped,
              moldura("Caução libertada", `<p>As peças do empréstimo ${esc(ped)} voltaram em bom estado. Obrigada!</p><p>Libertámos a caução de <b>${(pi.amount / 100).toFixed(2).replace(".", ",")} €</b>: nada foi cobrado e o valor volta a ficar disponível no seu cartão. Alguns bancos levam uns dias a atualizar.</p>`),
              "Caução de " + (pi.amount / 100).toFixed(2) + " € libertada. Nada foi cobrado.");
          } else {
            const v = Math.round(Math.min(Math.max(+String(f.get("valor") || "0").replace(",", ".") || 0, 0), pi.amount / 100) * 100);
            if (!(v > 0)) msg = "Escreva o valor a cobrar.";
            else {
              await stp(env, "payment_intents/" + id + "/capture", "POST", { amount_to_capture: String(v), "metadata[cobrado_motivo]": String(f.get("motivo") || "").slice(0, 400) });
              if (v >= pi.amount && pi.metadata && pi.metadata.ids) { const m = await pcsLer(env); for (const pid of String(pi.metadata.ids).split(",").filter(Boolean)) m[pid] = { s: pi.id, v: 1 }; await pcsGravar(env, m); }
              await limparCacheEstado();
              msg = "Cobrados " + (v / 100).toFixed(2) + " € da caução" + (v >= pi.amount ? " (valor total: as peças ficam como vendidas no site)" : "") + (v < pi.amount ? "; o resto (" + ((pi.amount - v) / 100).toFixed(2) + " €) foi libertado." : ".");
            }
          }
        }
      } catch (e) { msg = "Erro: " + String(e.message || e); }
    }
    if (/^cs_(live|test)_[A-Za-z0-9]{20,}$/.test(id) && acao !== "soltar") {
      const est = JSON.parse((await env.LIMITS.get("enc:" + id)) || "{}");
      try {
        if (acao === "enviada") {
          est.enviada = new Date().toISOString(); est.track = String(f.get("track") || "").trim().slice(0, 60); est.transp = String(f.get("transp") || "CTT").slice(0, 30);
          msg = "Marcada como enviada." + (est.track ? " A cliente recebe o código de seguimento por e-mail." : "");
          if (est.track) {
            const ses = await stp(env, "checkout/sessions/" + id), r = await resumoEncomenda(env, ses);
            const link = est.transp === "CTT" ? "https://www.ctt.pt/feapl_2/app/open/objectSearch/objectSearch.jspx?objects=" + encodeURIComponent(est.track) : "https://www.correosexpress.pt";
            const tokE = await hmac(env, "enc:" + r.id);
            if (env.RESEND_KEY && r.email) {
              const m = emailEnviada(r, est, link, W + "/etiqueta?id=" + encodeURIComponent(r.id) + "&tok=" + tokE);
              if (await mail(env, r.email, m.assunto, m.html, m.texto)) { msg += " E-mail enviado a " + r.email + "."; continue_ = false; }
            }
            if (continue_) avisoCliente = { _subject: "A sua encomenda Bendito Closet foi enviada · tracking number " + est.track, _template: "table", _captcha: "false", _cc: r.email,
              "Olá": r.nome || "", "Encomenda": r.ref, "Peças": r.pecas, "Transportadora": est.transp, "Tracking number (código de seguimento)": est.track,
              "Track your package (seguir a encomenda)": link, "App Shop": "Pode seguir a encomenda na app Shop (shop.app): cole o código em Adicionar encomenda, ou ligue o seu Gmail à app.",
              "Cancelar ou devolver": "https://benditocloset.pt/encomenda/?s=" + r.id,
              "Etiqueta de devolução (guarde-a; só precisa se quiser devolver)": "https://bendito-provador-ia.nn45hn9bvr.workers.dev/etiqueta?id=" + encodeURIComponent(r.id) + "&tok=" + await hmac(env, "enc:" + r.id) };
          }
        }
        if (acao === "nao_enviada") { delete est.enviada; msg = "Desmarcada."; }
        if ((acao === "problema_ok" || acao === "problema_nao") && est.problema) {
          const ses = await stp(env, "checkout/sessions/" + id), r = await resumoEncomenda(env, ses), nota = String(f.get("nota") || "").trim().slice(0, 600);
          if (acao === "problema_ok") {
            if (r.reembolso !== "total") await stp(env, "refunds", "POST", { payment_intent: r.pi, reason: "requested_by_customer", "metadata[motivo]": "problema com a entrega: " + (TIPOS_PROB[est.problema.tipo] || "") });
            est.problema.estado = "reembolsado"; est.reembolso = "total"; msg = "Reembolso feito: " + r.total.toFixed(2) + " €. A cliente recebe um e-mail.";
          } else { est.problema.estado = "recusado"; msg = "Pedido marcado como não reembolsado. A cliente recebe um e-mail com a sua mensagem."; }
          est.problema.resposta = nota; est.problema.fechado = new Date().toISOString();
          if (env.RESEND_KEY && r.email) await mail(env, r.email, (acao === "problema_ok" ? "Reembolso feito" : "Resposta ao seu pedido") + " · encomenda " + r.ref,
            moldura(acao === "problema_ok" ? "Reembolso feito" : "Resposta ao seu pedido", acao === "problema_ok"
              ? `<p>Fizemos o reembolso de <b>${r.total.toFixed(2).replace(".", ",")} €</b> da encomenda ${esc(r.ref)}. Aparece no extrato em 5 a 10 dias úteis. Pedimos desculpa pelo incómodo.</p>${nota ? `<p>${esc(nota)}</p>` : ""}`
              : `<p>Verificámos o pedido sobre a encomenda ${esc(r.ref)}.</p><p>${esc(nota || "Segundo a transportadora, a encomenda foi entregue na morada indicada. Se precisar de ajuda, responda a este e-mail.")}</p>`),
            acao === "problema_ok" ? "Reembolso de " + r.total.toFixed(2) + " € feito." : (nota || "Segundo a transportadora, a encomenda foi entregue."));
        }
        if (acao === "recusada") {
          const ses = await stp(env, "checkout/sessions/" + id), r = await resumoEncomenda(env, ses);
          const desc = Math.min(Math.max(+String(f.get("desconto") || "0").replace(",", ".") || 0, 0), r.total);
          const valor = Math.round((r.total - desc) * 100);
          if (r.reembolso !== "total" && valor > 0) await stp(env, "refunds", "POST", { payment_intent: r.pi, amount: String(valor), reason: "requested_by_customer", "metadata[motivo]": "devolvida pela transportadora (não entregue)", "metadata[portes_descontados_eur]": desc.toFixed(2) });
          est.devolucao = "recusada"; est.reembolso = "total"; est.descontado = desc;
          await pcLibertar(env, ses); await limparCacheEstado();
          msg = "Reembolso feito: " + (valor / 100).toFixed(2) + " € (descontados " + desc.toFixed(2) + " € de portes).";
        }
        if (acao === "cancelar_loja") {
          // Cancelar e reembolsar pela Gestão (antes do envio, ou quando a Marianna decide)
          const ses = await stp(env, "checkout/sessions/" + id), r = await resumoEncomenda(env, ses);
          if (r.reembolso !== "total") await stp(env, "refunds", "POST", { payment_intent: r.pi, reason: "requested_by_customer", "metadata[motivo]": "cancelada pela loja na Gestão" });
          est.reembolso = "total"; est.cancelada = new Date().toISOString();
          await pcLibertar(env, ses);
          const falhou = []; let msgExtra = "";
          for (const cid of String((ses.metadata && ses.metadata.pecas) || "").split(",").filter(x => /^c-/.test(x))) { try { const p = await cpLer(env, cid); if (p && p.st === "vendida" && p.venda && p.venda.ses === id) {
            // 23/12/2026: se a vendedora já não tem a peça (avisou ou não enviou), a peça sai da loja e conta como cancelamento dela
            const culpa = !!(p.semPeca || p.lemb2); falhou.push(p);
            p.st = culpa ? "retirada" : "aprovada"; delete p.venda; delete p.semPeca; delete p.lemb1; delete p.lemb2;
            if (culpa) p.cancelVend = (p.cancelVend || []).concat([{ ses: id, ref: r.ref, data: new Date().toISOString(), v4: (parseInt(String((p.contrato || {}).v || "")) || 0) >= 4 }]);
            await cpGravar(env, p);
            if (culpa) { try { const vv = await vendLer(env, p.email); if (vv) { vv.cancelamentos = (vv.cancelamentos || 0) + 1; await env.LIMITS.put("vend:" + p.email, JSON.stringify(vv)); msgExtra += ` ${vv.nome || p.email}: ${vv.cancelamentos}.º cancelamento por não ter a peça.`; } } catch (e) {} }
            await mail(env, p.email, "Venda cancelada: não envie a peça · Bendito Closet", moldura("Venda cancelada", `<p>Olá, ${esc(nomeBonito(p.donaNome))}!</p><p>A compra de <b>${esc(p.marca)} – ${esc(p.nome)}</b> foi cancelada antes do envio. <b>Não envie a peça.</b> ${culpa ? "A peça saiu do seu closet. Lembre-se: quando vender uma peça noutro lado, retire-a logo da loja em benditocloset.pt/vender." : "Ela já voltou a estar à venda no seu closet."}</p>`), `A compra de ${p.marca} – ${p.nome} foi cancelada. Não envie a peça.`); } } catch (e) {} }
          await limparCacheEstado();
          const desc = falhou.some(p => p.st === "retirada");
          if (r.email && desc) { let sug = ""; try { sug = await sugestoesHtml(env, falhou[0]); } catch (e) {}
            await mail(env, r.email, "Pedimos desculpa: a sua encomenda foi cancelada · " + r.ref, moldura("Pedimos desculpa", `<p>Olá!</p><p>Pedimos muita desculpa: a peça que escolheu (<b>${esc(falhou.map(p => p.marca + " – " + p.nome).join(", "))}</b>) era de um closet de uma vendedora e, afinal, já não estava disponível.</p><p>Cancelámos a encomenda ${esc(r.ref)} e fizemos o reembolso total de <b>${r.total.toFixed(2).replace(".", ",")} €</b>. Aparece no extrato em 5 a 10 dias úteis.</p>${sug}<p>Obrigada pela compreensão,<br>Marianna, do Bendito Closet</p>`), `Pedimos desculpa: a peça da encomenda ${r.ref} já não estava disponível. Cancelámos e reembolsámos ${r.total.toFixed(2)} €. Veja outras peças em benditocloset.pt.`); }
          else if (r.email) await mail(env, r.email, "Encomenda cancelada e reembolsada · " + r.ref, moldura("Encomenda cancelada", `<p>A encomenda ${esc(r.ref)} foi cancelada e fizemos o reembolso de <b>${r.total.toFixed(2).replace(".", ",")} €</b>. Aparece no extrato em 5 a 10 dias úteis.</p>`), "Encomenda " + r.ref + " cancelada. Reembolso de " + r.total.toFixed(2) + " €.");
          msg = "Cancelada e reembolsada: " + r.total.toFixed(2) + " €." + msgExtra;
        }
        if (acao === "recebida") {
          const ses = await stp(env, "checkout/sessions/" + id), r = await resumoEncomenda(env, ses);
          if (r.reembolso !== "total") await stp(env, "refunds", "POST", { payment_intent: r.pi, reason: "requested_by_customer", "metadata[motivo]": "devolução recebida" });
          est.devolucao = "recebida"; est.reembolso = "total"; msg = "Reembolso feito: " + r.total.toFixed(2) + " €. A peça voltou a ficar disponível no site.";
          // Closets: a peça volta à venda e o Bendito paga à vendedora os portes que ela pagou no envio
          for (const p of await cpDaEncomenda(env, ses)) { try { if (p.st !== "vendida" || !p.venda || p.venda.ses !== id) continue;
            const portesV = p.envio ? (p.venda.portes != null && portesPorPeca(ses.metadata) ? p.venda.portes : (p.venda.portes || r.portes || 0)) : 0;
            p.st = "aprovada"; p.devolucoes = (p.devolucoes || []).concat([{ ses: id, ref: r.ref, data: new Date().toISOString(), portes: portesV, pago: null }]); delete p.venda; await cpGravar(env, p);
            await mail(env, p.email, "Devolução concluída · Bendito Closet", moldura("Devolução concluída", `<p>Olá, ${esc(nomeBonito(p.donaNome))}!</p><p>A devolução de <b>${esc(p.marca)} – ${esc(p.nome)}</b> está concluída e a peça voltou a estar à venda no seu closet. Se preferir, pode retirá-la em benditocloset.pt/vender.</p>${portesV ? `<p>Para não perder dinheiro, vamos transferir para o seu IBAN <b>${eur2(portesV)}</b>, o valor dos portes que pagou no envio.</p>` : ""}`), `A devolução de ${p.marca} – ${p.nome} está concluída e a peça voltou a estar à venda.${portesV ? " Vamos transferir " + eur2(portesV) + " dos portes." : ""}`); msg += " A peça do closet voltou à venda" + (portesV ? " e há " + eur2(portesV) + " de portes a pagar à vendedora (ver Abra o seu closet)." : "."); } catch (e) {} }
          await pcLibertar(env, ses); await limparCacheEstado();
        }
        await env.LIMITS.put("enc:" + id, JSON.stringify(est));
      } catch (e) { msg = "Erro: " + String(e.message || e); }
    }
  }
  let colabH = "";
  try {
    const P = await pecasDoSite(env), l = await colabLer(env);
    const fmc = (a, pid, lab) => `<form method="post"><input type="hidden" name="acao" value="${a}"><input type="hidden" name="peca" value="${esc(pid)}"><button>${lab}</button></form>`;
    colabH = l.map(pid => `<div class="o"><b>${esc(P[pid] ? P[pid].marca + " " + P[pid].nome : pid)}</b> · em collab<div class="a">${fmc("colab_volta", pid, "Voltou → pôr à venda")}</div></div>`).join("") || "<p>Nenhuma peça em collab.</p>";
    const opts = Object.entries(P).filter(([pid, p]) => p.status !== "vendido" && !l.includes(pid)).map(([pid, p]) => `<option value="${esc(pid)}">${esc(p.marca + " " + p.nome)}</option>`).join("");
    colabH += `<form method="post" style="margin-top:8px"><input type="hidden" name="acao" value="colab_sai"><select name="peca" style="padding:8px;border:1px solid #1C1517;max-width:100%">${opts}</select> <button>Marcar «Em collab»</button></form>`;
  } catch (e) { colabH = "<p>Erro: " + esc(e.message || e) + "</p>"; }
  let resH = "";
  try {
    const m = await pcsLer(env), P = await pecasDoSite(env), por = {};
    for (const [pid, r] of Object.entries(m)) if (!r.v && r.ate > Date.now()) (por[r.s] = por[r.s] || { e: r.e, ate: r.ate, ids: [] }).ids.push(pid);
    resH = Object.entries(por).map(([sid, r]) => `<div class="o"><b>${esc(r.ids.map(pid => P[pid] ? P[pid].marca + " " + P[pid].nome : pid).join(", "))}</b><br><small>${esc(r.e || "")} · reservada até às ${new Date(r.ate).toLocaleTimeString("pt-PT", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit" })}</small><div class="a"><form method="post"><input type="hidden" name="id" value="${esc(sid)}"><input type="hidden" name="acao" value="soltar"><button>Tirar do reservado</button></form></div></div>`).join("");
  } catch (e) {}
  let cau = "";
  try {
    const o = await stp(env, "payment_intents?limit=40");
    for (const pi of (o.data || [])) {
      if (pi.status !== "requires_capture") continue;
      const ped = (pi.metadata && pi.metadata.pedido) || "", dias = Math.max(0, 7 - Math.floor((Date.now() / 1000 - pi.created) / 86400));
      const fm = (a, inner) => `<form method="post"><input type="hidden" name="id" value="${esc(pi.id)}"><input type="hidden" name="acao" value="${a}">${inner}</form>`;
      cau += `<div class="o"><b>${esc(ped || pi.id)}</b> · ${(pi.amount / 100).toFixed(2)} € retidos · ${new Date(pi.created * 1000).toLocaleDateString("pt-PT", { timeZone: "Europe/Lisbon" })}<br>${esc((pi.metadata && pi.metadata.pecas) || pi.description || "")}<br><small>${esc((pi.metadata && pi.metadata.datas) || "")} · liberta-se sozinha em ${dias} dia${dias === 1 ? "" : "s"}</small><div class="a">${fm("libertar", `<button>Peças voltaram bem → libertar ${(pi.amount / 100).toFixed(2)} €</button>`)}${fm("recusar", `<button>Recusar pedido (não cobra nada)</button>`)}${fm("cobrar", `Cobrar <input name="valor" inputmode="decimal" placeholder="0,00" style="width:70px;padding:8px;border:1px solid #1C1517"> € <input name="motivo" placeholder="Motivo (ex.: mancha no punho)" style="padding:8px;border:1px solid #1C1517;width:200px"> <button>Cobrar e libertar o resto</button>`)}</div></div>`;
    }
  } catch (e) { cau = "<p>Erro ao ler as cauções: " + esc(e.message || e) + "</p>"; }
  let rows = "";
  try {
    const o = await stp(env, "checkout/sessions?limit=40&expand[]=data.payment_intent.latest_charge");
    for (const ses of (o.data || [])) {
      if (ses.payment_status !== "paid" || !(ses.metadata && ses.metadata.pecas) || Date.now() / 1000 - ses.created > 60 * 86400) continue;
      const r = await resumoEncomenda(env, ses);
      if (/^Empr[eé]stimo/i.test(r.pecas)) continue;
      if (r.reembolso !== "total") { const m = await pcsLer(env); if (idsDe(ses).some(pid => !(m[pid] && m[pid].v))) await pcVendidas(env, ses); }
      const estG = JSON.parse((await env.LIMITS.get("enc:" + r.id)) || "{}"), pb = estG.problema;
      const st = r.reembolso === "total" ? "Reembolsada" : pb && pb.estado === "pedido" ? "⚠ Problema com a entrega: " + (TIPOS_PROB[pb.tipo] || "") : r.devolucao === "pedida" ? "Devolução pedida" : r.enviada ? "Enviada" : "Por enviar";
      const pbInfo = pb ? `<div class="m" style="margin-top:8px">${esc(TIPOS_PROB[pb.tipo] || "")} · pedido em ${esc(String(pb.quando).slice(0, 10))}${pb.motivo ? "<br>“" + esc(pb.motivo) + "”" : ""}<br>Pedidos anteriores deste e-mail: <b>${pb.antes || 0}</b>${pb.estado !== "pedido" ? "<br>Resolvido: " + (pb.estado === "reembolsado" ? "reembolsado" : "não reembolsado") : ""}${estG.track ? `<br><a href="${esc(linkTrack(estG.transp, estG.track))}" target="_blank">Ver o seguimento (${esc(estG.track)})</a>` : ""}</div>` : "";
      const pbAcoes = pb && pb.estado === "pedido" && r.reembolso !== "total" ? `<form method="post"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="acao" value="problema_ok"><input name="nota" placeholder="Mensagem para a cliente (opcional)" style="padding:8px;border:1px solid #1C1517;width:220px"> <button>Reembolsar ${r.total.toFixed(2)} €</button></form><form method="post"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="acao" value="problema_nao"><input name="nota" placeholder="Porquê (ex.: entregue a 3/12, assinado)" style="padding:8px;border:1px solid #1C1517;width:220px"> <button>Não reembolsar</button></form>` : "";
      const bt = (a, l) => `<form method="post"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="acao" value="${a}"><button>${l}</button></form>`;
      const acoes = r.reembolso === "total" ? "" : (!r.enviada ? `<form method="post" onsubmit="return confirm('Cancelar a encomenda e devolver ${r.total.toFixed(2)} € à cliente?')"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="acao" value="cancelar_loja"><button>Cancelar e reembolsar ${r.total.toFixed(2)} €</button></form>` : "") + (r.devolucao === "pedida" ? bt("recebida", "Peça recebida → reembolsar " + r.total.toFixed(2) + " €") : "") + (r.enviada && r.devolucao !== "pedida" ? `<form method="post"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="acao" value="recusada">Devolvida pela transportadora · descontar portes <input name="desconto" value="${r.portes.toFixed(2)}" inputmode="decimal" style="width:70px;padding:8px;border:1px solid #1C1517"> € <button>Reembolsar o resto</button></form>` : "") + (r.enviada ? bt("nao_enviada", "Desmarcar enviada") : `<form method="post"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="acao" value="enviada"><select name="transp"><option>CTT</option><option>Correos Express</option></select> <input name="track" placeholder="Código de seguimento" style="padding:8px;border:1px solid #1C1517"> <button>Marcar como enviada</button></form>`);
      const etqUrl = "/etiqueta?id=" + encodeURIComponent(r.id) + "&tok=" + await hmac(env, "enc:" + r.id);
      rows += `<div class="o"><b>${esc(r.ref)}</b> · ${esc(r.data)} · ${r.total.toFixed(2)} €<br>${esc(r.pecas)}<br><small>${esc(r.nome)} · ${esc(r.email)} · ${esc(r.envio)}</small>${r.morada ? `<div style="background:#fff;border:1px solid #1C1517;padding:10px 12px;margin:8px 0;font-size:16px"><b>Enviar para:</b><br>${esc(r.morada)}${r.tel ? "<br>Telefone: " + esc(r.tel) : ""}</div>` : ""}<br><i>${st}</i>${est_motivo(r)} · <a href="${etqUrl}&tipo=envio" target="_blank">Etiqueta de envio</a> · <a href="${etqUrl}" target="_blank">Etiqueta de devolução</a>${pbInfo}<div class="a">${pbAcoes}${acoes}</div></div>`;
    }
  } catch (e) { rows = "<p>Erro ao ler a Stripe: " + esc(e.message || e) + "</p>"; }
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Encomendas · Bendito Closet</title><style>body{font:15px/1.5 system-ui,sans-serif;background:#FAF6F0;color:#1C1517;margin:0;padding:20px;max-width:720px;margin:auto}h1{font:400 30px Georgia,serif}.o{border-top:1px solid #ddd;padding:14px 0}.a{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}button{border:1px solid #1C1517;background:#fff;padding:8px 12px;font:inherit;cursor:pointer}.m{background:#fff;border:1px solid #1C1517;padding:10px}</style><h1>Encomendas</h1>${await (async () => { const c = await creditosFashn(env); return c == null ? "" : `<p style="background:#fff;border:1px solid #E7DED3;padding:10px 14px;margin:0 0 12px">Créditos do provador com IA: <b>${c}</b> · dá para cerca de ${Math.floor(c / 2)} fotos · comprar mais em app.fashn.ai/api → Top up</p>`; })()}<p style="display:flex;gap:8px;flex-wrap:wrap"><a href="/gestao/relatorio?${q}" style="border:1px solid #1C1517;background:#1C1517;color:#fff;padding:9px 14px;text-decoration:none">Relatório financeiro</a><a href="/gestao/dani?${q}" style="border:1px solid #96121F;background:#96121F;color:#fff;padding:9px 14px;text-decoration:none">E-mail do Closet da Dani</a><a href="#closets" style="border:1px solid #1C1517;background:#fff;color:#1C1517;padding:9px 14px;text-decoration:none">Abra o seu closet</a><a href="#match" style="border:1px solid #1C1517;background:#fff;color:#1C1517;padding:9px 14px;text-decoration:none">Bendito Match</a></p>${msg ? `<p class="m">${esc(msg)}</p>` : ""}${msg && cpVolta ? `<div id="cptoast" style="position:fixed;left:12px;right:12px;bottom:12px;z-index:50;background:#1C1517;color:#fff;padding:12px 14px;font-size:14px;box-shadow:0 4px 18px rgba(0,0,0,.25)" onclick="this.remove()">${esc(msg)}</div><script>setTimeout(()=>{const t=document.getElementById("cptoast");if(t)t.remove()},7000)</script>` : ""}${resH ? `<h2 style="font:400 22px Georgia,serif">Reservadas agora</h2>${resH}` : ""}<h2 style="font:400 22px Georgia,serif">Cauções de empréstimos</h2>${cau || "<p>Nenhuma caução retida.</p>"}<h2 id="closets" style="font:400 22px Georgia,serif">Abra o seu closet</h2>${await closetGestaoHtml(env, q).catch(e => "<p>Erro: " + esc(e.message || e) + "</p>")}<h2 id="match" style="font:400 22px Georgia,serif">Bendito Match: o que agrada mais</h2>${await matchGestaoHtml(env).catch(e => "<p>Erro: " + esc(e.message || e) + "</p>")}<h2 style="font:400 22px Georgia,serif">Bendita Galeria: obras que chamam a atenção</h2>${await galeriaGestaoHtml(env).catch(e => "<p>Erro: " + esc(e.message || e) + "</p>")}<h2 style="font:400 22px Georgia,serif">Peças em collab</h2>${colabH}<h2 style="font:400 22px Georgia,serif">Vendas</h2>${avisoCliente ? `<script>fetch("https://formsubmit.co/ajax/ola@benditocloset.pt",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:${JSON.stringify(JSON.stringify(avisoCliente)).replace(/</g, "\\u003c")}}).catch(()=>{})</script>` : ""}<details><summary>Morada da loja (etiquetas de devolução e Verificação Bendito)</summary><form method="post"><input type="hidden" name="acao" value="morada"><textarea name="morada" rows="5" style="width:100%;font:inherit">${esc(await env.LIMITS.get("cfg:morada") || "")}</textarea><button>Guardar morada</button></form></details><p>Últimos 60 dias. Marque "enviada" quando enviar: a partir daí a cliente já não consegue cancelar sozinha, só pedir devolução.</p>${rows || "<p>Sem encomendas.</p>"}`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
function est_motivo(r) { return ""; }

// Contrato assinado: guarda os dados e a assinatura (KV) e mostra-os numa página com o texto do contrato desse dia.
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
async function guardarContrato(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const code = String(b.code || ""), sig = String(b.assinatura || ""), dados = b.dados && typeof b.dados === "object" ? b.dados : null;
  if (!/^BC-[A-Z0-9]{4}$/.test(code) || !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(sig) || sig.length > 400000 || !dados || JSON.stringify(dados).length > 20000) return j({ error: "dados" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10), k = `ctr:${day}:${ip}`, n = +((await env.LIMITS.get(k)) || 0);
  if (n >= 20) return j({ error: "limite" }, 429);
  await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 });
  let texto = "";
  try { const h = await (await fetch("https://benditocloset.pt/emprestimo/?v=" + Date.now())).text(); const a = h.indexOf('<h2 id="contrato"'), z = h.indexOf('<div id="signed"'); if (a > 0 && z > a) texto = h.slice(a, z).replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son\w+="[^"]*"/gi, ""); } catch (e) {}
  const id = code + "-" + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  await env.LIMITS.put("contrato:" + id, JSON.stringify({ code, dados, sig, texto, ip, quando: new Date().toISOString() }));
  const url = "https://bendito-provador-ia.nn45hn9bvr.workers.dev/contrato/" + id;
  // E-mails (antes iam pelo FormSubmit, que às vezes não respondia): à Bendito e cópia a quem assinou
  const cli = String(dados["E-mail"] || "").trim(), ok1 = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cli);
  const tab = Object.entries(dados).filter(([k]) => k !== "Dispositivo").map(([k, v]) => `<tr><td style="padding:4px 10px 4px 0;color:#6F625C;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join("");
  const txt = Object.entries(dados).filter(([k]) => k !== "Dispositivo").map(([k, v]) => k + ": " + v).join("\n");
  const mail1 = await mail(env, "ola@benditocloset.pt", "Contrato de empréstimo assinado " + code + " · caução " + (dados["Caução"] || ""),
    moldura("Contrato de empréstimo assinado " + esc(code), `<table style="border-collapse:collapse;font-size:14px">${tab}</table>${botao(url, "Ver o contrato assinado")}`), txt + "\n\nContrato: " + url, ok1 ? cli : undefined);
  if (ok1) await mail(env, cli, "Cópia do seu contrato de empréstimo " + code + " · Bendito Closet",
    moldura("O seu contrato de empréstimo " + esc(code), `<p>Obrigada! Aqui fica a cópia do contrato que assinou no site. Pode abri-lo, imprimi-lo ou guardá-lo em PDF.</p>${botao(url, "Ver o contrato assinado")}<table style="border-collapse:collapse;font-size:14px;margin-top:14px">${tab}</table>`),
    "Cópia do seu contrato de empréstimo " + code + "\n" + url + "\n\n" + txt);
  return j({ url, mail: mail1 });
}
async function verContrato(id, env) {
  const raw = await env.LIMITS.get("contrato:" + id);
  if (!raw) return new Response("Contrato não encontrado.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const c = JSON.parse(raw);
  const linhas = Object.entries(c.dados).filter(([k]) => !k.startsWith("_") && k !== "email" && k !== "Dispositivo").map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
  const html = `<!DOCTYPE html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Contrato assinado ${esc(c.code)} · Bendito Closet</title><style>body{margin:0;background:#F8F5F0;color:#1C1517;font:15px/1.6 system-ui,-apple-system,sans-serif}main{max-width:760px;margin:0 auto;padding:28px 20px 60px}h1{font-family:Georgia,serif;font-weight:400;font-size:28px;margin:0 0 4px}table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e6ddd3;border-radius:12px;margin:16px 0}th,td{text-align:left;vertical-align:top;padding:7px 10px;border-bottom:1px solid #f0e9e1;font-size:14px}th{width:36%;color:#6b5f62;font-weight:600}.sig{background:#fff;border:1px solid #e6ddd3;border-radius:12px;padding:12px;margin:12px 0}.sig img{max-width:100%;height:auto}.muted{color:#6b5f62;font-size:13px}button{border:1px solid #d9cfc4;background:#fff;border-radius:999px;padding:8px 14px;font:inherit;cursor:pointer}@media print{button{display:none}}</style></head><body><main>
<div class="muted">BENDITO CLOSET</div><h1>Contrato de empréstimo assinado · ${esc(c.code)}</h1>
<p class="muted">Assinado no site benditocloset.pt em ${esc(new Date(c.quando).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon" }))} (hora de Lisboa).</p>
<button onclick="print()">Guardar em PDF / imprimir</button>
<table>${linhas}</table>
<div class="sig"><div class="muted">Assinatura do Utilizador</div><img src="${c.sig}" alt="Assinatura"></div>
${c.texto || '<p><a href="https://benditocloset.pt/emprestimo/#contrato">Texto do contrato</a></p>'}
</main></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'", "X-Robots-Tag": "noindex" } });
}

// Assistente "Tenho uma dúvida": responde com a IA da Cloudflare (Workers AI) só com os factos do site.
// Se não souber, responde [WHATSAPP] e o site passa a conversa para o WhatsApp da Marianna.
const LINGUAS = { pt: "português de Portugal", en: "English", es: "español", fr: "français", de: "Deutsch", it: "italiano" };
async function faqTexto() {
  try {
    const t = await (await fetch("https://benditocloset.pt/faq.js?w=" + Math.floor(Date.now() / 600000), { cf: { cacheTtl: 600 } })).text();
    const a = t.indexOf("pt: {"), b = t.indexOf("en: {");
    const blk = a >= 0 && b > a ? t.slice(a, b) : "";
    return [...blk.matchAll(/\['((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'\]/g)].map(m => "P: " + m[1] + "\nR: " + m[2].replace(/<br>/g, "\n").replace(/<[^>]+>/g, "").replace(/\\'/g, "'")).join("\n\n");
  } catch (e) { return ""; }
}
// ===== Formulário de perguntas das lojas online: chega ao e-mail ola@ =====
async function lojaPedido(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const c = b && typeof b.campos === "object" && b.campos ? b.campos : {};
  const linhas = Object.entries(c).slice(0, 30).map(([k, v]) => [String(k).slice(0, 60), String(v || "").slice(0, 1500)]).filter(([, v]) => v.trim());
  if (!linhas.length) return j({ error: "vazio" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10), k = `lped:${day}:${ip}`, n = +((await env.LIMITS.get(k)) || 0);
  if (n >= 8) return j({ error: "limite" }, 429);
  await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 });
  const em = String(c["E-mail"] || "").trim(), emOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) ? em : "";
  const loja = String(c["Loja"] || c["Nome"] || "nova cliente").slice(0, 80);
  const origem = String(b.origem || "").slice(0, 80);
  const tabela = linhas.map(([k, v]) => `<tr><td style="padding:7px 10px 7px 0;color:#6F625C;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:7px 0;vertical-align:top"><b>${esc(v).replace(/\n/g, "<br>")}</b></td></tr>`).join("");
  const html = moldura("Respostas do formulário", `<p>${origem ? "Página: " + esc(origem) + "<br>" : ""}Recebido em ${new Date().toLocaleString("pt-PT", { timeZone: "Europe/Lisbon" })}</p><table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-top:1px solid #E9DFD3;font-size:14.5px">${tabela}</table>${emOk ? "<p style=\"margin-top:18px\">Carregue em Responder para escrever diretamente à pessoa.</p>" : ""}`);
  const texto = linhas.map(([k, v]) => k + ": " + v).join("\n");
  const ok = await mail(env, "ola@benditocloset.pt", "Respostas do formulário (lojas): " + loja, html, texto, emOk || undefined);
  return ok ? j({ ok: true }) : j({ error: "email" }, 502);
}
/* Tarô: a Madame Bendita responde à pergunta concreta, a partir das 3 cartas tiradas no site. */
async function tarotLeitura(req, env, j) {
  if (!env.AI) return j({ error: "ia" }, 503);
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const cut = (v, n) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
  const q = cut(b.q, 200); if (q.length < 3) return j({ error: "pergunta" }, 400);
  const LG = { ...LINGUAS, br: "português do Brasil" }, lang = LG[b.lang] ? b.lang : "pt";
  const cartas = (Array.isArray(b.cartas) ? b.cartas : []).slice(0, 3).map(c => ({ n: cut(c.n, 40), k: cut(c.k, 40), m: cut(c.m, 300), pos: cut(c.pos, 40) }));
  if (cartas.length !== 3 || cartas.some(c => !c.n)) return j({ error: "cartas" }, 400);
  const pecas = (Array.isArray(b.pecas) ? b.pecas : []).slice(0, 3).map(p => cut(p.marca, 30) + " – " + cut(p.nome, 80)).filter(x => x.length > 4);
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10), k = `tar:${day}:${ip}`, n = +((await env.LIMITS.get(k)) || 0);
  if (n >= 30) return j({ error: "limite" }, 429);
  try { await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 }); } catch (e) {}
  const trat = lang === "br" ? 'Trata a pessoa por "você".' : lang === "pt" ? 'Trata a pessoa por "você"/"si", à maneira de Portugal.' : "";
  const sistema = `És a Madame Bendita, a taróloga do Bendito Closet, uma loja de moda em segunda mão criada por uma brasileira em Portugal. Escreves SEMPRE em ${LG[lang]}. ${trat}
Recebes a pergunta da pessoa e as 3 cartas que ela tirou (1: o momento; 2: o que pede atenção; 3: o conselho). Respondes DIRETAMENTE à pergunta concreta, como uma taróloga experiente, e explicas a resposta com a combinação das cartas.
Devolve APENAS um objeto JSON válido, sem mais texto, com estas chaves:
"veredito": a resposta direta à pergunta, no máximo 14 palavras, que REPETE o assunto da pergunta para não haver dúvida sobre o que quer dizer (ex.: "Sim, ela está com inveja de você." / "Sim, a sua entrevista correu bem." / "Não, o dinheiro não vai faltar: há uma saída a caminho." / "O amor chega, mas ainda leva algum tempo."). Nunca respondas só "sim", "não", "ainda não" ou "está perto" soltos. Atenção às perguntas feitas pelo medo ("vou ficar sem…?", "vou perder…?", "vai correr mal?"): um "sim" nelas confirma o medo e um "não" afasta-o; escolhe com cuidado. O veredito tem de dizer o MESMO que a leitura: se a leitura fala de esperança, saída ou melhoria, o veredito não pode anunciar o pior. Se a pergunta não for de sim ou não, uma frase que responda ao que foi perguntado.
"leitura": 2 a 3 frases que explicam essa resposta pela combinação das cartas, citando cada carta pelo nome e ligando-a à situação concreta da pergunta (a amiga, a entrevista, o amor, etc.).
"conselho": 2 a 3 frases com um conselho carinhoso e prático para essa situação e uma simpatia simples e inofensiva da tradição popular brasileira, adequada ao tema (ex.: uma oração, banho de sal grosso, acender uma vela branca, um raminho de arruda, escrever o desejo num papel). Lembra que a força está na própria pessoa: acreditar em si, não dar poder ao que é negativo, afastar-se com serenidade do que não faz bem e ser feliz.
"look": 1 a 2 frases que ligam a energia das cartas às peças sugeridas e ao simbolismo das cores, como amuletos (vermelho: sorte, amor e proteção; azul: esperança e calma; dourado e brilho: prosperidade; rosa: amor-próprio; preto: proteção; branco: paz; verde: renovação). Usa só estas peças: ${pecas.length ? pecas.join("; ") : "(nenhuma; fala só das cores)"}. Escreve o nome da peça de forma simples.
Regras: tom caloroso, confiante e elegante, sem emojis. Não inventes factos sobre a pessoa e não presumas se é homem ou mulher: escreve de forma neutra (ex.: "a sua força", nunca "o ajudem" ou "a ajudem"). Nunca prevês morte, doença ou gravidez e nunca dás certezas sobre saúde, dinheiro, investimentos ou questões legais: aí falas só da energia das cartas e recomendas um profissional. Em jogos e lotaria, diz que é sorte pura e que se jogue só por diversão. Nunca incentives vingança, feitiços contra alguém nem nada que faça mal a outra pessoa.`;
  const user = `Pergunta: «${q}»\nCartas:\n${cartas.map((c, i) => `${i + 1}. ${c.pos || ""} – ${c.n} (${c.k}): ${c.m}`).join("\n")}`;
  let out = null;
  try {
    const r = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages: [{ role: "system", content: sistema }, { role: "user", content: user }], max_tokens: 520, temperature: 0.4 });
    const t = typeof r?.response === "string" ? r.response : JSON.stringify(r?.response || "");
    const m = t.match(/\{[\s\S]*\}/); if (m) out = JSON.parse(m[0]);
  } catch (e) { out = null; }
  const ok = o => o && ["veredito", "leitura", "conselho", "look"].every(x => typeof o[x] === "string" && o[x].trim().length > 2);
  if (!ok(out)) return j({ error: "ia" }, 502);
  const limp = (v, n) => String(v).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").replace(/\s+/g, " ").trim().slice(0, n);
  return j({ veredito: limp(out.veredito, 120), leitura: limp(out.leitura, 600), conselho: limp(out.conselho, 600), look: limp(out.look, 400) });
}
async function ajuda(req, env, j) {
  if (!env.AI) return j({ resposta: "[WHATSAPP]" });
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const q = String(b.q || "").trim().slice(0, 600), lang = LINGUAS[b.lang] ? b.lang : "pt", pid = String(b.peca || "");
  const hist = Array.isArray(b.hist) ? b.hist.slice(-6).map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 600) })) : [];
  if (q.length < 2) return j({ error: "pergunta" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10), k = `aju:${day}:${ip}`, n = +((await env.LIMITS.get(k)) || 0);
  if (n >= 40) return j({ resposta: "[WHATSAPP]" });
  await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 });
  const [P, faq] = await Promise.all([pecasDoSite(env), faqTexto()]);
  const p = P[pid];
  const peca = p ? `PEÇA EM QUESTÃO: ${p.marca} – ${p.nome}. Descrição: ${p.detalhe || "(sem mais detalhes)"}. Preço: ${p.preco} €. Categoria: ${p.cat}. Estado: ${p.status === "vendido" ? "VENDIDA (já não está disponível)" : "disponível"}.` : "";
  const sistema = `És o assistente da loja online Bendito Closet (benditocloset.pt), um brechó de moda de marca em segunda mão em Portugal, da Marianna Werneck. Respondes SEMPRE em ${LINGUAS[lang]}, de forma curta (no máximo 3 frases), simpática e direta, a tratar a cliente por "você".
Usa APENAS os factos abaixo. Nunca inventes medidas, tamanhos, estados, prazos, preços, descontos ou políticas que não estejam escritos aqui. Não prometas nada em nome da Marianna.
Se a resposta não estiver claramente nos factos, ou se a cliente pedir medidas, mais fotos, negociar o preço, reservar, saber o estado de uma encomenda, fazer uma reclamação, devolução ou reembolso, ou falar com uma pessoa, responde exatamente e só: [WHATSAPP]
${peca}
FACTOS DA LOJA:
- Compra no site: botão «Comprar» na peça ou «Pagar o saco»; a cliente escolhe o envio e paga na Stripe (cartão, MB WAY, Multibanco, Apple Pay, Google Pay ou Klarna).
- Portes (roupa e acessórios / sapatos, malas e casacos): Portugal continental entrega em casa com seguimento 2-3 dias úteis 9 €/11 €; Portugal continental Correos Express 24h 10 €/12 €; Açores e Madeira CTT 9 €/12 €; Europa DHL ou Correos Express 18 €/24 €.
- Cada peça é única. Se tem «Comprar» está disponível.
- Empréstimo de peças para editoriais e produções: até 7 dias, pedido e contrato no site em benditocloset.pt/emprestimo, caução igual ao valor das peças só retida no cartão (não cobrada), portes de ida e volta grátis.
${faq}`;
  const messages = [{ role: "system", content: sistema }, ...hist, { role: "user", content: q }];
  let resposta = "";
  try { const r = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages, max_tokens: 220, temperature: 0.2 }); resposta = String((r && r.response) || "").trim(); } catch (e) { resposta = ""; }
  if (!resposta || /\[WHATSAPP\]/i.test(resposta)) resposta = "[WHATSAPP]";
  return j({ resposta });
}
/* Avaliação de cliente enviada no site: guarda e manda por e-mail à Marianna para aprovar. Não publica nada sozinha. */
async function avaliacao(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const cut = (v, n) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
  const estrelas = Math.max(1, Math.min(5, parseInt(b.estrelas, 10) || 0)), nome = cut(b.nome, 30), cidade = cut(b.cidade, 40), peca = cut(b.peca, 60), texto = String(b.texto || "").trim().slice(0, 600);
  if (!parseInt(b.estrelas, 10) || !nome || !cidade || texto.length < 2 || b.ok !== true) return j({ error: "dados" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10), k = `rvl:${day}:${ip}`, n = +((await env.LIMITS.get(k)) || 0);
  if (n >= 5) return j({ error: "limite" }, 429);
  try { await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 }); } catch (e) {}
  const id = Date.now().toString(36);
  try { await env.LIMITS.put(`rev:${id}`, JSON.stringify({ estrelas, nome, cidade, peca, texto, quando: new Date().toISOString() }), { expirationTtl: 31536000 }); } catch (e) {}
  const corpo = `<p>Chegou uma avaliação nova pelo site. Ainda não está publicada.</p><p style="font-size:22px;color:#9E1420">${"★".repeat(estrelas)}${"☆".repeat(5 - estrelas)}</p><p><b>${esc(nome)}</b> · ${esc(cidade)}${peca ? " · comprou: " + esc(peca) : ""}</p><blockquote style="margin:0;padding:10px 14px;border-left:3px solid #9E1420;background:#F8F5F0">${esc(texto).replace(/\n/g, "<br>")}</blockquote><p>A cliente autorizou a publicação com o primeiro nome e a cidade. Diga ao Claude se quer publicar.</p>`;
  try { await mail(env, "ola@benditocloset.pt", `Avaliação nova: ${nome} (${estrelas}★)`, moldura("Avaliação nova", corpo), `${nome} · ${cidade} · ${estrelas} estrelas\n${peca}\n${texto}`); } catch (e) { return j({ error: "envio" }, 500); }
  return j({ ok: true });
}
/* Rede de segurança do KV: se a Cloudflare recusar uma escrita (ex.: limite diário de escritas do plano grátis),
   o site continua a funcionar — sobretudo o pagamento. As contagens do relatório podem falhar, a venda não. */
let KV_CHEIO = 0;
function envSeguro(env) {
  const kv = env.LIMITS;
  const seg = { get: (...a) => kv.get(...a), list: (...a) => kv.list(...a), getWithMetadata: (...a) => kv.getWithMetadata(...a),
    delete: async (...a) => { try { return await kv.delete(...a); } catch (e) {} },
    put: async (...a) => { if (KV_CHEIO && Date.now() - KV_CHEIO < 600000 && /^(st:|buy:|insc-ip:)/.test(String(a[0]))) return; try { return await kv.put(...a); } catch (e) { KV_CHEIO = Date.now(); } } };
  return new Proxy(env, { get: (t, k) => k === "LIMITS" ? seg : t[k] });
}
// ===== Relatório financeiro e sugestão semanal (pedido da Marianna, 11/12/2026) =====
/* Acesso de dona: devolve a parte do link que dá acesso ("t=…" ou "s=…"), ou "" se não tiver acesso. */
async function donaDe(env, url) {
  const t = url.searchParams.get("t") || "", s = url.searchParams.get("s") || "";
  if (env.OWNER_TOKEN && t === env.OWNER_TOKEN) return "t=" + encodeURIComponent(t);
  if (s && (await quem(env, s)) === "ola@benditocloset.pt") return "s=" + encodeURIComponent(s);
  return "";
}
const semAcesso = () => new Response("Sem acesso. Entre em benditocloset.pt/conta com o e-mail ola@benditocloset.pt e toque em «Gestão da loja».", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
/* Lista da Stripe com todas as páginas (até 5 × 100) */
async function stpTodos(env, path) {
  let out = [], depois = "";
  for (let i = 0; i < 5; i++) {
    const o = await stp(env, path + (depois ? "&starting_after=" + depois : ""));
    out = out.concat(o.data || []);
    if (!o.has_more || !(o.data || []).length) break;
    depois = o.data[o.data.length - 1].id;
  }
  return out;
}
const MESES_PT = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const eur2 = v => (Math.round((v || 0) * 100) / 100).toFixed(2).replace(".", ",") + " €";
const PAGINA_CSS = `body{font:15px/1.5 system-ui,sans-serif;background:#FAF6F0;color:#1C1517;margin:0;padding:20px;max-width:760px;margin:auto}h1{font:400 30px Georgia,serif;margin:6px 0}h2{font:400 22px Georgia,serif;margin:28px 0 8px}a{color:#1C1517}.m{background:#fff;border:1px solid #1C1517;padding:10px}button,.bt{border:1px solid #1C1517;background:#fff;padding:8px 12px;font:inherit;cursor:pointer;color:#1C1517;text-decoration:none;display:inline-block}.bt.p{background:#1C1517;color:#fff}.k{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}.k div{background:#fff;border:1px solid #E6DCCF;padding:12px}.k small{display:block;color:#6F625C;font-size:12px;text-transform:uppercase;letter-spacing:.08em}.k b{font:400 22px Georgia,serif}.k .r{border-color:#1C1517}table{width:100%;border-collapse:collapse;font-size:13.5px;background:#fff}td,th{padding:7px 6px;border-bottom:1px solid #EFE7DD;text-align:left;vertical-align:top}th{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#6F625C}td.n,th.n{text-align:right;white-space:nowrap}.nav{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:8px 0 14px}.s{color:#6F625C;font-size:13px}input,select{font:inherit;padding:8px;border:1px solid #1C1517;background:#fff}.wrap{overflow-x:auto}`;

/* ---------- Relatório financeiro ---------- */
async function dadosRelatorio(env, mes) {
  const [a, m] = mes.split("-").map(Number);
  const ini = Math.floor(Date.UTC(a, m - 1, 1) / 1000) - 7200, fim = Math.floor(Date.UTC(a, m, 1) / 1000) + 7200;
  const noMes = ts => diaLx(new Date(ts * 1000)).slice(0, 7) === mes;
  const cr = `created[gte]=${ini}&created[lt]=${fim}`;
  const [sess, charges, payouts] = await Promise.all([
    stpTodos(env, `checkout/sessions?limit=100&${cr}`),
    stpTodos(env, `charges?limit=100&${cr}&expand[]=data.balance_transaction`),
    stpTodos(env, `payouts?limit=100&${cr}`).catch(() => [])
  ]);
  let saldo = null; try { saldo = await stp(env, "balance"); } catch (e) {}
  let P = {}; try { P = await pecasDoSite(env); } catch (e) {}
  const porPi = {}; for (const s of sess) { const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent && s.payment_intent.id; if (pi) porPi[pi] = s; }
  const consig = {};
  const linhas = [];
  for (const ch of charges) {
    if (!ch.paid || ch.status !== "succeeded" || !ch.captured || !noMes(ch.created)) continue;
    const s = porPi[ch.payment_intent] || null, md = Object.assign({}, ch.metadata || {}, (s && s.metadata) || {});
    let tipo = "Outro", desc = ch.description || "";
    if (md.tipo === "galeria") { tipo = "Galeria"; desc = desc || "Bendita Galeria"; }
    else if (md.pecas && /^Empr/i.test(desc + " " + md.pecas)) { tipo = "Caução cobrada"; }
    else if (md.pecas) {
      tipo = "Loja";
      const ids = String(md.pecas).split(",").filter(Boolean);
      const stripeDesc = desc.replace(/^Bendito Closet · /, "");
      desc = ids.length && ids.every(id => P[id]) ? ids.map(id => P[id].marca + " – " + P[id].nome).join("; ") : (stripeDesc || ids.join(", "));
    }
    else if (md.pedido) { tipo = "Caução cobrada"; desc = (md.pedido + " " + (md.pecas || "")).trim(); }
    else if (s && s.payment_link) { tipo = "Link de pagamento"; }
    const bt = typeof ch.balance_transaction === "object" ? ch.balance_transaction : null;
    const bruto = (ch.amount_captured || ch.amount) / 100, reemb = (ch.amount_refunded || 0) / 100;
    const taxa = bt ? bt.fee / 100 : 0, liquidoStripe = bt ? bt.net / 100 : bruto;
    const portes = s && s.total_details ? (s.total_details.amount_shipping || 0) / 100 : 0;
    const desconto = s && s.total_details ? (s.total_details.amount_discount || 0) / 100 : 0;
    // Consignação: parte da dona de cada peça (percentagem guardada na gestão), só se a venda não foi reembolsada por inteiro
    let donas = 0;
    if (tipo === "Loja" && reemb < bruto) {
      const ids = String(md.pecas).split(",").filter(Boolean);
      let portesDona = false;
      for (const id of ids) {
        // Abra o seu closet: a vendedora recebe a peça menos 18% e também os portes que a cliente pagou
        if (/^c-/.test(id)) { const cp = await cpLer(env, id); if (cp && cp.venda && cp.venda.ses === (s && s.id)) { const ppm = portesPorPeca(md); donas += (cp.venda.parte || 0) + (ppm ? (ppm[id] || 0) : (!portesDona ? portes : 0)); portesDona = true; continue; } }
        const pc = P[id]; if (!pc || !pc.closet) continue;
        if (!(pc.closet in consig)) { try { consig[pc.closet] = JSON.parse((await env.LIMITS.get("consigna:" + pc.closet)) || "null"); } catch (e) { consig[pc.closet] = null; } }
        const d = consig[pc.closet]; if (d && d.pct) donas += Math.round(pc.preco * d.pct) / 100;
      }
    }
    linhas.push({ data: diaLx(new Date(ch.created * 1000)), tipo, ref: s ? s.id.slice(-8).toUpperCase() : ch.id.slice(-8).toUpperCase(),
      cliente: (s && s.customer_details && s.customer_details.name) || (ch.billing_details && ch.billing_details.name) || "",
      email: (s && s.customer_details && s.customer_details.email) || ch.receipt_email || (ch.billing_details && ch.billing_details.email) || "",
      desc, bruto, portes, desconto, reemb, taxa, liquido: Math.round((liquidoStripe - reemb) * 100) / 100, donas });
  }
  linhas.sort((x, y) => x.data < y.data ? -1 : 1);
  let manual = []; try { manual = JSON.parse((await env.LIMITS.get("fin:" + mes)) || "[]"); } catch (e) {}
  const soma = (arr, k) => Math.round(arr.reduce((t, x) => t + (+x[k] || 0), 0) * 100) / 100;
  const vendas = linhas.filter(x => x.tipo !== "Caução cobrada");
  const mv = manual.filter(x => x.tipo === "venda"), md2 = manual.filter(x => x.tipo === "despesa");
  const tot = {
    nVendas: vendas.filter(x => x.reemb < x.bruto).length + mv.length,
    bruto: soma(linhas, "bruto"), portes: soma(linhas, "portes"), desconto: soma(linhas, "desconto"), reemb: soma(linhas, "reemb"),
    taxa: soma(linhas, "taxa"), liquido: soma(linhas, "liquido"), donas: soma(linhas, "donas"),
    foraSite: soma(mv, "valor"), despesas: soma(md2, "valor"),
    transferido: Math.round(payouts.filter(p => p.status === "paid" && noMes(p.arrival_date || p.created)).reduce((t, p) => t + p.amount, 0)) / 100
  };
  tot.devPortes = 0; try { for (const p of await cpTodas(env)) for (const d of (p.devolucoes || [])) if (d.pago && diaLx(new Date(d.pago)).slice(0, 7) === mes) tot.devPortes += d.portes || 0; } catch (e) {}
  tot.devPortes = Math.round(tot.devPortes * 100) / 100;
  tot.resultado = Math.round((tot.liquido - tot.donas - tot.devPortes + tot.foraSite - tot.despesas) * 100) / 100;
  const sd = saldo ? { disp: (saldo.available || []).filter(x => x.currency === "eur").reduce((t, x) => t + x.amount, 0) / 100, pend: (saldo.pending || []).filter(x => x.currency === "eur").reduce((t, x) => t + x.amount, 0) / 100 } : null;
  return { mes, linhas, manual, tot, saldo: sd };
}
function csvRelatorio(r) {
  const n = v => (Math.round((+v || 0) * 100) / 100).toFixed(2).replace(".", ",");
  const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const L = [["Data", "Tipo", "Referência", "Cliente", "E-mail", "Descrição", "Pago pela cliente", "Portes", "Desconto", "Reembolsado", "Taxa Stripe", "Líquido", "Vai para a vendedora"].map(q).join(";")];
  for (const x of r.linhas) L.push([x.data, x.tipo, x.ref, x.cliente, x.email, x.desc, n(x.bruto), n(x.portes), n(x.desconto), n(x.reemb), n(x.taxa), n(x.liquido), n(x.donas)].map((v, i) => i >= 6 ? v : q(v)).join(";"));
  for (const x of r.manual) L.push([x.data, x.tipo === "venda" ? "Venda fora do site" : "Despesa", "", "", "", x.desc, x.tipo === "venda" ? n(x.valor) : "", "", "", "", "", x.tipo === "venda" ? n(x.valor) : "-" + n(x.valor), ""].map((v, i) => i >= 6 ? v : q(v)).join(";"));
  L.push("");
  const t = r.tot;
  for (const [k, v] of [["Vendas", t.nVendas], ["Pago pelas clientes (site)", n(t.bruto)], ["Reembolsos", n(t.reemb)], ["Taxas Stripe", n(t.taxa)], ["Líquido Stripe", n(t.liquido)], ["Vai para as vendedoras (closets e consignação)", n(t.donas)], ["Portes pagos a vendedoras (devoluções)", n(t.devPortes)], ["Vendas fora do site", n(t.foraSite)], ["Despesas", n(t.despesas)], ["Resultado do mês", n(t.resultado)], ["Transferido para o banco", n(t.transferido)]]) L.push(q(k) + ";" + v);
  return "﻿" + L.join("\r\n");
}
async function relatorio(req, env, url) {
  const q = await donaDe(env, url); if (!q) return semAcesso();
  const hoje = diaLx(), mes = /^\d{4}-\d{2}$/.test(url.searchParams.get("mes") || "") ? url.searchParams.get("mes") : hoje.slice(0, 7);
  let msg = "";
  if (req.method === "POST") {
    const f = await req.formData(), acao = String(f.get("acao") || "");
    let lst = []; try { lst = JSON.parse((await env.LIMITS.get("fin:" + mes)) || "[]"); } catch (e) {}
    if (acao === "fin_add") {
      const valor = Math.round(Math.abs(+String(f.get("valor") || "0").replace(",", ".") || 0) * 100) / 100, desc = String(f.get("desc") || "").trim().slice(0, 160);
      const data = /^\d{4}-\d{2}-\d{2}$/.test(String(f.get("data") || "")) ? String(f.get("data")) : hoje;
      const tipo = f.get("tipo") === "despesa" ? "despesa" : "venda";
      if (valor > 0 && desc) { lst.push({ id: rnd(6), tipo, data, desc, valor }); await env.LIMITS.put("fin:" + mes, JSON.stringify(lst)); msg = (tipo === "venda" ? "Venda" : "Despesa") + " juntada: " + desc + " · " + eur2(valor); }
      else msg = "Escreva a descrição e o valor.";
    }
    if (acao === "fin_del") { const id = String(f.get("id") || ""); const n = lst.filter(x => x.id !== id); await env.LIMITS.put("fin:" + mes, JSON.stringify(n)); msg = "Linha apagada."; }
  }
  let r;
  try { r = await dadosRelatorio(env, mes); } catch (e) { return new Response("Erro ao ler a Stripe: " + String(e.message || e), { status: 500, headers: { "Content-Type": "text/plain; charset=utf-8" } }); }
  if (url.searchParams.get("csv") === "1") return new Response(csvRelatorio(r), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="bendito-closet-${mes}.csv"` } });
  const [a, m] = mes.split("-").map(Number), ant = new Date(Date.UTC(a, m - 2, 1)).toISOString().slice(0, 7), seg = new Date(Date.UTC(a, m, 1)).toISOString().slice(0, 7);
  const base = "/gestao/relatorio?" + q, t = r.tot;
  const card = (rot, v, cls) => `<div class="${cls || ""}"><small>${esc(rot)}</small><b>${esc(v)}</b></div>`;
  const tab = r.linhas.length ? `<div class="wrap"><table><tr><th>Data</th><th>Venda</th><th class="n">Pago</th><th class="n">Taxa</th><th class="n">Líquido</th></tr>${r.linhas.map(x => `<tr><td>${esc(x.data.slice(8) + "/" + x.data.slice(5, 7))}</td><td><b>${esc(x.tipo)}</b> · ${esc(x.ref)}<br>${esc(x.desc)}<br><span class="s">${esc(x.cliente)}${x.portes ? " · portes " + eur2(x.portes) : ""}${x.desconto ? " · desconto " + eur2(x.desconto) : ""}${x.reemb ? " · <b>reembolsado " + eur2(x.reemb) + "</b>" : ""}${x.donas ? " · vai para a vendedora " + eur2(x.donas) + " · fica no Bendito " + eur2(Math.round((x.liquido - x.donas) * 100) / 100) : ""}</span></td><td class="n">${eur2(x.bruto)}</td><td class="n">${eur2(x.taxa)}</td><td class="n">${eur2(x.liquido)}</td></tr>`).join("")}</table></div>` : "<p>Sem pagamentos na Stripe neste mês.</p>";
  const man = r.manual.length ? `<div class="wrap"><table>${r.manual.map(x => `<tr><td>${esc(x.data.slice(8) + "/" + x.data.slice(5, 7))}</td><td>${x.tipo === "venda" ? "Venda fora do site" : "Despesa"}<br>${esc(x.desc)}</td><td class="n">${x.tipo === "venda" ? "" : "−"}${eur2(x.valor)}</td><td class="n"><form method="post"><input type="hidden" name="acao" value="fin_del"><input type="hidden" name="id" value="${esc(x.id)}"><button>Apagar</button></form></td></tr>`).join("")}</table></div>` : "<p class=\"s\">Nada juntado à mão neste mês.</p>";
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Relatório financeiro · Bendito Closet</title><style>${PAGINA_CSS}</style>
<p><a href="/gestao?${q}">← Gestão da loja</a></p>
<h1>Relatório financeiro</h1>
<div class="nav"><a class="bt" href="${base}&mes=${ant}">← ${esc(MESES_PT[+ant.slice(5) - 1])}</a><b style="font:400 20px Georgia,serif;align-self:center">${esc(MESES_PT[m - 1])} de ${a}</b>${seg <= hoje.slice(0, 7) ? `<a class="bt" href="${base}&mes=${seg}">${esc(MESES_PT[+seg.slice(5) - 1])} →</a>` : "<span></span>"}</div>
${msg ? `<p class="m">${esc(msg)}</p>` : ""}
<div class="k">${card("Vendas", String(t.nVendas))}${card("Pago pelas clientes", eur2(t.bruto))}${card("Reembolsos", eur2(t.reemb))}${card("Taxas da Stripe", eur2(t.taxa))}${card("Vai para as vendedoras", eur2(t.donas))}${t.devPortes ? card("Portes pagos a vendedoras (devoluções)", eur2(t.devPortes)) : ""}${card("Vendas fora do site", eur2(t.foraSite))}${card("Despesas", eur2(t.despesas))}${card("Resultado do mês", eur2(t.resultado), "r")}</div>
<p class="s">Resultado = o que fica no Bendito: o que a Stripe deixa depois das taxas e dos reembolsos − o que vai para as vendedoras dos closets (peça menos 18%, mais portes) − portes pagos a vendedoras nas devoluções + vendas fora do site − despesas. Portes cobrados no mês: ${eur2(t.portes)} · descontos dados: ${eur2(t.desconto)}.</p>
<div class="k">${card("Transferido para o banco no mês", eur2(t.transferido))}${r.saldo ? card("Na Stripe, disponível", eur2(r.saldo.disp)) + card("Na Stripe, a caminho", eur2(r.saldo.pend)) : ""}</div>
<p><a class="bt p" href="${base}&mes=${mes}&csv=1">Descarregar para a contabilidade (Excel)</a></p>
<h2>Vendas pagas no site</h2>${tab}
<h2>Vendas fora do site e despesas</h2>
<p class="s">Junte aqui o que não passou pela Stripe (MB WAY, dinheiro, transferência) e as despesas do mês (portes CTT, embalagens, anúncios).</p>
${man}
<form method="post" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><input type="hidden" name="acao" value="fin_add"><select name="tipo"><option value="venda">Venda fora do site</option><option value="despesa">Despesa</option></select><input type="date" name="data" value="${esc(mes === hoje.slice(0, 7) ? hoje : mes + "-01")}"><input name="desc" placeholder="Descrição (ex.: portes CTT)" style="flex:1 1 200px"><input name="valor" inputmode="decimal" placeholder="Valor €" style="width:100px"><button>Juntar</button></form>
<p class="s" style="margin-top:24px">Os valores do site vêm diretamente da Stripe (todos os pagamentos feitos no site). As cauções retidas dos empréstimos não contam; só entram se forem cobradas. A parte das donas usa o preço da peça e a percentagem combinada.</p>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

/* ---------- Assinantes e preferência (Femininas / Masculinas / As duas) ---------- */
const PREF_NOME = { f: "Femininas", m: "Masculinas", a: "As duas" };
async function subGuardar(env, email, campos) {
  const k = "sub:" + email; let o = null; try { o = JSON.parse((await env.LIMITS.get(k)) || "null"); } catch (e) {}
  o = Object.assign(o || { desde: new Date().toISOString(), pref: "a", ativo: true }, campos);
  await env.LIMITS.put(k, JSON.stringify(o)); return o;
}
/* Todas as pessoas que aceitaram receber e-mails: as novas (sub:) e as inscrições antigas (insc:<dia>), sem repetir e sem quem cancelou */
async function assinantes(env) {
  const map = {};
  let cursor; do { const l = await env.LIMITS.list({ prefix: "sub:", cursor }); for (const k of l.keys) { try { map[k.name.slice(4)] = JSON.parse((await env.LIMITS.get(k.name)) || "{}"); } catch (e) {} } cursor = l.list_complete ? null : l.cursor; } while (cursor);
  cursor = undefined;
  do { const l = await env.LIMITS.list({ prefix: "insc:", cursor });
    for (const k of l.keys) { let lst = []; try { lst = JSON.parse((await env.LIMITS.get(k.name)) || "[]"); } catch (e) {} for (const x of lst) if (x && x.email && !map[x.email]) map[x.email] = { pref: "a", ativo: true, lingua: x.lingua || "pt", origem: x.origem || "" }; }
    cursor = l.list_complete ? null : l.cursor; } while (cursor);
  for (const e of Object.keys(map)) if (await shaBan(e)) delete map[e]; // contas banidas nunca recebem e-mails
  return Object.entries(map).filter(([e, o]) => o && o.ativo !== false && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)).map(([email, o]) => ({ email, pref: ["f", "m", "a"].includes(o.pref) ? o.pref : "a", lingua: o.lingua || "pt" }));
}
async function linkSub(env, email, p) { return `${W}/sub?e=${encodeURIComponent(email)}&t=${await hmac(env, "sub:" + email)}&p=${p}`; }
async function paginaSub(env, url) {
  const e = String(url.searchParams.get("e") || "").trim().toLowerCase(), t = url.searchParams.get("t") || "", p = url.searchParams.get("p") || "";
  const pag = (tit, txt) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Bendito Closet</title><body style="font:16px/1.55 Helvetica,Arial,sans-serif;background:#F7F3EC;color:#1C1517;margin:0;padding:40px 20px;text-align:center"><p style="letter-spacing:.3em;font-size:12px">BENDITO CLOSET</p><h1 style="font:400 30px Georgia,serif">${esc(tit)}</h1><p>${txt}</p><p><a href="https://benditocloset.pt/" style="color:#1C1517">benditocloset.pt</a></p></body>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  if (!e || t !== await hmac(env, "sub:" + e)) return pag("Link inválido", "Este link não está completo. Responda ao nosso e-mail e tratamos de tudo.");
  if (p === "sair") { await subGuardar(env, e, { ativo: false, saiu: new Date().toISOString() }); return pag("Inscrição cancelada", `Já não vai receber as sugestões semanais. Mudou de ideias? <a href="${esc(await linkSub(env, e, "a"))}" style="color:#1C1517">Voltar a receber</a>.`); }
  if (["f", "m", "a"].includes(p)) { await subGuardar(env, e, { pref: p, ativo: true }); return pag("Preferência guardada", `A partir de agora recebe as sugestões <b>${esc(PREF_NOME[p].toLowerCase())}</b>. Obrigada!`); }
  return pag("Bendito Closet", "Nada a alterar.");
}

/* ---------- Sugestão semanal (sai só quando a Marianna carrega em «Enviar») ---------- */
const segundaDe = (d = new Date()) => { const s = diaLx(d), x = new Date(s + "T12:00:00Z"), w = (x.getUTCDay() + 6) % 7; return new Date(x.getTime() - w * 86400000).toISOString().slice(0, 10); };
function escolherPecas(P, evitar) {
  const ids = Object.keys(P), k = ids.indexOf("versace-oculos");
  const ordem = k > 0 ? ids.slice(0, k).reverse().concat(ids.slice(k)) : ids;
  const ok = id => P[id] && P[id].status === "disponivel" && P[id].foto;
  const uni = id => /unisse?x/i.test(P[id].nome + " " + P[id].detalhe);
  const fem = [], masc = [];
  for (const id of ordem) {
    const p = P[id]; if (!p) continue;
    if (p.mesma) { if (ok(p.mesma) && p.foto) masc.push({ id: p.mesma, foto: p.foto }); continue; }
    if (!ok(id)) continue;
    fem.push({ id, foto: p.foto });
    if (uni(id) && !ordem.some(j => P[j] && P[j].mesma === id)) masc.push({ id, foto: p.foto });
  }
  const tirar = (lst, n) => { const novos = lst.filter(x => !evitar.has(x.id)), velhos = lst.filter(x => evitar.has(x.id)); const out = []; for (const x of novos.concat(velhos)) { if (!out.some(y => y.id === x.id)) out.push(x); if (out.length >= n) break; } return out; };
  const f = tirar(fem, 4), m = tirar(masc, 4), a = [];
  for (const x of [f[0], m[0], f[1], m[1], f[2], m[2]]) if (x && !a.some(y => y.id === x.id)) a.push(x);
  return { f, m, a: a.slice(0, 6) };
}
async function htmlSugestao(env, P, lista, email, pref) {
  const mini = f => /^img\/[^/]+\.(jpe?g|png|webp)$/i.test(f) ? "img/t/" + f.slice(4).replace(/\.[a-z]+$/i, ".jpg") : f;
  const cel = x => { const p = P[x.id] || {}; const link = "https://benditocloset.pt/?peca=" + encodeURIComponent(x.id);
    return `<td width="50%" valign="top" style="padding:8px"><a href="${esc(link)}" style="color:#1C1517;text-decoration:none"><img src="https://benditocloset.pt/${esc(mini(x.foto))}" width="240" alt="${esc(p.marca + " " + p.nome)}" style="display:block;width:100%;max-width:240px;height:auto;border:0"><span style="display:block;font-size:11px;letter-spacing:.16em;text-transform:uppercase;margin-top:8px">${esc(p.marca)}</span><span style="display:block;font-size:14px">${esc(String(p.nome || "").replace(/\s*·\s*(nela|nele)\s*$/i, ""))}</span><b style="display:block;margin-top:2px">${esc(String(p.preco))} €</b><span style="display:block;font-size:12px;text-decoration:underline;margin-top:4px">Ver a peça</span></a></td>`; };
  let linhas = ""; for (let i = 0; i < lista.length; i += 2) linhas += `<tr>${cel(lista[i])}${lista[i + 1] ? cel(lista[i + 1]) : '<td width="50%"></td>'}</tr>`;
  const rod = email ? `<p style="font-size:12px;color:#6F625C;text-align:center;margin-top:26px">Está a receber ${esc(PREF_NOME[pref].toLowerCase())}. Prefere outras? <a href="${esc(await linkSub(env, email, "f"))}" style="color:#6F625C">Femininas</a> · <a href="${esc(await linkSub(env, email, "m"))}" style="color:#6F625C">Masculinas</a> · <a href="${esc(await linkSub(env, email, "a"))}" style="color:#6F625C">As duas</a><br><a href="${esc(await linkSub(env, email, "sair"))}" style="color:#6F625C">Cancelar a inscrição</a></p>` : `<p style="font-size:12px;color:#6F625C;text-align:center;margin-top:26px">[Aqui aparecem os links para escolher Femininas · Masculinas · As duas e para cancelar a inscrição.]</p>`;
  return moldura("As sugestões da semana", `<p>Escolhemos estas peças para si esta semana. Cada uma existe uma única vez: quando sai, sai.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${linhas}</table>${botao("https://benditocloset.pt/", "Ver todas as peças")}${rod}`);
}
function textoSugestao(P, lista) { return "As sugestões da semana · Bendito Closet\n\n" + lista.map(x => { const p = P[x.id] || {}; return `${p.marca} – ${String(p.nome || "").replace(/\s*·\s*(nela|nele)\s*$/i, "")} · ${p.preco} €\nhttps://benditocloset.pt/?peca=${x.id}`; }).join("\n\n") + "\n\nhttps://benditocloset.pt/"; }
async function prepararSugestao(env, semana, refazer) {
  const k = "sug:" + semana; let s = null; try { s = JSON.parse((await env.LIMITS.get(k)) || "null"); } catch (e) {}
  if (s && !refazer) return s;
  if (s && s.estado === "enviada") return s;
  const P = await pecasDoSite(env);
  const evitar = new Set();
  for (let i = 1; i <= 3; i++) { const sem = new Date(new Date(semana + "T12:00:00Z").getTime() - i * 7 * 86400000).toISOString().slice(0, 10); try { const o = JSON.parse((await env.LIMITS.get("sug:" + sem)) || "null"); if (o) for (const v of ["f", "m", "a"]) (o[v] || []).forEach(x => evitar.add(x.id)); } catch (e) {} }
  if (s && refazer) for (const v of ["f", "m", "a"]) (s[v] || []).forEach(x => evitar.add(x.id));
  const e = escolherPecas(P, evitar);
  s = { semana, estado: "pendente", criado: new Date().toISOString(), f: e.f, m: e.m, a: e.a };
  await env.LIMITS.put(k, JSON.stringify(s), { expirationTtl: 60 * 60 * 24 * 120 });
  return s;
}
/* Segunda de manhã: prepara e manda a prévia à Marianna. Não envia nada às clientes. */
async function previaSugestao(env) {
  const semana = segundaDe(), s = await prepararSugestao(env, semana);
  if (s.previa) return;
  const P = await pecasDoSite(env), lst = await assinantes(env), n = { f: 0, m: 0, a: 0 }; lst.forEach(x => n[x.pref]++);
  const bloco = async (v, tit) => `<h3 style="font:400 20px Georgia,serif;margin:26px 0 6px">${tit} · ${n[v]} ${n[v] === 1 ? "pessoa" : "pessoas"}</h3>` + (await htmlSugestao(env, P, s[v], "", v)).replace(/^[\s\S]*?<body[^>]*>/, "").replace(/<\/body>[\s\S]*$/, "");
  const corpo = `<p>A sugestão desta semana está pronta, mas <b>ainda não foi enviada</b>.</p><p>Para enviar: benditocloset.pt/conta → Gestão da loja → Sugestão da semana → Enviar. Lá também pode trocar as peças.</p>` + await bloco("f", "Femininas") + await bloco("m", "Masculinas") + await bloco("a", "As duas");
  await mail(env, "ola@benditocloset.pt", "Para rever: sugestão da semana (" + lst.length + " pessoas)", moldura("Sugestão da semana, para rever", corpo), "A sugestão da semana está pronta para rever na Gestão da loja. Ainda não foi enviada.");
  s.previa = new Date().toISOString(); await env.LIMITS.put("sug:" + semana, JSON.stringify(s), { expirationTtl: 60 * 60 * 24 * 120 });
}
async function enviarSugestao(env, semana) {
  const k = "sug:" + semana; const s = JSON.parse((await env.LIMITS.get(k)) || "null");
  if (!s) return "Ainda não há sugestão desta semana.";
  if (s.estado === "enviada") return "Esta sugestão já foi enviada.";
  if (!env.RESEND_KEY) return "Sem serviço de e-mail configurado.";
  s.estado = "a_enviar"; await env.LIMITS.put(k, JSON.stringify(s));
  const P = await pecasDoSite(env), lst = await assinantes(env), feitos = new Set(s.feitos || []);
  const msgs = [];
  for (const x of lst) {
    if (feitos.has(x.email)) continue;
    const lista = s[x.pref] && s[x.pref].length ? s[x.pref] : s.a;
    msgs.push({ from: "Bendito Closet <ola@benditocloset.pt>", to: [x.email], reply_to: "ola@benditocloset.pt", subject: "As sugestões da semana · Bendito Closet",
      html: await htmlSugestao(env, P, lista, x.email, x.pref), text: textoSugestao(P, lista) + "\n\nCancelar a inscrição: " + await linkSub(env, x.email, "sair"),
      headers: { "List-Unsubscribe": "<" + await linkSub(env, x.email, "sair") + ">" } });
  }
  let ok = 0, erro = "";
  for (let i = 0; i < msgs.length; i += 100) {
    const lote = msgs.slice(i, i + 100);
    try {
      const r = await fetch("https://api.resend.com/emails/batch", { method: "POST", headers: { "Authorization": "Bearer " + env.RESEND_KEY, "Content-Type": "application/json" }, body: JSON.stringify(lote) });
      if (r.ok) { ok += lote.length; lote.forEach(m => feitos.add(m.to[0])); } else erro = "erro " + r.status + " " + (await r.text()).slice(0, 200);
    } catch (e) { erro = String(e.message || e); }
  }
  s.feitos = [...feitos]; s.estado = erro ? "pendente" : "enviada"; if (!erro) s.enviada = new Date().toISOString();
  await env.LIMITS.put(k, JSON.stringify(s), { expirationTtl: 60 * 60 * 24 * 120 });
  return erro ? `Enviada a ${ok} pessoas, mas houve um erro (${erro}). Toque em Enviar de novo: quem já recebeu não recebe outra vez.` : `Sugestão enviada a ${feitos.size} pessoas.`;
}
async function blocoSugestaoGestao(env, q) {
  const semana = segundaDe(); let s = null; try { s = JSON.parse((await env.LIMITS.get("sug:" + semana)) || "null"); } catch (e) {}
  const lst = await assinantes(env), n = { f: 0, m: 0, a: 0 }; lst.forEach(x => n[x.pref]++);
  const cont = `<p class="s" style="color:#6F625C">Inscritas: <b>${lst.length}</b> · femininas ${n.f} · masculinas ${n.m} · as duas ${n.a}</p>`;
  const fm = (acao, txt, extra) => `<form method="post" style="display:inline"><input type="hidden" name="acao" value="${acao}"><button${extra || ""}>${txt}</button></form>`;
  if (!s) return cont + `<p>A sugestão prepara-se sozinha à segunda de manhã e chega-lhe por e-mail para rever. Nada sai sem carregar em «Enviar».</p>${fm("sug_preparar", "Preparar a desta semana agora")}`;
  const ver = v => `<a href="/gestao/sugestao?${q}&v=${v}" target="_blank" rel="noopener">${PREF_NOME[v]}</a>`;
  if (s.estado === "enviada") return cont + `<p>Sugestão da semana de ${esc(semana.split("-").reverse().join("/"))} <b>enviada</b> a ${(s.feitos || []).length} pessoas em ${esc(new Date(s.enviada).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon" }))}. Ver: ${ver("f")} · ${ver("m")} · ${ver("a")}</p>`;
  return cont + `<p>Sugestão da semana de ${esc(semana.split("-").reverse().join("/"))}: <b>ainda não enviada</b>.<br>Ver como fica: ${ver("f")} · ${ver("m")} · ${ver("a")}</p><div class="a">${fm("sug_trocar", "Trocar as peças")}${fm("sug_enviar", "Enviar agora para " + lst.length + " pessoas", ' style="background:#1C1517;color:#fff" onclick="return confirm(\'Enviar a sugestão da semana para ' + lst.length + ' pessoas?\')"')}</div>`;
}
async function verSugestao(env, url) {
  const q = await donaDe(env, url); if (!q) return semAcesso();
  const v = ["f", "m", "a"].includes(url.searchParams.get("v")) ? url.searchParams.get("v") : "a";
  const s = await prepararSugestao(env, segundaDe()), P = await pecasDoSite(env);
  return new Response(await htmlSugestao(env, P, s[v] && s[v].length ? s[v] : s.a, "", v), { headers: { "Content-Type": "text/html; charset=utf-8" } });
}


// ===== E-mail de Natal 2026: só sai quando a Marianna carrega em «Enviar» em /gestao/natal =====
const NATAL_K = "camp:natal2026";
const NATAL_ASSUNTO = "Boas festas, com gratidão · Bendito Closet";
const NATAL_PARAS = [
  "Este é o primeiro Natal do Bendito Closet, e não podia deixar passar o dia sem lhe escrever.",
  "Há pouco mais de um mês, o Bendito era só um sonho guardado num armário. Hoje é uma comunidade de pessoas que acreditam que a moda pode ser bonita, consciente e cheia de histórias. E você faz parte dela: por se ter inscrito, por nos ter visitado, por ter partilhado, por ter levado uma obra da nossa galeria para casa, ou simplesmente por estar desse lado.",
  "A cada um de vocês, o meu obrigada do fundo do coração. Cada mensagem, cada visita e cada gesto de carinho deram vida a este projeto, e são vocês que o tornam especial.",
  "Desejo-lhe um Natal cheio de afeto, à mesa com quem mais ama, e um 2027 de saúde, prosperidade e muitos motivos para sorrir."
];
async function htmlNatal(env, email) {
  const sair = email ? await linkSub(env, email, "sair") : "https://benditocloset.pt/";
  const ps = NATAL_PARAS.map(t => `<p style="margin:0 0 18px">${esc(t)}</p>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(NATAL_ASSUNTO)}</title></head><body style="margin:0;background:#F7F3EC;padding:26px 12px;color:#1C1517"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #E2D6C4"><tr><td><img src="https://benditocloset.pt/img/email-natal-2026.jpg" width="600" alt="Boas Festas · Feliz Natal e um próspero 2027 · Bendito Closet" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr><tr><td style="padding:34px 38px 34px;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.75;color:#2A1E20"><p style="margin:0 0 18px">Olá,</p>${ps}<p style="margin:26px 0 0">Com carinho,</p><p style="margin:4px 0 0;font-style:italic;font-size:20px;color:#96121F">Marianna Werneck</p><p style="margin:2px 0 0;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#8A7A6E">Fundadora do Bendito Closet</p></td></tr></table><p style="font:11px/1.6 Helvetica,Arial,sans-serif;color:#8A7A6E;margin:16px 0 0;max-width:600px">Recebe este e-mail porque se inscreveu no Bendito Closet. <a href="${esc(sair)}" style="color:#8A7A6E">Não quero receber mais e-mails</a> · <a href="https://benditocloset.pt/" style="color:#8A7A6E">benditocloset.pt</a></p></td></tr></table></body></html>`;
}
const textoNatal = () => "Boas festas · Bendito Closet\n\nOlá,\n\n" + NATAL_PARAS.join("\n\n") + "\n\nCom carinho,\nMarianna Werneck\nFundadora do Bendito Closet\nhttps://benditocloset.pt/";
async function enviarNatal(env, so) {
  if (!env.RESEND_KEY) return "Sem serviço de e-mail configurado.";
  let s = null; try { s = JSON.parse((await env.LIMITS.get(NATAL_K)) || "null"); } catch (e) {}
  s = s || { feitos: [] };
  const lst = so ? [{ email: so }] : await assinantes(env), feitos = new Set(s.feitos || []);
  const msgs = [];
  for (const x of lst) {
    if (!so && feitos.has(x.email)) continue;
    const sair = await linkSub(env, x.email, "sair");
    msgs.push({ from: "Marianna · Bendito Closet <ola@benditocloset.pt>", to: [x.email], reply_to: "ola@benditocloset.pt", subject: (so ? "[Teste] " : "") + NATAL_ASSUNTO,
      html: await htmlNatal(env, x.email), text: textoNatal() + "\n\nNão quero receber mais e-mails: " + sair, headers: { "List-Unsubscribe": "<" + sair + ">" } });
  }
  let ok = 0, erro = "";
  for (let i = 0; i < msgs.length; i += 100) {
    const lote = msgs.slice(i, i + 100);
    try {
      const r = await fetch("https://api.resend.com/emails/batch", { method: "POST", headers: { "Authorization": "Bearer " + env.RESEND_KEY, "Content-Type": "application/json" }, body: JSON.stringify(lote) });
      if (r.ok) { ok += lote.length; if (!so) lote.forEach(m => feitos.add(m.to[0])); } else erro = "erro " + r.status + " " + (await r.text()).slice(0, 200);
    } catch (e) { erro = String(e.message || e); }
  }
  if (so) return erro ? "O teste falhou: " + erro : "Teste enviado para " + so + ".";
  s.feitos = [...feitos]; if (!erro) s.enviada = new Date().toISOString();
  await env.LIMITS.put(NATAL_K, JSON.stringify(s));
  return erro ? `Enviado a ${ok} pessoas, mas houve um erro (${erro}). Toque em Enviar de novo: quem já recebeu não recebe outra vez.` : `E-mail de Natal enviado a ${feitos.size} pessoas.`;
}
async function paginaNatal(req, env, url) {
  const q = await donaDe(env, url); if (!q) return semAcesso();
  if (url.searchParams.get("ver")) return new Response(await htmlNatal(env, ""), { headers: { "Content-Type": "text/html; charset=utf-8" } });
  let msg = "";
  if (req.method === "POST") { const f = await req.formData(); const a = f.get("acao"); if (a === "teste") msg = await enviarNatal(env, "ola@benditocloset.pt"); else if (a === "enviar") msg = await enviarNatal(env); }
  let s = null; try { s = JSON.parse((await env.LIMITS.get(NATAL_K)) || "null"); } catch (e) {}
  const lst = await assinantes(env), feitos = new Set((s && s.feitos) || []), faltam = lst.filter(x => !feitos.has(x.email)).length;
  const est = s && s.enviada ? `<p><b>Enviado</b> a ${feitos.size} pessoas em ${esc(new Date(s.enviada).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon" }))}.</p>` : "";
  const bt = faltam ? `<form method="post" action="/gestao/natal?${q}" style="display:inline"><input type="hidden" name="acao" value="enviar"><button style="background:#1C1517;color:#fff" onclick="return confirm('Enviar o e-mail de Natal para ${faltam} pessoas?')">Enviar para ${faltam} pessoas</button></form>` : "";
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>E-mail de Natal · Bendito Closet</title><style>body{font:15px/1.5 system-ui,sans-serif;background:#FAF6F0;color:#1C1517;margin:0 auto;padding:20px;max-width:720px}h1{font:400 28px Georgia,serif}button{border:1px solid #1C1517;background:#fff;padding:10px 14px;font:inherit;cursor:pointer;margin:4px 6px 4px 0}.m{background:#fff;border:1px solid #1C1517;padding:10px}iframe{width:100%;height:1500px;border:1px solid #E7DED3;background:#fff;margin-top:14px}</style><p><a href="/gestao?${q}">← Gestão da loja</a></p><h1>E-mail de Natal</h1>${msg ? `<p class="m">${esc(msg)}</p>` : ""}<p>Assunto: <b>${esc(NATAL_ASSUNTO)}</b><br>Vai para as <b>${lst.length}</b> pessoas que aceitaram receber e-mails do Bendito (quem cancelou não recebe). Cada pessoa recebe só uma vez.</p>${est}<form method="post" action="/gestao/natal?${q}" style="display:inline"><input type="hidden" name="acao" value="teste"><button>Enviar um teste para ola@benditocloset.pt</button></form>${bt}<iframe src="/gestao/natal?${q}&ver=1" title="Pré-visualização"></iframe>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

// ===== E-mail «Chegou o Closet da Dani» (27/12/2026): só sai quando a Marianna carrega em «Enviar» em /gestao/dani =====
const DANI_K = "camp:dani2026";
const DANI_ASSUNTO = "Chegou o Closet da Dani (e quem compra leva uma obra de arte avaliada em 60 €)";
const DANI_PARAS = [
  "A loja está bendita: chegou o Closet da Dani. São peças da Farm Rio e outras peças únicas, em tamanho S, todas usadas uma vez e em ótimo estado. Cada uma existe uma só vez.",
  "E há presente: quem comprar uma peça do Closet da Dani escolhe uma obra de arte da nossa nova coleção Selva Bendita, com tucanos, araras, onças e flores tropicais. Imprimimos a obra em 30 × 40 cm, avaliada em 60 €, e enviamo-la junto com a encomenda.",
  "As peças do closet vão para o mesmo saco que as restantes peças da loja e pagam-se de uma só vez, também com Klarna em três prestações."
];
async function htmlDani(env, email) {
  const sair = email ? await linkSub(env, email, "sair") : "https://benditocloset.pt/";
  let P = {}; try { P = await pecasDoSite(env); } catch (e) {}
  const mini = f => /^img\/[^/]+\.(jpe?g|png|webp)$/i.test(f) ? "img/t/" + f.slice(4).replace(/\.[a-z]+$/i, ".jpg") : f;
  const ordem = ["dani-jaqueta-farm-tucanos", "dani-vestido-longo-conchas", "dani-vestido-farm-tropical", "dani-vestido-longo-losangos", "dani-vestido-farm-geometrico", "dani-jardineira-ganga-branca", "dani-botas-ugg-australia", "dani-vestido-open-caramelo", "dani-calca-cargo-verde"];
  const ids = ordem.filter(id => P[id] && P[id].status !== "vendido" && P[id].foto).concat(Object.keys(P).filter(id => !ordem.includes(id) && P[id].closet === "dani-schutte" && P[id].status !== "vendido" && P[id].foto));
  const cel = id => { const p = P[id]; return `<td width="50%" valign="top" style="padding:8px"><a href="https://benditocloset.pt/?peca=${encodeURIComponent(id)}" style="color:#1C1517;text-decoration:none"><img src="https://benditocloset.pt/${esc(mini(p.foto))}" width="240" alt="${esc(p.marca + " " + p.nome)}" style="display:block;width:100%;max-width:240px;height:auto;border:0"><span style="display:block;font:11px Helvetica,Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;margin-top:8px;color:#8A7A6E">${esc(p.marca)}</span><span style="display:block;font:15px Georgia,serif;margin-top:2px">${esc(p.nome)}</span><span style="display:block;font:bold 14px Helvetica,Arial,sans-serif;margin-top:4px">${esc(String(p.preco))} €</span></a></td>`; };
  let linhas = ""; for (let i = 0; i < ids.length; i += 2) linhas += `<tr>${cel(ids[i])}${ids[i + 1] ? cel(ids[i + 1]) : '<td width="50%"></td>'}</tr>`;
  const ps = DANI_PARAS.map(t => `<p style="margin:0 0 16px">${esc(t)}</p>`).join("");
  const bt = (h, t) => `<p style="text-align:center;margin:24px 0"><a href="${h}" style="display:inline-block;background:#1C1517;color:#F4ECE4;padding:14px 28px;text-decoration:none;font:12px Helvetica,Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase">${t}</a></p>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(DANI_ASSUNTO)}</title></head><body style="margin:0;background:#F7F3EC;padding:26px 12px;color:#1C1517"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #E2D6C4"><tr><td><a href="https://benditocloset.pt/closet/?d=dani-schutte"><img src="https://benditocloset.pt/img/email-closet-dani.jpg" width="600" alt="Chegou o Closet da Dani · Farm Rio e peças únicas · Compre e ganhe uma obra de arte da coleção Selva Bendita" style="display:block;width:100%;max-width:600px;height:auto;border:0"></a></td></tr><tr><td style="padding:30px 34px 10px;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.7;color:#2A1E20"><p style="margin:0 0 16px">Olá,</p>${ps}${bt("https://benditocloset.pt/closet/?d=dani-schutte", "Ver o Closet da Dani")}</td></tr><tr><td style="padding:0 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${linhas}</table></td></tr><tr><td style="padding:20px 34px 6px;font-family:Georgia,serif;text-align:center"><p style="font-size:22px;margin:10px 0 4px">A sua obra de presente</p><p style="font:14px/1.6 Helvetica,Arial,sans-serif;color:#6F625C;margin:0 0 14px">Coleção Selva Bendita · escolhida por si depois da compra · impressa em 30 × 40 cm · avaliada em 60 €</p><a href="https://benditocloset.pt/galeria/"><img src="https://benditocloset.pt/img/email-selva-bendita.jpg" width="540" alt="Coleção Selva Bendita" style="display:block;width:100%;max-width:540px;height:auto;border:0;margin:0 auto"></a><p style="font:12px/1.6 Helvetica,Arial,sans-serif;color:#8A7A6E;margin:10px 0 0">As obras da Bendita Galeria são arte digital criada com ferramentas de inteligência artificial.</p></td></tr><tr><td style="padding:6px 34px 30px;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.7;color:#2A1E20">${bt("https://benditocloset.pt/closet/?d=dani-schutte", "Venha espreitar o closet")}<p style="margin:20px 0 0">Com carinho,</p><p style="margin:4px 0 0;font-style:italic;font-size:20px;color:#96121F">Marianna Werneck</p><p style="margin:2px 0 0;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#8A7A6E">Fundadora do Bendito Closet</p></td></tr></table><p style="font:11px/1.6 Helvetica,Arial,sans-serif;color:#8A7A6E;margin:16px 0 0;max-width:600px">Recebe este e-mail porque se inscreveu no Bendito Closet. <a href="${esc(sair)}" style="color:#8A7A6E">Não quero receber mais e-mails</a> · <a href="https://benditocloset.pt/" style="color:#8A7A6E">benditocloset.pt</a></p></td></tr></table></body></html>`;
}
const textoDani = () => "Chegou o Closet da Dani · Bendito Closet\n\nOlá,\n\n" + DANI_PARAS.join("\n\n") + "\n\nVer o Closet da Dani: https://benditocloset.pt/closet/?d=dani-schutte\n\nAs obras da Bendita Galeria são arte digital criada com ferramentas de inteligência artificial.\n\nCom carinho,\nMarianna Werneck\nFundadora do Bendito Closet";
async function enviarDani(env, so) {
  if (!env.RESEND_KEY) return "Sem serviço de e-mail configurado.";
  let s = null; try { s = JSON.parse((await env.LIMITS.get(DANI_K)) || "null"); } catch (e) {}
  s = s || { feitos: [] };
  const lst = so ? [{ email: so }] : await assinantes(env), feitos = new Set(s.feitos || []);
  const msgs = [];
  for (const x of lst) {
    if (!so && feitos.has(x.email)) continue;
    const sair = await linkSub(env, x.email, "sair");
    msgs.push({ from: "Marianna · Bendito Closet <ola@benditocloset.pt>", to: [x.email], reply_to: "ola@benditocloset.pt", subject: (so ? "[Teste] " : "") + DANI_ASSUNTO,
      html: await htmlDani(env, x.email), text: textoDani() + "\n\nNão quero receber mais e-mails: " + sair, headers: { "List-Unsubscribe": "<" + sair + ">" } });
  }
  let ok = 0, erro = "";
  for (let i = 0; i < msgs.length; i += 100) {
    const lote = msgs.slice(i, i + 100);
    try {
      const r = await fetch("https://api.resend.com/emails/batch", { method: "POST", headers: { "Authorization": "Bearer " + env.RESEND_KEY, "Content-Type": "application/json" }, body: JSON.stringify(lote) });
      if (r.ok) { ok += lote.length; if (!so) lote.forEach(m => feitos.add(m.to[0])); } else erro = "erro " + r.status + " " + (await r.text()).slice(0, 200);
    } catch (e) { erro = String(e.message || e); }
  }
  if (so) return erro ? "O teste falhou: " + erro : "Teste enviado para " + so + ".";
  s.feitos = [...feitos]; if (!erro) s.enviada = new Date().toISOString();
  await env.LIMITS.put(DANI_K, JSON.stringify(s));
  return erro ? `Enviado a ${ok} pessoas, mas houve um erro (${erro}). Toque em Enviar de novo: quem já recebeu não recebe outra vez.` : `E-mail do Closet da Dani enviado a ${feitos.size} pessoas.`;
}
async function paginaDani(req, env, url) {
  const q = await donaDe(env, url); if (!q) return semAcesso();
  if (url.searchParams.get("ver")) return new Response(await htmlDani(env, ""), { headers: { "Content-Type": "text/html; charset=utf-8" } });
  let msg = "";
  if (req.method === "POST") { const f = await req.formData(); const a = f.get("acao"); if (a === "teste") msg = await enviarDani(env, "ola@benditocloset.pt"); else if (a === "enviar") msg = await enviarDani(env); }
  let s = null; try { s = JSON.parse((await env.LIMITS.get(DANI_K)) || "null"); } catch (e) {}
  const lst = await assinantes(env), feitos = new Set((s && s.feitos) || []), faltam = lst.filter(x => !feitos.has(x.email)).length;
  const est = s && s.enviada ? `<p><b>Enviado</b> a ${feitos.size} pessoas em ${esc(new Date(s.enviada).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon" }))}.</p>` : "";
  const bt = faltam ? `<form method="post" action="/gestao/dani?${q}" style="display:inline"><input type="hidden" name="acao" value="enviar"><button style="background:#1C1517;color:#fff" onclick="return confirm('Enviar o e-mail do Closet da Dani para ${faltam} pessoas?')">Enviar para ${faltam} pessoas</button></form>` : "";
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>E-mail do Closet da Dani · Bendito Closet</title><style>body{font:15px/1.5 system-ui,sans-serif;background:#FAF6F0;color:#1C1517;margin:0 auto;padding:20px;max-width:720px}h1{font:400 28px Georgia,serif}button{border:1px solid #1C1517;background:#fff;padding:10px 14px;font:inherit;cursor:pointer;margin:4px 6px 4px 0}.m{background:#fff;border:1px solid #1C1517;padding:10px}iframe{width:100%;height:2400px;border:1px solid #E7DED3;background:#fff;margin-top:14px}</style><p><a href="/gestao?${q}">← Gestão da loja</a></p><h1>E-mail do Closet da Dani</h1>${msg ? `<p class="m">${esc(msg)}</p>` : ""}<p>Assunto: <b>${esc(DANI_ASSUNTO)}</b><br>Vai para as <b>${lst.length}</b> pessoas que aceitaram receber e-mails do Bendito (quem cancelou não recebe). Cada pessoa recebe só uma vez.</p>${est}<form method="post" action="/gestao/dani?${q}" style="display:inline"><input type="hidden" name="acao" value="teste"><button>Enviar um teste para ola@benditocloset.pt</button></form>${bt}<iframe src="/gestao/dani?${q}&ver=1" title="Pré-visualização"></iframe>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

// ===== Abra o seu closet (estilo Enjoei, 12/12/2026) =====
// Quem vende cria conta, sobe as peças; a Marianna aprova na gestão; a cliente paga no site;
// quem vendeu envia direto pelo correio do seu país (CTT em Portugal); o Bendito repassa o valor menos a comissão.
const CLOSET_COMISSAO = 18;          // % que fica no Bendito
const comDe = p => (p && +p.com) || CLOSET_COMISSAO;   // 02/01/2027: comissão própria de uma peça (ex.: 40% nas peças da Dani com curadoria do Bendito)
// Verificação Bendito (25/12/2026, como na Vinted): a cliente paga 10 € por peça de closet; a vendedora envia para a morada da loja
// (cfg:morada, a mesma das devoluções, guardada só na Gestão); a Marianna confirma o estado e a descrição e envia à cliente.
const VERIF_EUR = 10;
const CLOSET_MAX_FOTOS = 20, CLOSET_MAX_PEND = 100; // 16/12/2026: até 100 peças por dia por pessoa (a Marianna quer sem limite; o teto só trava abusos)
const CLOSET_CATS = ["roupas", "casacos", "sapatos", "bolsas", "acessorios"];
const CLOSET_ESTADOS = ["Nova, com etiqueta", "Nunca usada", "Usada poucas vezes", "Usada, em bom estado"];
// 16/12/2026: marcas de luxo só entram com prova de originalidade e depois de a Marianna verificar (ficam "pendente")
const CLOSET_LUXO = /\b(louis\s*vuitton|gucci|prada|chanel|herm[eè]s|dior|fendi|balenciaga|saint\s*laurent|yves\s*saint|ysl|bottega|c[eé]line|givenchy|valentino|versace|burberry|loewe|miu\s*miu|goyard|cartier|rolex|bulgari|bvlgari|tiffany|dolce|gabbana|mcqueen|balmain|chlo[eé]|moncler|golden\s*goose|jimmy\s*choo|louboutin|ferragamo|off-?white|jacquemus|moschino|canada\s*goose|omega|patek|audemars|chopard|van\s*cleef|mulberry|marc\s*jacobs|courr[eèé]ges|lanvin|loro\s*piana|tom\s*ford|ala[iï]a|schiaparelli)\b/i;
const ehLuxo = m => CLOSET_LUXO.test(String(m || "")) || /^\s*lv\s*$/i.test(String(m || ""));
// 27/12/2026: peça de marca de luxo sem prova de originalidade nunca aparece na loja (a não ser que a Marianna a aprove na Gestão)
const cpNaLoja = p => !!p && (p.st === "vendida" || (p.st === "aprovada" && !(ehLuxo(p.marca) && !p.prova && !p.okDona)));
// Contrato de venda à consignação (versão do texto) e regra de pagamento: chega quando a cliente confirma ou 14 dias depois do envio; paga-se 14 dias depois
const CONTRATO_V = "4 · 23/12/2026", DIAS_CHEGA = 14, DIAS_DEV_LEGAL = 14;
function cpPagarEm(p) { if (!p.envio) return null; const base = p.recebido ? Date.parse(p.recebido) : Date.parse(p.envio.data) + DIAS_CHEGA * 864e5; return new Date(base + DIAS_DEV_LEGAL * 864e5); }
const dataPt = d => new Date(d).toLocaleDateString("pt-PT", { timeZone: "Europe/Lisbon" });
const horaPt = d => new Date(d).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon" });
const contratoUrl = p => p.ct ? W + "/closet/contrato/" + p.id + "?t=" + p.ct : "";
function contratoHtml(p, v) {
  const c = p.contrato || {}, nome = esc((v && v.nome) || p.donaNome || ""), eur = x => esc(String(x)) + " €";
  const it = (t, x) => `<h3 style="font:600 15px Georgia,serif;margin:18px 0 6px">${t}</h3>${x}`;
  const v4 = (parseInt(String(c.v || "")) || 0) >= 4;  // cláusulas de 23/12/2026 só nos contratos novos
  return `<p style="font-size:13px;color:#6F625C">Contrato nº <b>${esc(c.n || "")}</b> · versão ${esc(c.v || CONTRATO_V)}</p>
<p>Entre a <b>Título Decimal, Unipessoal Lda</b>, NIPC 516449362, com sede em Ermesinde, Portugal, que explora a loja Bendito Closet (benditocloset.pt), adiante «Bendito Closet», e <b>${nome}</b> (${esc(p.email)}${v && v.nif ? ", NIF " + esc(v.nif) : ""}), adiante «Vendedora», é celebrado este contrato de venda à consignação.</p>
${it("1. A peça", `<p>${esc(p.marca)} – ${esc(p.nome)}<br>Categoria: ${esc(p.cat)}${p.tam ? " · Tamanho: " + esc(p.tam) : ""} · Estado: ${esc(p.estado)}<br>${p.detalhe ? "Descrição: " + esc(p.detalhe) + "<br>" : ""}Preço de venda: <b>${eur(p.preco)}</b><br>Fotos: ${Array.from({ length: p.nf || 1 }, (_, i) => `<a href="${fotoUrl(p.id, i)}">foto ${i + 1}</a>`).join(" · ")}</p>`)}
${it("2. O que a Vendedora garante", `<p>A Vendedora declara que é a dona legítima da peça; que a peça é original e não é imitação nem réplica; que as fotos e a descrição mostram o estado real da peça, incluindo os defeitos; e que a peça está limpa e pronta a enviar. Enquanto a peça estiver à venda no Bendito Closet, a Vendedora não a vende noutro lado sem antes a retirar da loja.${v4 ? " Se, mesmo assim, a vender noutro lado e uma venda no Bendito Closet tiver de ser cancelada por isso, a Vendedora paga ao Bendito Closet a taxa do pagamento que não é devolvida no reembolso, descontada de pagamentos futuros ou paga por transferência. Se voltar a acontecer, o Bendito Closet pode fechar o closet da Vendedora." : ""}</p>`)}
${it("3. Marcas de luxo", `<p>Peças de marcas de luxo só entram na loja com prova de originalidade (fatura ou recibo de compra, certificado da marca ou certificado de um serviço de autenticação) e depois de o Bendito Closet a verificar. O Bendito Closet pode pedir mais provas ou recusar a peça.${p.prova ? " Para esta peça foi entregue uma prova de originalidade." : ""}</p>`)}
${it("4. O que o Bendito Closet faz", `<p>Publica a peça no site; recebe o pagamento da cliente através da Stripe; avisa a Vendedora por e-mail logo após a venda, com a morada de envio; envia à cliente o código de seguimento; e trata do apoio à cliente e dos pedidos de devolução.</p>`)}
${it("5. Envio", `<p>Depois da venda, a Vendedora envia a peça em até 3 dias úteis, pelo correio do seu país (em Portugal, CTT), com seguimento, e regista o código em benditocloset.pt/vender. Os portes pagos pela cliente são entregues à Vendedora.</p>`)}
${it("6. Pagamento à Vendedora", `<p>A Vendedora recebe o preço de venda menos ${comDe(p)}% de comissão${p.comNota ? " (" + esc(p.comNota) + ")" : ""}, mais os portes pagos pela cliente, por transferência para o IBAN que indicou. O pagamento é feito depois de a cliente receber a peça e de terminar o prazo de devolução de ${DIAS_DEV_LEGAL} dias. Só para efeitos deste pagamento, a peça considera-se recebida quando a cliente o confirma no link que recebe por e-mail ou, sem confirmação nem reclamação, ${DIAS_CHEGA} dias depois do envio. Se a cliente reclamar ou pedir a devolução, o pagamento fica suspenso até o caso ficar resolvido.</p>`)}
${it("7. Devoluções", `<p>A cliente pode desistir da compra nos ${DIAS_DEV_LEGAL} dias seguintes a receber a peça. Nesse caso, a cliente paga os portes da devolução e envia a peça diretamente para a morada da Vendedora, que fica a constar na etiqueta de devolução. A Vendedora confirma em benditocloset.pt/vender quando receber a peça de volta. A venda fica sem efeito: a Vendedora não recebe o valor da peça e o Bendito Closet não cobra comissão. Para a Vendedora não perder dinheiro, o Bendito Closet paga-lhe os portes que ela pagou no envio, no mesmo valor dos portes que a cliente pagou na compra, desde que tenha registado o código de seguimento. A peça volta a ficar à venda no closet da Vendedora, que a pode retirar quando quiser.</p>`)}
${it("8. Peça falsa ou diferente da descrição", `<p>Se a peça não for original ou não corresponder às fotos e à descrição, o Bendito Closet pode retirá-la, anular a venda e fechar a conta da Vendedora. Nesse caso a Vendedora não recebe o valor da venda, suporta os custos de envio e de devolução e responde pelos prejuízos causados à cliente e ao Bendito Closet.</p>`)}
${it("9. Retirar a peça", `<p>A Vendedora pode retirar a peça da loja a qualquer momento, sem custos, enquanto não estiver vendida.${v4 ? " Para a loja mostrar só peças disponíveis, a cada 15 dias o Bendito Closet pode pedir à Vendedora que confirme que ainda tem a peça. Sem resposta em 3 dias, a peça fica em pausa até a Vendedora confirmar." : ""}</p>`)}
${it("10. Dados pessoais", `<p>Os dados da Vendedora são usados só para cumprir este contrato, nos termos do RGPD e da política de privacidade em benditocloset.pt/privacidade.</p>`)}
${it("11. Lei aplicável", `<p>Este contrato rege-se pela lei portuguesa.</p>`)}
<p style="border-top:1px solid #E2D8CC;padding-top:12px;font-size:13px;color:#6F625C">Aceite eletronicamente pela Vendedora ao publicar a peça, com sessão confirmada por código enviado para ${esc(p.email)}, em ${esc(horaPt(c.data || p.criado))} (hora de Lisboa)${c.ip ? ", a partir do endereço IP " + esc(c.ip) : ""}.</p>${(p.comHist || []).map(h => `<p style="font-size:13px;color:#6F625C">Alteração: a ${esc(horaPt(h.data))} o Bendito Closet alterou a comissão desta peça de ${esc(String(h.de))}% para ${esc(String(h.para))}% e comunicou a alteração à Vendedora por e-mail. A versão aceite ao publicar previa ${esc(String(h.de))}%.</p>`).join("")}${p.guardaBendito ? `<p style="font-size:13px;color:#6F625C">Desde 2 de janeiro de 2027, a peça está guardada com o Bendito Closet, que faz o envio à cliente; os portes pagos pela cliente ficam com o Bendito Closet. O ponto 5 deixa de se aplicar a esta peça.</p>` : ""}`;
}
const limpa = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const slug = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "closet";
const fotoUrl = (id, n, v) => `${W}/closet/foto/${id}/${n}` + (v ? "?v=" + v : "");

// Peças tiradas do ar à mão (ex.: o teste da Marianna de 17/12/2026)
const CP_FORA = new Set(["c-primark-vestido-estampado-4f2985", "c-fiorucci-short-jeans-anos-20-bb97dc"]);
async function cpLer(env, id) { if (CP_FORA.has(id)) return null; try { return JSON.parse((await env.LIMITS.get("cp:" + id)) || "null"); } catch (e) { return null; } }
async function cpGravar(env, p) { await env.LIMITS.put("cp:" + p.id, JSON.stringify(p)); }
/* Correções pontuais pedidas pela Marianna, aplicadas uma só vez (marca em fix:<nome>) */
async function corrigirPecas(env) {
  const FLAG = "fix:2026-12-27-estrelas-sem-brilho";
  try {
    if (await env.LIMITS.get(FLAG)) throw 0;
    let mudou = 0;
    for (const p of await cpTodas(env)) {
      // 27/12/2026: o vestido preto de estrelas da Dress To (Closet da Dani) tem estrelas estampadas, sem brilho
      if (/estrelas/i.test(p.nome || "") && /dress\s*to/i.test(p.marca || "") && /brilho/i.test(p.detalhe || "")) {
        p.detalhe = String(p.detalhe).replace(/com brilhos?,?\s*/i, "Estampa de estrelas, sem brilho, "); await cpGravar(env, p); mudou++;
      }
    }
    await env.LIMITS.put(FLAG, String(mudou || "0"));
    if (mudou) await limparCacheEstado();
  } catch (e) {}
  await pausaElegancia(env);
  await vendidaCalcaDani(env);
}
async function vendidaCalcaDani(env) {
  // 30/12/2026: calça pantalona plissada do Closet da Dani, vendida fora do carrinho (link de pagamento de 50 €), sem comissão:
  // os 50 € são todos para a Dani. Sem "data" na venda: não há morada da cliente no site, por isso não seguem lembretes de envio.
  const F3 = "fix:2026-12-30-calca-dani-vendida";
  try {
    if (await env.LIMITS.get(F3)) throw 0;
    const p = await cpLer(env, "c-farm-rio-calca-pantalona-pli-70f7d0");
    if (p && p.st === "aprovada") {
      p.st = "vendida"; p.venda = { ref: "link de pagamento 30/12", valor: 50, parte: 50, portes: 0, semCom: true };
      await cpGravar(env, p); await limparCacheEstado();
    }
    await env.LIMITS.put(F3, p ? p.st : "sem peça");
  } catch (e) {}
}
async function pausaElegancia(env) {
  // 27/12/2026: casaco Lanidor do Closet da Elegância com foto só de um pedaço do padrão: fica em pausa até chegarem fotos novas
  // (sem e-mail automático: a Marianna escreve à vendedora pelo Gmail)
  const F2 = "fix:2026-12-27-pausa-closet-elegancia";
  try {
    if (await env.LIMITS.get(F2)) throw 0;
    let n = 0;
    for (const p of await cpDe(env, "verabulhosa@gmail.com")) {
      if (p.st !== "aprovada") continue;
      p.st = "pendente"; p.auto = false;
      p.pausa = "Foto de capa: a foto mostra só um pedaço da peça. Precisamos da peça inteira, de frente e de costas, com luz do dia e fundo liso e claro.";
      await cpGravar(env, p); n++;
    }
    await env.LIMITS.put(F2, String(n));
    if (n) await limparCacheEstado();
  } catch (e) {}
  // 2/1/2027: pedido RGPD de eliminação de conta (e-mail de 1/1/2027). A Marianna mandou apagar TUDO.
  // Apaga conta, closet, peças (e fotos), seguidos, códigos, presente e sessões. Sem compras registadas.
  // 02/01/2027: peças da Dani guardadas com o Bendito passam a 40% de comissão (a Dani recebe 60%), pedido da Marianna; as que ela própria subiu continuam a 18%
  // 02/01/2027 20h40: o perfil da Dani reescreveu consigna:dani-schutte com 82%; volta a 60% (comissão 40%)
  const FDC60 = "fix:2027-01-02-dani-pct60-de-novo";
  try { if (await env.LIMITS.get(FDC60)) throw 0; const d = JSON.parse((await env.LIMITS.get("consigna:dani-schutte")) || "null");
    if (d) { if (d.pct !== 100 - COMISSAO_GUARDA) { d.pctHist = (d.pctHist || []).concat([{ pct: d.pct, ate: new Date().toISOString() }]); d.pct = 100 - COMISSAO_GUARDA; } await env.LIMITS.put("consigna:dani-schutte", JSON.stringify(d)); }
    await env.LIMITS.put(FDC60, d ? String(d.pct) : "sem"); } catch (e) {}
  const FDC = "fix:2027-01-02-dani-comissao-40";
  try {
    if (await env.LIMITS.get(FDC)) throw 0;
    const d = JSON.parse((await env.LIMITS.get("consigna:dani-schutte")) || "null");
    if (d && !d.self) { d.pctAntes = (d.pctHist || []).concat([{ pct: d.pct, ate: "2027-01-02" }]); d.pctHist = d.pctAntes; delete d.pctAntes; d.pct = 100 - COMISSAO_GUARDA; await env.LIMITS.put("consigna:dani-schutte", JSON.stringify(d)); }
    await env.LIMITS.put(FDC, d ? String(d.pct) : "sem-consigna");
  } catch (e) {}
  // 02/01/2027 (pedido da Marianna): as peças do closet próprio da Dani também foram tratadas pelo Bendito (fotos e curadoria): passam a 40% de comissão
  const FDC2 = "fix:2027-01-02-dani-closet-proprio-40";
  try {
    if (await env.LIMITS.get(FDC2)) throw 0;
    const d = JSON.parse((await env.LIMITS.get("consigna:dani-schutte")) || "null"); let n = 0;
    if (d && d.email) for (const p of await cpDe(env, d.email)) { if (p.st === "vendida" || p.st === "retirada" || p.st === "recusada") continue; p.comHist = (p.comHist || []).concat([{ de: comDe(p), para: COMISSAO_GUARDA, data: new Date().toISOString() }]); p.com = COMISSAO_GUARDA; p.comNota = "comissão alterada a 2 de janeiro de 2027: a curadoria e o tratamento das fotos da peça foram feitos pelo Bendito Closet"; await cpGravar(env, p); n++; }
    await env.LIMITS.put(FDC2, String(n));
  } catch (e) {}
  // 02/01/2027: todas as peças da Dani estão guardadas com a Marianna (também as do closet próprio): envio e portes do Bendito
  // 02/01/2027 (Marianna): preços coerentes no Closet da Dani, todos a acabar em 9. Farm Rio: longos 99, curtos e macacões 69, calças 59. Dress To: longos 49, curtos e macacões 39. Outros: 49/39.
  const FDP = "fix:2027-01-02-dani-precos-9";
  try {
    if (await env.LIMITS.get(FDP)) throw 0;
    const d = JSON.parse((await env.LIMITS.get("consigna:dani-schutte")) || "null"); const feito = [];
    const alvo = x => { const m = (x.marca || "").toLowerCase(), n = (x.nome || "").toLowerCase();
      if (/farm/.test(m)) { if (/comprido|longo/.test(n)) return 99; if (/vestido|macac/.test(n)) return 69; if (/cal[cç]a/.test(n)) return 59; return null; }
      if (/dress ?to/.test(m)) { if (/comprido|longo/.test(n)) return 49; if (/vestido|macac/.test(n)) return 39; return null; }
      if (/maria fil/.test(m)) return 49; if (/zara/.test(m)) return 39; return null; };
    if (d && d.email) for (const x of await cpDe(env, d.email)) { if (["vendida", "retirada", "recusada"].includes(x.st)) continue; const v = alvo(x); if (!v || v === x.preco) continue;
      (x.precoHist = x.precoHist || []).push({ de: x.preco, para: v, em: new Date().toISOString(), por: "bendito" }); feito.push(`${x.marca} – ${x.nome}: ${x.preco} → ${v}`); x.preco = v; await cpGravar(env, x); }
    const O = await ovrLer(env); let mo = false; for (const id of Object.keys(O)) if (/^dani-/.test(id) && O[id] && O[id].preco) { delete O[id].preco; mo = true; }
    if (mo) await env.LIMITS.put("ovr", JSON.stringify(O));
    await env.LIMITS.put(FDP, JSON.stringify(feito)); await limparCacheEstado();
  } catch (e) {}
  // 02/01/2027 19h20 (Marianna): uma cliente tentou pagar estas duas aos preços antigos; voltam ao preço que ela viu
  const FDP2 = "fix:2027-01-02-dani-precos-volta";
  try {
    if (await env.LIMITS.get(FDP2)) throw 0;
    const d = JSON.parse((await env.LIMITS.get("consigna:dani-schutte")) || "null"); const feito = [];
    if (d && d.email) for (const x of await cpDe(env, d.email)) { if (["vendida", "retirada", "recusada"].includes(x.st)) continue;
      const n = (x.nome || "").toLowerCase(); const v = /macac[aã]o pantalona de bolas/.test(n) ? 45 : /estampado de selva/.test(n) ? 65 : 0;
      if (!v || x.preco === v) continue; (x.precoHist = x.precoHist || []).push({ de: x.preco, para: v, em: new Date().toISOString(), por: "bendito" }); feito.push(`${x.nome}: ${x.preco} → ${v}`); x.preco = v; await cpGravar(env, x); }
    await env.LIMITS.put(FDP2, JSON.stringify(feito)); await limparCacheEstado();
  } catch (e) {}
  // 02/01/2027 19h36: a cliente (Inês) ficou com o macacão e o vestido de selva «reservados» por pagamentos que ela própria abriu e não conseguia juntá-los no saco: soltar as reservas
  const FDR = "fix:2027-01-02-soltar-reservas-dani";
  try {
    if (await env.LIMITS.get(FDR)) throw 0;
    const d = JSON.parse((await env.LIMITS.get("consigna:dani-schutte")) || "null"); const ids = [];
    if (d && d.email) for (const x of await cpDe(env, d.email)) { const n = (x.nome || "").toLowerCase(); if (x.st !== "vendida" && (/macac[aã]o pantalona de bolas/.test(n) || /estampado de selva/.test(n))) ids.push(x.id); }
    const m = await pcsLer(env); let mu = false; for (const id of ids) if (m[id] && !m[id].v) { let pago = false; try { const ses = await stp(env, "checkout/sessions/" + m[id].s); pago = ses.payment_status === "paid"; } catch (e) { pago = true; } if (!pago) { delete m[id]; mu = true; } }
    if (mu) await pcsGravar(env, m);
    await env.LIMITS.put(FDR, JSON.stringify(ids));
  } catch (e) {}
  // 02/01/2027 20h12: o vestido de conchas a 55 € já (o site em cache ainda dizia 99): fica no «ovr», que vale na hora
  const FCV = "fix:2027-01-02-conchas-55";
  try { if (await env.LIMITS.get(FCV)) throw 0; const O = await ovrLer(env); O["dani-vestido-longo-conchas"] = Object.assign({}, O["dani-vestido-longo-conchas"] || {}, { preco: 55 }); await env.LIMITS.put("ovr", JSON.stringify(O)); await env.LIMITS.put(FCV, "1"); await limparCacheEstado(); } catch (e) {}
  const FDC3 = "fix:2027-01-02-dani-guarda-bendito";
  try {
    if (await env.LIMITS.get(FDC3)) throw 0;
    const d = JSON.parse((await env.LIMITS.get("consigna:dani-schutte")) || "null"); let n = 0;
    if (d && d.email) for (const p of await cpDe(env, d.email)) { if (p.st === "vendida") continue; p.guardaBendito = true; await cpGravar(env, p); n++; }
    await env.LIMITS.put(FDC3, String(n));
  } catch (e) {}
  const FRGPD = "fix:2027-01-02-rgpd-apagar-conta";
  try {
    if (await env.LIMITS.get(FRGPD)) throw 0;
    const hx = async t => { const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))); return [...d].map(x => x.toString(16).padStart(2, "0")).join(""); };
    let em = ""; // o e-mail não fica no código: encontra-se pela impressão digital (SHA-256) em BAN_SHA
    for (const pre of ["cli:", "vend:", "cpdo:"]) { if (em) break; let cursor; do { const l = await env.LIMITS.list({ prefix: pre, cursor });
      for (const key of l.keys) { const e = key.name.slice(pre.length); if (BAN_SHA.has(await hx(e))) { em = e; break; } }
      cursor = (em || l.list_complete) ? null : l.cursor; } while (cursor); }
    if (!em) { await env.LIMITS.put(FRGPD, "sem-dados"); throw 0; }
    let n = 0;
    const del = async k => { try { if (await env.LIMITS.get(k) !== null) { await env.LIMITS.delete(k); n++; } } catch (e) {} };
    const rd = async k => { try { return JSON.parse((await env.LIMITS.get(k)) || "null"); } catch (e) { return null; } };
    const c = await rd("cli:" + em); if (c && c.handle) await del("nick:" + c.handle);
    const v = await rd("vend:" + em);
    if (v) { for (const k of [v.k, v.nick].filter(Boolean)) { await del("consigna:" + k); await del("vrosto:" + k); await del("nick:" + k); } }
    const ids = (await rd("cpdo:" + em)) || [];
    for (const id of ids) { await del("cp:" + id); for (let i = 0; i < 12; i++) await del(`cpimg:${id}:${i}`); }
    for (const k of ["cli:", "vend:", "cpdo:", "cod:", "presente-email:", "seg:", "login:"]) await del(k + em);
    for (const pre of ["presente:", "login:", "sessx:", "sug:", "selva:"]) {
      let cursor; do { const l = await env.LIMITS.list({ prefix: pre, cursor });
        for (const key of l.keys) { const val = await env.LIMITS.get(key.name); if (val && val.toLowerCase().includes(em)) { await env.LIMITS.delete(key.name); n++; } }
        cursor = l.list_complete ? null : l.cursor; } while (cursor);
    }
    await del("cache:cl-lista");
    await env.LIMITS.put(FRGPD, String(n));
    await limparCacheEstado();
  } catch (e) {}
  // 2/1/2027 (2.ª passagem do pedido RGPD): apaga closets (consigna:) e peças (cp: + fotos) cujo e-mail corresponde a BAN_SHA
  const FRGPD2 = "fix:2027-01-02-rgpd-apagar-closet-pecas";
  try {
    if (await env.LIMITS.get(FRGPD2)) throw 0;
    const hx = async t => { const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(t || "").trim().toLowerCase()))); return [...d].map(x => x.toString(16).padStart(2, "0")).join(""); };
    let n = 0;
    for (const pre of ["consigna:", "cp:"]) { let cursor; do { const l = await env.LIMITS.list({ prefix: pre, cursor });
      for (const key of l.keys) { let d = null; try { d = JSON.parse((await env.LIMITS.get(key.name)) || "null"); } catch (e) {}
        if (!d || !d.email || !BAN_SHA.has(await hx(d.email))) continue;
        await env.LIMITS.delete(key.name); n++;
        if (pre === "cp:") { const id = key.name.slice(3); for (let i = 0; i < 12; i++) { try { await env.LIMITS.delete(`cpimg:${id}:${i}`); } catch (e) {} } }
        if (pre === "consigna:") { const k = key.name.slice(9); for (const x of ["vrosto:", "nick:"]) { try { await env.LIMITS.delete(x + k); } catch (e) {} } } }
      cursor = l.list_complete ? null : l.cursor; } while (cursor); }
    for (const c of ["cache:cl-lista"]) { try { await env.LIMITS.delete(c); } catch (e) {} }
    await env.LIMITS.put(FRGPD2, String(n));
    await limparCacheEstado();
  } catch (e) {}
  // 27/12/2026: overshirt Courrèges do Closet do Tio M (marca de luxo publicada antes de a Courrèges estar na lista):
  // fica suspensa até chegar o comprovativo de originalidade (sem e-mail automático: a Marianna escreve pelo Gmail)
  const F3 = "fix:2026-12-27-courreges-tio-m";
  try {
    if (await env.LIMITS.get(F3)) throw 0;
    let n = 0;
    for (const p of await cpDe(env, "miguelandradeferreira@gmail.com")) {
      if (p.st !== "aprovada" || !ehLuxo(p.marca)) continue;
      p.st = "pendente"; p.auto = false;
      p.pausa = "Marca de luxo: falta o comprovativo de originalidade (fatura, recibo ou certificado da marca).";
      await cpGravar(env, p); n++;
    }
    await env.LIMITS.put(F3, String(n));
    if (n) await limparCacheEstado();
  } catch (e) {}
  // 27/12/2026 (20h): a overshirt Courrèges continuava à venda. Qualquer peça de luxo aprovada sem prova de originalidade volta a ficar em pausa
  const F4 = "fix:2026-12-27-luxo-sem-prova";
  try {
    if (await env.LIMITS.get(F4)) return;
    let n = 0;
    for (const p of await cpTodas(env)) {
      if (p.st !== "aprovada" || !ehLuxo(p.marca) || p.prova || p.okDona) continue;
      p.st = "pendente"; p.auto = false;
      p.pausa = "Marca de luxo: falta o comprovativo de originalidade (fatura, recibo ou certificado da marca).";
      await cpGravar(env, p); n++;
    }
    for (const p of await cpDe(env, "miguelandradeferreira@gmail.com")) {
      if (p.st !== "aprovada" || !ehLuxo(p.marca) || p.prova || p.okDona) continue;
      p.st = "pendente"; p.auto = false;
      p.pausa = "Marca de luxo: falta o comprovativo de originalidade (fatura, recibo ou certificado da marca).";
      await cpGravar(env, p); n++;
    }
    // A foto de perfil do Closet do Tio M é uma janela, não o rosto: o closet sai da loja até ele pôr uma foto verdadeira do rosto
    const vm = await vendLer(env, "miguelandradeferreira@gmail.com");
    if (vm) {
      vm.rostoRecusado = true; vm.rosto = ""; await env.LIMITS.put("vend:miguelandradeferreira@gmail.com", JSON.stringify(vm));
      if (vm.k) { const d = JSON.parse((await env.LIMITS.get("consigna:" + vm.k)) || "null"); if (d) { d.rosto = ""; await env.LIMITS.put("consigna:" + vm.k, JSON.stringify(d)); } }
      n++;
    }
    await env.LIMITS.put(F4, String(n));
    if (n) await limparCacheEstado();
  } catch (e) {}
}
// 28/12/2026 (pedido da Marianna): as peças dos closets que já estão à venda com uma selfie na capa ficam em pausa até ela trocar a capa.
// Verifica 5 peças de cada vez (a IA demora); cada peça só é vista uma vez (p.selfieVisto). Peças com fotos trocadas pela Marianna (p.v) ficam de fora.
async function selfiesAntigas(env) {
  try {
    if (await env.LIMITS.get("fix:2026-12-28-selfies")) return;
    if (await env.LIMITS.get("lock:selfies")) return;
    await env.LIMITS.put("lock:selfies", "1", { expirationTtl: 90 });
    const falta = (await cpTodas(env)).filter(p => p.st === "aprovada" && !p.selfieVisto && !p.v && !p.de && !CP_FORA.has(p.id));
    if (!falta.length) { await env.LIMITS.put("fix:2026-12-28-selfies", "1"); return; }
    let mudou = 0;
    for (const p of falta.slice(0, 5)) {
      const img = await env.LIMITS.get(`cpimg:${p.id}:0`, "arrayBuffer");
      const eh = img ? await qcSelfie(env, new Uint8Array(img)) : false;
      const atual = await cpLer(env, p.id); if (!atual || atual.st !== "aprovada") continue;
      atual.selfieVisto = true;
      if (eh) { atual.st = "pendente"; atual.auto = false; atual.selfie = true; atual.pausa = PAUSA_SELFIE; mudou++; }
      await cpGravar(env, atual);
      if (eh) await selfieAvisarMarianna(env, atual);
    }
    if (mudou) await limparCacheEstado();
    await env.LIMITS.delete("lock:selfies");
  } catch (e) {}
}
// Índice por pessoa: a lista do KV demora até 1 minuto a mostrar chaves novas
async function cpDe(env, email) {
  const ids = JSON.parse((await env.LIMITS.get("cpdo:" + email)) || "[]"), vistas = new Set(), out = [];
  for (const p of await cpTodas(env)) if (p.email === email) { out.push(p); vistas.add(p.id); }
  for (const id of ids) if (!vistas.has(id)) { const p = await cpLer(env, id); if (p && p.email === email) out.unshift(p); }
  return out;
}
// Lembretes de envio dos closets (22/12/2026): 2 dias úteis sem código → lembrete à vendedora; 4 dias úteis → último aviso e alerta à Marianna
function diasUteisDesde(iso) { const d = new Date(iso); d.setUTCHours(0, 0, 0, 0); const hoje = new Date(); hoje.setUTCHours(0, 0, 0, 0); let n = 0; while (d < hoje) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) n++; } return n; }
async function closetLembretes(env) {
  for (const p of await cpTodas(env)) {
    if (p.guardaBendito) continue;  // 02/01/2027: peça guardada com o Bendito: não se pergunta à dona se ainda a tem nem se lhe lembra o envio
    if (p.st === "aprovada" || (p.st === "pendente" && p.pausaConf)) { await closetAindaTem(env, p).catch(() => {}); continue; }
    if (p.st !== "vendida" || !p.venda || !p.venda.data || p.envio || p.pago || !p.email || p.semPeca) continue;
    const u = diasUteisDesde(p.venda.data), peca = `${p.marca} – ${p.nome}`, ref = p.venda.ref || "";
    if (u >= 2 && !p.lemb1) {
      await mail(env, p.email, "Lembrete: envie a sua peça vendida · " + peca, moldura("Falta enviar a sua peça", `<p>Olá${p.donaNome ? ", " + esc(String(p.donaNome).split(" ")[0]) : ""}!</p><p>A peça <b>${esc(peca)}</b> (encomenda ${esc(ref)}) foi vendida há ${u} dias úteis e ainda não tem código de envio.</p><p>O prazo é de 3 dias úteis. Envie pelos CTT para a morada que recebeu no e-mail da venda e escreva o código de seguimento em <b>benditocloset.pt/vender</b>.</p><p>Se tiver algum problema, responda a este e-mail.</p>`), `A peça ${peca} (encomenda ${ref}) foi vendida há ${u} dias úteis e ainda não tem código de envio. O prazo é de 3 dias úteis. Envie pelos CTT e escreva o código em benditocloset.pt/vender.`, "ola@benditocloset.pt");
      p.lemb1 = new Date().toISOString(); await cpGravar(env, p);
    } else if (u >= 4 && !p.lemb2) {
      await mail(env, p.email, "Último aviso: a sua peça vendida ainda não foi enviada · " + peca, moldura("A sua venda pode ser cancelada", `<p>A peça <b>${esc(peca)}</b> (encomenda ${esc(ref)}) ainda não foi enviada, ${u} dias úteis depois da venda.</p><p>Se não a enviar até amanhã, a venda pode ser cancelada e a cliente reembolsada. Depois de enviar, escreva o código em <b>benditocloset.pt/vender</b>.</p>`), `A peça ${peca} (encomenda ${ref}) ainda não foi enviada, ${u} dias úteis depois da venda. Se não a enviar até amanhã, a venda pode ser cancelada.`, "ola@benditocloset.pt");
      await mail(env, "ola@benditocloset.pt", "Peça de closet não enviada há " + u + " dias úteis · " + peca, moldura("Peça de closet não enviada", `<p><b>${esc(peca)}</b> · encomenda ${esc(ref)}<br>Vendedora: ${esc(p.donaNome || "")} (${esc(p.email)})<br>Vendida a ${esc(String(p.venda.data).slice(0, 10))}, sem código de envio.</p><p>A vendedora recebeu o lembrete e hoje o último aviso. Se continuar sem enviar, cancele e reembolse a cliente na Gestão da loja (Encomendas).</p>`), `${peca} · encomenda ${ref} · vendedora ${p.email} · vendida a ${String(p.venda.data).slice(0, 10)}, sem código de envio.`);
      p.lemb2 = new Date().toISOString(); await cpGravar(env, p);
    }
  }
}
// A vendedora já não tem a peça vendida (23/12/2026): reembolsa a cliente sozinho (a encomenda toda, se for só esta peça;
// senão só esta peça), tira a peça do closet, pede desculpa à cliente com sugestões e avisa a vendedora e a Marianna.
async function closetSemPecaAuto(env, p) {
  if (!env.STRIPE_KEY || !p.venda || !p.venda.ses) return null;
  const ses = await stp(env, "checkout/sessions/" + p.venda.ses), r = await resumoEncomenda(env, ses);
  if (!r.pi) return null;
  const est = JSON.parse((await env.LIMITS.get("enc:" + ses.id)) || "{}");
  const ids = String((ses.metadata && ses.metadata.pecas) || "").split(",").filter(Boolean), so = ids.length <= 1;
  const ppMap = portesPorPeca(ses.metadata), peca = `${p.marca} – ${p.nome}`, eurf = v => v.toFixed(2).replace(".", ",") + " €";
  let valor;
  if (so) { valor = r.total; if (r.reembolso !== "total") await stp(env, "refunds", "POST", { payment_intent: r.pi, reason: "requested_by_customer", "metadata[motivo]": "a vendedora já não tinha a peça (automático)" }); est.reembolso = "total"; est.cancelada = new Date().toISOString(); await pcLibertar(env, ses); }
  else { valor = Math.round(((p.venda.valor || 0) + (ppMap ? (p.venda.portes || 0) : 0) + (p.venda.verif || 0)) * 100) / 100; if (!(valor > 0)) return null;
    await stp(env, "refunds", "POST", { payment_intent: r.pi, amount: String(Math.round(valor * 100)), reason: "requested_by_customer", "metadata[motivo]": "a vendedora já não tinha a peça " + p.id + " (automático)" });
    est.parciais = (est.parciais || []).concat([{ peca: p.id, valor, data: new Date().toISOString() }]); }
  await env.LIMITS.put("enc:" + ses.id, JSON.stringify(est));
  const v4 = (parseInt(String((p.contrato || {}).v || "")) || 0) >= 4;
  p.st = "retirada"; p.cancelVend = (p.cancelVend || []).concat([{ ses: ses.id, ref: r.ref, data: new Date().toISOString(), v4, valor }]); delete p.venda; delete p.lemb1; delete p.lemb2; await cpGravar(env, p); await limparCacheEstado();
  let n = 1; try { const vv = await vendLer(env, p.email); if (vv) { vv.cancelamentos = (vv.cancelamentos || 0) + 1; n = vv.cancelamentos; await env.LIMITS.put("vend:" + p.email, JSON.stringify(vv)); } } catch (e) {}
  let sug = ""; try { sug = await sugestoesHtml(env, p); } catch (e) {}
  if (r.email) await mail(env, r.email, "Pedimos desculpa: " + (so ? "a sua encomenda foi cancelada" : "uma peça da sua encomenda foi cancelada") + " · " + r.ref, moldura("Pedimos desculpa", `<p>Olá!</p><p>Pedimos muita desculpa: a peça <b>${esc(peca)}</b>, de um closet de uma vendedora, afinal já não estava disponível.</p><p>${so ? `Cancelámos a encomenda ${esc(r.ref)} e fizemos o reembolso total de <b>${eurf(valor)}</b>.` : `Tirámos esta peça da encomenda ${esc(r.ref)} e devolvemos <b>${eurf(valor)}</b>. As outras peças seguem normalmente.`} O valor aparece no extrato em 5 a 10 dias úteis.</p>${sug}<p>Obrigada pela compreensão,<br>Marianna, do Bendito Closet</p>`), `Pedimos desculpa: ${peca} já não estava disponível. Reembolso de ${eurf(valor)} (encomenda ${r.ref}).`);
  await mail(env, p.email, "Venda cancelada: não envie a peça · " + peca, moldura("Venda cancelada", `<p>Olá${p.donaNome ? ", " + esc(String(p.donaNome).split(" ")[0]) : ""}!</p><p>Obrigada por avisar. A venda de <b>${esc(peca)}</b> foi cancelada, a cliente foi reembolsada e a peça saiu do seu closet. <b>Não envie nada.</b></p>${v4 ? "<p>Como previsto no contrato, a taxa do pagamento que não é devolvida no reembolso fica a seu cargo e será descontada de pagamentos futuros.</p>" : ""}<p>Para não voltar a acontecer, quando vender uma peça noutro lado retire-a logo do seu closet em benditocloset.pt/vender.</p>`), `A venda de ${peca} foi cancelada e a cliente reembolsada. Não envie nada.`);
  await mail(env, "ola@benditocloset.pt", "Feito sozinho: venda cancelada e reembolsada · " + peca, moldura("Venda de closet cancelada", `<p><b>${esc(peca)}</b> · encomenda ${esc(r.ref)}<br>Vendedora: ${esc(p.donaNome || "")} (${esc(p.email)})</p><p>A vendedora avisou que já não tinha a peça. O site ${so ? "cancelou a encomenda e devolveu" : "tirou a peça da encomenda e devolveu"} <b>${eurf(valor)}</b> à cliente, pediu-lhe desculpa com sugestões e tirou a peça do closet. Não precisa de fazer nada.</p><p>É o ${n}.º cancelamento desta vendedora por não ter a peça.${v4 ? " Pelo contrato (versão 4), ela paga a taxa da Stripe que não foi devolvida." : ""}${n >= 2 ? " <b>Já aconteceu mais de uma vez: pode fechar o closet dela.</b>" : ""}</p>`), `Feito sozinho: ${peca} cancelada, ${eurf(valor)} devolvidos à cliente (${r.ref}). ${n}.º cancelamento desta vendedora.`);
  return { so, valor };
}
// Verificação Bendito: a peça não corresponde à descrição. Reembolsa a cliente (peça, portes e verificação; a encomenda toda se for só esta peça),
// tira a peça do closet e avisa a cliente, a vendedora e a Marianna. A peça fica com a Marianna até combinar a devolução com a vendedora.
async function closetVerifFalhou(env, p, motivo) {
  if (!env.STRIPE_KEY || !p.venda || !p.venda.ses) return null;
  const ses = await stp(env, "checkout/sessions/" + p.venda.ses), r = await resumoEncomenda(env, ses);
  if (!r.pi) return null;
  const est = JSON.parse((await env.LIMITS.get("enc:" + ses.id)) || "{}");
  const ids = String((ses.metadata && ses.metadata.pecas) || "").split(",").filter(Boolean), so = ids.length <= 1;
  const ppMap = portesPorPeca(ses.metadata), peca = `${p.marca} – ${p.nome}`, eurf = v => v.toFixed(2).replace(".", ",") + " €", agora = new Date().toISOString();
  let valor;
  if (so) { valor = r.total; if (r.reembolso !== "total") await stp(env, "refunds", "POST", { payment_intent: r.pi, reason: "requested_by_customer", "metadata[motivo]": "não passou na Verificação Bendito" }); est.reembolso = "total"; est.cancelada = agora; await pcLibertar(env, ses); }
  else { valor = Math.round(((p.venda.valor || 0) + (ppMap ? (p.venda.portes || 0) : 0) + (p.venda.verif || 0)) * 100) / 100; if (!(valor > 0)) return null;
    await stp(env, "refunds", "POST", { payment_intent: r.pi, amount: String(Math.round(valor * 100)), reason: "requested_by_customer", "metadata[motivo]": "não passou na Verificação Bendito " + p.id });
    est.parciais = (est.parciais || []).concat([{ peca: p.id, valor, data: agora }]); }
  await env.LIMITS.put("enc:" + ses.id, JSON.stringify(est));
  const portesVend = p.venda.portes || 0;
  p.st = "retirada"; p.verif = { estado: "nao", data: agora, motivo }; p.verifFalhou = (p.verifFalhou || []).concat([{ ses: ses.id, ref: r.ref, data: agora, motivo, valor }]); delete p.venda; delete p.lemb1; delete p.lemb2; await cpGravar(env, p); await limparCacheEstado();
  let sug = ""; try { sug = await sugestoesHtml(env, p); } catch (e) {}
  const mot = motivo ? `<p><b>O que encontrámos:</b> ${esc(motivo)}</p>` : "";
  if (r.email) await mail(env, r.email, "A peça não passou na Verificação Bendito · " + r.ref, moldura("Não passou na verificação", `<p>Olá${r.nome ? ", " + esc(r.nome.split(" ")[0]) : ""}!</p><p>Recebemos <b>${esc(peca)}</b> para a Verificação Bendito e ela não estava como descrita no site, por isso não a enviamos.</p>${mot}<p>${so ? `Cancelámos a encomenda ${esc(r.ref)} e devolvemos tudo: <b>${eurf(valor)}</b>.` : `Tirámos esta peça da encomenda ${esc(r.ref)} e devolvemos <b>${eurf(valor)}</b> (peça, portes e verificação). As outras peças seguem normalmente.`} O valor aparece no extrato em 5 a 10 dias úteis.</p>${sug}<p>Obrigada pela confiança,<br>Marianna, do Bendito Closet</p>`), `A peça ${peca} não passou na Verificação Bendito. Devolvemos ${eurf(valor)} (encomenda ${r.ref}).`);
  await mail(env, p.email, "A sua peça não passou na Verificação Bendito · " + peca, moldura("Não passou na verificação", `<p>Olá${p.donaNome ? ", " + esc(String(p.donaNome).split(" ")[0]) : ""}!</p><p>Recebemos <b>${esc(peca)}</b> e, na verificação, a peça não correspondia à descrição do site.</p>${mot}<p>Por isso a venda foi cancelada e a cliente foi reembolsada. A peça saiu do seu closet e está connosco: vamos falar consigo para combinar a devolução. Pode responder a este e-mail.</p>`), `A sua peça ${peca} não passou na Verificação Bendito${motivo ? " (" + motivo + ")" : ""}. A venda foi cancelada e a cliente reembolsada. Vamos combinar consigo a devolução da peça.`, "ola@benditocloset.pt");
  await mail(env, "ola@benditocloset.pt", "Feito: não passou na verificação e reembolsada · " + peca, moldura("Não passou na verificação", `<p><b>${esc(peca)}</b> · encomenda ${esc(r.ref)}<br>Vendedora: ${esc(p.donaNome || "")} (${esc(p.email)})</p>${mot}<p>O site ${so ? "cancelou a encomenda e devolveu" : "tirou a peça da encomenda e devolveu"} <b>${eurf(valor)}</b> à cliente e tirou a peça do closet. A vendedora foi avisada.</p><p><b>Falta só:</b> combinar com a vendedora a devolução da peça (ela pagou ${eurf(portesVend)} de portes para a enviar até si).</p>`), `${peca} não passou na verificação: ${eurf(valor)} devolvidos à cliente (${r.ref}). Falta combinar a devolução da peça com a vendedora.`);
  return { so, valor };
}
// Sugestões de peças parecidas para o e-mail de desculpas (23/12/2026)
async function sugestoesHtml(env, p) {
  const P = await pecasDoSite(env), cat = String(p.cat || "").toLowerCase();
  let l = Object.entries(P).filter(([id, x]) => x.status === "disponivel" && x.foto && !x.closet);
  const mesma = l.filter(([id, x]) => String(x.cat || "").toLowerCase() === cat); if (mesma.length >= 3) l = mesma;
  l.sort((a, b) => Math.abs(a[1].preco - p.preco) - Math.abs(b[1].preco - p.preco));
  const t = l.slice(0, 3); if (!t.length) return "";
  return `<p>Talvez goste destas, à venda na loja:</p><table role="presentation" style="width:100%;border-collapse:collapse"><tr>${t.map(([id, x]) => `<td style="width:33%;padding:4px;vertical-align:top;text-align:center"><a href="https://benditocloset.pt/?peca=${encodeURIComponent(id)}" style="color:#1C1517;text-decoration:none"><img src="https://benditocloset.pt/${esc(x.foto)}" alt="" style="width:100%;max-width:170px;border-radius:6px"><br><span style="font-size:13px">${esc(x.marca)} – ${esc(x.nome)}<br><b>${esc(String(x.preco))} €</b></span></a></td>`).join("")}</tr></table>`;
}
// «Ainda tem esta peça?» (23/12/2026): de 15 em 15 dias a vendedora confirma; sem resposta em 3 dias, a peça fica em pausa
const AINDA_DIAS = 15, AINDA_PRAZO = 3;
const aindaUrl = async (env, p) => W + "/closet/tenho/" + p.id + "?t=" + (await hmac(env, "tenho:" + p.id)).slice(0, 32);
async function closetAindaTem(env, p) {
  if (!p.email) return;
  const dias = iso => (Date.now() - Date.parse(iso)) / 864e5, peca = `${p.marca} – ${p.nome}`, nome = p.donaNome ? ", " + esc(String(p.donaNome).split(" ")[0]) : "";
  if (p.st === "aprovada" && !p.perguntado && dias(p.confirmado || p.criado) >= AINDA_DIAS) {
    const u = await aindaUrl(env, p);
    await mail(env, p.email, "Ainda tem esta peça? · " + peca, moldura("Ainda tem esta peça?", `<p>Olá${nome}!</p><p>A sua peça <b>${esc(peca)}</b> continua à venda no seu closet do Bendito. Ainda a tem?</p><p style="margin:18px 0"><a href="${u}" style="background:#9E1420;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none;font-weight:600">Responder</a></p><p>Se não responder em ${AINDA_PRAZO} dias, a peça fica em pausa até confirmar. Se já a vendeu noutro lado, retire-a da loja, para nenhuma cliente pagar por uma peça que já não existe.</p>`), `A sua peça ${peca} continua à venda no Bendito. Ainda a tem? Responda aqui: ${u}\nSem resposta em ${AINDA_PRAZO} dias, a peça fica em pausa.`);
    p.perguntado = new Date().toISOString(); await cpGravar(env, p); return;
  }
  if (p.st === "aprovada" && p.perguntado && dias(p.perguntado) >= AINDA_PRAZO) {
    p.st = "pendente"; p.pausa = "Confirme que ainda tem esta peça para ela voltar à loja."; p.pausaConf = true; await cpGravar(env, p); await limparCacheEstado();
    const u = await aindaUrl(env, p);
    await mail(env, p.email, "A sua peça ficou em pausa · " + peca, moldura("Peça em pausa", `<p>Olá${nome}!</p><p>Como não recebemos resposta, a peça <b>${esc(peca)}</b> ficou em pausa e não aparece na loja.</p><p>Se ainda a tem, confirme aqui e ela volta à venda na hora:</p><p style="margin:18px 0"><a href="${u}" style="background:#9E1420;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none;font-weight:600">Ainda tenho esta peça</a></p>`), `A peça ${peca} ficou em pausa. Se ainda a tem, confirme aqui: ${u}`);
  }
}
async function closetTenho(req, env, url) {
  const m = url.pathname.match(/^\/closet\/tenho\/(c-[a-z0-9-]{3,60})$/), p = m ? await cpLer(env, m[1]) : null;
  const pag = (t, h) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${t} · Bendito Closet</title><style>body{font:16px/1.55 -apple-system,Segoe UI,sans-serif;color:#1C1517;background:#F7F3EC;max-width:520px;margin:0 auto;padding:28px 20px}h1{font:600 26px Georgia,serif;color:#9E1420}button{display:block;width:100%;min-height:50px;margin:12px 0;border-radius:999px;font:600 16px sans-serif;cursor:pointer}.s{background:#9E1420;color:#fff;border:0}.n{background:#fff;color:#1C1517;border:2px solid #1C1517}</style><h1>${t}</h1>${h}`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  if (!p || !p.email || url.searchParams.get("t") !== (await hmac(env, "tenho:" + p.id)).slice(0, 32)) return pag("Link inválido", "<p>Este link já não é válido. Entre em benditocloset.pt/vender para ver as suas peças.</p>");
  const peca = esc(`${p.marca} – ${p.nome}`);
  if (req.method === "POST") {
    let a = ""; try { a = String((await req.formData()).get("a") || ""); } catch (e) {}
    if (a === "sim" && (p.st === "aprovada" || (p.st === "pendente" && p.pausaConf))) {
      p.confirmado = new Date().toISOString(); delete p.perguntado;
      if (p.pausaConf) { p.st = "aprovada"; delete p.pausa; delete p.pausaConf; }
      await cpGravar(env, p); await limparCacheEstado();
      return pag("Obrigada!", `<p><b>${peca}</b> continua à venda no seu closet. Voltamos a perguntar daqui a ${AINDA_DIAS} dias.</p>`);
    }
    if (a === "nao" && (p.st === "aprovada" || p.st === "pendente")) {
      p.st = "retirada"; delete p.perguntado; delete p.pausaConf; await cpGravar(env, p); await limparCacheEstado();
      return pag("Peça retirada", `<p><b>${peca}</b> saiu da loja. Obrigada por avisar!</p>`);
    }
    return pag("Já está tratado", "<p>Esta peça já não está à venda. Veja as suas peças em benditocloset.pt/vender.</p>");
  }
  if (!(p.st === "aprovada" || (p.st === "pendente" && p.pausaConf))) return pag("Já está tratado", "<p>Esta peça já não está à venda. Veja as suas peças em benditocloset.pt/vender.</p>");
  return pag("Ainda tem esta peça?", `<p><b>${peca}</b> · ${esc(String(p.preco))} €</p><img src="${fotoUrl(p.id, 0)}" alt="" style="width:100%;max-width:260px;border-radius:8px"><form method="post"><button class="s" name="a" value="sim">Sim, ainda tenho</button><button class="n" name="a" value="nao" onclick="return confirm('Retirar a peça da loja?')">Já não tenho: retirar da loja</button></form>`);
}

// Denúncia de anúncio de closet (22/12/2026): chega por e-mail à Marianna, que decide se tira a peça
async function closetDenuncia(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const MOT = { foto: "As fotos não correspondem à peça", falsa: "Pode ser falsificada", desc: "A descrição engana", outro: "Outro motivo" };
  const id = String(b.id || "").slice(0, 80), mot = String(b.motivo || ""), txt = String(b.texto || "").trim().slice(0, 600);
  if (!MOT[mot] || !/^[a-z0-9-]{2,80}$/i.test(id)) return j({ error: "dados" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10), k = `den:${day}:${ip}`, n = +((await env.LIMITS.get(k)) || 0);
  if (n >= 5 || await env.LIMITS.get(`den1:${id}:${ip}`)) return j({ ok: true });
  const p = await cpLer(env, id); if (!p) return j({ error: "peca" }, 404);
  await env.LIMITS.put(k, String(n + 1), { expirationTtl: 172800 }); await env.LIMITS.put(`den1:${id}:${ip}`, "1", { expirationTtl: 604800 });
  const peca = `${p.marca} – ${p.nome}`;
  await mail(env, "ola@benditocloset.pt", "Denúncia de anúncio: " + peca, moldura("Denúncia de anúncio", `<p><b>${esc(peca)}</b> · ${esc(String(p.preco))} €<br>Closet: ${esc(p.nick || "")} · ${esc(p.donaNome || "")} (${esc(p.email || "")})</p><p><b>Motivo:</b> ${esc(MOT[mot])}${txt ? `<br><b>O que a pessoa escreveu:</b> ${esc(txt)}` : ""}</p><p>Veja a peça em benditocloset.pt/?peca=${esc(id)}. Se não servir, tire-a do site na Gestão da loja (Abra o seu closet → Tirar do site); a vendedora recebe o motivo por e-mail.</p>`), `Denúncia: ${peca}\nMotivo: ${MOT[mot]}${txt ? "\nTexto: " + txt : ""}\nPeça: benditocloset.pt/?peca=${id}`);
  return j({ ok: true });
}
async function cpTodas(env) {
  const out = []; let cursor;
  do { const l = await env.LIMITS.list({ prefix: "cp:", cursor }); for (const k of l.keys) { const p = await cpLer(env, k.name.slice(3)); if (p) out.push(p); } cursor = l.list_complete ? null : l.cursor; } while (cursor);
  return out.sort((a, b) => (b.criado || "").localeCompare(a.criado || ""));
}
function cpParaLoja(p) {
  const det = [p.detalhe, p.tam ? "tamanho " + p.tam : "", (p.estado || "").toLowerCase(), "do " + (p.nick || "closet")].filter(Boolean).join(" · ");
  return { id: p.id, cat: p.cat, marca: p.marca, nome: p.nome, tam: p.tam || "", detalhe: det, preco: p.preco, foto: fotoUrl(p.id, 0, p.v), fotos: Array.from({ length: p.nf || 1 }, (_, i) => fotoUrl(p.id, i, p.v)), closet: p.k, self: 1, novo: p.criado || "" };
}
/* Peças aprovadas, no formato da lista PECAS do site */
// Só entram na loja peças de vendedoras com IBAN válido (17/12/2026)
// Closets abertos a partir de 27/12/2026 só aparecem com foto de perfil (foto obrigatória); os mais antigos continuam como estavam
const ROSTO_DESDE = "2026-12-27";
const vendVisivel = v => !!(v && ibanOk(v.iban || "") && !v.rostoRecusado && (v.rosto || String(v.desde || "") < ROSTO_DESDE));
async function cpAprovadas(env) { const ok = {}; const out = [];
  for (const p of await cpTodas(env)) { if (!cpNaLoja(p)) continue; if (!(p.email in ok)) { const v = await vendLer(env, p.email); ok[p.email] = vendVisivel(v); } if (ok[p.email] || p.st === "vendida") out.push(p); }
  return out.map(p => Object.assign(cpParaLoja(p), { status: p.st === "vendida" ? "vendido" : "disponivel" })); }
/* Lista as peças de closets numa encomenda */
async function cpDaEncomenda(env, ses) { const out = []; for (const cid of String((ses.metadata && ses.metadata.pecas) || "").split(",").filter(x => /^c-/.test(x))) { const p = await cpLer(env, cid); if (p) out.push(p); } return out; }

// IBAN com verificação dos dígitos de controlo (mod 97)
function ibanOk(iban) {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return false;
  const r = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55));
  let m = 0; for (const ch of r) m = (m * 10 + +ch) % 97; return m === 1;
}
const nomeBonito = n => { const p = String(n || "").trim().split(/\s+/)[0] || ""; return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase(); };
const rostoUrl = (k, v) => `${W}/closet/rosto/${k}?v=${v}`;
async function closetRosto(env, url) {
  const m = url.pathname.match(/^\/closet\/rosto\/([a-z0-9-]{2,40})$/); if (!m) return new Response("", { status: 404 });
  const bin = await env.LIMITS.get("vrosto:" + m[1], "arrayBuffer"); if (!bin) return new Response("", { status: 404 });
  return new Response(bin, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400", "Access-Control-Allow-Origin": "*" } });
}
/* Closets com peças à venda, para a página inicial */
// Mudanças de nome de closet pedidas pela dona da loja (18/12/2026): aplicadas uma vez, no perfil, no registo do closet e nas peças
const NICK_DONA = { "dani-schutte": "Closet da Dani Schutte" };
// Nome público do closet: sempre «Closet da/do <apelido>», nunca o nome verdadeiro
const NICK_SOLTAS = new Set(["club","chic","atelier","vintage","glam","boutique","maison","studio","edit","closet","the","de","da","do","das","dos"]);
const NICK_FEM = new Set(["perola","seda","lua","rosa","cereja","malva","salvia","camelia","violeta","canela","safira","jade","paloma","flor","estrela","bela","luna","pantera","gata","diva","princesa","rainha","mel","luz","ines","isabel","raquel","beatriz","alice","nicole","simone","denise","leonor","matilde","irene","iris","carmen","ruth","michele","michelle"]);
const semAc = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function artigoDe(t) { const w = semAc(t).trim().split(/\s+/)[0] || ""; return (/a$/.test(w) || NICK_FEM.has(w)) ? "da" : "do"; }
function apelidoDe(nick) { let t = String(nick || "").replace(/\s+/g, " ").trim().replace(/^closet\s+(d[aoe]s?\s+)?/i, ""); const ws = t.split(" ").filter(w => !NICK_SOLTAS.has(semAc(w))); return (ws.length ? ws : t.split(" ")).join(" "); }
function temNomeReal(apelido, nome) { const a = semAc(apelido); return semAc(nome).split(/[^a-z]+/).some(w => w.length >= 3 && new RegExp("(^|[^a-z])" + w + "($|[^a-z])").test(a)); }
function nickPublico(apelido, art) { return "Closet " + (art === "da" || art === "do" ? art : artigoDe(apelido)) + " " + apelido; }

// Fotos de modelo preparadas pelo Bendito para peças dos closets: entram sozinhas como capa (as fotos da vendedora ficam)
const FOTOS_MODELO = [
  { k: "fm:hossin-marisa", email: "marisasantos@sapo.pt", marca: /hossin/i, url: "https://benditocloset.pt/img/closets/hossin-kispo-azul-modelo.jpg" },
  { k: "fm:paloma-cano", email: "elsacfigueira@gmail.com", nome: /cano alto/i, url: "https://benditocloset.pt/img/closets/paloma-botas-cano-alto-modelo.jpg" },
  { k: "fm:paloma-quentes", email: "elsacfigueira@gmail.com", nome: /botas quentes/i, url: "https://benditocloset.pt/img/closets/paloma-botas-quentes-modelo.jpg" },
  { k: "fm:paloma-camisolao", email: "elsacfigueira@gmail.com", nome: /camisol/i, url: "https://benditocloset.pt/img/closets/paloma-camisolao-amarelo-modelo.jpg" },
  { k: "fm:caramelo-sweat", email: "fernando6_marques@hotmail.com", nome: /sweat/i, url: "https://benditocloset.pt/img/closets/caramelo-sweat-imperio-modelo.jpg" }
];
async function fotosModeloAuto(env) {
  for (const fm of FOTOS_MODELO) {
    try {
      if (await env.LIMITS.get(fm.k)) continue;
      const p = (await cpDe(env, fm.email)).find(x => (fm.marca ? fm.marca.test(x.marca || "") : true) && (fm.nome ? fm.nome.test(x.nome || "") : true) && ["aprovada", "pendente"].includes(x.st));
      if (!p) continue;
      const r = await fetch(fm.url); if (!r.ok) continue;
      const bin = await r.arrayBuffer(); if (bin.byteLength < 5000) continue;
      const n = p.nf || 1; if (n >= CLOSET_MAX_FOTOS) continue;
      const a = await env.LIMITS.getWithMetadata(`cpimg:${p.id}:0`, "arrayBuffer");
      if (a.value) await env.LIMITS.put(`cpimg:${p.id}:${n}`, a.value, { metadata: a.metadata || { t: "image/jpeg" } });
      await env.LIMITS.put(`cpimg:${p.id}:0`, bin, { metadata: { t: "image/jpeg" } });
      p.nf = n + 1; p.v = (p.v || 0) + 1; p.fotoModelo = new Date().toISOString(); await cpGravar(env, p);
      await env.LIMITS.put(fm.k, p.id); await limparCacheEstado();
    } catch (e) {}
  }
}
const APELIDOS_LIVRES = ["Pérola", "Camélia", "Safira", "Violeta", "Canela", "Malva", "Seda", "Jade", "Magnólia", "Gardénia", "Orquídea", "Coral"];
function apelidoLivre(k) { let h = 0; for (const ch of String(k)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return APELIDOS_LIVRES[h % APELIDOS_LIVRES.length]; }
async function closetNicksFix2(env) {
  try {
    if (await env.LIMITS.get("mig:nickcl2")) return;
    let cur; do { const l = await env.LIMITS.list({ prefix: "consigna:", cursor: cur }); cur = l.list_complete ? null : l.cursor;
      for (const key of l.keys) { const k = key.name.slice(9); if (NICK_DONA[k]) continue;
        const d = JSON.parse((await env.LIMITS.get(key.name)) || "null"); if (!d || !d.self || d.nick !== "Closet da Bendita") continue;
        const nick = nickPublico(apelidoLivre(k)); d.nick = nick; await env.LIMITS.put(key.name, JSON.stringify(d));
        const v = await vendLer(env, d.email); if (v) { v.nick = nick; await env.LIMITS.put("vend:" + d.email, JSON.stringify(v)); }
        for (const pc of await cpDe(env, d.email)) { pc.nick = nick; await cpGravar(env, pc); } }
    } while (cur);
    await env.LIMITS.put("mig:nickcl2", new Date().toISOString()); await limparCacheEstado();
  } catch (e) {}
}
async function closetNicksAuto(env) {
  try {
    if (await env.LIMITS.get("mig:nickcl1")) return;
    let cur; do { const l = await env.LIMITS.list({ prefix: "consigna:", cursor: cur }); cur = l.list_complete ? null : l.cursor;
      for (const key of l.keys) { const k = key.name.slice(9); if (NICK_DONA[k]) continue;
        const d = JSON.parse((await env.LIMITS.get(key.name)) || "null"); if (!d || !d.self || !d.nick || /^closet\s+d[ao]\s/i.test(d.nick)) continue;
        let ap = apelidoDe(d.nick); if (temNomeReal(ap, d.nome)) ap = apelidoLivre(k);
        const nick = nickPublico(ap.charAt(0).toUpperCase() + ap.slice(1));
        d.nick = nick; await env.LIMITS.put(key.name, JSON.stringify(d));
        const v = await vendLer(env, d.email); if (v) { v.nick = nick; await env.LIMITS.put("vend:" + d.email, JSON.stringify(v)); }
        for (const pc of await cpDe(env, d.email)) { pc.nick = nick; await cpGravar(env, pc); } }
    } while (cur);
    await env.LIMITS.put("mig:nickcl1", new Date().toISOString()); await limparCacheEstado();
  } catch (e) {}
}

async function nicksDaDona(env) {
  for (const [k, nick] of Object.entries(NICK_DONA)) {
    try {
      if (await env.LIMITS.get("nickfix:" + k) === nick) continue;
      const d = JSON.parse((await env.LIMITS.get("consigna:" + k)) || "null"); if (!d || !d.email) continue;
      d.nick = nick; await env.LIMITS.put("consigna:" + k, JSON.stringify(d));
      const v = await vendLer(env, d.email); if (v) { v.nick = nick; await env.LIMITS.put("vend:" + d.email, JSON.stringify(v)); }
      for (const pc of await cpDe(env, d.email)) { pc.nick = nick; await cpGravar(env, pc); }
      await limparCacheEstado();
      await env.LIMITS.put("nickfix:" + k, nick);
    } catch (e) {}
  }
  await closetNicksAuto(env);
  await closetNicksFix2(env);
  await fotosModeloAuto(env);
}
async function closetLista(env, j) {
  await nicksDaDona(env);
  const por = new Map();
  for (const p of await cpTodas(env)) if (p.st === "aprovada" && cpNaLoja(p) && p.k) por.set(p.k, (por.get(p.k) || 0) + 1);
  /* 31/12/2026 (pedido da Marianna): aparecem todos os closets abertos, mesmo sem peças. Só conta peças quando a página do closet também as mostra (IBAN e foto de perfil em ordem). */
  const chaves = []; let cur;
  do { const l = await env.LIMITS.list({ prefix: "consigna:", cursor: cur }); for (const x of l.keys) chaves.push(x.name.slice(9)); cur = l.list_complete ? null : l.cursor; } while (cur);
  const out = (await Promise.all(chaves.map(async k => {
    let d = null; try { d = JSON.parse((await env.LIMITS.get("consigna:" + k)) || "null"); } catch (e) {}
    if (!d || !d.self || !d.nick) return null;
    const n = por.get(k) || 0, conta = n && (!d.email || vendVisivel(await vendLer(env, d.email)));
    return { k, nome: d.nick, rosto: d.rosto ? rostoUrl(k, d.rosto) : "", n: conta ? n : 0 };
  }))).filter(Boolean);
  return new Response(JSON.stringify({ closets: out.sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome)) }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=120" } });
}

// ===== Perfis e "Seguir" (como na Vinted): todas as pessoas têm @ e podem seguir-se =====
const RESERVADOS = new Set(["benditocloset", "bendito", "admin", "ola", "dona", "marianna", "loja"]);
async function handleDe(env, email, criar) {
  const v = await vendLer(env, email); if (v && v.k) return v.k;          // quem tem closet usa o endereço do closet
  if (email === "ola@benditocloset.pt") return "benditocloset";
  const c = JSON.parse((await env.LIMITS.get("cli:" + email)) || "{}"); if (c.handle) return c.handle;
  if (!criar) return "";
  const base = (slug(String(c.nome || "").split(" ")[0] || email.split("@")[0]) || "cliente").slice(0, 16);
  let h = base, i = 0;
  while (RESERVADOS.has(h) || (await env.LIMITS.get("nick:" + h)) || (await env.LIMITS.get("consigna:" + h))) h = base + "-" + String(100 + Math.floor(Math.random() * 900)) + (i++ > 5 ? i : "");
  c.handle = h; await env.LIMITS.put("cli:" + email, JSON.stringify(c)); await env.LIMITS.put("nick:" + h, email);
  return h;
}
async function segLer(env, k) { try { return JSON.parse((await env.LIMITS.get(k)) || "[]"); } catch (e) { return []; } }
async function perfilInfo(env, h) {
  if (h === "benditocloset") return { h, nome: "Bendito Closet", rosto: "https://benditocloset.pt/img/favicon-192.png", loja: true, pecas: [] };
  const d = JSON.parse((await env.LIMITS.get("consigna:" + h)) || "null");
  if (d && d.self) {
    let pcs = (d.email ? await cpDe(env, d.email) : []).filter(p => p.k === h && cpNaLoja(p));
    if (d.email && !vendVisivel(await vendLer(env, d.email))) pcs = pcs.filter(p => p.st === "vendida");
    const vend = new Set(); try { const m = await pcsLer(env); for (const p of pcs) if (m[p.id] && m[p.id].v) vend.add(p.id); } catch (e) {}
    return { h, nome: d.nick || "Closet", rosto: d.rosto ? rostoUrl(h, d.rosto) : "", closet: true,
      pecas: pcs.map(p => Object.assign(cpParaLoja(p), { status: (p.st === "vendida" || vend.has(p.id)) ? "vendido" : "disponivel" })) };
  }
  const email = await env.LIMITS.get("nick:" + h); if (!email) return null;
  const c = JSON.parse((await env.LIMITS.get("cli:" + email)) || "{}");
  return { h, nome: String(c.nome || "").split(" ")[0] || h, rosto: "", pecas: [] };
}
async function perfilVer(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const h = String(b.u || "").toLowerCase(); if (!/^[a-z0-9-]{2,40}$/.test(h)) return j({ error: "dados" }, 400);
  await nicksDaDona(env);
  const info = await perfilInfo(env, h); if (!info) return j({ error: "nao_existe" }, 404);
  const seguidores = await segLer(env, "segd:" + h);
  let euSigo = false, eu = "";
  const email = b.sessao ? await quem(env, b.sessao) : "";
  if (email) { eu = await handleDe(env, email, false); euSigo = (await segLer(env, "seg:" + email)).includes(h); }
  const segue = (await (async () => { const em = h === "benditocloset" ? "ola@benditocloset.pt" : (JSON.parse((await env.LIMITS.get("consigna:" + h)) || "{}").email || (await env.LIMITS.get("nick:" + h)) || ""); return em ? (await segLer(env, "seg:" + em)).length : 0; })());
  return j(Object.assign(info, { seguidores: seguidores.length, aSeguir: segue, euSigo, eu, souEu: eu === h }));
}
async function seguir(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const h = String(b.u || "").toLowerCase(); if (!/^[a-z0-9-]{2,40}$/.test(h)) return j({ error: "dados" }, 400);
  if (!(await perfilInfo(env, h))) return j({ error: "nao_existe" }, 404);
  const eu = await handleDe(env, email, true); if (eu === h) return j({ error: "proprio" }, 400);
  let meus = await segLer(env, "seg:" + email), deles = await segLer(env, "segd:" + h);
  meus = meus.filter(x => x !== h); deles = deles.filter(x => x.e !== email);
  if (b.on) { meus.unshift(h); deles.unshift({ h: eu, e: email, d: Date.now() }); }
  await env.LIMITS.put("seg:" + email, JSON.stringify(meus.slice(0, 2000)));
  await env.LIMITS.put("segd:" + h, JSON.stringify(deles.slice(0, 20000)));
  return j({ ok: true, euSigo: !!b.on, seguidores: deles.length });
}
async function perfilEu(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  await nicksDaDona(env);
  const h = await handleDe(env, email, true), meus = await segLer(env, "seg:" + email), segd = await segLer(env, "segd:" + h);
  const lista = []; for (const x of meus.slice(0, 60)) { const i = await perfilInfo(env, x); if (i) lista.push({ h: x, nome: i.nome, rosto: i.rosto || "" }); }
  const seg = []; for (const x of segd.slice(0, 60)) { const i = await perfilInfo(env, x.h); if (i) seg.push({ h: x.h, nome: i.nome, rosto: i.rosto || "" }); }
  return j({ h, aSeguir: lista, seguidores: seg, nSeguidores: segd.length, nASeguir: meus.length });
}
// Quando um closet publica uma peça, avisa quem o segue
async function avisarSeguidores(env, k, nomeCloset, marca, nome, id) {
  try {
    const segd = await segLer(env, "segd:" + k);
    for (const x of segd.slice(0, 300)) {
      await mail(env, x.e, nomeCloset + " publicou uma peça nova no Bendito Closet", moldura("Peça nova num closet que segue",
        `<p><b>${esc(nomeCloset)}</b> acabou de publicar <b>${esc(marca)} – ${esc(nome)}</b>.</p><p style="margin:22px 0"><a href="https://benditocloset.pt/?peca=${encodeURIComponent(id)}" style="background:#1C1517;color:#fff;padding:11px 16px;text-decoration:none;display:inline-block">Ver a peça</a></p><p style="font-size:12px;color:#8a7d76">Recebe este e-mail porque segue @${esc(k)} no Bendito Closet. Para deixar de receber, abra benditocloset.pt/perfil/?u=${esc(k)} e toque em «A seguir».</p>`));
    }
  } catch (e) {}
}
async function vendLer(env, email) { try { return JSON.parse((await env.LIMITS.get("vend:" + email)) || "null"); } catch (e) { return null; } }

async function closetPerfil(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const nome = limpa(b.nome, 60), tel = limpa(b.tel, 25), morada = limpa(b.morada, 200), nif = limpa(b.nif, 20).replace(/\s/g, ""), iban = limpa(b.iban, 40).replace(/\s/g, "").toUpperCase();
  if (nome.length < 3 || !/^\+?[\d ]{9,20}$/.test(tel) || morada.length < 10) return j({ error: "dados" }, 400);
  if (!ibanOk(iban)) return j({ error: "iban" }, 400);
  const apelido = limpa(b.nick, 40).replace(/\s+/g, " ").trim().replace(/^closet\s+(d[aoe]s?\s+)?/i, "");
  if (!/^[\p{L}\p{N}][\p{L}\p{N} &'.-]{1,23}$/u.test(apelido)) return j({ error: "nick" }, 400);
  if (temNomeReal(apelido, nome)) return j({ error: "nick_nome" }, 400);
  const nick = nickPublico(apelido, b.art);
  let rosto = null;
  if (b.rosto) { const m = String(b.rosto).match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/); if (!m) return j({ error: "rosto" }, 400);
    rosto = Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)); if (rosto.length < 3000 || rosto.length > 1500000 || rosto[0] !== 0xFF || rosto[1] !== 0xD8) return j({ error: "rosto" }, 400); }
  if (!b.regras) return j({ error: "regras" }, 400);
  if (rosto) { const q = await qcRosto(env, rosto).catch(() => null); if (q && q.ok === false) return j({ error: "rosto_pol", motivo: limpa(q.motivo, 220) || "" }, 400); }
  let v = await vendLer(env, email), novo = false;
  if (!v) { novo = true;
    // o endereço do closet vem do apelido, nunca do nome verdadeiro
    let k = slug(nick), i = 1;
    while ((await env.LIMITS.get("consigna:" + k)) || (await env.LIMITS.get("nick:" + k)) || RESERVADOS.has(k)) k = slug(nick) + "-" + (++i);
    v = { k, desde: new Date().toISOString() };
  }
  if (!rosto && !v.rosto) return j({ error: "rosto_obr" }, 400);   // 27/12/2026: a foto do perfil passou a ser obrigatória
  const nickMudou = v.nick !== nick;
  Object.assign(v, { email, nome, nick, tel, morada, nif, iban, regras: new Date().toISOString() });
  if (rosto) { await env.LIMITS.put("vrosto:" + v.k, rosto); v.rosto = Date.now().toString(36); delete v.rostoRecusado; }
  await env.LIMITS.put("vend:" + email, JSON.stringify(v));
  { /* 2/1/2027: guardar o perfil não pode apagar a percentagem combinada (a Dani tem 60%, e o aviso de venda disse 82%) */
    let old = null; try { old = JSON.parse((await env.LIMITS.get("consigna:" + v.k)) || "null"); } catch (e) {}
    await env.LIMITS.put("consigna:" + v.k, JSON.stringify(Object.assign({}, old || {}, { nome, nick, email, pct: (old && old.pct) || (100 - CLOSET_COMISSAO), self: old && "self" in old ? old.self : true, rosto: v.rosto || "" }))); }
  if (nickMudou) { try { for (const p of await cpDe(env, email)) { p.nick = nick; await cpGravar(env, p); } await limparCacheEstado(); } catch (e) {} }
  if (novo) try { await mail(env, "ola@benditocloset.pt", "Novo closet aberto: " + nome, moldura("Novo closet aberto", `<p><b>${esc(nome)}</b> abriu um closet no Bendito com o nome <b>${esc(nick)}</b>.</p><p>E-mail: ${esc(email)}<br>Telemóvel: ${esc(tel)}<br>Closet: benditocloset.pt/closet/?d=${esc(v.k)}</p>`), `${nome} (${nick}) abriu um closet. E-mail: ${email}. Telemóvel: ${tel}.`); } catch (e) {}
  return j({ ok: true, perfil: v });
}

async function closetEu(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const v = await vendLer(env, email);
  const pecas = v ? (await cpDe(env, email)).map(p => ({ id: p.id, marca: p.marca, nome: p.nome, preco: p.preco, st: p.st, tam: p.tam || "", motivo: p.motivo || "", pausa: p.st === "pendente" ? (p.pausa || "") : "", semPeca: p.semPeca || null, perguntado: p.perguntado || null, pausaConf: !!p.pausaConf, com: comDe(p), foto: fotoUrl(p.id, 0), envio: p.envio || null, venda: p.venda || null, pago: p.pago || null, contrato: contratoUrl(p), recebido: p.recebido || null, devRecebida: p.devRecebida || null, devolucoes: (p.devolucoes || []).map(d => ({ portes: d.portes, pago: d.pago })), pagarEm: cpPagarEm(p) ? cpPagarEm(p).toISOString() : null })) : [];
  // Resumo do dinheiro, histórico de pagamentos e números de cada peça
  const din = { vendas: 0, vendido: 0, aReceber: 0, recebido: 0 }, pagamentos = [];
  for (const p of (v ? await cpDe(env, email) : [])) {
    const x = pecas.find(y => y.id === p.id); if (!x) continue;
    if (p.venda && p.st === "vendida") { const val = Math.round(((p.venda.parte || 0) + (p.venda.portes || 0)) * 100) / 100; din.vendas++; din.vendido += val; if (p.pago) { din.recebido += val; pagamentos.push({ data: p.pago, valor: val, desc: p.marca + " – " + p.nome }); } else din.aReceber += val; }
    for (const d of (p.devolucoes || [])) if (d.portes) { if (d.pago) { din.recebido += d.portes; pagamentos.push({ data: d.pago, valor: d.portes, desc: "Portes da devolução · " + p.marca + " – " + p.nome }); } else din.aReceber += d.portes; }
    const n = {}; for (const l of ["v", "s", "f"]) n[l] = +((await env.LIMITS.get("cpn:" + p.id + ":" + l)) || 0); x.num = n;
  }
  for (const k of ["vendido", "aReceber", "recebido"]) din[k] = Math.round(din[k] * 100) / 100;
  pagamentos.sort((a, b) => b.data.localeCompare(a.data));
  for (const x of pecas) if (x.st === "vendida" && x.venda && x.venda.ses) { try { const est = JSON.parse((await env.LIMITS.get("enc:" + x.venda.ses)) || "{}"); x.devPedida = est.devolucao === "pedida"; } catch (e) {} if (x.venda) x.venda = { valor: x.venda.valor, parte: x.venda.parte, portes: x.venda.portes, ref: x.venda.ref }; }
  return j({ din, pagamentos, email, perfil: v ? Object.assign({}, v, { rostoUrl: v.rosto ? rostoUrl(v.k, v.rosto) : "" }) : v, pecas, comissao: CLOSET_COMISSAO, loja: v ? "https://benditocloset.pt/closet/?d=" + v.k : "" });
}

// ===== Controlo de qualidade das fotos (22/12/2026), como a Vinted =====
// Cada peça nova passa por uma verificação automática das fotos. Se uma foto não cumprir o padrão do Bendito,
// o anúncio fica em pausa (st "pendente" + p.pausa), a vendedora recebe o motivo por e-mail e a Marianna decide na gestão
// (pode trocar as fotos e aprovar, ou recusar). Se a verificação falhar por erro técnico, a peça é publicada como antes.
function b64(bin) { let s = ""; for (let i = 0; i < bin.length; i += 32768) s += String.fromCharCode.apply(null, bin.subarray(i, i + 32768)); return btoa(s); }
const QC_TXT = (info, capa) => `You review listing photos for Bendito Closet, a curated second-hand fashion shop in Portugal with a high quality standard.
The seller says this listing is: category "${info.cat}", brand "${info.marca}", title "${info.nome}".
This is ${capa ? "the COVER photo (the first one buyers see)" : "one of the extra photos"}.
Reject (ok=false) only when there is a CLEAR problem:
1. It does not show a clothing item, shoes, bag or accessory, or it clearly shows a different kind of item than described.
2. It is a screenshot, a photo copied from a website or catalogue, or it has watermarks, logos of other sites or text written over it.
3. It is too dark, blurry or with strong yellow or orange light, so the colour and details cannot be seen.
4. ${capa ? "The WHOLE item is not visible: it is crumpled, rolled up, folded in a pile, cut off at the edges, or it is only a close-up of part of the item (just the fabric, the print, a collar or a corner), so a buyer cannot see what the whole piece looks like. The cover must show the entire item, laid flat, on a hanger or worn." : "The item is so crumpled or cut off that nothing useful can be seen."}
5. The background is messy or dirty (unmade bed, piles of clothes, dirty floor, clutter) and takes the attention away from the item.
These are fine: ${capa ? "the whole item worn by a person; the whole item on a hanger or laid flat; a plain tidy background." : "a close-up of the label, the fabric or a detail; the item worn by a person; a plain tidy background."}
Answer ONLY with JSON: {"ok":true} or {"ok":false,"motivo":"<one short, kind sentence in European Portuguese (Portugal), addressed to the seller as 'a sua foto', saying exactly what is wrong and how to fix it>"}`;
function qcLer(r) {
  let t = r && (r.response !== undefined ? r.response : r); if (t && typeof t === "object") return t;
  t = String(t || ""); const m = t.match(/\{[\s\S]*\}/); if (!m) return null;
  try { return JSON.parse(m[0]); } catch (e) { return null; }
}
async function qcUma(env, bin, info, capa) { return qcCorrer(env, bin, QC_TXT(info, capa)); }
// Foto de perfil (27/12/2026, pedido da Marianna): tem de ser uma foto real do rosto da vendedora
const QC_ROSTO = `You check the PROFILE photo of a seller on Bendito Closet, a second-hand fashion shop in Portugal. Buyers must see who is selling.
Accept (ok=true) only if the photo clearly shows the face of ONE real person (a selfie or a portrait), facing the camera, with the face visible, not too small, not too dark and not blurry.
Reject (ok=false) if: there is no human face; it shows a logo, text, an object, clothing, an animal, a landscape, a drawing, a cartoon, an avatar or a meme; the face is hidden (mask, big sunglasses covering the face, hand), cut off, very small or far away; there are several people; it is a screenshot or a photo of a famous person.
Answer ONLY with JSON: {"ok":true} or {"ok":false,"motivo":"<one short, kind sentence in European Portuguese (Portugal), addressed to the seller as 'a sua foto', saying what is wrong and how to fix it>"}`;
async function qcRosto(env, bin) { return env.AI ? qcCorrer(env, bin, QC_ROSTO) : null; }
// Selfie na capa (28/12/2026, pedido da Marianna): a peça fica em pausa até a Marianna pôr a foto de capa do Bendito.
// Sem e-mail de «pausa» à vendedora: quem troca a capa é a Marianna, e ao trocá-la a peça entra sozinha na loja.
const QC_SELFIE = `You check the COVER photo of a listing on Bendito Closet, a curated second-hand fashion shop.
Is this photo a SELFIE, meaning the person wearing the clothes is taking the photo of themselves?
It IS a selfie (answer ok=false) if: it is a mirror selfie (a mirror with the person holding a phone or camera, the phone is visible); or the person holds the camera at arm's length and their arm or shoulder is pulling towards the camera; or the face is partly hidden by the phone in a mirror.
It is NOT a selfie (answer ok=true) if: the item is laid flat, on a hanger or on a mannequin; or the person is photographed by someone else (no phone visible, no mirror, natural distance); or it is a studio or model photo.
When in doubt, answer ok=true.
Answer ONLY with JSON: {"ok":true} or {"ok":false}`;
async function qcSelfie(env, bin) { if (!env.AI || !bin) return false; const o = await qcCorrer(env, bin, QC_SELFIE).catch(() => null); return !!(o && o.ok === false); }
const PAUSA_REVISAO = "A sua peça está a ser revista pela equipa do Bendito e entra na loja assim que for aprovada.";
const PAUSA_SELFIE = "Foto de capa: é uma selfie. A equipa do Bendito está a preparar uma foto de capa nova; a peça volta à loja assim que estiver pronta.";
async function selfieAvisarMarianna(env, p) {
  try { await mail(env, "ola@benditocloset.pt", "Selfie na capa (em pausa): " + p.marca + " – " + p.nome, moldura("Selfie na capa: peça em pausa", `<p><b>${esc(p.marca)} – ${esc(p.nome)}</b> (${esc(String(p.preco))} €), de <b>${esc(p.donaNome || "")}</b>, tem uma selfie na capa. Ficou em pausa e não aparece na loja.</p><p><img src="${fotoUrl(p.id, 0)}" width="240" style="max-width:240px;height:auto"></p><p>Quando puder: benditocloset.pt/conta → Gestão da loja → Abra o seu closet → «+ Foto de modelo (fica como capa)». Assim que a capa nova entrar, a peça volta sozinha à loja e a vendedora recebe o aviso de que está à venda.</p><p>A vendedora não recebeu nenhum e-mail de pausa; no painel dela aparece: «${esc(PAUSA_SELFIE)}»</p>`), `Selfie na capa: ${p.marca} – ${p.nome} está em pausa até pôr a foto de capa.`); } catch (e) {}
}
async function qcCorrer(env, bin, txt) {
  try {
    const r = await env.AI.run("@cf/meta/llama-4-scout-17b-16e-instruct", { messages: [{ role: "user", content: [{ type: "text", text: txt }, { type: "image_url", image_url: { url: "data:image/jpeg;base64," + b64(bin) } }] }], max_tokens: 160, temperature: 0.1 });
    const o = qcLer(r); if (o && typeof o.ok === "boolean") return o;
  } catch (e) {}
  try {
    const run = () => env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", { messages: [{ role: "user", content: txt }], image: Array.from(bin), max_tokens: 160, temperature: 0.1 });
    let r; try { r = await run(); } catch (e) { if (/agree/i.test(String(e && e.message || e))) { await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", { prompt: "agree" }).catch(() => {}); r = await run(); } else throw e; }
    const o = qcLer(r); if (o && typeof o.ok === "boolean") return o;
  } catch (e) {}
  return null;   // erro técnico: não bloqueia
}
async function qcFotos(env, bins, info) {
  const rs = await Promise.all(bins.slice(0, 3).map((b, i) => qcUma(env, b, info, i === 0)));
  const maus = rs.map((o, i) => o && o.ok === false ? { i, motivo: limpa(o.motivo, 220) || "A foto não cumpre o padrão de qualidade do Bendito." } : null).filter(Boolean);
  if (!maus.length) return { ok: true };
  const nome = i => i === 0 ? "Foto de capa" : "Foto " + (i + 1);
  return { ok: false, motivo: maus.map(m => `${nome(m.i)}: ${m.motivo}`).join(" ") };
}
const QC_DICAS = `<p><b>Como tirar fotos que passam à primeira:</b></p><ul style="padding-left:18px"><li>Luz do dia, perto de uma janela, sem flash nem luz amarela.</li><li>A peça inteira, esticada e sem vincos, em cima de um fundo liso e claro (ou vestida).</li><li>Fundo arrumado: sem cama desfeita, roupa amontoada ou objetos à volta.</li><li>3 a 5 fotos: frente, costas, etiqueta e um pormenor do tecido.</li><li>Fotos suas, tiradas agora: nada de imagens da internet nem capturas de ecrã.</li></ul>`;
async function qcAvisar(env, p, primeiroNome) {
  try { await mail(env, p.email, "O seu anúncio ficou em pausa · Bendito Closet", moldura("Anúncio em pausa", `<p>Olá, ${esc(primeiroNome)}!</p><p>O seu anúncio <b>${esc(p.marca)} – ${esc(p.nome)}</b> ficou em pausa e, por agora, não aparece na loja. As fotos não cumprem o padrão de qualidade do Bendito Closet.</p><p><b>O que encontrámos:</b> ${esc(p.pausa)}</p><p>Queremos que as suas peças apareçam no seu melhor, porque fotos boas vendem muito mais depressa. Envie-nos fotos novas respondendo a este e-mail ou pelo WhatsApp 936 796 783: trocamos as fotos e o anúncio volta a ficar à venda. Também pode publicar a peça de novo em benditocloset.pt/vender.</p>${QC_DICAS}<p>Obrigada pela compreensão!<br>Marianna · Bendito Closet</p>`), `O seu anúncio ${p.marca} – ${p.nome} ficou em pausa: as fotos não cumprem o padrão de qualidade do Bendito Closet. ${p.pausa} Envie fotos novas respondendo a este e-mail ou pelo WhatsApp 936 796 783.`, "ola@benditocloset.pt"); } catch (e) {}
}

async function closetPeca(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const v = await vendLer(env, email); if (!v) return j({ error: "perfil" }, 400);
  if (!ibanOk(v.iban || "") || !v.nick || !v.rosto) return j({ error: "perfil", falta: !ibanOk(v.iban || "") ? "iban" : !v.nick ? "nick" : "rosto" }, 400);
  const marca = limpa(b.marca, 40), nome = limpa(b.nome, 70), detalhe = limpa(b.detalhe, 400), tam = limpa(b.tam, 20);
  const cat = CLOSET_CATS.includes(b.cat) ? b.cat : "", estado = CLOSET_ESTADOS.includes(b.estado) ? b.estado : "";
  const preco = Math.round(+b.preco);
  const fotos = Array.isArray(b.fotos) ? b.fotos.slice(0, CLOSET_MAX_FOTOS) : [];
  if (!marca || nome.length < 3 || !cat || !estado || !(preco >= 3 && preco <= 5000)) return j({ error: "dados" }, 400);
  if (fotos.length < 3) return j({ error: "poucas_fotos" }, 400);
  const luxo = ehLuxo(marca); let prova = null;
  if (luxo) {
    const m = String(b.prova || "").match(/^data:(image\/jpeg|image\/png|application\/pdf);base64,([A-Za-z0-9+/=]+)$/); if (!m) return j({ error: "prova" }, 400);
    const bin = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)); if (bin.length < 2000 || bin.length > 6000000) return j({ error: "prova" }, 400);
    prova = { t: m[1], bin };
  }
  // Publicação na hora (decidido a 16/12/2026). Limite de peças por dia por pessoa.
  const dia = Date.now() - 86400e3, minhas = (await cpTodas(env)).filter(p => p.email === email && Date.parse(p.criado) > dia);
  if (minhas.length >= CLOSET_MAX_PEND) return j({ error: "limite" }, 429);
  const bins = [];
  for (const f of fotos) {
    const m = String(f).match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/); if (!m) return j({ error: "foto" }, 400);
    const bin = Uint8Array.from(atob(m[1]), c => c.charCodeAt(0));
    if (bin.length < 5000 || bin.length > 2500000 || bin[0] !== 0xFF || bin[1] !== 0xD8) return j({ error: "foto" }, 400);
    bins.push(bin);
  }
  const qc = luxo ? { ok: true } : await qcFotos(env, bins, { marca, nome, cat }).catch(() => ({ ok: true }));
  const selfie = !luxo && qc.ok && await qcSelfie(env, bins[0]);
  const id = "c-" + slug(marca + "-" + nome).slice(0, 28) + "-" + rnd(3);
  for (let i = 0; i < bins.length; i++) await env.LIMITS.put(`cpimg:${id}:${i}`, bins[i]);
  const agora = new Date().toISOString();
  // 28/12/2026 (pedido da Marianna): todas as peças novas ficam à espera da aprovação dela antes de entrar na loja
  const espera = !luxo && qc.ok && !selfie;
  const pausa = !qc.ok || selfie || espera;
  const p = { id, k: v.k, email, donaNome: v.nome, nick: v.nick || "", marca, nome, cat, tam, estado, detalhe, preco, nf: bins.length, st: (luxo || pausa) ? "pendente" : "aprovada", criado: agora, auto: !luxo && !pausa };
  if (pausa) p.pausa = selfie ? PAUSA_SELFIE : espera ? PAUSA_REVISAO : qc.motivo;
  if (espera) p.espera = true;
  if (selfie) p.selfie = true;
  p.selfieVisto = true;
  if (!luxo && !pausa) p.aprovada = agora;
  p.contrato = { n: "BC-" + agora.slice(0, 10).replace(/-/g, "") + "-" + rnd(3).toUpperCase(), data: agora, v: CONTRATO_V, ip: req.headers.get("cf-connecting-ip") || "", ua: limpa(req.headers.get("user-agent"), 200) }; p.ct = rnd(12);
  if (prova) { await env.LIMITS.put("cpprova:" + id, prova.bin, { metadata: { t: prova.t } }); p.prova = prova.t; }
  await cpGravar(env, p); if (!luxo && !pausa) await limparCacheEstado();
  try { const ids = JSON.parse((await env.LIMITS.get("cpdo:" + email)) || "[]"); ids.push(id); await env.LIMITS.put("cpdo:" + email, JSON.stringify(ids.slice(-500))); } catch (e) {}
  const ctB = `<p style="margin:22px 0 6px"><a href="${contratoUrl(p)}" style="background:#1C1517;color:#fff;padding:11px 16px;text-decoration:none;display:inline-block">Ver e guardar o contrato (PDF)</a></p><div style="border:1px solid #E2D8CC;padding:4px 16px 12px;margin-top:14px;font-size:13px"><h2 style="font:400 18px Georgia,serif">Contrato de venda à consignação</h2>${contratoHtml(p, v)}</div>`;
  if (luxo) {
    try { await mail(env, email, "Recebemos a sua peça: está em verificação · Bendito Closet", moldura("Peça em verificação", `<p>Olá, ${esc(String(v.nome || "").split(" ")[0])}!</p><p>Recebemos <b>${esc(marca)} – ${esc(nome)}</b> e a prova de originalidade. Como é uma marca de luxo, verificamos a prova antes de pôr a peça à venda. Avisamos por e-mail assim que estiver na loja.</p>${ctB}`), `Recebemos ${marca} – ${nome}. Está em verificação; avisamos quando estiver à venda. Contrato: ${contratoUrl(p)}`); } catch (e) {}
    try { await mail(env, "ola@benditocloset.pt", "Peça de luxo para verificar: " + marca + " – " + nome, moldura("Peça de luxo para verificar", `<p><b>${esc(v.nome)}</b> quer vender <b>${esc(marca)} – ${esc(nome)}</b> por ${esc(String(preco))} € e enviou a prova de originalidade.</p><p><img src="${fotoUrl(id, 0)}" width="240" style="max-width:240px;height:auto"></p><p>Veja a prova e aprove ou recuse em: benditocloset.pt/conta → Gestão da loja → Abra o seu closet. Só entra na loja depois de aprovar.</p>`), `Peça de luxo para verificar: ${marca} – ${nome} (${preco} €), de ${v.nome}.`); } catch (e) {}
    return j({ ok: true, id, luxo: true });
  }
  if (espera) {
    try { await mail(env, p.email, "Recebemos a sua peça · contrato · Bendito Closet", moldura("Recebemos a sua peça", `<p>Olá, ${esc(String(v.nome || "").split(" ")[0])}!</p><p>Recebemos <b>${esc(marca)} – ${esc(nome)}</b>. A nossa equipa vai rever a peça e ela entra na loja assim que for aprovada. Avisamos por e-mail.</p>${ctB}`), `Recebemos ${marca} – ${nome}. Vamos rever e avisamos quando estiver à venda. Contrato: ${contratoUrl(p)}`); } catch (e) {}
    try { await mail(env, "ola@benditocloset.pt", "Peça nova para aprovar: " + marca + " – " + nome, moldura("Peça nova para aprovar", `<p><b>${esc(v.nome)}</b> (${esc(v.nick || "")}) publicou <b>${esc(marca)} – ${esc(nome)}</b> por ${esc(String(preco))} €. ${esc(estado)}${tam ? " · tamanho " + esc(tam) : ""}.</p><p>Só entra na loja quando aprovar.</p><p>${Array.from({ length: Math.min(bins.length, 3) }, (_, i) => `<img src="${fotoUrl(id, i)}" width="180" style="max-width:31%;height:auto;margin-right:4px">`).join("")}</p><p>Para aprovar, trocar a capa ou recusar: benditocloset.pt/conta → Gestão da loja → Abra o seu closet.</p>`), `Peça nova para aprovar: ${marca} – ${nome} (${preco} €), de ${v.nome}.`); } catch (e) {}
    return j({ ok: true, id, espera: true });
  }
  if (selfie) {
    try { await mail(env, p.email, "Recebemos a sua peça · contrato · Bendito Closet", moldura("Recebemos a sua peça", `<p>Olá, ${esc(String(v.nome || "").split(" ")[0])}!</p><p>Recebemos <b>${esc(marca)} – ${esc(nome)}</b>. A nossa equipa está a preparar a foto de capa e a peça entra na loja assim que estiver pronta. Avisamos por e-mail.</p>${ctB}`), `Recebemos ${marca} – ${nome}. Estamos a preparar a foto de capa; avisamos quando estiver à venda. Contrato: ${contratoUrl(p)}`); } catch (e) {}
    await selfieAvisarMarianna(env, p);
    return j({ ok: true, id, capa: true });
  }
  if (pausa) {
    try { await mail(env, p.email, "Recebemos a sua peça · contrato · Bendito Closet", moldura("Recebemos a sua peça", `<p>Olá, ${esc(String(v.nome || "").split(" ")[0])}!</p><p>Recebemos <b>${esc(marca)} – ${esc(nome)}</b>. Aqui fica o contrato.</p>${ctB}`), `Recebemos ${marca} – ${nome}. Contrato: ${contratoUrl(p)}`); } catch (e) {}
    await qcAvisar(env, p, String(v.nome || "").split(" ")[0]);
    try { await mail(env, "ola@benditocloset.pt", "Anúncio em pausa (fotos): " + marca + " – " + nome, moldura("Anúncio em pausa pelas fotos", `<p>A verificação automática pôs em pausa <b>${esc(marca)} – ${esc(nome)}</b> (${esc(String(preco))} €), de <b>${esc(v.nome)}</b>.</p><p>Motivo enviado à vendedora: ${esc(p.pausa)}</p><p><img src="${fotoUrl(id, 0)}" width="240" style="max-width:240px;height:auto"></p><p>Em benditocloset.pt/conta → Gestão da loja → Abra o seu closet pode trocar as fotos e aprovar, ou recusar.</p>`), `Anúncio em pausa (fotos): ${marca} – ${nome}, de ${v.nome}. Motivo: ${p.pausa}`); } catch (e) {}
    return j({ ok: true, id, pausa: p.pausa });
  }
  try { await mail(env, email, "A sua peça já está no Bendito Closet!", moldura("Peça publicada", `<p>Olá, ${esc(String(v.nome || "").split(" ")[0])}!</p><p><b>${esc(marca)} – ${esc(nome)}</b> já está à venda por ${esc(String(preco))} €.</p><p>Quando se vender, avisamos por e-mail com a morada para enviar. Pode ver e gerir as suas peças em benditocloset.pt/vender.</p>${ctB}`), `${marca} – ${nome} já está à venda por ${preco} €. Contrato: ${contratoUrl(p)}`); } catch (e) {}
  await avisarSeguidores(env, v.k, v.nick || "Closet", marca, nome, id);
  try { await mail(env, "ola@benditocloset.pt", "Nova peça publicada: " + marca + " – " + nome, moldura("Nova peça publicada", `<p><b>${esc(v.nome)}</b> publicou uma peça no «Abra o seu closet». Já está à venda; se não gostar, tire-a em Gestão da loja.</p><p>${esc(marca)} – ${esc(nome)} · ${esc(String(preco))} €<br>${esc(estado)}${tam ? " · tamanho " + esc(tam) : ""}</p><p><img src="${fotoUrl(id, 0)}" width="240" style="max-width:240px;height:auto"></p><p>Para aprovar ou recusar: benditocloset.pt/conta → Gestão da loja → Abra o seu closet.</p>`), `Nova peça para aprovar: ${marca} – ${nome} (${preco} €), de ${v.nome}.`); } catch (e) {}
  return j({ ok: true, id });
}

// Convite para abrir o closet sem código (17/12/2026): o link leva um segredo; aqui só fica o hash, ligado à chave da dona (consigna:chave, com o e-mail no servidor)
const CONVITES = { "b9617137e2314df5354b95bb87cae072ff6a75cb222758107693abc56d1faf50": "dani" };
async function closetConvite(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const t = String(b.t || ""); if (!/^[a-f0-9]{32}$/.test(t)) return j({ error: "convite" }, 404);
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, "0")).join("");
  const k = CONVITES[h]; if (!k) return j({ error: "convite" }, 404);
  const d = JSON.parse((await env.LIMITS.get("consigna:" + k)) || "null"); if (!d || !d.email) return j({ error: "convite" }, 404);
  const v = await vendLer(env, d.email); if (v && ibanOk(v.iban || "") && v.nick) return j({ error: "usado" }, 410);
  const s = await novaSessao(env, d.email);
  return j({ ok: true, sessao: s, email: d.email, nome: d.nome || "" });
}
// Peças que o Bendito preparou para alguém (campo closet:"chave" na lista da loja, dona registada em consigna:chave)
// passam para o closet próprio dessa pessoa quando ela entra com o mesmo e-mail e tem perfil com IBAN (17/12/2026)
async function closetImportar(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const v = await vendLer(env, email); if (!v || !ibanOk(v.iban || "") || !v.nick) return j({ ok: true, n: 0 });
  const chaves = [];
  try { let cur; do { const l = await env.LIMITS.list({ prefix: "consigna:", cursor: cur }); for (const x of l.keys) { const d = JSON.parse((await env.LIMITS.get(x.name)) || "null"); if (d && !d.self && d.email === email) chaves.push(x.name.slice(9)); } cur = l.list_complete ? null : l.cursor; } while (cur); } catch (e) {}
  if (!chaves.length) return j({ ok: true, n: 0 });
  const h = await (await fetch("https://benditocloset.pt/?imp=" + Date.now())).text();
  const m = h.match(/const PECAS = (\[[\s\S]*?\n\]);/); if (!m) return j({ ok: true, n: 0 });
  const feitas = [];
  for (const l of m[1].split("\n")) {
    const g = k => { const r = l.match(new RegExp("\\b" + k + ":\\s*\"([^\"]*)\"")); return r ? r[1] : ""; };
    const id0 = g("id"), ck = g("closet"); if (!id0 || !chaves.includes(ck) || g("status") === "vendido") continue;
    if (g("envia") === "bendito") continue;   // peças que estão em casa da Marianna: ficam na lista da loja e seguem no envio do Bendito (26/12/2026)
    if (await env.LIMITS.get("importado:" + id0)) continue;
    const fs = ((l.match(/\bfotos:\s*\[([^\]]*)\]/) || [])[1] || "").match(/"([^"]+)"/g) || [];
    const bins = [];
    for (const f of fs.map(x => x.replace(/"/g, ""))) { try { const r = await fetch("https://benditocloset.pt/" + f.replace(/^\//, "")); if (r.ok) bins.push(new Uint8Array(await r.arrayBuffer())); } catch (e) {} }
    if (bins.length < 3) continue;
    const det0 = g("detalhe").replace(/ · do Closet d[ae] [^·]+$/, ""), tam = ((det0.match(/tamanho (\S+)/) || [])[1] || "");
    const estado = /muito bom estado|várias vezes/.test(det0) ? "Usada, em bom estado" : "Usada poucas vezes";
    const detalhe = limpa(det0.replace(/ · tamanho \S+/, ""), 400), preco = +((l.match(/\bpreco:\s*(\d+)/) || [])[1] || 0);
    const marca = g("marca"), nome = g("nome"), cat = CLOSET_CATS.includes(g("cat")) ? g("cat") : "roupas";
    const id = "c-" + slug(marca + "-" + nome).slice(0, 28) + "-" + rnd(3);
    for (let i = 0; i < bins.length; i++) await env.LIMITS.put(`cpimg:${id}:${i}`, bins[i]);
    const agora = new Date().toISOString();
    const p = { id, k: v.k, email, donaNome: v.nome, nick: v.nick || "", marca, nome, cat, tam, estado, detalhe, preco, nf: bins.length, st: "aprovada", criado: agora, aprovada: agora, auto: true, de: id0 };
    p.contrato = { n: "BC-" + agora.slice(0, 10).replace(/-/g, "") + "-" + rnd(3).toUpperCase(), data: agora, v: CONTRATO_V, ip: req.headers.get("cf-connecting-ip") || "", ua: limpa(req.headers.get("user-agent"), 200) }; p.ct = rnd(12);
    await cpGravar(env, p);
    try { const ids = JSON.parse((await env.LIMITS.get("cpdo:" + email)) || "[]"); ids.push(id); await env.LIMITS.put("cpdo:" + email, JSON.stringify(ids.slice(-500))); } catch (e) {}
    await env.LIMITS.put("importado:" + id0, id);
    feitas.push(p);
  }
  if (!feitas.length) return j({ ok: true, n: 0 });
  await limparCacheEstado();
  const lis = feitas.map(p => `<li style="margin:6px 0">${esc(p.marca)} – ${esc(p.nome)} · ${esc(String(p.preco))} € · <a href="${contratoUrl(p)}">contrato ${esc(p.contrato.n)}</a></li>`).join("");
  try { await mail(env, email, "As suas peças já estão no seu closet do Bendito!", moldura("As suas peças estão no ar", `<p>Olá, ${esc(String(v.nome || "").split(" ")[0])}!</p><p>As peças que preparámos consigo já estão no seu closet, à venda. Cada uma tem o seu contrato de venda à consignação: abra o link para ver e guardar em PDF.</p><ul style="padding-left:18px">${lis}</ul><p>Pode ver e gerir as suas peças (preço, retirar, envio) em benditocloset.pt/vender. Quando uma se vender, avisamos por e-mail com a morada para enviar.</p>`), feitas.map(p => `${p.marca} – ${p.nome} · ${p.preco} € · ${contratoUrl(p)}`).join("\n")); } catch (e) {}
  try { await mail(env, "ola@benditocloset.pt", "Peças passadas para o closet de " + v.nome, moldura("Peças no closet da vendedora", `<p>${esc(v.nome)} entrou e as ${feitas.length} peças que preparou para ela passaram para o closet dela (${esc(v.nick)}). Tire-as da lista da loja para não ficarem repetidas.</p><ul>${feitas.map(p => `<li>${esc(p.marca)} – ${esc(p.nome)} (era ${esc(p.de)})</li>`).join("")}</ul>`), `Importadas ${feitas.length} peças para ${v.nome}`); } catch (e) {}
  return j({ ok: true, n: feitas.length });
}

async function closetAcao(req, env, j) {
  let b = {}; try { b = await req.json(); } catch (e) { return j({ error: "pedido" }, 400); }
  const email = await quem(env, b.sessao); if (!email) return j({ error: "sessao" }, 401);
  const p = await cpLer(env, String(b.id || "")); if (!p || p.email !== email) return j({ error: "peca" }, 404);
  if (b.acao === "sem_peca") {
    // 23/12/2026: vendida mas a vendedora já não a tem (ex.: vendeu noutro lado). Avisa a Marianna, que cancela e reembolsa na Gestão
    if (p.st !== "vendida" || p.envio || !p.venda) return j({ error: "dados" }, 400);
    if (!p.semPeca) {
      p.semPeca = new Date().toISOString(); await cpGravar(env, p);
      // 23/12/2026 (pedido da Marianna): cancela e reembolsa sozinho; ela só recebe o aviso do que foi feito
      let feito = null; try { feito = await closetSemPecaAuto(env, p); } catch (e) { feito = null; }
      if (!feito) {
        const peca = `${p.marca} – ${p.nome}`;
        try { await mail(env, "ola@benditocloset.pt", "Cancelar já: a vendedora não tem a peça · " + peca, moldura("A vendedora já não tem a peça", `<p><b>${esc(peca)}</b> · encomenda ${esc(p.venda.ref || "")}<br>Vendedora: ${esc(p.donaNome || "")} (${esc(p.email)})</p><p>Ela avisou que já não tem a peça, mas o cancelamento automático falhou. Cancele e reembolse a cliente na Gestão da loja (Encomendas → «Cancelar e reembolsar»).</p>`), `Cancelar: ${p.donaNome} não tem ${peca} (encomenda ${p.venda.ref || ""}).`); } catch (e) {}
        try { await mail(env, p.email, "Recebemos o seu aviso · " + peca, moldura("Obrigada por avisar", `<p>Olá${p.donaNome ? ", " + esc(String(p.donaNome).split(" ")[0]) : ""}!</p><p>Recebemos o aviso de que já não tem <b>${esc(peca)}</b>. <b>Não envie nada.</b> Vamos cancelar a venda e reembolsar a cliente.</p>`), `Recebemos o aviso de que já não tem ${peca}. Não envie nada.`); } catch (e) {}
      }
    }
    return j({ ok: true });
  }
  if (b.acao === "ainda_tenho") {
    if (!(p.st === "aprovada" || (p.st === "pendente" && p.pausaConf))) return j({ error: "dados" }, 400);
    p.confirmado = new Date().toISOString(); delete p.perguntado;
    if (p.pausaConf) { p.st = "aprovada"; delete p.pausa; delete p.pausaConf; }
    await cpGravar(env, p); await limparCacheEstado(); return j({ ok: true });
  }
  if (b.acao === "retirar") { if (p.st === "vendida") return j({ error: "vendida" }, 409); p.st = "retirada"; await cpGravar(env, p); await limparCacheEstado(); return j({ ok: true }); }
  if (b.acao === "preco") {
    // A vendedora muda o preço de uma peça ainda à venda
    const novo = Math.round(+b.preco); if (!["aprovada", "pendente"].includes(p.st) || !(novo >= 3 && novo <= 5000)) return j({ error: "dados" }, 400);
    p.precoHist = (p.precoHist || []).concat([{ de: p.preco, para: novo, data: new Date().toISOString() }]).slice(-20); p.preco = novo; await cpGravar(env, p); await limparCacheEstado();
    return j({ ok: true, preco: novo });
  }
  if (b.acao === "marca") {
    // A vendedora corrige a marca de uma peça ainda à venda (22/12/2026). Passar para uma marca de luxo exige a prova de originalidade: aí tem de publicar de novo
    const m = limpa(b.marca, 40); if (!["aprovada", "pendente"].includes(p.st) || !m) return j({ error: "dados" }, 400);
    if (ehLuxo(m) && !ehLuxo(p.marca) && !p.prova) return j({ error: "luxo" }, 409);
    p.marca = m; await cpGravar(env, p); await limparCacheEstado();
    return j({ ok: true, marca: m });
  }
  if (b.acao === "tam") {
    // A vendedora muda o tamanho de uma peça ainda à venda (22/12/2026)
    const t = limpa(b.tam, 20); if (!["aprovada", "pendente"].includes(p.st) || !t) return j({ error: "dados" }, 400);
    p.tam = t; await cpGravar(env, p); await limparCacheEstado();
    return j({ ok: true, tam: t });
  }
  if (b.acao === "dev_recebida") {
    if (p.st !== "vendida" || !p.venda || !p.venda.ses) return j({ error: "dados" }, 400);
    p.devRecebida = new Date().toISOString(); await cpGravar(env, p);
    try { await mail(env, "ola@benditocloset.pt", "Closet: a vendedora recebeu a devolução · " + p.marca + " – " + p.nome, moldura("Devolução recebida pela vendedora", `<p>${esc(p.donaNome)} confirmou que recebeu de volta <b>${esc(p.marca)} – ${esc(p.nome)}</b> (encomenda ${esc(p.venda.ref || "")}).</p><p>Faça o reembolso à cliente em Gestão da loja → Encomendas → «Peça recebida → reembolsar».</p>`), `${p.donaNome} recebeu a devolução de ${p.marca} – ${p.nome}. Faça o reembolso na Gestão.`); } catch (e) {}
    return j({ ok: true });
  }
  if (b.acao === "enviado") {
    const cod = limpa(b.codigo, 30).toUpperCase().replace(/\s/g, ""); if (p.st !== "vendida" || !/^[A-Z0-9]{8,30}$/.test(cod)) return j({ error: "dados" }, 400);
    p.envio = { codigo: cod, data: new Date().toISOString() }; if (!p.rt) p.rt = rnd(12); await cpGravar(env, p);
    await cpAvisarCliente(env, p).catch(() => {});
    try { await mail(env, "ola@benditocloset.pt", "Closet: peça enviada · " + p.marca + " – " + p.nome, moldura("Peça enviada", `<p>${esc(p.donaNome)} enviou <b>${esc(p.marca)} – ${esc(p.nome)}</b>.</p><p>Código de seguimento: <b>${esc(cod)}</b></p>${p.venda && p.venda.verif ? "<p><b>Com Verificação Bendito: a peça vem para si.</b> Quando chegar, marque «Verificada» ou «Não passou» na Gestão.</p>" : ""}`), `${p.donaNome} enviou ${p.marca} – ${p.nome}. Código: ${cod}`); } catch (e) {}
    return j({ ok: true });
  }
  return j({ error: "acao" }, 400);
}

/* A vendedora enviou: a cliente recebe o código CTT e o botão «Já recebi». Se a encomenda só tem peças desta vendedora, fica marcada como enviada. */
async function cpAvisarCliente(env, p) {
  if (!p.venda || !p.venda.ses || !p.envio) return;
  const ses = await stp(env, "checkout/sessions/" + p.venda.ses), r = await resumoEncomenda(env, ses);
  const ids = String((ses.metadata && ses.metadata.pecas) || "").split(",").filter(Boolean);
  let soEla = ids.length > 0; for (const id of ids) { if (!/^c-/.test(id)) { soEla = false; break; } const q = await cpLer(env, id); if (!q || q.email !== p.email) { soEla = false; break; } }
  if (p.venda.verif && !(p.verif && p.verif.estado === "ok")) {
    if (r.email) await mail(env, r.email, "A sua peça vem a caminho da Verificação Bendito · " + r.ref, moldura("A caminho da verificação", `<p>Olá${r.nome ? ", " + esc(r.nome.split(" ")[0]) : ""}!</p><p><b>${esc(p.marca)} – ${esc(p.nome)}</b> (encomenda ${esc(r.ref)}) já foi enviada pela vendedora para o Bendito.</p><p>Assim que a recebermos, confirmamos o estado e a descrição e enviamo-la para si. Nessa altura recebe outro e-mail com o código de seguimento.</p><hr style="border:0;border-top:1px solid #E2D8CC"><p style="font-size:13px;color:#6F625C">Your item is on its way to the Bendito check. Once we've checked it, we'll ship it to you and email you the tracking code.</p>`), `A sua peça ${p.marca} – ${p.nome} foi enviada pela vendedora para a Verificação Bendito. Depois de a verificarmos, enviamos para si com o código de seguimento.`);
    return;
  }
  if (soEla) { const est = JSON.parse((await env.LIMITS.get("enc:" + ses.id)) || "{}"); if (!est.enviada) { est.enviada = p.envio.data; est.track = p.envio.codigo; est.transp = /PT$/i.test(p.envio.codigo) ? "CTT" : "Correio"; await env.LIMITS.put("enc:" + ses.id, JSON.stringify(est)); } }
  if (!r.email) return;
  const ctt = linkSeg(p.envio.codigo), rec = W + "/closet/recebi/" + p.id + "?t=" + p.rt;
  const bt = (u, t, cor) => `<p style="margin:14px 0"><a href="${u}" style="background:${cor || "#1C1517"};color:#fff;padding:11px 16px;text-decoration:none;display:inline-block">${t}</a></p>`;
  const html = moldura("A sua peça foi enviada", `<p>Olá${r.nome ? ", " + esc(r.nome.split(" ")[0]) : ""}!</p><p><b>${esc(p.marca)} – ${esc(p.nome)}</b> (encomenda ${esc(r.ref)}) foi enviada pelo correio.</p>${p.verif && p.verif.estado === "ok" ? "<p>✓ <b>Passou na Verificação Bendito</b>: confirmámos o estado e a descrição.</p>" : ""}<p>Código de seguimento: <b>${esc(p.envio.codigo)}</b></p>${bt(ctt, "Seguir a encomenda")}<p>Quando a receber, toque em «Já recebi». Assim sabemos que chegou bem.</p>${bt(rec, "Já recebi", "#2E6B4F")}<p style="font-size:13px;color:#6F625C">Se houver algum problema ou quiser devolver, use a página da sua encomenda: benditocloset.pt/encomenda.</p><hr style="border:0;border-top:1px solid #E2D8CC"><p style="font-size:13px;color:#6F625C">Your item ${esc(p.marca)} – ${esc(p.nome)} has been shipped. Tracking: ${esc(p.envio.codigo)}. When it arrives, please tap «Já recebi» (I've received it).</p>`);
  await mail(env, r.email, "A sua peça foi enviada · código " + p.envio.codigo + " · Bendito Closet", html, `A sua peça ${p.marca} – ${p.nome} foi enviada pelo correio. Código: ${p.envio.codigo}\nSeguir: ${ctt}\nQuando receber, confirme aqui: ${rec}`);
}
async function closetRecebi(env, url) {
  const m = url.pathname.match(/^\/closet\/recebi\/(c-[a-z0-9-]{3,60})$/), p = m ? await cpLer(env, m[1]) : null;
  const pg = (t, x) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${t} · Bendito Closet</title><body style="font:16px/1.6 system-ui,sans-serif;background:#F7F3EC;color:#1C1517;max-width:560px;margin:40px auto;padding:0 20px"><p style="letter-spacing:.3em;font-size:12px">BENDITO CLOSET</p><h1 style="font:400 30px Georgia,serif">${t}</h1>${x}<p><a href="https://benditocloset.pt" style="color:#1C1517">benditocloset.pt</a></p></body>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  if (!p || !p.rt || url.searchParams.get("t") !== p.rt) return pg("Link inválido", "<p>Este link não é válido. Se precisar de ajuda, escreva para ola@benditocloset.pt.</p>");
  if (!p.recebido && p.envio) { p.recebido = new Date().toISOString(); await cpGravar(env, p);
    try { await mail(env, "ola@benditocloset.pt", "Closet: cliente recebeu · " + p.marca + " – " + p.nome, moldura("Cliente recebeu", `<p>A cliente confirmou que recebeu <b>${esc(p.marca)} – ${esc(p.nome)}</b> (de ${esc(p.donaNome)}).</p><p>Pode pagar à vendedora a partir de <b>${esc(dataPt(cpPagarEm(p)))}</b>, se não houver devolução.</p>`), `Cliente recebeu ${p.marca} – ${p.nome}. Pagar a partir de ${dataPt(cpPagarEm(p))}.`); } catch (e) {} }
  return pg("Obrigada!", `<p>Registámos que recebeu <b>${esc(p.marca)} – ${esc(p.nome)}</b>. Esperamos que goste!</p><p>Se precisar de devolver, tem ${DIAS_DEV_LEGAL} dias a contar de hoje, na página da sua encomenda.</p>`);
}
async function closetContrato(env, url) {
  const m = url.pathname.match(/^\/closet\/contrato\/(c-[a-z0-9-]{3,60})$/), p = m ? await cpLer(env, m[1]) : null;
  if (!p || !p.ct || url.searchParams.get("t") !== p.ct) return new Response("Contrato não encontrado.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const v = await vendLer(env, p.email);
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Contrato ${esc((p.contrato || {}).n || "")} · Bendito Closet</title><style>body{font:15px/1.6 Georgia,serif;color:#1C1517;max-width:720px;margin:30px auto;padding:0 22px}h1{font:400 26px Georgia,serif}.b{font:13px system-ui,sans-serif;background:#1C1517;color:#fff;border:0;padding:11px 16px;cursor:pointer}@media print{.b{display:none}}</style><p style="letter-spacing:.3em;font-size:12px">BENDITO CLOSET</p><h1>Contrato de venda à consignação</h1><p><button class="b" onclick="print()">Guardar em PDF ou imprimir</button></p>${contratoHtml(p, v)}`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

/* Loja de cada pessoa: benditocloset.pt/closet/?d=<k> */
async function closetLoja(env, url, j) {
  await nicksDaDona(env);
  const k = String(url.searchParams.get("d") || "").toLowerCase(); if (!/^[a-z0-9-]{2,40}$/.test(k)) return j({ error: "dados" }, 400);
  const d = JSON.parse((await env.LIMITS.get("consigna:" + k)) || "null"); if (!d || !d.self) return j({ error: "nao_existe" }, 404);
  let pcs = (d.email ? await cpDe(env, d.email) : (await cpTodas(env)).filter(p => p.k === k)).filter(p => p.k === k && cpNaLoja(p));
  if (d.email && !vendVisivel(await vendLer(env, d.email))) pcs = pcs.filter(p => p.st === "vendida");
  const vend = new Set(); try { const m = await pcsLer(env); for (const p of pcs) if (m[p.id] && m[p.id].v) vend.add(p.id); } catch (e) {}
  return j({ nome: d.nick || "Closet", rosto: d.rosto ? rostoUrl(k, d.rosto) : "", pecas: pcs.map(p => Object.assign(cpParaLoja(p), { status: (p.st === "vendida" || vend.has(p.id)) ? "vendido" : "disponivel" })) });
}
async function closetFoto(env, url) {
  const m = url.pathname.match(/^\/closet\/foto\/(c-[a-z0-9-]{3,60})\/(\d{1,2})$/); if (!m) return new Response("", { status: 404 });
  const { value: bin, metadata: md } = await env.LIMITS.getWithMetadata(`cpimg:${m[1]}:${m[2]}`, "arrayBuffer"); if (!bin) return new Response("", { status: 404 });
  return new Response(bin, { headers: { "Content-Type": (md && md.t) || "image/jpeg", "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" } });
}

/* Depois do pagamento: marca a peça como vendida e manda a quem vendeu a morada para enviar */
// Portes de cada envio de closet, guardados no pagamento ("c-abc:9,c-def:11"); null nos pagamentos antigos
function portesPorPeca(md) { const s = md && md.portes_pecas; if (!s) return null; const o = {}; for (const x of String(s).split(",")) { const [k, v] = x.split(":"); if (k) o[k] = +v || 0; } return o; }
async function avisarVendedoras(env, ses) {
  try {
    if (ses.payment_status !== "paid" || !(ses.metadata && ses.metadata.pecas)) return;
    const ids = ses.metadata.pecas.split(",").filter(id => /^c-/.test(id)); if (!ids.length) return;
    if (await env.LIMITS.get("cp-aviso:" + ses.id)) return;
    await env.LIMITS.put("cp-aviso:" + ses.id, "1", { expirationTtl: 400 * 86400 });
    const r = await resumoEncomenda(env, ses), portesTot = ((ses.total_details && ses.total_details.amount_shipping) || 0) / 100;
    const ppMap = portesPorPeca(ses.metadata);
    const li = await stp(env, "checkout/sessions/" + ses.id + "/line_items?limit=50&expand[]=data.price.product");
    const pago = {}; for (const l of (li.data || [])) { const pid = l.price && l.price.product && l.price.product.metadata && l.price.product.metadata.peca; if (pid) pago[pid] = (l.amount_total || 0) / 100; }
    const porDona = {}, vSet = new Set(String(ses.metadata.verif || "").split(",").filter(Boolean)), moradaV = vSet.size ? String((await env.LIMITS.get("cfg:morada")) || "").trim() : "";
    for (const id of ids) { const p = await cpLer(env, id); if (!p) continue; const valor = pago[id] != null ? pago[id] : p.preco;
      p.st = "vendida"; p.venda = { ses: ses.id, ref: r.ref, data: new Date().toISOString(), valor, parte: Math.round(valor * (100 - comDe(p))) / 100 }; if (ppMap) p.venda.portes = ppMap[id] || 0;
      if (vSet.has(id)) { p.venda.verif = VERIF_EUR; p.verif = { estado: "aguarda" }; }
      await cpGravar(env, p);
      (porDona[p.email] = porDona[p.email] || []).push(p); }
    const eurf = v => v.toFixed(2).replace(".", ",") + " €";
    for (const [email, lst0] of Object.entries(porDona)) {
      const v = await vendLer(env, email) || { nome: lst0[0].donaNome };
      /* 02/01/2027: peças da dona guardadas com o Bendito (ex.: Closet da Dani): o envio é da Marianna, os portes ficam com o Bendito */
      const gb = lst0.filter(p => p.guardaBendito), lst = lst0.filter(p => !p.guardaBendito);
      if (gb.length) {
        for (const p of gb) { p.venda.portes = 0; await cpGravar(env, p); }
        const lg = gb.map(p => `${p.marca} – ${p.nome}: ${eurf(p.venda.valor)}`), pt = gb.reduce((a, p) => a + p.venda.parte, 0);
        try { await mail(env, "ola@benditocloset.pt", "ENVIAR: vendeu-se uma peça do closet de " + (v.nome || email) + " que está contigo", moldura("Peça guardada contigo: envia tu", `<p>Encomenda ${esc(r.ref)}. Estas peças do closet de <b>${esc(v.nome || email)}</b> estão guardadas contigo: embala e envia com seguimento.</p><p>${lg.map(esc).join("<br>")}</p><p style="background:#F7F3EC;padding:12px 14px">${esc(r.morada)}${r.tel ? "<br>Tel.: " + esc(r.tel) : ""}</p><p>A dona recebe ${eurf(pt)} (${100 - comDe(gb[0])}%). Os portes ficam com o Bendito.</p>`), `Enviar encomenda ${r.ref}:\n${lg.join("\n")}\n${r.morada}`); } catch (e) {}
        try { await mail(env, email, "Vendeu-se no seu closet · Bendito Closet", moldura("Vendeu-se no seu closet", `<p>Olá, ${esc((v.nome || "").split(" ")[0])}!</p><p><b>Vendeu-se no seu closet do Bendito!</b></p><p>${lg.map(esc).join("<br>")}</p><p>A peça está guardada com o Bendito Closet, que faz o envio à cliente. <b>Não precisa de fazer nada.</b></p><p>Vai receber <b>${eurf(pt)}</b> (${100 - comDe(gb[0])}% do valor). Transferimos para o seu IBAN depois de a cliente receber e de passar o prazo de devolução.</p>`), `Vendeu-se no seu closet: ${lg.join("; ")}. A peça está com o Bendito, que faz o envio. Vai receber ${eurf(pt)}.`); } catch (e) {}
      }
      if (!lst.length) continue;
      const portes = ppMap ? lst.reduce((a, p) => a + (p.venda.portes || 0), 0) : portesTot;
      const parte = lst.reduce((a, p) => a + p.venda.parte, 0) + portes, linhas = lst.map(p => `${p.marca} – ${p.nome}: ${eurf(p.venda.valor)}`);
      if (!ppMap) { lst[0].venda.portes = portes; await cpGravar(env, lst[0]); }
      const comV = !!moradaV && lst.some(p => p.venda.verif), destH = comV ? "Bendito Closet · Verificação<br>" + esc(moradaV).replace(/\n/g, "<br>") : esc(r.morada) + (r.tel ? "<br>Tel.: " + esc(r.tel) : ""), destT = comV ? "Bendito Closet · Verificação\n" + moradaV : r.morada + (r.tel ? "\nTel.: " + r.tel : "");
      const corpo = `<p>Olá, ${esc((v.nome || "").split(" ")[0])}!</p><p><b>Vendeu-se no seu closet do Bendito!</b></p><p>${linhas.map(esc).join("<br>")}</p>
${comV ? `<p style="background:#FBF3E6;padding:10px 12px">A cliente escolheu a <b>Verificação Bendito</b>: envie a peça para o Bendito, não para a cliente. Confirmamos que o estado e a descrição estão certos e enviamos nós a peça à cliente.</p>` : ""}<p><b>Envie nos próximos 3 dias úteis</b>, pelo correio do seu país (em Portugal, CTT), com seguimento, para:</p><p style="background:#F7F3EC;padding:12px 14px">${destH}</p>
<p>Depois de enviar, escreva o código de seguimento em benditocloset.pt/vender (botão «Já enviei»).</p>
<p><b>Já não tem a peça?</b> Avise já em benditocloset.pt/vender (botão «Já não tenho esta peça»), para a cliente ser reembolsada sem esperar.</p>
<p><b>Vai receber ${eurf(parte)}</b>: o valor das peças menos ${comDe(lst[0])}% de comissão, mais ${eurf(portes)} dos portes que a cliente pagou. Transferimos para o seu IBAN depois de a cliente receber e de passar o prazo de devolução.</p>
<p style="font-size:13px;color:#6F625C">Use estes dados só para este envio. Encomenda ${esc(r.ref)}.</p>`;
      await mail(env, email, "Vendeu-se no seu closet: envie até 3 dias úteis · Bendito Closet", moldura("Vendeu-se no seu closet", corpo), `Vendeu-se no seu closet do Bendito!\n${linhas.join("\n")}\n${comV ? "A cliente escolheu a Verificação Bendito: envie para o Bendito, não para a cliente.\n" : ""}Envie em 3 dias úteis, pelo correio do seu país com seguimento, para:\n${destT}\nDepois escreva o código em benditocloset.pt/vender.\nVai receber ${eurf(parte)}.`);
      await mail(env, "ola@benditocloset.pt", "Closet: venda de " + (v.nome || email), moldura("Venda num closet", `<p>Encomenda ${esc(r.ref)}: ${esc(v.nome || email)} já recebeu a morada para enviar.</p><p>${linhas.map(esc).join("<br>")}</p>${comV ? `<p style="background:#FBF3E6;padding:10px 12px"><b>Com Verificação Bendito:</b> a vendedora envia para a sua morada. Quando a peça chegar, veja se o estado e a descrição estão certos e marque na Gestão (Abra o seu closet) «Verificada» com o código do envio para a cliente, ou «Não passou».<br><br><b>Morada da cliente:</b><br>${esc(r.morada)}${r.tel ? "<br>Tel.: " + esc(r.tel) : ""}</p>` : ""}<p>A pagar a ela depois da entrega e do prazo de devolução: <b>${eurf(parte)}</b></p>`), `Venda num closet: ${linhas.join("; ")}. A pagar: ${eurf(parte)}.`);
    }
  } catch (e) {}
}

// Publicar uma peça no closet de um vendedor, pela Marianna, com a autorização dele (22/12/2026).
// A peça entra à venda na hora; o vendedor recebe o contrato por e-mail, com a nota de quem publicou e como autorizou.
async function closetPublicarPor(env, f) {
  const k = limpa(f.get("k"), 60), d = JSON.parse((await env.LIMITS.get("consigna:" + k)) || "null");
  if (!d || !d.email) return "Escolha o closet do vendedor.";
  const v = await vendLer(env, d.email); if (!v) return "Esse vendedor ainda não tem o perfil completo.";
  const marca = limpa(f.get("marca"), 40), nome = limpa(f.get("nome"), 70), detalhe = limpa(f.get("detalhe"), 400), tam = limpa(f.get("tam"), 20);
  const cat = CLOSET_CATS.includes(f.get("cat")) ? f.get("cat") : "", estado = CLOSET_ESTADOS.includes(f.get("estado")) ? f.get("estado") : "";
  const preco = Math.round(+String(f.get("preco") || "").replace(",", ".")), aut = limpa(f.get("aut"), 120) || "por mensagem";
  if (!marca || nome.length < 3 || !cat || !estado || !(preco >= 3 && preco <= 5000)) return "Faltam dados: marca, nome, categoria, estado e preço.";
  const fls = f.getAll("fotos").filter(x => x && typeof x.arrayBuffer === "function").slice(0, CLOSET_MAX_FOTOS);
  if (!fls.length) return "Junte pelo menos uma foto.";
  const id = "c-" + slug(marca + "-" + nome).slice(0, 28) + "-" + rnd(3), agora = new Date().toISOString();
  let nf = 0;
  for (const fl of fls) {
    const t = (fl.type || "").toLowerCase(); if (!["image/jpeg", "image/png", "image/webp"].includes(t)) continue;
    const bin = await fl.arrayBuffer(); if (bin.byteLength < 5000 || bin.byteLength > 20000000) continue;
    await env.LIMITS.put(`cpimg:${id}:${nf}`, bin, { metadata: { t } }); nf++;
  }
  if (!nf) return "As fotos têm de ser JPG, PNG ou WebP.";
  const p = { id, k: v.k || k, email: d.email, donaNome: v.nome, nick: v.nick || "", marca, nome, cat, tam, estado, detalhe, preco, nf, st: "aprovada", criado: agora, aprovada: agora, auto: true, porDona: aut };
  p.contrato = { n: "BC-" + agora.slice(0, 10).replace(/-/g, "") + "-" + rnd(3).toUpperCase(), data: agora, v: CONTRATO_V, ip: "", ua: "Publicada pelo Bendito Closet com autorização do vendedor (" + aut + ")" }; p.ct = rnd(12);
  await cpGravar(env, p); await limparCacheEstado();
  try { const ids = JSON.parse((await env.LIMITS.get("cpdo:" + d.email)) || "[]"); ids.push(id); await env.LIMITS.put("cpdo:" + d.email, JSON.stringify(ids.slice(-500))); } catch (e) {}
  const pn = esc(String(v.nome || "").split(" ")[0]);
  try { await mail(env, d.email, "A sua peça já está no Bendito Closet!", moldura("Peça publicada", `<p>Olá, ${pn}!</p><p>Como combinámos (${esc(aut)}), publicámos por si <b>${esc(marca)} – ${esc(nome)}</b> no seu closet, por ${esc(String(preco))} €.</p><p>Quando se vender, avisamos por e-mail com a morada para enviar. Pode ver e gerir as suas peças (preço, tamanho, retirar) em benditocloset.pt/vender. Se alguma coisa não estiver certa, responda a este e-mail.</p><p style="margin:22px 0 6px"><a href="${contratoUrl(p)}" style="background:#1C1517;color:#fff;padding:11px 16px;text-decoration:none;display:inline-block">Ver e guardar o contrato (PDF)</a></p><div style="border:1px solid #E2D8CC;padding:4px 16px 12px;margin-top:14px;font-size:13px"><h2 style="font:400 18px Georgia,serif">Contrato de venda à consignação</h2>${contratoHtml(p, v)}</div>`), `Publicámos por si ${marca} – ${nome} (${preco} €). Contrato: ${contratoUrl(p)}`); } catch (e) {}
  try { await avisarSeguidores(env, v.k || k, v.nick || "Closet", marca, nome, id); } catch (e) {}
  return `Publicada no closet de ${v.nick || v.nome}: ${marca} – ${nome} · ${preco} € (${nf} fotos). O vendedor recebeu o contrato por e-mail.`;
}

/* Gestão: aprovar, recusar, marcar como pago */
async function closetGestaoAcao(env, f) {
  /* 02/01/2027: peças dos closets que estão no código do site (PECAS, guardadas com o Bendito): a Marianna muda preço, marca e tamanho na Gestão, igual às outras (fica em «ovr») */
  { const ac = String(f.get("acao") || "");
    if (ac.startsWith("cpb_")) {
      const id = String(f.get("cp") || ""), P = await pecasDoSite(env), x = P[id];
      if (!x || !x.closet) return "Peça não encontrada."; if (x.status === "vendido") return "Esta peça já foi vendida.";
      const O = await ovrLer(env), v = O[id] || {}; let txt = "";
      if (ac === "cpb_preco") { const n = Math.round(+String(f.get("preco") || "").replace(",", ".").replace(/[^\d.]/g, "")); if (!(n >= 1 && n <= 50000)) return "Escreva o preço novo (só o número)."; txt = `preço: ${x.preco} € → ${n} €`; v.preco = n; }
      else if (ac === "cpb_marca") { const m = limpa(f.get("marca"), 40); if (!m) return "Escreva a marca certa."; txt = `marca: ${x.marca} → ${m}`; v.marca = m; }
      else if (ac === "cpb_tam") { const t = limpa(f.get("tam"), 20); if (!t) return "Escreva o tamanho novo."; txt = `tamanho: ${tamDe(x.detalhe) || "—"} → ${t}`; v.tam = t; }
      else return "";
      v.hist = (v.hist || []).concat([{ txt, data: new Date().toISOString(), por: "bendito" }]).slice(-20); O[id] = v;
      await env.LIMITS.put("ovr", JSON.stringify(O)); await limparCacheEstado();
      return `Mudado: ${x.marca} – ${x.nome}: ${txt}.`;
    } }
  if (String(f.get("acao") || "") === "cp_publicar") return await closetPublicarPor(env, f);
  const acao = String(f.get("acao") || ""), p = await cpLer(env, String(f.get("cp") || "")); if (!p) return "";
  if (acao === "cp_contratos") {
    const l = (await cpTodas(env)).filter(x => x.email === p.email && x.ct && x.st !== "recusada");
    const nome = String(p.donaNome || "").split(" ")[0];
    const lis = l.map(x => `<li style="margin:6px 0">${esc(x.marca)} – ${esc(x.nome)} · ${esc(String(x.preco))} € · <a href="${contratoUrl(x)}">contrato ${esc((x.contrato || {}).n || "")}</a></li>`).join("");
    const corpo = `<p>Olá, ${esc(nome)}!</p><p>Enviamos de novo os contratos de venda à consignação das suas peças no Bendito Closet. Cada peça tem o seu contrato: abra o link para ver e guardar em PDF.</p><ul style="padding-left:18px">${lis}</ul><p>Em resumo: quando uma peça se vende, fica com ${100 - CLOSET_COMISSAO}% do preço de venda, mais os portes que a cliente pagou. O Bendito Closet fica com ${CLOSET_COMISSAO}% de comissão. Transferimos para o seu IBAN depois de a cliente receber a peça e de passar o prazo de devolução.</p><p>Pode ver e gerir as suas peças em benditocloset.pt/vender.</p>`;
    const txt = l.map(x => `${x.marca} – ${x.nome} · ${x.preco} € · ${contratoUrl(x)}`).join("\n");
    const ok = await mail(env, p.email, "Os seus contratos · Bendito Closet", moldura("Os seus contratos", corpo), txt);
    await mail(env, "ola@benditocloset.pt", "Cópia: contratos enviados a " + p.donaNome, moldura("Cópia dos contratos", `<p>Enviado para ${esc(p.email)}:</p>` + corpo), txt);
    return ok ? `Contratos reenviados a ${p.donaNome} (${l.length} peças). A cópia chegou ao ola@.` : "O e-mail não saiu. Tente de novo daqui a pouco.";
  }
  if (acao === "cp_aprovar" && p.st === "pendente") {
    const preco = Math.round(+f.get("preco")); if (preco >= 3) p.preco = preco;
    const avisar = !!(p.espera || p.selfie); delete p.espera; delete p.selfie; delete p.pausa;
    p.st = "aprovada"; p.aprovada = new Date().toISOString(); p.okDona = true; await cpGravar(env, p); await limparCacheEstado();
    if (avisar) await avisarSeguidores(env, p.k, p.nick || "Closet", p.marca, p.nome, p.id).catch(() => {});
    try { await mail(env, p.email, "A sua peça já está no Bendito Closet!", moldura("Peça aprovada", `<p>Olá, ${esc(p.donaNome.split(" ")[0])}!</p><p><b>${esc(p.marca)} – ${esc(p.nome)}</b> foi aprovada e já está à venda por ${esc(String(p.preco))} €.</p><p>Vamos divulgá-la no Instagram do Bendito. Quando se vender, avisamos por e-mail com a morada para enviar.</p>`) + "", `A sua peça ${p.marca} – ${p.nome} foi aprovada e já está à venda por ${p.preco} €.`); } catch (e) {}
    return `Aprovada: ${p.marca} – ${p.nome}. Já aparece na loja.`;
  }
  if (acao === "cp_marca" && ["aprovada", "pendente"].includes(p.st)) {
    const m = limpa(f.get("marca"), 40); if (!m) return "Escreva a marca certa.";
    const antes = p.marca; p.marca = m; await cpGravar(env, p); await limparCacheEstado();
    return `Marca mudada: ${antes} → ${m} (${p.nome}).`;
  }
  if (acao === "cp_preco" && ["aprovada", "pendente"].includes(p.st)) {  // 02/01/2027: a Marianna também muda o preço na Gestão
    const v = Math.round(+String(f.get("preco") || "").replace(",", ".").replace(/[^\d.]/g, ""));
    if (!(v >= 1 && v <= 50000)) return "Escreva o preço novo (só o número).";
    const antes = p.preco; p.preco = v; (p.precoHist = p.precoHist || []).push({ de: antes, para: v, em: new Date().toISOString(), por: "bendito" });
    await cpGravar(env, p); await limparCacheEstado();
    return `Preço mudado: ${p.marca} – ${p.nome}: ${antes} € → ${v} €.`;
  }
  if (acao === "cp_tam" && ["aprovada", "pendente"].includes(p.st)) {
    const t = limpa(f.get("tam"), 20); if (!t) return "Escreva o tamanho novo.";
    p.tam = t; await cpGravar(env, p); await limparCacheEstado();
    return `Tamanho mudado: ${p.marca} – ${p.nome} agora é tamanho ${t}.`;
  }
  if (acao === "cp_pausar" && p.st === "aprovada") {
    p.st = "pendente"; p.auto = false; p.pausa = limpa(f.get("motivo"), 220) || "As fotos não mostram bem a peça. Precisamos de fotos com luz do dia, com a peça inteira e esticada, em fundo liso e claro."; await cpGravar(env, p); await limparCacheEstado();
    await qcAvisar(env, p, p.donaNome.split(" ")[0]);
    return `Em pausa: ${p.marca} – ${p.nome}. Saiu da loja e a vendedora recebeu o motivo por e-mail. Quando chegarem fotos novas, troque-as aqui e aprove.`;
  }
  if (acao === "cp_tirar" && p.st === "aprovada") {
    p.st = "recusada"; p.motivo = limpa(f.get("motivo"), 200) || "Não encaixa na curadoria do Bendito neste momento."; await cpGravar(env, p); await limparCacheEstado();
    try { await mail(env, p.email, "Sobre a sua peça no Bendito Closet", moldura("Peça retirada", `<p>Olá, ${esc(p.donaNome.split(" ")[0])}!</p><p>Retirámos <b>${esc(p.marca)} – ${esc(p.nome)}</b> da loja.</p><p>Motivo: ${esc(p.motivo)}</p><p>Pode corrigir e publicar de novo em benditocloset.pt/vender.</p>`), `Retirámos ${p.marca} – ${p.nome}. Motivo: ${p.motivo}`); } catch (e) {}
    return `Tirada do site: ${p.marca} – ${p.nome}. Avisámos por e-mail.`;
  }
  if (acao === "cp_recusar" && p.st === "pendente") {
    p.st = "recusada"; p.motivo = limpa(f.get("motivo"), 200) || "Não encaixa na curadoria do Bendito neste momento."; await cpGravar(env, p);
    try { await mail(env, p.email, "Sobre a sua peça no Bendito Closet", moldura("Peça não aprovada", `<p>Olá, ${esc(p.donaNome.split(" ")[0])}!</p><p>Desta vez não conseguimos aprovar <b>${esc(p.marca)} – ${esc(p.nome)}</b>.</p><p>Motivo: ${esc(p.motivo)}</p><p>Pode corrigir e subir de novo em benditocloset.pt/vender.</p>`), `Não aprovámos ${p.marca} – ${p.nome}. Motivo: ${p.motivo}`); } catch (e) {}
    return `Recusada: ${p.marca} – ${p.nome}. Avisámos por e-mail.`;
  }
  if (acao === "cp_foto") {
    const n = Math.max(0, Math.min((p.nf || 1), +f.get("n") || 0)), fl = f.get("foto");
    if (!fl || typeof fl.arrayBuffer !== "function") return "Escolha a foto nova.";
    const t = (fl.type || "").toLowerCase(); if (!["image/jpeg", "image/png", "image/webp"].includes(t)) return "A foto tem de ser JPG, PNG ou WebP.";
    const bin = await fl.arrayBuffer(); if (bin.byteLength < 5000 || bin.byteLength > 20000000) return "A foto é demasiado pequena ou grande.";
    const nova = n >= (p.nf || 1);
    if (nova && (p.nf || 1) >= CLOSET_MAX_FOTOS) return "Esta peça já tem o máximo de fotos.";
    await env.LIMITS.put(`cpimg:${p.id}:${n}`, bin, { metadata: { t } }); if (nova) p.nf = n + 1;
    if (nova && f.get("capa") === "1" && n > 0) {
      const a = await env.LIMITS.getWithMetadata(`cpimg:${p.id}:0`, "arrayBuffer");
      if (a.value) { await env.LIMITS.put(`cpimg:${p.id}:0`, bin, { metadata: { t } }); await env.LIMITS.put(`cpimg:${p.id}:${n}`, a.value, { metadata: a.metadata || { t: "image/jpeg" } }); }
    }
    p.v = (p.v || 0) + 1;
    if (p.selfie && p.st === "pendente" && (n === 0 || f.get("capa") === "1")) {
      p.st = "aprovada"; p.aprovada = new Date().toISOString(); p.auto = false; p.okDona = true; delete p.pausa; delete p.selfie; delete p.espera; await cpGravar(env, p); await limparCacheEstado();
      await avisarSeguidores(env, p.k, p.nick || "Closet", p.marca, p.nome, p.id).catch(() => {});
      try { await mail(env, p.email, "A sua peça já está no Bendito Closet!", moldura("Peça publicada", `<p>Olá, ${esc(String(p.donaNome || "").split(" ")[0])}!</p><p><b>${esc(p.marca)} – ${esc(p.nome)}</b> já tem a foto de capa e está à venda por ${esc(String(p.preco))} €.</p><p>Quando se vender, avisamos por e-mail com a morada para enviar. Pode ver e gerir as suas peças em benditocloset.pt/vender.</p>`), `${p.marca} – ${p.nome} já está à venda por ${p.preco} €.`); } catch (e) {}
      return `Capa nova em ${p.marca} – ${p.nome}: a peça voltou à loja e a vendedora foi avisada.`;
    }
    await cpGravar(env, p);
    return nova ? `Foto nova juntada a ${p.marca} – ${p.nome}${f.get("capa") === "1" ? " (ficou como capa; as fotos da vendedora continuam lá)" : ""}.` : `Foto ${n + 1} de ${p.marca} – ${p.nome} trocada.`;
  }
  if (acao === "cp_capa") {
    const n = +f.get("n") || 0; if (n <= 0 || n >= (p.nf || 1)) return "";
    const a = await env.LIMITS.getWithMetadata(`cpimg:${p.id}:0`, "arrayBuffer"), b = await env.LIMITS.getWithMetadata(`cpimg:${p.id}:${n}`, "arrayBuffer");
    if (!a.value || !b.value) return "";
    await env.LIMITS.put(`cpimg:${p.id}:0`, b.value, { metadata: b.metadata || { t: "image/jpeg" } }); await env.LIMITS.put(`cpimg:${p.id}:${n}`, a.value, { metadata: a.metadata || { t: "image/jpeg" } });
    p.v = (p.v || 0) + 1; await cpGravar(env, p); return `Nova capa escolhida para ${p.marca} – ${p.nome}.`;
  }
  if (acao === "cp_dev_pago") { const ses = String(f.get("ses") || ""); const d = (p.devolucoes || []).find(x => x.ses === ses && !x.pago); if (d) { d.pago = new Date().toISOString(); await cpGravar(env, p); return `Portes pagos a ${p.donaNome}: ${eur2(d.portes)}.`; } return ""; }
  if (acao === "cp_verif_ok" && p.st === "vendida" && p.venda && p.venda.verif && !(p.verif && p.verif.estado === "ok")) {
    const cod = limpa(f.get("track"), 30).toUpperCase().replace(/\s/g, ""); if (!/^[A-Z0-9]{8,30}$/.test(cod)) return "Escreva o código de seguimento do envio para a cliente.";
    const agora = new Date().toISOString(); if (p.envio) p.envioVend = p.envio;
    p.envio = { codigo: cod, data: agora }; p.verif = { estado: "ok", data: agora }; if (!p.rt) p.rt = rnd(12); await cpGravar(env, p);
    try { await cpAvisarCliente(env, p); } catch (e) { return "Marcada como verificada, mas o e-mail à cliente falhou: " + (e.message || e); }
    return `Verificada ✓ ${p.marca} – ${p.nome}. A cliente recebeu o código ${cod}.`;
  }
  if (acao === "cp_verif_nao" && p.st === "vendida" && p.venda && p.venda.verif) {
    const r = await closetVerifFalhou(env, p, limpa(f.get("motivo"), 300)); if (!r) return "Não foi possível reembolsar agora. Tente outra vez daqui a pouco.";
    return `Não passou: ${p.marca} – ${p.nome}. A cliente recebeu ${r.valor.toFixed(2).replace(".", ",")} € de volta e a vendedora foi avisada.`;
  }
  if (acao === "cp_pago" && p.st === "vendida" && p.venda && !p.pago) { p.pago = new Date().toISOString(); await cpGravar(env, p); return `Marcado como pago: ${p.donaNome}.`; }
  return "";
}
// Bendita Galeria: que obras chamam a atenção (18/12/2026). Contagem anónima por obra e por dia:
// [0] aberturas da obra, [1] cliques em comprar, [2] escolhida como presente, [3] vendas
async function galSomar(env, id, k, n = 1) {
  const dia = new Date().toISOString().slice(0, 10), key = "gev:" + dia;
  const cur = JSON.parse(await env.LIMITS.get(key) || "{}"); const c = cur[id] || [0, 0, 0, 0]; while (c.length < 4) c.push(0); c[k] += n; cur[id] = c;
  await env.LIMITS.put(key, JSON.stringify(cur), { expirationTtl: 86400 * 400 });
}
async function galeriaEv(req, env, j) {
  let b; try { b = JSON.parse((await req.text()).slice(0, 20000)); } catch (e) { return j({ ok: false }, 400); }
  const v = b && b.v && typeof b.v === "object" ? b.v : null; if (!v) return j({ ok: false }, 400);
  if (b.d) return j({ ok: true });
  const dia = new Date().toISOString().slice(0, 10), key = "gev:" + dia;
  const cur = JSON.parse(await env.LIMITS.get(key) || "{}"); let n = 0;
  for (const [id, a] of Object.entries(v)) {
    if (!GAL_OBRAS[id] || !Array.isArray(a) || n++ > 100) continue;
    const c = cur[id] || [0, 0, 0, 0]; while (c.length < 4) c.push(0);
    c[0] += Math.min(20, Math.max(0, +a[0] || 0)); c[1] += Math.min(10, Math.max(0, +a[1] || 0)); cur[id] = c;
  }
  await env.LIMITS.put(key, JSON.stringify(cur), { expirationTtl: 86400 * 400 });
  return j({ ok: true });
}
async function galeriaDias(env, dias) {
  const tot = {};
  for (let i = 0; i < dias; i++) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const o = JSON.parse(await env.LIMITS.get("gev:" + d) || "{}");
    for (const [id, c] of Object.entries(o)) { const t = tot[id] || [0, 0, 0, 0]; for (let k = 0; k < 4; k++) t[k] += c[k] || 0; tot[id] = t; }
  }
  return Object.entries(tot).map(([id, c]) => ({ id, nome: GAL_OBRAS[id] || id, a: c[0], c: c[1], p: c[2], v: c[3] }))
    .sort((x, y) => (y.v * 100 + y.p * 20 + y.c * 5 + y.a) - (x.v * 100 + x.p * 20 + x.c * 5 + x.a));
}
async function galeriaGestaoHtml(env) {
  const l = await galeriaDias(env, 30);
  if (!l.length) return "<p>Ainda sem números. Começam a contar a partir de 18/12/2026, quando alguém abrir uma obra na galeria.</p>";
  return `<p>Últimos 30 dias. Contagem anónima.</p><table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="text-align:left"><th>Obra</th><th>Aberta</th><th>Comprar</th><th>Presente</th><th>Vendas</th></tr>${l.slice(0, 30).map(x => `<tr style="border-top:1px solid #eee"><td><a href="https://benditocloset.pt/galeria/?o=${encodeURIComponent(x.id)}">${esc(x.nome)}</a></td><td>${x.a}</td><td>${x.c}</td><td>${x.p}</td><td>${x.v}</td></tr>`).join("")}</table>`;
}
// Bendito Match: contagem anónima de corações e cruzes por peça (sem dados pessoais). Um envio por visita, juntado por dia.
async function matchVotos(req, env, j) {
  let b; try { b = JSON.parse((await req.text()).slice(0, 20000)); } catch (e) { return j({ ok: false }, 400); }
  const v = b && b.v && typeof b.v === "object" ? b.v : null; if (!v) return j({ ok: false }, 400);
  if (b.d) { try { await somar(env, "d_match"); } catch (e) {} return j({ ok: true }); }
  const dia = new Date().toISOString().slice(0, 10), k = "mtd:" + dia;
  const cur = JSON.parse(await env.LIMITS.get(k) || "{}"); let n = 0;
  for (const [id, sim] of Object.entries(v)) {
    if (!/^[a-z0-9-]{2,80}$/.test(id) || n++ > 200) continue;
    const c = cur[id] || [0, 0]; if (sim) c[0]++; else c[1]++; cur[id] = c;
  }
  cur._s = (cur._s || 0) + 1;
  await env.LIMITS.put(k, JSON.stringify(cur), { expirationTtl: 86400 * 120 });
  return j({ ok: true });
}
async function matchGestaoHtml(env) {
  const tot = {}; let sess = 0;
  for (let i = 0; i < 30; i++) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const o = JSON.parse(await env.LIMITS.get("mtd:" + d) || "{}");
    for (const [id, c] of Object.entries(o)) { if (id === "_s") { sess += c; continue; } const t = tot[id] || [0, 0]; t[0] += c[0]; t[1] += c[1]; tot[id] = t; }
  }
  const ids = Object.keys(tot); if (!ids.length) return "<p>Ainda sem votos. Os números aparecem quando as visitas usarem o Match.</p>";
  let P = {}; try { P = await pecasDoSite(env); } catch (e) {}
  const nome = id => P[id] ? esc((P[id].marca ? P[id].marca + " · " : "") + P[id].nome) : esc(id);
  const linhas = ids.map(id => ({ id, s: tot[id][0], n: tot[id][1], v: tot[id][0] + tot[id][1] })).filter(x => x.v > 0);
  linhas.forEach(x => x.p = Math.round(100 * x.s / x.v));
  const tab = arr => `<table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="text-align:left"><th>Peça</th><th>&#9829;</th><th>&#10005;</th><th>% match</th></tr>${arr.map(x => `<tr style="border-top:1px solid #eee"><td><a href="https://benditocloset.pt/?peca=${encodeURIComponent(x.id)}">${nome(x.id)}</a></td><td>${x.s}</td><td>${x.n}</td><td><b>${x.p}%</b></td></tr>`).join("")}</table>`;
  const mais = linhas.slice().sort((a, b) => b.s - a.s || b.p - a.p).slice(0, 15);
  const menos = linhas.filter(x => x.v >= 3).sort((a, b) => a.p - b.p || b.v - a.v).slice(0, 8);
  return `<p>Últimos 30 dias · ${sess} visitas usaram o Match · ${linhas.reduce((a, x) => a + x.v, 0)} votos. Contagem anónima.</p><h3 style="font:400 18px Georgia,serif">Mais amadas</h3>${tab(mais)}${menos.length ? `<h3 style="font:400 18px Georgia,serif">Menos match (com 3 votos ou mais)</h3><p style="font-size:13px">Boas candidatas a foto nova ou preço mais baixo.</p>${tab(menos)}` : ""}`;
}
async function closetGestaoHtml(env, q) {
  const todas = await cpTodas(env), pend = todas.filter(p => p.st === "pendente"), vend = todas.filter(p => p.st === "vendida" && !p.pago);
  const eurf = v => (+v || 0).toFixed(2).replace(".", ",") + " €";
  const fm = (p, acao, html, extra) => `<form method="post" action="#cp-${esc(p.id)}" style="display:inline-flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 6px 0 0"><input type="hidden" name="cp" value="${esc(p.id)}"><input type="hidden" name="acao" value="${acao}">${html || ""}<button${extra || ""}>${{ cp_aprovar: "Aprovar", cp_recusar: "Recusar", cp_pausar: "Pausar (fotos)", cp_preco: "Mudar preço", cp_tam: "Mudar tamanho", cp_marca: "Mudar marca", cp_pago: "Já paguei", cp_tirar: "Tirar do site", cp_contratos: "Reenviar os contratos à vendedora", cp_verif_ok: "Verificada ✓ · enviei à cliente", cp_verif_nao: "Não passou · reembolsar" }[acao]}</button></form>`;
  // Indicadores (22/12/2026): closets abertos e ativos, peças publicadas e % vendidas
  let nAbertos = 0; try { let c; do { const l = await env.LIMITS.list({ prefix: "vend:", cursor: c }); nAbertos += l.keys.length; c = l.list_complete ? null : l.cursor; } while (c); } catch (e) {}
  const ativos = new Set(todas.filter(p => p.st === "aprovada").map(p => p.email)).size;
  const nPubl = todas.filter(p => ["aprovada", "vendida", "retirada"].includes(p.st)).length, nVend = todas.filter(p => p.st === "vendida").length;
  const kpi = (n, t) => `<div style="flex:1 1 120px;background:#fff;border:1px solid #E2D8CC;padding:12px 14px"><div style="font:600 26px Georgia,serif">${n}</div><div style="font-size:13px;color:#6F625C">${t}</div></div>`;
  let h = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 12px">${kpi(nAbertos, "closets abertos")}${kpi(ativos, "closets ativos (com peças à venda)")}${kpi(nPubl, "peças publicadas")}${kpi((nPubl ? Math.round(nVend / nPubl * 100) : 0) + "%", "peças vendidas (" + nVend + " de " + nPubl + ")")}</div>`;
  /* 28/12/2026 (pedido da Marianna: «tenho de ficar a dar zoom»): fotos grandes e, ao tocar, abrem em ecrã inteiro; desliza para ver as outras */
  h += `<div id="bzv" onclick="if(event.target===this||event.target.id==='bzx')this.style.display='none'" style="display:none;position:fixed;inset:0;z-index:99;background:rgba(20,14,15,.96)"><button id="bzx" style="position:absolute;top:10px;right:10px;z-index:2;background:#fff;border:0;font:600 18px system-ui;padding:8px 14px;border-radius:20px">✕ Fechar</button><div id="bzt" style="position:absolute;top:14px;left:14px;z-index:2;color:#fff;font:14px system-ui"></div><div id="bzs" style="display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory"></div></div><script>function bzVer(el){var g=el.getAttribute("data-g"),L=[].slice.call(document.querySelectorAll('img[data-g="'+g+'"]')),k=L.indexOf(el),s=document.getElementById("bzs"),t=document.getElementById("bzt");s.innerHTML=L.map(function(i){return '<div style="flex:0 0 100%;height:100%;display:flex;align-items:center;justify-content:center;scroll-snap-align:center"><img src="'+i.src+'" style="max-width:100%;max-height:100%;object-fit:contain"></div>'}).join("");document.getElementById("bzv").style.display="block";s.scrollLeft=k*s.clientWidth;var f=function(){t.textContent=(Math.round(s.scrollLeft/s.clientWidth)+1)+" de "+L.length};f();s.onscroll=f}</script>`;
  h += `<p style="color:#6F625C">${todas.filter(p => p.st === "aprovada").length} à venda · ${pend.length} para aprovar · ${vend.length} vendidas por pagar · comissão ${CLOSET_COMISSAO}%</p>`;
  const fotosH = p => `<div style="display:flex;gap:10px;overflow-x:auto;padding-bottom:6px;scroll-snap-type:x mandatory">${Array.from({ length: p.nf || 1 }, (_, i) => `<div style="flex:0 0 auto;text-align:center;font-size:12px"><img src="${fotoUrl(p.id, i, p.v)}" data-g="${esc(p.id)}" onclick="bzVer(this)" loading="lazy" style="display:block;height:260px;width:auto;max-width:78vw;object-fit:cover;cursor:zoom-in;border:${i ? "1px solid #E6DCCF" : "3px solid #9E1420"}">${i ? "" : "<b>capa</b> · "}<form method="post" action="#cp-${esc(p.id)}" enctype="multipart/form-data" style="display:inline"><input type="hidden" name="cp" value="${esc(p.id)}"><input type="hidden" name="acao" value="cp_foto"><input type="hidden" name="n" value="${i}"><label style="text-decoration:underline;cursor:pointer">trocar<input id="cpf-${esc(p.id)}-${i}" type="file" name="foto" accept="image/jpeg,image/png,image/webp" style="display:none" onchange="this.form.submit()"></label></form>${i ? ` · <form method="post" action="#cp-${esc(p.id)}" style="display:inline"><input type="hidden" name="cp" value="${esc(p.id)}"><input type="hidden" name="acao" value="cp_capa"><input type="hidden" name="n" value="${i}"><button style="border:0;background:none;padding:0;text-decoration:underline;font:inherit;cursor:pointer">capa</button></form>` : ""}</div>`).join("")}${(p.nf || 1) < CLOSET_MAX_FOTOS ? `<form method="post" action="#cp-${esc(p.id)}" enctype="multipart/form-data" style="flex:0 0 auto"><input type="hidden" name="cp" value="${esc(p.id)}"><input type="hidden" name="acao" value="cp_foto"><input type="hidden" name="n" value="${p.nf || 1}"><input type="hidden" name="capa" value="1"><label style="display:flex;align-items:center;justify-content:center;text-align:center;height:260px;width:150px;border:2px dashed #9E1420;color:#9E1420;font-size:13px;cursor:pointer;padding:6px">+ Foto de modelo<br>(fica como capa)<input type="file" name="foto" accept="image/jpeg,image/png,image/webp" style="display:none" onchange="this.form.submit()"></label></form>` : ""}</div>`;
  h += pend.length ? pend.map(p => `<div class="e" id="cp-${esc(p.id)}">${fotosH(p)}
<p><b>${esc(p.marca)} – ${esc(p.nome)}</b> · ${esc(String(p.preco))} €<br>${esc(p.estado)}${p.tam ? " · tamanho " + esc(p.tam) : ""} · ${esc(p.cat)}<br>${esc(p.detalhe || "")}<br><span style="color:#6F625C">De ${esc(p.donaNome)} (${esc(p.email)}) · ${esc(new Date(p.criado).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon" }))}</span>${p.espera ? `<br><b style="color:#9E1420">À espera da sua aprovação</b> (veja as fotos, troque a capa se quiser e aprove, ou recuse)` : p.selfie ? `<br><b style="color:#9E1420">Selfie na capa:</b> ponha a foto de modelo como capa e a peça entra sozinha na loja` : p.pausa ? `<br><b style="color:#9E1420">Em pausa pelas fotos:</b> ${esc(p.pausa)} (troque as fotos e aprove, ou recuse)` : ""}${p.prova ? `<br><b>Marca de luxo:</b> <a href="/gestao?${q}&prova=${esc(p.id)}" target="_blank" rel="noopener">ver a prova de originalidade</a> (confira antes de aprovar)` : ""}${p.ct ? ` · <a href="${contratoUrl(p)}" target="_blank" rel="noopener">contrato</a>` : ""}</p>
${fm(p, "cp_marca", `<input name="marca" value="${esc(p.marca || "")}" placeholder="Marca" style="width:120px;padding:8px;border:1px solid #1C1517">`)}${fm(p, "cp_tam", `<input name="tam" value="${esc(p.tam || "")}" placeholder="Tamanho" style="width:80px;padding:8px;border:1px solid #1C1517">`)}${fm(p, "cp_aprovar", `<input name="preco" value="${esc(String(p.preco))}" inputmode="numeric" style="width:70px;padding:8px;border:1px solid #1C1517"> €`, ' style="background:#1C1517;color:#fff"')}${fm(p, "cp_recusar", `<input name="motivo" placeholder="Motivo (vai por e-mail)" style="padding:8px;border:1px solid #1C1517;min-width:200px">`)}</div>`).join("") : "<p>Nenhuma peça à espera de aprovação.</p>";
  { const ks = [...new Set(todas.map(p => p.k).filter(Boolean))]; const ops = [];
    for (const k of ks) { const d = JSON.parse((await env.LIMITS.get("consigna:" + k)) || "null"); if (d && d.email) ops.push(`<option value="${esc(k)}">${esc(d.nick || d.nome || k)}</option>`); }
    if (ops.length) h += `<details style="margin:14px 0;border:1px solid #E2D8CC;padding:10px 14px;background:#fff"><summary style="cursor:pointer"><b>Publicar no closet de um vendedor</b> (com a autorização dele)</summary><form method="post" enctype="multipart/form-data" style="display:grid;gap:8px;margin-top:10px"><input type="hidden" name="acao" value="cp_publicar"><select name="k" style="padding:8px">${ops.join("")}</select><input name="marca" placeholder="Marca" style="padding:8px"><input name="nome" placeholder="Nome da peça" style="padding:8px"><select name="cat" style="padding:8px">${CLOSET_CATS.map(c => `<option>${c}</option>`).join("")}</select><input name="tam" placeholder="Tamanho" style="padding:8px"><select name="estado" style="padding:8px">${CLOSET_ESTADOS.map(c => `<option>${esc(c)}</option>`).join("")}</select><input name="preco" placeholder="Preço (€)" inputmode="numeric" style="padding:8px"><textarea name="detalhe" placeholder="Descrição (tecido, estado, medidas)" rows="2" style="padding:8px"></textarea><input name="aut" placeholder="Como autorizou (ex.: WhatsApp, 22/12/2026)" style="padding:8px"><label>Fotos (a primeira é a capa): <input type="file" name="fotos" multiple accept="image/jpeg,image/png,image/webp"></label><button style="background:#1C1517;color:#fff;padding:10px">Publicar no closet</button></form></details>`; }
  const publ = todas.filter(p => p.st === "aprovada").sort((a, b) => (b.criado || "").localeCompare(a.criado || "")).slice(0, 80);
  if (publ.length) {
    h += `<h3 style="font:400 18px Georgia,serif;margin:18px 0 6px">À venda nos closets</h3><p style="font-size:13px;color:#6F625C">Toque numa foto para a trocar: a página volta a esta peça e ela continua à venda. Se alguma não servir, tire-a do site: a vendedora recebe o motivo por e-mail.</p>`;
    h += publ.map(p => `<div class="e" id="cp-${esc(p.id)}">${fotosH(p)}<p><b>${esc(p.marca)} – ${esc(p.nome)}</b> · ${esc(String(p.preco))} €<br>${esc(p.estado)}${p.tam ? " · tamanho " + esc(p.tam) : ""} · ${esc(p.cat)}<br><span style="color:#6F625C">De ${esc(p.donaNome)} (${esc(p.email)}) · ${esc(new Date(p.criado).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon" }))}</span></p>${fm(p, "cp_marca", `<input name="marca" value="${esc(p.marca || "")}" placeholder="Marca" style="width:120px;padding:8px;border:1px solid #1C1517">`)}${fm(p, "cp_tam", `<input name="tam" value="${esc(p.tam || "")}" placeholder="Tamanho" style="width:80px;padding:8px;border:1px solid #1C1517">`)}${fm(p, "cp_preco", `<input name="preco" value="${esc(String(p.preco))}" inputmode="numeric" style="width:80px;padding:8px;border:1px solid #1C1517"> €`)}${fm(p, "cp_pausar", `<input name="motivo" placeholder="O que está mal nas fotos (vai por e-mail)" style="padding:8px;border:1px solid #1C1517;min-width:220px">`)}${fm(p, "cp_tirar", `<input name="motivo" placeholder="Motivo (vai por e-mail)" style="padding:8px;border:1px solid #1C1517;min-width:200px">`)}</div>`).join("");
  }
  { const P = await pecasDoSite(env), donos = {};
    const ids = Object.keys(P).filter(id => P[id].closet && P[id].status !== "vendido");
    if (ids.length) {
      for (const id of ids) { const c = P[id].closet; if (!(c in donos)) { let d = null; try { d = JSON.parse((await env.LIMITS.get("consigna:" + c)) || "null"); } catch (e) {} donos[c] = d ? (d.nome || d.nick || c) : c; } }
      const fb = (id, acao, html, lab) => `<form method="post" action="#cpb-${esc(id)}" style="display:inline-flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 6px 0 0"><input type="hidden" name="cp" value="${esc(id)}"><input type="hidden" name="acao" value="${acao}">${html}<button>${lab}</button></form>`;
      const inp = (n, v, w, extra) => `<input name="${n}" value="${esc(String(v || ""))}" ${extra || ""} style="width:${w}px;padding:8px;border:1px solid #1C1517">`;
      h += `<h3 style="font:400 18px Georgia,serif;margin:18px 0 6px">Peças dos closets guardadas com o Bendito (${ids.length})</h3><p style="font-size:13px;color:#6F625C">Mudam-se aqui do mesmo jeito. O site e o pagamento usam o valor novo na hora.</p>`;
      h += ids.map(id => { const x = P[id], foto = x.foto ? "https://benditocloset.pt/" + x.foto.replace(/^\//, "") : "";
        return `<div class="e" id="cpb-${esc(id)}">${foto ? `<img src="${esc(foto)}" loading="lazy" style="display:block;height:220px;width:auto;max-width:70vw;object-fit:cover;margin-bottom:6px">` : ""}<p><b>${esc(x.marca)} – ${esc(x.nome)}</b> · ${esc(String(x.preco))} €${tamDe(x.detalhe) ? " · " + esc(tamDe(x.detalhe)) : ""}<br><span style="color:#6F625C">${esc(donos[x.closet])}</span></p>${fb(id, "cpb_preco", inp("preco", x.preco, 80, 'inputmode="numeric"') + " €", "Mudar preço")}${fb(id, "cpb_marca", inp("marca", x.marca, 120), "Mudar marca")}${fb(id, "cpb_tam", inp("tam", tamDe(x.detalhe), 90), "Mudar tamanho")}</div>`; }).join("");
    } }
  if (vend.length) {
    h += `<h3 style="font:400 18px Georgia,serif;margin:18px 0 6px">Vendidas: a pagar a quem vendeu</h3>`;
    for (const p of vend) { const v = await vendLer(env, p.email) || {}; const parte = (p.venda.parte || 0) + (p.venda.portes || 0);
      h += `<div class="e" id="cp-${esc(p.id)}"><b>${esc(p.marca)} – ${esc(p.nome)}</b> · encomenda ${esc(p.venda.ref || "")}<br>${esc(v.nome || p.donaNome)} · IBAN ${esc(v.iban || "por indicar")}<br>${p.envio ? `Enviada a ${esc(dataPt(p.envio.data))} · <a href="${linkSeg(p.envio.codigo)}" target="_blank" rel="noopener">${esc(p.envio.codigo)}</a> · ${p.recebido ? "a cliente confirmou que recebeu a " + esc(dataPt(p.recebido)) : "a cliente ainda não confirmou"}` : "<b>Ainda sem código de envio</b>"}<br>${await (async () => { const est = p.venda && p.venda.ses ? JSON.parse((await env.LIMITS.get("enc:" + p.venda.ses)) || "{}") : {}; if (est.devolucao || est.problema) return '<b style="color:#9E1420">Pagamento suspenso: a cliente pediu devolução ou reclamou.</b><br>'; const d = cpPagarEm(p); return d ? (d.getTime() <= Date.now() ? '<b style="color:#2E6B4F">Já pode pagar.</b><br>' : `Pagar a partir de <b>${esc(dataPt(d))}</b>.<br>`) : ""; })()}${p.ct ? `<a href="${contratoUrl(p)}" target="_blank" rel="noopener">Contrato ${esc((p.contrato || {}).n || "")}</a><br>` : ""}${p.venda.verif ? (p.verif && p.verif.estado === "ok" ? `<span style="display:block;color:#2E6B4F">✓ Verificação Bendito feita a ${esc(dataPt(p.verif.data))}${p.envioVend ? " · a vendedora enviou com " + esc(p.envioVend.codigo) : ""}</span>` : `<span style="display:block;background:#FBF3E6;border:1px solid #E2D8CC;padding:8px 10px;margin:6px 0"><b>Verificação Bendito:</b> a peça vem para a sua morada${p.envio ? " (a vendedora já enviou)" : ""}. Quando chegar, confira o estado e a descrição.<br>${fm(p, "cp_verif_ok", '<input name="track" placeholder="Código do envio para a cliente" style="padding:8px;border:1px solid #1C1517">')}<br>${fm(p, "cp_verif_nao", '<input name="motivo" placeholder="O que não está certo" style="padding:8px;border:1px solid #1C1517;min-width:200px">', ' onclick="return confirm(\'Reembolsar a cliente (peça, portes e verificação) e cancelar esta venda?\')"')}</span>`) : ""}<span style="display:block;background:#fff;border:1px solid #E2D8CC;padding:8px 10px;margin:6px 0">A cliente pagou <b>${eurf(p.venda.valor + (p.venda.portes || 0) + (p.venda.verif || 0))}</b> (peça ${eurf(p.venda.valor)} + portes ${eurf(p.venda.portes || 0)}${p.venda.verif ? " + verificação " + eurf(p.venda.verif) : ""})<br>Vai para a vendedora: <b>${eurf(parte)}</b> (${p.venda.semCom ? "sem comissão" : `peça − ${CLOSET_COMISSAO}% + portes`})<br>Fica no Bendito: <b>${eurf(Math.round((p.venda.valor - (p.venda.parte || 0) + (p.venda.verif || 0)) * 100) / 100)}</b> (${p.venda.semCom ? "sem comissão" : `comissão de ${CLOSET_COMISSAO}%`}${p.venda.verif ? " + verificação, que paga o envio à cliente" : ""}, antes da taxa do Stripe)</span>A pagar: <b>${eurf(parte)}</b> (valor ${eurf(p.venda.valor)}${p.venda.semCom ? ", sem comissão" : ` − ${CLOSET_COMISSAO}%`} + portes ${eurf(p.venda.portes || 0)}) · pagar depois da entrega e de ${DIAS_DEV} dias<br>${fm(p, "cp_pago", "", ' onclick="return confirm(\'Confirma que já transferiu?\')"')}</div>`; }
  }
  // Devoluções de closets: portes a pagar à vendedora (o Bendito paga, para ela não perder dinheiro)
  const devs = []; for (const p of todas) for (const d of (p.devolucoes || [])) if (d.portes && !d.pago) devs.push([p, d]);
  if (devs.length) {
    h += `<h3 style="font:400 18px Georgia,serif;margin:18px 0 6px">Devoluções: portes a pagar à vendedora</h3><p style="font-size:13px;color:#6F625C">A cliente desistiu e a peça voltou para a vendedora. O Bendito paga-lhe os portes que ela pagou no envio (o mesmo valor que a cliente pagou de portes).</p>`;
    for (const [p, d] of devs) { const v = await vendLer(env, p.email) || {};
      h += `<div class="e"><b>${esc(p.marca)} – ${esc(p.nome)}</b> · encomenda ${esc(d.ref || "")}<br>${esc(v.nome || p.donaNome)} · IBAN ${esc(v.iban || "por indicar")}<br>Pagar: <b>${eurf(d.portes)}</b> (portes do envio) · sai do Bendito${fm(p, "cp_dev_pago", `<input type="hidden" name="ses" value="${esc(d.ses)}">`, ' style="background:#1C1517;color:#fff"').replace(/>[^<]*<\/button>/, ">Já paguei os portes</button>")}</div>`; }
  }
  // Contratos de cada vendedora: links e botão para reenviar (com cópia para a loja)
  const porDona = {}; for (const p of todas) if (p.ct && p.st !== "recusada") (porDona[p.email] = porDona[p.email] || []).push(p);
  const emails = Object.keys(porDona);
  if (emails.length) {
    h += `<h3 style="font:400 18px Georgia,serif;margin:18px 0 6px">Contratos dos closets</h3><p style="font-size:13px;color:#6F625C">Cada peça tem o seu contrato. O botão volta a enviar os contratos à vendedora e manda uma cópia para ola@benditocloset.pt.</p>`;
    for (const em of emails) { const l = porDona[em];
      h += `<div class="e"><b>${esc(l[0].nick || l[0].donaNome)}</b> · ${esc(l[0].donaNome)} (${esc(em)})<br>${l.map(p => `${esc(p.marca)} – ${esc(p.nome)} · ${esc(String(p.preco))} € · <a href="${contratoUrl(p)}" target="_blank" rel="noopener">contrato ${esc((p.contrato || {}).n || "")}</a>`).join("<br>")}<br>${fm(l[0], "cp_contratos", "", ' style="background:#1C1517;color:#fff"')}</div>`;
    }
  }
  return h;
}

export default {
  async scheduled(ev, env, ctx) { env = envSeguro(env);
    ctx.waitUntil(avisoDani(env).catch(() => {}));
    /* 9h: o dia de ontem completo, incluindo a noite depois das 21h */
    if (ev.cron === "0 9 * * *") { ctx.waitUntil(enviarResumo(env, diaLx(new Date(Date.now() - 12 * 3600e3)), "n")); ctx.waitUntil(closetLembretes(env).catch(() => {})); return; }
    ctx.waitUntil(enviarResumo(env, undefined, ev.cron === "0 12 * * *" ? "m" : ev.cron === "0 17 * * *" ? "t" : "")); },
  async fetch(req, env, ctx) {
    env = envSeguro(env);
    if (ctx && env.LIMITS) { ctx.waitUntil(corrigirPecas(env)); ctx.waitUntil(selfiesAntigas(env)); ctx.waitUntil(avisoDaniTalvez(env)); }
    /* rede de segurança: se o resumo das 21h não saiu, o primeiro pedido depois das 21h15 (hora de Lisboa) envia-o */
    try {
      const hLx = +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()).replace(":", "");
      if (hLx >= 2115) { const dia = diaLx(); if (!(await env.LIMITS.get("resumo-ok:d:" + dia)) && !(await env.LIMITS.get("resumo-lock:" + dia))) { await env.LIMITS.put("resumo-lock:" + dia, "1", { expirationTtl: 1800 }); ctx.waitUntil(enviarResumo(env, dia, "").catch(() => {})); } }
    } catch (e) {}
    try { return await tratar(req, env, ctx); }
    catch (e) {
      const origin = req.headers.get("Origin") || "";
      return new Response(JSON.stringify({ error: "interno", detail: String((e && e.message) || e).slice(0, 300) }), { status: 500, headers: { "Access-Control-Allow-Origin": ALLOWED.includes(origin) ? origin : ALLOWED[0], "Content-Type": "application/json", "Vary": "Origin" } });
    }
  }
};
async function tratar(req, env, ctx) {
  {
    const origin = req.headers.get("Origin") || "";
    const cors = { "Access-Control-Allow-Origin": ALLOWED.includes(origin) ? origin : ALLOWED[0], "Access-Control-Allow-Methods": "POST,GET,OPTIONS", "Access-Control-Allow-Headers": "Content-Type, X-Bendito-Dono, X-Bendito-Sessao", "Vary": "Origin" };
    const j = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(req.url);
    if (url.pathname === "/") return j({ ok: true, service: "bendito-provador" });
    if (url.pathname === "/caucao" && req.method === "POST") return caucao(req, env, j);
    if (req.method === "POST" && /^\/(conta\/|closet\/|inscricao|galeria\/presente|comprar)/.test(url.pathname) && await banido(req)) return j({ error: "conta_indisponivel" }, 403);
    if (url.pathname === "/pecas/estado" && req.method === "GET") return estadoPecas(req, env, j);
    if (url.pathname === "/cupoes/estado" && req.method === "GET") {
      const out = {};
      for (const [cod, id] of Object.entries(CUPOES)) {
        try { const c = await stp(env, "coupons/" + id); out[cod] = { cupao: true, valido: c.valid, pct: c.percent_off, ate: c.redeem_by ? new Date(c.redeem_by * 1000).toISOString() : null }; } catch (e) { out[cod] = { cupao: false, erro: String(e.message || e).slice(0, 80) }; }
        try { const pc = await stp(env, "promotion_codes?limit=1&code=" + encodeURIComponent(cod)); const x = (pc.data || [])[0]; out[cod].codigo = x ? { ativo: x.active, ate: x.expires_at ? new Date(x.expires_at * 1000).toISOString() : null } : null; } catch (e) { out[cod].codigo = "erro"; }
      }
      return j(out);
    }
    if (url.pathname === "/verif") return j({ ok: !!((await env.LIMITS.get("cfg:morada")) || "").trim(), eur: VERIF_EUR });
    if (url.pathname === "/comprar" && req.method === "POST") { try { return await comprar(req, env, j); } catch (e) { try { await mail(env, "ola@benditocloset.pt", "ERRO no pagamento do site (interno)", moldura("Erro no pagamento", `<p>${esc(String((e && e.stack) || e).slice(0, 1500))}</p>`), String(e)); } catch (x) {} return j({ error: "interno" }, 500); } }
    if (url.pathname === "/galeria/comprar" && req.method === "POST") return galeriaComprar(req, env, j);
    if (url.pathname === "/galeria/ficheiro" && req.method === "POST") return galeriaFicheiro(req, env, j);
    if (url.pathname === "/galeria/chave" && req.method === "POST") return galeriaChave(req, env, j);
    if (url.pathname === "/galeria/selva" && req.method === "POST") return galeriaSelva(req, env, j);
    if (url.pathname === "/galeria/dono" && req.method === "POST") return galeriaDono(req, env, j);
    if (url.pathname === "/galeria/presente" && req.method === "POST") return galeriaPresente(req, env, j);
    if (url.pathname === "/assinatura" && req.method === "POST") return guardarContrato(req, env, j);
    if (url.pathname === "/ajuda" && req.method === "POST") return ajuda(req, env, j);
    if (url.pathname === "/tarot" && req.method === "POST") return tarotLeitura(req, env, j);
    if (url.pathname === "/lojas/pedido" && req.method === "POST") return lojaPedido(req, env, j);
    if (url.pathname === "/encomenda/procurar" && req.method === "POST") return encontrar(req, env, j);
    if (url.pathname === "/encomenda/acao" && req.method === "POST") return acaoCliente(req, env, j);
    if (url.pathname === "/ev" && req.method === "POST") return evento(req, env, ctx);
    if (url.pathname === "/inscricao" && req.method === "POST") return inscricao(req, env, j);
    if (url.pathname === "/sair" && req.method === "POST") return sairNewsletter(req, env, j);
    if (url.pathname === "/consigna/dona" && req.method === "POST") return consignaDona(req, env, j);
    if (url.pathname === "/resumo") {
      if (!env.OWNER_TOKEN || url.searchParams.get("t") !== env.OWNER_TOKEN) return new Response("Sem acesso", { status: 403 });
      const dia = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("dia") || "") ? url.searchParams.get("dia") : undefined;
      const res = url.searchParams.get("enviar") === "1" ? await enviarResumo(env, dia) : await resumoDia(env, dia);
      return new Response(JSON.stringify(res, null, 1), { headers: { "Content-Type": "application/json; charset=utf-8" } });
    }
    if (url.pathname === "/closet/perfil" && req.method === "POST") return closetPerfil(req, env, j);
    if (url.pathname === "/closet/eu" && req.method === "POST") return closetEu(req, env, j);
    if (url.pathname === "/closet/peca" && req.method === "POST") return closetPeca(req, env, j);
    if (url.pathname === "/closet/importar" && req.method === "POST") return closetImportar(req, env, j);
    if (url.pathname === "/closet/convite" && req.method === "POST") return closetConvite(req, env, j);
    if (url.pathname === "/closet/acao" && req.method === "POST") return closetAcao(req, env, j);
    if (url.pathname === "/closet/bendito" && req.method === "POST") return closetBendito(req, env, j);
    if (url.pathname === "/closet/bendito-acao" && req.method === "POST") return closetBenditoAcao(req, env, j);
    if (url.pathname === "/closet/denuncia" && req.method === "POST") return closetDenuncia(req, env, j);
    if (url.pathname.startsWith("/closet/foto/")) return closetFoto(env, url);
    if (url.pathname.startsWith("/closet/rosto/")) return closetRosto(env, url);
    if (url.pathname === "/closet/lista" && req.method === "GET") return kvCache(env, "cache:cl-lista", 120, () => closetLista(env, j));
    if (url.pathname.startsWith("/closet/recebi/")) return closetRecebi(env, url);
    if (url.pathname.startsWith("/closet/contrato/")) return closetContrato(env, url);
    if (url.pathname.startsWith("/closet/contrato-guarda/")) return closetContratoGuarda(env, url);
    if (url.pathname.startsWith("/closet/tenho/")) return closetTenho(req, env, url);
    if (url.pathname === "/closet/loja" && req.method === "GET") return kvCache(env, "cache:cl-loja:" + String(url.searchParams.get("d") || "").toLowerCase().slice(0, 40), 90, () => closetLoja(env, url, j));
    if (url.pathname === "/match/votos" && req.method === "POST") return matchVotos(req, env, j);
    if (url.pathname === "/galeria/ev" && req.method === "POST") return galeriaEv(req, env, j);
    if (url.pathname === "/avaliacao" && req.method === "POST") return avaliacao(req, env, j);
    if (url.pathname === "/gestao/relatorio") return relatorio(req, env, url);
    if (url.pathname === "/gestao/natal") return paginaNatal(req, env, url);
    if (url.pathname === "/gestao/dani") return paginaDani(req, env, url);
    if (url.pathname === "/gestao") return gestao(req, env, url);
    if (url.pathname === "/etiqueta") return etiqueta(env, url);
    if (url.pathname === "/encomenda/confirmar" && req.method === "POST") return confirmar(req, env, j);
    if (url.pathname === "/conta/entrar" && req.method === "POST") return contaEntrar(req, env, j);
    if (url.pathname === "/conta/codigo" && req.method === "POST") return contaCodigo(req, env, j);
    if (url.pathname === "/conta/validar" && req.method === "POST") return contaValidar(req, env, j);
    if (url.pathname === "/conta/eu" && req.method === "POST") return contaEu(req, env, j);
    if (url.pathname === "/perfil" && req.method === "POST") return perfilVer(req, env, j);
    if (url.pathname === "/perfil/seguir" && req.method === "POST") return seguir(req, env, j);
    if (url.pathname === "/perfil/eu" && req.method === "POST") return perfilEu(req, env, j);
    if (url.pathname === "/conta/perfil" && req.method === "POST") return contaPerfil(req, env, j);
    if (url.pathname === "/conta/fav" && req.method === "POST") return contaFav(req, env, j);
    if (url.pathname === "/conta/sair" && req.method === "POST") return contaSair(req, env, j);
    const mc = url.pathname.match(/^\/contrato\/(BC-[A-Z0-9]{4}-[a-f0-9]{16})$/);
    if (mc && req.method === "GET") return verContrato(mc[1], env);
    if (!ALLOWED.includes(origin)) return j({ error: "origin" }, 403);
    if (url.pathname === "/run" && req.method === "POST") {
      const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10);
      const PER = +(env.PER_DAY || 3), TOTAL = +(env.TOTAL_DAY || 40);
      const kIp = `ip:${day}:${ip}`, kAll = `all:${day}`;
      const nIp = +((await env.LIMITS.get(kIp)) || 0), nAll = +((await env.LIMITS.get(kAll)) || 0);
      const dono = (await eDona(req, env));
      if (!dono && nIp >= PER) return j({ error: "limit_user" }, 429);
      if (!dono && nAll >= TOTAL) { return j({ error: "limit_day", notify: await avisar(env, "cheio") }, 429); }
      let b; try { b = await req.json(); } catch (e) { return j({ error: "bad_json" }, 400); }
      if (typeof b.model_image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(b.model_image) || b.model_image.length > 4e6) return j({ error: "bad_image" }, 400);
      if (typeof b.garment_image !== "string" || !/^https:\/\/benditocloset\.pt\//.test(b.garment_image)) return j({ error: "bad_garment" }, 400);
      const category = ["tops", "bottoms", "one-pieces", "shoes", "bags", "accessories"].includes(b.category) ? b.category : "auto";
      const r = await fetch("https://api.fashn.ai/v1/run", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + env.FASHN_KEY },
        body: JSON.stringify({ model_name: "tryon-max", inputs: { model_image: b.model_image, product_image: b.garment_image, generation_mode: "balanced", prompt: b.hint === "layer" ? LAYER : (PROMPT[category] || PROMPT.auto) + (HINT[b.hint] || "") + (category === "accessories" ? KEEP_ACC : KEEP) + (category === "tops" ? (b.jeans ? JEANS_ALL : JEANS_BARE) : (FILL[category] || "")), resolution: "1k", return_base64: true, output_format: "jpeg" } }) });
      let o = {}; try { o = await r.json(); } catch (e) {}
      if (!r.ok || !o.id) {
        const det = String((o.error && (o.error.name || o.error.message || o.error)) || r.status);
        // Sem créditos na FASHN: mostrar "provador cheio hoje" em vez de erro
        if (r.status === 402 || /credit|balance|quota|insufficient/i.test(det)) { return j({ error: "limit_day", notify: await avisar(env, "creditos") }, 429); }
        return j({ error: "fashn", detail: det }, 502);
      }
      try { const kl = "provlog:" + diaLx(); const lg = JSON.parse((await env.LIMITS.get(kl)) || "[]"); lg.push({ h: new Date().toLocaleTimeString("pt-PT", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit" }), d: dono ? 1 : 0 }); await env.LIMITS.put(kl, JSON.stringify(lg.slice(-200)), { expirationTtl: 86400 * 10 }); } catch (e) {}
      if (dono) { try { const kd = "dprov:" + day; await env.LIMITS.put(kd, String(+((await env.LIMITS.get(kd)) || 0) + 1), { expirationTtl: 172800 }); } catch (e) {} }
      if (!dono) {
        await env.LIMITS.put(kIp, String(nIp + 1), { expirationTtl: 172800 });
        await env.LIMITS.put(kAll, String(nAll + 1), { expirationTtl: 172800 });
        await env.LIMITS.put("job:" + o.id, kIp, { expirationTtl: 86400 });
      }
      return j({ id: o.id, left: PER - nIp - 1 });
    }
    if (url.pathname === "/teste-aviso" && req.method === "POST") {
      if (!(await eDona(req, env))) return j({ error: "no" }, 403);
      return j({ ok: true, notify: "teste" });
    }
    if (url.pathname === "/left" && req.method === "GET") {
      // Quantas provas a pessoa ainda tem hoje (não gasta nada)
      const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10);
      const PER = +(env.PER_DAY || 3), dono = (await eDona(req, env));
      const nIp = +((await env.LIMITS.get(`ip:${day}:${ip}`)) || 0);
      return j({ per: PER, left: dono ? 999 : Math.max(0, PER - nIp), dono: !!dono });
    }
    if (url.pathname === "/face" && req.method === "POST") {
      // Só o rosto na foto: a FASHN cria um corpo (meio corpo) a partir do rosto, para depois provar a peça. Conta como 1 prova.
      const ip = req.headers.get("CF-Connecting-IP") || "x", day = new Date().toISOString().slice(0, 10);
      const PER = +(env.PER_DAY || 3), TOTAL = +(env.TOTAL_DAY || 40);
      const kIp = `ip:${day}:${ip}`, kAll = `all:${day}`;
      const nIp = +((await env.LIMITS.get(kIp)) || 0), nAll = +((await env.LIMITS.get(kAll)) || 0);
      const dono = (await eDona(req, env));
      if (!dono && nIp >= PER) return j({ error: "limit_user" }, 429);
      if (!dono && nAll >= TOTAL) { return j({ error: "limit_day", notify: await avisar(env, "cheio") }, 429); }
      let b; try { b = await req.json(); } catch (e) { return j({ error: "bad_json" }, 400); }
      if (typeof b.face_image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(b.face_image) || b.face_image.length > 4e6) return j({ error: "bad_image" }, 400);
      const r = await fetch("https://api.fashn.ai/v1/run", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + env.FASHN_KEY },
        body: JSON.stringify({ model_name: "face-to-model", inputs: { face_image: b.face_image, aspect_ratio: "2:3", resolution: "1k", generation_mode: "fast", return_base64: true, output_format: "jpeg" } }) });
      let o = {}; try { o = await r.json(); } catch (e) {}
      if (!r.ok || !o.id) {
        const det = String((o.error && (o.error.name || o.error.message || o.error)) || r.status);
        // Sem créditos na FASHN: mostrar "provador cheio hoje" em vez de erro
        if (r.status === 402 || /credit|balance|quota|insufficient/i.test(det)) { return j({ error: "limit_day", notify: await avisar(env, "creditos") }, 429); }
        return j({ error: "fashn", detail: det }, 502);
      }
      try { const kl = "provlog:" + diaLx(); const lg = JSON.parse((await env.LIMITS.get(kl)) || "[]"); lg.push({ h: new Date().toLocaleTimeString("pt-PT", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit" }), d: dono ? 1 : 0 }); await env.LIMITS.put(kl, JSON.stringify(lg.slice(-200)), { expirationTtl: 86400 * 10 }); } catch (e) {}
      if (dono) { try { const kd = "dprov:" + day; await env.LIMITS.put(kd, String(+((await env.LIMITS.get(kd)) || 0) + 1), { expirationTtl: 172800 }); } catch (e) {} }
      if (!dono) {
        await env.LIMITS.put(kIp, String(nIp + 1), { expirationTtl: 172800 });
        await env.LIMITS.put(kAll, String(nAll + 1), { expirationTtl: 172800 });
        await env.LIMITS.put("job:" + o.id, kIp, { expirationTtl: 86400 });
      }
      return j({ id: o.id, left: PER - nIp - 1 });
    }
    const m = url.pathname.match(/^\/status\/([\w-]{8,80})$/);
    if (m && req.method === "GET") {
      const r = await fetch("https://api.fashn.ai/v1/status/" + m[1], { headers: { "Authorization": "Bearer " + env.FASHN_KEY } });
      let o = {}; try { o = await r.json(); } catch (e) {}
      if ((o.status || "failed") === "failed") {
        // Prova que falhou não conta para o limite da pessoa
        const k = await env.LIMITS.get("job:" + m[1]);
        if (k) { await env.LIMITS.delete("job:" + m[1]); const n = +((await env.LIMITS.get(k)) || 0); if (n > 0) await env.LIMITS.put(k, String(n - 1), { expirationTtl: 172800 }); }
      }
      return j({ status: o.status || "failed", output: o.output || null, error: o.error ? (o.error.name || o.error.message || String(o.error)) : null });
    }
    return j({ error: "not_found" }, 404);
  }
};

