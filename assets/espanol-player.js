/* Jinas School · Español: barra de áudio fixa (pausar, voltar/avançar frase, velocidade e sotaque).
   Substitui speak()/stopSpeak() da plataforma. Não altera nenhum conteúdo das aulas. */
(function () {
  "use strict";
  if (!("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;

  const ACCENTS = [
    { id: "auto", label: "Automático", re: /^es/i },
    { id: "es-ES", label: "España", re: /^es[-_]ES/i },
    { id: "es-MX", label: "México", re: /^es[-_]MX/i },
    { id: "es-US", label: "Estados Unidos (latino)", re: /^es[-_](US|419)/i },
    { id: "es-AR", label: "Argentina", re: /^es[-_]AR/i },
    { id: "es-CO", label: "Colombia", re: /^es[-_]CO/i },
    { id: "es-CL", label: "Chile", re: /^es[-_]CL/i },
  ];
  const store = {
    get(k, d) { try { const v = localStorage.getItem("jinasEsAudio." + k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("jinasEsAudio." + k, v); } catch (e) {} },
  };
  const P = {
    items: [], i: 0, rate: +store.get("rate", 0.9) || 0.9, accent: store.get("accent", "auto"),
    state: "idle", btn: null, token: 0, voices: [],
  };

  function loadVoices() { try { P.voices = synth.getVoices().filter(v => /^es/i.test(v.lang)); } catch (e) { P.voices = []; } }
  loadVoices();
  try { synth.addEventListener("voiceschanged", () => { loadVoices(); drawAccents(); }); } catch (e) {}

  function pool() {
    const a = ACCENTS.find(x => x.id === P.accent) || ACCENTS[0];
    const v = P.voices.filter(x => a.re.test(x.lang));
    if (v.length) return v;
    return P.accent === "auto" ? P.voices : [];
  }

  // Frases menores: pausar e retomar fica preciso, e o Chrome não corta falas longas.
  function split(lines) {
    const out = [];
    lines.forEach(l => {
      const t = String(l.t || "").replace(/\s+/g, " ").trim();
      if (!t) return;
      const parts = t.match(/[^.!?…]+[.!?…]+[»"”)]*\s*|[^.!?…]+$/g) || [t];
      let buf = "";
      parts.forEach(p => {
        buf += p;
        if (buf.length > 40 || p === parts[parts.length - 1]) { out.push({ sp: l.sp || "", t: buf.trim() }); buf = ""; }
      });
      if (buf.trim()) out.push({ sp: l.sp || "", t: buf.trim() });
    });
    return out;
  }

  function sayCurrent() {
    const tk = ++P.token;
    synth.cancel();
    if (P.i >= P.items.length) return finish();
    const it = P.items[P.i];
    const speakers = [...new Set(P.items.map(x => x.sp).filter(Boolean))];
    const si = Math.max(0, speakers.indexOf(it.sp));
    const u = new SpeechSynthesisUtterance(it.t);
    const vs = pool();
    u.lang = P.accent === "auto" ? (vs[0] && vs[0].lang) || "es-ES" : P.accent;
    if (vs.length) u.voice = vs[si % vs.length];
    u.pitch = vs.length > 1 ? 1 : [1, 0.8, 1.2, 0.92][si % 4];
    u.rate = P.rate;
    u.onend = () => { if (tk !== P.token || P.state !== "playing") return; P.i++; setTimeout(() => { if (tk === P.token && P.state === "playing") sayCurrent(); }, 250); };
    u.onerror = e => { if (tk !== P.token || P.state !== "playing") return; if (e && (e.error === "interrupted" || e.error === "canceled")) return; P.i++; sayCurrent(); };
    draw();
    // pequeno atraso: depois de cancel() o Chrome às vezes ignora a fala seguinte
    setTimeout(() => { if (tk === P.token && P.state === "playing") synth.speak(u); }, 60);
  }

  function finish() {
    P.state = "ended"; P.i = P.items.length; synth.cancel();
    if (P.btn) P.btn.classList.remove("on");
    draw();
  }

  function speak(lines, rate, btn) {
    try {
      loadVoices();
      if (P.btn && P.btn !== btn) P.btn.classList.remove("on");
      P.items = split(lines || []); P.i = 0; P.btn = btn || null;
      // velocidade escolhida na caixa do exercício vale; senão, a última que a pessoa usou
      if (rate && Math.abs(rate - 0.9) > 0.001) P.rate = rate;
      P.state = "playing"; if (btn) btn.classList.add("on");
      show(); sayCurrent();
    } catch (e) { if (window.toast) window.toast("No se pudo reproducir el audio.", 1); }
  }
  function pause() { if (P.state !== "playing") return; P.state = "paused"; P.token++; synth.cancel(); if (P.btn) P.btn.classList.remove("on"); draw(); }
  function play() {
    if (!P.items.length) return;
    if (P.state === "ended") P.i = 0;
    P.state = "playing"; if (P.btn) P.btn.classList.add("on"); sayCurrent();
  }
  function jump(d) {
    if (!P.items.length) return;
    P.i = Math.min(Math.max(0, P.i + d), P.items.length - 1);
    if (P.state === "playing") sayCurrent(); else { if (P.state === "ended") P.state = "paused"; draw(); }
  }
  function stop() {
    P.token++; synth.cancel(); P.state = "idle"; P.items = []; P.i = 0;
    document.querySelectorAll(".play.on").forEach(b => b.classList.remove("on"));
    hide();
  }
  function setRate(r) { P.rate = r; store.set("rate", r); if (P.state === "playing") sayCurrent(); else draw(); }
  function setAccent(a) { P.accent = a; store.set("accent", a); if (P.state === "playing") sayCurrent(); else draw(); }

  // ---------- interface ----------
  const css = `
  #esp-player{position:fixed;left:var(--side,250px);right:0;bottom:0;z-index:60;background:#fff;border-top:3px solid var(--gold,#FFC400);box-shadow:0 -8px 28px rgba(43,27,23,.16);padding:10px 18px;display:grid;grid-template-columns:auto 1fr auto;gap:8px 16px;align-items:center;font:500 14px Inter,system-ui,sans-serif;color:var(--ink,#2B1B17)}
  #esp-player[hidden]{display:none}
  #esp-player .ep-ctl{display:flex;gap:6px;align-items:center}
  #esp-player button{border:0;cursor:pointer;font:inherit;color:inherit}
  #esp-player .ep-b{width:40px;height:40px;border-radius:50%;background:#f6ece4;display:grid;place-items:center}
  #esp-player .ep-main{width:48px;height:48px;background:var(--gold,#FFC400)}
  #esp-player .ep-b:hover{filter:brightness(.95)}
  #esp-player .ep-b:focus-visible,#esp-player select:focus-visible,#esp-player .ep-sp button:focus-visible{outline:3px solid var(--red,#FB452F);outline-offset:2px}
  #esp-player .ep-now{min-width:0}
  #esp-player .ep-now small{display:block;color:var(--mut,#7A665C);font-size:12.5px}
  #esp-player .ep-now span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
  #esp-player .ep-set{display:flex;gap:14px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
  #esp-player .ep-sp{display:flex;align-items:center;gap:4px}
  #esp-player .ep-sp b{font-size:12.5px;color:var(--mut,#7A665C);font-weight:600;margin-right:4px}
  #esp-player .ep-sp button{border:1.5px solid var(--line,#F0DCCB);background:#fff;border-radius:999px;padding:5px 10px;font-weight:600;font-size:13px}
  #esp-player .ep-sp button[aria-pressed="true"]{background:var(--ink,#2B1B17);border-color:var(--ink,#2B1B17);color:#fff}
  #esp-player label{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--mut,#7A665C);font-weight:600}
  #esp-player select{border:1.5px solid var(--line,#F0DCCB);border-radius:10px;padding:6px 8px;font:500 13.5px Inter,sans-serif;color:var(--ink,#2B1B17);background:#fff;max-width:190px}
  body.ep-on{padding-bottom:86px}
  @media (max-width:860px){
    #esp-player{left:0;grid-template-columns:auto 1fr;padding:8px 10px;gap:6px 10px}
    #esp-player .ep-set{grid-column:1 / -1;justify-content:space-between;gap:8px}
    #esp-player .ep-b{width:36px;height:36px}#esp-player .ep-main{width:44px;height:44px}
    #esp-player .ep-x{display:none}
    body.ep-on{padding-bottom:130px}
  }`;
  const ico = {
    prev: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z" fill="currentColor"/></svg>',
    next: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5v14l11-7z" fill="currentColor"/></svg>',
    play: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>',
    pause: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>',
    stop: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/></svg>',
  };
  const SPEEDS = [[0.7, "Lenta"], [0.9, "Normal"], [1.1, "Rápida"], [1.3, "Muy rápida"]];
  let el;
  function build() {
    if (el) return;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    el = document.createElement("div"); el.id = "esp-player"; el.hidden = true;
    el.setAttribute("role", "region"); el.setAttribute("aria-label", "Reproductor de audio");
    el.innerHTML = `
      <div class="ep-ctl">
        <button class="ep-b" data-ep="prev" aria-label="Frase anterior" title="Frase anterior">${ico.prev}</button>
        <button class="ep-b ep-main" data-ep="toggle" aria-label="Pausar"></button>
        <button class="ep-b" data-ep="next" aria-label="Frase siguiente" title="Frase siguiente">${ico.next}</button>
        <button class="ep-b ep-x" data-ep="stop" aria-label="Parar y cerrar" title="Parar y cerrar">${ico.stop}</button>
      </div>
      <div class="ep-now" aria-live="polite"><small></small><span></span></div>
      <div class="ep-set">
        <div class="ep-sp" role="group" aria-label="Velocidad"><b>Velocidad</b>${SPEEDS.map(([v, l]) => `<button data-rate="${v}">${l}</button>`).join("")}</div>
        <label>Acento <select data-ep="accent"></select></label>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.rate) return setRate(+b.dataset.rate);
      const a = b.dataset.ep;
      if (a === "prev") jump(-1);
      else if (a === "next") jump(1);
      else if (a === "stop") stop();
      else if (a === "toggle") P.state === "playing" ? pause() : play();
    });
    el.querySelector("select").addEventListener("change", e => setAccent(e.target.value));
    drawAccents();
  }
  function drawAccents() {
    if (!el) return;
    const s = el.querySelector("select");
    // todos os sotaques aparecem; os que não têm voz instalada neste aparelho ficam indicados
    s.innerHTML = ACCENTS.map(a => {
      const ok = a.id === "auto" || P.voices.some(v => a.re.test(v.lang));
      return `<option value="${a.id}"${ok ? "" : " disabled"}>${a.label}${ok ? "" : " (no disponible en este dispositivo)"}</option>`;
    }).join("");
    const cur = ACCENTS.find(a => a.id === P.accent);
    if (!cur || (P.accent !== "auto" && !P.voices.some(v => cur.re.test(v.lang)) && P.voices.length)) P.accent = "auto";
    s.value = P.accent;
  }
  function show() { build(); el.hidden = false; document.body.classList.add("ep-on"); draw(); }
  function hide() { if (el) el.hidden = true; document.body.classList.remove("ep-on"); }
  function draw() {
    if (!el || el.hidden) return;
    const t = el.querySelector('[data-ep="toggle"]'), playing = P.state === "playing";
    t.innerHTML = playing ? ico.pause : ico.play;
    t.setAttribute("aria-label", playing ? "Pausar" : P.state === "ended" ? "Escuchar de nuevo" : "Continuar");
    t.title = t.getAttribute("aria-label");
    const n = P.items.length, cur = Math.min(P.i, n - 1);
    el.querySelector(".ep-now small").textContent = P.state === "ended" ? "Fin del audio" : (playing ? "Escuchando" : "En pausa") + ` · frase ${cur + 1} de ${n}`;
    el.querySelector(".ep-now span").textContent = n ? (P.items[cur].sp ? P.items[cur].sp + ": " : "") + P.items[cur].t : "";
    el.querySelectorAll("[data-rate]").forEach(b => b.setAttribute("aria-pressed", String(Math.abs(+b.dataset.rate - P.rate) < 0.05)));
    const s = el.querySelector("select"); if (s && s.value !== P.accent) s.value = P.accent;
  }
  document.addEventListener("keydown", e => {
    if (!el || el.hidden || e.target.closest("input,textarea,select,[contenteditable]")) return;
    if (e.code === "Space" && P.items.length && !e.target.closest("button")) { e.preventDefault(); P.state === "playing" ? pause() : play(); }
  });
  window.addEventListener("pagehide", () => synth.cancel());

  // liga na plataforma
  window.speak = speak;
  window.stopSpeak = stop;
  window.EspPlayer = { speak, pause, play, stop, jump, setRate, setAccent, state: () => ({ ...P, items: P.items.length }) };
})();
