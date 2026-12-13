import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Términos y Condiciones | ${SITE_NAME}`,
  description: `Condiciones de acceso, uso y limitación de responsabilidad en ${SITE_NAME}.`,
  alternates: { canonical: `${SITE_URL}/terminos-y-condiciones/` },
};

export default function TerminosPage() {
  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="wrap py-12 max-w-3xl article-prose">
          <Breadcrumbs items={[{ name: "Términos y Condiciones", href: "/terminos-y-condiciones/" }]} />
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-slate-950">
            Términos y Condiciones de Uso
          </h1>
          <p>
            El acceso y navegación en <strong>{SITE_URL}</strong> ({SITE_NAME}), propiedad de{" "}
            <strong>{OWNER_NAME}</strong> ({OWNER_LOCATION} · {OWNER_EMAIL}), implica la aceptación de estos términos de uso.
          </p>
          <h2>Naturaleza informativa</h2>
          <p>
            Las comparativas, precios orientativos, especificaciones y resultados de las calculadoras de {SITE_NAME} se ofrecen con fines informativos. La disponibilidad, garantía y precio final de cualquier herramienta corresponden exclusivamente a la tienda externa donde el usuario complete su compra.
          </p>
          <h2>Seguridad en proyectos de bricolaje y obra</h2>
          <p>
            El usuario asume la responsabilidad de seguir las instrucciones de seguridad del fabricante de cada herramienta eléctrica y la normativa de construcción aplicable en su localidad.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
