/* Jinas School · Español: "Ver un texto modelo" em cada proposta de Redacción.
   Os textos ficam em espanol/data/modelos-*.js. Não altera as propostas originais. */
(function () {
  "use strict";
  if (typeof window.writingBox !== "function") return;
  const original = window.writingBox;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const css = `
  .modelo{margin:10px 0 12px;border:1.5px solid var(--line,#F0DCCB);border-radius:14px;background:#fff;overflow:hidden}
  .modelo>summary{cursor:pointer;list-style:none;padding:12px 14px;font-weight:700;color:var(--deep,#AA151B);display:flex;align-items:center;gap:8px;background:#FFF7F0}
  .modelo>summary::-webkit-details-marker{display:none}
  .modelo>summary::before{content:"▸";transition:transform .15s}
  .modelo[open]>summary::before{transform:rotate(90deg)}
  .modelo>summary small{font-weight:500;color:var(--mut,#7A665C)}
  .modelo>summary:focus-visible{outline:3px solid var(--gold,#FFC400);outline-offset:-3px}
  .modelo .m-body{padding:12px 14px 14px}
  .modelo .m-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px;font-size:13px;color:var(--mut,#7A665C)}
  .modelo .m-tipo{background:var(--ink,#2B1B17);color:#fff;border-radius:999px;padding:3px 10px;font-weight:600}
  .modelo .m-part{display:grid;grid-template-columns:170px 1fr;gap:12px;padding:9px 0;border-top:1px dashed var(--line,#F0DCCB)}
  .modelo .m-part:first-of-type{border-top:0}
  .modelo .m-lab{font:600 12.5px Poppins,sans-serif;color:var(--deep,#AA151B);line-height:1.35;padding-top:2px}
  .modelo .m-txt{font-family:Georgia,"Times New Roman",serif;font-size:15.5px;line-height:1.6}
  .modelo .m-claves{margin-top:12px;background:#FFF7F0;border-radius:10px;padding:10px 12px;font-size:14px}
  .modelo .m-claves ul{margin:6px 0 0;padding-left:18px}
  .modelo .m-aviso{margin-top:10px;font-size:13px;color:var(--mut,#7A665C)}
  @media (max-width:700px){.modelo .m-part{grid-template-columns:1fr;gap:2px}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function words(m) {
    return m.partes.map(p => {
      if (/^(Aviso|Fecha|Destinatario)$/.test(p[0])) return "";
      if (/^(Título|Encabezado)/.test(p[0])) { const i = p[1].indexOf("\n"); return i < 0 ? "" : p[1].slice(i + 1); }
      return p[1];
    }).join(" ").split(/\s+/).filter(w => /[\wáéíóúñü]/i.test(w)).length;
  }
  function find(id) {
    let level = "B1";
    try { level = S.level || "B1"; } catch (e) {}
    const base = String(id).replace(/^(A1|A2|B1|B2|C1)-/, "");
    const lv = (String(id).match(/^(A1|A2|B1|B2|C1)-/) || [])[1] || level;
    return (window.MODELOS && window.MODELOS[lv] && window.MODELOS[lv][base]) || null;
  }
  function modelHTML(m) {
    return `<details class="modelo"><summary>📄 Ver un texto modelo <small>· ejemplo de la estructura que se pide</small></summary><div class="m-body">
      <div class="m-meta"><span class="m-tipo">${esc(m.tipo)}</span><span>${words(m)} palabras</span></div>
      ${m.partes.map(([l, t]) => `<div class="m-part"><div class="m-lab">${esc(l)}</div><div class="m-txt">${esc(t).replace(/\n/g, "<br>")}</div></div>`).join("")}
      ${m.claves && m.claves.length ? `<div class="m-claves"><b>Fíjate en:</b><ul>${m.claves.map(c => `<li>${esc(c)}</li>`).join("")}</ul></div>` : ""}
      <p class="m-aviso">Es solo un ejemplo para que veas cómo se organiza el texto. Escribe el tuyo con tus propias ideas y tu experiencia: no copies el modelo.</p>
    </div></details>`;
  }
  window.writingBox = function (id, title, task, guide, unit) {
    const html = original.apply(this, arguments);
    const m = find(id);
    if (!m) return html;
    const at = html.indexOf('<details class="crit">');
    return at < 0 ? html.replace("</div>", "</div>" + modelHTML(m)) : html.slice(0, at) + modelHTML(m) + html.slice(at);
  };
})();
