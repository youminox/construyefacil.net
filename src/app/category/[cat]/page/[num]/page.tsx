import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import ArticleCard from "@/components/ArticleCard";
import { getCategory, getPublishedByCategory } from "@/lib/articles-server";
import { PER_PAGE, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ cat: string; num: string }>;
}): Promise<Metadata> {
  const { cat, num } = await params;
  const category = getCategory(cat);
  const pageNum = Number(num);
  if (!category || !Number.isInteger(pageNum) || pageNum < 2) return {};
  const url = `${SITE_URL}/category/${category.slug}/page/${pageNum}/`;
  return {
    title: `${category.name} — Página ${pageNum} | ${SITE_NAME}`,
    description: `${category.description} (Página ${pageNum}).`,
    alternates: { canonical: url },
  };
}

export default async function CategoryPaginatedPage({
  params,
}: {
  params: Promise<{ cat: string; num: string }>;
}) {
  const { cat, num } = await params;
  const category = getCategory(cat);
  if (!category) notFound();

  const pageNum = Number(num);
  if (!Number.isInteger(pageNum) || pageNum <= 1) {
    permanentRedirect(`/category/${cat}/`);
  }

  const all = getPublishedByCategory(cat);
  const totalPages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  if (pageNum > totalPages) {
    permanentRedirect(`/category/${cat}/`);
  }

  const start = (pageNum - 1) * PER_PAGE;
  const slice = all.slice(start, start + PER_PAGE);

  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="border-b border-slate-200 bg-slate-50 py-9">
          <div className="wrap">
            <Breadcrumbs
              items={[
                { name: category.name, href: `/category/${category.slug}/` },
                { name: `Página ${pageNum}`, href: `/category/${category.slug}/page/${pageNum}/` },
              ]}
            />
            <h1 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold text-slate-950">
              {category.name} · Página {pageNum} de {totalPages}
            </h1>
          </div>
        </section>

        <section className="wrap py-10">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {slice.map((art) => (
              <ArticleCard
                key={art.path}
                article={art}
                categoryLabel={category.shortName}
                showImage={Boolean(art.image?.src)}
              />
            ))}
          </div>

          <nav aria-label="Paginación de categoría" className="mt-10 flex flex-wrap items-center justify-center gap-2">
            <Link
              href={pageNum === 2 ? `/category/${cat}/` : `/category/${cat}/page/${pageNum - 1}/`}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-amber-400"
            >
              ← Anterior
            </Link>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
              const href = p === 1 ? `/category/${cat}/` : `/category/${cat}/page/${p}/`;
              return p === pageNum ? (
                <span key={p} className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-amber-400">
                  {p}
                </span>
              ) : (
                <Link
                  key={p}
                  href={href}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-amber-400"
                >
                  {p}
                </Link>
              );
            })}
            {pageNum < totalPages && (
              <Link
                href={`/category/${cat}/page/${pageNum + 1}/`}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
              >
                Siguiente →
              </Link>
            )}
          </nav>
        </section>
      </main>
      <Footer />
    </>
  );
}
