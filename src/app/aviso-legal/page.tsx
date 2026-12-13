import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Aviso Legal | ${SITE_NAME}`,
  description: `Información legal, titularidad y condiciones generales de uso del sitio web ${SITE_URL}.`,
  alternates: { canonical: `${SITE_URL}/aviso-legal/` },
};

export default function AvisoLegalPage() {
  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="wrap py-12 max-w-3xl article-prose">
          <Breadcrumbs items={[{ name: "Aviso Legal", href: "/aviso-legal/" }]} />
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-slate-950">
            Aviso Legal
          </h1>
          <p>
            En cumplimiento del deber de información y transparencia digital, se informa que el sitio web{" "}
            <strong>{SITE_URL}</strong> ({SITE_NAME}) es titularidad de:
          </p>
          <ul>
            <li><strong>Titular:</strong> {OWNER_NAME}</li>
            <li><strong>Domicilio:</strong> {OWNER_LOCATION}</li>
            <li><strong>Correo electrónico de contacto:</strong> {OWNER_EMAIL}</li>
            <li><strong>Actividad:</strong> Publicación editorial informativa y comparativa de herramientas eléctricas, bricolaje y construcción, monetizada mediante publicidad (Google AdSense) y programas de afiliados (Amazon Associates).</li>
          </ul>
          <h2>Propiedad intelectual e industrial</h2>
          <p>
            Todos los textos, tablas técnicas, calculadoras interactivas, diseño gráfico, código fuente y fotografías propias publicadas en {SITE_NAME} pertenecen a {OWNER_NAME} o cuentan con licencia de uso. Las marcas comerciales citadas (DeWalt, Makita, Bosch, Milwaukee, Einhell, Black+Decker, Kärcher, Rubi, entre otras) pertenecen a sus respectivos propietarios y se mencionan únicamente con fines informativos y comparativos.
          </p>
          <h2>Responsabilidad técnica y seguridad</h2>
          <p>
            El contenido de {SITE_NAME} tiene carácter orientativo y divulgativo. Antes de operar herramientas eléctricas, realizar instalaciones eléctricas o intervenir elementos estructurales de una vivienda, sigue siempre el manual del fabricante, utiliza equipo de protección individual (EPI) y consulta con un profesional certificado cuando la normativa local así lo requiera.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
