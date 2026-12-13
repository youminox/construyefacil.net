"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { SearchCardItem } from "@/lib/articles-server";

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export default function HeroSearch({ items }: { items: SearchCardItem[] }) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = norm(query.trim());
    if (q.length < 2) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return items
      .filter((it) => {
        const hay = norm(`${it.title} ${it.category} ${it.excerpt}`);
        return tokens.every((t) => hay.includes(t));
      })
      .slice(0, 6);
  }, [query, items]);

  return (
    <div className="relative w-full max-w-2xl">
      <label htmlFor="cf-hero-search" className="sr-only">
        Buscar guías de taladros, herramientas y construcción
      </label>
      <div className="flex items-center rounded-2xl border-2 border-slate-700 bg-slate-900/90 px-4 py-2.5 shadow-xl focus-within:border-amber-400 transition-colors">
        <svg className="h-5 w-5 text-amber-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
          <circle cx="11" cy="11" r="7" />
          <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
        </svg>
        <input
          id="cf-hero-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ej: DeWalt vs Makita, broca concreto, rotomartillo SDS, nivel láser..."
          className="w-full bg-transparent px-3 py-1.5 text-sm sm:text-base text-white placeholder:text-slate-400 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="text-xs font-bold text-slate-400 hover:text-white px-2 cursor-pointer"
          >
            Limpiar
          </button>
        )}
      </div>

      {results.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <ul className="divide-y divide-slate-100">
            {results.map((r) => (
              <li key={r.path}>
                <Link
                  href={r.path}
                  onClick={() => setQuery("")}
                  className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-amber-50 transition-colors"
                >
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900">{r.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-1">{r.excerpt}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                    {r.type === "transactional" ? "Comparativa" : "Guía"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
