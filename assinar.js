/* Cadastro na revista/mailing do Bendito Closet.
   Uso: <div data-assinar="Origem"></div> + <script src="/assinar.js" defer></script>
   Os e-mails chegam a ola@benditocloset.pt (FormSubmit), com consentimento explícito. */
(function () {
  var TX = {
    pt: { k: "Bendito Closet · tudo num só registo", t: "Receba o Bendito no seu e-mail", p: "A revista do mês, as peças novas antes de todos, a sua previsão astral semanal e o cupão BENDITO10 (−10% na 1.ª compra, exceto peças de 100 € ou mais).", e: "O seu e-mail", b: "Quero receber", c: "Ao tocar em «Quero receber», aceita receber e-mails do Bendito Closet. Pode cancelar quando quiser.", need: "Escreva o seu e-mail.", ok: "Está inscrita! ✦ O seu cupão: BENDITO10 (−10% na 1.ª compra, exceto peças de 100 € ou mais)." },
    en: { k: "Bendito Closet · one sign-up for everything", t: "Get Bendito in your inbox", p: "The monthly magazine, new pieces before anyone else, your weekly horoscope and the BENDITO10 coupon (−10% on your first order, except items of €100 or more).", e: "Your e-mail", b: "Sign me up", c: "By tapping \"Sign me up\", you agree to receive e-mails from Bendito Closet. You can unsubscribe at any time.", need: "Enter your e-mail.", ok: "You're in! ✦ Your coupon: BENDITO10 (−10% on your first order, except items of €100 or more)." },
    es: { k: "Bendito Closet · un solo registro", t: "Recibe Bendito en tu e-mail", p: "La revista del mes, las piezas nuevas antes que nadie, tu horóscopo semanal y el cupón BENDITO10 (−10% en tu primera compra, excepto piezas de 100 € o más).", e: "Tu e-mail", b: "Quiero recibirla", c: "Al tocar «Quiero recibirla», aceptas recibir e-mails de Bendito Closet. Puedes darte de baja cuando quieras.", need: "Escribe tu e-mail.", ok: "¡Ya estás dentro! ✦ Tu cupón: BENDITO10 (−10% en tu primera compra, excepto piezas de 100 € o más)." },
    fr: { k: "Bendito Closet · une seule inscription", t: "Recevez Bendito par e-mail", p: "Le magazine du mois, les nouvelles pièces en avant-première, votre horoscope de la semaine et le code BENDITO10 (−10 % sur la 1re commande, sauf pièces de 100 € ou plus).", e: "Votre e-mail", b: "Je m'inscris", c: "En touchant « Je m'inscris », vous acceptez de recevoir des e-mails de Bendito Closet. Désinscription à tout moment.", need: "Indiquez votre e-mail.", ok: "C'est fait ! ✦ Votre code : BENDITO10 (−10 % sur la 1re commande, sauf pièces de 100 € ou plus)." },
    de: { k: "Bendito Closet · eine Anmeldung für alles", t: "Bendito per E-Mail", p: "Das Magazin des Monats, neue Teile vor allen anderen, Ihr Wochenhoroskop und der Code BENDITO10 (−10 % auf die erste Bestellung, außer Teile ab 100 €).", e: "Deine E-Mail", b: "Anmelden", c: "Mit „Anmelden“ stimmst du zu, E-Mails von Bendito Closet zu erhalten. Abmeldung jederzeit möglich.", need: "Gib deine E-Mail ein.", ok: "Du bist dabei! ✦ Dein Code: BENDITO10 (−10 % auf die erste Bestellung, außer Teile ab 100 €)." },
    it: { k: "Bendito Closet · un'unica iscrizione", t: "Ricevi Bendito via e-mail", p: "La rivista del mese, i nuovi capi in anteprima, il tuo oroscopo settimanale e il codice BENDITO10 (−10% sul primo ordine, esclusi capi da 100 € in su).", e: "La tua e-mail", b: "Iscrivimi", c: "Toccando «Iscrivimi», accetti di ricevere e-mail da Bendito Closet. Puoi disiscriverti quando vuoi.", need: "Scrivi la tua e-mail.", ok: "Sei iscritta! ✦ Il tuo codice: BENDITO10 (−10% sul primo ordine, esclusi capi da 100 € in su)." }
  };

  /* Data de nascimento (opcional): para a previsão astral e para conhecermos a faixa etária de quem se inscreve */
  var NX = {
    pt: { l: "Data de nascimento (opcional) · para receber a sua previsão astral", d: "Dia", m: "Mês", y: "Ano", M: ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"] },
    en: { l: "Date of birth (optional) · to get your weekly horoscope", d: "Day", m: "Month", y: "Year", M: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"] },
    es: { l: "Fecha de nacimiento (opcional) · para recibir tu horóscopo", d: "Día", m: "Mes", y: "Año", M: ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"] },
    fr: { l: "Date de naissance (facultatif) · pour recevoir votre horoscope", d: "Jour", m: "Mois", y: "Année", M: ["janv","févr","mars","avr","mai","juin","juil","août","sept","oct","nov","déc"] },
    de: { l: "Geburtsdatum (optional) · für Ihr Wochenhoroskop", d: "Tag", m: "Monat", y: "Jahr", M: ["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"] },
    it: { l: "Data di nascita (facoltativa) · per ricevere il tuo oroscopo", d: "Giorno", m: "Mese", y: "Anno", M: ["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"] }
  };
  var SIG = [[1,20,"Capricórnio"],[2,19,"Aquário"],[3,20,"Peixes"],[4,20,"Carneiro"],[5,21,"Touro"],[6,21,"Gémeos"],[7,22,"Caranguejo"],[8,23,"Leão"],[9,23,"Virgem"],[10,23,"Balança"],[11,22,"Escorpião"],[12,22,"Sagitário"],[12,31,"Capricórnio"]];
  window.bcNasc = {
    html: function (lg) {
      var t = NX[lg] || NX.pt, y = new Date().getFullYear(), o = function (v, x) { return '<option value="' + v + '">' + x + '</option>'; };
      var d = o("", t.d), m = o("", t.m), a = o("", t.y), i;
      for (i = 1; i <= 31; i++) d += o(i, i);
      for (i = 0; i < 12; i++) m += o(i + 1, t.M[i]);
      for (i = y - 14; i >= y - 95; i--) a += o(i, i);
      return '<div class="bc-nasc"><div class="bc-nasc-l">' + t.l + '</div><div class="bc-nasc-s"><select name="nd" aria-label="' + t.d + '">' + d + '</select><select name="nm" aria-label="' + t.m + '">' + m + '</select><select name="ny" aria-label="' + t.y + '">' + a + '</select></div></div>';
    },
    valor: function (root) {
      var g = function (n) { var e = root && root.querySelector("select[name=" + n + "]"); return e ? +e.value : 0; };
      var d = g("nd"), m = g("nm"), y = g("ny"); if (!d || !m || !y) return { nascimento: "", idade: "", signo: "" };
      var now = new Date(), age = now.getFullYear() - y - ((now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) ? 1 : 0), sg = "";
      for (var k = 0; k < SIG.length; k++) { if (m < SIG[k][0] || (m === SIG[k][0] && d <= SIG[k][1])) { sg = SIG[k][2]; break; } }
      return { nascimento: (d < 10 ? "0" : "") + d + "/" + (m < 10 ? "0" : "") + m + "/" + y, idade: age, signo: sg };
    }
  };
  var css0 = document.createElement("style");
  css0.textContent = "html.maison .as-box h3{color:#F7EFE8!important}.bc-nasc{width:100%;margin:2px 0 8px}.bc-nasc-l{font-size:12.5px;opacity:.85;margin:0 0 6px;text-align:left}.bc-nasc-s{display:flex;gap:6px}.bc-nasc-s select{flex:1 1 0;min-width:0}" +
    "#pop .bc-nasc-s select{width:100%;box-sizing:border-box;font:inherit;font-size:16px;background:#fff;color:#111;border:0;border-bottom:1px solid #111;border-radius:0;padding:10px 2px;margin-bottom:12px}";
  document.head.appendChild(css0);
  function lang() { var l = (document.documentElement.lang || "pt").slice(0, 2).toLowerCase(); return TX[l] ? l : "pt"; }
  var css = document.createElement("style");
  css.textContent = ".as-box{background:#1C1517;color:#F7EFE8;border-radius:18px;padding:28px 22px;margin:34px auto;max-width:760px;font-family:'DM Sans',system-ui,sans-serif;text-align:left}" +
    ".as-box .as-k{font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#E7A6B8;font-weight:600}" +
    ".as-box h3{font-family:'Bodoni Moda',Georgia,serif;font-weight:400;font-style:italic;font-size:clamp(26px,5vw,36px);line-height:1.1;margin:8px 0 8px;color:#fff!important}" +
    ".as-box p{margin:0 0 16px;color:#d8cdc6;font-size:14.5px;line-height:1.5}" +
    ".as-box form{display:flex;gap:8px;flex-wrap:wrap}.as-box input[type=email]{flex:1 1 220px;min-width:0;border:1px solid #5b4d50;background:#2a2124;color:#fff;border-radius:999px;padding:13px 18px;font:inherit;font-size:15px}" +
    ".as-box select{flex:1 1 160px;min-width:0;border:1px solid #5b4d50;background:#2a2124;color:#fff;border-radius:999px;padding:13px 18px;font:inherit;font-size:15px}" +
    ".as-box button{border:0;border-radius:999px;padding:13px 22px;background:#E7A6B8;color:#1C1517;font:600 14px 'DM Sans',system-ui,sans-serif;cursor:pointer}" +
    ".as-box label{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;color:#bfb2ab;margin-top:12px;line-height:1.4}.as-box label input{margin-top:2px;accent-color:#E7A6B8}" +
    ".as-box .as-h{color:#ffb4c2;font-size:13px;margin-top:8px}.as-box .as-ok{font-size:16px;color:#fff;margin:4px 0 0}";
  document.head.appendChild(css);
  function render(el) {
    var t = TX[lang()], done = false;
    try { done = localStorage.getItem("bc-revista") === "inscrita"; } catch (e) {}
    el.innerHTML = '<div class="as-box"><div class="as-k">' + t.k + '</div><h3>' + t.t + '</h3>' +
      (done ? '<p class="as-ok">' + t.ok + '</p>' :
      '<p>' + t.p + '</p><form novalidate><input type="email" autocomplete="email" placeholder="' + t.e + '" aria-label="' + t.e + '" required>' + (window.bcPais ? bcPais.select(lang(), "as-pais") : "") + bcNasc.html(lang()) + '<button type="submit">' + t.b + '</button></form>' +
      '<label class="as-note"><span>' + t.c + ' <a href="/privacidade/" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">' + (lang()==="pt"?"Política de privacidade":"Privacy policy") + '</a></span></label><div class="as-h" hidden>' + t.need + '</div>') + '</div>';
    var f = el.querySelector("form"); if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var em = f.querySelector("input[type=email]").value.trim(), ok = true, h = el.querySelector(".as-h");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) || !ok) { h.hidden = false; return; }
      try {
        fetch("https://formsubmit.co/ajax/ola@benditocloset.pt", { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ email: em, pais: (window.bcPais ? bcPais.valor(f.querySelector("select[name=pais]")).pais : ""), fuso: (window.bcPais ? bcPais.valor().fuso : ""), lingua: lang(), nascimento: bcNasc.valor(f).nascimento, idade: bcNasc.valor(f).idade, signo: bcNasc.valor(f).signo, origem: el.getAttribute("data-assinar") || "Site", consentimento: "Sim", _subject: "Nova inscrição no Bendito Closet (registo geral)", _template: "table", _captcha: "false" }), keepalive: true }).catch(function () {});
      } catch (x) {}
      try { localStorage.setItem("bc-revista", "inscrita"); localStorage.setItem("bc-cupao", "BENDITO10"); } catch (x) {}
      el.querySelector(".as-box").innerHTML = '<div class="as-k">' + t.k + '</div><h3>' + t.t + '</h3><p class="as-ok">' + t.ok + '</p>';
    });
  }
  function all() { document.querySelectorAll("[data-assinar]").forEach(render); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", all); else all();
  new MutationObserver(all).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.bcAssinar = all;
})();
