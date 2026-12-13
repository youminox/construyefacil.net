import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import ArticleCard from "@/components/ArticleCard";
import AdSenseUnit from "@/components/AdSenseUnit";
import { getCategories, getCategory, getPublishedByCategory } from "@/lib/articles-server";
import { ADSENSE_SLOT_DISPLAY, PER_PAGE, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export function generateStaticParams() {
  return getCategories().map((c) => ({ cat: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ cat: string }>;
}): Promise<Metadata> {
  const { cat } = await params;
  const category = getCategory(cat);
  if (!category) return {};
  const url = `${SITE_URL}/category/${category.slug}/`;
  return {
    title: `${category.name}: guías técnicas y comparativas | ${SITE_NAME}`,
    description: category.description,
    alternates: { canonical: url },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ cat: string }>;
}) {
  const { cat } = await params;
  const category = getCategory(cat);
  if (!category) notFound();

  const all = getPublishedByCategory(cat);
  const totalPages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const slice = all.slice(0, PER_PAGE);
  const allCats = getCategories();

  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white py-10">
          <div className="wrap">
            <Breadcrumbs items={[{ name: category.name, href: `/category/${category.slug}/` }]} />
            <div className="mt-4 max-w-3xl">
              <span className="eyebrow">Hub Temático · {all.length} guías activas</span>
              <h1 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold text-slate-950">
                {category.name}
              </h1>
              <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
                {category.description}
              </p>
            </div>
          </div>
        </section>

        <section className="wrap py-10">
          {slice.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
              <p className="text-slate-700 font-semibold">
                Nuevas guías técnicas de esta sección se incorporan progresivamente.
              </p>
              <Link href="/" className="btn btn-amber mt-4 text-sm">
                Explorar todas las categorías →
              </Link>
            </div>
          ) : (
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
          )}

          {/* Paginación HTML rastreable */}
          {totalPages > 1 && (
            <nav aria-label="Paginación de categoría" className="mt-10 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-amber-400">
                1
              </span>
              {Array.from({ length: totalPages - 1 }, (_, i) => i + 2).map((p) => (
                <Link
                  key={p}
                  href={`/category/${category.slug}/page/${p}/`}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-amber-400 hover:text-amber-700"
                >
                  {p}
                </Link>
              ))}
              <Link
                href={`/category/${category.slug}/page/2/`}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
              >
                Siguiente →
              </Link>
            </nav>
          )}

          <AdSenseUnit slot={ADSENSE_SLOT_DISPLAY} variant="display" className="mt-10" />

          {/* Enlaces cruzados a otros Hubs */}
          <div className="mt-14 border-t border-slate-200 pt-8">
            <h2 className="font-display text-lg font-extrabold text-slate-900">Otras categorías técnicas</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {allCats
                .filter((c) => c.slug !== category.slug)
                .map((c) => (
                  <Link
                    key={c.slug}
                    href={`/category/${c.slug}/`}
                    className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-amber-400 hover:text-amber-800"
                  >
                    {c.shortName}
                  </Link>
                ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
