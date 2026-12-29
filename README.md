# blogai — auto.bbss.to

Eén repo, één site: het **portfolio van Ben TurnOK** op
**auto.bbss.to**, gebouwd met [EmDash](https://emdashcms.com/) (Cloudflares
open-source CMS, de "spiritual successor to WordPress") — met daarin
genest een **automatische AI-nieuwssectie** die zichzelf bijhoudt.

## Wat staat waar

![Preview](preview.png)


```
/                     EmDash-site (Astro + Worker "blogai"): het portfolio
  src/pages/nieuws/   AI-nieuws: overzicht + detailpagina's
  seed/seed.json     Schema + contenttypes (pages, ai_nieuws) + menu's
  wrangler.jsonc      Custom domain auto.bbss.to, D1 ben-portfolio,
                      R2 ben-portfolio-media, onderhoudscron
/news-worker/         De nieuws-motor — EIGEN Workers-project (zie hieronder)
  src/feeds.ts        RSS-bronnen
  src/summarize.ts    Workers AI schrijft 2–3 zinnen per bericht
  src/emdash.ts       Publiceert in EmDash via de REST API
  wrangler.jsonc      Cron elk uur, D1 auto-nieuws, workers.dev-route
```

## Belangrijk: twee Workers Builds-projecten

Een Workers Builds-project deployt op **één** Worker (genoemd naar het
project; het build-token staat alleen die ene toe). Daarom draaien de
site en de nieuws-motor als **twee projecten op dezezelfde repo**:

1. **Project `blogai`** (hoofdproject, root directory `/`):
   Build command `npm run build`, Deploy command `npm run deploy`.
   Deployt de EmDash-site op Worker `blogai` = **auto.bbss.to**.
2. **Project `blogai-nieuws`** (Root directory `news-worker`):
   Deploy command `npx wrangler deploy` (standaard).
   Deployt de nieuws-motor op Worker `blogai-nieuws` met cron elk uur.

Wijzigingen aan de root (site) triggeren alleen project 1; wijzigingen in
`news-worker/` triggeren alleen project 2 (pas op: Workers Builds ziet
een push naar main als trigger voor beide — een site-build raakt de
nieuws-Worker niet en omgekeerd).

## Hoe de nieuwsstroom werkt

1. De nieuws-motor haalt elk uur de RSS-bronnen op (`news-worker/src/feeds.ts`).
2. Workers AI herschrijft elk bericht als kort Nederlands blogbericht.
3. Elk bericht wordt via de EmDash REST API gepubliceerd in de collectie
   `ai_nieuws` en verschijnt op **auto.bbss.to/nieuws**.
4. In de EmDash-admin (Settings → API tokens) maak je een token met de
   scopes **content:create** en **content:publish**; die zet je als
   secret `EMDASH_TOKEN` op de Worker `blogai-nieuws`. Zonder token wordt
   er niets gepubliceerd; samenvatten blijft gewoon werken.

## Eenmalige installatie (browser)

1. **Project blogai**: Workers & Pages → Create → Workers → Import
   repository → repo `blogai`, branch `main`, root `/`;
   Build command `npm run build`, Deploy command `npm run deploy` → Deploy.
   De eerste deploy maakte D1 `ben-portfolio` + R2 `ben-portfolio-media`
   automatisch aan, plus custom domain **auto.bbss.to**.
2. **Setup-wizard**: open `https://auto.bbss.to/_emdash/admin` en rond de
   wizard af (beheerdersaccount met passkey; de seed met portfolio-schema
   en de ai_nieuws-collectie wordt automatisch toegepast).
3. **Project blogai-nieuws**: Workers & Pages → Create → Workers → Import
   repository → repo `blogai`, **Root directory `news-worker`**,
   Deploy command `npx wrangler deploy` → Deploy. De nieuws-motor draait
   daarna op `blogai-nieuws.<account>.workers.dev` met cron elk uur.
4. **API-token** (EmDash-admin → Settings → API tokens, scopes
   content:create + content:publish) als secret `EMDASH_TOKEN` zetten op
   Worker `blogai-nieuws` (Workers & Pages → blogai-nieuws → Settings →
   Variables and Secrets). Optioneel: `ADMIN_TOKEN` voor handmatige runs
   (`POST https://blogai-nieuws.<account>.workers.dev/admin/run`).

## Content beheren

- **Portfolio-pagina's**: in de EmDash-admin via de visuele editor
  (modulaire blokken: hero, features, pricing, FAQ, contact...).
- **AI-nieuws**: komt vanzelf binnen; alles is in de admin aan te passen,
  te onpublishen of te verwijderen.
- **Bronnen/prompt**: `news-worker/src/feeds.ts` en `news-worker/src/summarize.ts`.

## Lokaal ontwikkelen

```bash
npm install
npm run dev        # http://localhost:4321 (admin: /_emdash/admin)
```
