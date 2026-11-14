# nieuws-motor — de AI-redactie achter auto.bbss.to

Achtergrond-Worker die AI-nieuws automatisch verzamelt, herschrijft als
**heel korte Nederlandse blogberichten** en publiceert als berichten in
**EmDash** (de hoofdsite op auto.bbss.to).

``` 
Cron (elk uur)
  -> RSS/Atom-feeds ophalen (src/feeds.ts)
  -> dedupe + opslaan in D1 (tabel posts)
  -> Workers AI schrijft 2–3 zinnen per bericht (src/summarize.ts)
  -> publiceren in EmDash via de REST API (src/emdash.ts)
  -> verschijnt op auto.bbss.to/nieuws
```

## Eigen Workers-project

Deze Worker hoort bij de repo `BBsSolutions-Hosting-FreemiumApps/blogai`
maar deployt via een **eigen Workers Builds-project** — een project
deployt op precies één Worker (genoemd naar het project):

- **Projectnaam:** `blogai-nieuws`
- **Repository:** `blogai`, branch `main`, **Root directory: `news-worker`**
- **Deploy command:** `npx wrangler deploy` (standaard)
- De Worker draait daarna als `blogai-nieuws` op
  `blogai-nieuws.<account>.workers.dev` met cron `0 * * * *`.

## Eigen endpoints (op blogai-nieuws.&lt;account&gt;.workers.dev)

- **Fallback-pagina:** `/` — de 50 nieuwste korte blogs
- **JSON-API:** `/api/posts?limit=30`
- **RSS:** `/feed.xml`
- **Handmatige run** (alleen met secret `ADMIN_TOKEN`):
  `POST /admin/run` met header `Authorization: Bearer <ADMIN_TOKEN>`

## Secrets en vars (Workers-dashboard → blogai-nieuws → Settings)

- `EMDASH_BASE_URL` (var, staat al in wrangler.jsonc): `https://auto.bbss.to`
- `EMDASH_COLLECTION` (var, staat al in wrangler.jsonc): `ai_nieuws`
- `EMDASH_TOKEN` (**secret**): EmDash API-token met minimaal de scopes
  `content:create` en `content:publish` (aan te maken in de EmDash-admin
  via Settings → API tokens). Zonder deze secret publiceert de Worker
  niets in EmDash; samenvatten blijft dan gewoon werken.
- `ADMIN_TOKEN` (optionele **secret**): voor handmatige runs.

## Beheer

- **Bronnen aanpassen:** `src/feeds.ts` — push naar `main` = live.
- **Prompt/model:** `src/summarize.ts` (Llama 3.3 70B met fallback).
- **Schema:** de emdash_*-kolommen voegt de Worker bij de eerste run zelf
  toe; `schema.sql` is de referentie.
- Berichten in EmDash blijven als archief staan; de eigen D1 ruimt na 90 dagen op.

## Al ingericht

- **D1-database** `auto-nieuws` (regio WEUR):
  id `cd4efe39-dfd0-4dbf-b777-9041d65c17c9`, basisschema toegepast.
- Cron `0 * * * *`, AI-binding, workers.dev-route.
