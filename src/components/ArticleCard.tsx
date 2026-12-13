import Image from "next/image";
import Link from "next/link";
import type { ArticleIndexEntry } from "@/lib/articles-server";

export default function ArticleCard({
  article,
  categoryLabel,
  showImage = true,
}: {
  article: ArticleIndexEntry;
  categoryLabel?: string;
  showImage?: boolean;
}) {
  const hasImg = showImage && Boolean(article.image?.src);

  return (
    <article
      data-reveal
      className="spot group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md"
    >
      {hasImg && article.image && (
        <Link href={article.path} className="relative block aspect-[16/9] w-full overflow-hidden bg-slate-100">
          <Image
            src={article.image.src}
            alt={article.image.alt || article.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
          <span className="absolute left-3 top-3 rounded-full bg-slate-950/85 px-2.5 py-1 text-[11px] font-bold text-amber-400 backdrop-blur-xs">
            {article.type === "transactional" ? "Comparativa" : "Guía técnica"}
          </span>
        </Link>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
            {categoryLabel || article.category}
          </span>
          {!hasImg && (
            <span
              className={`rounded-md px-2 py-0.5 ${
                article.type === "transactional"
                  ? "bg-amber-100 text-amber-900"
                  : "bg-sky-100 text-sky-900"
              }`}
            >
              {article.type === "transactional" ? "Comparativa" : "Guía"}
            </span>
          )}
          <span className="text-slate-400 ml-auto font-semibold normal-case">
            {article.readingMinutes} min
          </span>
        </div>

        <h3 className="mt-2.5 font-display text-lg font-extrabold leading-snug text-slate-900 group-hover:text-amber-700 transition-colors">
          <Link href={article.path}>{article.title}</Link>
        </h3>

        {article.excerpt && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {article.excerpt}
          </p>
        )}

        <div className="mt-auto pt-4 flex items-center justify-between text-xs font-bold text-slate-800">
          <Link href={article.path} className="inline-flex items-center gap-1 group-hover:text-amber-700">
            <span>Leer análisis completo</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
