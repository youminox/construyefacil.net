"use client";

import { useEffect, useMemo, useState } from "react";
import {
  buildAmazonDpUrl,
  buildAmazonSearchUrl,
  detectUserAmazonRegion,
  saveUserAmazonRegion,
  type AmazonStoreRegion,
  type ProductRecommendation,
} from "@/lib/amazon";
import {
  fetchAmazonCreatorsBundle,
  formatAmazonFetchedAt,
  type AmazonLiveItem,
  type AmazonLiveVariation,
} from "@/lib/amazon-creators-client";
import { AMAZON_DISCLOSURE, AMAZON_TAG_ES } from "@/lib/site";

export type AmazonAffiliateVariant =
  | "cards"
  | "inline"
  | "sidebar"
  | "showcase"
  | "verdict"
  | "vs";

interface AmazonAffiliateBoxProps {
  products: ProductRecommendation[];
  variant?: AmazonAffiliateVariant;
  heading?: string;
  subheading?: string;
}

function ProductThumb({
  src,
  alt,
  size = "md",
}: {
  src?: string | null;
  alt: string;
  size?: "sm" | "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const boxClass =
    size === "sm"
      ? "h-16 w-16 rounded-xl p-1.5"
      : size === "lg"
        ? "h-44 w-full rounded-2xl p-3"
        : "h-28 w-28 sm:h-32 sm:w-32 rounded-2xl p-2";

  if (!src || failed) {
    if (size === "lg") {
      return (
        <div
          className={`${boxClass} flex flex-col items-center justify-center border border-slate-200/80 bg-gradient-to-br from-slate-50 to-amber-50/50 text-center`}
          aria-hidden="true"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-amber-400 font-display text-sm font-extrabold">
            CF
          </span>
          <span className="mt-2 text-[11px] font-bold text-slate-500">
            Ficha verificada Amazon
          </span>
        </div>
      );
    }
    return null;
  }

  return (
    <div
      className={`${boxClass} shrink-0 flex items-center justify-center border border-slate-200/90 bg-white shadow-2xs overflow-hidden`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="max-h-full max-w-full object-contain"
      />
    </div>
  );
}

export default function AmazonAffiliateBox({
  products,
  variant = "cards",
  heading = "Modelos analizados y recomendados",
  subheading,
}: AmazonAffiliateBoxProps) {
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [liveReady, setLiveReady] = useState(false);
  const [liveItemsByAsin, setLiveItemsByAsin] = useState<Record<string, AmazonLiveItem>>({});
  const [liveSearches, setLiveSearches] = useState<Record<string, AmazonLiveItem[]>>({});
  const [variations, setVariations] = useState<AmazonLiveVariation[]>([]);
  const [variationDimensions, setVariationDimensions] = useState<string[]>([]);
  const [selectedVariationAsin, setSelectedVariationAsin] = useState<string | null>(null);
  const [oosAlternatives, setOosAlternatives] = useState<Record<string, AmazonLiveItem[]>>({});

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  const productSignature = useMemo(
    () =>
      (products || [])
        .map((p) => `${p.asin || ""}|${p.query || p.name}`)
        .join("||"),
    [products]
  );

  // Fetch Amazon Creators API ES bundle (GetItems + up to 6 SearchItems + GetVariations)
  useEffect(() => {
    if (region !== "ES" || !products || products.length === 0) {
      setLiveReady(false);
      return;
    }

    let cancelled = false;
    const asins = products
      .map((p) => (p.asin || "").trim().toUpperCase())
      .filter((a) => /^[A-Z0-9]{10}$/.test(a));

    const searchQueries = products
      .filter((p) => !p.asin || !/^[A-Z0-9]{10}$/.test(p.asin.trim().toUpperCase()))
      .map((p) => (p.query || p.name || "").trim())
      .filter(Boolean)
      .slice(0, 6);

    const primaryAsin = asins[0] || undefined;

    (async () => {
      const res = await fetchAmazonCreatorsBundle({
        asins,
        searchQueries,
        variationAsin: primaryAsin,
        country: "ES",
        partnerTag: AMAZON_TAG_ES,
      });
      if (cancelled) return;

      setLiveItemsByAsin(res.items || {});
      setLiveSearches(res.searches || {});
      setVariations(res.variations || []);
      setVariationDimensions(res.dimensions || []);
      setLiveReady(Boolean(res.live));

      // If no explicit ASIN had variations, try variations on the first search-resolved ASIN
      if ((!res.variations || res.variations.length === 0) && res.live) {
        const firstSearchQuery = searchQueries[0];
        const firstSearchItem = firstSearchQuery
          ? (res.searches?.[firstSearchQuery] || [])[0]
          : undefined;
        if (firstSearchItem?.asin) {
          const vRes = await fetchAmazonCreatorsBundle({
            variationAsin: firstSearchItem.asin,
            country: "ES",
            partnerTag: AMAZON_TAG_ES,
          });
          if (!cancelled && vRes.variations.length > 1) {
            setVariations(vRes.variations);
            setVariationDimensions(vRes.dimensions || []);
          }
        }
      }

      // If any ASIN-resolved item is out of stock, fetch in-stock alternatives via SearchItems
      const oosProducts = products.filter((p) => {
        const asin = (p.asin || "").trim().toUpperCase();
        const item = asin ? res.items?.[asin] : undefined;
        return Boolean(item?.is_out_of_stock);
      });

      if (oosProducts.length > 0 && res.live) {
        const altQueries = oosProducts
          .map((p) => (p.query || p.name || "").trim())
          .filter(Boolean)
          .slice(0, 6);
        if (altQueries.length > 0) {
          const altRes = await fetchAmazonCreatorsBundle({
            searchQueries: altQueries,
            country: "ES",
            partnerTag: AMAZON_TAG_ES,
          });
          if (!cancelled && altRes.searches) {
            setOosAlternatives(altRes.searches);
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [region, productSignature, products]);

  const choose = (r: AmazonStoreRegion) => {
    setRegion(r);
    saveUserAmazonRegion(r);
    if (r !== "ES") {
      setSelectedVariationAsin(null);
    }
  };

  if (!products || products.length === 0) return null;

  const storeLabel = region === "ES" ? "Amazon España" : "Amazon USA / Global";
  const storeShort = region === "ES" ? "Amazon.es" : "Amazon.com";
  const supportsViewToggle =
    products.length > 1 &&
    (variant === "showcase" ||
      variant === "verdict" ||
      variant === "vs" ||
      variant === "cards");

  const resolveProductData = (p: ProductRecommendation, idx: number) => {
    const cleanAsin = (p.asin || "").trim().toUpperCase();
    const queryKey = (p.query || p.name || "").trim();

    let liveItem: AmazonLiveItem | null = null;
    let searchPool: AmazonLiveItem[] = [];

    if (region === "ES" && liveReady) {
      if (cleanAsin && liveItemsByAsin[cleanAsin]) {
        liveItem = liveItemsByAsin[cleanAsin];
      }
      if (liveSearches[queryKey] && liveSearches[queryKey].length > 0) {
        searchPool = liveSearches[queryKey];
        if (!liveItem) {
          liveItem = searchPool.find((i) => i.in_stock && !i.is_out_of_stock) || searchPool[0];
        }
      }
      if (oosAlternatives[queryKey] && oosAlternatives[queryKey].length > 0) {
        searchPool = oosAlternatives[queryKey];
      }
    }

    const activeVariation =
      idx === 0 && region === "ES" && liveReady && selectedVariationAsin
        ? variations.find((v) => v.asin === selectedVariationAsin) || null
        : null;

    const imageUrl =
      region === "ES" && liveReady
        ? activeVariation?.image_url ||
          liveItem?.image_large_url ||
          liveItem?.image_medium_url ||
          null
        : null;

    const priceDisplay =
      region === "ES" && liveReady
        ? activeVariation?.price_display || liveItem?.price_display || null
        : null;

    const listPriceDisplay =
      region === "ES" && liveReady
        ? activeVariation?.list_price_display || liveItem?.list_price_display || null
        : null;

    const savingsPct =
      region === "ES" && liveReady
        ? activeVariation?.savings_percentage ?? liveItem?.savings_percentage ?? null
        : null;

    const isOutOfStock =
      region === "ES" && liveReady
        ? activeVariation
          ? activeVariation.is_out_of_stock
          : Boolean(liveItem?.is_out_of_stock)
        : false;

    const inStock =
      region === "ES" && liveReady
        ? activeVariation
          ? activeVariation.in_stock && !activeVariation.is_out_of_stock
          : Boolean(liveItem?.in_stock && !liveItem?.is_out_of_stock)
        : false;

    const fetchedAt = region === "ES" && liveReady ? liveItem?.fetched_at || null : null;

    const href =
      region === "ES" && liveReady && activeVariation?.detail_page_url
        ? activeVariation.detail_page_url
        : region === "ES" && liveReady && liveItem?.detail_page_url
          ? liveItem.detail_page_url
          : cleanAsin
            ? buildAmazonDpUrl(cleanAsin, region)
            : buildAmazonSearchUrl(queryKey, region);

    const alternatives =
      isOutOfStock && region === "ES" && liveReady
        ? searchPool
            .filter(
              (alt) =>
                alt.in_stock &&
                !alt.is_out_of_stock &&
                alt.asin !== (activeVariation?.asin || liveItem?.asin || cleanAsin)
            )
            .slice(0, 2)
        : [];

    return {
      href,
      imageUrl,
      priceDisplay,
      listPriceDisplay:
        listPriceDisplay && listPriceDisplay !== priceDisplay ? listPriceDisplay : null,
      savingsPct: savingsPct && savingsPct > 0 ? savingsPct : null,
      inStock,
      isOutOfStock,
      fetchedAt,
      alternatives,
      hasLivePrice: region === "ES" && liveReady && Boolean(priceDisplay),
    };
  };

  const latestFetchedAt = useMemo(() => {
    if (region !== "ES" || !liveReady) return null;
    const timestamps: string[] = [];
    for (const item of Object.values(liveItemsByAsin)) {
      if (item?.fetched_at) timestamps.push(item.fetched_at);
    }
    for (const arr of Object.values(liveSearches)) {
      for (const item of arr) {
        if (item?.fetched_at) timestamps.push(item.fetched_at);
      }
    }
    if (timestamps.length === 0) return null;
    timestamps.sort();
    return formatAmazonFetchedAt(timestamps[timestamps.length - 1]);
  }, [region, liveReady, liveItemsByAsin, liveSearches]);

  const RegionSwitch = (
    <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 shadow-2xs">
      <span className="hidden sm:inline">Tienda:</span>
      <button
        type="button"
        onClick={() => choose("ES")}
        className={`rounded-full px-2 py-0.5 transition cursor-pointer ${
          region === "ES" ? "bg-amber-500 text-slate-950 font-extrabold" : "hover:text-slate-900"
        }`}
      >
        🇪🇸 ES
      </button>
      <button
        type="button"
        onClick={() => choose("US")}
        className={`rounded-full px-2 py-0.5 transition cursor-pointer ${
          region === "US" ? "bg-amber-500 text-slate-950 font-extrabold" : "hover:text-slate-900"
        }`}
      >
        🇺🇸 US
      </button>
    </div>
  );

  const ViewToggle = supportsViewToggle ? (
    <div
      role="group"
      aria-label="Cambiar vista de productos"
      className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold text-slate-600"
    >
      <button
        type="button"
        onClick={() => setViewMode("cards")}
        className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
          viewMode === "cards"
            ? "bg-slate-900 text-white shadow-2xs"
            : "hover:text-slate-900"
        }`}
      >
        Tarjetas
      </button>
      <button
        type="button"
        onClick={() => setViewMode("table")}
        className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
          viewMode === "table"
            ? "bg-slate-900 text-white shadow-2xs"
            : "hover:text-slate-900"
        }`}
      >
        Tabla Comparativa
      </button>
    </div>
  ) : null;

  const renderLivePriceBlock = (
    data: ReturnType<typeof resolveProductData>,
    compact = false
  ) => {
    if (data.isOutOfStock) {
      return (
        <div className="mt-2 space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-900">
            <span>⚠</span>
            <span>Temporalmente sin stock</span>
          </div>
          {data.alternatives.length > 0 && (
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-2.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-amber-900 mb-1.5">
                Alternativas en stock en Amazon.es:
              </p>
              <div className="space-y-1.5">
                {data.alternatives.map((alt) => (
                  <a
                    key={alt.asin}
                    href={alt.detail_page_url || buildAmazonDpUrl(alt.asin, "ES")}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs hover:border-amber-400 transition-colors"
                  >
                    <span className="font-bold text-slate-800 line-clamp-1">
                      {alt.title || alt.asin}
                    </span>
                    <span className="shrink-0 font-extrabold text-emerald-700">
                      {alt.price_display ? `${alt.price_display} ↗` : "Ver ↗"}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (!data.hasLivePrice) return null;

    return (
      <div className={`mt-2 flex flex-wrap items-center gap-2 ${compact ? "text-xs" : ""}`}>
        <span
          className={`font-display font-extrabold text-slate-950 ${
            compact ? "text-base" : "text-xl"
          }`}
        >
          {data.priceDisplay}
        </span>
        {data.listPriceDisplay && (
          <span className="text-xs font-semibold text-slate-400 line-through">
            {data.listPriceDisplay}
          </span>
        )}
        {data.savingsPct && (
          <span className="rounded-full bg-emerald-100 border border-emerald-300/80 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
            -{data.savingsPct}%
          </span>
        )}
        {data.inStock && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
            ✓ En stock
          </span>
        )}
      </div>
    );
  };

  const renderVariationsSelector = (idx: number) => {
    if (idx !== 0 || region !== "ES" || !liveReady || variations.length <= 1) return null;
    const dimLabel =
      variationDimensions.length > 0 ? variationDimensions.join(" / ") : "Opciones disponibles";
    return (
      <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
          {dimLabel} en Amazon.es:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {variations.slice(0, 6).map((v) => {
            const active = selectedVariationAsin === v.asin;
            return (
              <button
                key={v.asin}
                type="button"
                onClick={() => setSelectedVariationAsin(active ? null : v.asin)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "border-amber-500 bg-amber-100 text-slate-950 shadow-2xs"
                    : "border-slate-200 bg-white text-slate-700 hover:border-amber-400"
                }`}
              >
                <span>{v.label}</span>
                {v.price_display && (
                  <span className="ml-1.5 text-[11px] text-slate-500">{v.price_display}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const LegalFooter = (
    <div className="mt-3 space-y-1 text-[11px] leading-snug text-slate-500">
      {latestFetchedAt && region === "ES" && (
        <p>
          Precio y disponibilidad en Amazon.es actualizados el{" "}
          <span className="font-semibold text-slate-600">{latestFetchedAt}</span> (hora peninsular).
          Los precios y el stock pueden variar en cualquier momento.
        </p>
      )}
      <p>{AMAZON_DISCLOSURE}</p>
    </div>
  );

  const renderComparisonTableView = () => {
    const specKeys = Array.from(
      new Set(products.flatMap((p) => (p.specs ? Object.keys(p.specs) : [])))
    ).slice(0, 3);

    return (
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead className="bg-slate-950 text-white font-display">
            <tr>
              <th className="px-4 py-3 font-bold">Modelo</th>
              <th className="px-4 py-3 font-bold">Uso ideal</th>
              {specKeys.map((k) => (
                <th key={k} className="px-4 py-3 font-bold whitespace-nowrap">
                  {k}
                </th>
              ))}
              {region === "ES" && liveReady && (
                <th className="px-4 py-3 font-bold whitespace-nowrap">Precio / Stock</th>
              )}
              <th className="px-4 py-3 font-bold text-right whitespace-nowrap">{storeShort}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {products.map((p, idx) => {
              const data = resolveProductData(p, idx);
              return (
                <tr key={`${p.name}-${idx}`} className={idx % 2 === 1 ? "bg-slate-50/70" : ""}>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <ProductThumb src={data.imageUrl} alt={p.name} size="sm" />
                      <div>
                        {p.badge && (
                          <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 mb-1">
                            {p.badge}
                          </span>
                        )}
                        <p className="font-display font-extrabold text-slate-900 leading-snug">
                          {p.name}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 max-w-[220px]">
                    {p.idealFor || p.summary || "Uso técnico recomendado"}
                  </td>
                  {specKeys.map((k) => (
                    <td key={k} className="px-4 py-3.5 font-semibold text-slate-800 whitespace-nowrap">
                      {p.specs?.[k] || "—"}
                    </td>
                  ))}
                  {region === "ES" && liveReady && (
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {data.isOutOfStock ? (
                        <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
                          Sin stock
                        </span>
                      ) : data.hasLivePrice ? (
                        <div className="flex flex-col">
                          <span className="font-display text-sm font-extrabold text-slate-950">
                            {data.priceDisplay}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {data.savingsPct && (
                              <span className="text-[10px] font-extrabold text-emerald-700">
                                -{data.savingsPct}%
                              </span>
                            )}
                            {data.inStock && (
                              <span className="text-[10px] font-bold text-emerald-700">
                                ✓ En stock
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">Consultar</span>
                      )}
                    </td>
                  )}
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <a
                      href={data.href}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-2xs transition hover:bg-amber-400"
                    >
                      Ver oferta ↗
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  if (variant === "inline") {
    const p = products[0];
    const data = resolveProductData(p, 0);
    return (
      <aside
        aria-label="Recomendación técnica en Amazon"
        className="my-8 rounded-2xl border-2 border-amber-400/75 bg-gradient-to-br from-amber-50/90 via-white to-slate-50 p-5 sm:p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-400/50 px-3 py-0.5 text-xs font-extrabold text-amber-950">
            {p.badge || "Recomendación técnica"}
          </span>
          {RegionSwitch}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <ProductThumb src={data.imageUrl} alt={p.name} size="md" />
            <div className="min-w-0">
              <h3 className="font-display text-lg font-extrabold text-slate-900">{p.name}</h3>
              {p.summary && (
                <p className="mt-1 text-sm text-slate-700 leading-relaxed">{p.summary}</p>
              )}
              {p.idealFor && (
                <p className="mt-1.5 text-xs font-semibold text-slate-500">
                  Ideal para: <span className="text-slate-800">{p.idealFor}</span>
                </p>
              )}
              {renderLivePriceBlock(data)}
              {renderVariationsSelector(0)}
            </div>
          </div>
          <a
            href={data.href}
            target="_blank"
            rel="nofollow sponsored noopener noreferrer"
            data-magnetic
            className="btn btn-amber shine shrink-0 text-sm"
          >
            {data.hasLivePrice ? `Comprar en ${storeShort} →` : `Ver precio en ${storeLabel} →`}
          </a>
        </div>
        {latestFetchedAt && region === "ES" && (
          <p className="mt-3 text-[11px] text-slate-500">
            Actualizado el {latestFetchedAt} · {AMAZON_DISCLOSURE}
          </p>
        )}
      </aside>
    );
  }

  if (variant === "sidebar") {
    return (
      <div className="rounded-2xl border border-amber-300/80 bg-gradient-to-b from-amber-50/70 to-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
            En {storeLabel}
          </span>
          {RegionSwitch}
        </div>
        <div className="space-y-3">
          {products.slice(0, 3).map((p, idx) => {
            const data = resolveProductData(p, idx);
            return (
              <div key={p.name} className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                <div className="flex items-start gap-2.5">
                  <ProductThumb src={data.imageUrl} alt={p.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    {p.badge && (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
                        {p.badge}
                      </span>
                    )}
                    <p className="font-display text-sm font-bold text-slate-900 leading-snug">
                      {p.name}
                    </p>
                    {p.idealFor && (
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">{p.idealFor}</p>
                    )}
                  </div>
                </div>
                {renderLivePriceBlock(data, true)}
                <a
                  href={data.href}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  className="mt-2.5 inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-amber-500 hover:text-slate-950 transition-colors"
                >
                  Comprobar en {storeShort} ↗
                </a>
              </div>
            );
          })}
        </div>
        {LegalFooter}
      </div>
    );
  }

  if (variant === "showcase" || variant === "vs" || variant === "verdict") {
    const gridClass =
      variant === "vs"
        ? "grid gap-5 md:grid-cols-2"
        : variant === "verdict"
          ? "grid gap-5 md:grid-cols-2"
          : "grid gap-6 md:grid-cols-3";

    return (
      <section aria-labelledby="showcase-amazon-heading" className="my-2">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="eyebrow">
              {variant === "verdict"
                ? "Veredicto Técnico"
                : variant === "vs"
                  ? "Cara a Cara"
                  : "Selección Destacada Amazon"}
            </span>
            <h2
              id="showcase-amazon-heading"
              className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-slate-950"
            >
              {heading}
            </h2>
            {subheading && (
              <p className="mt-1.5 max-w-2xl text-sm sm:text-base text-slate-600">{subheading}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {ViewToggle}
            {RegionSwitch}
          </div>
        </div>

        {viewMode === "table" && supportsViewToggle ? (
          renderComparisonTableView()
        ) : (
          <div className={gridClass}>
            {products.map((p, idx) => {
              const data = resolveProductData(p, idx);
              const specEntries = p.specs ? Object.entries(p.specs).slice(0, 4) : [];
              return (
                <article
                  key={`${p.name}-${idx}`}
                  className={`spot flex flex-col justify-between rounded-3xl border bg-white p-5 sm:p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-lg ${
                    variant === "verdict" && idx === 0
                      ? "border-amber-400 ring-2 ring-amber-400/30"
                      : "border-slate-200"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-950 text-xs font-extrabold text-amber-400">
                        {idx + 1}
                      </span>
                      {p.badge && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-950">
                          {p.badge}
                        </span>
                      )}
                    </div>

                    <div className="mb-4">
                      <ProductThumb src={data.imageUrl} alt={p.name} size="lg" />
                    </div>

                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-950 leading-snug">
                      {p.name}
                    </h3>

                    {renderLivePriceBlock(data)}

                    {p.idealFor && (
                      <p className="mt-2 text-xs font-semibold text-sky-800">
                        Ideal para: {p.idealFor}
                      </p>
                    )}

                    {p.summary && (
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{p.summary}</p>
                    )}

                    {specEntries.length > 0 && (
                      <dl className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/70 bg-slate-50 p-3">
                        {specEntries.map(([k, v]) => (
                          <div key={k}>
                            <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                              {k}
                            </dt>
                            <dd className="text-xs font-bold text-slate-900">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    {renderVariationsSelector(idx)}
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100">
                    <a
                      href={data.href}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      data-magnetic
                      className="btn btn-amber shine w-full text-sm"
                    >
                      {data.hasLivePrice
                        ? `Ver en ${storeShort} (${data.priceDisplay}) ↗`
                        : `Ver precio en ${storeShort} ↗`}
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {LegalFooter}
      </section>
    );
  }

  // Full detailed technical cards variant ("cards")
  return (
    <section aria-labelledby="modelos-recomendados" className="my-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2
          id="modelos-recomendados"
          className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900"
        >
          {heading}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {ViewToggle}
          {RegionSwitch}
        </div>
      </div>

      {viewMode === "table" && supportsViewToggle ? (
        renderComparisonTableView()
      ) : (
        <div className="space-y-5">
          {products.map((p, idx) => {
            const data = resolveProductData(p, idx);
            const specEntries = p.specs ? Object.entries(p.specs) : [];
            return (
              <div
                key={`${p.name}-${idx}`}
                data-reveal
                className="spot rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs transition hover:border-amber-400/80 hover:shadow-md"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <ProductThumb src={data.imageUrl} alt={p.name} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-extrabold text-amber-400">
                          {idx + 1}
                        </span>
                        {p.badge && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-900">
                            {p.badge}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 font-display text-xl font-extrabold text-slate-900">
                        {p.name}
                      </h3>
                      {p.idealFor && (
                        <p className="mt-1 text-xs font-semibold text-sky-800">
                          Uso recomendado: {p.idealFor}
                        </p>
                      )}
                      {renderLivePriceBlock(data)}
                    </div>
                  </div>
                  <a
                    href={data.href}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    data-magnetic
                    className="btn btn-amber shine shrink-0 text-sm"
                  >
                    Ver en {storeShort} ↗
                  </a>
                </div>

                {renderVariationsSelector(idx)}

                {p.summary && (
                  <p className="mt-3 text-sm sm:text-[0.98rem] leading-relaxed text-slate-700">
                    {p.summary}
                  </p>
                )}

                {specEntries.length > 0 && (
                  <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl bg-slate-50 p-3.5 border border-slate-200/70">
                    {specEntries.map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                          {k}
                        </dt>
                        <dd className="text-xs sm:text-sm font-bold text-slate-900">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {(p.pros?.length || p.cons?.length) && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
                    {p.pros && p.pros.length > 0 && (
                      <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3.5">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 mb-1.5">
                          Puntos a favor
                        </p>
                        <ul className="space-y-1 text-slate-700 text-xs sm:text-sm">
                          {p.pros.map((pro) => (
                            <li key={pro} className="flex gap-1.5">
                              <span className="text-emerald-600 font-bold">✓</span>
                              <span>{pro}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {p.cons && p.cons.length > 0 && (
                      <div className="rounded-xl bg-rose-50/70 border border-rose-200/70 p-3.5">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-rose-900 mb-1.5">
                          A tener en cuenta
                        </p>
                        <ul className="space-y-1 text-slate-700 text-xs sm:text-sm">
                          {p.cons.map((con) => (
                            <li key={con} className="flex gap-1.5">
                              <span className="text-rose-600 font-bold">−</span>
                              <span>{con}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {LegalFooter}
    </section>
  );
}
