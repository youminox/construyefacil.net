#!/usr/bin/env node
/**
 * scripts/build-index.mjs
 * Construye data/articles-index.json (ligero, sin HTML) y data/related.json
 * a partir de content/wp/*.json y content/new/*.json.
 * Regla cronológica estricta de Bóveda ISR: un artículo solo enlaza como relacionado
 * a artículos con releaseAt <= propio (nunca a artículos futuros en bóveda).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dirs = ["content/wp", "content/new"];
const index = [];

for (const d of dirs) {
  const abs = path.join(ROOT, d);
  if (!fs.existsSync(abs)) continue;
  for (const f of fs.readdirSync(abs).filter((x) => x.endsWith(".json"))) {
    const doc = JSON.parse(fs.readFileSync(path.join(abs, f), "utf8"));
    if (doc.status && doc.status !== "published") continue;
    let image = doc.image || null;
    if (image && (!image.src || !fs.existsSync(path.join(ROOT, "public", image.src)))) {
      image = null;
    }
    const releaseAt = doc.releaseAt || "2026-12-12";
    const seoStatus = doc.seoStatus || "indexed";
    const datePublished = seoStatus === "vault" ? releaseAt : doc.datePublished || releaseAt;
    const dateModified = seoStatus === "vault" ? releaseAt : doc.dateModified || datePublished;

    index.push({
      path: doc.path,
      slug: doc.slug,
      category: doc.category,
      cluster: doc.cluster || doc.category,
      source: doc.source || (d === "content/wp" ? "wp" : "new"),
      type: doc.type || "informational",
      title: doc.title,
      seoTitle: doc.seoTitle || doc.title,
      excerpt: doc.metaDescription || "",
      image,
      seoStatus,
      releaseAt,
      datePublished,
      dateModified,
      words: doc.words || 950,
      readingMinutes: Math.max(3, Math.round((doc.words || 950) / 210)),
      primaryKeyword: doc.primaryKeyword || doc.slug.replace(/-/g, " "),
      requiresImage: Boolean(doc.requiresImage),
      file: `${d}/${f}`,
    });
  }
}

index.sort((a, b) => (b.releaseAt || "").localeCompare(a.releaseAt || "") || a.slug.localeCompare(b.slug));

const seenPaths = new Set();
for (const item of index) {
  if (seenPaths.has(item.path)) throw new Error(`Ruta duplicada en índice: ${item.path}`);
  seenPaths.add(item.path);
}

fs.writeFileSync(path.join(ROOT, "data", "articles-index.json"), JSON.stringify(index));

// Interlinking contextual respetando releaseAt <= propio (0 huérfanos en cualquier fecha)
const norm = (s) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ");
const STOP = new Set(
  "de la el los las un una y en para con del al a que por como se su tu mi es o sin sobre lo mas guia completa consejos todo saber debes cual cuales cuando donde mejor mejores".split(" ")
);
const tokenize = (a) =>
  new Set(
    norm(`${a.title} ${a.primaryKeyword || ""} ${a.slug.replace(/-/g, " ")}`)
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
  );

const toks = index.map(tokenize);
const related = {};
const inbound = new Map(index.map((a) => [a.path, 0]));

for (let i = 0; i < index.length; i++) {
  const ai = index[i];
  const A = toks[i];
  const scored = [];
  for (let j = 0; j < index.length; j++) {
    if (i === j) continue;
    const aj = index[j];
    // Jamás enlazar desde un artículo hacia otro con fecha futura
    if ((aj.releaseAt || "2026-12-12") > (ai.releaseAt || "2026-12-12")) continue;
    const B = toks[j];
    let inter = 0;
    for (const w of A) if (B.has(w)) inter++;
    let score = inter / (A.size + B.size - inter || 1);
    if (ai.category === aj.category) score += 0.14;
    if (ai.cluster === aj.cluster) score += 0.08;
    if (ai.source === "new" && aj.source === "wp") score += 0.05;
    if (ai.source === "wp" && aj.source === "new" && aj.seoStatus === "indexed") score += 0.05;
    scored.push([score, j]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  related[ai.path] = scored.slice(0, 6).map(([, j]) => index[j].path);
  for (const p of related[ai.path]) inbound.set(p, (inbound.get(p) || 0) + 1);
}

// Garantizar >= 1 enlace entrante para cada artículo (desde otro con releaseAt >= propio)
for (let i = 0; i < index.length; i++) {
  const p = index[i].path;
  if ((inbound.get(p) || 0) > 0) continue;
  const host = index.find(
    (a) => a.path !== p && (a.releaseAt || "2026-12-12") >= (index[i].releaseAt || "2026-12-12") && a.category === index[i].category
  );
  if (host) {
    related[host.path].push(p);
    inbound.set(p, 1);
  }
}

fs.writeFileSync(path.join(ROOT, "data", "related.json"), JSON.stringify(related));

const indexedNow = index.filter((a) => a.seoStatus === "indexed").length;
const vaultCount = index.filter((a) => a.seoStatus === "vault").length;
const imgCount = index.filter((a) => a.image).length;
console.log(`articles-index.json: ${index.length} total (${indexedNow} Día-1 indexed, ${vaultCount} vault, ${imgCount} con imagen verificada)`);
