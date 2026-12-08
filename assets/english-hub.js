// =============================================================
//  English w/ School — Class Board, Assignments, Grades, News e Teacher Desk
//  Mesmo funcionamento do Español: o aluno vê a turma da conta dele,
//  comenta no mural, entrega tarefas e recebe notas; professor e
//  administração gerenciam tudo no Teacher Desk.
//
//  Este arquivo roda depois do script principal do English e usa as
//  funções e variáveis dele (ACC, LV, LEVELS, esc, $, setNav, crumbs, UNSUB).
//  Dados (site "english"): themes, comments/<uid>, tasks, subs/<uid>, announcements, mural
// =============================================================
(function () {
  let EnglishHub_lockedMsg = null;
  const H = { tab: "students", students: [], themes: [], comments: [], tasks: [], subs: [], news: [], mural: [], me: null };
  const db = () => ACC.db;
  const staff = () => !!ACC.role;
  const lvName = id => (id === "all" ? "All classes" : (LV[id] && LV[id].name) || id || "—");
  const when = t => t ? new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) : "";
  const fmtGrade = g => g == null || g === "" ? "—" : String(g).replace(".", ",");
  const levelOpts = (sel, withAll) => (withAll ? `<option value="all">All classes</option>` : "") +
    LEVELS.map(l => `<option value="${l.id}" ${l.id === sel ? "selected" : ""}>${esc(l.name)}</option>`).join("");
  const sub = (ref, fn) => { try { UNSUB.push(ref.onSnapshot(fn, () => {})); } catch (e) {} };
  const toast = (id, ok, text) => { const m = $("#" + id); if (m) { m.className = "msg " + (ok ? "ok" : "err"); m.textContent = text; } };
  const myLevel = () => H.me && H.me.en_level;
  const forMe = x => staff() || x.level === "all" || x.level === myLevel();

  async function me() { if (!H.me && window.School) { H.me = await School.profile(); } return H.me; }

  const css = document.createElement("style");
  css.textContent = `
  .hub-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 16px}
  .hub-tabs button{border:1.5px solid var(--line);background:#fff;border-radius:999px;padding:7px 14px;font:600 14px var(--display)}
  .hub-tabs button[aria-pressed="true"]{background:var(--ink);color:#fff;border-color:var(--ink)}
  .hub-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;align-items:end}
  .hub-theme .cm{border-top:1px solid var(--line);padding:8px 0;font-size:14.5px}
  .hub-theme .cm b{font-family:var(--display)}
  .hub-theme .cm small{color:var(--mut);margin-left:6px}
  .hub-x{background:none;border:0;color:var(--bad);font-weight:700;font-size:12.5px;text-decoration:underline;padding:0 0 0 6px}
  .hub-task .st{font-size:13px;font-weight:700}
  .hub-grade{font:800 22px var(--display);color:var(--red)}
  #navDesk{display:none!important}
  .hub-new{margin:0 0 16px}
  .hub-new>summary{display:inline-flex;align-items:center;gap:6px;cursor:pointer;list-style:none;background:var(--c,var(--ink));color:#fff;border-radius:999px;padding:9px 18px;font:700 14.5px var(--display)}
  .hub-new>summary::-webkit-details-marker{display:none}
  .hub-new[open]>summary{margin-bottom:10px}
  .hub-new>summary:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
  .hub-subs{margin-top:10px;border-top:1px solid var(--line);padding-top:8px}
  .hub-subs>summary{cursor:pointer;font-weight:600;padding:4px 0}
  #who .linkbtn{display:none}
  /* Capa da Home: texto num painel azul à esquerda, foto inteira à direita sem texto por cima dos rostos */
  #view .hero{min-height:440px!important;align-items:center!important;background-color:var(--ink)!important;background-size:auto 118%!important;background-position:right bottom!important;background-repeat:no-repeat!important}
  #view .hero:before{background:linear-gradient(90deg,var(--ink) 0,var(--ink) calc(100% - 520px),rgba(20,33,61,.55) calc(100% - 430px),rgba(20,33,61,0) calc(100% - 330px))!important}
  #view .hero-in{max-width:min(540px,calc(100% - 470px))!important;padding:40px 44px!important}
  #view .hero .kick{background:none!important;padding:0!important;color:var(--gold)!important;letter-spacing:.03em!important;text-transform:none!important;font-size:14px!important}
  #view .hero h1{font-size:clamp(32px,3.3vw,46px)!important;line-height:1.06!important;margin:10px 0 14px!important}
  #view .hero h1 em{display:block}
  #view .hero p{font-size:16px!important;line-height:1.55!important;color:#e9edf5!important}
  @media (max-width:1180px) and (min-width:861px){
    #view .hero{background-size:auto 100%!important}
    #view .hero:before{background:linear-gradient(90deg,var(--ink) 0,var(--ink) calc(100% - 430px),rgba(20,33,61,.5) calc(100% - 360px),rgba(20,33,61,0) calc(100% - 280px))!important}
    #view .hero-in{max-width:calc(100% - 380px)!important;padding:32px!important}
    #view .hero h1 em{display:inline}
  }
  @media (max-width:860px){
    #view .hero{min-height:0!important;align-items:flex-end!important;background-size:100% auto!important;background-position:center top!important;padding-top:calc(100vw - 60px)!important}
    #view .hero:before{background:linear-gradient(180deg,rgba(20,33,61,0) 0,rgba(20,33,61,0) calc(100vw - 150px),var(--ink) calc(100vw - 50px))!important}
    #view .hero-in{max-width:none!important;padding:0 22px 24px!important}
    #view .hero h1 em{display:inline}
  }
  /* Turmas infantis: o conteúdo continua com o visual infantil, mas a moldura (menu e barra) fica igual às outras turmas */
  @media (min-width:861px){
    body.kids #side{position:fixed!important;inset:var(--sbh,0) auto 0 0!important;width:var(--side)!important;flex-direction:column!important;flex-wrap:nowrap!important;align-items:stretch!important;background:var(--ink)!important;color:#fff!important;padding:0!important;overflow:auto!important}
    body.kids #top{margin-left:var(--side)!important;position:sticky!important;background:rgba(251,248,243,.94)!important;border-bottom:1px solid var(--line)!important;padding:10px 26px!important;backdrop-filter:blur(6px)!important}
    body.kids main{margin:0 0 0 var(--side)!important;max-width:calc(1180px + var(--side))!important}
    body.kids .player{left:var(--side)!important}
    body.kids .side-foot{display:block!important}
  }
  body.kids #side{background:var(--ink)!important}
  body.kids .brand{border-bottom:1px solid rgba(255,255,255,.1)!important;color:#fff!important;padding:16px!important}
  body.kids .brand b{color:inherit!important;opacity:.75!important;font:500 12px var(--display)!important}
  body.kids .brand span{color:var(--gold)!important;font:800 20px/1.05 var(--display)!important}
  body.kids #side nav{flex-direction:column!important;flex-wrap:nowrap!important;margin-left:0!important;gap:2px!important;padding:10px!important}
  body.kids #side nav button{border:0!important;background:none!important;color:#e9edf5!important;border-radius:10px!important;padding:10px 12px!important;font:600 14.5px var(--body)!important;box-shadow:none!important;text-align:left!important}
  body.kids #side nav button:hover{background:rgba(255,255,255,.08)!important}
  body.kids #side nav button[aria-current="page"]{background:linear-gradient(90deg,var(--red),var(--coral))!important;color:#fff!important}
  #view.hubpage .card,#view.hubpage .news,#view.hubpage .ex{border-top:6px solid var(--c);border-radius:16px}
  #view.hubpage .uhead .kick{display:inline-block;margin-bottom:6px}
  #view.hubpage .hub-tabs button[aria-pressed="true"]{background:var(--c);border-color:var(--c)}
  #view.hubpage .hub-grade{color:var(--c)}
  #view.hubpage .badge.hub-badge{margin-top:6px}
  .level.hub-mine{box-shadow:0 0 0 3px var(--gold);order:-1}
  .hub-badge{align-self:flex-start;margin-top:4px}
  @media (max-width:860px){
    /* menu vira uma faixa rolável e o conteúdo aparece logo */
    #side{display:flex!important;flex-direction:row!important;align-items:center;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;position:sticky!important;top:var(--sbh,0)!important;z-index:35}
    #side::-webkit-scrollbar{display:none}
    #side .brand{padding:8px 10px;border:0;flex:none;display:flex}
    #side .brand .logo{width:34px;height:34px;border-radius:9px}
    #side .brand b,#side .brand span span{display:none}
    #side nav,body.kids #side nav{flex-direction:row!important;flex-wrap:nowrap!important;padding:6px 8px 6px 0!important;gap:4px!important;margin:0!important}
    body.kids .brand{padding:8px 10px!important;border:0!important}
    #side nav button,body.kids #side nav button{white-space:nowrap!important;padding:8px 12px!important}
    #side .side-foot{display:none}
    #top{position:static!important;padding:8px 16px;min-height:0}
    main{padding:18px 16px 40px}
    /* player de áudio compacto */
    .player .aistripe{font-size:10.5px;padding:3px 6px}
    .player .in{gap:8px!important;padding:8px 12px!important;flex-wrap:nowrap!important;align-items:center}
    .player .now b{font-size:13.5px}
    .player .pbtn{width:40px;height:40px;flex:none}
    .player .now{flex:1 1 auto}
    .player .now .ai-tag,.player .speed{display:none}
    .player .chips{flex:none}
    .player .chips button[data-s="0.9"]{display:none}
    body{padding-bottom:84px}
  }`;
  document.head.appendChild(css);

  // ---------------- Vistas ----------------
  async function boardView() {
    setNav("board"); crumbs([["Class Board"]]); await me();
    return `<h1>Class Board</h1><p class="note">Every week your teacher posts a topic. Read, think and comment in English. Reply to your classmates too: it's a conversation!</p>
      ${staffBox("board")}${!db() ? '<div class="card">The Class Board needs you to be signed in.</div>' : '<div id="hubThemes"><p class="note">Loading…</p></div>'}`;
  }
  async function tasksView() {
    setNav("tasks"); crumbs([["Assignments"]]); await me();
    return `<h1>Assignments</h1><p class="note">${staff() ? "Publish assignments and grade what your students send, all on this page." : "Write your answer and send it to your teacher. You can send it again until it is graded."}</p>
      ${staffBox("tasks")}${!db() ? '<div class="card">Assignments need you to be signed in.</div>' : '<div id="hubTasks"><p class="note">Loading…</p></div>'}`;
  }
  async function gradesView() {
    setNav("grades"); crumbs([["My Grades"]]); await me();
    if (staff()) return `<h1>Students & Grades</h1><p class="note">Your students, their assignments and exercise results. Grade assignments on the Assignments page.</p>${staffBox("students", true)}`;
    return `<h1>My Grades</h1><p class="note">Grades and feedback from your teacher.</p><div id="hubGrades"><p class="note">Loading…</p></div>`;
  }
  async function newsView() {
    setNav("news"); crumbs([["News Board"]]); await me();
    const title = staff() ? "News Board" : `News Board · ${esc(lvName(myLevel()))}`;
    return `<h1>${title}</h1><p class="note">Messages from Jinas School${staff() ? "." : " for your class."}</p>${staffBox("news")}<div id="hubNews"><p class="note">Loading…</p></div>${staff() ? staffBox("mural", true) : ""}`;
  }
  // A área do professor deixou de existir: cada página tem as ferramentas do professor.
  const STAFF_NEW = { board: "＋ Post a new topic", tasks: "＋ New assignment", news: "＋ Post class news", calendar: "＋ Add a class event", contact: "✎ Edit the contact details" };
  function staffBox(k, open) {
    if (!staff()) return "";
    return `<div id="hubMsg" role="status" style="margin-bottom:10px"></div>` + (open
      ? `<div class="hub-staffbox" data-staffbox="${k}"></div>`
      : `<details class="hub-new"><summary>${STAFF_NEW[k]}</summary><div class="hub-staffbox" data-staffbox="${k}"></div></details>`);
  }
  async function deskView() {
    location.replace("#" + (staff() ? "tasks" : "home")); return "";
    setNav("desk"); crumbs([["Teacher Desk"]]); await me();
    if (!staff()) return `<h1>Teacher Desk</h1><div class="card">This area is for teachers and the school management.</div>`;
    const tabs = deskTabs;
    return `<h1>${ACC.role === "mgmt" ? "Management & Teacher Desk" : "Teacher Desk"}</h1>
      <p class="note">Students and classes are managed on the <a href="../index.html">Jinas School home page</a> (Create access). All units of each class are open to its students.</p>
      <div class="hub-tabs">${tabs.map(([k, t]) => `<button data-hubtab="${k}" aria-pressed="${H.tab === k}">${t}</button>`).join("")}</div>
      <div id="hubMsg" role="status" style="margin-bottom:10px"></div><div id="hubDesk"></div>`;
  }

  // ---------------- Desenho ----------------
  function drawThemes() {
    const box = $("#hubThemes"); if (!box) return;
    const list = H.themes.filter(forMe).sort((a, b) => b.at - a.at);
    if (!list.length) { box.innerHTML = `<div class="card">There are no topics yet. ${staff() ? "Post the first one with the button above." : "Your teacher will post the first one soon."}</div>`; return; }
    const uid = H.me && H.me.id;
    box.innerHTML = list.map(t => {
      const cs = H.comments.filter(c => c.theme === t.id).sort((a, b) => a.at - b.at);
      return `<div class="card hub-theme"><span class="badge">${esc(lvName(t.level))}</span> <small class="note">${when(t.at)}</small>${staff() ? ` <button class="hub-x" data-hubdel="themes/${t.id}" data-confirm="Delete this topic and its comments?">Delete topic</button>` : ""}<h3>${esc(t.title)}</h3><p style="white-space:pre-wrap">${esc(t.text)}</p>
        ${cs.map(c => `<div class="cm"><b>${esc(c.name)}</b><small>${when(c.at)}</small>${c.pid === uid || staff() ? `<button class="hub-x" data-hubdelc="${c.pid}|${c.cid}">Delete</button>` : ""}<div style="white-space:pre-wrap">${esc(c.text)}</div></div>`).join("") || '<p class="note">No comments yet. Be the first!</p>'}
        <form class="form" data-hubcomment="${t.id}" style="margin-top:8px"><textarea required rows="2" maxlength="2000" placeholder="Write your comment in English…"></textarea><div class="row"><button class="btn sm">Post</button></div></form></div>`;
    }).join("");
  }
  function drawTasks() {
    const box = $("#hubTasks"); if (!box) return;
    const list = H.tasks.filter(forMe).sort((a, b) => b.at - a.at);
    if (!list.length) { box.innerHTML = `<div class="card">There are no assignments yet.${staff() ? " Publish the first one with the button above." : ""}</div>`; return; }
    if (staff()) {
      box.innerHTML = list.map(t => {
        const rows = H.subs.flatMap(s => (s.items && s.items[t.id]) ? [{ pid: s.pid, name: s.name, level: s.level, tid: t.id, ...s.items[t.id] }] : []).sort((a, b) => (a.grade != null && a.grade !== "") - (b.grade != null && b.grade !== "") || b.at - a.at);
        const waiting = rows.filter(r => r.grade == null || r.grade === "").length;
        return `<div class="card hub-task"><div class="row" style="justify-content:space-between"><span class="badge">${esc(lvName(t.level))}</span><span><small class="note">${when(t.at)}${t.due ? " · due " + esc(t.due) : ""}</small> <button class="hub-x" data-hubdel="tasks/${t.id}" data-confirm="Delete this assignment?">Delete</button></span></div>
          <h3>${esc(t.title)}</h3><p style="white-space:pre-wrap">${esc(t.text)}</p>
          <details class="hub-subs"${waiting ? " open" : ""}><summary>📨 ${rows.length} submission(s)${waiting ? ` · <b>${waiting} waiting for a grade</b>` : ""}</summary>
          ${rows.map(r => `<div class="ex ${r.grade != null && r.grade !== "" ? "ok" : ""}"><div class="row" style="justify-content:space-between"><b>${esc(r.name)} · ${esc(lvName(r.level))}</b><small class="note">${when(r.at)}</small></div>
            <p style="white-space:pre-wrap">${esc(r.text)}</p>
            <form class="hub-row" data-hubgrade="${r.pid}|${r.tid}"><label>Grade (0–10)<input name="grade" value="${esc(r.grade ?? "")}" maxlength="5" required></label><label style="grid-column:span 2">Feedback<input name="fb" value="${esc(r.fb || "")}" maxlength="1000"></label><button class="btn sm">Save grade</button></form></div>`).join("") || '<p class="note">No submissions yet.</p>'}</details></div>`;
      }).join("");
      return;
    }
    const mine = (H.subs.find(s => s.pid === (H.me && H.me.id)) || {}).items || {};
    box.innerHTML = list.map(t => {
      const s = mine[t.id]; const graded = s && s.grade != null && s.grade !== "";
      const status = graded ? `<span class="badge ok">Grade ${esc(fmtGrade(s.grade))}</span>` : s ? `<span class="badge">Sent ${when(s.at)} · waiting for grade</span>` : `<span class="badge lock">Not sent</span>`;
      return `<div class="card hub-task"><div class="row" style="justify-content:space-between"><span class="badge">${esc(lvName(t.level))}</span>${status}</div>
        <h3>${esc(t.title)}</h3><p style="white-space:pre-wrap">${esc(t.text)}</p>${t.due ? `<p class="note">Due: ${esc(t.due)}</p>` : ""}
        ${graded && s.fb ? `<div class="tip"><b>Teacher's feedback:</b> ${esc(s.fb)}</div>` : ""}
        ${staff() ? "" : graded ? `<p class="note">Your answer:</p><p style="white-space:pre-wrap">${esc(s.text)}</p>` :
          `<form class="form" data-hubsend="${t.id}"><textarea required rows="5" maxlength="8000" placeholder="Write your answer here…">${s ? esc(s.text) : ""}</textarea><div class="row"><button class="btn sm">${s ? "Send again" : "Send to my teacher"}</button></div></form>`}</div>`;
    }).join("");
  }
  function drawGrades() {
    const box = $("#hubGrades"); if (!box) return;
    const mine = (H.subs.find(s => s.pid === (H.me && H.me.id)) || {}).items || {};
    const rows = Object.entries(mine).map(([id, s]) => ({ id, ...s, title: s.title || (H.tasks.find(t => t.id === id) || {}).title || "Assignment" })).sort((a, b) => b.at - a.at);
    const graded = rows.filter(r => r.grade != null && r.grade !== "" && !isNaN(parseFloat(String(r.grade).replace(",", "."))));
    const avg = graded.length ? (graded.reduce((a, r) => a + parseFloat(String(r.grade).replace(",", ".")), 0) / graded.length).toFixed(1).replace(".", ",") : "—";
    box.innerHTML = `<div class="grid3" style="margin-bottom:14px"><div class="card"><div class="hub-grade">${rows.length}</div><span class="note">assignments sent</span></div>
        <div class="card"><div class="hub-grade">${graded.length}</div><span class="note">graded</span></div><div class="card"><div class="hub-grade">${avg}</div><span class="note">average grade</span></div></div>
      <div class="card"><table><thead><tr><th>Assignment</th><th>Sent</th><th>Grade</th><th>Feedback</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${esc(r.title)}</td><td>${when(r.at)}</td><td><b>${esc(fmtGrade(r.grade))}</b></td><td>${esc(r.fb || "")}</td></tr>`).join("") || '<tr><td colspan="4">You have not sent any assignment yet.</td></tr>'}</tbody></table></div>` + (ext.gradesExtra ? ext.gradesExtra() : "");
  }
  function drawNews() {
    const box = $("#hubNews"); if (!box) return;
    const list = H.news.filter(forMe).sort((a, b) => b.at - a.at);
    box.innerHTML = list.map(n => `<div class="news"><time>${when(n.at)} · ${esc(lvName(n.level))}</time>${staff() ? ` <button class="hub-x" data-hubdel="announcements/${n.id}" data-confirm="Delete this news?">Delete</button>` : ""}<h4>${esc(n.title)}</h4><p style="white-space:pre-wrap;margin:0">${esc(n.text)}</p></div>`).join("") || '<p class="note">No news yet.</p>';
  }
  const deskTabs = [["students", "👩‍🎓 Students"], ["board", "💬 Class Board"], ["tasks", "📎 Assignments"], ["subs", "📨 Submissions & grades"], ["news", "📣 Class news"], ["mural", "📌 Teachers' mural"]];
  const deskDraw = {};
  const ext = { deskStudentCols: null, gradesExtra: null };
  function drawDesk() {
    // formulários são desenhados uma vez; listas são atualizadas sem apagar o que o professor está digitando
    const ONCE = ["board", "tasks", "news", "contact"];
    document.querySelectorAll("[data-staffbox]").forEach(b => {
      const k = b.dataset.staffbox;
      if (ONCE.includes(k) && b.childElementCount) return;
      const typing = b.contains(document.activeElement) || [...b.querySelectorAll("input,textarea")].some(i => i.value !== i.defaultValue);
      if (typing && b.childElementCount) return;
      drawBox(b, k);
    });
  }
  function drawBox(box, t) {
    const lvSel = (name, all) => `<select name="${name}">${levelOpts("", all)}</select>`;
    if (deskDraw[t]) { deskDraw[t](box); return; }
    if (t === "students") {
      const by = {}; H.students.forEach(s => (by[s.en_level || "—"] = by[s.en_level || "—"] || []).push(s));
      const subsOf = id => Object.values((H.subs.find(x => x.pid === id) || {}).items || {});
      box.innerHTML = `<div class="card"><h2>Students (${H.students.length})</h2><p class="note">To add a student or change their class, use <b>Create access</b> and <b>Accounts</b> on the <a href="../index.html">Jinas School home page</a>.</p>
        <div style="overflow-x:auto"><table><thead><tr><th>Student</th><th>E-mail</th><th>Class</th><th>Assignments sent</th><th>Graded</th><th>Assignment avg</th><th>Exercise sets</th><th>Exercise avg</th></tr></thead><tbody>
        ${LEVELS.filter(l => by[l.id]).concat(by["—"] ? [{ id: "—", name: "No class" }] : []).map(l => by[l.id].sort((a, b) => (a.full_name || "").localeCompare(b.full_name || "")).map(s => {
          const it = subsOf(s.id); const g = it.filter(x => x.grade != null && x.grade !== "" && !isNaN(parseFloat(String(x.grade).replace(",", "."))));
          const avg = g.length ? (g.reduce((a, x) => a + parseFloat(String(x.grade).replace(",", ".")), 0) / g.length).toFixed(1).replace(".", ",") : "—";
          const ex = ext.deskStudentCols ? ext.deskStudentCols(s) : ["—", "—"];
          return `<tr><td>${esc(s.full_name || "—")}</td><td>${esc(s.email || "")}</td><td>${esc(l.name)}</td><td>${it.length}</td><td>${g.length}</td><td>${avg}</td><td>${ex[0]}</td><td>${ex[1]}</td></tr>`;
        }).join("")).join("") || '<tr><td colspan="8">No students in English classes yet.</td></tr>'}</tbody></table></div></div>`;
    } else if (t === "board") {
      box.innerHTML = `<div class="card"><h2>New weekly topic</h2><form class="form" data-hubform="theme"><input name="title" required maxlength="200" placeholder="Topic title"><textarea name="text" required rows="4" maxlength="4000" placeholder="Text, questions to discuss…"></textarea>
        <div class="row">${lvSel("level", true)}<button class="btn">Post topic</button></div></form></div>`;
    } else if (t === "tasks") {
      box.innerHTML = `<div class="card"><h2>New assignment</h2><form class="form" data-hubform="task"><input name="title" required maxlength="200" placeholder="Assignment title"><textarea name="text" required rows="4" maxlength="4000" placeholder="Instructions…"></textarea>
        <div class="hub-row"><label>Class${lvSel("level", true)}</label><label>Due date (optional)<input name="due" maxlength="40" placeholder="e.g. 30 Nov"></label><button class="btn">Publish assignment</button></div></form></div>`;
    } else if (t === "subs") {
      const rows = H.subs.flatMap(s => Object.entries(s.items || {}).map(([tid, it]) => ({ pid: s.pid, name: s.name, level: s.level, tid, ...it }))).sort((a, b) => b.at - a.at);
      box.innerHTML = `<div class="card"><h2>Submissions & grades</h2>${rows.map(r => `<div class="ex ${r.grade != null && r.grade !== "" ? "ok" : ""}"><div class="row" style="justify-content:space-between"><b>${esc(r.name)} · ${esc(lvName(r.level))}</b><small class="note">${when(r.at)}</small></div>
          <h4 style="margin:6px 0">${esc(r.title || (H.tasks.find(t => t.id === r.tid) || {}).title || "Assignment")}</h4><p style="white-space:pre-wrap">${esc(r.text)}</p>
          <form class="hub-row" data-hubgrade="${r.pid}|${r.tid}"><label>Grade (0–10)<input name="grade" value="${esc(r.grade ?? "")}" maxlength="5" required></label><label style="grid-column:span 2">Feedback<input name="fb" value="${esc(r.fb || "")}" maxlength="1000"></label><button class="btn sm">Save grade</button></form></div>`).join("") || '<p class="note">No submissions yet.</p>'}</div>`;
    } else if (t === "news") {
      box.innerHTML = `<div class="card"><h2>Post class news</h2><form class="form" data-hubform="news"><input name="title" required maxlength="200" placeholder="Title"><textarea name="text" required rows="3" maxlength="4000" placeholder="Message to the class…"></textarea>
        <div class="row">${lvSel("level", true)}<button class="btn">Post news</button></div></form></div>`;
    } else if (t === "mural") {
      box.innerHTML = `<div class="card"><h2>📌 Teachers' mural</h2><p class="note">Ideas, materials, reminders and good news for the team. Only staff can see it.</p><form class="form" data-hubform="mural"><textarea name="text" required rows="3" maxlength="2000" placeholder="Write to the team…"></textarea><div class="row"><button class="btn">Post</button></div></form>
        ${H.mural.sort((a, b) => b.at - a.at).map(x => `<div class="news"><time>${esc(x.name || "")} · ${when(x.at)}</time><p style="white-space:pre-wrap;margin:4px 0 0">${esc(x.text)}</p><button class="hub-x" data-hubdel="mural/${x.id}">Delete</button></div>`).join("") || '<p class="note">Nothing posted yet.</p>'}</div>`;
    }
  }
  const redraw = () => { drawThemes(); drawTasks(); drawGrades(); drawNews(); drawDesk(); };

  // ---------------- Dados ao vivo ----------------
  // Turmas que o aluno vê: a atual, as concluídas (abertas para revisão) e as próximas (trancadas).
  // Turmas de outros caminhos (ex.: as infantis para um adulto) não aparecem.
  function myClassFirst() {
    const f = ACC.family; const lv = f && f.level; if (!lv || staff()) return;
    const done = f.done || [], next = f.next || [];
    document.querySelectorAll(".levels").forEach(box => {
      box.querySelectorAll(".level[data-go]").forEach(b => {
        const id = b.dataset.go; const st = id === lv ? "now" : done.includes(id) ? "done" : next.includes(id) ? "next" : "";
        if (!st) { b.remove(); return; }
        b.querySelectorAll(".badge.lock").forEach(x => x.remove());
        if (!b.querySelector(".hub-badge")) {
          const t = document.createElement("span"); t.className = "badge hub-badge " + (st === "next" ? "lock" : "ok");
          t.textContent = st === "now" ? "Your class" : st === "done" ? "Completed · review anytime" : "Next · opens after " + lvName(lv); b.appendChild(t);
        }
        b.classList.toggle("hub-mine", st === "now");
        b.style.order = st === "now" ? -2 : st === "done" ? 1 : 2;
      });
      const mine = box.querySelector(`.level[data-go="${lv}"]`); if (mine) box.prepend(mine);
      box.style.display = "grid";
    });
  }
  EnglishHub_lockedMsg = l => {
    const f = ACC.family; if (staff() || !f) return null;
    if ((f.next || []).includes(l.id)) return `<div class="card"><h2>🔒 ${esc(l.name)} opens later</h2><p>This class opens after you finish <b>${esc(lvName(f.level))}</b>. Keep going!</p><button class="btn" data-go="${esc(f.level)}">Go to my class</button></div>`;
    return `<div class="card"><h2>This class is not part of your path</h2><p>Your class is <b>${esc(lvName(f.level))}</b>.</p><button class="btn" data-go="${esc(f.level)}">Go to my class</button></div>`;
  };

  // ---------------- Padrão visual das unidades em todas as páginas ----------------
  // Toda página que não é unidade ganha o mesmo cabeçalho colorido das unidades
  // (faixa com a cor da turma, etiqueta, título e ilustração) e cartões com a borda da turma.
  let PAGE = {
    levels: ["My Classes", "book"], board: ["Class Board", "heart"], tasks: ["Assignments", "pencil"], grades: ["My Grades", "star"],
    verbs: ["Verb Practice", "speaker"], grammar: ["Grammar", "book"], media: ["Videos & Music", "tv"], calendar: ["Calendar", "calendar"],
    news: ["News Board", "camera"], words: ["Word Finder", "globe"], families: ["Families", "house"], contact: ["Contact", "phonebox"], desk: ["Teacher Desk", "paperclip"]
  };
  function classColor() {
    const lv = !staff() && ACC.family && ACC.family.level;
    return (lv && LV[lv] && LV[lv].color) || "#1d3557";
  }
  function bannerize(h) {
    const view = $("#view"); if (!view) return;
    const info = PAGE[h]; view.classList.toggle("hubpage", !!info);
    view.style.setProperty("--c", classColor());
    if (!info || view.querySelector(".uhead, .hero")) return;
    const h1 = view.querySelector("h1"); if (!h1) return;
    const lead = h1.nextElementSibling && h1.nextElementSibling.matches("p.note, p") ? h1.nextElementSibling : null;
    const lv = !staff() && ACC.family && ACC.family.level;
    const kick = (lv ? lvName(lv) : staff() ? (ACC.role === "mgmt" ? "Management" : "Teachers") : "English w/ School") + " · " + info[0];
    const head = document.createElement("div"); head.className = "uhead";
    head.innerHTML = `<div style="min-width:0"><span class="kick"></span><h1></h1>${lead ? '<p style="margin:6px 0 0;opacity:.9"></p>' : ""}</div><div style="margin-left:auto" aria-hidden="true">${typeof svg === "function" ? svg(info[1], 86) : ""}</div>`;
    head.querySelector(".kick").textContent = kick;
    head.querySelector("h1").textContent = h1.textContent;
    if (lead) { head.querySelector("p").innerHTML = lead.innerHTML; lead.remove(); }
    h1.replaceWith(head);
  }

  const afterHooks = [];
  function after(h) {
    if (staff()) { const g = document.querySelector('#side [data-go="grades"]'); if (g) g.textContent = "Students & Grades"; PAGE.grades[0] = "Students & Grades"; }
    bannerize(h);
    if (h === "levels" || h === "home") myClassFirst();
    afterHooks.forEach(f => { try { f(h); } catch (e) { console.warn(e); } });
    if (!["board", "tasks", "grades", "news", "desk"].includes(h) || !db()) return;
    const d = db();
    sub(d.collection("themes"), s => { H.themes = s.docs.map(x => ({ id: x.id, ...x.data() })); redraw(); });
    sub(d.collection("comments"), s => { H.comments = s.docs.flatMap(x => Object.entries(x.data().items || {}).map(([cid, c]) => ({ pid: x.id, cid, ...c }))); redraw(); });
    sub(d.collection("tasks"), s => { H.tasks = s.docs.map(x => ({ id: x.id, ...x.data() })); redraw(); });
    sub(d.collection("announcements"), s => { H.news = s.docs.map(x => ({ id: x.id, ...x.data() })); redraw(); });
    if (staff()) {
      sub(d.collection("subs"), s => { H.subs = s.docs.map(x => ({ pid: x.id, ...x.data() })); redraw(); });
      sub(d.collection("mural"), s => { H.mural = s.docs.map(x => ({ id: x.id, ...x.data() })); redraw(); });
      if (window.School && School.sb) School.sb.from("profiles").select("id,full_name,email,en_level,role").eq("role", "student").then(({ data }) => { H.students = (data || []).filter(p => p.en_level); redraw(); });
    } else if (H.me) {
      sub(d.doc("subs/" + H.me.id), s => { H.subs = s.exists ? [{ pid: H.me.id, ...s.data() }] : []; redraw(); });
    }
    redraw();
  }

  // ---------------- Ações ----------------
  const fail = (id, e) => toast(id, false, e && e.code === "invalid_argument" ? "You don't have permission to do this." : "This could not be saved. Please try again.");
  document.addEventListener("click", async e => {
    const t = e.target.closest("[data-hubtab],[data-hubdel],[data-hubdelc]"); if (!t) return;
    if (t.dataset.hubtab) { H.tab = t.dataset.hubtab; document.querySelectorAll("[data-hubtab]").forEach(b => b.setAttribute("aria-pressed", b === t)); drawDesk(); return; }
    if (t.dataset.hubdel) { if (t.dataset.confirm && !confirm(t.dataset.confirm)) return; try { await db().doc(t.dataset.hubdel).delete(); } catch (er) { console.warn(er); } return; }
    if (t.dataset.hubdelc) {
      const [pid, cid] = t.dataset.hubdelc.split("|");
      try { const ref = db().doc("comments/" + pid); const s = await ref.get(); if (!s.exists) return; const d = structuredClone(s.data()); delete d.items[cid]; await ref.set(d); } catch (er) { console.warn(er); }
    }
  });
  document.addEventListener("submit", async e => {
    const f = e.target; const ds = f.dataset;
    if (!(ds.hubform || ds.hubcomment || ds.hubsend || ds.hubgrade)) return;
    e.preventDefault(); const btn = f.querySelector("button"); if (btn) btn.disabled = true;
    const val = n => (f.elements[n] ? f.elements[n].value.trim() : "");
    const m = await me(); const name = staff() ? (ACC.staff && ACC.staff.name) || (m && m.full_name) || "Teacher" : (m && m.full_name) || "Student";
    try {
      if (ds.hubform === "theme") { await db().collection("themes").add({ title: val("title"), text: val("text"), level: val("level"), at: Date.now() }); f.reset(); toast("hubMsg", true, "Topic posted."); }
      if (ds.hubform === "task") { await db().collection("tasks").add({ title: val("title"), text: val("text"), level: val("level"), due: val("due"), at: Date.now() }); f.reset(); toast("hubMsg", true, "Assignment published."); }
      if (ds.hubform === "news") { await db().collection("announcements").add({ title: val("title"), text: val("text"), level: val("level"), at: Date.now() }); f.reset(); toast("hubMsg", true, "News posted."); }
      if (ds.hubform === "mural") { await db().collection("mural").add({ name, email: (m && m.email) || "", text: val("text"), at: Date.now() }); f.reset(); }
      if (ds.hubcomment) {
        const text = f.querySelector("textarea").value.trim(); if (!text) return;
        const ref = db().doc("comments/" + m.id); const s = await ref.get(); const cid = "c" + Date.now().toString(36);
        const item = { theme: ds.hubcomment, text: text.slice(0, 2000), at: Date.now(), name };
        if (s.exists) await ref.update({ items: { [cid]: item } }); else await ref.set({ items: { [cid]: item } });
        f.reset();
      }
      if (ds.hubsend) {
        const text = f.querySelector("textarea").value.trim(); if (!text) return;
        const task = H.tasks.find(x => x.id === ds.hubsend) || {};
        const ref = db().doc("subs/" + m.id); const s = await ref.get();
        const item = { text, title: task.title || "", at: Date.now(), grade: null, fb: "" };
        const base = { name: m.full_name || "", level: m.en_level || "" };
        if (s.exists) await ref.update({ ...base, items: { [ds.hubsend]: item } }); else await ref.set({ ...base, items: { [ds.hubsend]: item } });
      }
      if (ds.hubgrade) {
        const [pid, tid] = ds.hubgrade.split("|");
        await db().doc("subs/" + pid).update({ items: { [tid]: { grade: val("grade"), fb: val("fb") } } });
        toast("hubMsg", true, "Grade saved.");
      }
    } catch (er) { fail("hubMsg", er); }
    if (btn) btn.disabled = false;
  });

  const X = { H, when, lvName, levelOpts, me, sub, toast, redraw: () => redraw(), deskTabs, deskDraw, afterHooks, staffBox };
  Object.defineProperty(X, "deskStudentCols", { set: f => { ext.deskStudentCols = f; } });
  Object.defineProperty(X, "gradesExtra", { set: f => { ext.gradesExtra = f; } });
  window.EnglishHub = { views: { board: boardView, tasks: tasksView, grades: gradesView, news: newsView, desk: deskView }, after, lockedMsg: l => EnglishHub_lockedMsg && EnglishHub_lockedMsg(l), _: X };
})();
