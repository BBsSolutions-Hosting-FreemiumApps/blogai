// Minimale RSS 2.0 / Atom-parser. Geen dependencies; regelt CDATA,
// HTML-entities, Atom-links en publicatiedata.

export interface FeedItem {
  title: string;
  link: string;
  description: string;
  publishedAt: string | null;
  source: string;
}

function stripCdata(value: string): string {
  return value.replace(/^\s*<!\[CDATA\[/i, "").replace(/\]\]>\s*$/, "");
}

function safeCodePoint(code: number): string {
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_all, code: string) => safeCodePoint(Number(code)))
    .replace(/&#[xX]([0-9a-fA-F]+);/g, (_all, hex: string) => safeCodePoint(parseInt(hex, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function clean(value: string): string {
  return decodeEntities(stripCdata(value)).trim();
}

function stripHtml(value: string): string {
  // Eerst CDATA en entities opruimen, dan pas HTML-tags strippen —
  // anders slokt de tag-regex bij CDATA de tekst tot de eerste '>' op.
  return clean(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function pickText(block: string, tag: string): string {
  const match = block.match(new RegExp("<" + tag + "[^>]*>([\\s\\S]*?)</" + tag + ">", "i"));
  return match ? match[1] : "";
}

function pickLink(block: string): string {
  // Atom: <link rel="alternate" href="..." /> — anders de eerste href.
  for (const rawTag of block.match(/<link\b[^>]*>/gi) ?? []) {
    const href = rawTag.match(/href=["']([^"']+)["']/i)?.[1];
    if (!href) continue; // RSS <link>tekst</link> heeft geen href-attribuut
    const rel = rawTag.match(/rel=["']([^"']+)["']/i)?.[1] ?? "";
    if (rel === "alternate" || rel === "") return href;
  }
  // RSS 2.0: <link>https://...</link>
  const rssLink = block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i)?.[1];
  return rssLink ? clean(rssLink) : "";
}

export function parseFeed(xml: string, source: string, keywords: string[] | null): FeedItem[] {
  const items: FeedItem[] = [];
  const blocks = xml.match(/<(item|entry)(\s[^>]*)?>[\s\S]*?<\/(item|entry)>/gi) ?? [];

  for (const block of blocks) {
    const title = stripHtml(pickText(block, "title"));
    if (!title) continue;

    const rawDescription =
      pickText(block, "description") ||
      pickText(block, "summary") ||
      pickText(block, "content:encoded") ||
      pickText(block, "content");
    const description = stripHtml(rawDescription).slice(0, 4000);

    let publishedAt: string | null = null;
    const rawDate =
      pickText(block, "pubDate") ||
      pickText(block, "published") ||
      pickText(block, "updated") ||
      pickText(block, "date");
    if (rawDate) {
      const parsed = new Date(clean(rawDate));
      // Negeer ongeldige data en data die verder dan een dag in de
      // toekomst liggen (kapotte metadata in sommige feeds).
      if (!Number.isNaN(parsed.getTime()) && parsed.getTime() < Date.now() + 24 * 60 * 60 * 1000) {
        publishedAt = parsed.toISOString();
      }
    }

    if (keywords && keywords.length > 0) {
      const haystack = (title + " " + description).toLowerCase();
      if (!keywords.some((keyword) => haystack.includes(keyword.toLowerCase()))) continue;
    }

    items.push({
      title: title.slice(0, 500),
      link: pickLink(block),
      description,
      publishedAt,
      source,
    });
  }

  return items;
}
