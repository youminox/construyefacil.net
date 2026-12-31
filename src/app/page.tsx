import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ReadingProgress from "@/components/ReadingProgress";
import HeroSearch from "@/components/HeroSearch";
import ArticleCard from "@/components/ArticleCard";
import AmazonAffiliateBox from "@/components/AmazonAffiliateBox";
import { JsonLd } from "@/components/Breadcrumbs";
import { HOME_STAR_PRODUCTS } from "@/lib/amazon";
import {
  getActiveSearchCatalog,
  getCategories,
  getFeaturedVisualArticles,
  getPublishedArticles,
} from "@/lib/articles-server";
import { SITE_NAME, SITE_URL, TOOL_LINKS, TOP_GSC_PATHS } from "@/lib/site";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: `${SITE_NAME}: comparativas de taladros, herramientas eléctricas y construcción fácil`,
  description:
    "Comparativas técnicas de taladros inalámbricos, rotomartillos, sierras, baterías y guías prácticas de bricolaje y obra. Especificaciones reales y calculadoras gratis.",
  alternates: { canonical: `${SITE_URL}/` },
};

const HOME_FAQS = [
  {
    q: "¿Qué voltaje conviene elegir en un taladro inalámbrico para casa u obra?",
    a: "Para montaje de muebles, madera blanda y trabajos ligeros en espacios estrechos, un modelo compacto de 12V ofrece ligereza y control. Para perforar mampostería, acero, madera dura y proyectos continuos de remodelación, las plataformas de 18V y 20V MAX con motor brushless son el estándar más rentable.",
  },
  {
    q: "¿Cuándo necesito un rotomartillo SDS-Plus en lugar de un taladro percutor?",
    a: "Un taladro percutor convencional sirve para ladrillo hueco y concreto ligero ocasional. Si vas a perforar hormigón armado, columnas, losas de techo o instalar anclajes de más de 8 mm de diámetro, el mecanismo electroneumático de un rotomartillo SDS-Plus reduce el esfuerzo y evita quemar brocas.",
  },
  {
    q: "¿DeWalt, Makita, Bosch o Milwaukee: qué ecosistema de baterías conviene más?",
    a: "Las cuatro marcas ofrecen gamas profesionales fiables. La decisión inteligente depende del catálogo de máquinas que planeas añadir en el futuro (sierras, amoladoras, niveles láser) para compartir las mismas baterías de 18V/20V y ahorrar en compras bare-tool sin cargador.",
  },
  {
    q: "¿Cómo funcionan los enlaces a Amazon España y Amazon Estados Unidos?",
    a: "Nuestras tarjetas detectan automáticamente tu región para mostrarte disponibilidad en Amazon.es o Amazon.com, y siempre puedes cambiar de tienda con un clic. No añadimos ningún sobreprecio al coste final del producto.",
  },
];

export default function HomePage() {
  const published = getPublishedArticles();
  const featuredVisual = getFeaturedVisualArticles(20);
  const categories = getCategories();
  const searchItems = getActiveSearchCatalog(450);

  const countByCat = new Map<string, number>();
  for (const a of published) {
    countByCat.set(a.category, (countByCat.get(a.category) || 0) + 1);
  }
  const catNames = new Map(categories.map((c) => [c.slug, c.shortName]));

  const byPath = new Map(published.map((a) => [a.path, a]));
  const topConsulted = TOP_GSC_PATHS.map((p) => byPath.get(p)).filter(
    (a): a is NonNullable<typeof a> => Boolean(a)
  );
  const topSet = new Set(topConsulted.map((a) => a.path));

  const latestGuides = published
    .filter((a) => !featuredVisual.some((f) => f.path === a.path) && !topSet.has(a.path))
    .slice(0, 12);

  return (
    <>
      <ReadingProgress />
      <Header />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: HOME_FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />

      <main className="pt-[68px]">
        {/* Hero Industrial Limpio (modelo prunex1.com adaptado a taller y construcción) */}
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-amber-500/18 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-sky-500/15 blur-3xl" />

          <div className="wrap relative py-14 sm:py-20">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <span>Ingeniería Práctica · Herramientas y Obra</span>
            </span>

            <h1 className="mt-4 max-w-4xl font-display text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold leading-[1.05] tracking-tight">
              Elige la herramienta exacta y ejecuta tus proyectos de{" "}
              <span className="text-amber-400">construcción fácil</span> sin errores.
            </h1>

            <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-slate-300">
              Comparativas técnicas basadas en par Nm, julios de impacto, voltaje real y ecosistemas
              de baterías. Sin relleno comercial: fichas verificadas, tablas claras y calculadoras de
              obra gratis.
            </p>

            <div className="mt-7">
              <HeroSearch items={searchItems} />
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/herramientas/selector-de-taladro-y-broca/"
                data-magnetic
                className="btn btn-amber shine text-sm"
              >
                Usar Selector de Taladro y Broca →
              </Link>
              <Link
                href="/herramientas/calculadora-materiales-construccion/"
                className="btn border border-slate-700 bg-slate-900/80 text-sm text-white hover:border-amber-400"
              >
                Calculadora de Materiales m²
              </Link>
            </div>

            <dl className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-800/90 pt-7 text-sm">
              <div>
                <dt className="text-xs text-slate-400">Guías activas hoy</dt>
                <dd className="font-display text-2xl font-extrabold text-white">
                  {published.length.toLocaleString("es-ES")}+
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Silos técnicos</dt>
                <dd className="font-display text-2xl font-extrabold text-amber-400">
                  {categories.filter((c) => (countByCat.get(c.slug) || 0) > 0).length}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Tiendas verificadas</dt>
                <dd className="font-display text-2xl font-extrabold text-white">ES · US</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Calculadoras gratis</dt>
                <dd className="font-display text-2xl font-extrabold text-sky-400">2 herramientas</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Herramientas estrella de construcción y medición (Amazon Creators API ES + US) */}
        <section className="border-b border-slate-200/80 bg-gradient-to-b from-slate-50/90 to-white py-12 sm:py-14">
          <div className="wrap">
            <AmazonAffiliateBox
              variant="showcase"
              products={HOME_STAR_PRODUCTS}
              heading="Herramientas estrella de construcción y medición"
              subheading="Selección técnica de taladro percutor, nivel láser verde y rotomartillo SDS-Plus con disponibilidad actualizada por tienda."
            />
          </div>
        </section>

        {/* SECCIÓN OBLIGATORIA DE ARTÍCULOS CON FOTOGRAFÍAS REALES (.webp < 100 KB) */}
        {featuredVisual.length > 0 && (
          <section className="wrap py-14 sm:py-16" aria-labelledby="galeria-destacada">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <span className="eyebrow">Comparativas Destacadas</span>
                <h2 id="galeria-destacada" className="mt-2 font-display text-2xl sm:text-4xl font-extrabold text-slate-950">
                  Análisis y comparativas con fotografía real
                </h2>
                <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-600">
                  Selección principal de máquinas y equipamiento evaluados por potencia, durabilidad y compatibilidad de baterías.
                </p>
              </div>
              <Link href="/category/mejor-marca/" className="btn btn-ghost text-xs sm:text-sm">
                Ver todas las comparativas →
              </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredVisual.map((art) => (
                <ArticleCard
                  key={art.path}
                  article={art}
                  categoryLabel={catNames.get(art.category) || art.category}
                  showImage={true}
                />
              ))}
            </div>
          </section>
        )}

        {/* Guías y comparativas más consultadas (tracción orgánica GSC directa desde portada) */}
        {topConsulted.length > 0 && (
          <section className="wrap py-12" aria-labelledby="guias-mas-consultadas">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="eyebrow">Lo Más Buscado en Taller y Obra</span>
                <h2 id="guias-mas-consultadas" className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
                  Guías técnicas y comparativas más consultadas
                </h2>
              </div>
              <Link href="/category/mejor-marca/" className="text-sm font-bold text-amber-700 hover:text-amber-800">
                Ver todas las comparativas →
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {topConsulted.map((a) => (
                <ArticleCard
                  key={a.path}
                  article={a}
                  categoryLabel={catNames.get(a.category) || a.category}
                  showImage={false}
                />
              ))}
            </div>
          </section>
        )}

        {/* Calculadoras interactivas de obra y selección de herramientas */}
        <section className="border-y border-slate-200 bg-slate-50 py-14" aria-labelledby="calculadoras-obra">
          <div className="wrap">
            <div className="max-w-2xl">
              <span className="eyebrow">Ingeniería Interactiva</span>
              <h2 id="calculadoras-obra" className="mt-2 font-display text-2xl sm:text-4xl font-extrabold text-slate-950">
                Calculadoras gratuitas para taller y remodelación
              </h2>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {TOOL_LINKS.map((tool) => (
                <Link
                  key={tool.href}
                  href={tool.href}
                  data-reveal
                  className="spot group rounded-3xl border border-slate-200 bg-white p-7 shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-lg"
                >
                  <span className="rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    {tool.badge}
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                    {tool.name}
                  </h3>
                  <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-600">
                    {tool.short}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900 group-hover:text-amber-700">
                    Abrir calculadora ahora →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Explorador de Silos / Categorías */}
        <section className="wrap py-14" aria-labelledby="explorar-silos">
          <div className="mb-8">
            <span className="eyebrow">Arquitectura por Especialidad</span>
            <h2 id="explorar-silos" className="mt-2 font-display text-2xl sm:text-4xl font-extrabold text-slate-950">
              Explora cada categoría de herramientas y construcción
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories
              .filter((c) => (countByCat.get(c.slug) || 0) > 0)
              .map((c) => (
                <Link
                  key={c.slug}
                  href={`/category/${c.slug}/`}
                  data-reveal
                  className="spot group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-amber-400 hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-extrabold text-slate-900 group-hover:text-amber-700">
                      {c.name}
                    </h3>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {countByCat.get(c.slug) || 0}
                    </span>
                  </div>
                  <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 line-clamp-2">
                    {c.description}
                  </p>
                </Link>
              ))}
          </div>
        </section>

        {/* Últimas guías técnicas sin relleno visual */}
        {latestGuides.length > 0 && (
          <section className="wrap pb-14" aria-labelledby="ultimas-guias">
            <div className="mb-7">
              <span className="eyebrow">Biblioteca Técnica</span>
              <h2 id="ultimas-guias" className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
                Guías recientes de mantenimiento, perforación y reforma
              </h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {latestGuides.map((a) => (
                <ArticleCard
                  key={a.path}
                  article={a}
                  categoryLabel={catNames.get(a.category) || a.category}
                  showImage={false}
                />
              ))}
            </div>
          </section>
        )}

        {/* Preguntas frecuentes de portada */}
        <section className="wrap pb-6" aria-labelledby="faq-home">
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-10">
            <h2 id="faq-home" className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
              Preguntas frecuentes sobre herramientas y compra
            </h2>
            <div className="mt-6 space-y-3">
              {HOME_FAQS.map((f) => (
                <details
                  key={f.q}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 open:border-amber-400"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-base font-bold text-slate-900">
                    <span>{f.q}</span>
                    <span className="text-amber-600 transition-transform group-open:rotate-45 text-xl">+</span>
                  </summary>
                  <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-700">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
