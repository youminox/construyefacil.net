import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Política de Cookies | ${SITE_NAME}`,
  description: `Información sobre las cookies técnicas, publicitarias (Google AdSense) y de afiliados (Amazon) utilizadas en ${SITE_NAME}.`,
  alternates: { canonical: `${SITE_URL}/politica-de-cookies/` },
};

export default function PoliticaCookiesPage() {
  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="wrap py-12 max-w-3xl article-prose">
          <Breadcrumbs items={[{ name: "Política de Cookies", href: "/politica-de-cookies/" }]} />
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-slate-950">
            Política de Cookies
          </h1>
          <p>
            <strong>{SITE_NAME}</strong> ({SITE_URL}), titularidad de <strong>{OWNER_NAME}</strong> ({OWNER_LOCATION} · {OWNER_EMAIL}), utiliza cookies y almacenamiento local del navegador para ofrecer una experiencia rápida y personalizada.
          </p>
          <h2>Tipos de cookies empleadas</h2>
          <ul>
            <li><strong>Técnicas y de preferencias:</strong> Guardan tu tienda Amazon preferida (España ES o Estados Unidos US) y la sesión anónima del asistente técnico.</li>
            <li><strong>Publicitarias (Google AdSense):</strong> Permiten mostrar anuncios relevantes y limitar la repetición publicitaria mediante Google AdSense (<code>ca-pub-1070738569472471</code>).</li>
            <li><strong>Afiliación (Amazon Associates):</strong> Al hacer clic en un botón hacia Amazon.es o Amazon.com, Amazon puede asignar una cookie de seguimiento durante 24 horas para atribuir la referencia sin coste adicional para ti.</li>
          </ul>
          <h2>Cómo desactivar o eliminar cookies</h2>
          <p>
            Puedes configurar, bloquear o eliminar las cookies en cualquier momento desde los ajustes de privacidad de tu navegador (Chrome, Safari, Firefox o Edge).
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
