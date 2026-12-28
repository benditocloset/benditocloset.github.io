/* Seletor de idioma: na lista aparecem os nomes das línguas; fechado mostra só a língua (PT para os dois portugueses), para ninguém pensar que BR quer dizer «só para o Brasil». */
(function () {
  var s = document.getElementById("lg"); if (!s || s.dataset.lgw) return; s.dataset.lgw = "1";
  var N = { pt: "Português (Portugal)", br: "Português (Brasil)", en: "English", es: "Español", fr: "Français", de: "Deutsch", it: "Italiano" };
  Array.prototype.forEach.call(s.options, function (o) { if (N[o.value]) o.textContent = N[o.value]; });
  var w = document.createElement("span"); w.className = "lgw"; s.parentNode.insertBefore(w, s); w.appendChild(s);
  var v = document.createElement("span"); v.className = "lgv"; v.setAttribute("aria-hidden", "true"); w.appendChild(v);
  function up() { var k = s.value || "pt"; v.textContent = (k === "br" ? "PT" : k.toUpperCase()) + " ▾"; }
  up(); s.addEventListener("change", up);
  var st = document.createElement("style");
  st.textContent = ".lgw{position:relative;display:inline-flex;margin-left:6px;vertical-align:middle}.lgw .lg{position:absolute!important;inset:0;opacity:0!important;width:100%!important;height:100%!important;margin:0!important;cursor:pointer;font-size:16px!important}.lgv{display:inline-block;border:1px solid currentColor;border-radius:999px;padding:5px 10px;font:600 12px \"DM Sans\",sans-serif;letter-spacing:.06em;opacity:.85;pointer-events:none;white-space:nowrap}";
  document.head.appendChild(st);
})();
