"use client";

import { useEffect, useState } from "react";
import {
  buildAmazonSearchUrl,
  detectUserAmazonRegion,
  type AmazonStoreRegion,
  type ProductRecommendation,
} from "@/lib/amazon";

interface ComparisonTableProps {
  comparison: {
    columns: string[];
    rows: string[][];
  };
  products: ProductRecommendation[];
}

export default function ComparisonTable({ comparison, products }: ComparisonTableProps) {
  const [region, setRegion] = useState<AmazonStoreRegion>("US");

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  if (!comparison?.columns?.length || !comparison?.rows?.length) return null;

  const storeShort = region === "ES" ? "Amazon.es" : "Amazon.com";

  return (
    <section aria-labelledby="tabla-comparativa" className="mb-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h2 id="tabla-comparativa" className="font-display text-2xl font-extrabold text-slate-900">
          Tabla comparativa técnica
        </h2>
        <span className="text-xs font-semibold text-slate-500">
          Precios y stock en {storeShort}
        </span>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead className="bg-slate-900 text-white font-display">
            <tr>
              {comparison.columns.map((col) => (
                <th key={col} className="px-4 py-3 font-bold whitespace-nowrap">
                  {col}
                </th>
              ))}
              <th className="px-4 py-3 font-bold whitespace-nowrap text-right">Precio / Oferta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {comparison.rows.map((row, rIdx) => {
              const matched = products[rIdx];
              const query = matched?.query || matched?.name || row[0] || "";
              const href = buildAmazonSearchUrl(query, region);
              return (
                <tr key={rIdx} className={rIdx % 2 === 1 ? "bg-slate-50/70" : ""}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-4 py-3 ${cIdx === 0 ? "font-bold text-slate-900" : "text-slate-700"}`}
                    >
                      {cell}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <a
                      href={href}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 shadow-2xs transition hover:bg-amber-400"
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
    </section>
  );
}
