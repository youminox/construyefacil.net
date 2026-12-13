import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="pt-[68px]">
        <section className="wrap py-20 text-center max-w-xl">
          <span className="eyebrow">Error 404</span>
          <h1 className="mt-4 font-display text-4xl font-extrabold text-slate-950">
            No encontramos esa guía
          </h1>
          <p className="mt-3 text-slate-600">
            Es posible que la ruta antigua haya sido consolidada o retirada. Puedes explorar nuestras
            comparativas de herramientas o usar las calculadoras gratuitas.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn btn-amber text-sm">
              Volver al inicio
            </Link>
            <Link href="/category/mejor-marca/" className="btn btn-ghost text-sm">
              Mejores taladros
            </Link>
            <Link href="/herramientas/" className="btn btn-ghost text-sm">
              Calculadoras
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
