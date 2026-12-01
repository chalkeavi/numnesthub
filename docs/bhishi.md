# BhishiPay – Smart Group Savings

A modern, zero-friction **Bhishi / Chit Fund** management web app built with **React + Vite + Zustand**, featuring a dual-mode database layer (local `localStorage` for instant testing, **Supabase** for production) and WhatsApp invite/reminder integration.

---

## 🏠 Where this runs
This app is served at **numnesthub.com/bhishi/** inside the NumNestHub site. It is part of the single NumNestHub project: source in `src/bhishi/`, database in `supabase/`, and `npm run build` builds it into `site/bhishi/`. Locally, `npm run dev` serves it at `http://localhost:5173/bhishi/`.

## ✨ Features
- **Two doors on the home page**: *Create a new Bhishi* or *Log in to an existing Bhishi*.
- **Three ways in, no passwords**:
  - the member's **personal link** from the invite email (opens their group, then asks for their email and a one-time code),
  - their **personal Bhishi code** (e.g. `K7MQ-3XPA`), or
  - their **email + a 6-digit one-time code** sent by email. If that email is in several Bhishis, they pick one from a list marked Active / Inactive.
- **Admins**: the creator is always an admin and can tick other members as admins. Only admins see the draw.
- **Spin-the-wheel draw**: opens on the draw date, contains only members who haven't won, names flick past the pointer live, then confetti and winner emails.
- **Ledger layout**: winners on top of the sidebar, members still to win below, reminders for admins.
- **Automatic emails**: invites (link + code), one-time login codes, reminders, winner announcements. Free via Brevo (see below); without it they go to a local test outbox and the login code is shown on screen.
- **Supabase-ready**: leave `VITE_SUPABASE_URL` empty for localStorage, or add credentials to use Postgres.

## 🔒 Security model

- **Demo mode (no Supabase)** keeps everything in one browser's localStorage, so its login codes and admin checks are only for show. Use it to try the app, never for a real group.
- **Supabase mode** is the real one:
  - Login codes come from **Supabase Auth** (`signInWithOtp`), which creates, emails, rate-limits and checks them. A personal Bhishi code starts an anonymous Supabase session that the database links to that member, with 10 tries an hour.
  - **Row Level Security** lets a user read only the groups they belong to. Nobody writes tables directly: creating a group, recording a draw and withdrawing go through database functions that check the caller is an admin, the draw date has passed and the winner hasn't won before.
  - Link tokens and Bhishi codes sit in `member_secrets`, which browsers can never read. A member only ever gets their own keys.
  - To create a group, the creator first proves they own their email. Up to 5 new groups a day, 50 members each. Names can't contain links or phone numbers, since they appear in emails.
  - `/api/send-email` builds every email itself from the database. It accepts only "send invites / reminders / winner news for group X" from a signed-in admin. Limits are 3 invites and 1 reminder per member a day, winner news once per draw, and 200 emails per group a day.

`supabase/migrations/001_initial.sql` holds all of this. Its header lists the Supabase dashboard settings it needs.

---

## 🚀 Local Development

```bash
npm install
npm run dev
```

---

## 🗄️ Connect Supabase (Optional)

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/migrations/001_initial.sql`.
3. In **Authentication**: turn on **Email** and **Anonymous sign-ins**, put `{{ .Token }}` in the **Magic link** and **Confirm signup** email templates (new users get the second one) so they carry the 6-digit code, and set **SMTP** to your Brevo SMTP login. (Leave Captcha off for now: the app does not send a captcha token yet.)
4. Copy `.env.example` to `.env` and fill in:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

---

## 📧 Turn On Real Emails (free, Brevo)

Real emails need Supabase, because the server looks up members and admins in the database. Without Supabase, every email goes to the local test outbox.

**Locally:** put these in `.dev.vars`: `BREVO_API_KEY=`, `SENDER_EMAIL=`, `SENDER_NAME=`, `SUPABASE_URL=`, `SUPABASE_SERVICE_ROLE_KEY=`, `APP_URL=http://localhost:5173/bhishi`. Then `npm run dev` sends real emails through the same function the live site uses. (`npm run preview` builds and runs the full Cloudflare runtime on port 8788, to test exactly as deployed.)

**On Cloudflare:**

1. Sign up at [brevo.com](https://www.brevo.com) (free plan) and verify a sender email under **Senders, Domains & Dedicated IPs**.
2. Create an API key under **SMTP & API → API Keys**.
3. In Cloudflare Pages → your project → **Settings → Variables and Secrets** add:
   - secrets: `BREVO_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - plain: `SENDER_EMAIL` (the verified sender), `SENDER_NAME` (e.g. BhishiPay), `SUPABASE_URL`, `APP_URL=https://numnesthub.com/bhishi`
   - for the build: `VITE_EMAIL_ENDPOINT=/api/send-email`, `VITE_APP_URL=https://numnesthub.com`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
4. Redeploy. The `functions/` folder is deployed automatically with the site.

---

## ☁️ Deploy

Bhishi ships as part of the numnesthub Cloudflare Pages project. See `DEPLOY.md` at the repo root for the step-by-step guide.
