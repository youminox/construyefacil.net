import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs, { JsonLd } from "@/components/Breadcrumbs";
import { OWNER_LOCATION, SITE_NAME, SITE_URL } from "@/lib/site";

const CANONICAL_URL = `${SITE_URL}/carlos-eden-lingan-borja/`;

export const metadata: Metadata = {
  title: `CARLOS EDEN LINGAN BORJA (Charlie Lingan) — Titular de ${SITE_NAME}`,
  description:
    "Información oficial sobre la titularidad de construyefacil.net: CARLOS EDEN LINGAN BORJA (Charlie Lingan), fundador, propietario legal y director editorial de nuestras guías de herramientas y obra.",
  alternates: {
    canonical: CANONICAL_URL,
  },
  openGraph: {
    type: "profile",
    locale: "es_ES",
    url: CANONICAL_URL,
    siteName: SITE_NAME,
    title: `CARLOS EDEN LINGAN BORJA (Charlie Lingan) | ${SITE_NAME}`,
    description:
      "Titular legal, trayectoria empresarial y estándares editoriales detrás de construyefacil.net.",
  },
};

export default function CarlosEdenLinganBorjaPage() {
  const profileSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: CANONICAL_URL,
    name: `CARLOS EDEN LINGAN BORJA (Charlie Lingan) — Titular de ${SITE_NAME}`,
    inLanguage: "es",
    mainEntity: {
      "@type": "Person",
      name: "Carlos Eden Lingan Borja",
      alternateName: "Charlie Lingan",
      email: "info@charlielingan.com",
      url: "https://charlielingan.com",
      sameAs: ["https://charlielingan.com"],
      jobTitle: "Fundador, Propietario Legal y Director Editorial",
      worksFor: {
        "@type": "Organization",
        name: SITE_NAME,
        url: `${SITE_URL}/`,
      },
    },
  };

  return (
    <>
      <Header />
      <main className="pt-[68px] bg-slate-50">
        <JsonLd data={profileSchema} />

        {/* Layout Variante 1: Cabecera técnica de titularidad */}
        <section className="border-b border-slate-200 bg-white">
          <div className="wrap py-10 md:py-14">
            <Breadcrumbs
              items={[{ name: "CARLOS EDEN LINGAN BORJA", href: "/carlos-eden-lingan-borja/" }]}
            />

            <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8 space-y-4">
                <span className="eyebrow">Titularidad Legal · Estándar E-E-A-T</span>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-950 tracking-tight">
                  CARLOS EDEN LINGAN BORJA
                </h1>
                <p className="font-display text-lg sm:text-xl font-semibold text-amber-600">
                  Más conocido como Charlie Lingan — Fundador y Director Editorial de {SITE_NAME}
                </p>
                <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-3xl">
                  <strong>construyefacil.net</strong> es una publicación técnica propiedad de{" "}
                  <strong>CARLOS EDEN LINGAN BORJA, más conocido como Charlie Lingan</strong>, quien
                  actúa como propietario legal, fundador y responsable directo de la línea editorial del
                  proyecto. Esta página documenta de forma abierta nuestra identidad editorial y comercial
                  en conformidad con las políticas de <strong>Google AdSense</strong>, el{" "}
                  <strong>Acuerdo Operativo de Amazon Afiliados</strong> y los criterios de confianza{" "}
                  <strong>E-E-A-T</strong> de Google.
                </p>
              </div>

              <div className="lg:col-span-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-950 p-6 text-slate-200 shadow-sm space-y-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                    Registro del Editor
                  </p>
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex justify-between gap-3 border-b border-slate-800 pb-2">
                      <dt className="text-slate-400">Propietario</dt>
                      <dd className="font-semibold text-white text-right">CARLOS EDEN LINGAN BORJA</dd>
                    </div>
                    <div className="flex justify-between gap-3 border-b border-slate-800 pb-2">
                      <dt className="text-slate-400">Alias profesional</dt>
                      <dd className="font-semibold text-amber-300 text-right">Charlie Lingan</dd>
                    </div>
                    <div className="flex justify-between gap-3 border-b border-slate-800 pb-2">
                      <dt className="text-slate-400">Ubicación</dt>
                      <dd className="font-semibold text-white text-right">{OWNER_LOCATION}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-400">Correo oficial</dt>
                      <dd className="font-semibold text-right">
                        <a
                          href="mailto:info@charlielingan.com"
                          className="text-amber-400 underline underline-offset-4 hover:text-amber-300"
                        >
                          info@charlielingan.com
                        </a>
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Propósito real adaptado al nicho de herramientas eléctricas, bricolaje y obra */}
        <section className="wrap py-12 md:py-16 space-y-8">
          <div className="max-w-3xl space-y-3">
            <span className="eyebrow">Propósito de construyefacil.net</span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
              Datos reales de taller y obra para elegir bien a la primera
            </h2>
            <p className="text-slate-700 leading-relaxed">
              Quien emprende una reforma doméstica o equipa su caja de herramientas suele enfrentarse a
              fichas comerciales confusas donde se mezclan voltajes de pico, par máximo teórico y
              promesas poco realistas. <strong>construyefacil.net</strong> fue diseñado precisamente para
              despejar esa incertidumbre con comparativas técnicas verificables y herramientas interactivas
              gratuitas que ahorran dinero, evitan devoluciones y previenen fallos en obra.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <article className="spot rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-2.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 font-display font-extrabold text-sm">
                01
              </div>
              <h3 className="font-display text-lg font-bold text-slate-950">
                Especificaciones contrastadas
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Comparamos taladros inalámbricos, rotomartillos SDS-Plus, sierras y baterías a partir de
                cifras reales: par en Nm, energía de impacto en julios EPTA, motores brushless y compatibilidad
                de plataformas a largo plazo.
              </p>
            </article>

            <article className="spot rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-2.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700 font-display font-extrabold text-sm">
                02
              </div>
              <h3 className="font-display text-lg font-bold text-slate-950">
                Calculadoras prácticas gratis
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Creamos selectores de taladro y broca por material y calculadoras de materiales por metro
                cuadrado (cemento, ladrillo, porcelanato y pintura) con márgenes reales de merma para
                presupuestar sin sorpresas.
              </p>
            </article>

            <article className="spot rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-2.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-800 font-display font-extrabold text-sm">
                03
              </div>
              <h3 className="font-display text-lg font-bold text-slate-950">
                Recomendaciones honestas
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Señalamos límites reales de uso, seguridad y equipo de protección (EPI). Si una herramienta
                de bricolaje no sirve para hormigón armado, lo decimos con claridad antes de que el lector
                invierta en ella.
              </p>
            </article>
          </div>
        </section>

        {/* Tarjeta visual de trayectoria empresarial (You Minox, Venzzio, Proflimsa — CERO enlaces externos) */}
        <section className="wrap pb-12">
          <div className="rounded-3xl bg-slate-950 text-slate-200 p-7 sm:p-10 shadow-lg border border-slate-800 space-y-7">
            <div className="max-w-3xl space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
                Credencial y Trayectoria Empresarial
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                Un emprendedor digital con experiencia comprobada en marcas reales
              </h2>
              <p className="text-slate-300 leading-relaxed">
                Detrás de la dirección editorial de <strong>construyefacil.net</strong> está la
                experiencia operativa de <strong>Charlie Lingan</strong> (CARLOS EDEN LINGAN BORJA),
                empresario digital y constructor de marcas que ha liderado operaciones comerciales,
                logística, control de calidad y servicios industriales. Ese enfoque pragmático en
                durabilidad, costo total y satisfacción del cliente es el que rige cada análisis del portal.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
                <p className="font-display text-base font-extrabold text-amber-400">You Minox</p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Marca de comercio electrónico y cuidado personal escalada con foco en calidad de
                  producto, posicionamiento digital y crecimiento internacional.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
                <p className="font-display text-base font-extrabold text-amber-400">Venzzio</p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Marca de gafas de sol y accesorios desarrollada con estándares propios de diseño,
                  control de proveedores y distribución directa al cliente final.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
                <p className="font-display text-base font-extrabold text-amber-400">Proflimsa</p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Compañía consolidada en el sector de servicios de limpieza industrial, respaldada por
                  décadas de operación formal, procesos estandarizados y rigor de gestión.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bloque final: Contacto oficial + Transparencia + Único enlace externo dofollow */}
        <section className="wrap pb-16">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <span className="eyebrow">Contacto Directo</span>
                <h2 className="font-display text-2xl font-extrabold text-slate-950">
                  Canal oficial para lectores, correcciones y consultas comerciales
                </h2>
                <p className="text-slate-700 leading-relaxed">
                  Si detectas una actualización técnica en un modelo de taladro o batería, deseas proponer
                  una nueva calculadora para el sitio, tienes una consulta legal o buscas establecer una
                  colaboración comercial con <strong>construyefacil.net</strong>, escribe directamente al
                  correo oficial del titular:
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a href="mailto:info@charlielingan.com" className="btn btn-amber text-sm">
                  info@charlielingan.com
                </a>
                <Link href="/sobre-nosotros/" className="btn btn-ghost text-sm">
                  Ver metodología técnica
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <span className="eyebrow">Sitio Personal del Titular</span>
                <h2 className="font-display text-2xl font-extrabold text-slate-950">
                  Más información sobre Charlie Lingan y sus proyectos
                </h2>
                <p className="text-slate-700 leading-relaxed">
                  Para conocer en detalle la biografía profesional, otros medios digitales y el ecosistema
                  de negocios impulsado por CARLOS EDEN LINGAN BORJA, puedes visitar su portal oficial en{" "}
                  <a
                    href="https://charlielingan.com"
                    className="font-bold text-sky-700 underline underline-offset-4 hover:text-amber-600 transition-colors"
                  >
                    charlielingan.com
                  </a>
                  , punto de referencia central sobre su actividad empresarial y editorial.
                </p>
              </div>
              <div className="flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-600">
                <Link href="/aviso-legal/" className="hover:text-amber-600 underline underline-offset-4">
                  Aviso legal
                </Link>
                <Link href="/aviso-afiliados/" className="hover:text-amber-600 underline underline-offset-4">
                  Aviso de afiliados
                </Link>
                <Link href="/politica-de-privacidad/" className="hover:text-amber-600 underline underline-offset-4">
                  Política de privacidad
                </Link>
                <Link href="/herramientas/" className="hover:text-amber-600 underline underline-offset-4">
                  Calculadoras gratis
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
