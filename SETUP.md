# Portal Nur Kidz — Setup Guide (Stage 2: Login & Roles)

This guide is written for a beginner. Follow it top to bottom. Each step says
exactly what to type and what you should see. Nothing here deletes any data.

You only do **Part A and Part B once**. After that, deploying an update is just
`npm run deploy`.

---

## What you have in this folder

```
nurkidz-portal/
├─ src/              the app code (login, roles, users)
├─ migrations/       the database tables (SQL)
├─ public/logo.png   the Nur Kidz logo
├─ wrangler.toml     Cloudflare settings  ← you edit ONE line here
├─ package.json      project info
└─ SETUP.md          this guide
```

---

## Part A — Install the tools (one time, ~10 minutes)

### Step 1 — Install Node.js
1. Go to **https://nodejs.org** and download the **LTS** version.
2. Run the installer, click Next/Next/Finish (default options are fine).
3. Open a terminal:
   - **Windows:** press Start, type `PowerShell`, open it.
   - **Mac:** open the **Terminal** app.
4. Check it worked — type this and press Enter:
   ```
   node -v
   ```
   You should see a version like `v20.x.x` or `v22.x.x`. If you see a number, you're good.

### Step 2 — Open this project in the terminal
1. Put the `nurkidz-portal` folder somewhere easy, e.g. your Desktop.
2. In the terminal, move into the folder. Example on Windows:
   ```
   cd Desktop\nurkidz-portal
   ```
   On Mac:
   ```
   cd Desktop/nurkidz-portal
   ```
   Tip: type `cd ` (with a space), then **drag the folder** into the terminal window, then press Enter.

### Step 3 — Install the project's parts
Type:
```
npm install
```
Wait until it finishes (it prints something like "added 60 packages"). Done.

---

## Part B — Set up Cloudflare (one time, ~15 minutes)

### Step 4 — Create a free Cloudflare account
1. Go to **https://dash.cloudflare.com/sign-up**.
2. Sign up with your email and verify it. The free plan is enough.

### Step 5 — Connect your computer to Cloudflare
In the terminal (still inside the project folder), type:
```
npx wrangler login
```
A browser window opens asking you to **Allow** Wrangler. Click **Allow**.
Back in the terminal it will say you're logged in.

### Step 6 — Create the database (D1) and connect it
1. Type:
   ```
   npx wrangler d1 create nurkidz
   ```
2. It prints a block that includes a line like:
   ```
   database_id = "abc123-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
   ```
3. **Copy that id.** Open `wrangler.toml` in a text editor (Notepad is fine),
   find the line:
   ```
   database_id = "PASTE_YOUR_DATABASE_ID_HERE"
   ```
   and replace the text inside the quotes with your id. **Save the file.**

### Step 7 — Create the file storage (R2) for BBM uploads
1. Type:
   ```
   npx wrangler r2 bucket create nurkidz-bbm
   ```
2. If it asks you to **enable R2** first, open **https://dash.cloudflare.com →
   R2** and click to enable it. (R2 has a free allowance of 10 GB — your data is
   about 0.3 GB, so there's no charge. A card may be requested to switch R2 on,
   but you stay within the free tier.) Then run the command again.
3. You should see "Created bucket nurkidz-bbm".

### Step 8 — Create the database tables
Type:
```
npm run db:migrate:remote
```
When it asks to confirm, type `y` and Enter. It creates all the tables
(accounts, students, rpi, rph, bbm, …). You should see it apply `0001_init.sql`.

> (Optional, for later) A session secret for extra hardening isn't needed yet —
> logins already use secure random tokens. You can skip anything about
> `SESSION_SECRET` for now.

---

## Part C — Try it on your own computer first (recommended, ~5 minutes)

This runs the site locally so you can test before putting it online.

1. Create the local database tables:
   ```
   npm run db:migrate:local
   ```
   Type `y` to confirm.
2. Start the local site:
   ```
   npm run dev
   ```
   It prints a line like `Ready on http://localhost:8787`.
3. Open **http://localhost:8787** in your browser.
4. Because there are no accounts yet, it shows **Persediaan Pertama**. Create your
   admin account (name, a login ID like `ADMIN`, and a password of at least 8
   characters). You're taken to the dashboard.
5. Click **Pengguna & Peranan** → add a test educator, set roles, log out, and log
   back in as that educator to see the role change what's in the menu.
6. When done testing, go back to the terminal and press **Ctrl + C** to stop.

> Note: the local test site and the live site have **separate** databases. The
> admin you create locally is not the same as the one you'll create live.

---

## Part D — Put it online (deploy)

1. Type:
   ```
   npm run deploy
   ```
2. It uploads and prints your live address, something like:
   ```
   https://nurkidz-portal.<your-name>.workers.dev
   ```
3. Open that address. It shows **Persediaan Pertama** the first time. Create your
   **real** admin account here (choose a strong password).
4. Log in, open **Pengguna & Peranan**, and add your staff:
   - Each person gets a login **ID** (e.g. `KP01`), a **role**
     (Pendidik / Penolong Pengetua / Pengetua / Admin), a **branch**, and a
     starting **password**.
   - Staff log in at the same web address.

To publish any future change, just run `npm run deploy` again.

---

## Part E — Save the code to a private GitHub repo

This keeps a safe backup of the **code** (never your data or passwords).

1. Create a free account at **https://github.com** if you don't have one.
2. On GitHub, click **New repository**. Name it `nurkidz-portal`, choose
   **Private**, and click **Create repository** (don't add a README — you have one).
3. Back in the terminal, in the project folder, type these lines one by one:
   ```
   git init
   git add .
   git commit -m "Stage 2: login, roles, user management"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/nurkidz-portal.git
   git push -u origin main
   ```
   (Replace `YOUR_USERNAME`. GitHub may ask you to sign in in a browser.)
4. The `.gitignore` already stops secrets, the local database, and any exported
   data from being uploaded — only the code goes to GitHub.

---

## Cheat sheet (commands you'll reuse)

| What you want | Command |
|---|---|
| Run locally | `npm run dev` |
| Publish online | `npm run deploy` |
| Update live DB tables (after new migrations) | `npm run db:migrate:remote` |
| Add a new login (easier: use the Pengguna screen) | via the website |
| Save code to GitHub | `git add . && git commit -m "..." && git push` |

## If something goes wrong

- **`node` or `npm` not recognized** → Node.js isn't installed or the terminal
  needs reopening. Redo Step 1 and open a fresh terminal.
- **`wrangler: command not found`** → run commands with `npx wrangler ...` (the
  `npx` is important), from inside the project folder.
- **Login page error / can't create admin** → make sure Step 8 (migrate remote)
  finished without errors; re-run it.
- **R2 bucket command refused** → enable R2 once in the Cloudflare dashboard
  (Step 7), then rerun.
- Stuck on any step? Copy the exact message you see and send it to me.

---

## What's next (after you confirm Stage 2 works)

1. **Stage 3 — Modules:** RPI (shared) → RPH EDU → RPH OT → BBM, with the form
   editor, weekly jadual, and auto-save.
2. **Import your existing data** into the new database (the 84 students, 22
   accounts, 21 RPH EDU, 20 RPH OT, 85 BBM + files) — done once the module tables
   are wired to screens.
3. **Review + PDF**, **Export/Backup-all**, then final polish.
