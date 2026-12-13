#!/usr/bin/env node
/**
 * scripts/apply-gsc-ctr-fixes.mjs
 * Aplica títulos/H1 alineados con queries reales de Google Search Console,
 * resuelve canibalizaciones residuales, sincroniza excerpt = metaDescription
 * y normaliza TOC + IDs en los 127 artículos supervivientes de WordPress.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WP_DIR = path.join(ROOT, "content", "wp");

const OVERRIDES = {
  "como-sacar-las-medidas-para-una-ventana": {
    seoTitle: "Cómo Medir una Ventana Paso a Paso: Ancho, Alto y Holgura",
    title: "Cómo Medir una Ventana Paso a Paso (Ancho, Alto, Escuadra y Holguras)",
    metaDescription:
      "Aprende cómo medir una ventana paso a paso: ancho, alto en 3 puntos, diagonales de escuadra, holgura de montaje y medidas estándar para obra o cambio.",
  },
  "cuanto-tiempo-cargar-un-taladro-inalambrico-nuevo-para-principiantes": {
    seoTitle: "¿Cuánto Tiempo Cargar un Taladro Inalámbrico Nuevo? Guía",
    title: "¿Cuánto Tiempo Cargar un Taladro Inalámbrico Nuevo en su Primera Carga?",
    metaDescription:
      "Descubre cuánto tiempo cargar un taladro inalámbrico nuevo de litio (Li-Ion) o Ni-Cd en la primera carga, mitos de las 12 horas y señales del cargador.",
  },
  "como-identificar-si-una-bateria-de-taladro-inalambrico-ya-no-sirve": {
    seoTitle: "Cómo Saber si una Batería de Taladro Ya No Sirve (5 Tests)",
    title: "Cómo Saber si una Batería de Taladro Inalámbrico Ya No Sirve: 5 Pruebas",
    metaDescription:
      "Aprende cómo identificar si una batería de taladro ya no sirve con 5 pruebas prácticas con multímetro, señales LED de error y cuándo reemplazarla.",
  },
  "cuanto-tiempo-tarda-en-cargarse-una-bateria-de-taladro-inalambrico-promedio": {
    seoTitle: "¿Cuánto Tarda en Cargar una Batería de Taladro? (2Ah–8Ah)",
    title: "¿Cuánto Tiempo Tarda en Cargarse una Batería de Taladro según Amperios (Ah)?",
    metaDescription:
      "Tabla exacta de tiempos de carga de baterías de taladro (1.5Ah, 2Ah, 4Ah, 5Ah y 8Ah) según amperaje del cargador rápido o estándar y consejos Li-Ion.",
  },
  "taladro-atornillador-black-decker-ldx120c-20-volt-max-lithium-ion-sin-cable": {
    seoTitle: "Black+Decker LDX120C 20V MAX: Análisis, Opiniones y Par",
    title: "Black+Decker LDX120C 20V MAX: Análisis Técnico, Par y Opiniones Reales",
    metaDescription:
      "Análisis técnico del taladro atornillador Black+Decker LDX120C 20V MAX: par de apriete, peso, batería Li-Ion, pros, límites en concreto y alternativas.",
  },
  "taladro-inalambrico-dewalt-20v-dcd771c2": {
    seoTitle: "Taladro DeWalt DCD771C2 20V MAX: Ficha, Prueba y Opinión",
    title: "DeWalt DCD771C2 20V MAX: Análisis Completo, Especificaciones y Opiniones",
    metaDescription:
      "Reseña técnica del taladro inalámbrico DeWalt DCD771C2 20V MAX: 300 UWO, 2 velocidades, mandril 13 mm, pros, contras y frente a modelos brushless.",
  },
  "guia-de-compra-baterias-para-taladros-dewalt": {
    seoTitle: "Baterías para Taladros DeWalt 12V, 18V y 20V: Guía Compra",
    title: "Guía de Compra de Baterías para Taladros DeWalt: XR, Powerstack y FlexVolt",
    metaDescription:
      "Cómo elegir baterías originales para taladros DeWalt 12V, 18V XR, 20V MAX, Powerstack y FlexVolt: compatibilidad real, amperajes Ah y cargadores.",
  },
  "el-mejor-taladro-inalambrico-para-uso-domestico-comparativa-de-marcas": {
    seoTitle: "Mejor Taladro Inalámbrico para Casa y Uso Doméstico (Guía)",
    title: "Mejor Taladro Inalámbrico para Casa y Uso Doméstico: Comparativa 12V y 18V",
    metaDescription:
      "Comparativa del mejor taladro inalámbrico para uso doméstico en casa: peso manejable, voltaje 12V vs 18V, montaje de muebles, paredes y mejores marcas.",
  },
  "los-mejores-taladros-inalambricos-con-excelente-relacion-calidad-precio": {
    seoTitle: "Mejores Taladros Inalámbricos Calidad-Precio (Económicos)",
    title: "Mejores Taladros Inalámbricos Calidad-Precio: Top Modelos Gama Media",
    metaDescription:
      "Selección técnica de los mejores taladros inalámbricos calidad-precio por debajo del rango profesional: par Nm real, 2 baterías y mejor coste por ciclo.",
  },
  "descubre-las-mejores-marcas-de-taladros-inalambricos": {
    seoTitle: "Las 10 Mejores Marcas de Taladros Inalámbricos: Ranking",
    title: "Las Mejores Marcas de Taladros Inalámbricos: Ranking Técnico y Ecosistemas",
    metaDescription:
      "Ranking técnico de las mejores marcas de taladros inalámbricos (DeWalt, Makita, Milwaukee, Bosch, Metabo, Einhell): durabilidad, baterías y repuestos.",
  },
  "dewalt-vs-makita-cual-es-la-mejor-marca-de-taladro-inalambrico": {
    seoTitle: "DeWalt vs Makita: ¿Qué Marca de Taladro Es Mejor en Obra?",
    title: "DeWalt vs Makita: Comparativa Real de Taladros Inalámbricos 18V y 20V",
    metaDescription:
      "DeWalt vs Makita frente a frente en taladros inalámbricos: par Nm, ergonomía, velocidad de carga de baterías LXT vs XR, catálogo y cuál elegir según uso.",
  },
  "opiniones-sobre-el-taladro-inalambrico-dewalt-vs-milwaukee": {
    seoTitle: "DeWalt vs Milwaukee: Comparativa Real de Taladros 18V/20V",
    title: "DeWalt vs Milwaukee en Taladros Inalámbricos: Par, Baterías y Opiniones",
    metaDescription:
      "Comparativa técnica DeWalt 20V MAX XR vs Milwaukee M18 FUEL: torque real, durabilidad en obra pesada, garantía, precios y qué plataforma conviene más.",
  },
};

const normId = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 64)
    .replace(/-+$/, "") || "seccion";
const strip = (h) => (h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const wc = (s) => strip(s).split(/\s+/).filter(Boolean).length;

const files = fs.readdirSync(WP_DIR).filter((f) => f.endsWith(".json"));
let updatedCount = 0;

for (const f of files) {
  const full = path.join(WP_DIR, f);
  const d = JSON.parse(fs.readFileSync(full, "utf8"));
  const ov = OVERRIDES[d.slug];
  if (ov) {
    d.seoTitle = ov.seoTitle;
    d.title = ov.title;
    d.metaDescription = ov.metaDescription;
  }

  // Limpiar cualquier backtick o comilla suelta residual en title/seoTitle
  d.title = (d.title || "").replace(/`/g, "").replace(/^["']+|["']+$/g, "").trim();
  d.seoTitle = (d.seoTitle || d.title).replace(/`/g, "").replace(/^["']+|["']+$/g, "").trim();

  // Sincronizar excerpt = metaDescription
  if (!d.metaDescription || d.metaDescription.length < 110) {
    d.metaDescription = strip(d.quickAnswer || d.html).slice(0, 152).replace(/\s+\S*$/, "") + ".";
  }
  d.excerpt = d.metaDescription;

  // Normalizar H2/H3 ids y TOC
  const usedIds = new Set();
  const toc = [];
  d.html = (d.html || "").replace(/<(h[23])(\s[^>]*)?>([\s\S]*?)<\/\1>/gi, (_, tg, attrs, inner) => {
    const cleanInner = strip(inner);
    let id = (attrs || "").match(/id="([^"]+)"/)?.[1] || normId(cleanInner);
    let k = 2;
    const base = id;
    while (usedIds.has(id)) id = `${base}-${k++}`;
    usedIds.add(id);
    if (tg.toLowerCase() === "h2") toc.push({ id, text: cleanInner });
    return `<${tg.toLowerCase()} id="${id}">${inner}</${tg.toLowerCase()}>`;
  });
  d.toc = toc;

  // Recalcular conteo real de palabras
  const prodText = (d.products || [])
    .map((p) => [p.name, p.summary, p.idealFor, ...(p.pros || []), ...(p.cons || []), ...Object.values(p.specs || {})].join(" "))
    .join(" ");
  d.words =
    wc(d.html) +
    wc(d.quickAnswer) +
    wc((d.keyPoints || []).join(" ")) +
    wc((d.faqs || []).map((x) => `${x.q} ${x.a}`).join(" ")) +
    wc(prodText);
  d.status = "published";

  fs.writeFileSync(full, JSON.stringify(d, null, 2));
  updatedCount++;
}

console.log(`Normalized & applied GSC CTR overrides across ${updatedCount} WP articles.`);
