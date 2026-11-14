/**
 * auto.bbss.to — AI-nieuws automatisch geschreven als korte blogs.
 *
 * Cron (elk uur): RSS-bronnen ophalen -> nieuwe items in D1 ->
 * per item via Workers AI een kort Nederlands blogbericht schrijven.
 * Dezezelfde Worker serveert de blogpagina, de RSS-feed en een JSON-API.
 */
import { FEEDS } from "./feeds";
import { parseFeed } from "./rss";
import { summarize } from "./summarize";
import { renderPage, renderRss, type Post } from "./render";

export interface Env {
  DB: D1Database;
  AI: Ai;
  /** Optionele secret (dashboard) om POST /admin/run te kunnen aanroepen. */
  ADMIN_TOKEN?: string;
}

const UA = "Mozilla/5.0 (compatible; auto-bbss-bot/1.0; +https://auto.bbss.to)";
const MAX_SUMMARIZE_PER_RUN = 25;
const MAX_FEED_ITEMS = 25;
const RETAIN_DAYS = 90;

export async function runPipeline(env: Env): Promise<{ toegevoegd: number; samengevat: number }> {
  let toegevoegd = 0;

  // 1. Alle feeds parallel ophalen; een falende feed breekt de run niet.
  const feedResults = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const res = await fetch(feed.url, { headers: { "user-agent": UA }, redirect: "follow" });
      if (!res.ok) throw new Error(feed.name + ": HTTP " + res.status);
      return parseFeed(await res.text(), feed.name, feed.keywords ?? null);
    })
  );

  // 2. Nieuwe items opslaan (dedupe via UNIQUE link).
  for (const result of feedResults) {
    if (result.status !== "fulfilled") continue;
    for (const item of result.value.slice(0, MAX_FEED_ITEMS)) {
      const link = (item.link ?? "").trim();
      if (!item.title || !/^https?:\/\//.test(link)) continue;
      const inserted = await env.DB.prepare(
        "INSERT OR IGNORE INTO posts (link, title, description, source, published_at) VALUES (?, ?, ?, ?, ?)"
      )
        .bind(link, item.title, item.description, item.source, item.publishedAt)
        .run();
      toegevoegd += inserted.meta.changes ?? 0;
    }
  }

  // 3. Klaargezette items samenvatten tot kort blogbericht.
  let samengevat = 0;
  const pending = await env.DB.prepare(
    "SELECT id, title, description FROM posts WHERE state = 'pending' AND attempts < 3 ORDER BY id LIMIT ?"
  )
    .bind(MAX_SUMMARIZE_PER_RUN)
    .all<{ id: number; title: string; description: string }>();

  for (const post of pending.results ?? []) {
    try {
      const summary = await summarize(env.AI, post.title, post.description);
      await env.DB.prepare("UPDATE posts SET summary = ?, state = 'done' WHERE id = ?")
        .bind(summary, post.id)
        .run();
      samengevat++;
    } catch {
      await env.DB.prepare("UPDATE posts SET attempts = attempts + 1 WHERE id = ?")
        .bind(post.id)
        .run();
    }
  }

  // 4. Oude berichten opruimen.
  await env.DB.prepare(
    "DELETE FROM posts WHERE created_at < datetime('now', '-' || ? || ' days')"
  )
    .bind(String(RETAIN_DAYS))
    .run();

  return { toegevoegd, samengevat };
}

async function getPosts(env: Env, limit: number): Promise<Post[]> {
  const { results } = await env.DB.prepare(
    "SELECT id, title, summary, source, link, published_at, created_at " +
      "FROM posts WHERE state = 'done' " +
      "ORDER BY COALESCE(published_at, created_at) DESC, id DESC LIMIT ?"
  )
    .bind(limit)
    .all<Post>();
  return results ?? [];
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/robots.txt") {
      return new Response("User-agent: *\nAllow: /\n", {
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    // Handmatige run (optioneel, alleen met ADMIN_TOKEN-secret).
    if (path === "/admin/run" && request.method === "POST") {
      if (!env.ADMIN_TOKEN || request.headers.get("authorization") !== "Bearer " + env.ADMIN_TOKEN) {
        return json({ error: "niet toegestaan" }, 401);
      }
      return json({ ok: true, ...(await runPipeline(env)) });
    }

    if (path === "/api/posts") {
      const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 30, 1), 100);
      return json({ posts: await getPosts(env, limit) });
    }

    if (path === "/feed.xml" || path === "/rss.xml") {
      return new Response(renderRss(await getPosts(env, 30)), {
        headers: { "content-type": "application/rss+xml; charset=utf-8" },
      });
    }

    if (path === "/" || path === "/index.html") {
      return new Response(renderPage(await getPosts(env, 50)), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }

    return new Response("Niet gevonden", { status: 404 });
  },

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runPipeline(env));
  },
};
