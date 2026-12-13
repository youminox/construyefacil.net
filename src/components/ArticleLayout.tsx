import Image from "next/image";
import Link from "next/link";
import Header from "./Header";
import Footer from "./Footer";
import ReadingProgress from "./ReadingProgress";
import Breadcrumbs, { JsonLd } from "./Breadcrumbs";
import AmazonAffiliateBox from "./AmazonAffiliateBox";
import ArticleCard from "./ArticleCard";
import type { ArticleDocument, ArticleIndexEntry, CategoryHub } from "@/lib/articles-server";
import { OWNER_SHORT, SITE_NAME, SITE_URL } from "@/lib/site";

function formatEsDate(iso: string) {
  try {
    return new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("es-ES", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function ArticleLayout({
  doc,
  category,
  related,
}: {
  doc: ArticleDocument;
  category: CategoryHub;
  related: ArticleIndexEntry[];
}) {
  const url = `${SITE_URL}${doc.path}`;
  const hasImage = Boolean(doc.image?.src);
  const displayDate = doc.seoStatus === "vault" ? doc.releaseAt : doc.dateModified || doc.datePublished;

  const graph: Record<string, unknown>[] = [
    {
      "@type": "Article",
      "@id": `${url}#article`,
      headline: doc.title,
      description: doc.excerpt,
      inLanguage: "es",
      datePublished: doc.seoStatus === "vault" ? doc.releaseAt : doc.datePublished,
      dateModified: displayDate,
      mainEntityOfPage: url,
      author: {
        "@type": "Person",
        name: OWNER_SHORT,
        url: `${SITE_URL}/sobre-nosotros/`,
      },
      publisher: {
        "@type": "Organization",
        "@id": `${SITE_URL}/#org`,
        name: SITE_NAME,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.svg` },
      },
      ...(hasImage && doc.image ? { image: `${SITE_URL}${doc.image.src}` } : {}),
    },
  ];

  if (doc.type === "transactional" && doc.products.length > 0) {
    graph.push({
      "@type": "ItemList",
      "@id": `${url}#itemlist`,
      name: doc.title,
      numberOfItems: doc.products.length,
      itemListElement: doc.products.map((p, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: p.name,
      })),
    });
  }

  if (doc.faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: doc.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.a,
        },
      })),
    });
  }

  return (
    <>
      <ReadingProgress />
      <Header />
      <JsonLd data={{ "@context": "https://schema.org", "@graph": graph }} />

      <main className="pt-[68px]">
        {/* Cabecera dual: con fotografía real .webp <100KB o tipográfica industrial limpia sin contenedores vacíos */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-slate-50 via-white to-white">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-400/12 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 top-12 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />

          <div className="wrap relative py-8 sm:py-11">
            <Breadcrumbs
              items={[
                { name: category.name, href: `/category/${category.slug}/` },
                { name: doc.title, href: doc.path },
              ]}
            />

            <div className={`mt-5 grid items-center gap-8 ${hasImage ? "lg:grid-cols-[1.15fr_0.95fr]" : "max-w-4xl"}`}>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/category/${category.slug}/`} className="eyebrow hover:bg-amber-100">
                    {category.shortName}
                  </Link>
                  <span className="rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                    {doc.type === "transactional" ? "Comparativa Técnica" : "Guía Práctica"}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {doc.readingMinutes} min de lectura · {doc.words.toLocaleString("es-ES")} palabras
                  </span>
                </div>

                <h1 className="mt-3.5 font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold leading-[1.08] text-slate-950">
                  {doc.title}
                </h1>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-600">
                  <span>
                    Equipo técnico de{" "}
                    <Link href="/sobre-nosotros/" className="font-bold text-slate-900 underline decoration-amber-400 underline-offset-2">
                      {SITE_NAME} ({OWNER_SHORT})
                    </Link>
                  </span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={displayDate}>Actualizado el {formatEsDate(displayDate)}</time>
                </div>

                {/* Caja de Veredicto Rápido / Respuesta Directa para Featured Snippet */}
                {doc.quickAnswer && (
                  <div className="mt-6 rounded-2xl border-l-4 border-amber-500 bg-white p-5 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.28)] border border-slate-200/80">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                      {doc.type === "transactional" ? "Veredicto rápido" : "Respuesta directa"}
                    </p>
                    <p className="mt-1.5 text-sm sm:text-[1.02rem] leading-relaxed text-slate-800">
                      {doc.quickAnswer}
                    </p>
                  </div>
                )}
              </div>

              {hasImage && doc.image && (
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-xl">
                  <Image
                    src={doc.image.src}
                    alt={doc.image.alt || doc.title}
                    fill
                    priority
                    fetchPriority="high"
                    sizes="(max-width: 1024px) 100vw, 540px"
                    className="object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Cuerpo del artículo + barra lateral sticky */}
        <div className="wrap mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_310px]">
          <article className="min-w-0">
            {/* Puntos clave */}
            {doc.keyPoints.length > 0 && (
              <div className="mb-7 rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
                <p className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-900">
                  Puntos clave de esta guía
                </p>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {doc.keyPoints.map((kp) => (
                    <li key={kp} className="flex items-start gap-2.5">
                      <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                      <span>{kp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tabla de contenidos en móvil */}
            {doc.toc.length >= 2 && (
              <details className="mb-7 rounded-2xl border border-slate-200 bg-white p-4 text-sm lg:hidden">
                <summary className="cursor-pointer font-display font-bold text-slate-900">
                  Tabla de contenidos ({doc.toc.length} secciones)
                </summary>
                <ol className="mt-3 space-y-2 pl-4 list-decimal text-slate-700">
                  {doc.toc.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="hover:text-amber-700">
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </details>
            )}

            {/* Tabla comparativa superior en artículos transaccionales */}
            {doc.comparison && doc.comparison.columns?.length > 0 && doc.comparison.rows?.length > 0 && (
              <section aria-labelledby="tabla-comparativa" className="mb-8">
                <h2 id="tabla-comparativa" className="font-display text-2xl font-extrabold text-slate-900 mb-3">
                  Tabla comparativa técnica
                </h2>
                <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead className="bg-slate-900 text-white font-display">
                      <tr>
                        {doc.comparison.columns.map((col) => (
                          <th key={col} className="px-4 py-3 font-bold whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {doc.comparison.rows.map((row, rIdx) => (
                        <tr key={rIdx} className={rIdx % 2 === 1 ? "bg-slate-50/70" : ""}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-4 py-3 ${cIdx === 0 ? "font-bold text-slate-900" : "text-slate-700"}`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Bloque inline contextual de Amazon en informativos o listado completo en transaccionales */}
            {doc.type === "transactional" && doc.products.length > 0 && (
              <AmazonAffiliateBox
                products={doc.products}
                variant="cards"
                heading="Análisis de modelos destacados"
              />
            )}

            {/* Cuerpo editorial HTML */}
            <div
              className="article-prose"
              dangerouslySetInnerHTML={{ __html: doc.html }}
            />

            {/* Tarjeta contextual Amazon en artículos informativos */}
            {doc.type === "informational" && doc.products.length > 0 && (
              <AmazonAffiliateBox products={doc.products} variant="inline" />
            )}

            {/* Preguntas frecuentes desplegables */}
            {doc.faqs.length > 0 && (
              <section aria-labelledby="preguntas-frecuentes" className="mt-12">
                <h2 id="preguntas-frecuentes" className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                  Preguntas frecuentes
                </h2>
                <div className="mt-4 space-y-3">
                  {doc.faqs.map((f) => (
                    <details
                      key={f.q}
                      className="group rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 open:border-amber-400/80 open:bg-amber-50/20"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-base font-bold text-slate-900">
                        <span>{f.q}</span>
                        <span className="text-amber-600 transition-transform group-open:rotate-45 text-xl leading-none">
                          +
                        </span>
                      </summary>
                      <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-700">{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {/* Caja E-E-A-T de autoría y metodología */}
            <section className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                    Revisión Técnica · E-E-A-T
                  </p>
                  <p className="mt-1 font-display text-lg font-extrabold text-slate-900">
                    Equipo Editorial de {SITE_NAME} · Dirigido por {OWNER_SHORT}
                  </p>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    Contraste de fichas oficiales del fabricante (voltaje, par Nm, julios EPTA, encastres SDS y compatibilidad de baterías) con foco en durabilidad real y seguridad en obra.
                  </p>
                </div>
                <Link href="/sobre-nosotros/" className="btn btn-ghost shrink-0 text-xs">
                  Ver metodología →
                </Link>
              </div>
            </section>

            {/* Artículos relacionados (filtrados cronológicamente: solo publicados hoy) */}
            {related.length > 0 && (
              <section aria-labelledby="guias-relacionadas" className="mt-14">
                <h2 id="guias-relacionadas" className="font-display text-2xl font-extrabold text-slate-900 mb-5">
                  Guías relacionadas
                </h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  {related.map((r) => (
                    <ArticleCard key={r.path} article={r} showImage={false} />
                  ))}
                </div>
              </section>
            )}
          </article>

          {/* Columna lateral sticky en escritorio */}
          <aside className="space-y-6 lg:sticky lg:top-[86px] lg:self-start">
            {doc.toc.length >= 2 && (
              <div className="hidden lg:block rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <p className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  En esta guía
                </p>
                <ol className="mt-3 space-y-2 text-xs leading-snug text-slate-700">
                  {doc.toc.map((h) => (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        className="block py-0.5 hover:text-amber-700 transition-colors"
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {doc.products.length > 0 && (
              <AmazonAffiliateBox products={doc.products} variant="sidebar" />
            )}

            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                Herramientas gratis
              </p>
              <p className="mt-1.5 font-display text-base font-bold">
                ¿Dudas con tu broca o cantidad de material?
              </p>
              <div className="mt-4 space-y-2">
                <Link
                  href="/herramientas/selector-de-taladro-y-broca/"
                  className="block rounded-xl bg-white/10 px-3.5 py-2.5 text-xs font-bold hover:bg-amber-500 hover:text-slate-950 transition-colors"
                >
                  Selector de taladro y broca →
                </Link>
                <Link
                  href="/herramientas/calculadora-materiales-construccion/"
                  className="block rounded-xl bg-white/10 px-3.5 py-2.5 text-xs font-bold hover:bg-amber-500 hover:text-slate-950 transition-colors"
                >
                  Calculadora de materiales m² →
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </>
  );
}
