import { AMAZON_TAG_ES, AMAZON_TAG_US } from "./site";

export type AmazonStoreRegion = "ES" | "US";

export interface ProductRecommendation {
  name: string;
  query: string;
  badge?: string;
  specs?: Record<string, string>;
  idealFor?: string;
  pros?: string[];
  cons?: string[];
  summary?: string;
}

const EUROPE_PREFIXES = ["Europe/", "Atlantic/Canary", "Africa/Ceuta"];

export function detectUserAmazonRegion(): AmazonStoreRegion {
  if (typeof window === "undefined") return "US";
  try {
    const saved = window.localStorage.getItem("cf_amazon_region");
    if (saved === "ES" || saved === "US") return saved;
  } catch {
    // ignore storage errors
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (EUROPE_PREFIXES.some((p) => tz.startsWith(p))) return "ES";
    const lang = (navigator.language || "").toLowerCase();
    if (lang === "es-es" || lang === "ca" || lang === "gl" || lang === "eu") return "ES";
  } catch {
    // fallback US
  }
  return "US";
}

export function saveUserAmazonRegion(region: AmazonStoreRegion) {
  try {
    window.localStorage.setItem("cf_amazon_region", region);
  } catch {
    // ignore
  }
}

export function buildAmazonSearchUrl(query: string, region: AmazonStoreRegion): string {
  const clean = (query || "taladro inalambrico brushless").trim();
  const encoded = encodeURIComponent(clean);
  if (region === "ES") {
    return `https://www.amazon.es/s?k=${encoded}&tag=${AMAZON_TAG_ES}`;
  }
  return `https://www.amazon.com/s?k=${encoded}&tag=${AMAZON_TAG_US}`;
}
