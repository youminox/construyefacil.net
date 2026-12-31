import { AMAZON_TAG_ES } from "./site";

export const AMAZON_PRODUCTS_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/amazon-products";

const ASIN_RE = /^[A-Z0-9]{10}$/;
const MEMORY_CACHE_TTL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 6500;

export interface AmazonLiveItem {
  asin: string;
  country: string;
  partner_tag: string;
  marketplace: string;
  title: string | null;
  detail_page_url: string | null;
  image_large_url: string | null;
  image_medium_url: string | null;
  price_amount: number | null;
  price_currency: string | null;
  price_display: string | null;
  savings_amount: number | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  availability_type: string | null;
  availability_message: string | null;
  is_buy_box_winner: boolean | null;
  merchant_name: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
  fetched_at: string;
  expires_at: string;
}

export interface AmazonLiveVariation {
  asin: string;
  title: string | null;
  label: string;
  attributes: Record<string, string>;
  detail_page_url: string;
  image_url: string | null;
  price_amount: number | null;
  price_display: string | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
}

export interface AmazonBundleRequest {
  asins?: string[];
  searchQueries?: string[];
  variationAsin?: string;
  country?: "ES";
  partnerTag?: string;
}

export interface AmazonBundleResponse {
  ok: boolean;
  action: "bundle";
  country: "ES";
  partner_tag: string;
  live: boolean;
  reason?: string;
  items: Record<string, AmazonLiveItem>;
  searches: Record<string, AmazonLiveItem[]>;
  dimensions: string[];
  variations: AmazonLiveVariation[];
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const bundleCache = new Map<string, CacheEntry<AmazonBundleResponse>>();
const inFlightBundles = new Map<string, Promise<AmazonBundleResponse>>();
const itemMemoryCache = new Map<string, CacheEntry<AmazonLiveItem>>();
const searchMemoryCache = new Map<string, CacheEntry<AmazonLiveItem[]>>();
const variationsMemoryCache = new Map<
  string,
  CacheEntry<{ dimensions: string[]; variations: AmazonLiveVariation[] }>
>();

function emptyBundle(partnerTag = AMAZON_TAG_ES, reason?: string): AmazonBundleResponse {
  return {
    ok: false,
    action: "bundle",
    country: "ES",
    partner_tag: partnerTag,
    live: false,
    reason,
    items: {},
    searches: {},
    dimensions: [],
    variations: [],
  };
}

function normalizeAsins(asins?: string[]): string[] {
  if (!Array.isArray(asins)) return [];
  return Array.from(
    new Set(
      asins
        .map((a) => String(a || "").trim().toUpperCase())
        .filter((a) => ASIN_RE.test(a))
    )
  ).slice(0, 10);
}

function normalizeQueries(queries?: string[]): string[] {
  if (!Array.isArray(queries)) return [];
  return Array.from(
    new Set(
      queries
        .map((q) => String(q || "").trim())
        .filter((q) => q.length >= 2)
    )
  ).slice(0, 6);
}

function buildCacheKey(
  partnerTag: string,
  asins: string[],
  searchQueries: string[],
  variationAsin: string
): string {
  return JSON.stringify({
    c: "ES",
    t: partnerTag,
    a: [...asins].sort(),
    q: [...searchQueries].sort(),
    v: variationAsin || "",
  });
}

export async function fetchAmazonCreatorsBundle(
  req: AmazonBundleRequest
): Promise<AmazonBundleResponse> {
  const partnerTag = (req.partnerTag || AMAZON_TAG_ES).trim().toLowerCase();
  const asins = normalizeAsins(req.asins);
  const searchQueries = normalizeQueries(req.searchQueries);
  const rawVar = String(req.variationAsin || "").trim().toUpperCase();
  const variationAsin = ASIN_RE.test(rawVar) ? rawVar : "";

  if (asins.length === 0 && searchQueries.length === 0 && !variationAsin) {
    return emptyBundle(partnerTag, "empty_request");
  }

  const now = Date.now();
  const cacheKey = buildCacheKey(partnerTag, asins, searchQueries, variationAsin);
  const cachedBundle = bundleCache.get(cacheKey);
  if (cachedBundle && cachedBundle.expiresAt > now) {
    return cachedBundle.value;
  }

  // Try assembling from granular in-memory caches first
  const cachedItems: Record<string, AmazonLiveItem> = {};
  const missingAsins: string[] = [];
  for (const a of asins) {
    const hit = itemMemoryCache.get(`${partnerTag}:${a}`);
    if (hit && hit.expiresAt > now) cachedItems[a] = hit.value;
    else missingAsins.push(a);
  }

  const cachedSearches: Record<string, AmazonLiveItem[]> = {};
  const missingQueries: string[] = [];
  for (const q of searchQueries) {
    const hit = searchMemoryCache.get(`${partnerTag}:${q.toLowerCase()}`);
    if (hit && hit.expiresAt > now) cachedSearches[q] = hit.value;
    else missingQueries.push(q);
  }

  let cachedVariations: { dimensions: string[]; variations: AmazonLiveVariation[] } | null = null;
  let needVariations = Boolean(variationAsin);
  if (variationAsin) {
    const hit = variationsMemoryCache.get(`${partnerTag}:${variationAsin}`);
    if (hit && hit.expiresAt > now) {
      cachedVariations = hit.value;
      needVariations = false;
    }
  }

  if (missingAsins.length === 0 && missingQueries.length === 0 && !needVariations) {
    const hasAnyLive =
      Object.keys(cachedItems).length > 0 ||
      Object.values(cachedSearches).some((arr) => arr.length > 0) ||
      (cachedVariations?.variations.length || 0) > 0;
    const assembled: AmazonBundleResponse = {
      ok: true,
      action: "bundle",
      country: "ES",
      partner_tag: partnerTag,
      live: hasAnyLive,
      items: cachedItems,
      searches: cachedSearches,
      dimensions: cachedVariations?.dimensions || [],
      variations: cachedVariations?.variations || [],
    };
    bundleCache.set(cacheKey, { value: assembled, expiresAt: now + MEMORY_CACHE_TTL_MS });
    return assembled;
  }

  const existingInFlight = inFlightBundles.get(cacheKey);
  if (existingInFlight) return existingInFlight;

  const promise = (async (): Promise<AmazonBundleResponse> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const payload: Record<string, unknown> = {
        action: "bundle",
        country: "ES",
        partner_tag: partnerTag,
      };
      if (missingAsins.length > 0) payload.asins = missingAsins;
      if (missingQueries.length > 0) payload.search_queries = missingQueries.slice(0, 6);
      if (needVariations && variationAsin) payload.variation_asin = variationAsin;

      const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!res.ok) {
        return emptyBundle(partnerTag, `http_${res.status}`);
      }

      const data = (await res.json()) as Partial<AmazonBundleResponse>;
      const exp = Date.now() + MEMORY_CACHE_TTL_MS;

      const mergedItems: Record<string, AmazonLiveItem> = { ...cachedItems };
      if (data.items && typeof data.items === "object") {
        for (const [k, item] of Object.entries(data.items)) {
          if (item && item.asin) {
            mergedItems[k.toUpperCase()] = item;
            itemMemoryCache.set(`${partnerTag}:${k.toUpperCase()}`, { value: item, expiresAt: exp });
          }
        }
      }

      const mergedSearches: Record<string, AmazonLiveItem[]> = { ...cachedSearches };
      if (data.searches && typeof data.searches === "object") {
        for (const [q, arr] of Object.entries(data.searches)) {
          const cleanArr = Array.isArray(arr) ? arr : [];
          mergedSearches[q] = cleanArr;
          searchMemoryCache.set(`${partnerTag}:${q.toLowerCase()}`, {
            value: cleanArr,
            expiresAt: exp,
          });
          for (const item of cleanArr) {
            if (item?.asin) {
              itemMemoryCache.set(`${partnerTag}:${item.asin.toUpperCase()}`, {
                value: item,
                expiresAt: exp,
              });
            }
          }
        }
      }

      const finalDimensions =
        needVariations && Array.isArray(data.dimensions)
          ? data.dimensions
          : cachedVariations?.dimensions || [];
      const finalVariations =
        needVariations && Array.isArray(data.variations)
          ? data.variations
          : cachedVariations?.variations || [];

      if (needVariations && variationAsin) {
        variationsMemoryCache.set(`${partnerTag}:${variationAsin}`, {
          value: { dimensions: finalDimensions, variations: finalVariations },
          expiresAt: exp,
        });
      }

      const hasLive =
        Boolean(data.live) ||
        Object.keys(mergedItems).length > 0 ||
        Object.values(mergedSearches).some((arr) => arr.length > 0) ||
        finalVariations.length > 0;

      const result: AmazonBundleResponse = {
        ok: Boolean(data.ok),
        action: "bundle",
        country: "ES",
        partner_tag: partnerTag,
        live: hasLive,
        reason: hasLive ? undefined : data.reason,
        items: mergedItems,
        searches: mergedSearches,
        dimensions: finalDimensions,
        variations: finalVariations,
      };

      bundleCache.set(cacheKey, {
        value: result,
        expiresAt: Date.now() + (hasLive ? MEMORY_CACHE_TTL_MS : 2 * 60 * 1000),
      });
      return result;
    } catch {
      return emptyBundle(partnerTag, "network_error");
    } finally {
      clearTimeout(timer);
      inFlightBundles.delete(cacheKey);
    }
  })();

  inFlightBundles.set(cacheKey, promise);
  return promise;
}

export function formatAmazonFetchedAt(iso?: string | null): string | null {
  if (!iso) return null;
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return null;
    return dt.toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Madrid",
    });
  } catch {
    return null;
  }
}
