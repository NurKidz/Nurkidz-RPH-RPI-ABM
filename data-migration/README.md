# Data migration — import your existing records

This loads your real data into the **live** database. Run these from the project
folder (the same place you run `npm run deploy`). Nothing is deleted.

## What's here
- `import_students.sql` — 84 students
- `import_accounts.sql` — 22 staff accounts (21 educators + principal)
- `TEMP_PASSWORDS.csv` — the temporary password for each staff member

## Step 1 — Import students
```
npx wrangler d1 execute nurkidz --remote --file=data-migration/import_students.sql
```
Type `y` to confirm.

## Step 2 — Import accounts
```
npx wrangler d1 execute nurkidz --remote --file=data-migration/import_accounts.sql
```
Type `y` to confirm.

## Step 3 — Check it worked
Open your site. The **Dashboard** should now show **84 students** and **22 accounts**,
and the **Murid** page should list all students.

## Step 4 — Give staff their passwords
Open `TEMP_PASSWORDS.csv`. Each row has a staff member's **user_id** and a
**temporary password**. Share each person's login privately. On first login they
should open **Akaun Saya → Tukar Kata Laluan** and set their own password.

> Keep `TEMP_PASSWORDS.csv` private and delete it after you've handed out the
> passwords. It is already git-ignored so it won't go to GitHub.

## Step 5 — Import the RPH EDU & RPH OT records (Stage 3b)
```
npx wrangler d1 execute nurkidz --remote --file=data-migration/import_rph_edu.sql
npx wrangler d1 execute nurkidz --remote --file=data-migration/import_rph_ot.sql
```
Type `y` for each. Then open a student (**Murid → pick a student**) and use the
**RPH EDU / RPH OT** tab → **Lihat** to view the full record (jadual, mind-map
converted to text, fields and slot tables). 21 RPH EDU + 20 RPH OT records.

## Notes
- The admin account you created during setup is **separate** and still works.
- The old principal (`PENGETUA_NURKIDZ`) is imported with the **Pengetua** role
  (it also has a temporary password in the CSV).
- Re-running these files is safe — existing rows are skipped (INSERT OR IGNORE).
- Your **RPH EDU, RPH OT, RPI records and BBM files** are imported in the next
  stages, together with the screens that display them.
