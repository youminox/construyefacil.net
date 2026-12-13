"use client";

import { useEffect, useState } from "react";
import {
  buildAmazonSearchUrl,
  detectUserAmazonRegion,
  saveUserAmazonRegion,
  type AmazonStoreRegion,
  type ProductRecommendation,
} from "@/lib/amazon";
import { AMAZON_DISCLOSURE } from "@/lib/site";

interface AmazonAffiliateBoxProps {
  products: ProductRecommendation[];
  variant?: "cards" | "inline" | "sidebar";
  heading?: string;
}

export default function AmazonAffiliateBox({
  products,
  variant = "cards",
  heading = "Modelos analizados y recomendados",
}: AmazonAffiliateBoxProps) {
  const [region, setRegion] = useState<AmazonStoreRegion>("US");

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  const choose = (r: AmazonStoreRegion) => {
    setRegion(r);
    saveUserAmazonRegion(r);
  };

  if (!products || products.length === 0) return null;

  const storeLabel = region === "ES" ? "Amazon España" : "Amazon USA / Global";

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

  if (variant === "inline") {
    const p = products[0];
    const href = buildAmazonSearchUrl(p.query || p.name, region);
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
          <div>
            <h3 className="font-display text-lg font-extrabold text-slate-900">{p.name}</h3>
            {p.summary && <p className="mt-1 text-sm text-slate-700 leading-relaxed">{p.summary}</p>}
            {p.idealFor && (
              <p className="mt-1.5 text-xs font-semibold text-slate-500">
                Ideal para: <span className="text-slate-800">{p.idealFor}</span>
              </p>
            )}
          </div>
          <a
            href={href}
            target="_blank"
            rel="nofollow sponsored noopener noreferrer"
            data-magnetic
            className="btn btn-amber shine shrink-0 text-sm"
          >
            Ver precio en {storeLabel} →
          </a>
        </div>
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
          {products.slice(0, 3).map((p) => (
            <div key={p.name} className="rounded-xl border border-slate-200/80 bg-white p-3.5">
              {p.badge && (
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
                  {p.badge}
                </span>
              )}
              <p className="font-display text-sm font-bold text-slate-900 leading-snug">{p.name}</p>
              {p.idealFor && <p className="mt-1 text-xs text-slate-600 line-clamp-2">{p.idealFor}</p>}
              <a
                href={buildAmazonSearchUrl(p.query || p.name, region)}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                className="mt-2.5 inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-amber-500 hover:text-slate-950 transition-colors"
              >
                Comprobar en {region === "ES" ? "Amazon.es" : "Amazon.com"} ↗
              </a>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-snug text-slate-500">{AMAZON_DISCLOSURE}</p>
      </div>
    );
  }

  // Full detailed technical cards variant
  return (
    <section aria-labelledby="modelos-recomendados" className="my-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 id="modelos-recomendados" className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
          {heading}
        </h2>
        {RegionSwitch}
      </div>

      <div className="space-y-5">
        {products.map((p, idx) => {
          const href = buildAmazonSearchUrl(p.query || p.name, region);
          const specEntries = p.specs ? Object.entries(p.specs) : [];
          return (
            <div
              key={`${p.name}-${idx}`}
              data-reveal
              className="spot rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs transition hover:border-amber-400/80 hover:shadow-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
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
                  <h3 className="mt-2 font-display text-xl font-extrabold text-slate-900">{p.name}</h3>
                  {p.idealFor && (
                    <p className="mt-1 text-xs font-semibold text-sky-800">
                      Uso recomendado: {p.idealFor}
                    </p>
                  )}
                </div>
                <a
                  href={href}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  data-magnetic
                  className="btn btn-amber shine text-sm"
                >
                  Ver en {region === "ES" ? "Amazon.es" : "Amazon.com"} ↗
                </a>
              </div>

              {p.summary && (
                <p className="mt-3 text-sm sm:text-[0.98rem] leading-relaxed text-slate-700">{p.summary}</p>
              )}

              {specEntries.length > 0 && (
                <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl bg-slate-50 p-3.5 border border-slate-200/70">
                  {specEntries.map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{k}</dt>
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
      <p className="mt-3 text-xs text-slate-500">{AMAZON_DISCLOSURE}</p>
    </section>
  );
}
