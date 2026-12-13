"use client";

import { useEffect, useState } from "react";
import { buildAmazonSearchUrl, detectUserAmazonRegion, saveUserAmazonRegion, type AmazonStoreRegion } from "@/lib/amazon";

type MaterialKey = "hormigon_armado" | "ladrillo" | "porcelanato" | "acero" | "madera_dura" | "drywall";
type FreqKey = "ocasional" | "frecuente" | "profesional";

const REC: Record<
  MaterialKey,
  {
    label: string;
    machine: Record<FreqKey, string>;
    power: Record<FreqKey, string>;
    bit: string;
    rpm: string;
    percussion: string;
    tip: string;
    query: Record<FreqKey, string>;
    bitQuery: string;
  }
> = {
  hormigon_armado: {
    label: "Hormigón armado / columnas / losas",
    machine: {
      ocasional: "Rotomartillo SDS-Plus con cable (750–800W) o inalámbrico 18V/20V (≥ 2.0 J)",
      frecuente: "Rotomartillo SDS-Plus Brushless 18V/20V (2.2–2.8 Julios)",
      profesional: "Rotomartillo SDS-Plus / SDS-Max Pro con control antivibración (≥ 2.8 Julios)",
    },
    power: {
      ocasional: "2.0 – 2.6 Julios EPTA",
      frecuente: "2.4 – 3.0 Julios EPTA · Batería ≥ 4.0 Ah",
      profesional: "3.0 – 8.0 Julios EPTA · Batería 5.0–8.0 Ah o cable",
    },
    bit: "Broca SDS-Plus de carburo de tungsteno de 4 aristas (no se traba con la varilla)",
    rpm: "800 – 1,100 RPM con percusión electroneumática activa",
    percussion: "SÍ — Modo Rotomartillo (giro + golpe neumático)",
    tip: "No hagas fuerza excesiva: deja que el pistón neumático golpee y extrae la broca cada 2 cm para evacuar polvo.",
    query: {
      ocasional: "Bosch GBH 2-26 rotomartillo SDS Plus",
      frecuente: "DeWalt DCH273 20V MAX rotomartillo SDS Plus",
      profesional: "Bosch GBH 18V-26 F rotomartillo SDS Plus profesional",
    },
    bitQuery: "juego brocas SDS Plus 4 aristas carburo hormigon",
  },
  ladrillo: {
    label: "Ladrillo hueco / bloque / mampostería",
    machine: {
      ocasional: "Taladro percutor inalámbrico 18V / 20V (≥ 45 Nm)",
      frecuente: "Taladro percutor Brushless 18V / 20V (60–75 Nm)",
      profesional: "Taladro percutor 18V Pro o Rotomartillo ligero 1.7 J",
    },
    power: {
      ocasional: "18V / 20V · 45–55 Nm",
      frecuente: "18V / 20V Brushless · 65 Nm",
      profesional: "18V / 20V Pro · 75–90 Nm",
    },
    bit: "Broca de widia (carburo) para mampostería o multimaterial",
    rpm: "1,000 – 1,500 RPM",
    percussion: "SIN percusión en ladrillo hueco (para no reventar el tabique); CON percusión en ladrillo macizo",
    tip: "En ladrillo hueco perfora primero sin percutor para obtener un orificio limpio donde agarre bien el taco de expansión.",
    query: {
      ocasional: "DeWalt DCD771C2 taladro inalambrico 20V",
      frecuente: "Bosch GSB 18V-55 taladro percutor brushless",
      profesional: "Makita DHP486 18V LXT taladro percutor brushless",
    },
    bitQuery: "brocas multimaterial Bosch Expert HEX 9 ladrillo",
  },
  porcelanato: {
    label: "Porcelanato duro / cerámica / azulejo",
    machine: {
      ocasional: "Taladro atornillador 12V o 18V (velocidad regulable)",
      frecuente: "Taladro Brushless 18V con buen control de gatillo",
      profesional: "Taladro 18V Pro o amoladora regulable con corona M14",
    },
    power: {
      ocasional: "12V – 18V (baja velocidad)",
      frecuente: "18V Brushless (400–600 RPM)",
      profesional: "18V Pro + guía con ventosa",
    },
    bit: "Broca de diamante refrigerada (agua o cera) para porcelanato PEI 4/5; punta de lanza en cerámica blanda",
    rpm: "400 – 650 RPM (nunca alta velocidad en seco)",
    percussion: "PROHIBIDO — Siempre modo solo giro (la percusión parte la baldosa)",
    tip: "Inicia inclinando la broca de diamante a 45° para crear una muesca guía, endereza a 90° y refrigera cada 5 segundos.",
    query: {
      ocasional: "Bosch GSR 12V-35 taladro atornillador",
      frecuente: "DeWalt DCD791 20V brushless",
      profesional: "Makita DDF485 18V LXT brushless",
    },
    bitQuery: "brocas diamante porcelanato kit guia ventosa",
  },
  acero: {
    label: "Acero estructural / hierro / chapa metálica",
    machine: {
      ocasional: "Taladro 18V/20V con velocidad 1 (bajas RPM y alto par)",
      frecuente: "Taladro Brushless 18V/20V con mandril metálico 13 mm",
      profesional: "Taladro de columna o 18V Pro con KickBack Control (≥ 80 Nm)",
    },
    power: {
      ocasional: "18V · ≥ 50 Nm",
      frecuente: "18V/20V · 65–80 Nm",
      profesional: "18V/20V Pro · 90–140 Nm o columna",
    },
    bit: "Broca HSS-Co (5% cobalto M35) para acero duro/inox; broca escalonada HSS-TiN para chapa fina",
    rpm: "350 – 750 RPM (cuanto mayor el diámetro, menor RPM)",
    percussion: "NO — Modo solo giro (velocidad 1)",
    tip: "Marca el centro con granete, aplica aceite de corte y mantén presión firme y constante para sacar viruta continua.",
    query: {
      ocasional: "Makita DHP485 18V taladro",
      frecuente: "Bosch GSB 18V-55 mandril metalico",
      profesional: "Milwaukee M18 FUEL 2904 taladro percutor",
    },
    bitQuery: "juego brocas cobalto M35 HSS Co metal acero inoxidable",
  },
  madera_dura: {
    label: "Madera maciza / vigas / carpintería",
    machine: {
      ocasional: "Taladro atornillador 12V o 18V con 2 velocidades",
      frecuente: "Combo Taladro 18V + Atornillador de impacto 1/4\"",
      profesional: "Combo Brushless 18V/20V XR / M18 FUEL (taladro + impacto)",
    },
    power: {
      ocasional: "12V–18V · 35–50 Nm",
      frecuente: "18V/20V · 65 Nm + 170 Nm impacto",
      profesional: "18V/20V · 90 Nm + 200 Nm impacto",
    },
    bit: "Broca de madera con punta centradora (Brad Point), Forstner para bisagras o salomónica para vigas",
    rpm: "1,200 – 1,800 RPM (brocas finas); 500–800 RPM (Forstner > 20 mm)",
    percussion: "NO — Modo solo giro o embrague de par para atornillar",
    tip: "Coloca un mártir de madera detrás de la pieza para evitar astillamiento en la cara de salida.",
    query: {
      ocasional: "Bosch GSR 12V-35 kit taladro",
      frecuente: "DeWalt DCK277D2 combo taladro y atornillador impacto",
      profesional: "Milwaukee M18 FUEL combo taladro atornillador impacto",
    },
    bitQuery: "juego brocas madera brad point y forstner carpinteria",
  },
  drywall: {
    label: "Drywall / pladur / montaje de muebles",
    machine: {
      ocasional: "Taladro compacto 12V ligero (< 1.1 kg) con embrague preciso",
      frecuente: "Taladro 12V Brushless o Atornillador específico de drywall",
      profesional: "Atornillador de drywall 18V con tope de profundidad (4,000+ RPM)",
    },
    power: {
      ocasional: "12V · 30 Nm · < 1.1 kg",
      frecuente: "12V Brushless · 35 Nm",
      profesional: "18V/20V Drywall 4,200 RPM",
    },
    bit: "Punta PH2 con tope de profundidad (dimpler) para no romper el papel del yeso; anclajes de mariposa para cargas",
    rpm: "Velocidad alta con tope o embrague bajo (posición 4–8)",
    percussion: "NO — Modo atornillado con control de par",
    tip: "La cabeza del tornillo debe quedar 0.5 mm hundida sin rasgar la cartulina exterior de la placa de yeso.",
    query: {
      ocasional: "Bosch GSR 12V-15 taladro compacto",
      frecuente: "Milwaukee M12 FUEL 3404 taladro compacto",
      profesional: "DeWalt DCF620 atornillador drywall 20V",
    },
    bitQuery: "puntas PH2 con tope profundidad drywall pladur",
  },
};

export default function DrillSelectorClient() {
  const [material, setMaterial] = useState<MaterialKey>("hormigon_armado");
  const [freq, setFreq] = useState<FreqKey>("frecuente");
  const [region, setRegion] = useState<AmazonStoreRegion>("US");

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  const r = REC[material];

  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-2 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div>
          <p className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-900">
            1. ¿Qué material principal vas a perforar o atornillar?
          </p>
          <div className="mt-3 grid gap-2">
            {(Object.keys(REC) as MaterialKey[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setMaterial(k)}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-bold transition cursor-pointer ${
                  material === k
                    ? "border-amber-500 bg-amber-50 text-slate-950 shadow-2xs"
                    : "border-slate-200 bg-slate-50/50 text-slate-700 hover:border-slate-300"
                }`}
              >
                {REC[k].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <p className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-900">
              2. Frecuencia e intensidad de uso
            </p>
            <div className="mt-3 grid gap-2">
              {[
                { id: "ocasional" as const, t: "Ocasional en casa", d: "Colgar cuadros, muebles y reparaciones puntuales." },
                { id: "frecuente" as const, t: "Bricolaje avanzado / reformas", d: "Proyectos frecuentes, renovaciones y taller casero." },
                { id: "profesional" as const, t: "Profesional / obra diaria", d: "Jornadas intensivas, fiabilidad y ecosistema de baterías." },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFreq(opt.id)}
                  className={`rounded-xl border px-4 py-3 text-left transition cursor-pointer ${
                    freq === opt.id
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-slate-50/50 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <p className="text-sm font-extrabold">{opt.t}</p>
                  <p className={`text-xs mt-0.5 ${freq === opt.id ? "text-slate-300" : "text-slate-500"}`}>{opt.d}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700">
            <span>Tienda Amazon para precios:</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => { setRegion("ES"); saveUserAmazonRegion("ES"); }}
                className={`rounded-full px-2.5 py-1 cursor-pointer ${region === "ES" ? "bg-amber-500 text-slate-950" : "bg-white border border-slate-200"}`}
              >
                🇪🇸 ES
              </button>
              <button
                type="button"
                onClick={() => { setRegion("US"); saveUserAmazonRegion("US"); }}
                className={`rounded-full px-2.5 py-1 cursor-pointer ${region === "US" ? "bg-amber-500 text-slate-950" : "bg-white border border-slate-200"}`}
              >
                🇺🇸 US
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Resultado técnico */}
      <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 sm:p-8 text-white shadow-xl">
        <span className="inline-block rounded-full bg-amber-500 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-950">
          Configuración Recomendada
        </span>
        <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold">{r.machine[freq]}</h2>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
            <dt className="text-xs font-bold uppercase tracking-wider text-amber-400">Potencia / Par objetivo</dt>
            <dd className="mt-1 text-sm sm:text-base font-bold text-white">{r.power[freq]}</dd>
          </div>
          <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
            <dt className="text-xs font-bold uppercase tracking-wider text-amber-400">Broca / Accesorio exacto</dt>
            <dd className="mt-1 text-sm sm:text-base font-bold text-white">{r.bit}</dd>
          </div>
          <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
            <dt className="text-xs font-bold uppercase tracking-wider text-sky-400">Velocidad orientativa</dt>
            <dd className="mt-1 text-sm text-slate-200">{r.rpm}</dd>
          </div>
          <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
            <dt className="text-xs font-bold uppercase tracking-wider text-sky-400">Modo percusión</dt>
            <dd className="mt-1 text-sm text-slate-200">{r.percussion}</dd>
          </div>
        </dl>

        <p className="mt-5 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
          <strong className="text-amber-300">Consejo de taller:</strong> {r.tip}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={buildAmazonSearchUrl(r.query[freq], region)}
            target="_blank"
            rel="nofollow sponsored noopener noreferrer"
            className="btn btn-amber shine text-sm"
          >
            Ver máquina recomendada en {region === "ES" ? "Amazon.es" : "Amazon.com"} ↗
          </a>
          <a
            href={buildAmazonSearchUrl(r.bitQuery, region)}
            target="_blank"
            rel="nofollow sponsored noopener noreferrer"
            className="btn border border-white/25 bg-white/10 text-sm text-white hover:bg-white/20"
          >
            Ver brocas recomendadas ↗
          </a>
        </div>
      </div>
    </div>
  );
}
