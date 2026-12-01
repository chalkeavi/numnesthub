# NumNestHub

Source for **numnesthub.com**: free calculators (finance, fitness, everyday tools) plus the Bhishi group manager.

- Plain static site, no framework. Everything is in `site/`.
- `site/assets/calcs.js` is the single registry of calculators (inputs, formula, SEO copy, FAQs). Add a calculator there.
- `node scripts/build.mjs` regenerates every HTML page, `sitemap.xml` and `robots.txt` from that registry. Commit the output.
- Each calculator has its own crawlable URL (`/finance/compound-interest/`, `/fitness/bmi/`, `/tools/percentage/` …). The Calculators grid opens them in place with an animation, but every page also works on a direct visit.

## Run locally
```
npm run setup   # first time only
npm run dev     # opens http://localhost:5173/ – NumNestHub home, with Bhishi under /bhishi/
```
One dev server runs the whole site: the calculators as static pages, and Bhishi (in the menu) with live reload.
After editing `site/assets/calcs.js`, run `npm run build` to regenerate the pages.

## Deploy (Cloudflare Pages, free)
Step-by-step guide: [DEPLOY.md](DEPLOY.md). In short: build command `cd bhishi && npm ci && npm run build:hub`, output directory `site`, plus the Supabase and Brevo settings listed there.

## Bhishi
- Bhishi is one section of NumNestHub. Its React source sits in `bhishi/` because it is the only part that needs a build step. `npm run build:hub` there rebuilds `site/bhishi/`. Don't edit `site/bhishi/` by hand, and `scripts/build.mjs` deliberately leaves it alone.
- Database: `bhishi/supabase/migrations/`. Security model: `bhishi/README.md`.
- Group pages (`/bhishi/dashboard/<id>`) are served by the rewrite in `site/_redirects`.
- Emails: `functions/api/send-email.js` (invites, reminders, winners via Brevo). Login codes are sent by Supabase Auth.
- Without Supabase settings, Bhishi runs in demo mode (data in the browser, emails in a local test outbox).
