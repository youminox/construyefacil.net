import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { AMAZON_TAG_ES, AMAZON_TAG_US, OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Aviso de Afiliados de Amazon | ${SITE_NAME}`,
  description: `Transparencia sobre la monetización y el Programa de Afiliados de Amazon en ${SITE_NAME}.`,
  alternates: { canonical: `${SITE_URL}/aviso-afiliados/` },
};

export default function AvisoAfiliadosPage() {
  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="wrap py-12 max-w-3xl article-prose">
          <Breadcrumbs items={[{ name: "Aviso de Afiliados", href: "/aviso-afiliados/" }]} />
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-slate-950">
            Aviso de Afiliados de Amazon
          </h1>
          <p>
            <strong>{SITE_NAME}</strong> ({SITE_URL}), propiedad de <strong>{OWNER_NAME}</strong> ({OWNER_LOCATION}, contacto{" "}
            <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>), participa en el Programa de Afiliados de Amazon Services LLC y Amazon EU (identificadores{" "}
            <code>{AMAZON_TAG_US}</code> para Amazon.com y <code>{AMAZON_TAG_ES}</code> para Amazon.es).
          </p>
          <h2>¿Afecta esto al precio o a nuestra independencia editorial?</h2>
          <p>
            No. Si haces clic en un enlace hacia Amazon y realizas una compra adscrita, podemos recibir una pequeña comisión que nos permite mantener las calculadoras gratuitas y actualizar las guías técnicas, <strong>sin ningún coste adicional para ti</strong>. Nuestras evaluaciones priorizan especificaciones verificables (par en Nm, julios de impacto, tipo de motor y disponibilidad de repuestos) y señalan siempre tanto los puntos fuertes como las limitaciones de cada modelo.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
