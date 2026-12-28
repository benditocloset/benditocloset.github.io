/* Inscrições por e-mail: além do aviso que já vai pelo FormSubmit, guarda a inscrição no servidor do Bendito
   e avisa a Marianna por e-mail, para nenhuma se perder. Só copia o e-mail, a origem e a língua. */
(function () {
  if (window.__bcInsc) return; window.__bcInsc = 1;
  var API = "https://bendito-provador-ia.nn45hn9bvr.workers.dev/inscricao", f0 = window.fetch;
  if (!f0) return;
  window.fetch = function (u, o) {
    try {
      if (typeof u === "string" && u.indexOf("formsubmit.co/ajax/") > -1 && o && typeof o.body === "string") {
        var d = JSON.parse(o.body);
        if (d && d.email) f0(API, { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
          body: JSON.stringify({ email: String(d.email), origem: String(d.origem || d._subject || "site").slice(0, 80), lingua: String(d.lingua || document.documentElement.lang || "pt").slice(0, 8) }) }).catch(function () {});
      }
    } catch (e) {}
    return f0.apply(this, arguments);
  };
})();
