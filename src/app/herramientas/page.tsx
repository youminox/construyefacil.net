import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { SITE_NAME, SITE_URL, TOOL_LINKS } from "@/lib/site";

export const metadata: Metadata = {
  title: `Calculadoras gratuitas de obra y selección de herramientas | ${SITE_NAME}`,
  description:
    "Selector gratuito de taladro y broca según material y calculadora de materiales de construcción por m² (cemento, arena, cerámica y pintura).",
  alternates: { canonical: `${SITE_URL}/herramientas/` },
};

export default function HerramientasHubPage() {
  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="border-b border-slate-200 bg-slate-50 py-12">
          <div className="wrap">
            <Breadcrumbs items={[{ name: "Calculadoras y Herramientas", href: "/herramientas/" }]} />
            <h1 className="mt-4 font-display text-3xl sm:text-5xl font-extrabold text-slate-950">
              Calculadoras gratuitas de obra y bricolaje
            </h1>
            <p className="mt-3 max-w-2xl text-slate-600">
              Herramientas interactivas sin registro para evitar compras equivocadas de taladros, brocas o materiales de construcción.
            </p>
          </div>
        </section>

        <section className="wrap py-12 grid gap-6 md:grid-cols-2">
          {TOOL_LINKS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="spot group rounded-3xl border border-slate-200 bg-white p-7 shadow-xs hover:border-amber-400 hover:shadow-lg transition"
            >
              <span className="eyebrow">{t.badge}</span>
              <h2 className="mt-4 font-display text-2xl font-extrabold text-slate-950 group-hover:text-amber-700">
                {t.name}
              </h2>
              <p className="mt-2 text-slate-600">{t.short}</p>
              <span className="mt-5 inline-block text-sm font-extrabold text-slate-900 group-hover:text-amber-700">
                Abrir herramienta →
              </span>
            </Link>
          ))}
        </section>
      </main>
      <Footer />
    </>
  );
}
