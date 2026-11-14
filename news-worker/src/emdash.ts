// Publiceert samengevatte nieuwsberichten als echte berichten in EmDash
// (de hoofdsite op auto.bbss.to) via de REST API. Werkt alleen als de
// secrets EMDASH_BASE_URL en EMDASH_TOKEN zijn ingesteld; zo niet, slaat
// de pipeline het publiceren gewoon over.

/** Elke alinea tekst wordt één Portable Text-blok (EmDash's rich-text formaat). */
export function textToPortableText(text: string): unknown[] {
  const key = () => Math.random().toString(36).slice(2, 10);
  return text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => ({
      _type: "block",
      _key: key(),
      style: "normal",
      markDefs: [],
      children: [{ _type: "span", _key: key(), text: paragraph, marks: [] }],
    }));
}

/** Maakt van een titel een URL-vriendelijke slug, met uniek id-suffix. */
export function slugFor(title: string, id: number): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return (base || "nieuws") + "-" + id;
}

export interface EmDashPost {
  id: number;
  title: string;
  summary: string;
  source: string;
  link: string;
  published_at: string | null;
}

/**
 * Maakt het bericht in EmDash aan en publiceert het direct.
 * Geeft de EmDash-id terug, of null als de slug al bestond (al gepubliceerd).
 */
export async function publishToEmDash(
  baseUrl: string,
  token: string,
  collection: string,
  post: EmDashPost
): Promise<string | null> {
  const base = baseUrl.replace(/\/+$/, "");
  const headers = {
    authorization: "Bearer " + token,
    "content-type": "application/json",
  };

  const data = {
    title: post.title,
    samenvatting: textToPortableText(post.summary),
    bron: post.source,
    bron_url: post.link,
  };

  const create = async (withDate: boolean): Promise<Response> =>
    fetch(base + "/_emdash/api/content/" + encodeURIComponent(collection), {
      method: "POST",
      headers,
      body: JSON.stringify({
        data,
        slug: slugFor(post.title, post.id),
        ...(withDate && post.published_at ? { publishedAt: post.published_at } : {}),
      }),
    });

  // publishedAt heeft de token-scope content:publish_any nodig; zonder
  // die scope nog één keer proberen zonderdatum (dan telt de publicatietijd).
  let res = await create(true);
  if (!res.ok && (res.status === 403 || res.status === 400)) {
    res = await create(false);
  }
  if (res.status === 409) return null; // slug bestaat al: eerder gepubliceerd
  if (!res.ok) {
    throw new Error("EmDash create HTTP " + res.status + ": " + (await res.text()).slice(0, 300));
  }

  const body = (await res.json()) as { data?: { item?: { id?: string } } };
  const emdashId = body.data?.item?.id;
  if (!emdashId) throw new Error("EmDash create: geen id in antwoord");

  const publish = await fetch(
    base + "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + encodeURIComponent(emdashId) + "/publish",
    { method: "POST", headers }
  );
  if (!publish.ok) {
    throw new Error("EmDash publish HTTP " + publish.status + ": " + (await publish.text()).slice(0, 300));
  }

  return emdashId;
}
