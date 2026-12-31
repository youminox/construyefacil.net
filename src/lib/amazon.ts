import { AMAZON_TAG_ES, AMAZON_TAG_US } from "./site";

export { AMAZON_TAG_ES, AMAZON_TAG_US };

export type AmazonStoreRegion = "ES" | "US";

export interface ProductRecommendation {
  name: string;
  query: string;
  asin?: string;
  badge?: string;
  specs?: Record<string, string>;
  idealFor?: string;
  pros?: string[];
  cons?: string[];
  summary?: string;
  category?: string;
  keywords?: string[];
}

const EUROPE_PREFIXES = ["Europe/", "Atlantic/Canary", "Africa/Ceuta"];

export function detectUserAmazonRegion(): AmazonStoreRegion {
  if (typeof window === "undefined") return "US";
  try {
    const saved = window.localStorage.getItem("cf_amazon_region");
    if (saved === "ES" || saved === "US") return saved;
  } catch {
    // ignore storage errors
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (EUROPE_PREFIXES.some((p) => tz.startsWith(p))) return "ES";
    const lang = (navigator.language || "").toLowerCase();
    if (lang === "es-es" || lang === "ca" || lang === "gl" || lang === "eu") return "ES";
  } catch {
    // fallback US
  }
  return "US";
}

export function saveUserAmazonRegion(region: AmazonStoreRegion) {
  try {
    window.localStorage.setItem("cf_amazon_region", region);
  } catch {
    // ignore
  }
}

export function buildAmazonSearchUrl(query: string, region: AmazonStoreRegion): string {
  const clean = (query || "taladro inalambrico brushless").trim();
  const encoded = encodeURIComponent(clean);
  if (region === "ES") {
    return `https://www.amazon.es/s?k=${encoded}&tag=${AMAZON_TAG_ES}`;
  }
  return `https://www.amazon.com/s?k=${encoded}&tag=${AMAZON_TAG_US}`;
}

export function buildAmazonDpUrl(asin: string, region: AmazonStoreRegion): string {
  const clean = (asin || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{10}$/.test(clean)) {
    return buildAmazonSearchUrl(asin, region);
  }
  if (region === "ES") {
    return `https://www.amazon.es/dp/${clean}?tag=${AMAZON_TAG_ES}`;
  }
  return `https://www.amazon.com/dp/${clean}?tag=${AMAZON_TAG_US}`;
}

export const HOME_STAR_PRODUCTS: ProductRecommendation[] = [
  {
    name: "DeWalt DCD796D2 Taladro Percutor Brushless 18V XR",
    query: "DeWalt DCD796D2 taladro percutor 18V brushless",
    badge: "Estrella en obra",
    category: "taladros",
    idealFor: "Perforación en madera, metal y mampostería con máxima autonomía en obra y reformas.",
    summary:
      "Motor sin escobillas de 70 Nm con transmisión metálica de 2 velocidades y percusión integrada. Equilibrio sobresaliente entre potencia real y cuerpo compacto de 174 mm.",
    specs: {
      Voltaje: "18V / 20V MAX XR",
      Par: "70 Nm (Brushless)",
      Portabrocas: "13 mm metálico",
      Baterías: "2 x Li-Ion + maletín",
    },
    pros: [
      "Motor brushless eficiente que entrega más perforaciones por carga",
      "Portabrocas metálico de 13 mm con bloqueo rápido de alta sujeción",
    ],
    cons: [
      "No sustituye a un rotomartillo SDS-Plus en hormigón armado continuo",
    ],
    keywords: ["taladro", "percutor", "dewalt", "inalambrico", "18v", "brushless", "remodelacion", "obra"],
  },
  {
    name: "Bosch Professional GLL 2-15 G Nivel Láser Verde",
    query: "Bosch Professional GLL 2-15 G nivel laser verde",
    badge: "Top medición láser",
    category: "medicion",
    idealFor: "Replanteo de tabiques, alicatado, techos falsos y colocación de muebles con visibilidad superior.",
    summary:
      "Láser de líneas cruzadas de haz verde hasta 4 veces más visible que el rojo en interiores luminosos. Carcasa engomada con protección IP64 frente a polvo y salpicaduras.",
    specs: {
      Haz: "Láser verde cruzado",
      Alcance: "Hasta 15 m",
      Precisión: "± 0,3 mm/m",
      Protección: "IP64 obra",
    },
    pros: [
      "Haz verde de alta visibilidad incluso con luz natural en estancias",
      "Autonivelación rápida en menos de 4 segundos con soporte magnético LB 10",
    ],
    cons: [
      "En exteriores a pleno sol requiere receptor láser o trabajar con sombreado",
    ],
    keywords: ["nivel", "laser", "medicion", "bosch", "verde", "replanteo", "alicatado", "obra"],
  },
  {
    name: "Makita HR2470 Rotomartillo Electroneumático SDS-Plus",
    query: "Makita HR2470 martillo combinado SDS Plus",
    badge: "Hormigón armado",
    category: "rotomartillos",
    idealFor: "Perforación exigente en hormigón estructural, anclajes de 8–24 mm y cincelado ligero.",
    summary:
      "Referente de durabilidad en obra con 780 W, 2,4 julios de impacto EPTA y 3 modos (rotación, percusión y cincelado). Embrague de seguridad que protege la muñeca ante atascos.",
    specs: {
      Potencia: "780 W (cable)",
      Impacto: "2,4 J EPTA",
      Encastre: "SDS-Plus",
      Capacidad: "Hasta 24 mm hormigón",
    },
    pros: [
      "Mecanismo electroneumático fiable y repuestos disponibles en cualquier taller",
      "40 posiciones de orientación del cincel para rozas y desmontes",
    ],
    cons: [
      "Funciona con cable de red; requiere alargador en zonas sin toma cercana",
    ],
    keywords: ["rotomartillo", "sds", "hormigon", "concreto", "makita", "martillo", "cincel", "obra"],
  },
];

export const CURATED_AMAZON_CATALOG: ProductRecommendation[] = [
  ...HOME_STAR_PRODUCTS,
  {
    name: "Bosch Professional GSB 18V-55 Taladro Percutor Brushless",
    query: "Bosch Professional GSB 18V-55 taladro percutor",
    badge: "Calidad-precio 18V",
    category: "taladros",
    idealFor: "Bricolaje avanzado, carpintería y montaje en obra con ecosistema AMPShare 18V.",
    summary:
      "55 Nm de par, portabrocas metálico Roehm de 13 mm y motor sin escobillas robusto para perforar madera, acero y ladrillo.",
    specs: {
      Voltaje: "18V Bosch Pro",
      Par: "55 Nm",
      Portabrocas: "13 mm metálico",
    },
    keywords: ["taladro", "bosch", "percutor", "18v", "atornillador", "bricolaje"],
  },
  {
    name: "Bosch Professional GLM 40 Medidor de Distancia Láser",
    query: "Bosch Professional GLM 40 medidor laser",
    badge: "Medición rápida",
    category: "medicion",
    idealFor: "Cálculo instantáneo de metros cuadrados, volúmenes y replanteos en presupuestos.",
    summary:
      "Mide hasta 40 metros con precisión de ±1,5 mm, cálculo automático de áreas y volúmenes y memoria de las últimas 10 mediciones.",
    specs: {
      Alcance: "0,15 – 40 m",
      Precisión: "± 1,5 mm",
      Protección: "IP54",
    },
    keywords: ["medidor", "metro", "laser", "distancia", "m2", "ventana", "medir"],
  },
  {
    name: "DeWalt DCS565N Sierra Circular Brushless 18V 165 mm",
    query: "DeWalt DCS565 sierra circular 18V brushless",
    badge: "Corte limpio",
    category: "sierras",
    idealFor: "Cortes rectos e ingletes hasta 55 mm en tableros, vigas y carpintería de obra.",
    summary:
      "Disco de 165 mm con soplador de polvo, freno electrónico y zapata de aluminio estable para cortes precisos sin cable.",
    specs: {
      Disco: "165 mm",
      Profundidad: "55 mm a 90°",
      Motor: "18V Brushless",
    },
    keywords: ["sierra", "circular", "madera", "corte", "dewalt", "carpinteria"],
  },
  {
    name: "Bosch Professional GWS 18V-7 Amoladora Angular 125 mm",
    query: "Bosch Professional GWS 18V-7 amoladora 125mm",
    badge: "Corte y desbaste",
    category: "amoladoras",
    idealFor: "Corte de varilla, perfiles metálicos, baldosa cerámica y desbaste ligero.",
    summary:
      "Motor brushless equivalente a 700 W con cable, empuñadura fina de 156 mm y arranque suave para control en cortes de precisión.",
    specs: {
      Disco: "125 mm",
      Potencia: "Equiv. 700 W",
      Peso: "1,6 kg sin batería",
    },
    keywords: ["amoladora", "radial", "esmeril", "disco", "corte", "metal", "ceramica"],
  },
  {
    name: "Bosch Professional GOP 18V-28 Multiherramienta Oscilante",
    query: "Bosch Professional GOP 18V-28 multiherramienta StarlockPlus",
    badge: "Reformas finas",
    category: "multiherramienta",
    idealFor: "Cortes por inmersión en madera, marcos de puerta, juntas de baño y tubos.",
    summary:
      "Anclaje StarlockPlus magnético Snap-In para cambiar hojas en 3 segundos sin llave y velocidad variable hasta 20.000 OPM.",
    specs: {
      Anclaje: "StarlockPlus",
      Oscilación: "8.000 – 20.000 OPM",
      Motor: "18V Brushless",
    },
    keywords: ["multiherramienta", "oscilante", "reforma", "puerta", "juntas", "corte"],
  },
  {
    name: "Bosch Professional Set Brocas CYL-9 MultiConstruction",
    query: "Bosch CYL-9 MultiConstruction juego brocas",
    badge: "Multimaterial",
    category: "brocas",
    idealFor: "Perforar hormigón ligero, ladrillo, azulejo, madera y metal con un solo estuche.",
    summary:
      "Punta de carburo de tungsteno afilada con diamante y geometría de 4 espirales para evacuación rápida sin astillar cerámica.",
    specs: {
      Material: "Carburo de tungsteno",
      Uso: "Hormigón, cerámica, metal, madera",
    },
    keywords: ["broca", "brocas", "porcelanato", "azulejo", "pared", "hormigon", "metal"],
  },
];
