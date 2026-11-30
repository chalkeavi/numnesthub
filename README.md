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
`/bhishi/` is a placeholder until the existing Bhishi app is moved in. It will use Supabase (free tier).
