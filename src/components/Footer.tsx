import Link from "next/link";
import {
  AMAZON_DISCLOSURE,
  HEADER_MAIN_LINKS,
  LEGAL_LINKS,
  OWNER_EMAIL,
  OWNER_LOCATION,
  OWNER_NAME,
  SITE_NAME,
  TOOL_LINKS,
} from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="wrap py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="font-display text-xl font-extrabold text-white">
              {SITE_NAME}
              <span className="text-amber-400">.net</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Guías técnicas independientes, comparativas de herramientas eléctricas, taladros
              inalámbricos, rotomartillos y calculadoras prácticas para obra y bricolaje.
            </p>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">{AMAZON_DISCLOSURE}</p>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Categorías principales
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              {HEADER_MAIN_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-amber-400 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/category/carpinteria-y-acabados/" className="hover:text-amber-400 transition-colors">
                  Amoladoras y Carpintería
                </Link>
              </li>
              <li>
                <Link href="/category/soldadura-y-taller/" className="hover:text-amber-400 transition-colors">
                  Soldadura y Taller
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Calculadoras y Guías de Obra
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {TOOL_LINKS.map((t) => (
                <li key={t.href}>
                  <Link href={t.href} className="hover:text-amber-400 transition-colors">
                    {t.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/category/piso/" className="hover:text-amber-400 transition-colors">
                  Pisos y Nivelación
                </Link>
              </li>
              <li>
                <Link href="/category/puerta/" className="hover:text-amber-400 transition-colors">
                  Puertas y Cerraduras
                </Link>
              </li>
              <li>
                <Link href="/category/ventana/" className="hover:text-amber-400 transition-colors">
                  Ventanas Aluminio y PVC
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Legal y Transparencia
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              {LEGAL_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-amber-400 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-slate-400">
              Contacto oficial · {OWNER_LOCATION} ·{" "}
              <a href={`mailto:${OWNER_EMAIL}`} className="underline hover:text-amber-400">
                {OWNER_EMAIL}
              </a>
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}. Esta web es Propiedad de{" "}
            <Link
              href="/carlos-eden-lingan-borja/"
              className="font-semibold text-white underline underline-offset-4 hover:text-amber-400 transition-colors"
            >
              CARLOS EDEN LINGAN BORJA
            </Link>
            . Todos los derechos reservados.
          </p>
          <p className="text-slate-500">Afiliado Amazon USA (charlielingan-20) y España (charlielingan-21).</p>
        </div>
      </div>
    </footer>
  );
}
