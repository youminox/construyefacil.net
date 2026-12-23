import { NextResponse } from "next/server";
import { getCategories, getPublishedArticles, getTodayIso } from "@/lib/articles-server";
import { LEGAL_LINKS, SITE_URL, TOOL_LINKS } from "@/lib/site";

export const revalidate = 86400;

const CHUNK_SIZE = 500;

function urlNode(loc: string, lastmod: string, priority: string) {
  return `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod><priority>${priority}</priority></url>`;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ name: string }> }
) {
  const { name } = await context.params;
  const published = getPublishedArticles();
  const today = getTodayIso();

  if (name === "pages.xml") {
    const activeCatCounts = new Map<string, number>();
    for (const a of published) {
      activeCatCounts.set(a.category, (activeCatCounts.get(a.category) || 0) + 1);
    }

    const urls: string[] = [
      urlNode(`${SITE_URL}/`, today, "1.0"),
      urlNode(`${SITE_URL}/herramientas/`, today, "0.9"),
      ...TOOL_LINKS.map((t) => urlNode(`${SITE_URL}${t.href}`, today, "0.8")),
      ...getCategories()
        .filter((c) => (activeCatCounts.get(c.slug) || 0) > 0)
        .map((c) => urlNode(`${SITE_URL}/category/${c.slug}/`, today, "0.8")),
      ...LEGAL_LINKS.map((l) => urlNode(`${SITE_URL}${l.href}`, today, "0.4")),
      urlNode(`${SITE_URL}/carlos-eden-lingan-borja/`, today, "0.6"),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
    return new NextResponse(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
      },
    });
  }

  const m = name.match(/^articles-(\d+)\.xml$/);
  if (!m) {
    return new NextResponse("Not found", { status: 404 });
  }
  const page = Number(m[1]);
  const start = (page - 1) * CHUNK_SIZE;
  const slice = published.slice(start, start + CHUNK_SIZE);
  if (slice.length === 0 && page > 1) {
    return new NextResponse("Not found", { status: 404 });
  }

  const urls = slice.map((a) => {
    const lastmod = a.seoStatus === "vault" ? a.releaseAt : a.dateModified || a.datePublished || today;
    return urlNode(`${SITE_URL}${a.path}`, lastmod.slice(0, 10), a.type === "transactional" ? "0.8" : "0.7");
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
    },
  });
}
