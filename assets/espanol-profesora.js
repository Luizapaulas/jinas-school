/* Jinas School · Español: a professora trabalha direto em cada página (sem "Panel de la profesora").
   Mural: publicar e apagar temas. Tareas: publicar tarefas e corrigir as entregas de cada uma, e as redações.
   Mis notas → "Alumnos y notas": lista de alunos com o progresso. Os formulários usam os mesmos
   ids e atributos do painel antigo, então os eventos da plataforma continuam salvando tudo. */
(function () {
  "use strict";
  if (typeof window.mural !== "function" || typeof window.tareas !== "function") return;
  const origMural = window.mural, origTareas = window.tareas, origNotas = window.notas, origSoft = window.soft;
  const T = () => { try { return !!S.teacher; } catch (e) { return false; } };
  const e = s => (typeof esc === "function" ? esc(s) : String(s == null ? "" : s));
  const fecha = t => new Date(t).toLocaleString("es", { dateStyle: "short", timeStyle: "short" });
  const lvOpts = () => `<option value="todos">Todos los niveles</option>${LEVELS.map(l => `<option ${l === S.level ? "selected" : ""}>${l}</option>`).join("")}`;

  const css = `
  details.pnew{margin:0 0 16px}
  details.pnew>summary{display:inline-flex;align-items:center;gap:6px;cursor:pointer;list-style:none;background:var(--red,#FB452F);color:#fff;border-radius:999px;padding:9px 18px;font:700 14.5px Poppins,sans-serif}
  details.pnew>summary::-webkit-details-marker{display:none}
  details.pnew[open]>summary{margin-bottom:10px}
  details.pnew>summary:focus-visible,details.psubs>summary:focus-visible{outline:3px solid var(--gold,#FFC400);outline-offset:2px}
  details.psubs{margin-top:10px;border-top:1px solid var(--line,#F0DCCB);padding-top:8px}
  details.psubs>summary{cursor:pointer;font-weight:600;padding:4px 0}
  .th-h .x{margin-left:auto}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function subHTML(it) {
    return `<div class="sub ${it.grade != null ? "done" : ""}"><div class="th-h"><b>${e(it.name)}</b><span class="badge">${e(it.level || "")}</span><small>${e(it.title || it.k)} · ${fecha(it.at)}</small></div>
      ${it.text ? `<div class="subtext">${e(it.text).replace(/\n/g, "<br>")}</div><small>${it.text.trim().split(/\s+/).length} palabras</small>` : ""}${(it.files || []).map(f => `<a class="file" href="/_blob/${f.id}" target="_blank">📎 ${e(f.name)}</a>`).join("")}
      <form class="gform row" data-sub="${it.pid}|${it.k}"><input name="grade" type="number" min="0" max="10" step="0.5" placeholder="Nota 0–10" value="${it.grade ?? ""}" aria-label="Nota"><input name="fb" placeholder="Comentario para el alumno" value="${e(it.fb || "")}" aria-label="Comentario"><button class="btn sm">Guardar nota</button></form></div>`;
  }
  const allItems = () => (S.allSubs || []).flatMap(d => Object.entries(d.items || {}).map(([k, it]) => ({ pid: d.pid, name: d.name, level: d.level, k, ...it })));
  const pendFirst = (a, b) => (a.grade != null) - (b.grade != null) || b.at - a.at;

  // ---------- Mural ----------
  window.mural = function () {
    let html = origMural.apply(this, arguments);
    if (!T() || !S.db) return html;
    const form = `<details class="pnew"><summary>＋ Nuevo tema para el mural</summary><div class="card"><form id="newth"><input name="title" placeholder="Título del tema" required><textarea name="text" rows="4" placeholder="Texto, preguntas para debatir…" required></textarea><div class="row"><select name="level" aria-label="Nivel">${lvOpts()}</select><button class="btn">Publicar tema</button></div></form></div></details>`;
    html = html.replace(/(<p class="lead">[\s\S]*?<\/p>)/, "$1" + form);
    html = html.replace("Crea el primero en el Panel de la profesora.", "Publica el primero con el botón de arriba.");
    // botão de apagar em cada tema
    html = html.replace(/<form class="cform" data-theme="([^"]+)">/g, (m, id) => `<p style="text-align:right;margin:6px 0 0"><button class="x" data-thdel="${id}">Eliminar tema</button></p>${m}`);
    return html;
  };

  // ---------- Tareas ----------
  window.tareas = function () {
    if (!T()) return origTareas.apply(this, arguments);
    const ts = (S.tasks || []).slice().sort((a, b) => b.at - a.at);
    const items = allItems();
    const form = `<details class="pnew"><summary>＋ Nueva tarea</summary><div class="card"><form id="newtk"><input name="title" placeholder="Título" required><textarea name="text" rows="4" placeholder="Instrucciones para los alumnos" required></textarea><div class="row"><select name="level" aria-label="Nivel">${lvOpts()}</select><button class="btn">Publicar tarea</button></div></form></div></details>`;
    const cards = ts.map(t => {
      const its = items.filter(it => it.k === "task-" + t.id).sort(pendFirst); const pend = its.filter(it => it.grade == null).length;
      return `<div class="card"><div class="th-h"><span class="badge">${t.level === "todos" ? "Todos los niveles" : "Nivel " + e(t.level)}</span><small>${new Date(t.at).toLocaleDateString("es")}</small><button class="x" data-tkdel="${t.id}">Eliminar</button></div>
        <h2>📎 ${e(t.title)}</h2><p>${e(t.text).replace(/\n/g, "<br>")}</p>
        <details class="psubs"${pend ? " open" : ""}><summary>📨 ${its.length} entrega(s)${pend ? ` · <b>${pend} sin corregir</b>` : ""}</summary>${its.map(subHTML).join("") || `<p class="small">Todavía no hay entregas.</p>`}</details></div>`;
    }).join("");
    const reds = items.filter(it => !String(it.k).startsWith("task-")).sort(pendFirst); const rp = reds.filter(it => it.grade == null).length;
    return `<h1 class="pt">Tareas</h1><p class="lead">Publica tareas para tus alumnos y corrige aquí mismo lo que te envían.</p>${form}
      ${cards || `<div class="card">No hay tareas por ahora. Publica la primera con el botón de arriba.</div>`}
      <div class="card"><h2>✍️ Redacciones enviadas (${reds.length})${rp ? ` · <span class="badge warn">${rp} sin corregir</span>` : ""}</h2><p class="small">Textos que los alumnos envían desde la página Redacción y desde las unidades.</p>
        ${reds.map(subHTML).join("") || `<p class="small">Todavía no hay redacciones.</p>`}</div>`;
  };

  // ---------- Alumnos y notas ----------
  window.notas = function () {
    if (!T()) return origNotas.apply(this, arguments);
    const prog = Object.fromEntries((S.allProgress || []).map(p => [p.user, p]));
    const items = allItems();
    const rows = (S.students || []).slice().sort((a, b) => (a.name || "").localeCompare(b.name || "")).map(s => {
      const p = prog[s.user]; const sc = p ? Object.values(p.scores || {}) : [];
      const avg = sc.length ? (sc.reduce((a, x) => a + x.s / x.m, 0) / sc.length * 10).toFixed(1).replace(".", ",") : "–";
      const mine = items.filter(it => it.pid === s.key || it.pid === s.user || it.name === s.name);
      const g = mine.filter(it => it.grade != null); const gavg = g.length ? (g.reduce((a, it) => a + +it.grade, 0) / g.length).toFixed(1).replace(".", ",") : "–";
      return `<tr><td>${e(s.name)}</td><td>${e(s.user || "")}</td><td>${e(s.level || "")}</td><td>${sc.length}</td><td>${avg}</td><td>${mine.length}</td><td>${gavg}</td></tr>`;
    }).join("");
    return `<h1 class="pt">Alumnos y notas</h1><p class="lead">Tus alumnos de español, sus ejercicios y las notas de tareas y redacciones. Corrige las entregas en <a href="#tareas">Tareas</a>.</p>
      <div class="card tint small">Para crear un alumno o cambiar su nivel, usa <b>Crear acceso</b> y <b>Cuentas</b> en la <a href="../index.html">página de inicio de la Jinas School</a>.</div>
      <div class="card" style="overflow-x:auto"><h2>Mis alumnos (${(S.students || []).length})</h2><table class="tbl"><tr><th>Nombre</th><th>Usuario</th><th>Nivel</th><th>Ejercicios</th><th>Media ejercicios</th><th>Entregas</th><th>Nota media</th></tr>
      ${rows || `<tr><td colspan="7">Todavía no hay alumnos.</td></tr>`}</table></div>`;
  };

  // as atualizações que antes iam só para o painel agora também redesenham estas páginas
  if (typeof origSoft === "function") window.soft = function (views) {
    if (views && views.includes("profesora")) views = views.concat(["tareas", "notas", "mural"]);
    return origSoft.call(this, views);
  };
})();
