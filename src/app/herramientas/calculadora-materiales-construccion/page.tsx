import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import MaterialCalcClient from "@/components/MaterialCalcClient";
import AdSenseUnit from "@/components/AdSenseUnit";
import { ADSENSE_SLOT_DISPLAY, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Calculadora de materiales de construcción por m² | ${SITE_NAME}`,
  description:
    "Calcula sacos de cemento, arena, grava, cajas de porcelanato, pegamento, ladrillos y litros de pintura según los m² de tu proyecto de obra o remodelación.",
  alternates: { canonical: `${SITE_URL}/herramientas/calculadora-materiales-construccion/` },
};

export default function CalculadoraMaterialesPage() {
  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="border-b border-slate-200 bg-slate-50 py-10">
          <div className="wrap">
            <Breadcrumbs
              items={[
                { name: "Herramientas", href: "/herramientas/" },
                { name: "Calculadora de materiales", href: "/herramientas/calculadora-materiales-construccion/" },
              ]}
            />
            <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-slate-950">
              Calculadora de materiales de construcción por m²
            </h1>
            <p className="mt-2 max-w-2xl text-slate-600">
              Estima con rapidez cemento, arena, grava, cerámica, ladrillos o litros de pintura incluyendo tu porcentaje de merma.
            </p>
          </div>
        </section>
        <section className="wrap py-10 max-w-4xl">
          <MaterialCalcClient />
          <AdSenseUnit slot={ADSENSE_SLOT_DISPLAY} variant="display" className="mt-10" />
        </section>
      </main>
      <Footer />
    </>
  );
}
