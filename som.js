/* Som opcional do oráculo da Madame Bendita: começa desligado, a pessoa liga se quiser.
   Tudo é gerado no navegador (Web Audio), sem ficheiros de música. */
(function () {
  var L = { pt: "Som", br: "Som", en: "Sound", es: "Sonido", fr: "Son", de: "Ton", it: "Suono" };
  var lang = "pt";
  try { lang = (localStorage.getItem("bc-or-lang") || document.documentElement.lang || "pt").slice(0, 2).toLowerCase(); } catch (e) {}
  if (lang === "pt") { try { if (localStorage.getItem("bc-or-lang") === "br") lang = "br"; } catch (e) {} }
  var label = L[lang] || L.pt;

  var ctx = null, master = null, fx = null, padNodes = [], on = false, shimmerT = null;

  function init() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    fx = ctx.createGain(); fx.gain.value = 0; fx.connect(ctx.destination);
    loadMusic();
  }

  var musicBuf = null, musicSrc = null, loading = false;
  function loadMusic() {
    if (musicBuf || loading || !ctx) return;
    loading = true;
    fetch("/som/madame-bendita.mp3").then(function (r) { return r.arrayBuffer(); })
      .then(function (b) { return new Promise(function (ok, ko) { ctx.decodeAudioData(b, ok, ko); }); })
      .then(function (buf) { musicBuf = buf; loading = false; if (on) startMusic(); })
      .catch(function () { loading = false; });
  }
  function startMusic() {
    if (!musicBuf || musicSrc) return;
    musicSrc = ctx.createBufferSource(); musicSrc.buffer = musicBuf; musicSrc.loop = true;
    /* o MP3 traz um bocadinho de silêncio no início e no fim: corta-se para o loop não ter falha */
    musicSrc.loopStart = 0.026; musicSrc.loopEnd = Math.min(musicBuf.duration, 0.026 + 26.6667);
    musicSrc.connect(master); musicSrc.start(0, 0.026);
  }

  function bell(freq, when, vol, dur) {
    if (!ctx || !on) return;
    var t = ctx.currentTime + (when || 0);
    [1, 2.01, 3.0, 4.2].forEach(function (h, i) {
      var o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = freq * h;
      var g = ctx.createGain();
      var v = (vol || 0.2) / (1 + i * 1.6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 2.2) / (1 + i * 0.5));
      o.connect(g); g.connect(fx); o.start(t); o.stop(t + (dur || 2.2) + 0.1);
    });
  }

  function shimmer() {
    clearTimeout(shimmerT);
    if (!on) return;
    var notes = [880, 987.77, 1108.73, 1318.51, 1479.98];
    bell(notes[Math.floor(Math.random() * notes.length)], 0, 0.05, 3);
    shimmerT = setTimeout(shimmer, 4000 + Math.random() * 4000);
  }

  function setOn(v) {
    on = v;
    try { localStorage.setItem("bc-som", v ? "1" : "0"); } catch (e) {}
    paint();
    if (v) {
      init(); if (!ctx) return;
      ctx.resume && ctx.resume();
      var t = ctx.currentTime;
      master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0.55, t + 2.5);
      startMusic();
      fx.gain.cancelScheduledValues(t); fx.gain.setValueAtTime(fx.gain.value, t); fx.gain.linearRampToValueAtTime(0.9, t + 0.3);
    } else if (ctx) {
      clearTimeout(shimmerT);
      var t2 = ctx.currentTime;
      master.gain.cancelScheduledValues(t2); master.gain.setValueAtTime(master.gain.value, t2); master.gain.linearRampToValueAtTime(0, t2 + 0.6);
      fx.gain.cancelScheduledValues(t2); fx.gain.setValueAtTime(fx.gain.value, t2); fx.gain.linearRampToValueAtTime(0, t2 + 0.6);
    }
  }

  var btn;
  function paint() {
    if (!btn) return;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.innerHTML = on ? "&#9835;" : "&#9834;";
    btn.title = label;
    btn.style.setProperty("background", on ? "#9E1420" : "#1a1416", "important");
    btn.style.setProperty("color", "#f5ecde", "important");
    btn.style.boxShadow = on ? "0 0 0 4px rgba(158,20,32,.25),0 6px 18px rgba(0,0,0,.35)" : "0 6px 18px rgba(0,0,0,.3)";
  }

  function mount() {
    btn = document.createElement("button");
    btn.type = "button"; btn.className = "bc-som";
    btn.setAttribute("aria-label", label);
    btn.style.cssText = "position:fixed;right:12px;top:calc(66px + env(safe-area-inset-top));z-index:60;font:500 19px/1 system-ui,sans-serif;width:42px;height:42px;padding:0;border-radius:50%;border:1px solid rgba(217,183,106,.7);cursor:pointer";
    btn.addEventListener("click", function (e) { e.stopPropagation(); setOn(!on); });
    document.body.appendChild(btn);
    paint();
    var pref = false;
    try { pref = localStorage.getItem("bc-som") === "1"; } catch (e) {}
    if (pref) {
      /* o navegador só deixa tocar depois de um toque: liga no primeiro toque na página */
      var first = function () { document.removeEventListener("pointerdown", first, true); if (!on) setOn(true); };
      document.addEventListener("pointerdown", first, true);
    }
  }

  window.bcSom = {
    chime: function () { bell(783.99 + Math.random() * 200, 0, 0.18, 2.4); },
    sparkle: function () { [1046.5, 1318.51, 1567.98, 2093].forEach(function (f, i) { bell(f, i * 0.12, 0.14, 2.6); }); }
  };
  document.addEventListener("visibilitychange", function () { if (ctx && on) { document.hidden ? ctx.suspend() : ctx.resume(); } });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
