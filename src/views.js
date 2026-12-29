// ===========================================================================
// views.js — server-rendered HTML. Professional Nur Kidz look (approved design).
// ===========================================================================
import { ROLE_LABEL, canManageUsers, canReview } from "./auth.js";

const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const CSS = `
:root{--brand:#0b5aa0;--brand-2:#1f7ec4;--brand-soft:#e8f1f9;--ink:#1b2a3a;--ink-2:#44586c;--muted:#8498a9;
--line:#e2e9f0;--line-2:#eef3f7;--card:#fff;--bg:#eef3f8;--bg-2:#f5f8fb;--rail:#fff;--good:#2f9e52;--warn:#d99100;--crit:#c0453b;--info:#1f7ec4;
--rpi:#1f7ec4;--edu:#2f9e52;--ot:#c0453b;--bbm:#d99100;--sup:#5a4db3;
--shadow:0 1px 2px rgba(16,36,56,.05),0 6px 18px rgba(16,36,56,.06);--radius:12px}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){
--ink:#e8eef5;--ink-2:#aebccb;--muted:#758999;--line:#28384a;--line-2:#1d2a39;--card:#15202c;--bg:#0d151e;--bg-2:#111c27;--rail:#111c27;--brand-soft:#15283a;
color-scheme:dark;--shadow:0 1px 2px rgba(0,0,0,.4),0 8px 22px rgba(0,0,0,.4)}}
:root[data-theme="dark"]{
--ink:#e8eef5;--ink-2:#aebccb;--muted:#758999;--line:#28384a;--line-2:#1d2a39;--card:#15202c;--bg:#0d151e;--bg-2:#111c27;--rail:#111c27;--brand-soft:#15283a;
color-scheme:dark;--shadow:0 1px 2px rgba(0,0,0,.4),0 8px 22px rgba(0,0,0,.4)}
*{box-sizing:border-box}html,body{margin:0}
body{font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);background:var(--bg);line-height:1.5;font-size:14.5px}
h1,h2,h3{margin:0;font-weight:800;letter-spacing:-.01em}a{color:var(--brand-2)}
.top{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:12px;padding:9px 18px;background:var(--card);border-bottom:1px solid var(--line)}
.logo{background:#fff;border:1px solid var(--line);border-radius:9px;padding:5px 9px;display:flex}.logo img{height:26px;display:block}
.brand b{font-weight:800}.brand span{color:var(--muted);font-size:.7rem;display:block;margin-top:-2px}
.sp{flex:1}.who{font-size:.82rem;color:var(--ink-2);text-align:right}.who b{display:block}
.avatar{width:33px;height:33px;border-radius:8px;background:var(--brand);color:#fff;display:grid;place-items:center;font-weight:800;font-size:.8rem}
.shell{display:grid;grid-template-columns:234px 1fr;width:100%;max-width:1480px;margin:0;min-height:calc(100vh - 54px)}
.langbtn{border:1px solid var(--line);background:var(--card);color:var(--ink-2);border-radius:8px;padding:6px 10px;font-weight:800;font-size:.72rem;cursor:pointer;letter-spacing:.03em}
.langbtn:hover{border-color:var(--brand-2);color:var(--brand)}
.filterbar{display:flex;gap:9px;flex-wrap:wrap;margin-bottom:14px;align-items:center}
.filterbar select,.filterbar input{width:auto;min-width:150px}
.mlist td .sub2{color:var(--muted);font-size:.76rem}
.rail{padding:14px 11px;border-right:1px solid var(--line);background:var(--card);position:sticky;top:54px;align-self:start;height:calc(100vh - 54px);overflow-y:auto}
.grp{font-size:.66rem;text-transform:uppercase;letter-spacing:.07em;color:var(--muted);font-weight:800;margin:14px 10px 6px}
.nav a{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:9px;color:var(--ink-2);text-decoration:none;font-weight:600;font-size:.88rem;border-left:3px solid transparent}
.nav a:hover{background:var(--bg-2)}.nav a.on{background:var(--brand-soft);color:var(--brand);border-left-color:var(--brand);font-weight:700}
.main{padding:22px clamp(14px,3vw,30px) 50px;min-width:0}
.ph{margin-bottom:18px}.ph h1{font-size:1.4rem}.ph .sub{margin:4px 0 0;color:var(--muted);font-size:.86rem}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)}.pad{padding:18px}
.btn{border:0;border-radius:8px;padding:9px 15px;font-weight:700;font-size:.85rem;cursor:pointer;display:inline-flex;align-items:center;gap:7px;background:var(--brand);color:#fff;text-decoration:none}
.btn.sec{background:var(--card);color:var(--ink);border:1px solid var(--line)}.btn.red{background:var(--crit)}.btn.sm{padding:6px 11px;font-size:.8rem}
.grid-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:13px}
.tile{padding:15px 16px;border-radius:11px;border:1px solid var(--line);background:var(--card);box-shadow:var(--shadow)}
.tile .n{font-weight:800;font-size:1.7rem}.tile .l{color:var(--muted);font-weight:600;font-size:.8rem;margin-top:4px}
table{width:100%;border-collapse:collapse;font-size:.86rem}th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line)}
th{font-size:.7rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);font-weight:800}
.chip{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:.73rem;padding:3px 10px;border-radius:999px;background:#e5f3ea;color:#237a41}
.field{margin-bottom:13px}.field label{display:block;font-weight:700;font-size:.8rem;margin-bottom:5px;color:var(--ink-2)}
.inp,select{width:100%;border:1px solid var(--line);background:var(--card);border-radius:8px;padding:9px 11px;font-size:.9rem;color:var(--ink);font-family:inherit}
.loginwrap{min-height:100vh;display:grid;place-items:center;padding:22px;background:var(--bg)}
.logincard{width:100%;max-width:390px}.bar{height:4px;border-radius:12px 12px 0 0;background:var(--brand)}
.alert{border-radius:9px;padding:10px 13px;font-size:.85rem;margin-bottom:14px;border:1px solid}
.alert.err{background:#fdeeee;border-color:#f3c9c9;color:#9a2b2b}.alert.ok{background:#e9f6ee;border-color:#bfe4cc;color:#1f6b38}
.muted{color:var(--muted);font-size:.8rem}
.modcards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:13px}
.modcard{display:block;border:1px solid var(--line);border-top:3px solid var(--c);border-radius:12px;padding:15px 16px;background:var(--card);box-shadow:var(--shadow);text-decoration:none;color:var(--ink)}
.modcard:hover{border-color:var(--c)}
.mc-tag{width:30px;height:30px;border-radius:8px;background:var(--c);color:#fff;display:grid;place-items:center;font-weight:800;font-size:.72rem}
.mc-n{font-weight:800;font-size:1.7rem;color:var(--c);margin-top:9px;line-height:1}.mc-l{color:var(--muted);font-weight:600;font-size:.84rem;margin-top:3px}
.bell{position:relative;display:inline-grid;place-items:center;width:35px;height:35px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink-2);text-decoration:none;font-size:1rem}
.nbadge{position:absolute;top:-6px;right:-6px;background:var(--crit);color:#fff;font-size:.6rem;font-weight:800;border-radius:999px;padding:1px 5px;min-width:16px;text-align:center}
.notif{display:flex;gap:12px;padding:13px 14px;border-bottom:1px solid var(--line);text-decoration:none;color:inherit}
.notif:hover{background:var(--bg-2)}.notif.unread{background:var(--brand-soft)}
.notif .ndot{width:9px;height:9px;border-radius:50%;background:var(--brand);margin-top:5px;flex:none}
.notif.read .ndot{background:var(--line)}
.notif .nt{font-weight:700;font-size:.9rem}.notif .nb{color:var(--ink-2);font-size:.84rem;margin-top:1px}.notif .nm{color:var(--muted);font-size:.74rem;margin-top:3px}
.rdoc{background:#fff;color:#1b2a3a;border:1px solid var(--line);border-radius:6px;max-width:850px;margin:0 auto;padding:24px 28px}
.rpage{padding:18px 0;border-top:1px dashed #d8e2ec}.rpage:first-child{border-top:0;padding-top:2px}
.rpage-no{font-size:.68rem;color:#8498a9;font-weight:800;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px}
.rsec{color:#9a5a1f;font-weight:800;font-size:.88rem;text-transform:uppercase;border-bottom:1.5px solid #c99a5a;padding-bottom:3px;margin:6px 0 10px}
.rsec.blue{color:#0b5aa0;border-color:#8fb8dd}
.rfield{display:grid;grid-template-columns:220px 10px 1fr;gap:4px;margin-bottom:8px;font-size:.84rem}
.rfield .rk{color:#44586c}.rfield .rv{font-weight:600}
.rtable{width:100%;border-collapse:collapse;font-size:.8rem;margin-top:4px}
.rtable th{background:#e4eef7;color:#0b5aa0;border:1px solid #cdddea;padding:6px 8px;font-size:.72rem;text-transform:none;letter-spacing:0}
.rtable td{border:1px solid #cdddea;padding:6px 8px;vertical-align:top;color:#1b2a3a}
.rjad{border-collapse:collapse;font-size:.76rem;min-width:620px}
.rjad td{border:1px solid #cdddea;padding:6px 7px;text-align:center;vertical-align:top;color:#1b2a3a}
.rjad .rday{background:#e4eef7;font-weight:700;color:#0b5aa0;white-space:nowrap}
.rconv{border:1px solid #cfe0d4;background:#f2f9f4;border-radius:8px;padding:10px 12px;margin:6px 0;font-size:.82rem;color:#1b2a3a}
.rconv-lab{font-size:.67rem;font-weight:800;color:#237a41;text-transform:uppercase;letter-spacing:.03em;margin-bottom:5px}
.rconv ol{margin:4px 0 0;padding-left:20px}
@media (max-width:860px){.shell{grid-template-columns:1fr}.rail{display:none}.rfield{grid-template-columns:150px 8px 1fr}.rdoc{padding:16px 14px}}
/* ---- record editor (Isi Borang) ---- */
.etoolbar{position:sticky;top:54px;z-index:20;display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 13px;margin-bottom:12px;box-shadow:var(--shadow)}
.savestate{font-size:.8rem;font-weight:700;color:var(--muted);min-width:120px}
.savestate.ok{color:var(--good)}.savestate.busy{color:var(--warn)}.savestate.err{color:var(--crit)}
.pagenav{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px}
.pagechip{border:1px solid var(--line);background:var(--card);border-radius:7px;min-width:30px;height:30px;padding:0 7px;font-weight:700;font-size:.78rem;color:var(--ink-2);cursor:pointer}
.pagechip.on{background:var(--brand);color:#fff;border-color:var(--brand)}
.efield{margin-bottom:11px}.efield label{display:block;font-weight:700;font-size:.78rem;color:var(--ink-2);margin-bottom:4px}
.efield-row{display:grid;grid-template-columns:120px 1fr;align-items:center;gap:8px}.efield-row label{margin:0}
.einp{width:100%;border:1px solid var(--line);border-radius:7px;padding:7px 9px;font-family:inherit;font-size:.86rem;color:var(--ink);background:var(--card);resize:vertical;line-height:1.45}
.einp:focus{outline:2px solid var(--brand-soft);border-color:var(--brand-2)}
.einp1{padding:5px 8px}
.etable td{vertical-align:top}.etable .einp{min-height:34px}
.ejad td{padding:3px}.ejad .einp{border:1px solid #cdddea;min-height:30px;font-size:.78rem;text-align:left}
.ejad .emerge{background:#f2f7fb}
.econv-lab{font-size:.68rem;font-weight:800;color:#237a41;text-transform:uppercase;letter-spacing:.03em;margin:8px 0 8px}
.lock{background:#fff7e9;border:1px solid #f0dcb0;color:#8a6410;border-radius:9px;padding:10px 13px;font-size:.84rem;margin-bottom:12px}
/* ---- review split view ---- */
.grid-review{display:grid;grid-template-columns:1fr 350px;gap:16px;align-items:start}
.reviewpanel{position:sticky;top:64px}.reviewpanel h3{font-size:1rem;margin-bottom:10px}
.reviewpanel details{margin-top:8px}.reviewpanel summary{cursor:pointer;font-weight:700;font-size:.82rem;color:var(--ink-2)}
@media (max-width:1000px){.grid-review{grid-template-columns:1fr}.reviewpanel{position:static}}
/* ---- bbm / file ---- */
.fbox{border:1px dashed var(--line);border-radius:9px;padding:14px;background:var(--bg-2);text-align:center}
.fmeta{display:inline-flex;align-items:center;gap:8px;background:var(--brand-soft);color:var(--brand);border-radius:8px;padding:6px 11px;font-weight:700;font-size:.82rem}
/* ---- theme + nav icons + module cards (prototype parity) ---- */
.iconbtn{border:1px solid var(--line);background:var(--card);border-radius:8px;width:35px;height:35px;cursor:pointer;color:var(--ink-2);font-size:1rem;display:grid;place-items:center}
.iconbtn:hover{border-color:var(--brand-2);color:var(--brand)}
.nav a .ic{width:22px;height:22px;border-radius:6px;display:grid;place-items:center;font-size:.8rem;background:var(--bg-2);color:var(--ink-2);font-weight:800;flex:none}
.nav a.on .ic{background:var(--brand);color:#fff}
.nav a{display:flex;align-items:center;gap:11px}
.tile .n{font-variant-numeric:tabular-nums}.tile .bar{height:3px;border-radius:3px;margin-top:11px;background:var(--line)}
.mods{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:14px}
.mod{position:relative;border-radius:12px;padding:16px;background:var(--card);border:1px solid var(--line);border-top:3px solid var(--c);cursor:pointer;text-align:left;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:9px;text-decoration:none;color:var(--ink)}
.mod:hover{border-color:var(--c)}
.mod .mh{display:flex;align-items:center;justify-content:space-between}
.mod h3{font-size:1.02rem;color:var(--ink);margin:0}
.mod .tag{width:30px;height:30px;border-radius:8px;background:var(--c);color:#fff;display:grid;place-items:center;font-weight:800;font-size:.72rem}
.mod .big{font-weight:800;font-size:1.7rem;letter-spacing:-.02em;color:var(--c);line-height:1}
.mod small{color:var(--muted);font-weight:600}
.ctacard{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
/* status chips that adapt to dark mode */
.chip.st{border:1px solid transparent}
.st-draf{background:#eef2f6;color:#5a6b7d}.st-hantar{background:#e4f0fa;color:#1f6fb0}
.st-semak{background:#e5f3ea;color:#237a41}.st-betul{background:#fbf0dd;color:#9a6708}
:root[data-theme="dark"] .st-draf,:root:not([data-theme="light"]) .st-draf{background:#223041;color:#9fb0c1}
:root[data-theme="dark"] .st-hantar,:root:not([data-theme="light"]) .st-hantar{background:#13293c;color:#6fb0e0}
:root[data-theme="dark"] .st-semak,:root:not([data-theme="light"]) .st-semak{background:#15301f;color:#6cc289}
:root[data-theme="dark"] .st-betul,:root:not([data-theme="light"]) .st-betul{background:#33270f;color:#e0b155}
/* print → PDF */
@media print{
  .top,.rail,.etoolbar,.langbtn,.iconbtn,.btn,.filterbar,.reviewpanel,.pagenav,form.fbox{display:none!important}
  .shell{grid-template-columns:1fr;max-width:none}.main{padding:0}
  body{background:#fff}.rdoc{border:0;box-shadow:none;max-width:none}
  .rpage{page-break-inside:avoid}
}
`;

export function layout({ title, account, active, body, unread = 0 }) {
  const nav = account ? sidebar(account, active) : "";
  const header = account
    ? `<header class="top">
        <a href="/" class="brandlink" title="Papan Pemuka" style="display:flex;align-items:center;gap:11px;text-decoration:none;color:inherit">
          <span class="logo"><img src="/logo.png" alt="Nur Kidz"></span>
          <div class="brand"><b>Portal Nur Kidz</b><span>RPI · RPH EDU · RPH OT · BBM</span></div>
        </a>
        <div class="sp"></div>
        <div class="who"><b>${esc(account.name)}</b>${ROLE_LABEL[account.role] || account.role}</div>
        <button class="langbtn" id="langbtn" type="button" title="Bahasa / Language">EN</button>
        <button class="iconbtn" id="themeBtn" type="button" title="Tema terang / gelap" aria-label="Tema">◐</button>
        <a href="/notifications" class="bell" title="Notifikasi" aria-label="Notifikasi">🔔${unread > 0 ? `<span class="nbadge">${unread > 99 ? "99+" : unread}</span>` : ""}</a>
        <div class="avatar">${esc((account.name || "?").slice(0, 2).toUpperCase())}</div>
        <a href="/account" class="btn sec sm">Akaun Saya</a>
        <form method="post" action="/logout" style="margin:0"><button class="btn sec sm">Log keluar</button></form>
      </header>`
    : "";
  const shell = account ? `<div class="shell">${nav}<main class="main">${body}</main></div>` : body;
  return `<!DOCTYPE html><html lang="ms"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>(function(){try{var t=localStorage.getItem('nk_theme');if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}})();</script>
<link rel="icon" type="image/png" href="/logo.png">
<link rel="apple-touch-icon" href="/logo.png">
<title>${esc(title)} · Portal Nur Kidz</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>${header}${shell}${langScript()}</body></html>`;
}

// Client-side BM↔EN switch. Server renders Bahasa Melayu; when EN is chosen we
// translate the static UI chrome (nav, buttons, headers, labels). Data such as
// pupil names and record content is never in the dictionary, so it stays as-is.
function langScript() {
  const EN = {
    "Menu": "Menu", "Papan Pemuka": "Dashboard", "Murid": "Pupils", "Penyeliaan": "Supervision", "Semakan": "Review",
    "Pentadbiran": "Administration", "Pengguna & Peranan": "Users & Roles", "Import Data": "Import Data",
    "Backup & Export Semua": "Backup & Export All", "Akaun Saya": "My Account", "Log keluar": "Log out", "Notifikasi": "Notifications",
    "Draf": "Draft", "Dihantar": "Submitted", "Disemak": "Reviewed", "Perlu pembetulan": "Needs correction",
    "Cari": "Search", "Buka": "Open", "Edit": "Edit", "Nyahaktif": "Deactivate", "Aktifkan": "Activate", "Aktif": "Active", "Tambah": "Add",
    "Tambah Pengguna": "Add User", "Nama penuh": "Full name", "ID Pengguna": "User ID", "Peranan": "Role", "Cawangan": "Branch",
    "Kata Laluan": "Password", "Semua": "All", "Kota Puteri": "Kota Puteri", "Adda Heights": "Adda Heights",
    "Pengetua": "Principal", "Penolong Pengetua": "Assistant Principal", "Pendidik": "Educator",
    "Simpan": "Save", "💾 Simpan": "💾 Save", "Tajuk rekod": "Record title", "Tindakan": "Actions", "Status": "Status",
    "Tajuk": "Title", "Nama": "Name", "Dikemas kini": "Updated",
    "Modul": "Modules", "Aktiviti Terkini": "Recent Activity", "Pelajar": "Pupils", "Akaun": "Accounts",
    "Tiada aktiviti lagi.": "No activity yet.", "Semua cawangan": "All branches",
    "Pilih murid untuk membuka RPI, RPH EDU, RPH OT dan BBM.": "Choose a pupil to open RPI, RPH EDU, RPH OT and BBM.",
    "Cari nama murid…": "Search pupil name…", "Tahun · Semester": "Year · Semester",
    "‹ Senarai murid": "‹ Pupil list", "‹ Profil murid": "‹ Pupil profile",
    "Isi Borang": "Fill Form", "✎ Isi Borang": "✎ Fill Form", "Pratonton / PDF": "Preview / PDF", "Pratonton / PDF ↗": "Preview / PDF ↗",
    "Hantar untuk Semakan": "Submit for Review", "📤 Hantar untuk Semakan": "📤 Submit for Review",
    "Tarik balik": "Recall", "↩ Tarik balik": "↩ Recall", "↩ Tarik balik ke draf": "↩ Recall to draft",
    "Sunting bebas — simpan automatik dihidupkan": "Free editing — auto-save is on",
    "Perubahan belum disimpan…": "Unsaved changes…", "Menyimpan…": "Saving…",
    "Catatan semakan:": "Review note:", "Maklumat Tambahan": "Additional Information",
    "Jadual Pembelajaran": "Learning Schedule", "Tandai semua dibaca": "Mark all read", "Semua telah dibaca": "All read",
    "Tiada notifikasi lagi. Kemas kini terbaharu di dalam sistem akan dipaparkan di sini.": "No notifications yet. Latest updates in the system will appear here.",
    "Senarai RPH EDU": "RPH EDU List", "Senarai RPH OT": "RPH OT List", "Senarai RPI": "RPI List", "Senarai BBM": "BBM List",
    "Semua status": "All statuses", "Semua cawangan ": "All branches ", "Tapis": "Filter",
    "Peti Semakan": "Review Inbox", "Luluskan (Disemak)": "Approve (Reviewed)", "Minta Pembetulan": "Request Correction",
    "Catatan untuk Pendidik": "Note to Educator", "Catatan keseluruhan": "Overall note", "Keputusan semakan": "Review decision",
    "Tiada penghantaran menunggu semakan.": "No submissions awaiting review.",
    "Muat Naik Fail": "Upload File", "Muat turun": "Download", "Pilih fail": "Choose file",
    "Export Semua Data": "Export All Data", "Muat turun semua data (JSON)": "Download all data (JSON)",
    "Cipta / Buka RPI": "Create / Open RPI", "RPI Bersama": "Shared RPI",
    "Belum ada rekod.": "No records yet.", "Jumlah": "Total",
    "Menunggu Semakan": "Awaiting Review", "Perlu Pembetulan": "Needs Correction", "Pilih murid": "Pick a pupil",
    "rekod": "records", "＋ Rekod baharu": "＋ New record", "🖨 Cetak / PDF": "🖨 Print / PDF",
    "Buka RPI, RPH EDU, RPH OT dan BBM bagi seorang murid.": "Open RPI, RPH EDU, RPH OT and BBM for one pupil.",
    "Selamat datang": "Welcome",
    // login / setup
    "Log Masuk": "Sign In", "Akaun disediakan oleh Admin / Pengetua.": "Accounts are set up by Admin / Principal.",
    "Persediaan Pertama": "First-time Setup", "Cipta akaun Admin pertama. Halaman ini hilang selepas akaun dicipta.": "Create the first Admin account. This page disappears afterwards.",
    "Cipta Admin": "Create Admin", "ID Pengguna (untuk log masuk)": "User ID (for login)",
    // pupils / profile
    "Belum ada rekod untuk murid ini.": "No records for this pupil yet.", "Tempoh": "Period", "Lihat": "View",
    "Tiada murid lagi. Import data murid dahulu (lihat folder data-migration).": "No pupils yet. Import pupil data first (see the data-migration folder).",
    // module lists
    "Semua rekod RPH Pendidikan.": "All Education RPH records.", "Semua rekod RPH Terapi Cara Kerja.": "All Occupational Therapy RPH records.",
    "Rancangan Pendidikan Individu (dikongsi setiap murid).": "Individual Education Plan (shared per pupil).",
    "Bahan Bantu Mengajar — buka untuk muat naik / muat turun fail.": "Teaching Aids — open to upload / download files.",
    "Cari nama murid / tajuk…": "Search pupil name / title…",
    // record view / editor
    "RANCANGAN PENGAJARAN HARIAN": "DAILY LESSON PLAN", "SLOT PENGAJARAN HARIAN": "DAILY TEACHING SLOTS",
    "JADUAL PEMBELAJARAN": "LEARNING SCHEDULE", "PENDIDIKAN / TERAPI": "EDUCATION / THERAPY", "MAKLUMAT TAMBAHAN": "ADDITIONAL INFORMATION",
    "Sel bergabung ditanda lebih lebar; isi teksnya sekali sahaja.": "Merged cells are shown wider; fill their text once.",
    "Isi Kandungan": "Content", "Aktiviti Pendidik": "Educator Activity", "Aktiviti Pelajar": "Pupil Activity", "Alat / Bahan": "Tools / Materials", "Masa": "Time",
    "Tajuk / Tema": "Title / Theme", "Subtema": "Subtheme", "Tempoh Masa": "Duration", "Alat dan Bahan": "Tools and Materials",
    "Tunjang Utama": "Main Pillar", "Pembelajaran Utama": "Main Learning", "Standard Pembelajaran yang Digabungkan": "Integrated Learning Standards",
    "Objektif Pembelajaran": "Learning Objectives", "Cadangan Aktiviti": "Suggested Activities", "Refleksi": "Reflection", "Pemerhatian": "Observation",
    // review
    "Penghantaran Pendidik yang menunggu semakan anda.": "Educator submissions awaiting your review.",
    "Keputusan Semakan": "Review Decision", "Catatan setiap muka surat (pilihan)": "Per-page notes (optional)",
    "✔ Luluskan (Disemak)": "✔ Approve (Reviewed)", "↩ Minta Pembetulan": "↩ Request Correction",
    "Pendidik akan menerima notifikasi dan catatan anda.": "The educator will get a notification and your notes.",
    "Buka Pratonton ↗": "Open Preview ↗", "Buka Borang (sunting)": "Open Form (edit)", "Pratonton rekod": "Record preview",
    // bbm
    "Bahan Bantu Mengajar": "Teaching Aids", "Butiran": "Details", "Fail": "File", "Simpan Butiran": "Save Details", "Catatan": "Note", "Belum ada fail dimuat naik.": "No file uploaded yet.",
    // import / backup
    "Import setiap set data, atau import semua sekali gus.": "Import each dataset, or import everything at once.",
    "Set Data": "Dataset", "Dalam sistem": "In system", "Jadual": "Table", "Import set ini": "Import this set",
    "Import Semua (satu fail sandaran)": "Import All (one backup file)", "⬆ Import Semua": "⬆ Import All",
    "Muat naik satu fail sandaran penuh (JSON) yang mengandungi semua set data sekali gus.": "Upload one full backup file (JSON) with all datasets at once.",
    "Export Sahaja — tiada apa-apa dipadam.": "Export only — nothing is deleted.", "Kandungan": "Contents", "⬇ Muat turun semua data (JSON)": "⬇ Download all data (JSON)",
    // users / account
    "Tambah pengguna, tetapkan peranan, edit butiran dan tukar kata laluan.": "Add users, assign roles, edit details and change passwords.",
    "Set Semula Kata Laluan": "Reset Password", "Tetapkan Kata Laluan": "Set Password", "Edit Pengguna": "Edit User", "Kembali": "Back",
    "Butiran Saya": "My Details", "Tukar Kata Laluan": "Change Password", "Kata laluan semasa": "Current password",
    // bbm / delete
    "Tarikh akhir (pilihan)": "Due date (optional)", "Tarikh akhir": "Due date", "Ganti Fail": "Replace File", "🗑 Padam": "🗑 Delete",
    "Muat naik PDF, DOCX atau imej di bawah.": "Upload a PDF, DOCX or image below.", "BAHAN BANTU MENGAJAR": "TEACHING AIDS",
    "Tiada fail dimuat naik.": "No file uploaded.", "⬆ Muat naik pukal": "⬆ Bulk upload", "Muat Naik BBM Pukal": "Bulk BBM Upload",
    "Muat Naik Semua": "Upload All", "Keputusan Muat Naik": "Upload Result",
    "Pratonton Fail": "File Preview", "Buka tab baharu ↗": "Open in new tab ↗",
  };
  return `<script>(function(){var T=${JSON.stringify(EN)};
  // theme toggle (light/dark, remembered)
  var tb=document.getElementById('themeBtn');
  function themeCur(){var a=document.documentElement.getAttribute('data-theme');if(a)return a;try{return window.matchMedia&&window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';}catch(e){return 'light';}}
  function paintTheme(){if(tb)tb.textContent=themeCur()==='dark'?'☀':'◐';}
  paintTheme();
  if(tb)tb.addEventListener('click',function(){var n=themeCur()==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',n);try{localStorage.setItem('nk_theme',n);}catch(e){}paintTheme();});
  var btn=document.getElementById('langbtn');
  function cur(){return localStorage.getItem('nk_lang')==='en'?'en':'ms';}
  if(btn){btn.textContent=cur()==='en'?'BM':'EN';btn.addEventListener('click',function(){localStorage.setItem('nk_lang',cur()==='en'?'ms':'en');location.reload();});}
  if(cur()!=='en')return;
  try{
    var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null),b=[];
    while(w.nextNode())b.push(w.currentNode);
    b.forEach(function(n){if(n.parentNode&&n.parentNode.id==='langbtn')return;var r=n.nodeValue,k=r.trim();if(k&&T[k])n.nodeValue=r.replace(k,T[k]);});
    document.querySelectorAll('[placeholder]').forEach(function(e){var k=e.getAttribute('placeholder');if(T[k])e.setAttribute('placeholder',T[k]);});
    document.querySelectorAll('[title]').forEach(function(e){var k=e.getAttribute('title');if(T[k])e.setAttribute('title',T[k]);});
  }catch(e){}
  })();</script>`;
}

function sidebar(account, active) {
  const item = (href, key, label, icon, iconStyle = "") =>
    `<a href="${href}" class="${active === key ? "on" : ""}"><span class="ic"${iconStyle ? ` style="${iconStyle}"` : ""}>${icon}</span><span>${esc(label)}</span></a>`;
  let groups = `<div class="grp">Menu</div><nav class="nav">
    ${item("/", "dash", "Papan Pemuka", "▦")}
    ${item("/murid", "murid", "Murid", "◍")}
    ${item("/rpi", "rpi", "RPI", "RI", "background:var(--rpi);color:#fff")}
    ${item("/rph-edu", "edu", "RPH EDU", "ED", "background:var(--edu);color:#fff")}
    ${item("/rph-ot", "ot", "RPH OT", "OT", "background:var(--ot);color:#fff")}
    ${item("/bbm", "bbm", "BBM", "BM", "background:var(--bbm);color:#fff")}
  </nav>`;
  if (canReview(account.role)) {
    groups += `<div class="grp">Penyeliaan</div><nav class="nav">${item("/semakan", "review", "Semakan", "✓", "background:var(--sup);color:#fff")}</nav>`;
  }
  if (canManageUsers(account.role)) {
    groups += `<div class="grp">Pentadbiran</div><nav class="nav">
      ${item("/users", "users", "Pengguna & Peranan", "◉")}
      ${item("/import", "import", "Import Data", "⬆")}
      ${item("/backup", "backup", "Backup & Export Semua", "⤓")}
    </nav>`;
  }
  return `<aside class="rail">${groups}</aside>`;
}

// ---- pages ----------------------------------------------------------------
export function loginPage({ error } = {}) {
  return `<div class="loginwrap"><div class="card logincard"><div class="bar"></div><div class="pad">
    <div style="text-align:center;margin-bottom:8px"><span class="logo" style="display:inline-flex"><img src="/logo.png" style="height:28px" alt="Nur Kidz"></span></div>
    <h1 style="text-align:center;font-size:1.3rem">Log Masuk</h1>
    <p style="text-align:center;color:var(--muted);margin:3px 0 18px;font-size:.85rem">RPI · RPH EDU · RPH OT · BBM</p>
    ${error ? `<div class="alert err">${esc(error)}</div>` : ""}
    <form method="post" action="/login">
      <div class="field"><label>ID Pengguna</label><input class="inp" name="user_id" autocomplete="username" required placeholder="KP01"></div>
      <div class="field"><label>Kata Laluan</label><input class="inp" type="password" name="password" autocomplete="current-password" required placeholder="••••••••"></div>
      <button class="btn" style="width:100%;justify-content:center">Log Masuk</button>
    </form>
    <p class="muted" style="margin-top:13px">Akaun disediakan oleh Admin / Pengetua.</p>
  </div></div></div>`;
}

export function setupPage({ error } = {}) {
  return `<div class="loginwrap"><div class="card logincard"><div class="bar"></div><div class="pad">
    <div style="text-align:center;margin-bottom:8px"><span class="logo" style="display:inline-flex"><img src="/logo.png" style="height:28px" alt="Nur Kidz"></span></div>
    <h1 style="text-align:center;font-size:1.25rem">Persediaan Pertama</h1>
    <p style="text-align:center;color:var(--muted);margin:3px 0 16px;font-size:.84rem">Cipta akaun Admin pertama. Halaman ini hilang selepas akaun dicipta.</p>
    ${error ? `<div class="alert err">${esc(error)}</div>` : ""}
    <form method="post" action="/setup">
      <div class="field"><label>Nama penuh</label><input class="inp" name="name" required placeholder="Pengetua Nur Kidz"></div>
      <div class="field"><label>ID Pengguna (untuk log masuk)</label><input class="inp" name="user_id" required placeholder="ADMIN"></div>
      <div class="field"><label>Kata Laluan</label><input class="inp" type="password" name="password" required minlength="8" placeholder="sekurang-kurangnya 8 aksara"></div>
      <button class="btn" style="width:100%;justify-content:center">Cipta Admin</button>
    </form>
  </div></div></div>`;
}

export function dashboardPage(account, counts, recent) {
  // top row = review pipeline (status counts) — distinct from the module cards below
  const tiles = [
    ["Draf", counts.draf || 0, "var(--muted)"],
    ["Menunggu Semakan", counts.hantar || 0, "var(--info)"],
    ["Disemak", counts.semak || 0, "var(--good)"],
    ["Perlu Pembetulan", counts.betul || 0, "var(--warn)"],
  ];
  // module cards = the 4 modules, with their record counts (navigation)
  const mods = [
    ["RPH EDU", "ED", "var(--edu)", counts.edu || 0, "/rph-edu"],
    ["RPH OT", "OT", "var(--ot)", counts.ot || 0, "/rph-ot"],
    ["RPI", "RI", "var(--rpi)", counts.rpi || 0, "/rpi"],
    ["BBM", "BM", "var(--bbm)", counts.bbm || 0, "/bbm"],
  ];
  const recentRows = recent && recent.length
    ? recent.map((r) => `<tr><td><b>${esc(r.title || "RPH")}</b></td><td class="muted">${esc(r.name || "")}</td><td>${statusChip(r.status)}</td><td class="muted">${r.updated_at ? new Date(r.updated_at).toLocaleDateString("ms-MY") : ""}</td></tr>`).join("")
    : `<tr><td colspan="4" class="muted" style="padding:14px">Tiada aktiviti lagi.</td></tr>`;
  return `<div class="ph" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px">
      <div><h1>Selamat datang, ${esc(account.name)}</h1>
      <p class="sub">${ROLE_LABEL[account.role] || account.role}${account.branch ? " · " + esc(branchLabel(account.branch)) : " · Semua cawangan"}</p></div>
      <a class="btn" href="/murid">＋ Rekod baharu</a></div>
    <div class="grid-tiles" style="margin-bottom:18px">
      ${tiles.map((t) => `<div class="tile"><div class="n" style="color:${t[1] ? t[2] : "var(--muted)"}">${t[1]}</div><div class="l">${esc(t[0])}</div><div class="bar" style="background:${t[2]}"></div></div>`).join("")}
    </div>
    <div class="card pad ctacard" style="margin-bottom:18px">
      <div style="flex:1;min-width:200px"><h3 style="font-size:1rem">Pilih murid</h3>
      <p class="sub" style="margin-top:3px">Buka RPI, RPH EDU, RPH OT dan BBM bagi seorang murid.</p></div>
      <a class="btn" href="/murid">◍ Pilih murid</a>
    </div>
    <h3 style="margin:4px 0 11px">Modul</h3>
    <div class="mods">
      ${mods.map((m) => `<a class="mod" style="--c:${m[2]}" href="${m[4]}"><div class="mh"><span class="tag">${m[1]}</span></div><div class="big">${m[3]}</div><h3>${esc(m[0])}</h3><small>rekod</small></a>`).join("")}
    </div>
    <h3 style="margin:22px 0 11px">Aktiviti Terkini</h3>
    <div class="card"><div style="overflow-x:auto"><table>
      <thead><tr><th>Tajuk</th><th>Pelajar</th><th>Status</th><th>Dikemas kini</th></tr></thead>
      <tbody>${recentRows}</tbody></table></div></div>`;
}

function roleOptions(sel) {
  return Object.entries(ROLE_LABEL).map(([v, l]) => `<option value="${v}" ${sel === v ? "selected" : ""}>${l}</option>`).join("");
}
function branchOptions(sel) {
  const opt = (v, l) => `<option value="${v}" ${(sel || "") === v ? "selected" : ""}>${l}</option>`;
  return opt("", "Semua") + opt("kota-puteri", "Kota Puteri") + opt("adda-heights", "Adda Heights");
}

export function usersPage(account, users, flash) {
  const rows = users
    .map(
      (u) => `<tr>
      <td><b>${esc(u.name)}</b>${u.id === account.id ? ' <span class="muted">(anda)</span>' : ""}</td>
      <td class="muted">${esc(u.user_id)}</td>
      <td>${ROLE_LABEL[u.role] || u.role}</td>
      <td class="muted">${esc(u.branch || "Semua")}</td>
      <td>${u.active ? '<span class="chip">Aktif</span>' : '<span class="muted">Nyahaktif</span>'}</td>
      <td style="white-space:nowrap">
        <a class="btn sec sm" href="/users/${u.id}/edit">Edit</a>
        <form method="post" action="/users/${u.id}/toggle" style="display:inline">
          <button class="btn sec sm">${u.active ? "Nyahaktif" : "Aktifkan"}</button>
        </form>
      </td></tr>`
    )
    .join("");
  return `<div class="ph"><h1>Pengguna & Peranan</h1><p class="sub">Tambah pengguna, tetapkan peranan, edit butiran dan tukar kata laluan.</p></div>
    ${flash ? `<div class="alert ok">${esc(flash)}</div>` : ""}
    <div class="card pad" style="margin-bottom:16px">
      <h3 style="font-size:1rem;margin-bottom:10px">Tambah Pengguna</h3>
      <form method="post" action="/users" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;align-items:end">
        <div class="field" style="margin:0"><label>Nama penuh</label><input class="inp" name="name" required></div>
        <div class="field" style="margin:0"><label>ID Pengguna</label><input class="inp" name="user_id" required placeholder="KP04"></div>
        <div class="field" style="margin:0"><label>Peranan</label><select name="role">${roleOptions("pendidik")}</select></div>
        <div class="field" style="margin:0"><label>Cawangan</label><select name="branch">${branchOptions("")}</select></div>
        <div class="field" style="margin:0"><label>Kata Laluan</label><input class="inp" type="password" name="password" required minlength="8"></div>
        <button class="btn">Tambah</button>
      </form>
    </div>
    <div class="card"><div style="overflow-x:auto"><table>
      <thead><tr><th>Nama</th><th>ID</th><th>Peranan</th><th>Cawangan</th><th>Status</th><th>Tindakan</th></tr></thead>
      <tbody>${rows}</tbody></table></div></div>`;
}

// Admin edits an existing person: name, ID, role, branch — plus reset password.
export function userEditPage(account, user, flash) {
  return `<div class="ph"><h1>Edit Pengguna</h1><p class="sub">${esc(user.name)} · ${esc(user.user_id)}</p></div>
    ${flash ? `<div class="alert ${flash.startsWith("Gagal") ? "err" : "ok"}">${esc(flash)}</div>` : ""}
    <div class="card pad" style="margin-bottom:16px;max-width:560px">
      <h3 style="font-size:1rem;margin-bottom:10px">Butiran</h3>
      <form method="post" action="/users/${user.id}/edit">
        <div class="field"><label>Nama penuh</label><input class="inp" name="name" value="${esc(user.name)}" required></div>
        <div class="field"><label>ID Pengguna</label><input class="inp" name="user_id" value="${esc(user.user_id)}" required></div>
        <div class="field"><label>Peranan</label><select name="role">${roleOptions(user.role)}</select></div>
        <div class="field"><label>Cawangan</label><select name="branch">${branchOptions(user.branch)}</select></div>
        <button class="btn">Simpan Butiran</button> <a class="btn sec" href="/users">Kembali</a>
      </form>
    </div>
    <div class="card pad" style="max-width:560px">
      <h3 style="font-size:1rem;margin-bottom:10px">Set Semula Kata Laluan</h3>
      <form method="post" action="/users/${user.id}/reset">
        <div class="field"><label>Kata laluan baharu (min 8 aksara)</label><input class="inp" type="password" name="password" minlength="8" required></div>
        <button class="btn sec">Tetapkan Kata Laluan</button>
      </form>
    </div>`;
}

// Any logged-in user edits their own name, ID, and password.
export function accountPage(account, flash) {
  return `<div class="ph"><h1>Akaun Saya</h1><p class="sub">${ROLE_LABEL[account.role] || account.role}</p></div>
    ${flash ? `<div class="alert ${flash.startsWith("Gagal") ? "err" : "ok"}">${esc(flash)}</div>` : ""}
    <div class="card pad" style="margin-bottom:16px;max-width:560px">
      <h3 style="font-size:1rem;margin-bottom:10px">Butiran Saya</h3>
      <form method="post" action="/account">
        <div class="field"><label>Nama penuh</label><input class="inp" name="name" value="${esc(account.name)}" required></div>
        <div class="field"><label>ID Pengguna (untuk log masuk)</label><input class="inp" name="user_id" value="${esc(account.user_id)}" required></div>
        <button class="btn">Simpan Butiran</button>
      </form>
    </div>
    <div class="card pad" style="max-width:560px">
      <h3 style="font-size:1rem;margin-bottom:10px">Tukar Kata Laluan</h3>
      <form method="post" action="/account/password">
        <div class="field"><label>Kata laluan semasa</label><input class="inp" type="password" name="current" autocomplete="current-password" required></div>
        <div class="field"><label>Kata laluan baharu (min 8 aksara)</label><input class="inp" type="password" name="password" autocomplete="new-password" minlength="8" required></div>
        <button class="btn">Tukar Kata Laluan</button>
      </form>
    </div>`;
}

const BRANCH_LABEL = { "adda-heights": "Adda Heights", "kota-puteri": "Kota Puteri" };
const branchLabel = (b) => BRANCH_LABEL[b] || b || "Semua";
const STATUS_TEXT = { draf: "Draf", hantar: "Dihantar", semak: "Disemak", betul: "Perlu pembetulan" };
function statusChip(s) {
  const label = STATUS_TEXT[s] || "—";
  const cls = STATUS_TEXT[s] ? `st-${s}` : "st-draf";
  return `<span class="chip st ${cls}">${label}</span>`;
}

export function studentListPage(account, students, qstr) {
  const rows = students.length
    ? students
        .map(
          (s) => `<tr>
          <td><b>${esc(s.name)}</b></td>
          <td class="muted">${esc(branchLabel(s.branch))}</td>
          <td class="muted">${s.year || ""} · ${esc(s.semester || "")}</td>
          <td><a class="btn sm" href="/murid/${s.id}">Buka</a></td></tr>`
        )
        .join("")
    : `<tr><td colspan="4" class="muted" style="padding:16px">Tiada murid lagi. Import data murid dahulu (lihat folder <b>data-migration</b>).</td></tr>`;
  return `<div class="ph"><h1>Murid</h1><p class="sub">Pilih murid untuk membuka RPI, RPH EDU, RPH OT dan BBM.</p></div>
    <div class="card pad">
      <form method="get" action="/murid" style="display:flex;gap:9px;margin-bottom:14px">
        <input class="inp" name="q" value="${esc(qstr || "")}" placeholder="Cari nama murid…" style="flex:1">
        <button class="btn sec">Cari</button>
      </form>
      <div style="overflow-x:auto"><table>
        <thead><tr><th>Nama</th><th>Cawangan</th><th>Tahun · Semester</th><th>Tindakan</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
    </div>`;
}

export function studentProfilePage(account, s, groups, periods) {
  const per = (r) => `${r.year || ""} ${r.semester === "jul-dis" ? "Jul–Dis" : r.semester === "jan-jun" ? "Jan–Jun" : r.semester || ""}`.trim();
  const openLink = (kind, r) => {
    if (kind === "edu" || kind === "ot") return `<a class="btn sm" href="/rekod/${kind}/${r.id}">Lihat</a>`;
    if (kind === "rpi") return `<a class="btn sm" href="/rpi/${r.id}">Lihat</a>`;
    if (kind === "bbm")
      return `<a class="btn sm sec" href="/bbm/${r.id}">Buka</a>${r.file_name ? ` <a class="btn sm" href="/bbm/${r.id}/file" target="_blank" rel="noopener">Lihat</a>` : ""}`;
    return '<span class="muted">—</span>';
  };
  const section = (kind, label) => {
    const arr = groups[kind] || [];
    const body = arr.length
      ? `<div style="overflow-x:auto"><table><thead><tr><th>Tajuk</th><th>Tempoh</th><th>Status</th><th>Dikemas kini</th><th>Tindakan</th></tr></thead><tbody>${arr
          .map(
            (r) => `<tr><td><b>${esc(r.title || (kind === "rpi" ? "RPI Bersama" : label))}</b>${kind === "bbm" && r.file_name ? `<br><small class="muted">${esc(r.file_name)}</small>` : ""}</td>
              <td class="muted" style="white-space:nowrap">${esc(per(r))}</td>
              <td>${statusChip(r.status)}</td>
              <td class="muted">${r.updated_at ? new Date(r.updated_at).toLocaleDateString("ms-MY") : ""}</td>
              <td style="white-space:nowrap">${openLink(kind, r)}</td></tr>`
          )
          .join("")}</tbody></table></div>`
      : `<p class="muted" style="margin:0">Belum ada rekod untuk murid ini.</p>`;
    let action = "";
    if (kind === "edu" || kind === "ot" || kind === "bbm")
      action = `<form method="post" action="/murid/${s.id}/new/${kind}"><button class="btn sec sm">＋ ${esc(label)} baharu</button></form>`;
    else if (kind === "rpi")
      action = `<form method="post" action="/murid/${s.id}/rpi"><button class="btn sec sm">Cipta / Buka RPI</button></form>`;
    return `<div class="card pad" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px">
        <h3 style="font-size:1rem;margin:0">${label} <span class="muted" style="font-weight:600">(${arr.length})</span></h3>${action}
      </div>${body}</div>`;
  };
  const periodText = periods && periods.length ? periods.join(" · ") : `${s.year || ""} ${semL(s.semester)}`.trim();
  return `<div class="ph" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px">
      <div><div class="muted" style="font-size:.7rem;font-weight:800;letter-spacing:.06em">RPI · RPH EDU · RPH OT · BBM</div>
      <h1>${esc(s.name)}</h1><p class="sub">${esc(branchLabel(s.branch))} · ${esc(periodText)}</p></div>
      <a class="btn sec" href="/murid">‹ Senarai murid</a></div>
    ${section("rpi", "RPI")}${section("edu", "RPH EDU")}${section("ot", "RPH OT")}${section("bbm", "BBM")}`;
}
function semL(s) { return s === "jul-dis" ? "Jul–Dis" : s === "jan-jun" ? "Jan–Jun" : s || ""; }

const KIND_LABEL = { edu: "RPH EDU", ot: "RPH OT", rpi: "RPI", bbm: "BBM" };
const CONFIRM_DELETE = "Adakah anda pasti mahu memadam rekod ini? Tindakan ini tidak boleh dibatalkan.";
export function deleteButton(url, label = "🗑 Padam") {
  return `<form method="post" action="${url}" onsubmit="return confirm('${CONFIRM_DELETE}')" style="margin:0;display:inline"><button class="btn red" type="submit">${label}</button></form>`;
}
export function recordViewPage(account, student, meta, bodyHtml, canEdit) {
  const kindLabel = KIND_LABEL[meta.kind] || "RPH";
  const editUrl = meta.editUrl || `/rekod/${meta.kind}/${meta.id}/edit`;
  return `<div class="ph" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px">
      <div><div class="muted" style="font-size:.7rem;font-weight:800;letter-spacing:.06em">${kindLabel} · Pratonton / PDF</div>
      <h1>${esc(meta.title || kindLabel)}</h1>
      <p class="sub">${esc(student.name)} · ${meta.teacherName ? "Pendidik: " + esc(meta.teacherName) + " · " : ""}${statusChip(meta.status)}</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${canEdit ? `<a class="btn" href="${editUrl}">✎ Isi Borang</a>` : ""}
      <button class="btn sec" type="button" onclick="window.print()">🖨 Cetak / PDF</button>
      ${canEdit && meta.deleteUrl ? deleteButton(meta.deleteUrl) : ""}
      <a class="btn sec" href="/murid/${student.id}">‹ Profil murid</a></div></div>
    ${meta.reviewNote ? `<div class="alert ok" style="max-width:850px;margin:0 auto 14px"><b>Catatan semakan:</b> ${esc(meta.reviewNote)}</div>` : ""}
    ${bodyHtml}`;
}

// The Isi Borang editor. opts: { edit:{html,order}, readHtml, locked, canSubmit, canRecall, urls:{save,submit,recall,view,profile} }
export function recordEditPage(account, student, meta, opts) {
  const kindLabel = KIND_LABEL[meta.kind] || "RPH";
  const u = opts.urls;
  const header = `<div class="ph" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px">
      <div><div class="muted" style="font-size:.7rem;font-weight:800;letter-spacing:.06em">${kindLabel} · Isi Borang</div>
      <h1>${esc(meta.title || kindLabel)}</h1>
      <p class="sub">${esc(student.name)} · ${statusChip(meta.status)}</p></div>
      <a class="btn sec" href="${u.profile}">‹ Profil murid</a></div>
    ${meta.reviewNote ? `<div class="alert ok" style="margin-bottom:12px"><b>Catatan semakan:</b> ${esc(meta.reviewNote)}</div>` : ""}`;

  if (opts.locked) {
    return `${header}
      <div class="lock">🔒 Rekod ini telah <b>dihantar</b> dan sedang menunggu / dalam semakan, jadi ia dikunci daripada suntingan.
        ${opts.canRecall ? ` Untuk menyunting semula, tarik balik ke draf dahulu.` : ""}</div>
      <div class="etoolbar"><span class="sp"></span>
        <a class="btn sec sm" href="${u.view}">Pratonton / PDF</a>
        ${opts.canRecall ? `<form method="post" action="${u.recall}" onsubmit="return confirm('Tarik balik ke draf untuk disunting?')"><button class="btn sm">↩ Tarik balik ke draf</button></form>` : ""}
      </div>
      ${opts.readHtml}`;
  }

  const chips = (opts.edit.order || []).map((p, i) => `<button type="button" class="pagechip${i === 0 ? " on" : ""}">${esc(p)}</button>`).join("");
  const submitBtn = opts.canSubmit ? `<button type="button" class="btn sm" id="submitBtn">📤 Hantar untuk Semakan</button>` : "";
  const recallBtn = opts.canRecall ? `<button type="button" class="btn sec sm" id="recallBtn">↩ Tarik balik</button>` : "";

  return `${header}
    <div class="etoolbar">
      <span class="savestate" id="ss">Sunting bebas — simpan automatik dihidupkan</span>
      <span class="chip st st-hantar" id="cc" title="Ruangan yang telah berisi" style="white-space:nowrap">0 / 0 ruangan berisi</span>
      <span class="sp"></span>
      <a class="btn sec sm" href="${u.view}" target="_blank" rel="noopener">Pratonton / PDF ↗</a>
      <button type="button" class="btn sm" id="saveBtn">💾 Simpan</button>
      ${recallBtn}${submitBtn}
    </div>
    <form id="ef" method="post" action="${u.save}">
      <input type="hidden" name="mode" value="manual">
      <div class="card pad" style="margin-bottom:12px"><div class="efield"><label>Tajuk rekod</label>
        <input class="einp einp1" name="title" value="${esc(meta.title || "")}" placeholder="Cth: Tema Haiwan — Minggu 1"></div></div>
      <div class="pagenav">${chips}</div>
      <div class="card pad">${opts.edit.html}</div>
    </form>
    ${opts.canSubmit ? `<form id="submitForm" method="post" action="${u.submit}" hidden></form>` : ""}
    ${opts.canRecall ? `<form id="recallForm" method="post" action="${u.recall}" hidden></form>` : ""}
    <script>
    function nkGrow(el){if(!el||el.tagName!=='TEXTAREA')return;el.style.height='auto';el.style.height=(el.scrollHeight+2)+'px';}
    window.nkGrow=nkGrow;
    (function(){
      var pages=[].slice.call(document.querySelectorAll('.epage'));
      var chips=[].slice.call(document.querySelectorAll('.pagechip'));
      function grow(sec){sec&&sec.querySelectorAll('textarea.einp').forEach(nkGrow);}
      function show(i){pages.forEach(function(p,j){p.hidden=j!==i;});chips.forEach(function(c,j){c.classList.toggle('on',j===i);});grow(pages[i]);window.scrollTo({top:0,behavior:'smooth'});}
      chips.forEach(function(c,i){c.addEventListener('click',function(){show(i);});});
      grow(pages[0]);
      var ss=document.getElementById('ss'),form=document.getElementById('ef'),cc=document.getElementById('cc'),t,dirty=false;
      function setss(txt,cls){ss.textContent=txt;ss.className='savestate '+(cls||'');}
      function updateCount(){var fs=form.querySelectorAll('[name^="p"]'),n=0;fs.forEach(function(e){if((e.value||'').trim())n++;});if(cc){var en=false;try{en=localStorage.getItem('nk_lang')==='en';}catch(e){}cc.textContent=n+' / '+fs.length+(en?' fields filled':' ruangan berisi');}}
      updateCount();
      function save(manual){clearTimeout(t);setss('Menyimpan…','busy');
        var fd=new URLSearchParams(new FormData(form));fd.set('mode',manual?'manual':'auto');
        return fetch(form.action,{method:'POST',headers:{'Accept':'application/json'},body:fd}).then(function(r){return r.json();}).then(function(j){
          if(j&&j.ok){dirty=false;var d=new Date();setss('Disimpan ✓ '+d.toLocaleTimeString('ms-MY',{hour:'2-digit',minute:'2-digit'}),'ok');}
          else setss('Gagal menyimpan','err');
        }).catch(function(){setss('Luar talian — perubahan belum disimpan','err');});}
      form.addEventListener('input',function(){dirty=true;updateCount();setss('Perubahan belum disimpan…','busy');clearTimeout(t);t=setTimeout(function(){save(false);},1400);});
      document.getElementById('saveBtn').addEventListener('click',function(){save(true);});
      var sb=document.getElementById('submitBtn');
      if(sb)sb.addEventListener('click',function(){if(!confirm('Hantar untuk semakan? Rekod akan dikunci sehingga disemak.'))return;save(true).then(function(){document.getElementById('submitForm').submit();});});
      var rb=document.getElementById('recallBtn');
      if(rb)rb.addEventListener('click',function(){if(confirm('Tarik balik ke draf?'))document.getElementById('recallForm').submit();});
      window.addEventListener('beforeunload',function(e){if(dirty){e.preventDefault();e.returnValue='';}});
    })();
    </script>`;
}

// ---- module list (RPH EDU / RPH OT / RPI) --------------------------------
function statusFilterSelect(sel) {
  const o = (v, l) => `<option value="${v}" ${(sel || "") === v ? "selected" : ""}>${l}</option>`;
  return `<select name="status">${o("", "Semua status")}${o("draf", "Draf")}${o("hantar", "Dihantar")}${o("semak", "Disemak")}${o("betul", "Perlu pembetulan")}</select>`;
}
export function moduleListPage(account, cfg, rows, f) {
  const rowsHtml = rows.length
    ? rows
        .map(
          (r) => `<tr>
        <td><b>${esc(r.student || "")}</b><div class="sub2">${esc(branchLabel(r.branch))}</div></td>
        <td>${esc(r.title || cfg.label)}</td>
        <td class="muted">${esc(r.educator || "—")}</td>
        <td>${statusChip(r.status)}</td>
        <td class="muted">${r.updated_at ? new Date(r.updated_at).toLocaleDateString("ms-MY") : ""}</td>
        <td><a class="btn sm" href="${cfg.openBase}/${r.id}">Lihat</a></td></tr>`
        )
        .join("")
    : `<tr><td colspan="6" class="muted" style="padding:16px">Belum ada rekod.</td></tr>`;
  return `<div class="ph" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px">
      <div><h1>${esc(cfg.title)}</h1><p class="sub">${esc(cfg.subtitle || "")}</p></div>${cfg.topAction || ""}</div>
    <div class="card pad">
      <form class="filterbar" method="get" action="${cfg.path}">
        <input class="inp" name="q" value="${esc(f.q || "")}" placeholder="Cari nama murid / tajuk…">
        ${statusFilterSelect(f.status)}
        <select name="branch">${branchOptions(f.branch || "")}</select>
        <button class="btn sec">Tapis</button>
      </form>
      <div style="overflow-x:auto" class="mlist"><table>
        <thead><tr><th>Murid</th><th>Tajuk</th><th>Pendidik</th><th>Status</th><th>Dikemas kini</th><th>Tindakan</th></tr></thead>
        <tbody>${rowsHtml}</tbody></table></div>
      <p class="muted" style="margin-top:10px">Jumlah: ${rows.length}</p>
    </div>`;
}

// ---- review inbox + review page ------------------------------------------
export function reviewInboxPage(account, rows) {
  const body = rows.length
    ? rows
        .map(
          (r) => `<tr>
        <td><span class="chip" style="background:#e4f0fa;color:#1f6fb0">${esc(r.modul)}</span></td>
        <td><b>${esc(r.student || "")}</b></td>
        <td>${esc(r.title || "")}</td>
        <td class="muted">${esc(r.educator || "—")}</td>
        <td class="muted">${r.updated_at ? new Date(r.updated_at).toLocaleDateString("ms-MY") : ""}</td>
        <td><a class="btn sm" href="${r.reviewUrl}">Semak</a></td></tr>`
        )
        .join("")
    : `<tr><td colspan="6" class="muted" style="padding:16px">Tiada penghantaran menunggu semakan.</td></tr>`;
  return `<div class="ph"><h1>Peti Semakan</h1><p class="sub">Penghantaran Pendidik yang menunggu semakan anda.</p></div>
    <div class="card pad"><div style="overflow-x:auto"><table>
      <thead><tr><th>Modul</th><th>Murid</th><th>Tajuk</th><th>Pendidik</th><th>Dihantar</th><th>Tindakan</th></tr></thead>
      <tbody>${body}</tbody></table></div></div>`;
}
export function reviewPage(account, student, meta, readHtml, order, remarks, urls) {
  const pageBoxes = (order || [])
    .map((p) => `<div class="efield"><label>Catatan — Muka surat ${esc(p)}</label><textarea class="einp" name="cat_${esc(p)}" rows="2">${esc(remarks["p" + p] || "")}</textarea></div>`)
    .join("");
  const kindLabel = KIND_LABEL[meta.kind] || "RPH";
  return `<div class="ph" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px">
      <div><div class="muted" style="font-size:.7rem;font-weight:800;letter-spacing:.06em">${kindLabel} · Semakan</div>
      <h1>${esc(meta.title || kindLabel)}</h1>
      <p class="sub">${esc(student.name)} · ${meta.teacherName ? "Pendidik: " + esc(meta.teacherName) + " · " : ""}${statusChip(meta.status)}</p></div>
      <a class="btn sec" href="/semakan">‹ Peti Semakan</a></div>
    <div class="grid-review">
      <div>
        <div class="etoolbar"><span class="savestate">Pratonton rekod</span><span class="sp"></span>
          <a class="btn sec sm" href="${urls.view}" target="_blank" rel="noopener">Buka Pratonton ↗</a>
          <a class="btn sec sm" href="${urls.edit}">Buka Borang (sunting)</a></div>
        ${readHtml}
      </div>
      <form method="post" action="${urls.decide}" class="card pad reviewpanel">
        <h3>Keputusan Semakan</h3>
        <div class="efield"><label>Catatan untuk Pendidik</label><textarea class="einp" name="note" rows="4" placeholder="Komen keseluruhan…">${esc(remarks.overall || "")}</textarea></div>
        <details><summary>Catatan setiap muka surat (pilihan)</summary><div style="margin-top:8px">${pageBoxes}</div></details>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          <button class="btn" name="decision" value="semak">✔ Luluskan (Disemak)</button>
          <button class="btn sec" name="decision" value="betul">↩ Minta Pembetulan</button>
        </div>
        <p class="muted" style="margin-top:10px">Pendidik akan menerima notifikasi dan catatan anda.</p>
      </form>
    </div>`;
}

// ---- BBM detail (metadata + file upload/download) ------------------------
export function bbmDetailPage(account, student, b, flash) {
  const fmt = (n) => (!n ? "" : n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(0) + " KB" : (n / 1048576).toFixed(1) + " MB");
  const hasFile = !!b.file_key;
  const canSubmit = b.status === "draf" || b.status === "betul";
  return `<div class="ph" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px">
      <div><div class="muted" style="font-size:.7rem;font-weight:800;letter-spacing:.06em">BBM · Bahan Bantu Mengajar</div>
      <h1>${esc(b.title || "BBM")}</h1><p class="sub">${esc(student.name)} · ${statusChip(b.status)}</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${canSubmit ? `<form method="post" action="/bbm/${b.id}/submit" style="margin:0" onsubmit="return confirm('Hantar BBM ini untuk semakan?')"><button class="btn">📤 Hantar untuk Semakan</button></form>` : ""}
        ${deleteButton(`/bbm/${b.id}/delete`)}
        <a class="btn sec" href="/murid/${student.id}">‹ Profil murid</a>
      </div></div>
    ${flash ? `<div class="alert ${flash.startsWith("Gagal") ? "err" : "ok"}">${esc(flash)}</div>` : ""}
    ${b.reviewNote ? `<div class="alert ok" style="max-width:640px"><b>Catatan semakan:</b> ${esc(b.reviewNote)}</div>` : ""}
    <div class="card pad" style="max-width:640px;margin-bottom:14px">
      <h3 style="font-size:1rem;margin-bottom:10px">Butiran</h3>
      <form method="post" action="/bbm/${b.id}">
        <div class="field"><label>Tajuk</label><input class="inp" name="title" value="${esc(b.title || "")}" placeholder="Cth: Kad Imbasan Haiwan"></div>
        <div class="two">
          <div class="field"><label>Tarikh akhir (pilihan)</label><input class="inp" type="date" name="due_date" value="${esc(b.due_date || "")}"></div>
          <div class="field"><label>Status</label><div style="padding-top:6px">${statusChip(b.status)}</div></div>
        </div>
        <div class="field"><label>Catatan</label><textarea class="inp" name="note" rows="2" placeholder="Nota ringkas tentang bahan ini…">${esc(b.note || "")}</textarea></div>
        <button class="btn">Simpan Butiran</button>
      </form>
    </div>
    ${hasFile
      ? `<div class="card pad" style="max-width:860px;margin-bottom:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
            <h3 style="font-size:1rem;margin:0">Pratonton Fail</h3>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <span class="fmeta">📎 ${esc(b.file_name || "fail")} ${b.file_size ? "· " + fmt(b.file_size) : ""}</span>
              <a class="btn sec sm" href="/bbm/${b.id}/file" target="_blank" rel="noopener">Buka tab baharu ↗</a>
              <a class="btn sm" href="/bbm/${b.id}/file?dl=1">Muat turun</a>
            </div>
          </div>
          ${(b.file_name || "").toLowerCase().endsWith(".pdf")
            ? `<iframe src="/bbm/${b.id}/file" title="Pratonton PDF" style="width:100%;height:74vh;border:1px solid var(--line);border-radius:10px;background:#fff"></iframe>`
            : `<p class="muted">Pratonton dalam pelayar tidak tersedia untuk jenis fail ini. Klik "Buka tab baharu" atau "Muat turun".</p>`}
        </div>`
      : ""}
    <div class="card pad" style="max-width:640px;margin-bottom:14px">
      <h3 style="font-size:1rem;margin-bottom:10px">Fail</h3>
      ${hasFile ? "" : `<p class="muted">Belum ada fail dimuat naik. Muat naik PDF, DOCX atau imej di bawah.</p>`}
      <form method="post" action="/bbm/${b.id}/upload" enctype="multipart/form-data" class="fbox"${hasFile ? "" : ' style="margin-top:0"'}>
        <input type="file" name="file" required>
        <div style="margin-top:10px"><button class="btn sec">${hasFile ? "Ganti Fail" : "Muat Naik Fail"}</button></div>
      </form>
    </div>`;
}
// Read-only BBM summary shown to the reviewer (BBM has no form pages).
export function bbmReviewBody(b) {
  const fmt = (n) => (!n ? "" : n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(0) + " KB" : (n / 1048576).toFixed(1) + " MB");
  const row = (k, v) => `<div class="rfield"><div class="rk">${esc(k)}</div><div class="rc">:</div><div class="rv">${String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])).replace(/\n/g, "<br>")}</div></div>`;
  return `<div class="rdoc"><section class="rpage"><div class="rsec blue">BAHAN BANTU MENGAJAR</div>
    ${row("Tajuk", b.title || "")}${b.due_date ? row("Tarikh akhir", b.due_date) : ""}${b.note ? row("Catatan", b.note) : ""}
    <div style="margin-top:12px">${b.file_key ? `<span class="fmeta">📎 ${esc(b.file_name || "fail")} ${b.file_size ? "· " + fmt(b.file_size) : ""}</span> <a class="btn sm" href="/bbm/${b.id}/file" target="_blank" rel="noopener">Muat turun</a>` : '<span class="muted">Tiada fail dimuat naik.</span>'}</div>
  </section></div>`;
}

// ---- BBM bulk upload ------------------------------------------------------
export function bbmBulkPage(account, flash, result) {
  let resultHtml = "";
  if (result) {
    resultHtml = `<div class="card pad" style="margin-bottom:14px;max-width:720px">
      <h3 style="font-size:1rem;margin-bottom:8px">Keputusan Muat Naik</h3>
      <p><b>${result.uploaded}</b> fail dipadankan &amp; dimuat naik ke storan.${result.unmatched.length ? ` <b>${result.unmatched.length}</b> fail tidak dipadankan.` : ""}</p>
      ${typeof result.missing === "number" ? `<p class="muted" style="margin-top:4px">${result.missing === 0 ? "Semua rekod BBM kini mempunyai fail. ✓" : `Masih <b>${result.missing}</b> daripada ${result.total || "?"} rekod BBM tiada fail.`}</p>` : ""}
      ${result.unmatched.length ? `<p class="muted" style="margin-top:8px">Tidak dipadankan (nama fail ini tiada padanan dalam rekod BBM). Padanan mengabaikan huruf besar/kecil, ruang &amp; tanda baca — tetapi jika nama jauh berbeza, namakan semula fail supaya sepadan dengan senarai yang dijangka, atau buka setiap BBM dan muat naik failnya terus:</p><ul class="muted" style="margin:6px 0 0;padding-left:18px">${result.unmatched.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
    </div>`;
  }
  return `<div class="ph" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px">
      <div><h1>Muat Naik BBM Pukal</h1><p class="sub">Muat naik banyak fail sekali gus — sistem memadankan ikut nama fail.</p></div>
      <a class="btn sec" href="/bbm">‹ Senarai BBM</a></div>
    ${flash ? `<div class="alert ${flash.startsWith("Gagal") ? "err" : "ok"}">${esc(flash)}</div>` : ""}
    ${resultHtml}
    <div class="card pad" style="max-width:720px">
      <div class="hint" style="margin-bottom:14px">ℹ Pilih semua fail BBM sekali gus. Setiap fail akan dipadankan dengan rekod BBM mengikut <b>nama fail yang sama</b>. Jika failnya banyak/besar, muat naik secara berkumpulan (cth: 20–30 fail setiap kali).</div>
      <form method="post" action="/bbm-bulk" enctype="multipart/form-data">
        <label class="fbox" style="display:block;cursor:pointer">⬆ Pilih fail BBM (boleh pilih banyak sekali gus)
          <input type="file" name="files" multiple required style="display:block;margin:10px auto 0"></label>
        <div style="margin-top:12px"><button class="btn">Muat Naik Semua</button></div>
      </form>
    </div>`;
}

// ---- Import / Backup ------------------------------------------------------
export function importPage(account, counts, flash) {
  const datasets = [
    ["students", "Murid", counts.students, "students"],
    ["accounts", "Akaun", counts.accounts, "accounts"],
    ["rpi", "RPI", counts.rpi, "rpi"],
    ["rph", "RPH EDU + RPH OT", (counts.edu || 0) + (counts.ot || 0), "rph"],
    ["bbm", "BBM", counts.bbm, "bbm"],
  ];
  const rows = datasets
    .map(
      (d) => `<tr>
      <td><b>${esc(d[1])}</b></td>
      <td class="tnum"><b>${d[2]}</b> rekod</td>
      <td class="hide-sm muted"><code>${esc(d[3])}</code></td>
      <td><form method="post" action="/import/${d[0]}" enctype="multipart/form-data" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <input type="file" name="file" accept="application/json,.json" required style="max-width:200px">
        <button class="btn sm">Import set ini</button></form></td></tr>`
    )
    .join("");
  return `<div class="ph"><h1>Import Data</h1><p class="sub">Import setiap set data, atau import semua sekali gus.</p></div>
    ${flash ? `<div class="alert ${flash.startsWith("Gagal") ? "err" : "ok"}">${esc(flash)}</div>` : ""}
    <div class="hint" style="margin-bottom:16px">ℹ Gunakan fail JSON yang dieksport dari sistem ini (Backup & Export Semua). Rekod dengan ID sama akan dikemas kini — tiada data dipadam.</div>
    <div class="card" style="margin-bottom:16px"><div style="overflow-x:auto"><table>
      <thead><tr><th>Set Data</th><th>Dalam sistem</th><th class="hide-sm">Jadual</th><th>Import set ini</th></tr></thead>
      <tbody>${rows}</tbody></table></div></div>
    <div class="card pad" style="max-width:640px">
      <h3 style="font-size:1rem;margin-bottom:8px">Import Semua (satu fail sandaran)</h3>
      <p class="muted" style="margin-bottom:10px">Muat naik satu fail sandaran penuh (JSON) yang mengandungi semua set data sekali gus.</p>
      <form method="post" action="/import" enctype="multipart/form-data" class="fbox">
        <input type="file" name="file" accept="application/json,.json" required>
        <div style="margin-top:10px"><button class="btn">⬆ Import Semua</button></div>
      </form>
    </div>`;
}
export function backupPage(account, counts) {
  const row = (l, n) => `<tr><td>${l}</td><td style="text-align:right"><b>${n}</b></td></tr>`;
  return `<div class="ph"><h1>Backup & Export Semua</h1><p class="sub">Muat turun semua data untuk simpanan atau pindah sistem. Export sahaja — tiada apa-apa dipadam.</p></div>
    <div class="card pad" style="max-width:640px;margin-bottom:14px">
      <h3 style="font-size:1rem;margin-bottom:8px">Export Semua Data</h3>
      <p class="muted" style="margin-bottom:12px">Satu fail JSON mengandungi semua murid, akaun, RPI, RPH EDU/OT, BBM, catatan dan notifikasi. Simpan di tempat selamat.</p>
      <a class="btn" href="/backup/export.json">⬇ Muat turun semua data (JSON)</a>
    </div>
    <div class="card pad" style="max-width:420px">
      <h3 style="font-size:1rem;margin-bottom:10px">Kandungan</h3>
      <table><tbody>
        ${row("Murid", counts.students)}${row("Akaun", counts.accounts)}${row("RPH EDU", counts.edu)}${row("RPH OT", counts.ot)}${row("RPI", counts.rpi)}${row("BBM", counts.bbm)}
      </tbody></table>
    </div>`;
}

export function dbSetupPage() {
  return `<div class="loginwrap"><div class="card logincard" style="max-width:540px"><div class="bar"></div><div class="pad">
    <h1 style="font-size:1.2rem">Database belum disediakan</h1>
    <p class="muted" style="margin:7px 0 12px">Jadual pangkalan data belum dicipta pada pangkalan data <b>remote</b> (production). Dalam terminal (di dalam folder projek), jalankan:</p>
    <pre style="background:#0d151e;color:#e8eef5;padding:12px;border-radius:8px;overflow:auto;margin:0">npm run db:migrate:remote</pre>
    <p class="muted" style="margin-top:10px">Taip <b>y</b> apabila diminta, kemudian muat semula halaman ini.</p>
  </div></div></div>`;
}
export function errorPage(msg) {
  return `<div class="loginwrap"><div class="card logincard" style="max-width:600px"><div class="bar"></div><div class="pad">
    <h1 style="font-size:1.2rem">Ralat Pelayan</h1>
    <p class="muted" style="margin:7px 0 10px">Butiran ralat (untuk penyelesaian masalah — salin dan hantar kepada saya):</p>
    <pre style="background:#0d151e;color:#ffd4d4;padding:12px;border-radius:8px;overflow:auto;white-space:pre-wrap;margin:0">${esc(msg)}</pre>
  </div></div></div>`;
}

export function placeholderPage(title, note) {
  return `<div class="ph"><h1>${esc(title)}</h1><p class="sub">${esc(note || "")}</p></div>
    <div class="card pad"><p class="muted">Skrin ini akan dibina pada peringkat berikutnya. Reka bentuk telah diluluskan dalam prototaip.</p></div>`;
}

function timeAgo(ms) {
  const s = Math.floor((Date.now() - ms) / 1000);
  if (s < 60) return "baru sahaja";
  const m = Math.floor(s / 60);
  if (m < 60) return m + " minit lalu";
  const h = Math.floor(m / 60);
  if (h < 24) return h + " jam lalu";
  const d = Math.floor(h / 24);
  return d + " hari lalu";
}

export function notificationsPage(account, items, unread) {
  const list = items.length
    ? items
        .map(
          (n) => `<a class="notif ${n.read ? "read" : "unread"}" href="/notifications/${n.id}/open">
        <span class="ndot"></span>
        <span style="min-width:0">
          <span class="nt">${esc(n.title)}</span>
          ${n.body ? `<span class="nb">${esc(n.body)}</span>` : ""}
          <span class="nm">${timeAgo(n.created_at)}</span>
        </span></a>`
        )
        .join("")
    : `<div class="pad"><p class="muted">Tiada notifikasi lagi. Kemas kini terbaharu di dalam sistem akan dipaparkan di sini.</p></div>`;
  return `<div class="ph" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px">
      <div><h1>Notifikasi</h1><p class="sub">${unread > 0 ? unread + " belum dibaca" : "Semua telah dibaca"}</p></div>
      ${items.length ? `<form method="post" action="/notifications/read-all"><button class="btn sec sm">Tandai semua dibaca</button></form>` : ""}
    </div>
    <div class="card" style="overflow:hidden">${list}</div>`;
}
