# blogai — auto.bbss.to

AI-nieuws automatisch geschreven als **heel korte blogs**. Elke uur scant een
Cloudflare Worker vijf internationale AI-bronnen, schrijft per nieuwsbericht een
kort Nederlands blogbericht (Workers AI, geen API-key nodig) en publiceert
alles op **auto.bbss.to**.

## Hoe het werkt

```
Cron (elk uur)
  -> RSS/Atom-feeds ophalen (src/feeds.ts)
  -> dedupe + opslaan in D1 (tabel posts)
  -> Workers AI schrijft 2–3 zinnen per bericht (src/summarize.ts)
  -> blogpagina, RSS-feed en JSON-API geserveerd door dezelfde Worker
```

- **Pagina:** `https://auto.bbss.to/` — de 50 nieuwste korte blogs
- **RSS:** `https://auto.bbss.to/feed.xml`
- **API:** `https://auto.bbss.to/api/posts?limit=30`
- **Handmatige run** (optioneel): `POST /admin/run` met header
  `Authorization: Bearer <ADMIN_TOKEN>` — stel de secret `ADMIN_TOKEN` in via
  het Workers-dashboard (Settings → Variabelen → geheimen) als je dit wilt.

## Al ingericht (hoef je niet meer te doen)

- **D1-database** `auto-nieuws` bestaat (regio WEUR):
  id `cd4efe39-dfd0-4dbf-b777-9041d65c17c9`, schema al toegepast (`schema.sql`).
- **wrangler.jsonc** staat klaar met cron, D1-binding, AI-binding en custom
  domain `auto.bbss.to` (Cloudflare zet het DNS-record automatisch bij deploy).
- De Worker heet `auto-nieuws` (onafhankelijk van de reponaam `blogai`).

## Eenmalige installatie (alleen via browser)

1. **Repo**: dit is de repo `BBsSolutions-Hosting-FreemiumApps/blogai`.
2. **Zone-check**: het domein `bbss.to` moet als zone in hetzelfde
   Cloudflare-account staan (Websites → Domeinen). Zo niet, eerst toevoegen;
   de deploy maakt dan het DNS-record voor `auto` zelf aan.
3. **Workers Builds verbinden**: in het Cloudflare-dashboard →
   Workers & Pages → Create → Workers → **Import a repository** →
   `blogai` kiezen → Build-instellingen op standaard laten
   (install: `npm install`, deploy: `npx wrangler deploy`).
   Daarna deployt elke push naar `main` automatisch.

Na de eerste deploy duurt het maximaal een uur voordat de eerste korte
blogs verschijnen (de cron draait om het hele uur).

## Beheer

- **Bronnen aanpassen:** bewerken in `src/feeds.ts` (naam + feed-URL; optioneel
  `keywords` om een algemendef feed op AI te filteren). Push naar `main` = live.
- **Toon of toon:** elke samenvatting is 2–3 zinnen; de prompt staat in
  `src/summarize.ts`. Model: ``@cf/meta/llama-3.3-70b-instruct-fp8-fast` met
  fallback naar `@cf/meta/llama-3.1-8b-instruct`.
- **Bewaartijd:** berichten ouder dan 90 dagen worden automatisch verwijderd.
- **Prijzen:** alles draait binnen de gratis tiers van Workers, D1 en
  Workers AI bij een normaal nieuwsvolume.

## Stack

Cloudflare Workers · D1 · Workers AI · Cron Triggers · TypeScript (strict) ·
geen runtime-dependencies.
