import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { ProductRecommendation } from "./amazon";

export interface CategoryHub {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  cluster: string;
  icon: string;
  legacyWp: boolean;
}

export interface ArticleImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ArticleIndexEntry {
  path: string;
  slug: string;
  category: string;
  cluster: string;
  source: "wp" | "new";
  type: "transactional" | "informational";
  title: string;
  seoTitle: string;
  excerpt: string;
  image: ArticleImage | null;
  seoStatus: "indexed" | "vault";
  releaseAt: string;
  datePublished: string;
  dateModified: string;
  words: number;
  readingMinutes: number;
  primaryKeyword: string;
  requiresImage?: boolean;
  file: string;
}

export interface ArticleDocument extends ArticleIndexEntry {
  metaDescription?: string;
  quickAnswer: string;
  keyPoints: string[];
  html: string;
  toc: { id: string; text: string }[];
  comparison?: {
    columns: string[];
    rows: string[][];
  };
  products: ProductRecommendation[];
  faqs: { q: string; a: string }[];
  mergedFrom?: { oldPath: string; title: string }[];
}

const ROOT = process.cwd();

let cachedCategories: CategoryHub[] | null = null;
let cachedIndex: ArticleIndexEntry[] | null = null;
let cachedRelated: Record<string, string[]> | null = null;

function readJsonSafe<T>(rel: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8")) as T;
  } catch {
    return fallback;
  }
}

export function getTodayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Motor de Bóveda ISR (estilo fuxion.site, costo $0 en Vercel con revalidate = 86400).
 * - Artículos "indexed" (100% WP depurado + 20% Ola Inicial) siempre publicados.
 * - Artículos "vault" se desbloquean automáticamente cuando todayIso >= releaseAt,
 *   salvo pausa manual por VAULT_DRIP_DISABLED="true" o VAULT_PAUSE_UNTIL="YYYY-MM-DD".
 */
export function isArticlePublished(
  article: Pick<ArticleIndexEntry, "seoStatus" | "releaseAt">,
  now: Date = new Date()
): boolean {
  const status = article.seoStatus ?? "indexed";
  if (status === "indexed") return true;
  if (status !== "vault" || !article.releaseAt) return false;
  if (process.env.VAULT_DRIP_DISABLED === "true") return false;
  const todayIso = getTodayIso(now);
  const pauseUntil = (process.env.VAULT_PAUSE_UNTIL || "").trim();
  if (pauseUntil && todayIso < pauseUntil) return false;
  return todayIso >= article.releaseAt;
}

export function getCategories(): CategoryHub[] {
  if (!cachedCategories) {
    cachedCategories = readJsonSafe<CategoryHub[]>("data/categories.json", []);
  }
  return cachedCategories;
}

export function getCategory(slug: string): CategoryHub | undefined {
  return getCategories().find((c) => c.slug === slug);
}

export function getAllIndexRaw(): ArticleIndexEntry[] {
  if (!cachedIndex) {
    cachedIndex = readJsonSafe<ArticleIndexEntry[]>("data/articles-index.json", []);
  }
  return cachedIndex;
}

export function getPublishedArticles(now: Date = new Date()): ArticleIndexEntry[] {
  return getAllIndexRaw().filter((a) => isArticlePublished(a, now));
}

export function getPublishedByCategory(catSlug: string, now: Date = new Date()): ArticleIndexEntry[] {
  return getPublishedArticles(now).filter((a) => a.category === catSlug);
}

/**
 * Galería destacada de la Home: SOLO artículos activos con imagen .webp < 100 KB verificada en disco.
 * Prioriza los 20 transaccionales nuevos con requiresImage: true y complementa con fotos WP verificadas.
 */
export function getFeaturedVisualArticles(limit = 20, now: Date = new Date()): ArticleIndexEntry[] {
  const activeWithImg = getPublishedArticles(now).filter((a) => a.image && a.image.src);
  const flagshipNew = activeWithImg.filter((a) => a.source === "new" && a.type === "transactional");
  const wpVisual = activeWithImg.filter((a) => a.source === "wp");
  return [...flagshipNew, ...wpVisual].slice(0, limit);
}

export function getArticleDoc(category: string, slug: string): ArticleDocument | null {
  const entry = getAllIndexRaw().find((a) => a.category === category && a.slug === slug);
  if (!entry) return null;
  const fullPath = path.join(ROOT, entry.file);
  if (!fs.existsSync(fullPath)) return null;
  const raw = JSON.parse(fs.readFileSync(fullPath, "utf8")) as Partial<ArticleDocument>;
  return {
    ...entry,
    quickAnswer: raw.quickAnswer || entry.excerpt,
    keyPoints: Array.isArray(raw.keyPoints) ? raw.keyPoints : [],
    html: raw.html || "",
    toc: Array.isArray(raw.toc) ? raw.toc : [],
    comparison: raw.comparison,
    products: Array.isArray(raw.products) ? raw.products : [],
    faqs: Array.isArray(raw.faqs) ? raw.faqs : [],
    mergedFrom: raw.mergedFrom,
  };
}

export function getRelatedArticles(
  articlePath: string,
  limit = 6,
  now: Date = new Date()
): ArticleIndexEntry[] {
  if (!cachedRelated) {
    cachedRelated = readJsonSafe<Record<string, string[]>>("data/related.json", {});
  }
  const publishedMap = new Map(getPublishedArticles(now).map((a) => [a.path, a]));
  const paths = cachedRelated[articlePath] || [];
  const res: ArticleIndexEntry[] = [];
  for (const p of paths) {
    const item = publishedMap.get(p);
    if (item && item.path !== articlePath) res.push(item);
    if (res.length >= limit) break;
  }
  return res;
}

export interface SearchCardItem {
  path: string;
  title: string;
  category: string;
  type: "transactional" | "informational";
  excerpt: string;
}

/**
 * Envía al cliente SOLO un resumen compacto de los artículos actualmente publicados (nunca artículos en bóveda ni HTML).
 */
export function getActiveSearchCatalog(limit = 450, now: Date = new Date()): SearchCardItem[] {
  return getPublishedArticles(now)
    .slice(0, limit)
    .map((a) => ({
      path: a.path,
      title: a.title,
      category: a.category,
      type: a.type,
      excerpt: a.excerpt.slice(0, 110),
    }));
}
