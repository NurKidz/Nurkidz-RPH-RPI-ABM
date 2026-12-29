// ===========================================================================
// rph.js — renders an RPH EDU/OT record from its stored page data.
// RPH pages use 4 templates: jadual, mindmap, fields, slot.
// ===========================================================================
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nl2br = (s) => esc(s).replace(/\n/g, "<br>");

const FIELD_ORDER = [
  ["tajuk_tema", "Tajuk / Tema"],
  ["subtema", "Subtema"],
  ["tempoh_masa", "Tempoh Masa"],
  ["alat_bahan", "Alat dan Bahan"],
  ["tunjang_utama", "Tunjang Utama"],
  ["pembelajaran_utama", "Pembelajaran Utama"],
  ["standard_pembelajaran", "Standard Pembelajaran yang Digabungkan"],
  ["objektif_pembelajaran", "Objektif Pembelajaran"],
  ["cadangan_aktiviti", "Cadangan Aktiviti"],
  ["refleksi", "Refleksi"],
  ["pemerhatian", "Pemerhatian"],
];
const DAYS = [["isnin", "ISNIN"], ["selasa", "SELASA"], ["rabu", "RABU"], ["khamis", "KHAMIS"], ["jumaat", "JUMAAT"]];
const SLOT_ORDER = [
  "set_induksi", "langkah_1", "langkah_1_sambungan", "langkah_2", "langkah_2_sambungan",
  "langkah_3", "langkah_3_sambungan", "langkah_4", "langkah_4_sambungan", "langkah_5",
  "langkah_5_sambungan", "langkah_6", "langkah_6_sambungan", "penutup", "penutup_sambungan", "penutup_sambungan_2",
];

function classify(values) {
  const keys = Object.keys(values || {});
  if (keys.some((k) => /^(isnin|selasa|rabu|khamis|jumaat|masa)_\d+$/.test(k))) return "jadual";
  if ("aktiviti_atas" in values || "aktiviti_kiri_atas" in values) return "mindmap";
  if ("tajuk_tema" in values) return "fields";
  if (keys.some((k) => /_(kandungan|pendidik|pelajar|bahan)$/.test(k))) return "slot";
  return "fields";
}
function slotLabel(prefix) {
  return prefix
    .replace(/_/g, " ")
    .replace(/\bsambungan 2\b/i, "(samb. 2)")
    .replace(/\bsambungan\b/i, "(samb.)")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function renderFields(values) {
  const used = new Set();
  const rows = FIELD_ORDER.filter(([k]) => k in values)
    .map(([k, label]) => (used.add(k), `<div class="rfield"><div class="rk">${esc(label)}</div><div class="rc">:</div><div class="rv">${nl2br(values[k] || "")}</div></div>`))
    .join("");
  const rest = Object.keys(values)
    .filter((k) => !used.has(k))
    .map((k) => `<div class="rfield"><div class="rk">${esc(prettyKey(k))}</div><div class="rc">:</div><div class="rv">${nl2br(values[k] || "")}</div></div>`)
    .join("");
  const head = rows ? `<div class="rsec blue">RANCANGAN PENGAJARAN HARIAN</div>` : "";
  return `${head}${rows}${rest}`;
}
function renderSlot(values) {
  const present = SLOT_ORDER.filter((p) => [`${p}_masa`, `${p}_kandungan`, `${p}_pendidik`, `${p}_pelajar`, `${p}_bahan`].some((k) => k in values));
  const rows = present
    .map((p) => `<tr><td><b>${esc(slotLabel(p))}</b><br><span class="muted">${nl2br(values[`${p}_masa`] || "")}</span></td>
      <td>${nl2br(values[`${p}_kandungan`] || "")}</td><td>${nl2br(values[`${p}_pendidik`] || "")}</td>
      <td>${nl2br(values[`${p}_pelajar`] || "")}</td><td>${nl2br(values[`${p}_bahan`] || "")}</td></tr>`)
    .join("");
  return `<div class="rsec blue">SLOT PENGAJARAN HARIAN</div>
    <div style="overflow-x:auto"><table class="rtable"><thead><tr><th>Masa</th><th>Isi Kandungan</th><th>Aktiviti Pendidik</th><th>Aktiviti Pelajar</th><th>Alat / Bahan</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function renderMindmap(values) {
  const head = [["nama_pelajar", "Nama"], ["umur", "Umur"], ["masa", "Masa"], ["hari", "Hari"], ["nama_pendidik", "Pendidik"]]
    .filter(([k]) => values[k])
    .map(([k, l]) => `<div class="rfield"><div class="rk">${l}</div><div class="rc">:</div><div class="rv">${nl2br(values[k])}</div></div>`)
    .join("");
  const petals = Object.keys(values)
    .filter((k) => k.startsWith("aktiviti") && (values[k] || "").trim())
    .map((k) => `<li>${nl2br(values[k])}</li>`)
    .join("");
  return `<div class="rsec">PENDIDIKAN</div>${head}
    <div class="rconv"><div class="rconv-lab">🔄 Peta minda ditukar kepada senarai teks — Terapi Cara Kerja / Pendidikan</div>
    <ol>${petals || "<li class='muted'>(tiada)</li>"}</ol></div>`;
}
function renderJadual(values, merges) {
  const slotNums = [...new Set(Object.keys(values).map((k) => (k.match(/^masa_(\d+)$/) || [])[1]).filter(Boolean).map(Number))].sort((a, b) => a - b);
  const mergeMap = {};
  (merges || []).forEach((m) => (m.cells || []).forEach((key, i) => (mergeMap[key] = { first: i === 0, size: m.cells.length, text: m.text })));
  const rowCells = (prefix) => {
    let out = "";
    for (const s of slotNums) {
      const key = `${prefix}_${s}`;
      const mm = mergeMap[key];
      if (mm) {
        if (mm.first) out += `<td colspan="${mm.size}">${nl2br(mm.text || "")}</td>`;
      } else out += `<td>${nl2br(values[key] || "")}</td>`;
    }
    return out;
  };
  const header = `<tr><td class="rday">MASA / HARI</td>${rowCells("masa")}</tr>`;
  const days = DAYS.map(([k, l]) => `<tr><td class="rday">${l}</td>${rowCells(k)}</tr>`).join("");
  const timeNote = values.masa ? `<div class="muted" style="margin-bottom:6px">Masa: ${esc(values.masa)}</div>` : "";
  return `<div class="rsec">JADUAL PEMBELAJARAN</div>${timeNote}
    <div style="overflow-x:auto"><table class="rjad">${header}${days}</table></div>`;
}

function renderPage(pageObj) {
  const values = pageObj.values || {};
  const kind = classify(values);
  if (kind === "jadual") return renderJadual(values, pageObj.merges);
  if (kind === "mindmap") return renderMindmap(values);
  if (kind === "slot") return renderSlot(values);
  return renderFields(values);
}

export function renderRecord(data) {
  let d;
  try {
    d = typeof data === "string" ? JSON.parse(data) : data;
  } catch {
    return `<div class="rdoc"><p class="muted">Data rekod tidak dapat dibaca.</p></div>`;
  }
  const pages = d.pages || {};
  const order = (d.savedPages && d.savedPages.length ? d.savedPages : Object.keys(pages).map(Number)).map(String);
  const body = order
    .filter((p) => pages[p])
    .map((p) => `<section class="rpage"><div class="rpage-no">Muka surat ${esc(p)}</div>${renderPage(pages[p])}</section>`)
    .join("");
  return `<div class="rdoc">${body || '<p class="muted">Tiada halaman.</p>'}</div>`;
}

// ===========================================================================
// EDITABLE rendering — same 4 templates, but every value becomes an input.
// Field names are p{page}__{key}; merged jadual cells are p{page}__merge__{idx}.
// On save the server reads the record's existing structure and overwrites the
// values from these names, so the form never has to redefine the structure.
// ===========================================================================
const ta = (name, val) => `<textarea class="einp" name="${name}" rows="2" oninput="nkGrow(this)">${esc(val || "")}</textarea>`;
const ti = (name, val, ph) => `<input class="einp einp1" name="${name}" value="${esc(val || "")}"${ph ? ` placeholder="${esc(ph)}"` : ""}>`;

function petalLabel(k) {
  return ("Aktiviti — " + k.replace(/^aktiviti_?/, "").replace(/_/g, " ").trim()).replace(/—\s*$/, "").trim() || "Aktiviti";
}
function prettyKey(k) {
  return k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
// Each editor returns { html, used:Set<string> }. editPage then renders any
// leftover value keys generically so NOTHING is hidden from the teacher.
function editFields(values, p) {
  const used = new Set();
  const rows = FIELD_ORDER.filter(([k]) => k in values)
    .map(([k, label]) => (used.add(k), `<div class="efield"><label>${esc(label)}</label>${ta(`p${p}__${k}`, values[k])}</div>`))
    .join("");
  return { html: `<div class="rsec blue">RANCANGAN PENGAJARAN HARIAN</div>${rows}`, used };
}
function editSlot(values, p) {
  const used = new Set();
  const present = SLOT_ORDER.filter((pre) => [`${pre}_masa`, `${pre}_kandungan`, `${pre}_pendidik`, `${pre}_pelajar`, `${pre}_bahan`].some((k) => k in values));
  const rows = present
    .map((pre) => {
      ["_masa", "_kandungan", "_pendidik", "_pelajar", "_bahan"].forEach((s) => used.add(pre + s));
      return `<tr><td style="min-width:120px"><b>${esc(slotLabel(pre))}</b>${ti(`p${p}__${pre}_masa`, values[`${pre}_masa`], "Masa")}</td>
      <td>${ta(`p${p}__${pre}_kandungan`, values[`${pre}_kandungan`])}</td>
      <td>${ta(`p${p}__${pre}_pendidik`, values[`${pre}_pendidik`])}</td>
      <td>${ta(`p${p}__${pre}_pelajar`, values[`${pre}_pelajar`])}</td>
      <td>${ta(`p${p}__${pre}_bahan`, values[`${pre}_bahan`])}</td></tr>`;
    })
    .join("");
  return {
    html: `<div class="rsec blue">SLOT PENGAJARAN HARIAN</div>
    <div style="overflow-x:auto"><table class="rtable etable"><thead><tr><th>Masa</th><th>Isi Kandungan</th><th>Aktiviti Pendidik</th><th>Aktiviti Pelajar</th><th>Alat / Bahan</th></tr></thead><tbody>${rows}</tbody></table></div>`,
    used,
  };
}
function editMindmap(values, p) {
  const used = new Set();
  const head = [["nama_pelajar", "Nama"], ["umur", "Umur"], ["masa", "Masa"], ["hari", "Hari"], ["nama_pendidik", "Pendidik"]]
    .filter(([k]) => k in values)
    .map(([k, l]) => (used.add(k), `<div class="efield efield-row"><label>${esc(l)}</label>${ti(`p${p}__${k}`, values[k])}</div>`))
    .join("");
  const petals = Object.keys(values)
    .filter((k) => k.startsWith("aktiviti"))
    .map((k) => (used.add(k), `<div class="efield"><label>${esc(petalLabel(k))}</label>${ta(`p${p}__${k}`, values[k])}</div>`))
    .join("");
  return {
    html: `<div class="rsec">PENDIDIKAN / TERAPI</div>${head}
    <div class="econv-lab">🔄 Setiap cabang peta minda menjadi satu ruangan teks di bawah.</div>${petals}`,
    used,
  };
}
function editJadual(values, merges, p) {
  const used = new Set();
  const slotNums = [...new Set(Object.keys(values).map((k) => (k.match(/^masa_(\d+)$/) || [])[1]).filter(Boolean).map(Number))].sort((a, b) => a - b);
  const mergeMap = {};
  (merges || []).forEach((m, idx) => (m.cells || []).forEach((key, i) => ((mergeMap[key] = { first: i === 0, size: (m.cells || []).length, text: m.text, idx }), used.add(key))));
  // jadual-page header fields (name/time/day) that are not grid cells
  const head = [["nama_pelajar", "Nama"], ["umur", "Umur"], ["masa", "Masa"], ["hari", "Hari"], ["nama_pendidik", "Pendidik"], ["kelas", "Kelas"], ["tarikh", "Tarikh"]]
    .filter(([k]) => k in values)
    .map(([k, l]) => (used.add(k), `<div class="efield efield-row"><label>${esc(l)}</label>${ti(`p${p}__${k}`, values[k])}</div>`))
    .join("");
  const rowCells = (prefix) => {
    let out = "";
    for (const s of slotNums) {
      const key = `${prefix}_${s}`;
      used.add(key);
      const mm = mergeMap[key];
      if (mm) {
        if (mm.first) out += `<td colspan="${mm.size}" class="emerge">${ta(`p${p}__merge__${mm.idx}`, mm.text)}</td>`;
      } else out += `<td>${ta(`p${p}__${key}`, values[key])}</td>`;
    }
    return out;
  };
  const header = `<tr><td class="rday">MASA / HARI</td>${rowCells("masa")}</tr>`;
  const days = DAYS.map(([k, l]) => `<tr><td class="rday">${l}</td>${rowCells(k)}</tr>`).join("");
  return {
    html: `<div class="rsec">JADUAL PEMBELAJARAN</div>${head ? `<div style="margin-bottom:8px">${head}</div>` : ""}
    <p class="muted" style="margin:0 0 6px">Sel bergabung ditanda lebih lebar; isi teksnya sekali sahaja.</p>
    <div style="overflow-x:auto"><table class="rjad ejad">${header}${days}</table></div>`,
    used,
  };
}
function editPage(pageObj, p) {
  const values = pageObj.values || {};
  const kind = classify(values);
  const r = kind === "jadual" ? editJadual(values, pageObj.merges, p) : kind === "mindmap" ? editMindmap(values, p) : kind === "slot" ? editSlot(values, p) : editFields(values, p);
  // leftover value keys not surfaced by the template → generic editable fields
  const leftover = Object.keys(values).filter((k) => !r.used.has(k));
  const extra = leftover.length
    ? `<div class="rsec" style="margin-top:12px">MAKLUMAT TAMBAHAN</div>` +
      leftover.map((k) => `<div class="efield"><label>${esc(prettyKey(k))}</label>${ta(`p${p}__${k}`, values[k])}</div>`).join("")
    : "";
  return r.html + extra;
}

// Returns { html, order } — the order drives the page-navigation chips.
export function renderEditable(data) {
  let d;
  try {
    d = typeof data === "string" ? JSON.parse(data) : data;
  } catch {
    return { html: `<p class="muted">Data rekod tidak dapat dibaca.</p>`, order: [] };
  }
  const pages = d.pages || {};
  const order = (d.savedPages && d.savedPages.length ? d.savedPages : Object.keys(pages).map(Number)).map(String).filter((p) => pages[p]);
  const html = order
    .map((p, i) => `<section class="epage" data-page="${esc(p)}"${i === 0 ? "" : ' hidden'}><div class="rpage-no">Muka surat ${esc(p)} / ${order.length}</div>${editPage(pages[p], p)}</section>`)
    .join("");
  return { html: html || `<p class="muted">Tiada halaman.</p>`, order };
}

// Apply submitted form values onto an existing record's data structure.
// `form` is the parsed body object. Returns the updated data object.
export function applyEdits(data, form) {
  let d;
  try {
    d = typeof data === "string" ? JSON.parse(data) : data || {};
  } catch {
    d = {};
  }
  const pages = d.pages || {};
  for (const p of Object.keys(pages)) {
    const pg = pages[p];
    const values = pg.values || {};
    for (const key of Object.keys(values)) {
      const name = `p${p}__${key}`;
      if (name in form) values[key] = String(form[name] ?? "");
    }
    (pg.merges || []).forEach((m, idx) => {
      const name = `p${p}__merge__${idx}`;
      if (name in form) m.text = String(form[name] ?? "");
    });
  }
  return d;
}

// Best-effort record title from the first fields page (tajuk_tema / subtema).
export function deriveTitle(data, fallback) {
  try {
    const d = typeof data === "string" ? JSON.parse(data) : data || {};
    for (const p of Object.keys(d.pages || {})) {
      const v = (d.pages[p] || {}).values || {};
      if (v.tajuk_tema || v.subtema) {
        const t = [v.tajuk_tema, v.subtema].filter(Boolean).join(" — ").trim();
        if (t) return t.slice(0, 160);
      }
    }
  } catch {}
  return fallback || "RPH";
}
