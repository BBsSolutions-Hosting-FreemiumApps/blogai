// Fallback-HTML, RSS en hulpjes voor de nieuws-motor op
// auto-nieuws.<account>.workers.dev. De hoofdsite (auto.bbss.to) wordt
// door EmDash geserveerd; dit is het nood- en debug-oppervlak.

export interface Post {
  id: number;
  title: string;
  summary: string | null;
  source: string;
  link: string;
  published_at: string | null;
  created_at: string;
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function timeAgo(iso: string): string {
  const date = new Date(iso);
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return "zojuist";
  if (minutes < 60) return minutes + " min geleden";
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours + " uur geleden";
  const days = Math.round(hours / 24);
  if (days === 1) return "gisteren";
  if (days < 7) return days + " dagen geleden";
  return new Intl.DateTimeFormat("nl-NL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Amsterdam",
  }).format(date);
}

const FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%A4%96%3C/text%3E%3C/svg%3E";

const STYLE = `
:root {
  --bg: #f5f6f8;
  --surface: #ffffff;
  --border: #e5e7ec;
  --text: #171923;
  --muted: #5d6673;
  --accent: #4f46e5;
  --accent-soft: rgba(79, 70, 229, 0.09);
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0b0d13;
    --surface: #141821;
    --border: #242a37;
    --text: #e8eaf0;
    --muted: #98a1b3;
    --accent: #8f97ff;
    --accent-soft: rgba(143, 151, 255, 0.12);
  }
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.container { max-width: 680px; margin: 0 auto; padding: 52px 20px 72px; }
.brand {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--accent);
  margin: 0 0 14px;
}
h1 { font-size: clamp(1.7rem, 5vw, 2.1rem); line-height: 1.2; margin: 0 0 12px; }
.subtitle { margin: 0 0 40px; color: var(--muted); line-height: 1.65; font-size: 0.98rem; max-width: 54ch; }
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 20px 22px;
  margin-bottom: 14px;
  transition: border-color 0.15s ease;
}
.card:hover { border-color: var(--accent); }
.meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.pill {
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 0.72rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
}
.meta time { color: var(--muted); font-size: 0.78rem; }
.card h2 { font-size: 1.06rem; line-height: 1.45; margin: 12px 0 8px; font-weight: 650; }
.card h2 a { color: inherit; text-decoration: none; }
.card h2 a:hover { color: var(--accent); }
.card p { margin: 0; color: var(--muted); font-size: 0.95rem; line-height: 1.65; }
.readmore { display: inline-block; margin-top: 10px; font-size: 0.8rem; color: var(--accent); text-decoration: none; font-weight: 600; }
.empty {
  border: 1px dashed var(--border);
  border-radius: 16px;
  padding: 40px 24px;
  text-align: center;
  color: var(--muted);
  line-height: 1.7;
}
footer { margin-top: 52px; color: var(--muted); font-size: 0.8rem; line-height: 1.8; }
footer a { color: inherit; }
`;

export function renderPage(posts: Post[]): string {
  const cards = posts
    .map((post) => {
      const when = post.published_at ?? post.created_at;
      return [
        '<article class="card">',
        '<div class="meta"><span class="pill">' + esc(post.source) + "</span>",
        "<time>" + esc(timeAgo(when)) + "</time></div>",
        "<h2><a href=\"" + esc(post.link) + '" target="_blank" rel="noopener noreferrer">' + esc(post.title) + "</a></h2>",
        "<p>" + esc(post.summary ?? "") + "</p>",
        '<a class="readmore" href="' + esc(post.link) + '" target="_blank" rel="noopener noreferrer">Lees op ' + esc(post.source) + " &rarr;</a>",
        "</article>",
      ].join("\n");
    })
    .join("\n");

  const body =
    posts.length > 0
      ? cards
      : '<div class="empty">Er staan nog geen berichten op de site.<br>De eerste cron-run (elk uur) schrijft automatisch de eerste korte blogs.</div>';

  return `<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>nieuws-motor — AI-nieuws in het kort</title>
<meta name="description" content="Achtergrond-Worker: AI-nieuws, automatisch verzameld en geschreven als heel korte Nederlandse blogs.">
<link rel="icon" href="${FAVICON}">
<link rel="alternate" type="application/rss+xml" title="nieuws-motor" href="/feed.xml">
<style>${STYLE}</style>
</head>
<body>
<div class="container">
  <p class="brand">auto &middot; bbss.to &middot; motor</p>
  <h1>AI-nieuws in het kort</h1>
  <p class="subtitle">Achtergrond-Worker: haalt elk uur internationale AI-bronnen op, schrijft korte Nederlandse blogs en publiceert die als berichten in EmDash op auto.bbss.to.</p>
  ${body}
  <footer>
    Bronnen: TechCrunch, The Verge, VentureBeat, Ars Technica en MIT Technology Review.<br>
    Korte blogs worden automatisch geschreven door AI op Cloudflare Workers.<br>
    <a href="/feed.xml">RSS-feed</a> &middot; hoofdsite: <a href="https://auto.bbss.to" target="_blank" rel="noopener">auto.bbss.to</a> &middot; onderdeel van <a href="https://bbss.pro" target="_blank" rel="noopener">BBs Solutions</a>
  </footer>
</div>
</body>
</html>`;
}

export function renderRss(posts: Post[]): string {
  const items = posts
    .map((post) => {
      const when = post.published_at ?? post.created_at;
      return [
        "<item>",
        "<title>" + esc(post.title) + "</title>",
        "<link>" + esc(post.link) + "</link>",
        "<guid isPermaLink=\"true\">" + esc(post.link) + "</guid>",
        "<pubDate>" + new Date(when).toUTCString() + "</pubDate>",
        "<description>" + esc((post.summary ?? "") + " — " + post.source) + "</description>",
        "</item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "<channel>",
    "<title>nieuws-motor — AI-nieuws in het kort</title>",
    "<link>https://auto.bbss.to/</link>",
    "<description>AI-nieuws, automatisch verzameld en geschreven als heel korte Nederlandse blogs.</description>",
    "<language>nl-NL</language>",
    items,
    "</channel>",
    "</rss>",
  ].join("\n");
}
