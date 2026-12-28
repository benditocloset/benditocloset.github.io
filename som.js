/* Som opcional do oráculo da Madame Bendita: começa desligado, a pessoa liga se quiser.
   Música original do Bendito em /som/; e a «música de hoje» da playlist, que só abre o Spotify quando a pessoa pede. */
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


  /* «A sua música de hoje»: uma música da playlist do Bendito escolhida pelo mood do resultado.
     O leitor do Spotify só carrega quando a pessoa toca em «Ouvir». */
  var PL = "1mVNnpJoXd5F99ibv7jDgl";
  var MUS = {
    dance: [["3WFgRhgECxQYyy8Ldhk2PG","Vogue","Madonna"],["7qpvLstF3L1UgyEDBV4pjx","Wannabe","Spice Girls"],["7J1uxwnxfQLu4APicE5Rnj","Billie Jean","Michael Jackson"],["4dT3qLUU6fFUmomLzk2cUA","Freedom! '90","George Michael"],["5IVuqXILoxVWvWEPm82Jxr","Crazy In Love","Beyoncé"],["5mFQCdbvuzVATC7tP7XsPp","Rhythm Is a Dancer","SNAP!"],["0DiWol3AO6WpXZgp0goxAV","One More Time","Daft Punk"],["2PpruBYCo4H7WOBJ7Q2EwM","Hey Ya!","Outkast"],["5R9a4t5t5O0IsznsrKPVro","Single Ladies","Beyoncé"],["0sKlV58cODrjxGFOyf9IXY","The Way You Make Me Feel","Michael Jackson"]],
    pop: [["7bkyXSi4GtVfD7itZRUR3e","Material Girl","Madonna"],["36Rpz4MZQhGknLEmTmHr8v","Supermodel (You Better Work)","RuPaul"],["5ZrDlcxIDZyjOzHdYW1ydr","Barbie Girl","Aqua"],["3MjUtNVVq3C8Fn0MP3zhXa","...Baby One More Time","Britney Spears"],["02XnQdf7sipaKBBHixz3Zp","Paparazzi","Lady Gaga"],["76gbXfMpFoZJGkPgxgzvFt","I'm Too Sexy","Right Said Fred"],["4AJflRLCvU0qtZQnVUq5l1","Express Yourself","Madonna"],["7qpvLstF3L1UgyEDBV4pjx","Wannabe","Spice Girls"]],
    dream: [["0lNudhCTfcGBQVvSO22g4r","Just Like Heaven","The Cure"],["6xkryXuiZU360Lngd4sx13","Fantasy","Mariah Carey"],["57iDDD9N9tTWe75x6qhStw","Bitter Sweet Symphony","The Verve"],["4QlzkaRHtU8gAdwqjWmO8n","Friday I'm In Love","The Cure"],["44aTAUBF0g6sMkMNE8I5kd","Every Little Thing She Does Is Magic","The Police"],["3E7ZwUMJFqpsDOJzEkBrQ7","Can't Get You out of My Head","Kylie Minogue"],["5ueQXMgZeKbgYToD8AUhco","Missing","Everything But The Girl"]],
    mystic: [["3qLZ866ZfaK0B0R5FIqXLG","She Sells Sanctuary","The Cult"],["1JSTJqkT5qHq8MDJnJbRE1","Every Breath You Take","The Police"],["2bCQHF9gdG5BNDVuEIEnNk","Smooth Criminal","Michael Jackson"],["0nw4GKKBab2VEPqEWCMOx2","Sweet Dreams","La Bouche"],["0hrBpAOgrt8RXigk83LLNE","The Sign","Ace of Base"],["2goLsvvODILDzeeiT4dAoR","Believe","Cher"]],
    calm: [["4TQeNHx85xcP9YRkvJC6K1","Walkin' On The Sun","Smash Mouth"],["3ZZq9396zv8pcn5GYVhxUi","Down Under","Men At Work"],["5yBXuJ2AlGvm9Nn4GF4jsF","Solidão Que Nada","Cazuza"],["0uEp9E98JB5awlA084uaIg","Doo Wop (That Thing)","Ms. Lauryn Hill"],["6MdqqkQ8sSC0WB4i8PyRuQ","No Diggity","Blackstreet"],["4Eu11AEW4PK9Rtc3TkTwl7","Enquanto Houver Sol","Titãs"]],
    abstract: [["4AJflRLCvU0qtZQnVUq5l1","Express Yourself","Madonna"],["4dT3qLUU6fFUmomLzk2cUA","Freedom! '90","George Michael"],["57iDDD9N9tTWe75x6qhStw","Bitter Sweet Symphony","The Verve"],["2PpruBYCo4H7WOBJ7Q2EwM","Hey Ya!","Outkast"],["0DiWol3AO6WpXZgp0goxAV","One More Time","Daft Punk"],["2nrG5UtAcqXbYttu7MXP1p","Under Pressure","Queen & David Bowie"]],
    rock: [["08mG3Y1vljYA6bvDt4Wqkj","Back In Black","AC/DC"],["6eN1f9KNmiWEhpE2RhQqB5","Paradise City","Guns N' Roses"],["0SrDqCmn2ClzEzNkAZYc2Y","Bete Balanço","Barão Vermelho"],["2HHtWyy5CgaQbC7XSoOb0e","Eye of the Tiger","Survivor"],["1KPuohcXPmJYQfdyg9zKmR","Another One Bites The Dust","Queen"],["45Ia1U4KtIjAPPU7Wv1Sea","Are You Gonna Go My Way","Lenny Kravitz"],["3BovdzfaX4jb5KFQwoPfAw","Beat It","Michael Jackson"]],
    surreal: [["273uCXd7NPrInaiNqtkOrA","Tarzan Boy","Baltimora"],["2nrG5UtAcqXbYttu7MXP1p","Under Pressure","Queen & David Bowie"],["5zbutV48aKhYIUOdAuGAuX","O Astronauta de Mármore","Nenhum De Nós"],["7lMIJ4EFWRVoAIPDpeGyM3","Blue (Da Ba Dee)","Eiffel 65"],["623rRTKwGmgjH6sjE9uWLh","Scatman","Scatman John"],["1MMYuuvnD3O9Sn90gDabv9","Fashion","David Bowie"]]
  };
  var MT = {
    pt: { k: "A sua música de hoje", b: "▶ Ouvir", n: "Da playlist do Bendito · abre o leitor do Spotify", f: "Seguir a playlist", o: "Sem sessão no Spotify ouve-se um excerto. Música inteira: abrir no Spotify", m: { abstract: "Pura emoção", dance: "Para dançar", pop: "Pop sem pedir licença", dream: "Para sonhar acordada", mystic: "Mistério no ar", calm: "Com calma e bom humor", rock: "Com atitude", surreal: "Fora da caixa" } },
    br: { k: "Sua música de hoje", b: "▶ Ouvir", n: "Da playlist do Bendito · abre o player do Spotify", f: "Seguir a playlist", o: "Sem login no Spotify toca um trecho. Música inteira: abrir no Spotify", m: { abstract: "Pura emoção", dance: "Para dançar", pop: "Pop sem pedir licença", dream: "Para sonhar acordada", mystic: "Mistério no ar", calm: "Com calma e bom humor", rock: "Com atitude", surreal: "Fora da caixa" } },
    en: { k: "Your song for today", b: "▶ Listen", n: "From the Bendito playlist · opens the Spotify player", f: "Follow the playlist", o: "Without a Spotify login you hear a preview. Full song: open in Spotify", m: { abstract: "Pure emotion", dance: "Time to dance", pop: "Pop, no permission needed", dream: "For daydreaming", mystic: "Mystery in the air", calm: "Easy and upbeat", rock: "With attitude", surreal: "Out of the box" } },
    es: { k: "Tu canción de hoy", b: "▶ Escuchar", n: "De la playlist de Bendito · abre el reproductor de Spotify", f: "Seguir la playlist", o: "Sin sesión en Spotify suena un fragmento. Canción entera: abrir en Spotify", m: { abstract: "Pura emoción", dance: "Para bailar", pop: "Pop sin pedir permiso", dream: "Para soñar despierta", mystic: "Misterio en el aire", calm: "Con calma y buen humor", rock: "Con actitud", surreal: "Fuera de lo común" } },
    fr: { k: "Votre chanson du jour", b: "▶ Écouter", n: "De la playlist Bendito · ouvre le lecteur Spotify", f: "Suivre la playlist", o: "Sans compte Spotify, vous entendez un extrait. Titre complet : ouvrir dans Spotify", m: { abstract: "Pure émotion", dance: "Pour danser", pop: "Pop sans demander la permission", dream: "Pour rêver éveillée", mystic: "Du mystère dans l'air", calm: "En douceur et bonne humeur", rock: "Avec du caractère", surreal: "Hors du cadre" } },
    de: { k: "Dein Song für heute", b: "▶ Anhören", n: "Aus der Bendito-Playlist · öffnet den Spotify-Player", f: "Playlist folgen", o: "Ohne Spotify-Login hörst du einen Ausschnitt. Ganzer Song: in Spotify öffnen", m: { abstract: "Pure Emotion", dance: "Zum Tanzen", pop: "Pop ohne Erlaubnis", dream: "Zum Träumen", mystic: "Geheimnis liegt in der Luft", calm: "Entspannt und gut gelaunt", rock: "Mit Haltung", surreal: "Ganz anders" } },
    it: { k: "La tua canzone di oggi", b: "▶ Ascolta", n: "Dalla playlist di Bendito · apre il player di Spotify", f: "Segui la playlist", o: "Senza accesso a Spotify senti un estratto. Brano intero: apri in Spotify", m: { abstract: "Pura emozione", dance: "Da ballare", pop: "Pop senza chiedere permesso", dream: "Per sognare a occhi aperti", mystic: "Mistero nell'aria", calm: "Con calma e buonumore", rock: "Con grinta", surreal: "Fuori dagli schemi" } }
  };
  function hash(x) { var h = 7; x = String(x || ""); for (var i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) >>> 0; return h; }
  function curLang() {
    var l = lang;
    try { var s = localStorage.getItem("bc-or-lang"); if (s) l = s; } catch (e) {}
    return MT[l] ? l : (MT[l.slice(0, 2)] ? l.slice(0, 2) : "pt");
  }
  function musica(mood, anchor, seed) {
    if (!anchor || !MUS[mood]) return;
    var T = MT[curLang()], pool = MUS[mood];
    var day = Math.floor(Date.now() / 864e5);
    var t = pool[(day + hash(seed)) % pool.length];
    var old = document.querySelector(".bc-mus"); if (old) old.remove();
    var box = document.createElement("div"); box.className = "bc-mus";
    box.style.cssText = "margin:18px 0;padding:18px 18px 16px;border-radius:16px;background:#3A0A17;background-image:radial-gradient(circle at 85% 20%,rgba(217,183,106,.22),transparent 60%);color:#FBF3E6;text-align:left";
    function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    box.innerHTML =
      '<div style="font:600 10.5px/1.3 \'DM Sans\',system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#E9CF94">' + esc(T.k) + ' · ' + esc(T.m[mood]) + '</div>' +
      '<div style="display:flex;align-items:center;gap:14px;margin-top:10px">' +
      '<div style="flex:1;min-width:0"><div style="font:400 26px/1.15 \'Bodoni Moda\',Georgia,serif;color:#FBF3E6;overflow-wrap:anywhere">' + esc(t[1]) + '</div>' +
      '<div style="font:italic 400 16px/1.3 \'Bodoni Moda\',Georgia,serif;color:#F3E2CC;margin-top:4px">' + esc(t[2]) + '</div></div>' +
      '<button type="button" class="bc-mus-go" style="flex:none;border:0;border-radius:999px;background:#E9CF94;color:#3A0A17;font:600 12px/1 \'DM Sans\',system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:13px 16px;cursor:pointer">' + esc(T.b) + '</button></div>' +
      '<div class="bc-mus-pl"></div>' +
      '<div style="margin-top:10px;font:400 11.5px/1.4 \'DM Sans\',system-ui,sans-serif;color:#D9C3A5">' + esc(T.n) + ' · <a href="https://open.spotify.com/playlist/' + PL + '" target="_blank" rel="noopener" style="color:#E9CF94">' + esc(T.f) + '</a></div>';
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
    box.querySelector(".bc-mus-go").addEventListener("click", function () {
      if (on) setOn(false); /* o som do oráculo baixa para a música da pessoa tocar */
      var f = document.createElement("iframe");
      f.src = "https://open.spotify.com/embed/track/" + t[0] + "?utm_source=generator";
      f.width = "100%"; f.height = "152"; f.loading = "lazy"; f.title = t[1] + " · " + t[2];
      f.setAttribute("allow", "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture");
      f.style.cssText = "border:0;border-radius:12px;margin-top:12px;display:block";
      var pl = box.querySelector(".bc-mus-pl"); pl.innerHTML = ""; pl.appendChild(f);
      var ln = document.createElement("a"); ln.href = "https://open.spotify.com/track/" + t[0]; ln.target = "_blank"; ln.rel = "noopener"; ln.textContent = T.o; ln.style.cssText = "display:block;margin-top:8px;font:500 12px/1.4 'DM Sans',system-ui,sans-serif;color:#E9CF94"; pl.appendChild(ln);
      this.remove();
      try { window.bcEv && bcEv("musica"); } catch (e) {}
    });
  }

  window.bcSom = {
    chime: function () { bell(783.99 + Math.random() * 200, 0, 0.18, 2.4); },
    sparkle: function () { [1046.5, 1318.51, 1567.98, 2093].forEach(function (f, i) { bell(f, i * 0.12, 0.14, 2.6); }); },
    musica: musica
  };
  document.addEventListener("visibilitychange", function () { if (ctx && on) { document.hidden ? ctx.suspend() : ctx.resume(); } });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
