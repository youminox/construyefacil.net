import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import DrillSelectorClient from "@/components/DrillSelectorClient";
import AdSenseUnit from "@/components/AdSenseUnit";
import { ADSENSE_SLOT_DISPLAY, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Selector de taladro y broca ideal según material | ${SITE_NAME}`,
  description:
    "Descubre en segundos qué taladro o rotomartillo, voltaje, par Nm/julios y tipo de broca necesitas para hormigón armado, ladrillo, porcelanato, acero, madera o drywall.",
  alternates: { canonical: `${SITE_URL}/herramientas/selector-de-taladro-y-broca/` },
};

export default function SelectorTaladroPage() {
  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="border-b border-slate-200 bg-slate-50 py-10">
          <div className="wrap">
            <Breadcrumbs
              items={[
                { name: "Herramientas", href: "/herramientas/" },
                { name: "Selector de taladro y broca", href: "/herramientas/selector-de-taladro-y-broca/" },
              ]}
            />
            <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-slate-950">
              Selector de taladro y broca ideal según material
            </h1>
            <p className="mt-2 max-w-2xl text-slate-600">
              Elige la superficie a perforar y la frecuencia de uso para obtener la configuración exacta de máquina, revoluciones y broca.
            </p>
          </div>
        </section>
        <section className="wrap py-10 max-w-4xl">
          <DrillSelectorClient />
          <AdSenseUnit slot={ADSENSE_SLOT_DISPLAY} variant="display" className="mt-10" />
        </section>
      </main>
      <Footer />
    </>
  );
}
