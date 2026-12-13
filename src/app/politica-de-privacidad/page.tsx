import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Política de Privacidad | ${SITE_NAME}`,
  description: `Cómo tratamos los datos personales y técnicos en ${SITE_NAME}.`,
  alternates: { canonical: `${SITE_URL}/politica-de-privacidad/` },
};

export default function PoliticaPrivacidadPage() {
  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="wrap py-12 max-w-3xl article-prose">
          <Breadcrumbs items={[{ name: "Política de Privacidad", href: "/politica-de-privacidad/" }]} />
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-slate-950">
            Política de Privacidad
          </h1>
          <p>
            El responsable del tratamiento de datos de <strong>{SITE_URL}</strong> ({SITE_NAME}) es{" "}
            <strong>{OWNER_NAME}</strong>, domiciliado en <strong>{OWNER_LOCATION}</strong>, con correo de contacto{" "}
            <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>.
          </p>
          <h2>Finalidad del tratamiento</h2>
          <ul>
            <li>Atender consultas enviadas voluntariamente por correo electrónico a {OWNER_EMAIL}.</li>
            <li>Operar el asistente técnico en línea sobre herramientas y bricolaje de manera seudonimizada (no introduzcas datos personales sensibles en el chat).</li>
            <li>Mostrar publicidad mediante Google AdSense y enlaces de afiliación de Amazon Associates (Amazon.com y Amazon.es).</li>
          </ul>
          <h2>Derechos ARCO y RGPD</h2>
          <p>
            Puedes solicitar el acceso, rectificación o eliminación de tus datos enviando un correo a{" "}
            <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
