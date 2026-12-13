import { NextResponse } from "next/server";
import { getPublishedArticles, getTodayIso } from "@/lib/articles-server";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;

const CHUNK_SIZE = 500;

export async function GET() {
  const published = getPublishedArticles();
  const chunks = Math.max(1, Math.ceil(published.length / CHUNK_SIZE));
  const today = getTodayIso();

  const entries: string[] = [
    `<sitemap><loc>${SITE_URL}/sitemaps/pages.xml</loc><lastmod>${today}</lastmod></sitemap>`,
  ];
  for (let i = 1; i <= chunks; i++) {
    entries.push(
      `<sitemap><loc>${SITE_URL}/sitemaps/articles-${i}.xml</loc><lastmod>${today}</lastmod></sitemap>`
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</sitemapindex>\n`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
    },
  });
}
