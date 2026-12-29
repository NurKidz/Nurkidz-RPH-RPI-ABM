// ===========================================================================
// index.js — Portal Nur Kidz Worker (Cloudflare Workers + Hono + D1 + R2)
// Stage 2: first-run setup, login/logout, sessions, roles, user management.
// ===========================================================================
import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import * as auth from "./auth.js";
import * as V from "./views.js";
import { renderRecord, renderEditable, applyEdits, deriveTitle } from "./rph.js";
import { blankEdu, blankOt, blankRpi } from "./templates.js";

function isSupervisor(role) {
  return role === "admin" || role === "pengetua" || role === "penolong";
}
function semLabel(s) {
  if (s === "jul-dis") return "Jul–Dis";
  if (s === "jan-jun") return "Jan–Jun";
  return s || "";
}

const app = new Hono();

// ---- helpers --------------------------------------------------------------
function page(c, title, active, body, status = 200) {
  return c.html(V.layout({ title, account: c.get("account"), active, body, unread: c.get("unread") || 0 }), status);
}
function bare(c, title, body, status = 200) {
  return c.html(V.layout({ title, account: null, active: null, body }), status);
}
async function countAccounts(db) {
  const r = await db.prepare("SELECT COUNT(*) AS n FROM accounts").first();
  return r ? r.n : 0;
}
async function activeAdminCount(db) {
  const r = await db.prepare("SELECT COUNT(*) AS n FROM accounts WHERE role='admin' AND active=1").first();
  return r ? r.n : 0;
}
async function userIdTaken(db, userId, exceptId) {
  const r = await db.prepare("SELECT id FROM accounts WHERE user_id=? AND id<>?").bind(userId, exceptId || "").first();
  return !!r;
}
// ---- notifications --------------------------------------------------------
async function notify(db, accountId, type, title, body, link) {
  if (!accountId) return;
  try {
    await db
      .prepare("INSERT INTO notifications (id, account_id, type, title, body, link, read, created_at) VALUES (?,?,?,?,?,?,0,?)")
      .bind(auth.newId(), accountId, type || null, title, body || null, link || null, Date.now())
      .run();
  } catch {}
}
async function notifyRoles(db, roles, type, title, body, link) {
  try {
    const ph = roles.map(() => "?").join(",");
    const rows = (await db.prepare(`SELECT id FROM accounts WHERE active=1 AND role IN (${ph})`).bind(...roles).all()).results || [];
    for (const r of rows) await notify(db, r.id, type, title, body, link);
  } catch {}
}
async function unreadCount(db, accountId) {
  try {
    const r = await db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE account_id=? AND read=0").bind(accountId).first();
    return r ? r.n : 0;
  } catch {
    return 0;
  }
}
function secureCookie(c) {
  try {
    return new URL(c.req.url).protocol === "https:";
  } catch {
    return true;
  }
}
async function audit(db, accountId, action, detail) {
  try {
    await db
      .prepare("INSERT INTO audit_log (id, account_id, action, detail, created_at) VALUES (?,?,?,?,?)")
      .bind(auth.newId(), accountId || null, action, detail || null, Date.now())
      .run();
  } catch {}
}
async function snapshot(db, recordType, recordId, data, account) {
  try {
    await db
      .prepare("INSERT INTO versions (id, record_type, record_id, snapshot, author_id, author_name, created_at) VALUES (?,?,?,?,?,?,?)")
      .bind(auth.newId(), recordType, recordId, typeof data === "string" ? data : JSON.stringify(data), account ? account.id : null, account ? account.name : null, Date.now())
      .run();
  } catch {}
}

// ---- attach the logged-in account to every request -----------------------
app.use("*", async (c, next) => {
  const token = getCookie(c, "nk_session");
  c.set("token", token || null);
  const account = await auth.getSessionAccount(c.env.DB, token);
  c.set("account", account);
  c.set("unread", account ? await unreadCount(c.env.DB, account.id) : 0);
  await next();
});

// ---- guards ---------------------------------------------------------------
const requireAuth = async (c, next) => {
  if (!c.get("account")) return c.redirect("/login");
  await next();
};
const requireManage = async (c, next) => {
  const a = c.get("account");
  if (!a) return c.redirect("/login");
  if (!auth.canManageUsers(a.role)) return page(c, "Akses ditolak", null, V.placeholderPage("Akses ditolak", "Anda tiada kebenaran untuk halaman ini."), 403);
  await next();
};
const requireReview = async (c, next) => {
  const a = c.get("account");
  if (!a) return c.redirect("/login");
  if (!auth.canReview(a.role)) return page(c, "Akses ditolak", null, V.placeholderPage("Akses ditolak", "Halaman ini untuk penyelia sahaja."), 403);
  await next();
};

// ---- first-run setup ------------------------------------------------------
app.get("/setup", async (c) => {
  if ((await countAccounts(c.env.DB)) > 0) return c.redirect("/login");
  return bare(c, "Persediaan", V.setupPage());
});
app.post("/setup", async (c) => {
  if ((await countAccounts(c.env.DB)) > 0) return c.redirect("/login");
  const f = await c.req.parseBody();
  const name = (f.name || "").toString().trim();
  const userId = (f.user_id || "").toString().trim();
  const password = (f.password || "").toString();
  if (!name || !userId || password.length < 8)
    return bare(c, "Persediaan", V.setupPage({ error: "Sila isi semua ruang. Kata laluan minimum 8 aksara." }));
  const { hash, salt } = await auth.hashPassword(password);
  const now = Date.now();
  const id = auth.newId();
  await c.env.DB.prepare(
    "INSERT INTO accounts (id, user_id, name, role, branch, password_hash, password_salt, active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,1,?,?)"
  )
    .bind(id, userId, name, "admin", null, hash, salt, now, now)
    .run();
  await audit(c.env.DB, id, "setup_admin", userId);
  await notify(c.env.DB, id, "system", "Selamat datang ke Portal Nur Kidz", "Sistem sedia. Tambah pengguna di Pengguna & Peranan.", "/users");
  const { token, expires } = await auth.createSession(c.env.DB, id);
  setCookie(c, "nk_session", token, { httpOnly: true, secure: secureCookie(c), sameSite: "Lax", path: "/", expires: new Date(expires) });
  return c.redirect("/");
});

// ---- login / logout -------------------------------------------------------
app.get("/login", async (c) => {
  if ((await countAccounts(c.env.DB)) === 0) return c.redirect("/setup");
  if (c.get("account")) return c.redirect("/");
  return bare(c, "Log Masuk", V.loginPage());
});
app.post("/login", async (c) => {
  const f = await c.req.parseBody();
  const userId = (f.user_id || "").toString().trim();
  const password = (f.password || "").toString();
  const row = await c.env.DB.prepare("SELECT * FROM accounts WHERE user_id = ?").bind(userId).first();
  const ok = row && row.active === 1 && (await auth.verifyPassword(password, row.password_salt, row.password_hash));
  if (!ok) {
    await audit(c.env.DB, row ? row.id : null, "login_fail", userId);
    return bare(c, "Log Masuk", V.loginPage({ error: "ID Pengguna atau kata laluan salah." }), 401);
  }
  const { token, expires } = await auth.createSession(c.env.DB, row.id);
  setCookie(c, "nk_session", token, { httpOnly: true, secure: secureCookie(c), sameSite: "Lax", path: "/", expires: new Date(expires) });
  await audit(c.env.DB, row.id, "login_ok", userId);
  return c.redirect("/");
});
app.post("/logout", async (c) => {
  await auth.destroySession(c.env.DB, c.get("token"));
  deleteCookie(c, "nk_session", { path: "/" });
  return c.redirect("/login");
});

// ---- dashboard ------------------------------------------------------------
app.get("/", requireAuth, async (c) => {
  const db = c.env.DB;
  const one = async (sql) => {
    try {
      const r = await db.prepare(sql).first();
      return r ? r.n : 0;
    } catch {
      return 0;
    }
  };
  const counts = {
    students: await one("SELECT COUNT(DISTINCT name) AS n FROM students"),
    accounts: await one("SELECT COUNT(*) AS n FROM accounts"),
    edu: await one("SELECT COUNT(*) AS n FROM rph WHERE kind='edu' AND deleted_at IS NULL"),
    ot: await one("SELECT COUNT(*) AS n FROM rph WHERE kind='ot' AND deleted_at IS NULL"),
    rpi: await one("SELECT COUNT(*) AS n FROM rpi"),
    bbm: await one("SELECT COUNT(*) AS n FROM bbm WHERE deleted_at IS NULL"),
  };
  // review-pipeline counts (status across RPH + RPI + BBM) for the top tiles
  const oneB = async (sql, ...b) => { try { const r = await db.prepare(sql).bind(...b).first(); return r ? r.n : 0; } catch { return 0; } };
  for (const st of ["draf", "hantar", "semak", "betul"]) {
    counts[st] =
      (await oneB("SELECT COUNT(*) AS n FROM rph WHERE status=? AND deleted_at IS NULL", st)) +
      (await oneB("SELECT COUNT(*) AS n FROM rpi WHERE status=?", st)) +
      (await oneB("SELECT COUNT(*) AS n FROM bbm WHERE status=? AND deleted_at IS NULL", st));
  }
  let recent = [];
  try {
    recent = (await db.prepare("SELECT rph.title, rph.status, rph.updated_at, students.name FROM rph JOIN students ON students.id = rph.student_id WHERE rph.deleted_at IS NULL ORDER BY rph.updated_at DESC LIMIT 6").all()).results || [];
  } catch {}
  return page(c, "Papan Pemuka", "dash", V.dashboardPage(c.get("account"), counts, recent));
});

// ---- module placeholders (built in later stages) -------------------------
app.get("/murid", requireAuth, async (c) => {
  const q = (c.req.query("q") || "").trim();
  // one row per pupil (names repeat once per semester)
  let res;
  if (q) {
    res = await c.env.DB.prepare("SELECT id,name,branch,year,semester FROM students WHERE name LIKE ? GROUP BY name ORDER BY name LIMIT 300").bind("%" + q + "%").all();
  } else {
    res = await c.env.DB.prepare("SELECT id,name,branch,year,semester FROM students GROUP BY name ORDER BY name LIMIT 300").all();
  }
  return page(c, "Murid", "murid", V.studentListPage(c.get("account"), res.results || [], q));
});
app.get("/murid/:id", requireAuth, async (c) => {
  const id = c.req.param("id");
  const s = await c.env.DB.prepare("SELECT * FROM students WHERE id=?").bind(id).first();
  if (!s) return page(c, "Murid", "murid", V.placeholderPage("Murid tidak dijumpai", "Murid ini tiada dalam sistem."), 404);
  // a pupil appears once per semester; show their records across ALL semesters
  const idRows = (await c.env.DB.prepare("SELECT id, year, semester, branch FROM students WHERE name=?").bind(s.name).all()).results || [];
  const ids = idRows.map((r) => r.id);
  const ph = ids.map(() => "?").join(",");
  const get = async (sql) => (await c.env.DB.prepare(sql).bind(...ids).all()).results || [];
  const groups = {
    rpi: await get(`SELECT id,status,updated_at,year,semester FROM rpi WHERE student_id IN (${ph}) ORDER BY updated_at DESC`),
    edu: await get(`SELECT id,title,status,updated_at,year,semester FROM rph WHERE student_id IN (${ph}) AND kind='edu' AND deleted_at IS NULL ORDER BY updated_at DESC`),
    ot: await get(`SELECT id,title,status,updated_at,year,semester FROM rph WHERE student_id IN (${ph}) AND kind='ot' AND deleted_at IS NULL ORDER BY updated_at DESC`),
    bbm: await get(`SELECT bbm.id,bbm.title,bbm.status,bbm.updated_at,bbm.file_name,bbm.file_type,st.year,st.semester FROM bbm JOIN students st ON st.id=bbm.student_id WHERE bbm.student_id IN (${ph}) AND bbm.deleted_at IS NULL ORDER BY bbm.updated_at DESC`),
  };
  // distinct periods this pupil appears in (for the header)
  const periods = idRows
    .map((r) => `${r.year || ""} ${semLabel(r.semester)}`.trim())
    .filter((v, i, a) => v && a.indexOf(v) === i);
  return page(c, s.name, "murid", V.studentProfilePage(c.get("account"), s, groups, periods));
});
// ---- module list pages (RPH EDU / RPH OT) --------------------------------
async function rphList(c, kind) {
  const f = { q: (c.req.query("q") || "").trim(), status: c.req.query("status") || "", branch: c.req.query("branch") || "" };
  const where = ["rph.kind=?", "rph.deleted_at IS NULL"];
  const bind = [kind];
  if (f.status) { where.push("rph.status=?"); bind.push(f.status); }
  if (f.branch) { where.push("students.branch=?"); bind.push(f.branch); }
  if (f.q) { where.push("(students.name LIKE ? OR rph.title LIKE ?)"); bind.push("%" + f.q + "%", "%" + f.q + "%"); }
  const sql =
    "SELECT rph.id, rph.title, rph.status, rph.updated_at, students.name AS student, students.branch AS branch, accounts.name AS educator " +
    "FROM rph JOIN students ON students.id=rph.student_id LEFT JOIN accounts ON accounts.id=rph.educator_id WHERE " +
    where.join(" AND ") + " ORDER BY rph.updated_at DESC LIMIT 500";
  const rows = (await c.env.DB.prepare(sql).bind(...bind).all()).results || [];
  const cfg =
    kind === "ot"
      ? { kind, label: "RPH OT", title: "Senarai RPH OT", subtitle: "Semua rekod RPH Terapi Cara Kerja.", path: "/rph-ot", openBase: "/rekod/ot" }
      : { kind, label: "RPH EDU", title: "Senarai RPH EDU", subtitle: "Semua rekod RPH Pendidikan.", path: "/rph-edu", openBase: "/rekod/edu" };
  return page(c, cfg.title, kind, V.moduleListPage(c.get("account"), cfg, rows, f));
}
app.get("/rph-edu", requireAuth, (c) => rphList(c, "edu"));
app.get("/rph-ot", requireAuth, (c) => rphList(c, "ot"));

// ---- RPI list -------------------------------------------------------------
app.get("/rpi", requireAuth, async (c) => {
  const f = { q: (c.req.query("q") || "").trim(), status: c.req.query("status") || "", branch: c.req.query("branch") || "" };
  const where = ["1=1"];
  const bind = [];
  if (f.status) { where.push("rpi.status=?"); bind.push(f.status); }
  if (f.branch) { where.push("students.branch=?"); bind.push(f.branch); }
  if (f.q) { where.push("students.name LIKE ?"); bind.push("%" + f.q + "%"); }
  const sql =
    "SELECT rpi.id, rpi.status, rpi.updated_at, students.name AS student, students.branch AS branch, accounts.name AS educator " +
    "FROM rpi JOIN students ON students.id=rpi.student_id LEFT JOIN accounts ON accounts.id=rpi.updated_by WHERE " +
    where.join(" AND ") + " ORDER BY rpi.updated_at DESC LIMIT 500";
  const rows = (await c.env.DB.prepare(sql).bind(...bind).all()).results || [];
  rows.forEach((r) => (r.title = "RPI Bersama"));
  const cfg = { kind: "rpi", label: "RPI", title: "Senarai RPI", subtitle: "Rancangan Pendidikan Individu (dikongsi setiap murid).", path: "/rpi", openBase: "/rpi" };
  return page(c, "Senarai RPI", "rpi", V.moduleListPage(c.get("account"), cfg, rows, f));
});

// Open or create the shared RPI for a pupil, then edit.
app.post("/murid/:sid/rpi", requireAuth, async (c) => {
  const sid = c.req.param("sid");
  const s = await c.env.DB.prepare("SELECT * FROM students WHERE id=?").bind(sid).first();
  if (!s) return c.redirect("/murid");
  const acc = c.get("account");
  let existing = await c.env.DB.prepare("SELECT id FROM rpi WHERE student_id=?").bind(sid).first();
  if (!existing) {
    const data = JSON.stringify({ savedPages: blankRpi.savedPages, pages: JSON.parse(JSON.stringify(blankRpi.pages)), teacherName: acc.name, reviewNote: null });
    const id = auth.newId();
    const now = Date.now();
    await c.env.DB.prepare(
      "INSERT INTO rpi (id, student_id, year, semester, status, data, revision, updated_by, updated_at) VALUES (?,?,?,?, 'draf', ?, 0, ?, ?)"
    )
      .bind(id, sid, s.year || null, s.semester || null, data, acc.id, now)
      .run();
    await audit(c.env.DB, acc.id, "rpi_create", id);
    return c.redirect(`/rpi/${id}/edit`);
  }
  return c.redirect(`/rpi/${existing.id}/edit`);
});

// View a shared RPI (read / Pratonton)
app.get("/rpi/:id", requireAuth, async (c) => {
  const r = await c.env.DB.prepare("SELECT * FROM rpi WHERE id=?").bind(c.req.param("id")).first();
  if (!r) return page(c, "RPI", "rpi", V.placeholderPage("RPI tidak dijumpai", "Rekod ini tiada dalam sistem."), 404);
  const student = (await c.env.DB.prepare("SELECT id,name FROM students WHERE id=?").bind(r.student_id).first()) || { id: r.student_id, name: "(murid)" };
  let meta = { kind: "rpi", id: r.id, title: "RPI Bersama", status: r.status, teacherName: null, reviewNote: null, editUrl: `/rpi/${r.id}/edit`, deleteUrl: `/rpi/${r.id}/delete` };
  try { const d = JSON.parse(r.data || "{}"); meta.teacherName = d.teacherName || null; meta.reviewNote = d.reviewNote || null; } catch {}
  const body = renderRecord(r.data || "{}");
  return page(c, "RPI Bersama", "rpi", V.recordViewPage(c.get("account"), student, meta, body, true));
});

// RPI editor (shared — any logged-in educator can edit)
app.get("/rpi/:id/edit", requireAuth, async (c) => {
  const r = await c.env.DB.prepare("SELECT * FROM rpi WHERE id=?").bind(c.req.param("id")).first();
  if (!r) return page(c, "RPI", "rpi", V.placeholderPage("RPI tidak dijumpai", "Rekod ini tiada dalam sistem."), 404);
  const acc = c.get("account");
  const student = (await c.env.DB.prepare("SELECT id,name FROM students WHERE id=?").bind(r.student_id).first()) || { id: r.student_id, name: "(murid)" };
  let reviewNote = null;
  try { reviewNote = JSON.parse(r.data || "{}").reviewNote || null; } catch {}
  const meta = { kind: "rpi", id: r.id, title: "RPI Bersama", status: r.status, reviewNote };
  const urls = { save: `/rpi/${r.id}/save`, submit: `/rpi/${r.id}/submit`, recall: `/rpi/${r.id}/recall`, view: `/rpi/${r.id}`, profile: `/murid/${r.student_id}` };
  const locked = !isSupervisor(acc.role) && (r.status === "hantar" || r.status === "semak");
  const canSubmit = r.status === "draf" || r.status === "betul";
  const canRecall = r.status === "hantar";
  if (locked) return page(c, "RPI", "rpi", V.recordEditPage(acc, student, meta, { locked: true, canRecall, readHtml: renderRecord(r.data || "{}"), urls }));
  const edit = renderEditable(r.data || "{}");
  return page(c, "RPI", "rpi", V.recordEditPage(acc, student, meta, { edit, canSubmit, canRecall, urls }));
});
app.post("/rpi/:id/save", requireAuth, async (c) => {
  const r = await c.env.DB.prepare("SELECT * FROM rpi WHERE id=?").bind(c.req.param("id")).first();
  if (!r) return c.json({ ok: false, error: "not_found" }, 404);
  const acc = c.get("account");
  if (!isSupervisor(acc.role) && (r.status === "hantar" || r.status === "semak")) return c.json({ ok: false, error: "locked" }, 409);
  const f = await c.req.parseBody();
  const data = applyEdits(r.data || "{}", f);
  const dataStr = JSON.stringify(data);
  const rev = (r.revision || 0) + 1;
  await c.env.DB.prepare("UPDATE rpi SET data=?, revision=?, updated_by=?, updated_at=? WHERE id=?").bind(dataStr, rev, acc.id, Date.now(), r.id).run();
  if ((f.mode || "").toString() === "manual") { await snapshot(c.env.DB, "rpi", r.id, dataStr, acc); await audit(c.env.DB, acc.id, "rpi_save", r.id); }
  return c.json({ ok: true, revision: rev, savedAt: Date.now() });
});
app.post("/rpi/:id/submit", requireAuth, async (c) => {
  const r = await c.env.DB.prepare("SELECT * FROM rpi WHERE id=?").bind(c.req.param("id")).first();
  if (!r) return c.redirect("/rpi");
  const acc = c.get("account");
  if (r.status !== "draf" && r.status !== "betul") return c.redirect(`/rpi/${r.id}`);
  await c.env.DB.prepare("UPDATE rpi SET status='hantar', updated_at=? WHERE id=?").bind(Date.now(), r.id).run();
  await snapshot(c.env.DB, "rpi", r.id, r.data || "{}", acc);
  await audit(c.env.DB, acc.id, "rpi_submit", r.id);
  const student = await c.env.DB.prepare("SELECT name FROM students WHERE id=?").bind(r.student_id).first();
  await notifyRoles(c.env.DB, ["admin", "pengetua", "penolong"], "review", "RPI dihantar untuk semakan", `${acc.name} menghantar RPI untuk ${student ? student.name : "murid"}.`, `/rpi/${r.id}`);
  return c.redirect(`/rpi/${r.id}`);
});
app.post("/rpi/:id/recall", requireAuth, async (c) => {
  const r = await c.env.DB.prepare("SELECT * FROM rpi WHERE id=?").bind(c.req.param("id")).first();
  if (!r) return c.redirect("/rpi");
  if (r.status === "hantar") { await c.env.DB.prepare("UPDATE rpi SET status='draf', updated_at=? WHERE id=?").bind(Date.now(), r.id).run(); await audit(c.env.DB, c.get("account").id, "rpi_recall", r.id); }
  return c.redirect(`/rpi/${r.id}/edit`);
});

// View an RPH EDU / OT record (read-only Pratonton)
app.get("/rekod/:kind/:id", requireAuth, async (c) => {
  const kind = c.req.param("kind");
  if (kind !== "edu" && kind !== "ot") return c.redirect("/murid");
  const r = await c.env.DB.prepare("SELECT * FROM rph WHERE id=? AND kind=?").bind(c.req.param("id"), kind).first();
  if (!r) return page(c, "Rekod", "murid", V.placeholderPage("Rekod tidak dijumpai", "Rekod ini tiada dalam sistem."), 404);
  const student = (await c.env.DB.prepare("SELECT id,name FROM students WHERE id=?").bind(r.student_id).first()) || { id: r.student_id, name: "(murid)" };
  let meta = { kind, id: r.id, title: r.title, status: r.status, teacherName: null, reviewNote: null, deleteUrl: `/rekod/${kind}/${r.id}/delete` };
  try {
    const d = JSON.parse(r.data || "{}");
    meta.teacherName = d.teacherName || null;
    meta.reviewNote = d.reviewNote || null;
  } catch {}
  const body = renderRecord(r.data || "{}");
  const acc = c.get("account");
  const canEdit = acc && (isSupervisor(acc.role) || r.educator_id === acc.id);
  return page(c, r.title || "Rekod", "murid", V.recordViewPage(acc, student, meta, body, canEdit));
});

// ---- create a new RPH EDU / OT / BBM record for a pupil ------------------
app.post("/murid/:sid/new/:kind", requireAuth, async (c) => {
  const kind = c.req.param("kind");
  const sid = c.req.param("sid");
  const s = await c.env.DB.prepare("SELECT * FROM students WHERE id=?").bind(sid).first();
  if (!s) return c.redirect("/murid");
  const acc = c.get("account");
  const id = auth.newId();
  const now = Date.now();
  if (kind === "bbm") {
    await c.env.DB.prepare(
      "INSERT INTO bbm (id, student_id, educator_id, title, status, updated_at) VALUES (?,?,?,?, 'draf', ?)"
    )
      .bind(id, sid, acc.id, "BBM baharu", now)
      .run();
    await audit(c.env.DB, acc.id, "bbm_create", id);
    return c.redirect(`/bbm/${id}`);
  }
  if (kind !== "edu" && kind !== "ot") return c.redirect(`/murid/${sid}`);
  const tpl = kind === "ot" ? blankOt : blankEdu;
  const data = JSON.stringify({ savedPages: tpl.savedPages, pages: JSON.parse(JSON.stringify(tpl.pages)), teacherName: acc.name, reviewNote: null });
  await c.env.DB.prepare(
    "INSERT INTO rph (id, kind, student_id, educator_id, title, year, semester, status, data, revision, updated_at) VALUES (?,?,?,?,?,?,?, 'draf', ?, 0, ?)"
  )
    .bind(id, kind, sid, acc.id, kind === "ot" ? "RPH OT baharu" : "RPH EDU baharu", s.year || null, s.semester || null, data, now)
    .run();
  await audit(c.env.DB, acc.id, "rph_create", id);
  return c.redirect(`/rekod/${kind}/${id}/edit`);
});

// ---- Isi Borang editor ----------------------------------------------------
app.get("/rekod/:kind/:id/edit", requireAuth, async (c) => {
  const kind = c.req.param("kind");
  if (kind !== "edu" && kind !== "ot") return c.redirect("/murid");
  const r = await c.env.DB.prepare("SELECT * FROM rph WHERE id=? AND kind=?").bind(c.req.param("id"), kind).first();
  if (!r) return page(c, "Rekod", "murid", V.placeholderPage("Rekod tidak dijumpai", "Rekod ini tiada dalam sistem."), 404);
  const acc = c.get("account");
  const owner = r.educator_id === acc.id;
  const sup = isSupervisor(acc.role);
  if (!owner && !sup) return page(c, "Akses ditolak", "murid", V.placeholderPage("Akses ditolak", "Hanya pemilik rekod boleh menyunting. Anda boleh melihatnya sahaja."), 403);
  const student = (await c.env.DB.prepare("SELECT id,name FROM students WHERE id=?").bind(r.student_id).first()) || { id: r.student_id, name: "(murid)" };
  let reviewNote = null;
  try { reviewNote = JSON.parse(r.data || "{}").reviewNote || null; } catch {}
  const meta = { kind, id: r.id, title: r.title, status: r.status, reviewNote };
  const locked = owner && !sup && (r.status === "hantar" || r.status === "semak");
  const canSubmit = owner && (r.status === "draf" || r.status === "betul");
  const canRecall = (owner || sup) && r.status === "hantar";
  const urls = {
    save: `/rekod/${kind}/${r.id}/save`,
    submit: `/rekod/${kind}/${r.id}/submit`,
    recall: `/rekod/${kind}/${r.id}/recall`,
    view: `/rekod/${kind}/${r.id}`,
    profile: `/murid/${r.student_id}`,
  };
  if (locked) {
    return page(c, meta.title || "Rekod", "murid", V.recordEditPage(acc, student, meta, { locked: true, canRecall, readHtml: renderRecord(r.data || "{}"), urls }));
  }
  const edit = renderEditable(r.data || "{}");
  return page(c, meta.title || "Rekod", "murid", V.recordEditPage(acc, student, meta, { edit, canSubmit, canRecall, urls }));
});

// Save (auto-save + manual). Returns JSON.
app.post("/rekod/:kind/:id/save", requireAuth, async (c) => {
  const kind = c.req.param("kind");
  if (kind !== "edu" && kind !== "ot") return c.json({ ok: false, error: "bad_kind" }, 400);
  const r = await c.env.DB.prepare("SELECT * FROM rph WHERE id=? AND kind=?").bind(c.req.param("id"), kind).first();
  if (!r) return c.json({ ok: false, error: "not_found" }, 404);
  const acc = c.get("account");
  const owner = r.educator_id === acc.id;
  const sup = isSupervisor(acc.role);
  if (!owner && !sup) return c.json({ ok: false, error: "forbidden" }, 403);
  if (owner && !sup && (r.status === "hantar" || r.status === "semak")) return c.json({ ok: false, error: "locked" }, 409);
  const f = await c.req.parseBody();
  const data = applyEdits(r.data || "{}", f);
  const dataStr = JSON.stringify(data);
  const title = (f.title || "").toString().trim() || deriveTitle(data, r.title);
  const rev = (r.revision || 0) + 1;
  await c.env.DB.prepare("UPDATE rph SET data=?, title=?, revision=?, updated_at=? WHERE id=?").bind(dataStr, title, rev, Date.now(), r.id).run();
  if ((f.mode || "").toString() === "manual") {
    await snapshot(c.env.DB, "rph", r.id, dataStr, acc);
    await audit(c.env.DB, acc.id, "rph_save", r.id);
  }
  return c.json({ ok: true, revision: rev, savedAt: Date.now() });
});

// Submit for review (owner only, from draf/betul).
app.post("/rekod/:kind/:id/submit", requireAuth, async (c) => {
  const kind = c.req.param("kind");
  const r = await c.env.DB.prepare("SELECT * FROM rph WHERE id=? AND kind=?").bind(c.req.param("id"), kind).first();
  if (!r) return c.redirect("/murid");
  const acc = c.get("account");
  if (r.educator_id !== acc.id && acc.role !== "admin") return c.redirect(`/rekod/${kind}/${r.id}`);
  if (r.status !== "draf" && r.status !== "betul") return c.redirect(`/rekod/${kind}/${r.id}`);
  await c.env.DB.prepare("UPDATE rph SET status='hantar', updated_at=? WHERE id=?").bind(Date.now(), r.id).run();
  await snapshot(c.env.DB, "rph", r.id, r.data || "{}", acc);
  await audit(c.env.DB, acc.id, "rph_submit", r.id);
  const student = await c.env.DB.prepare("SELECT name FROM students WHERE id=?").bind(r.student_id).first();
  await notifyRoles(
    c.env.DB,
    ["admin", "pengetua", "penolong"],
    "review",
    `RPH ${kind.toUpperCase()} dihantar untuk semakan`,
    `${acc.name} menghantar "${r.title || "RPH"}" untuk ${student ? student.name : "murid"}.`,
    `/rekod/${kind}/${r.id}`
  );
  return c.redirect(`/rekod/${kind}/${r.id}`);
});

// Recall a submitted record back to draft (owner or supervisor, from hantar).
app.post("/rekod/:kind/:id/recall", requireAuth, async (c) => {
  const kind = c.req.param("kind");
  const r = await c.env.DB.prepare("SELECT * FROM rph WHERE id=? AND kind=?").bind(c.req.param("id"), kind).first();
  if (!r) return c.redirect("/murid");
  const acc = c.get("account");
  const owner = r.educator_id === acc.id;
  if (!owner && !isSupervisor(acc.role)) return c.redirect(`/rekod/${kind}/${r.id}`);
  if (r.status === "hantar") {
    await c.env.DB.prepare("UPDATE rph SET status='draf', updated_at=? WHERE id=?").bind(Date.now(), r.id).run();
    await audit(c.env.DB, acc.id, "rph_recall", r.id);
  }
  return c.redirect(`/rekod/${kind}/${r.id}/edit`);
});
// Delete an RPH record (soft-delete: removed from all views)
app.post("/rekod/:kind/:id/delete", requireAuth, async (c) => {
  const kind = c.req.param("kind");
  if (kind !== "edu" && kind !== "ot") return c.redirect("/murid");
  const r = await c.env.DB.prepare("SELECT * FROM rph WHERE id=? AND kind=?").bind(c.req.param("id"), kind).first();
  if (!r) return c.redirect("/murid");
  const acc = c.get("account");
  if (r.educator_id !== acc.id && !isSupervisor(acc.role)) return c.redirect(`/rekod/${kind}/${r.id}`);
  await c.env.DB.prepare("UPDATE rph SET deleted_at=? WHERE id=?").bind(Date.now(), r.id).run();
  await audit(c.env.DB, acc.id, "rph_delete", r.id);
  return c.redirect(`/murid/${r.student_id}`);
});
// Delete a shared RPI
app.post("/rpi/:id/delete", requireAuth, async (c) => {
  const r = await c.env.DB.prepare("SELECT * FROM rpi WHERE id=?").bind(c.req.param("id")).first();
  if (!r) return c.redirect("/rpi");
  const acc = c.get("account");
  if (!isSupervisor(acc.role) && r.updated_by !== acc.id) return c.redirect(`/rpi/${r.id}`);
  const sid = r.student_id;
  await c.env.DB.prepare("DELETE FROM rpi WHERE id=?").bind(r.id).run();
  await audit(c.env.DB, acc.id, "rpi_delete", r.id);
  return c.redirect(`/murid/${sid}`);
});
// ---- BBM module -----------------------------------------------------------
app.get("/bbm", requireAuth, async (c) => {
  const f = { q: (c.req.query("q") || "").trim(), status: c.req.query("status") || "", branch: c.req.query("branch") || "" };
  const where = ["bbm.deleted_at IS NULL"];
  const bind = [];
  if (f.status) { where.push("bbm.status=?"); bind.push(f.status); }
  if (f.branch) { where.push("students.branch=?"); bind.push(f.branch); }
  if (f.q) { where.push("(students.name LIKE ? OR bbm.title LIKE ? OR bbm.file_name LIKE ?)"); bind.push("%" + f.q + "%", "%" + f.q + "%", "%" + f.q + "%"); }
  const sql =
    "SELECT bbm.id, bbm.title, bbm.status, bbm.updated_at, bbm.file_name, students.name AS student, students.branch AS branch, accounts.name AS educator " +
    "FROM bbm JOIN students ON students.id=bbm.student_id LEFT JOIN accounts ON accounts.id=bbm.educator_id WHERE " +
    where.join(" AND ") + " ORDER BY bbm.updated_at DESC LIMIT 800";
  const rows = (await c.env.DB.prepare(sql).bind(...bind).all()).results || [];
  rows.forEach((r) => (r.title = r.title || r.file_name || "BBM"));
  const cfg = { kind: "bbm", label: "BBM", title: "Senarai BBM", subtitle: "Bahan Bantu Mengajar — buka untuk muat naik / muat turun fail.", path: "/bbm", openBase: "/bbm", topAction: `<a class="btn" href="/bbm-bulk">⬆ Muat naik pukal</a>` };
  return page(c, "Senarai BBM", "bbm", V.moduleListPage(c.get("account"), cfg, rows, f));
});

// Bulk-upload BBM files: match each uploaded file to its record by file_name.
app.get("/bbm-bulk", requireAuth, (c) => page(c, "Muat Naik BBM Pukal", "bbm", V.bbmBulkPage(c.get("account"), c.req.query("ok"))));
// normalize a file name for forgiving matching: lowercase, drop extension,
// strip accents, and remove everything except letters/digits.
function normName(s) {
  return (s || "")
    .toString()
    .toLowerCase()
    .replace(/\.[a-z0-9]{1,5}$/i, "") // drop extension
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .replace(/[^a-z0-9]/g, ""); // keep only alphanumerics
}
app.post("/bbm-bulk", requireAuth, async (c) => {
  if (!c.env.BBM_FILES) return page(c, "Muat Naik BBM Pukal", "bbm", V.bbmBulkPage(c.get("account"), "Gagal: storan R2 (BBM_FILES) belum disiapkan."));
  const body = await c.req.parseBody({ all: true });
  let files = body.files || [];
  if (!Array.isArray(files)) files = [files];
  // build a normalized-name → [ids] map from all BBM records
  const all = (await c.env.DB.prepare("SELECT id, file_name FROM bbm WHERE deleted_at IS NULL").all()).results || [];
  const map = {};
  for (const b of all) {
    const k = normName(b.file_name);
    if (!k) continue;
    (map[k] = map[k] || []).push(b.id);
  }
  let uploaded = 0;
  const unmatched = [];
  for (const file of files) {
    if (!file || typeof file === "string" || !file.name) continue;
    const ids = map[normName(file.name)];
    if (!ids || !ids.length) { unmatched.push(file.name); continue; }
    const buf = await file.arrayBuffer();
    for (const id of ids) {
      const key = `bbm/${id}/${file.name}`;
      await c.env.BBM_FILES.put(key, buf, { httpMetadata: { contentType: file.type || "application/octet-stream" } });
      // store the actual uploaded name so the record reflects the real file
      await c.env.DB.prepare("UPDATE bbm SET file_key=?, file_name=?, file_type=?, file_size=?, updated_at=? WHERE id=?").bind(key, file.name, file.type || null, buf.byteLength, Date.now(), id).run();
      uploaded++;
    }
  }
  const missing = (await c.env.DB.prepare("SELECT COUNT(*) AS n FROM bbm WHERE deleted_at IS NULL AND file_key IS NULL").first());
  await audit(c.env.DB, c.get("account").id, "bbm_bulk_upload", String(uploaded));
  return page(c, "Muat Naik BBM Pukal", "bbm", V.bbmBulkPage(c.get("account"), null, { uploaded, unmatched, missing: missing ? missing.n : 0, total: all.length }));
});
app.get("/bbm/:id", requireAuth, async (c) => {
  const b = await c.env.DB.prepare("SELECT * FROM bbm WHERE id=?").bind(c.req.param("id")).first();
  if (!b) return page(c, "BBM", "bbm", V.placeholderPage("BBM tidak dijumpai", "Rekod ini tiada dalam sistem."), 404);
  const student = (await c.env.DB.prepare("SELECT id,name FROM students WHERE id=?").bind(b.student_id).first()) || { id: b.student_id, name: "(murid)" };
  // latest overall review note (stored in remarks for bbm)
  const rn = await c.env.DB.prepare("SELECT body FROM remarks WHERE record_type='bbm' AND record_id=? AND page_no IS NULL ORDER BY created_at DESC LIMIT 1").bind(b.id).first();
  b.reviewNote = rn ? rn.body : null;
  return page(c, b.title || "BBM", "bbm", V.bbmDetailPage(c.get("account"), student, b, c.req.query("ok")));
});
app.post("/bbm/:id/submit", requireAuth, async (c) => {
  const b = await c.env.DB.prepare("SELECT * FROM bbm WHERE id=?").bind(c.req.param("id")).first();
  if (!b) return c.redirect("/bbm");
  const acc = c.get("account");
  if (b.educator_id !== acc.id && !isSupervisor(acc.role)) return c.redirect(`/bbm/${b.id}`);
  if (b.status === "draf" || b.status === "betul") {
    await c.env.DB.prepare("UPDATE bbm SET status='hantar', updated_at=? WHERE id=?").bind(Date.now(), b.id).run();
    await audit(c.env.DB, acc.id, "bbm_submit", b.id);
    const student = await c.env.DB.prepare("SELECT name FROM students WHERE id=?").bind(b.student_id).first();
    await notifyRoles(c.env.DB, ["admin", "pengetua", "penolong"], "review", "BBM dihantar untuk semakan", `${acc.name} menghantar BBM "${b.title || ""}" untuk ${student ? student.name : "murid"}.`, `/bbm/${b.id}`);
  }
  return c.redirect(`/bbm/${b.id}`);
});
app.post("/bbm/:id/delete", requireAuth, async (c) => {
  const b = await c.env.DB.prepare("SELECT * FROM bbm WHERE id=?").bind(c.req.param("id")).first();
  if (!b) return c.redirect("/bbm");
  const acc = c.get("account");
  if (b.educator_id !== acc.id && !isSupervisor(acc.role)) return c.redirect(`/bbm/${b.id}`);
  await c.env.DB.prepare("UPDATE bbm SET deleted_at=? WHERE id=?").bind(Date.now(), b.id).run();
  if (b.file_key && c.env.BBM_FILES) { try { await c.env.BBM_FILES.delete(b.file_key); } catch {} }
  await audit(c.env.DB, acc.id, "bbm_delete", b.id);
  return c.redirect(`/murid/${b.student_id}`);
});
app.post("/bbm/:id", requireAuth, async (c) => {
  const id = c.req.param("id");
  const b = await c.env.DB.prepare("SELECT * FROM bbm WHERE id=?").bind(id).first();
  if (!b) return c.redirect("/bbm");
  const f = await c.req.parseBody();
  const title = (f.title || "").toString().trim() || b.title || "BBM";
  const note = (f.note || "").toString();
  const dueDate = (f.due_date || "").toString() || null;
  await c.env.DB.prepare("UPDATE bbm SET title=?, note=?, due_date=?, updated_at=? WHERE id=?").bind(title, note, dueDate, Date.now(), id).run();
  await audit(c.env.DB, c.get("account").id, "bbm_edit", id);
  return c.redirect(`/bbm/${id}?ok=` + encodeURIComponent("Butiran disimpan."));
});
app.post("/bbm/:id/upload", requireAuth, async (c) => {
  const id = c.req.param("id");
  const b = await c.env.DB.prepare("SELECT * FROM bbm WHERE id=?").bind(id).first();
  if (!b) return c.redirect("/bbm");
  if (!c.env.BBM_FILES) return c.redirect(`/bbm/${id}?ok=` + encodeURIComponent("Gagal: storan R2 (BBM_FILES) belum disiapkan."));
  const f = await c.req.parseBody();
  const file = f.file;
  if (!file || typeof file === "string" || !file.name) return c.redirect(`/bbm/${id}?ok=` + encodeURIComponent("Gagal: tiada fail dipilih."));
  const key = `bbm/${id}/${file.name}`;
  const buf = await file.arrayBuffer();
  await c.env.BBM_FILES.put(key, buf, { httpMetadata: { contentType: file.type || "application/octet-stream" } });
  await c.env.DB.prepare("UPDATE bbm SET file_key=?, file_name=?, file_type=?, file_size=?, updated_at=? WHERE id=?")
    .bind(key, file.name, file.type || null, buf.byteLength, Date.now(), id)
    .run();
  await audit(c.env.DB, c.get("account").id, "bbm_upload", id);
  return c.redirect(`/bbm/${id}?ok=` + encodeURIComponent("Fail dimuat naik."));
});
app.get("/bbm/:id/file", requireAuth, async (c) => {
  const b = await c.env.DB.prepare("SELECT file_key, file_name, file_type FROM bbm WHERE id=?").bind(c.req.param("id")).first();
  if (!b || !b.file_key) return c.text("Fail tidak dijumpai.", 404);
  if (!c.env.BBM_FILES) return c.text("Storan R2 belum disiapkan.", 500);
  const obj = await c.env.BBM_FILES.get(b.file_key);
  if (!obj) return c.text("Fail tidak dijumpai dalam storan.", 404);
  const name = (b.file_name || "fail").replace(/"/g, "");
  // force a correct PDF type so the browser renders it inline
  let type = b.file_type || obj.httpMetadata?.contentType || "";
  if (name.toLowerCase().endsWith(".pdf")) type = "application/pdf";
  else if (!type) type = "application/octet-stream";
  const dl = c.req.query("dl") === "1"; // ?dl=1 forces download; default = view inline
  const headers = new Headers();
  headers.set("Content-Type", type);
  headers.set("Content-Disposition", `${dl ? "attachment" : "inline"}; filename="${name}"`);
  headers.set("Cache-Control", "private, max-age=600");
  return new Response(obj.body, { headers });
});

// ---- Semakan (review) -----------------------------------------------------
app.get("/semakan", requireReview, async (c) => {
  const rphRows = (await c.env.DB.prepare(
    "SELECT rph.id, rph.kind, rph.title, rph.updated_at, students.name AS student, accounts.name AS educator " +
    "FROM rph JOIN students ON students.id=rph.student_id LEFT JOIN accounts ON accounts.id=rph.educator_id " +
    "WHERE rph.status='hantar' AND rph.deleted_at IS NULL ORDER BY rph.updated_at DESC"
  ).all()).results || [];
  const rpiRows = (await c.env.DB.prepare(
    "SELECT rpi.id, rpi.updated_at, students.name AS student, accounts.name AS educator FROM rpi JOIN students ON students.id=rpi.student_id " +
    "LEFT JOIN accounts ON accounts.id=rpi.updated_by WHERE rpi.status='hantar' ORDER BY rpi.updated_at DESC"
  ).all()).results || [];
  const bbmRows = (await c.env.DB.prepare(
    "SELECT bbm.id, bbm.title, bbm.updated_at, students.name AS student, accounts.name AS educator FROM bbm JOIN students ON students.id=bbm.student_id " +
    "LEFT JOIN accounts ON accounts.id=bbm.educator_id WHERE bbm.status='hantar' AND bbm.deleted_at IS NULL ORDER BY bbm.updated_at DESC"
  ).all()).results || [];
  const rows = [];
  for (const r of rphRows) rows.push({ modul: r.kind === "ot" ? "RPH OT" : "RPH EDU", student: r.student, title: r.title, educator: r.educator, updated_at: r.updated_at, reviewUrl: `/semakan/${r.kind}/${r.id}` });
  for (const r of rpiRows) rows.push({ modul: "RPI", student: r.student, title: "RPI Bersama", educator: r.educator, updated_at: r.updated_at, reviewUrl: `/semakan/rpi/${r.id}` });
  for (const r of bbmRows) rows.push({ modul: "BBM", student: r.student, title: r.title, educator: r.educator, updated_at: r.updated_at, reviewUrl: `/semakan/bbm/${r.id}` });
  rows.sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
  return page(c, "Semakan", "review", V.reviewInboxPage(c.get("account"), rows));
});

async function loadReviewRecord(c, kind, id) {
  if (kind === "rpi") return await c.env.DB.prepare("SELECT * FROM rpi WHERE id=?").bind(id).first();
  if (kind === "bbm") return await c.env.DB.prepare("SELECT * FROM bbm WHERE id=?").bind(id).first();
  return await c.env.DB.prepare("SELECT * FROM rph WHERE id=? AND kind=?").bind(id, kind).first();
}
app.get("/semakan/:kind/:id", requireReview, async (c) => {
  const kind = c.req.param("kind");
  if (kind !== "edu" && kind !== "ot" && kind !== "rpi" && kind !== "bbm") return c.redirect("/semakan");
  const r = await loadReviewRecord(c, kind, c.req.param("id"));
  if (!r) return page(c, "Semakan", "review", V.placeholderPage("Rekod tidak dijumpai", "Rekod ini tiada dalam sistem."), 404);
  const student = (await c.env.DB.prepare("SELECT id,name FROM students WHERE id=?").bind(r.student_id).first()) || { id: r.student_id, name: "(murid)" };
  const rt = kind === "rpi" ? "rpi" : kind === "bbm" ? "bbm" : "rph";
  let teacherName = null, order = [], readHtml;
  if (kind === "bbm") {
    const edu = r.educator_id ? await c.env.DB.prepare("SELECT name FROM accounts WHERE id=?").bind(r.educator_id).first() : null;
    teacherName = edu ? edu.name : null;
    readHtml = V.bbmReviewBody(r);
  } else {
    try {
      const d = JSON.parse(r.data || "{}");
      teacherName = d.teacherName || null;
      order = (d.savedPages && d.savedPages.length ? d.savedPages : Object.keys(d.pages || {}).map(Number)).map(String);
    } catch {}
    readHtml = renderRecord(r.data || "{}");
  }
  const meta = { kind, id: r.id, title: kind === "rpi" ? "RPI Bersama" : r.title, status: r.status, teacherName };
  const rem = (await c.env.DB.prepare("SELECT page_no, body FROM remarks WHERE record_type=? AND record_id=? ORDER BY created_at DESC").bind(rt, r.id).all()).results || [];
  const remarks = {};
  for (const x of rem) { if (x.page_no == null) { if (!remarks.overall) remarks.overall = x.body; } else if (!remarks["p" + x.page_no]) remarks["p" + x.page_no] = x.body; }
  const urls = {
    decide: `/semakan/${kind}/${r.id}/decide`,
    view: urlForRecord(kind, r.id),
    edit: kind === "rpi" ? `/rpi/${r.id}/edit` : kind === "bbm" ? `/bbm/${r.id}` : `/rekod/${kind}/${r.id}/edit`,
  };
  return page(c, "Semakan", "review", V.reviewPage(c.get("account"), student, meta, readHtml, order, remarks, urls));
});
app.post("/semakan/:kind/:id/decide", requireReview, async (c) => {
  const kind = c.req.param("kind");
  if (kind !== "edu" && kind !== "ot" && kind !== "rpi" && kind !== "bbm") return c.redirect("/semakan");
  const r = await loadReviewRecord(c, kind, c.req.param("id"));
  if (!r) return c.redirect("/semakan");
  const acc = c.get("account");
  const f = await c.req.parseBody();
  const decision = (f.decision || "").toString() === "betul" ? "betul" : "semak";
  const note = (f.note || "").toString().trim();
  const rt = kind === "rpi" ? "rpi" : kind === "bbm" ? "bbm" : "rph";
  const now = Date.now();
  if (note) await c.env.DB.prepare("INSERT INTO remarks (id, record_type, record_id, page_no, author_id, author_name, body, created_at) VALUES (?,?,?,?,?,?,?,?)").bind(auth.newId(), rt, r.id, null, acc.id, acc.name, note, now).run();
  for (const k of Object.keys(f)) {
    const m = k.match(/^cat_(\d+)$/);
    if (m && (f[k] || "").toString().trim()) {
      await c.env.DB.prepare("INSERT INTO remarks (id, record_type, record_id, page_no, author_id, author_name, body, created_at) VALUES (?,?,?,?,?,?,?,?)").bind(auth.newId(), rt, r.id, Number(m[1]), acc.id, acc.name, f[k].toString(), now).run();
    }
  }
  if (kind === "bbm") {
    await c.env.DB.prepare("UPDATE bbm SET status=?, updated_at=? WHERE id=?").bind(decision, now, r.id).run();
  } else {
    // write reviewNote into the record data so the educator sees it on the record
    let data = {};
    try { data = JSON.parse(r.data || "{}"); } catch {}
    data.reviewNote = note || data.reviewNote || null;
    const dataStr = JSON.stringify(data);
    if (kind === "rpi") await c.env.DB.prepare("UPDATE rpi SET status=?, data=?, updated_at=? WHERE id=?").bind(decision, dataStr, now, r.id).run();
    else await c.env.DB.prepare("UPDATE rph SET status=?, data=?, updated_at=? WHERE id=?").bind(decision, dataStr, now, r.id).run();
  }
  await audit(c.env.DB, acc.id, "review_" + decision, r.id);
  // notify the educator
  const student = await c.env.DB.prepare("SELECT name FROM students WHERE id=?").bind(r.student_id).first();
  const eduId = kind === "rpi" ? r.updated_by : r.educator_id;
  const label = kind === "rpi" ? "RPI" : kind === "bbm" ? "BBM" : kind === "ot" ? "RPH OT" : "RPH EDU";
  const msg = decision === "semak" ? `${label} anda untuk ${student ? student.name : "murid"} telah disemak (diluluskan).` : `${label} anda untuk ${student ? student.name : "murid"} perlu pembetulan.${note ? " Catatan: " + note : ""}`;
  await notify(c.env.DB, eduId, "review", decision === "semak" ? `${label} disemak` : `${label} perlu pembetulan`, msg, urlForRecord(kind, r.id));
  return c.redirect("/semakan");
});
function urlForRecord(kind, id) {
  return kind === "rpi" ? `/rpi/${id}` : kind === "bbm" ? `/bbm/${id}` : `/rekod/${kind}/${id}`;
}

// ---- Import / Backup ------------------------------------------------------
async function dataCounts(db) {
  const one = async (sql) => { try { const r = await db.prepare(sql).first(); return r ? r.n : 0; } catch { return 0; } };
  return {
    students: await one("SELECT COUNT(DISTINCT name) AS n FROM students"),
    accounts: await one("SELECT COUNT(*) AS n FROM accounts"),
    edu: await one("SELECT COUNT(*) AS n FROM rph WHERE kind='edu' AND deleted_at IS NULL"),
    ot: await one("SELECT COUNT(*) AS n FROM rph WHERE kind='ot' AND deleted_at IS NULL"),
    rpi: await one("SELECT COUNT(*) AS n FROM rpi"),
    bbm: await one("SELECT COUNT(*) AS n FROM bbm WHERE deleted_at IS NULL"),
  };
}
// column maps shared by full-import, per-section import, and export
const TABLE_COLS = {
  students: ["id", "name", "branch", "year", "semester", "profile", "created_at", "updated_at"],
  accounts: ["id", "user_id", "name", "role", "branch", "password_hash", "password_salt", "active", "created_at", "updated_at"],
  rpi: ["id", "student_id", "year", "semester", "status", "data", "revision", "updated_by", "updated_at"],
  rph: ["id", "kind", "student_id", "educator_id", "title", "year", "semester", "status", "data", "revision", "updated_at", "deleted_at"],
  bbm: ["id", "student_id", "educator_id", "title", "file_key", "file_name", "file_type", "file_size", "due_date", "note", "status", "updated_at", "deleted_at"],
  remarks: ["id", "record_type", "record_id", "page_no", "author_id", "author_name", "body", "created_at"],
};
// in-place upsert (ON CONFLICT DO UPDATE — never delete-then-insert, which could cascade-delete)
async function upsertRows(db, table, cols, rows) {
  if (!Array.isArray(rows)) return 0;
  const ph = cols.map(() => "?").join(",");
  const setClause = cols.filter((k) => k !== "id").map((k) => `${k}=excluded.${k}`).join(",");
  const sql = `INSERT INTO ${table} (${cols.join(",")}) VALUES (${ph}) ON CONFLICT(id) DO UPDATE SET ${setClause}`;
  let n = 0;
  for (const row of rows) {
    await db.prepare(sql).bind(...cols.map((k) => (row[k] === undefined ? null : row[k]))).run();
    n++;
  }
  return n;
}
app.get("/import", requireManage, async (c) => page(c, "Import Data", "import", V.importPage(c.get("account"), await dataCounts(c.env.DB), c.req.query("ok"))));
// Import one dataset: file may be a JSON array, or the full-backup object (we take data[table]).
app.post("/import/:table", requireManage, async (c) => {
  const table = c.req.param("table");
  const cols = TABLE_COLS[table];
  if (!cols) return c.redirect("/import?ok=" + encodeURIComponent("Gagal: set data tidak sah."));
  const f = await c.req.parseBody();
  const file = f.file;
  if (!file || typeof file === "string") return c.redirect("/import?ok=" + encodeURIComponent("Gagal: tiada fail dipilih."));
  let data;
  try { data = JSON.parse(await file.text()); } catch { return c.redirect("/import?ok=" + encodeURIComponent("Gagal: fail JSON tidak sah.")); }
  const rows = Array.isArray(data) ? data : data[table] || [];
  try {
    const n = await upsertRows(c.env.DB, table, cols, rows);
    await audit(c.env.DB, c.get("account").id, "import_" + table, String(n));
    return c.redirect("/import?ok=" + encodeURIComponent(`Import ${table}: ${n} rekod dikemas kini.`));
  } catch (e) {
    return c.redirect("/import?ok=" + encodeURIComponent("Gagal: " + (e && e.message ? e.message : e)));
  }
});
// Import everything from one full-backup JSON.
app.post("/import", requireManage, async (c) => {
  const f = await c.req.parseBody();
  const file = f.file;
  if (!file || typeof file === "string") return c.redirect("/import?ok=" + encodeURIComponent("Gagal: tiada fail dipilih."));
  let data;
  try { data = JSON.parse(await file.text()); } catch { return c.redirect("/import?ok=" + encodeURIComponent("Gagal: fail JSON tidak sah.")); }
  let total = 0;
  try {
    for (const table of ["students", "accounts", "rpi", "rph", "bbm", "remarks"]) {
      total += await upsertRows(c.env.DB, table, TABLE_COLS[table], data[table]);
    }
  } catch (e) {
    return c.redirect("/import?ok=" + encodeURIComponent("Gagal semasa import: " + (e && e.message ? e.message : e)));
  }
  await audit(c.env.DB, c.get("account").id, "import_json", String(total));
  return c.redirect("/import?ok=" + encodeURIComponent(`Import selesai: ${total} rekod dikemas kini.`));
});
app.get("/backup", requireManage, async (c) => page(c, "Backup", "backup", V.backupPage(c.get("account"), await dataCounts(c.env.DB))));
app.get("/backup/export.json", requireManage, async (c) => {
  const db = c.env.DB;
  const all = async (sql) => (await db.prepare(sql).all()).results || [];
  const dump = {
    exported_at: new Date().toISOString(),
    students: await all("SELECT * FROM students"),
    accounts: await all("SELECT * FROM accounts"),
    rpi: await all("SELECT * FROM rpi"),
    rph: await all("SELECT * FROM rph"),
    bbm: await all("SELECT * FROM bbm"),
    remarks: await all("SELECT * FROM remarks"),
    notifications: await all("SELECT * FROM notifications"),
  };
  await audit(db, c.get("account").id, "export_all", "");
  const ymd = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(dump, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="nurkidz-backup-${ymd}.json"` },
  });
});

// ---- user management ------------------------------------------------------
app.get("/users", requireManage, async (c) => {
  const users = (await c.env.DB.prepare("SELECT id, user_id, name, role, branch, active FROM accounts ORDER BY role, name").all()).results || [];
  return page(c, "Pengguna", "users", V.usersPage(c.get("account"), users, c.req.query("ok")));
});
app.post("/users", requireManage, async (c) => {
  const f = await c.req.parseBody();
  const name = (f.name || "").toString().trim();
  const userId = (f.user_id || "").toString().trim();
  const role = auth.ROLES.includes((f.role || "").toString()) ? f.role.toString() : "pendidik";
  const branch = (f.branch || "").toString().trim() || null;
  const password = (f.password || "").toString();
  if (!name || !userId || password.length < 8) return c.redirect("/users?ok=" + encodeURIComponent("Gagal: lengkapkan semua ruang (kata laluan ≥ 8)."));
  const exists = await c.env.DB.prepare("SELECT 1 FROM accounts WHERE user_id=?").bind(userId).first();
  if (exists) return c.redirect("/users?ok=" + encodeURIComponent("Gagal: ID Pengguna sudah wujud."));
  const { hash, salt } = await auth.hashPassword(password);
  const now = Date.now();
  const id = auth.newId();
  await c.env.DB.prepare(
    "INSERT INTO accounts (id, user_id, name, role, branch, password_hash, password_salt, active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,1,?,?)"
  )
    .bind(id, userId, name, role, branch, hash, salt, now, now)
    .run();
  await audit(c.env.DB, c.get("account").id, "user_add", userId);
  await notify(c.env.DB, id, "account", "Akaun anda dicipta", "Peranan: " + (auth.ROLE_LABEL[role] || role), "/account");
  return c.redirect("/users?ok=" + encodeURIComponent("Pengguna ditambah: " + name));
});
// Edit an existing person's name, ID, role and branch
app.get("/users/:id/edit", requireManage, async (c) => {
  const user = await c.env.DB.prepare("SELECT id, user_id, name, role, branch, active FROM accounts WHERE id=?").bind(c.req.param("id")).first();
  if (!user) return c.redirect("/users?ok=" + encodeURIComponent("Gagal: pengguna tidak dijumpai."));
  return page(c, "Edit Pengguna", "users", V.userEditPage(c.get("account"), user, c.req.query("ok")));
});
app.post("/users/:id/edit", requireManage, async (c) => {
  const id = c.req.param("id");
  const target = await c.env.DB.prepare("SELECT * FROM accounts WHERE id=?").bind(id).first();
  if (!target) return c.redirect("/users?ok=" + encodeURIComponent("Gagal: pengguna tidak dijumpai."));
  const f = await c.req.parseBody();
  const name = (f.name || "").toString().trim();
  const userId = (f.user_id || "").toString().trim();
  const role = auth.ROLES.includes((f.role || "").toString()) ? f.role.toString() : target.role;
  const branch = (f.branch || "").toString().trim() || null;
  if (!name || !userId) return c.redirect(`/users/${id}/edit?ok=` + encodeURIComponent("Gagal: nama dan ID diperlukan."));
  if (await userIdTaken(c.env.DB, userId, id)) return c.redirect(`/users/${id}/edit?ok=` + encodeURIComponent("Gagal: ID Pengguna sudah digunakan."));
  // don't let the last active admin lose admin
  if (target.role === "admin" && target.active === 1 && role !== "admin" && (await activeAdminCount(c.env.DB)) <= 1)
    return c.redirect(`/users/${id}/edit?ok=` + encodeURIComponent("Gagal: perlu sekurang-kurangnya seorang Admin aktif."));
  await c.env.DB.prepare("UPDATE accounts SET name=?, user_id=?, role=?, branch=?, updated_at=? WHERE id=?")
    .bind(name, userId, role, branch, Date.now(), id).run();
  await audit(c.env.DB, c.get("account").id, "user_edit", id);
  await notify(c.env.DB, id, "account", "Butiran akaun anda dikemas kini", target.role !== role ? "Peranan baharu: " + (auth.ROLE_LABEL[role] || role) : "Dikemas kini oleh pentadbir.", "/account");
  return c.redirect(`/users/${id}/edit?ok=` + encodeURIComponent("Butiran dikemas kini."));
});
app.post("/users/:id/reset", requireManage, async (c) => {
  const f = await c.req.parseBody();
  const password = (f.password || "").toString();
  const id = c.req.param("id");
  if (password.length < 8) return c.redirect(`/users/${id}/edit?ok=` + encodeURIComponent("Gagal: kata laluan terlalu pendek."));
  const { hash, salt } = await auth.hashPassword(password);
  await c.env.DB.prepare("UPDATE accounts SET password_hash=?, password_salt=?, updated_at=? WHERE id=?").bind(hash, salt, Date.now(), id).run();
  await audit(c.env.DB, c.get("account").id, "user_reset_pw", id);
  await notify(c.env.DB, id, "account", "Kata laluan anda ditetapkan semula", "Oleh pentadbir. Sila log masuk dengan kata laluan baharu.", "/account");
  return c.redirect(`/users/${id}/edit?ok=` + encodeURIComponent("Kata laluan ditetapkan semula."));
});
app.post("/users/:id/toggle", requireManage, async (c) => {
  const id = c.req.param("id");
  if (id === c.get("account").id) return c.redirect("/users?ok=" + encodeURIComponent("Gagal: tidak boleh nyahaktifkan akaun sendiri."));
  const target = await c.env.DB.prepare("SELECT role, active FROM accounts WHERE id=?").bind(id).first();
  if (target && target.role === "admin" && target.active === 1 && (await activeAdminCount(c.env.DB)) <= 1)
    return c.redirect("/users?ok=" + encodeURIComponent("Gagal: perlu sekurang-kurangnya seorang Admin aktif."));
  const newActive = target && target.active === 1 ? 0 : 1;
  await c.env.DB.prepare("UPDATE accounts SET active = 1 - active, updated_at=? WHERE id=?").bind(Date.now(), id).run();
  await audit(c.env.DB, c.get("account").id, "user_toggle", id);
  await notify(c.env.DB, id, "account", newActive ? "Akaun anda diaktifkan" : "Akaun anda dinyahaktifkan", "", "/account");
  return c.redirect("/users?ok=" + encodeURIComponent("Status pengguna dikemas kini."));
});

// ---- self-service account (any logged-in user) ---------------------------
app.get("/account", requireAuth, (c) => page(c, "Akaun Saya", null, V.accountPage(c.get("account"), c.req.query("ok"))));
app.post("/account", requireAuth, async (c) => {
  const me = c.get("account");
  const f = await c.req.parseBody();
  const name = (f.name || "").toString().trim();
  const userId = (f.user_id || "").toString().trim();
  if (!name || !userId) return c.redirect("/account?ok=" + encodeURIComponent("Gagal: nama dan ID diperlukan."));
  if (await userIdTaken(c.env.DB, userId, me.id)) return c.redirect("/account?ok=" + encodeURIComponent("Gagal: ID Pengguna sudah digunakan."));
  await c.env.DB.prepare("UPDATE accounts SET name=?, user_id=?, updated_at=? WHERE id=?").bind(name, userId, Date.now(), me.id).run();
  await audit(c.env.DB, me.id, "self_edit", userId);
  return c.redirect("/account?ok=" + encodeURIComponent("Butiran dikemas kini."));
});
app.post("/account/password", requireAuth, async (c) => {
  const me = c.get("account");
  const f = await c.req.parseBody();
  const current = (f.current || "").toString();
  const password = (f.password || "").toString();
  const row = await c.env.DB.prepare("SELECT password_hash, password_salt FROM accounts WHERE id=?").bind(me.id).first();
  if (!row || !(await auth.verifyPassword(current, row.password_salt, row.password_hash)))
    return c.redirect("/account?ok=" + encodeURIComponent("Gagal: kata laluan semasa salah."));
  if (password.length < 8) return c.redirect("/account?ok=" + encodeURIComponent("Gagal: kata laluan baharu terlalu pendek."));
  const { hash, salt } = await auth.hashPassword(password);
  await c.env.DB.prepare("UPDATE accounts SET password_hash=?, password_salt=?, updated_at=? WHERE id=?").bind(hash, salt, Date.now(), me.id).run();
  await audit(c.env.DB, me.id, "self_password", "");
  return c.redirect("/account?ok=" + encodeURIComponent("Kata laluan ditukar."));
});

// ---- notifications --------------------------------------------------------
app.get("/notifications", requireAuth, async (c) => {
  const me = c.get("account");
  const items = (await c.env.DB.prepare("SELECT * FROM notifications WHERE account_id=? ORDER BY created_at DESC LIMIT 100").bind(me.id).all()).results || [];
  return page(c, "Notifikasi", null, V.notificationsPage(me, items, c.get("unread") || 0));
});
app.get("/notifications/:id/open", requireAuth, async (c) => {
  const me = c.get("account");
  const id = c.req.param("id");
  const n = await c.env.DB.prepare("SELECT link FROM notifications WHERE id=? AND account_id=?").bind(id, me.id).first();
  await c.env.DB.prepare("UPDATE notifications SET read=1 WHERE id=? AND account_id=?").bind(id, me.id).run();
  return c.redirect(n && n.link ? n.link : "/notifications");
});
app.post("/notifications/read-all", requireAuth, async (c) => {
  const me = c.get("account");
  await c.env.DB.prepare("UPDATE notifications SET read=1 WHERE account_id=? AND read=0").bind(me.id).run();
  return c.redirect("/notifications");
});

// ---- fallback -------------------------------------------------------------
app.notFound((c) => (c.get("account") ? page(c, "Tidak dijumpai", null, V.placeholderPage("404", "Halaman tidak dijumpai."), 404) : c.redirect("/login")));

// ---- friendly error handler ----------------------------------------------
app.onError((err, c) => {
  const msg = String((err && err.message) || err || "Ralat tidak diketahui");
  const dbMissing = /no such table|no such column|D1_ERROR|not authorized|database.*(not found|does not exist)/i.test(msg);
  try {
    return c.html(
      V.layout({ title: dbMissing ? "Persediaan diperlukan" : "Ralat", account: null, active: null, body: dbMissing ? V.dbSetupPage() : V.errorPage(msg) }),
      500
    );
  } catch {
    return c.text((dbMissing ? "Database belum disediakan. Jalankan: npm run db:migrate:remote\n\n" : "Ralat: ") + msg, 500);
  }
});

export default app;
