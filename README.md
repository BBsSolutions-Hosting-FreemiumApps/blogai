# blogai — auto.bbss.to

Eén repo, één site: het **portfolio van Ben TurnOK** op
**auto.bbss.to**, gebouwd met [EmDash](https://emdashcms.com/) (Cloudflares
open-source CMS, de "spiritual successor to WordPress") — met daarin
genest een **automatische AI-nieuwssectie** die zichzelf bijhoudt.

## Wat staat waar

```
/                     EmDash-site (Astro + Workers): het portfolio
  src/pages/nieuws/   AI-nieuws: overzicht + detailpagina's
  seed/seed.json     Schema + contenttypes (pages, ai_nieuws) + menu's
  wrangler.jsonc      Worker "ben-portfolio", custom domain auto.bbss.to,
                      D1 "ben-portfolio" + R2 "ben-portfolio-media"
/news-worker/         Achtergrond-Worker "auto-nieuws" (de AI-redactie)
  src/feeds.ts        RSS-bronnen
  src/summarize.ts    Workers AI schrijft 2–3 zinnen per bericht
  src/emdash.ts       Publiceert in EmDash via de REST API
  wrangler.jsonc      Cron elk uur, D1 auto-nieuws, workers.dev-route
```

Beide Workers deployen samen: `npm run deploy` (of de Workers Builds
deploy-opdracht) bouwt de Astro-site, deployt de hoofdsite én de
nieuws-motor. Elke push naar `main` = automatisch live.

## Hoe de nieuwsstroom werkt

1. De nieuws-motor haalt elk uur de RSS-bronnen op (`news-worker/src/feeds.ts`).
2. Workers AI herschrijft elk bericht als kort Nederlands blogbericht.
3. Elk bericht wordt via de EmDash REST API gepubliceerd in de collectie
   `ai_nieuws` en verschijnt op **auto.bbss.to/nieuws**.
4. In de EmDash-admin (Settings → API tokens) maak je een token met de
   scopes **content:create** en **content:publish**; die zet je als
   secret `EMDASH_TOKEN` op de Worker `auto-nieuws`. Zonder token wordt
   er niets gepubliceerd; samenvatten blijft gewoon werken.

## Eenmalige installatie (browser)

1. **Workers Builds verbinden**: Cloudflare-dashboard → Workers & Pages →
   Create → Workers → **Import repository** → repo `blogai`, branch `main`.
2. **Build-instellingen**:
   - Build command: `npm run build`
   - Deploy command: `npm run deploy`
   (Install laat je op de door Cloudflare aanbevolen standaard staan —
   de repo gebruikt pnpm.)
3. **Deploy** — de eerste deploy maakt de Workers, de D1-database
   `ben-portfolio` en de R2-bucket `ben-portfolio-media` automatisch aan,
   plus het custom domain **auto.bbss.to** (zone `bbss.to` moet in
   hetzelfde account staan).
4. **Setup-wizard**: open `https://auto.bbss.to/_emdash/admin` en rond de
   wizard af (beheerdersaccount met passkey; de seed met het portfolio-
   schema en de ai_nieuws-collectie wordt automatisch toegepast).
5. **API-token maken** (EmDash-admin → Settings → API tokens) en als
   secret `EMDASH_TOKEN` zetten op de Worker `auto-nieuws`
   (Workers & Pages → auto-nieuws → Settings → Variables and Secrets).
   Optioneel: `ADMIN_TOKEN` voor handmatige runs
   (`POST https://auto-nieuws.<account>.workers.dev/admin/run`).

## Content beheren

- **Portfolio-pagina's**: in de EmDash-admin via de visuele editor
  (modulaire blokken: hero, features, pricing, FAQ, contact...).
- **AI-nieuws**: komt vanzelf binnen; alles is in de admin aan te passen,
  te onpublishen of te verwijderen. De nieuws-motor vult aan, de redactie
  (mens of AI-agent) blijft de baas.
- **Bronnen/prompt**: `news-worker/src/feeds.ts` en `news-worker/src/summarize.ts`.

## Lokaal ontwikkelen

```bash
npm install
npm run dev        # http://localhost:4321 (admin: /_emdash/admin)
```
