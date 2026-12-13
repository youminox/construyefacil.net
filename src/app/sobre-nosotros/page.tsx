import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { OWNER_EMAIL, OWNER_LOCATION, OWNER_NAME, OWNER_SHORT, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Sobre Nosotros y Metodología Editorial | ${SITE_NAME}`,
  description: `Conoce al equipo editorial de ${SITE_NAME}, dirigido por ${OWNER_SHORT}, y nuestra metodología técnica de evaluación de herramientas eléctricas y construcción.`,
  alternates: { canonical: `${SITE_URL}/sobre-nosotros/` },
};

export default function SobreNosotrosPage() {
  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="wrap py-12 max-w-3xl article-prose">
          <Breadcrumbs items={[{ name: "Sobre Nosotros y Metodología", href: "/sobre-nosotros/" }]} />
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-slate-950">
            Sobre {SITE_NAME} y nuestra metodología técnica
          </h1>
          <p>
            <strong>{SITE_NAME}</strong> ({SITE_URL}) es una publicación especializada en español dedicada a herramientas eléctricas, taladros inalámbricos, rotomartillos, bricolaje y proyectos de remodelación residencial. El proyecto pertenece a <strong>{OWNER_NAME}</strong>, con sede en <strong>{OWNER_LOCATION}</strong>.
          </p>
          <h2>Cómo evaluamos cada herramienta y guía</h2>
          <ol>
            <li><strong>Contrastación de especificaciones reales:</strong> Verificamos par de apriete en Nm, energía de impacto bajo estándar EPTA, revoluciones por minuto (RPM), impactos por minuto (IPM), motor brushless vs escobillas, peso real con batería y tipo de portabrocas o encastre SDS.</li>
            <li><strong>Ecosistema y coste total a 5 años:</strong> Analizamos la compatibilidad real de baterías (12V, 18V LXT, 20V MAX XR, M18, AMPShare, Power X-Change) y la disponibilidad de repuestos.</li>
            <li><strong>Transparencia de límites y seguridad:</strong> Indicamos explícitamente cuándo un taladro percutor no sustituye a un rotomartillo SDS-Plus o qué equipo de protección (EPI) corresponde en cada trabajo.</li>
            <li><strong>Sin valoraciones inventadas:</strong> Nunca publicamos estrellas ni reseñas ficticias; presentamos tablas comparativas verificables y enlaces claros hacia Amazon España y Amazon Estados Unidos.</li>
          </ol>
          <h2>Contacto editorial</h2>
          <p>
            ¿Encontraste una especificación actualizada o deseas sugerir una comparativa? Escríbenos a{" "}
            <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>.
          </p>
          <p>
            También puedes explorar nuestras <Link href="/herramientas/">calculadoras gratuitas de obra y selección de brocas</Link>.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
