# Portal Nur Kidz

Special-education record system for **RPI, RPH EDU, RPH OT and BBM**, rebuilt on
Cloudflare (Workers + D1 + R2).

- **Staff (Pendidik)** fill forms per student; **Penolong Pengetua / Pengetua**
  review and return; **Admin** manages users and roles.
- Bilingual BM/EN interface, mobile-friendly, hashed passwords, children's data
  kept out of source control.

## Stage 2 (this release) — foundation
- First-run admin setup, login/logout, secure sessions
- Roles: Admin, Pengetua, Penolong Pengetua, Pendidik
- User management (add user, set role, reset password, activate/deactivate)
- Full database schema ready for the modules

## Setup
See **[SETUP.md](./SETUP.md)** — a step-by-step guide written for beginners.

## Tech
Cloudflare Workers · Hono · D1 (SQLite) · R2 · Web Crypto (PBKDF2) · server-rendered HTML.

## Project layout
```
src/index.js    routes (setup, login, dashboard, users, module stubs)
src/auth.js     password hashing, sessions, role helpers
src/views.js    server-rendered pages (approved professional design)
migrations/     database schema
public/         static files (logo)
wrangler.toml   Cloudflare config (set your database_id here)
```

## Roadmap
Stage 3 modules (RPI → RPH EDU → RPH OT → BBM) · data import · review + PDF ·
export / backup-all · polish.
