# NumNestHub

Source for **numnesthub.com**: free calculators (finance, fitness, everyday tools) plus the Bhishi group manager.

- Plain static site, no framework. Everything is in `site/`.
- `site/assets/calcs.js` is the single registry of calculators (inputs, formula, SEO copy, FAQs). Add a calculator there.
- `node scripts/build.mjs` regenerates every HTML page, `sitemap.xml` and `robots.txt` from that registry. Commit the output.
- Each calculator has its own crawlable URL (`/finance/compound-interest/`, `/fitness/bmi/`, `/tools/percentage/` …). The Calculators grid opens them in place with an animation, but every page also works on a direct visit.

## Run locally
```
node scripts/build.mjs
cd site && python3 -m http.server 4173   # open http://localhost:4173
```

## Deploy (Cloudflare Pages, free)
Create a Pages project from this repo with **no build command** and **output directory `site`**, then add the custom domain `numnesthub.com`.

## Bhishi
`site/bhishi/` is the **built** Bhishi app. Its source lives in the separate `BhishiPay` project (React + Vite).
To update it, run `npm run build:hub` inside `BhishiPay/`; that rebuilds straight into `site/bhishi/`. Don't edit the files here by hand, and `scripts/build.mjs` deliberately leaves this folder alone.

- Group pages (`/bhishi/dashboard/<id>`) are served by the rewrite in `site/_redirects`.
- Emails (invites, login codes, reminders, winners) go through the Pages Function `functions/api/send-email.js` using Brevo's free tier. In Cloudflare Pages → Settings → Variables and Secrets add `BREVO_API_KEY` (secret), `SENDER_EMAIL`, `SENDER_NAME`.
- Run everything locally, including emails: put those three values in a `.dev.vars` file here (gitignored), then `npx wrangler pages dev site`.
- Data is still kept in each browser until Supabase is connected.
