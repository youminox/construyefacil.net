#!/usr/bin/env node
/**
 * scripts/validate-articles.mjs
 * Validador editorial, SEO y cronológico de artículos nuevos (content/new/*.json).
 * Uso: node scripts/validate-articles.mjs --slug <slug> | --batch <n> | --all [--allow-missing-image]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLAN_PATH = path.join(ROOT, "data", "seo-plan.json");
const INDEX_PATH = path.join(ROOT, "data", "articles-index.json");
const NEW_DIR = path.join(ROOT, "content", "new");
const WP_DIR = path.join(ROOT, "content", "wp");

const BANNED = [
  "en el mundo actual",
  "sumérgete",
  "sumergete",
  "en conclusión",
  "en conclusion",
  "ya seas un profesional experimentado o un aficionado",
  "es crucial destacar",
  "cabe destacar que",
  "adentrémonos",
  "no busques más",
  "en este artículo exploraremos",
  "un mundo de posibilidades",
  "sin lugar a dudas",
  "en la era actual",
  "viaje fascinante",
  "como modelo de lenguaje",
];

const strip = (h) =>
  (h || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
const wc = (s) => strip(s).split(/\s+/).filter(Boolean).length;

function loadContext() {
  const plan = fs
    .readFileSync(PLAN_PATH, "utf8")
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
  const index = fs.existsSync(INDEX_PATH) ? JSON.parse(fs.readFileSync(INDEX_PATH, "utf8")) : [];
  const wpDocs = fs.existsSync(WP_DIR)
    ? fs
        .readdirSync(WP_DIR)
        .filter((f) => f.endsWith(".json"))
        .map((f) => JSON.parse(fs.readFileSync(path.join(WP_DIR, f), "utf8")))
    : [];
  const legacyPaths = new Set(wpDocs.map((d) => d.path));
  const releaseByPath = new Map([
    ...wpDocs.map((d) => [d.path, d.releaseAt || "2026-12-12"]),
    ...plan.map((p) => [p.path, p.releaseAt || "2026-12-12"]),
  ]);
  const allMeta = index.map((a) => ({ path: a.path, seoTitle: a.seoTitle, desc: a.excerpt }));
  return { plan, index, legacyPaths, releaseByPath, allMeta };
}

export function validateDoc(item, opts = {}) {
  const ctx = opts.ctx || loadContext();
  const errors = [];
  const warnings = [];
  const file = path.join(NEW_DIR, `${item.slug}.json`);
  if (!fs.existsSync(file)) return { slug: item.slug, ok: false, errors: ["archivo no existe"], warnings };
  let d;
  try {
    d = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    return { slug: item.slug, ok: false, errors: [`JSON inválido: ${e.message}`], warnings };
  }

  const tx = item.type === "transactional";
  for (const k of ["title", "seoTitle", "metaDescription", "quickAnswer", "keyPoints", "html", "faqs", "products"]) {
    if (d[k] == null) errors.push(`falta ${k}`);
  }
  if (d.slug !== item.slug) errors.push("slug distinto al plan");
  if (d.path !== item.path) errors.push(`path distinto: ${d.path} ≠ ${item.path}`);
  if (d.category !== item.category) errors.push("categoría distinta");
  if (d.type !== item.type) errors.push("type distinto");
  if (errors.length) return { slug: item.slug, ok: false, errors, warnings };

  const stLen = d.seoTitle.length;
  const mdLen = d.metaDescription.length;
  if (stLen < 45 || stLen > 64) errors.push(`seoTitle ${stLen} car. (objetivo 50-60)`);
  if (mdLen < 130 || mdLen > 160) errors.push(`metaDescription ${mdLen} car. (objetivo 140-155)`);
  if (/(?:^|-)20(?:1\d|2\d|3\d)(?:-|$)/.test(d.slug)) errors.push("año fijo en el slug");

  const qaWords = wc(d.quickAnswer);
  if (qaWords < 30 || qaWords > 90) errors.push(`quickAnswer ${qaWords} palabras (30-90)`);
  if (!Array.isArray(d.keyPoints) || d.keyPoints.length < 3 || d.keyPoints.length > 6) {
    errors.push("keyPoints debe tener 3-6 ítems");
  }

  const h2Count = (d.html.match(/<h2[\s>]/gi) || []).length;
  if (h2Count < 4 || h2Count > 10) errors.push(`${h2Count} H2 (4-10)`);
  if (/<h1[\s>]/i.test(d.html)) errors.push("no se permite <h1> en el cuerpo");
  if (!tx && !/<table[\s>]/i.test(d.html)) errors.push("informativo sin tabla HTML <table>");

  if (!Array.isArray(d.faqs) || d.faqs.length < 3) {
    errors.push("mínimo 3 FAQs");
  } else {
    d.faqs.forEach((f, i) => {
      if (!f.q || !f.a || wc(f.a) < 18) errors.push(`FAQ ${i + 1} incompleta (<18 palabras)`);
    });
  }

  const prods = Array.isArray(d.products) ? d.products : [];
  if (tx) {
    if (prods.length < 4 || prods.length > 6) errors.push(`transaccional con ${prods.length} productos (4-6)`);
    prods.forEach((p, i) => {
      if (!p.name || !p.query) errors.push(`producto ${i + 1} sin name/query`);
      if (!Array.isArray(p.pros) || p.pros.length < 2 || !Array.isArray(p.cons) || p.cons.length < 1) {
        errors.push(`producto ${i + 1} sin pros/cons`);
      }
      if (!p.specs || Object.keys(p.specs).length < 3) errors.push(`producto ${i + 1} con <3 specs`);
    });
    if (!d.comparison || !Array.isArray(d.comparison.columns) || !Array.isArray(d.comparison.rows) || d.comparison.rows.length < 4) {
      errors.push("transaccional sin tabla comparativa superior (comparison >=4 filas)");
    }
  } else if (prods.length < 1) {
    errors.push("informativo sin producto contextual de Amazon (products >=1)");
  }

  // Conteo total de palabras
  const prodText = prods
    .map((p) => [p.name, p.summary, p.idealFor, ...(p.pros || []), ...(p.cons || []), ...Object.values(p.specs || {})].join(" "))
    .join(" ");
  const compText = d.comparison ? [...d.comparison.columns, ...d.comparison.rows.flat()].join(" ") : "";
  const totalWords =
    wc(d.html) +
    wc(d.quickAnswer) +
    wc((d.keyPoints || []).join(" ")) +
    wc(d.faqs.map((f) => `${f.q} ${f.a}`).join(" ")) +
    wc(prodText) +
    wc(compText);

  if (tx && totalWords < 1100) errors.push(`${totalWords} palabras (<1100 mínimo transaccional)`);
  if (!tx && totalWords < 850) errors.push(`${totalWords} palabras (<850 mínimo informativo)`);

  // Muletillas prohibidas
  const fullText = strip([d.title, d.quickAnswer, d.html, d.faqs.map((f) => f.a).join(" ")].join(" ")).toLowerCase();
  for (const b of BANNED) {
    if (fullText.includes(b)) errors.push(`muletilla prohibida: "${b}"`);
  }

  // Enlaces internos y respeto cronológico de bóveda
  const links = [...d.html.matchAll(/href="([^"]+)"/gi)].map((m) => m[1]);
  if (links.some((h) => /amazon\.|amzn\./i.test(h))) {
    errors.push("enlaces crudos de Amazon en html (usar array products)");
  }
  const internal = links.filter((h) => h.startsWith("/"));
  if (internal.length < 3) errors.push(`${internal.length} enlaces internos (mínimo 3)`);
  if (!internal.some((h) => ctx.legacyPaths.has(h.split("#")[0]))) {
    errors.push("falta enlace interno hacia al menos 1 URL superviviente de WordPress");
  }
  const ownRelease = item.releaseAt || "2026-12-12";
  for (const h of internal) {
    const cleanP = h.split("#")[0];
    if (cleanP.startsWith("/herramientas/") || cleanP.startsWith("/category/") || cleanP === "/sobre-nosotros/") continue;
    const targetRel = ctx.releaseByPath.get(cleanP);
    if (!targetRel) {
      errors.push(`enlace interno inexistente: ${cleanP}`);
    } else if (targetRel > ownRelease) {
      errors.push(`enlace interno a artículo futuro en bóveda: ${cleanP} (${targetRel} > ${ownRelease})`);
    }
  }

  // Imagen (tope estricto de 20)
  if (item.requiresImage) {
    if (d.image) {
      const f = path.join(ROOT, "public", d.image.src);
      if (!fs.existsSync(f)) errors.push("imagen declarada no existe en public/");
      else if (fs.statSync(f).size >= 100 * 1024) errors.push("imagen >= 100 KB");
    } else if (!opts.allowMissingImage) {
      errors.push("requiresImage: true sin imagen generada");
    }
  } else if (d.image) {
    errors.push("imagen presente en ítem con requiresImage: false");
  }

  return { slug: item.slug, ok: errors.length === 0, words: totalWords, errors, warnings };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const ctx = loadContext();
  const a = process.argv;
  const sel = a.includes("--slug")
    ? ctx.plan.filter((p) => p.slug === a[a.indexOf("--slug") + 1])
    : a.includes("--batch")
    ? ctx.plan.filter((p) => p.batch === Number(a[a.indexOf("--batch") + 1]))
    : a.includes("--all")
    ? ctx.plan.filter((p) => fs.existsSync(path.join(NEW_DIR, `${p.slug}.json`)))
    : [];
  if (!sel.length) {
    console.log("Uso: node scripts/validate-articles.mjs --slug <slug> | --batch <n> | --all [--allow-missing-image]");
    process.exit(2);
  }
  const allowMissingImage = a.includes("--allow-missing-image");
  const res = sel.map((p) => validateDoc(p, { ctx, allowMissingImage }));
  const bad = res.filter((r) => !r.ok);
  console.log(`Validados: ${res.length} | OK: ${res.length - bad.length} | Fallidos: ${bad.length}`);
  for (const r of bad.slice(0, 30)) {
    console.log(`✗ ${r.slug} (${r.words || 0} pal.): ${r.errors.join(" | ")}`);
  }
  process.exit(bad.length ? 1 : 0);
}
