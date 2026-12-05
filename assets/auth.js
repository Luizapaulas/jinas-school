// =============================================================
//  Jinas School — login compartilhado (Supabase Auth)
//  Usado pelo portal (index.html) e pelas plataformas /english e /espanol.
//  Requer: supabase-js (CDN) e assets/config.js carregados antes.
// =============================================================
(function () {
  const cfg = window.SCHOOL_CONFIG || {};
  const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("SEU-PROJETO");
  const demo = !configured && !!window.SupabaseDemo;   // sem Supabase configurado: modo de demonstração
  const lib = configured ? window.supabase : window.SupabaseDemo;
  const sb = lib ? lib.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  // cliente separado (para criar contas sem desconectar quem está cadastrando)
  const newClient = opts => lib.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, opts);

  // Caminho até a raiz do site (funciona em GitHub Pages com subpasta /nome-do-repo/)
  const scriptSrc = document.currentScript && document.currentScript.src;
  const ROOT = scriptSrc ? new URL("../", scriptSrc).href : "./";

  async function session() {
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return data.session;
  }

  // ---------- "Ver como": a administração vê o site como professor(a) ou aluno(a) ----------
  //  Só muda o que aparece na tela deste navegador. As permissões de verdade continuam as da conta.
  const PKEY = "jinasPreview";
  function getPreview() { try { const v = JSON.parse(sessionStorage.getItem(PKEY) || "null"); return v && (v.role === "teacher" || v.role === "student") ? v : null; } catch (e) { return null; } }
  function setPreview(v) { try { if (v) sessionStorage.setItem(PKEY, JSON.stringify(v)); else sessionStorage.removeItem(PKEY); } catch (e) {} _profile = null; }

  let _profile = null, _real = null;
  async function profile(force) {
    if (_profile && !force) return _profile;
    const s = await session();
    if (!s) return null;
    const { data } = await sb.from("profiles").select("*").eq("id", s.user.id).maybeSingle();
    _real = data || null;
    let eff = data;
    const pv = data && data.role === "admin" ? getPreview() : null;
    if (pv) eff = pv.role === "teacher"
      ? { ...data, role: "teacher", _preview: pv }
      : { ...data, role: "student", en_level: pv.course === "english" ? pv.level : null, es_level: pv.course === "espanol" ? pv.level : null, _preview: pv };
    if (eff) { _profile = eff; try { if (eff.es_level) localStorage.setItem("jinasEsLevel", eff.es_level); else localStorage.removeItem("jinasEsLevel"); } catch (e) {} }
    return eff || { id: s.user.id, full_name: s.user.user_metadata?.full_name || s.user.email, role: "student" };
  }
  const isAdminReal = () => !!(_real && _real.role === "admin");
  const PV_EN = { "babies-one": "Babies One", "babies-two": "Babies Two", "juniors-one": "Juniors One", "juniors-two": "Juniors Two",
    "younger-one": "Younger One", "younger-two": "Younger Two", "younger-three": "Younger Three", "basic-one": "Basic One",
    "basic-two": "Basic Two", "intermediate": "Intermediate", "advanced": "Advanced", "master": "Advanced C1" };
  const PV_ES = { A1: "A1", A2: "A2", B1: "B1", B2: "B2", C1: "C1" };
  function previewLabel(pv) {
    if (!pv) return "";
    if (pv.role === "teacher") return "Professor(a)";
    return "Aluno(a) · " + (pv.course === "english" ? "English " + (PV_EN[pv.level] || "") : "Español " + (pv.level || ""));
  }
  const PV_CSS = `
    .pv-wrap{position:relative;display:flex;align-items:center;gap:8px}
    .pv-btn{display:inline-flex;align-items:center;gap:7px;background:rgba(255,255,255,.1)!important;border:1.5px solid rgba(255,255,255,.25)!important;color:#fff!important;border-radius:999px!important;padding:5px 12px!important;font:600 13px Inter,system-ui,sans-serif!important;cursor:pointer;white-space:nowrap}
    .pv-btn.on{background:#ffc300!important;border-color:#ffc300!important;color:#14213d!important}
    .pv-btn svg{flex:none}
    .pv-pop{position:absolute;top:calc(100% + 10px);right:0;width:350px;max-width:calc(100vw - 20px);background:#fff;color:#14213d;border-radius:16px;box-shadow:0 18px 50px rgba(20,33,61,.28);padding:16px;z-index:10000;font:500 14px Inter,system-ui,sans-serif;text-align:left}
    .pv-pop[hidden]{display:none}
    .pv-pop h3{margin:0 0 4px;font:700 16px Poppins,system-ui,sans-serif}
    .pv-pop p{margin:0 0 12px;color:#5b6478;font-size:13px;line-height:1.45}
    .pv-pop .pv-l{display:block;font:600 12.5px Inter,sans-serif;color:#5b6478;margin:10px 0 6px}
    .pv-pop .pv-seg{display:flex;gap:6px;flex-wrap:wrap}
    .pv-pop .pv-seg button{flex:1 1 auto;min-width:0;border:1.5px solid #d9deea!important;background:#fff!important;color:#14213d!important;border-radius:10px!important;padding:8px 6px!important;font:600 13px Inter,sans-serif!important;cursor:pointer}
    .pv-pop .pv-seg button[aria-pressed="true"]{border-color:#14213d!important;background:#14213d!important;color:#fff!important}
    .pv-pop select{width:100%;border:1.5px solid #d9deea;border-radius:10px;padding:8px 10px;font:500 14px Inter,sans-serif;color:#14213d;background:#fff}
    .pv-pop .pv-go{margin-top:14px;width:100%;border:0!important;background:#e63946!important;color:#fff!important;border-radius:11px!important;padding:10px!important;font:700 14px Poppins,sans-serif!important;cursor:pointer}
    .pv-pop .pv-x{margin-top:8px;width:100%;border:0!important;background:none!important;color:#5b6478!important;padding:6px!important;font:600 13px Inter,sans-serif!important;cursor:pointer;text-decoration:underline}
    .pv-pop :focus-visible{outline:3px solid #ffc300;outline-offset:2px}
    @media (max-width:640px){.pv-btn .pv-t{display:none}.pv-btn.on .pv-t{display:inline;max-width:120px;overflow:hidden;text-overflow:ellipsis}}`;
  // Botão "Ver como" (só aparece para a administração). Ao aplicar, abre o portal já na visão escolhida.
  function previewControl() {
    if (!isAdminReal()) return null;
    const pv = getPreview();
    const w = document.createElement("div"); w.className = "pv-wrap";
    const eye = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>';
    w.innerHTML = `<style>${PV_CSS}</style>
      <button type="button" class="pv-btn${pv ? " on" : ""}" aria-expanded="false" aria-haspopup="dialog">${eye}<span class="pv-t"></span></button>
      <div class="pv-pop" role="dialog" aria-label="Ver o site como" hidden>
        <h3>Ver o site como</h3>
        <p>Confira o que cada pessoa vê. Nada muda nas contas. Na visão de aluno(a), o que você fizer não é salvo.</p>
        <span class="pv-l">Quem</span>
        <div class="pv-seg" data-k="role"><button type="button" data-v="admin">Administração</button><button type="button" data-v="teacher">Professor(a)</button><button type="button" data-v="student">Aluno(a)</button></div>
        <div class="pv-stu">
          <span class="pv-l">Curso</span>
          <div class="pv-seg" data-k="course"><button type="button" data-v="english">English</button><button type="button" data-v="espanol">Español</button></div>
          <label class="pv-l" for="pv-level">Turma</label>
          <select id="pv-level"></select>
        </div>
        <button type="button" class="pv-go">Ver o portal</button>
        ${pv ? '<button type="button" class="pv-x">Voltar para a minha visão</button>' : ""}
      </div>`;
    const btn = w.querySelector(".pv-btn"), pop = w.querySelector(".pv-pop"), sel = w.querySelector("#pv-level");
    btn.querySelector(".pv-t").textContent = pv ? "Vendo como " + previewLabel(pv) : "Ver como";
    btn.title = pv ? "Vendo como " + previewLabel(pv) + " — clique para mudar" : "Ver o site como professor(a) ou aluno(a)";
    const st = { role: pv ? pv.role : "admin", course: (pv && pv.course) || "english", level: pv && pv.level };
    function draw() {
      w.querySelectorAll(".pv-seg").forEach(g => g.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(st[g.dataset.k] === b.dataset.v))));
      w.querySelector(".pv-stu").hidden = st.role !== "student";
      const map = st.course === "english" ? PV_EN : PV_ES;
      if (!map[st.level]) st.level = Object.keys(map)[0];
      sel.innerHTML = Object.entries(map).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
      sel.value = st.level;
    }
    w.querySelectorAll(".pv-seg button").forEach(b => b.onclick = () => { st[b.parentElement.dataset.k] = b.dataset.v; draw(); });
    sel.onchange = () => { st.level = sel.value; };
    const open = v => { pop.hidden = !v; btn.setAttribute("aria-expanded", String(v)); if (v) { draw(); const f = pop.querySelector('[aria-pressed="true"]'); f && f.focus(); } };
    btn.onclick = e => { e.stopPropagation(); open(pop.hidden); };
    pop.onclick = e => e.stopPropagation();
    document.addEventListener("click", () => open(false));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) { open(false); btn.focus(); } });
    const go = () => { location.href = ROOT + "index.html"; };
    w.querySelector(".pv-go").onclick = () => { setPreview(st.role === "admin" ? null : st.role === "teacher" ? { role: "teacher" } : { role: "student", course: st.course, level: st.level }); go(); };
    const x = w.querySelector(".pv-x"); if (x) x.onclick = () => { setPreview(null); go(); };
    return w;
  }

  // Protege uma página: sem login, volta para o portal.
  async function requireLogin() {
    if (!sb) return null;
    const s = await session();
    const p = s && await profile();
    if (!s || (p && p.must_change_password)) {
      location.replace(ROOT + "index.html?next=" + encodeURIComponent(location.pathname + location.search + location.hash));
      return new Promise(() => {}); // interrompe a página
    }
    return s;
  }

  async function signOut() {
    if (sb) await sb.auth.signOut();
    location.href = ROOT + "index.html";
  }

  // Barra da escola no topo das plataformas: logo, troca de plataforma, conta e sair
  async function mountBar(current) {
    const p = await profile();
    const staff = p && (p.role === "teacher" || p.role === "admin");
    const has = { english: staff || !p || !!p.en_level, espanol: staff || !p || !!p.es_level };
    const name = p ? ((p.full_name || "").trim() || "Minha conta") : "Modo de teste";
    const initials = (p && !(p.full_name || "").trim()) ? "J" : name.split(" ").filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "J";
    const bar = document.createElement("header");
    bar.id = "school-bar";
    bar.setAttribute("aria-label", "Jinas School");
    bar.innerHTML = `
      <style>
        :root{--sbh:48px}
        body{padding-top:var(--sbh)!important}
        #side{top:var(--sbh)!important}
        #top{top:var(--sbh)!important}
        #school-bar{position:fixed;top:0;left:0;right:0;height:var(--sbh);z-index:9999;display:flex;align-items:center;gap:14px;padding:0 14px 0 12px;
          background:#14213d;color:#fff;font:500 14px Inter,system-ui,sans-serif;box-shadow:0 1px 0 rgba(255,255,255,.08)}
        #school-bar a{color:inherit;text-decoration:none}
        #school-bar .sb-home{display:flex;align-items:center;gap:8px;font:700 15px Poppins,system-ui,sans-serif;white-space:nowrap}
        #school-bar .sb-home img{width:26px;height:30px;object-fit:contain;background:#fff;border-radius:7px;padding:2px}
        #school-bar .sb-switch{display:flex;background:rgba(255,255,255,.1);border-radius:999px;padding:3px;gap:2px}
        #school-bar .sb-switch a{padding:5px 14px;border-radius:999px;font:600 13.5px Poppins,system-ui,sans-serif;color:#cfd6e6}
        #school-bar .sb-switch a[aria-current="page"]{background:#fff;color:#14213d}
        #school-bar .sb-switch a:not([aria-current]):hover{color:#fff}
        #school-bar .sb-me{margin-left:auto;display:flex;align-items:center;gap:10px;min-width:0}
        #school-bar .sb-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;color:#e6ebf5}
        #school-bar .sb-av{width:30px;height:30px;border-radius:50%;background:#ffc300;color:#14213d;display:grid;place-items:center;font:700 12.5px Poppins,sans-serif;flex:none}
        #school-bar button{background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.3);border-radius:9px;padding:5px 12px;font:600 13px Inter,sans-serif;cursor:pointer}
        #school-bar button:hover{background:rgba(255,255,255,.1)}
        #school-bar :focus-visible{outline:3px solid #ffc300;outline-offset:2px}
        @media (max-width:640px){
          #school-bar{gap:10px;padding:0 10px}
          #school-bar .sb-home span,#school-bar .sb-name{display:none}
          #school-bar .sb-switch a{padding:5px 11px}
        }
      </style>
      <a class="sb-home" href="${ROOT}index.html" title="Voltar para minhas turmas"><img src="${ROOT}assets/logo-jinas.png" alt=""><span>Jinas School</span></a>
      <nav class="sb-switch" aria-label="Plataformas">
        ${has.english ? `<a href="${ROOT}english/index.html" ${current === "english" ? 'aria-current="page"' : ""}>English</a>` : ""}
        ${has.espanol ? `<a href="${ROOT}espanol/index.html" ${current === "espanol" ? 'aria-current="page"' : ""}>Español</a>` : ""}
      </nav>
      <div class="sb-me"><span class="sb-name"></span><span class="sb-av" aria-hidden="true"></span><button type="button">Sair</button></div>`;
    bar.querySelector(".sb-name").textContent = name;
    bar.querySelector(".sb-av").textContent = initials;
    bar.querySelector(".sb-me button").onclick = signOut;
    const pvc = previewControl(); if (pvc) bar.querySelector(".sb-me").prepend(pvc);
    document.body.prepend(bar);
  }

  // Caminho de níveis do English: concluídos (antes do atual) e próximos (depois)
  const EN_PATHS = {
    kids:  ["babies-one", "babies-two", "juniors-one", "juniors-two", "younger-two", "younger-three", "intermediate", "advanced", "master"],
    young: ["younger-one", "younger-two", "younger-three", "intermediate", "advanced", "master"],
    adult: ["basic-one", "basic-two", "intermediate", "advanced", "master"]
  };
  function enPath(cur) {
    if (!cur) return { done: [], next: [] };
    const path = /^(babies|juniors)/.test(cur) ? EN_PATHS.kids : /^younger/.test(cur) ? EN_PATHS.young : EN_PATHS.adult;
    const i = path.indexOf(cur); if (i < 0) return { done: [], next: [] };
    return { done: path.slice(0, i), next: path.slice(i + 1) };
  }
  const ES_LEVELS = ["A1", "A2", "B1", "B2", "C1"];
  function esPath(cur) { const i = ES_LEVELS.indexOf(cur); return i < 0 ? { done: [], next: [] } : { done: ES_LEVELS.slice(0, i), next: ES_LEVELS.slice(i + 1) }; }

  window.School = { sb, configured, demo, newClient, enPath, esPath, ROOT, session, profile, requireLogin, signOut, mountBar, getPreview, setPreview, previewControl, isAdminReal };
})();
