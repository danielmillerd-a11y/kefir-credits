# 🍏 Kefir Credits

A small web app for the **Appleseed Brewing Collective**. It keeps a shared, friendly memory of who has given what to the circle (apples, brew-day hands, bottles, rides, skills) and who has taken kefir home.

It is **not** a store and **not** a currency. Credits are a thank-you ledger, and negative balances are welcome ("paying it forward").

- **Members** sign in with their name and a 4-number PIN. They can see their credits and history, send in what they gave (an admin approves it), and set kefir aside from a ready batch.
- **Admins** can do all of that for anyone. They also approve entries, add people, run batches, edit the value guide, and download the whole ledger as a spreadsheet (CSV).

---

## Contents

1. [Try it on your computer (or in Codespaces)](#1-try-it-on-your-computer-or-in-codespaces)
2. [Put it on the internet (Vercel + Neon, both free)](#2-put-it-on-the-internet-vercel--neon-both-free)
3. [Everyday admin tasks](#3-everyday-admin-tasks)
4. [Changing the app](#4-changing-the-app)
5. [Where everything lives](#5-where-everything-lives)
6. [Troubleshooting](#6-troubleshooting)

---

## Why Postgres on Neon?

Your earlier SQLite setup stored the database as a file next to the code. Free hosts like Vercel don't keep files between deploys, so the data kept vanishing. Neon is a free, hosted Postgres database that you connect to with a single web address (`DATABASE_URL`). Your laptop, Codespaces and Vercel all connect to the same kind of database, and there's no server for you to look after. The only catch: if nobody has used the app for a while, Neon goes to sleep, so the first page load after a quiet spell takes about a second longer.

---

## 1. Try it on your computer (or in Codespaces)

You'll need **Node.js 20 or newer**. Codespaces already has it. On a laptop, install the "LTS" version from <https://nodejs.org>. To check, open a terminal and run `node -v`.

### Step 1: Get a free database (5 minutes)

1. Go to <https://neon.tech> and sign up. "Continue with GitHub" is easiest.
2. Click **New Project**. Name it `kefir-credits`. Pick the region closest to Victoria (e.g. *AWS US West (Oregon)*).
3. On the project dashboard, click **Connect**. Copy the connection string. It looks like:
   `postgresql://neondb_owner:abc123@ep-cool-name-123456-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require`

> 💡 **Tip:** In Neon you can make a **branch** (Branches → New branch, e.g. `dev`). It's a free copy of the database. Use the `dev` branch's connection string on your computer and the `main` one for the live app. Then playing around never touches real data.

### Step 2: Get the code and install it

In a terminal (in Codespaces: **Terminal → New Terminal**):

```bash
git clone https://github.com/YOUR-USERNAME/kefir-credits.git
cd kefir-credits
npm install
```

(If you're already inside the project in Codespaces, skip the first two lines.)

### Step 3: Tell the app where the database is

```bash
cp .env.example .env
```

Open the new `.env` file and fill in two lines:

```
DATABASE_URL="paste-the-Neon-connection-string-here"
SESSION_SECRET="paste-a-long-random-string-here"
```

To make a good `SESSION_SECRET`, run this and paste what it prints:

```bash
openssl rand -base64 32
```

> 🔒 `.env` holds your passwords. It's already in `.gitignore`, so it will never be committed to GitHub. Keep it that way.

### Step 4: Create the tables and add sample data

```bash
npm run db:migrate   # creates the tables
npm run db:seed      # adds sample people, batches and gifts
```

### Step 5: Start it

```bash
npm run dev
```

Open <http://localhost:3000>. In Codespaces, a pop-up offers **Open in Browser**. You can also open the **Ports** tab and click the globe next to port 3000.

**Sample sign-ins:**

| Name  | PIN  | Role   |
|-------|------|--------|
| Jared | 1111 | admin  |
| Robin | 2222 | admin (rename this one to yourself!) |
| Maya, Theo, Priya, Gus | 1234 | members |

Press `Ctrl + C` in the terminal to stop the app.

> 📱 **See it on your phone:** In Codespaces, open the **Ports** tab, right-click port 3000 → **Port Visibility → Public**, then open that address on your phone.

---

## 2. Put it on the internet (Vercel + Neon, both free)

### Step 1: Put the code on GitHub

If it isn't there already, create an empty repository on GitHub called `kefir-credits`, then:

```bash
git remote add origin https://github.com/YOUR-USERNAME/kefir-credits.git
git push -u origin main
```

### Step 2: Create the Vercel project

1. Go to <https://vercel.com> and sign up with GitHub.
2. Click **Add New… → Project**, find `kefir-credits`, and click **Import**.
3. Open **Environment Variables** and add two:
   - `DATABASE_URL`: your Neon connection string (the **main** branch, not `dev`)
   - `SESSION_SECRET`: a **new** random string from `openssl rand -base64 32`. Don't reuse your local one.
4. Click **Deploy**.

Each deploy creates or updates the database tables for you before the app goes live. The build command runs `drizzle-kit migrate` first, so you never have to do it by hand.

> Alternative: instead of pasting `DATABASE_URL`, you can open your Vercel project → **Storage → Neon → Create** and Vercel sets `DATABASE_URL` for you. Either way works.

### Step 3: Make yourself the first admin

The live database starts empty. Nobody can sign in yet, and you **don't** want sample data in it. On your computer, temporarily point `.env` at the **main** (live) database, then run:

```bash
npm run create-admin -- "Your Name" 1234
npm run create-admin -- "Jared" 5678
```

(Use your own PINs.) The first run also fills in a starter value guide (brew-day help, apples, bottles, kefir sizes…), so the forms have buttons straight away. Then switch `.env` back to your `dev` branch.

Open your Vercel address (something like `kefir-credits.vercel.app`), sign in, and go to **Admin corner → Value guide** and **People** to set things up.

### Step 4: Updating the live app later

Commit and push to GitHub. Vercel redeploys automatically in about a minute.

```bash
git add -A
git commit -m "Describe what you changed"
git push
```

---

## 3. Everyday admin tasks

Everything below happens inside the app, signed in as an admin. Tap **🍂 Admin corner** on the home page.

| I want to… | Where |
|---|---|
| Approve what people sent in | Admin corner → *Waiting for a nod*. You can change the credits before approving. |
| Hand over kefir someone set aside | Same list → **✓ Handed over**. **Decline** puts the kefir back in the batch. |
| Log a gift for someone | **I gave** tab. Admins get a "Who gave?" picker, and entries are approved instantly. |
| Fix a mistake | Admin corner → *Recently logged* → **Remove**, then log it again. |
| Add a friend | Admin corner → **People** → *Add someone*. Tell them their name and PIN. |
| Someone forgot their PIN | People → tap their name → type a new PIN → Save. |
| Change credit values | Admin corner → **Value guide** |
| Start a batch / mark it ready / gone | **Batches** tab → *New batch*, or open a batch → *Edit this batch* |
| Correct the litres left (spills, tastings) | Edit the batch → *Litres left* |
| Back up everything | Admin corner → **Download ledger** (a CSV that opens in Excel, Numbers or Google Sheets) |

**Locked out?** After 5 wrong PINs in a row, that person has to wait 10 minutes. If *both* admins forget their PINs, run `npm run create-admin -- "Your Name" 1234` against the live database (see section 2, step 3). It resets the PIN for an existing name.

---

## 4. Changing the app

The code is meant to be readable. Each file starts with a comment explaining what it does.

**Words and text**: Search for the sentence you want to change (in VS Code / Codespaces: `Ctrl+Shift+F`) and edit it. Most text is in `src/app/**/page.tsx` files.

**Colours**: Edit the colour codes at the top of `src/app/globals.css`. The whole app follows them (e.g. `--color-apple` is the red, `--color-leaf` the green).

**Fonts**: In `src/app/layout.tsx`. Any font from <https://fonts.google.com> works the same way.

**Changing the database** (adding a field, a new table):

1. Edit `src/db/schema.ts`.
2. Run `npm run db:generate`. This writes a new SQL file into the `drizzle/` folder.
3. Run `npm run db:migrate` to apply it to your dev database.
4. Commit the new `drizzle/` file along with your code. Vercel applies it to the live database on the next deploy.

> Never edit or delete old files in `drizzle/`. They're the history of your database.

**Peek inside the database**: `npm run db:studio` opens a spreadsheet-like view of all tables in your browser.

### Ideas for later (the design already leaves room for them)

- **Gratitude notes in the feed**: add a `gratitude` text column to `entries` in `schema.ts`, add a text box to `src/app/give/GiveForm.tsx`, and show it in `src/components/EntryLine.tsx`.
- **Batch R&D notes** (brix, pH, temps, timings): add a `batch_readings` table with `batch_id`, `taken_at`, `brix`, `ph`, `temp_c` and `note`, plus a small form on the admin batch page.
- **Brew-day sign-up**: add a `brew_days` table (date, place, spots) and a `brew_day_signups` table (brew day + member), plus a page listing upcoming brew days with a big "I'm in" button.

---

## 5. Where everything lives

```
src/
  app/                    ← each folder is a page (the folder name is the web address)
    page.tsx              ← home: your credits, big buttons, what's ready, activity feed
    login/                ← name + PIN keypad
    give/                 ← "I gave something" form (+ actions.ts: saving it)
    take/                 ← "Take home kefir" form (+ actions.ts: saving it)
    batches/              ← batch list and batch pages
    members/              ← the circle and each person's history
    me/                   ← shortcut to your own history
    admin/                ← admin-only pages (+ actions.ts: everything admins can change)
      export/route.ts     ← the CSV download
    photos/[id]/route.ts  ← shows a contribution photo
    globals.css           ← colours and reusable styles (btn-primary, card, field…)
    layout.tsx            ← header, fonts and bottom tabs around every page
  components/             ← reusable pieces (bottom nav, balance, history line, forms)
  db/
    schema.ts             ← the database tables  ⭐ start here
    index.ts              ← the database connection
    seed.ts               ← sample data (npm run db:seed)
    starter-guide.ts      ← the default value guide for a fresh database
    create-admin.ts       ← make/reset an admin (npm run create-admin)
  lib/
    auth.ts               ← sign-in cookie and "is this person an admin?" checks
    ledger.ts             ← balances, history and the activity feed
    format.ts             ← friendly numbers and dates ("4 hours", "Dec 6")
drizzle/                  ← database migration files (generated, don't edit)
```

**How credits work:** every gift and take-home is one row in the `entries` table. Your credits = approved gifts − approved take-homes. Pending and declined entries don't count. When someone sets kefir aside, the litres come out of the batch straight away (so two people can't claim the last bottle). If an admin declines the request, the kefir goes back.

**Photos** are shrunk on the phone to about 100 KB, then stored in the database. There's no separate photo service to set up.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Run the app on your computer at localhost:3000 |
| `npm run build` | Update database tables, then build the live version (Vercel runs this) |
| `npm run db:migrate` | Apply new database changes |
| `npm run db:generate` | Create a migration after editing `schema.ts` |
| `npm run db:seed` | Wipe the database and fill it with sample data (refuses if there's real data, unless you add `-- --force`) |
| `npm run db:studio` | Browse the database in your browser |
| `npm run create-admin -- "Name" 1234` | Create an admin or reset an admin's PIN |
| `npm run typecheck` | Check the code for mistakes without running it |

### What it's built with

[Next.js](https://nextjs.org) 16 (App Router) · TypeScript · [Tailwind CSS](https://tailwindcss.com) 4 · [Drizzle ORM](https://orm.drizzle.team) · Postgres ([Neon](https://neon.tech)) · `bcryptjs` (hashing PINs) · `jose` (the sign-in cookie). That's the whole list.

> This Next.js version turns on **Cache Components**. That's why every data page folder has a tiny `loading.tsx` file (it shows "Stirring the crock…" while data loads). If you add a new page that reads from the database, copy `loading.tsx` into its folder too. Otherwise `npm run dev` shows a red "uncached data" warning.

---

## 6. Troubleshooting

**"DATABASE_URL is missing"**: You haven't created `.env` (section 1, step 3). On Vercel, check Project → Settings → Environment Variables, then redeploy.

**"SESSION_SECRET is missing or too short"**: Same fix. It needs to be at least 16 characters; use `openssl rand -base64 32`.

**The Vercel build fails at "migrations"**: `DATABASE_URL` is wrong or missing on Vercel. Copy it again from Neon's **Connect** button.

**`npm run db:seed` says the database already has entries**: That's a safety catch so you don't wipe real data. If you're sure (e.g. on your `dev` branch), run `npm run db:seed -- --force`.

**Everyone got signed out**: Changing `SESSION_SECRET` signs everyone out. That's expected. They sign in again with their PINs.

**First page load is slow**: Neon was asleep. It wakes up in about a second.
