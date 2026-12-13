#!/usr/bin/env node
/**
 * scripts/distribute-wp-inlinks.mjs
 * Redistribuye enlaces internos contextuales hacia los 127 artículos supervivientes de WordPress
 * para garantizar 0 artículos WP huérfanos (>=3 enlaces internos en cuerpo para cada uno)
 * y reforzar el PageRank hacia el Top 15 de páginas con impresiones reales en GSC,
 * además de cruzar los 3 artículos diferenciados de taladros (doméstico / calidad-precio / brushless).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WP_DIR = path.join(ROOT, "content", "wp");
const NEW_DIR = path.join(ROOT, "content", "new");
const GSC_PATH = path.join(ROOT, "data", "gsc-baseline.json");

const gscPages = JSON.parse(fs.readFileSync(GSC_PATH, "utf8")).pages || {};

const wpFiles = fs.readdirSync(WP_DIR).filter((f) => f.endsWith(".json"));
const newFiles = fs.readdirSync(NEW_DIR).filter((f) => f.endsWith(".json"));

const docs = [];
for (const f of wpFiles) {
  const full = path.join(WP_DIR, f);
  const d = JSON.parse(fs.readFileSync(full, "utf8"));
  docs.push({ full, dir: "wp", doc: d, dirty: false });
}
for (const f of newFiles) {
  const full = path.join(NEW_DIR, f);
  const d = JSON.parse(fs.readFileSync(full, "utf8"));
  docs.push({ full, dir: "new", doc: d, dirty: false });
}

const byPath = new Map(docs.map((x) => [x.doc.path, x]));

function getLinks(html) {
  return new Set([...(html || "").matchAll(/href="(\/[^"#]+)"/gi)].map((m) => m[1]));
}

function injectContextualLinks(entry, targets) {
  const existing = getLinks(entry.doc.html);
  const toAdd = targets.filter((t) => t.path !== entry.doc.path && !existing.has(t.path));
  if (!toAdd.length) return 0;

  const anchorParts = toAdd.map((t) => `<a href="${t.path}">${t.anchor}</a>`);
  const listText =
    anchorParts.length === 1
      ? anchorParts[0]
      : anchorParts.length === 2
      ? `${anchorParts[0]} y ${anchorParts[1]}`
      : `${anchorParts.slice(0, -1).join(", ")} y ${anchorParts[anchorParts.length - 1]}`;

  const block = `<p>Para profundizar en especificaciones compatibles y proyectos relacionados, consulta también ${listText}.</p>`;

  const h2Matches = [...(entry.doc.html || "").matchAll(/<h2[\s>]/gi)];
  if (h2Matches.length >= 2) {
    const pos = h2Matches[h2Matches.length - 1].index;
    entry.doc.html = `${entry.doc.html.slice(0, pos)}${block}\n${entry.doc.html.slice(pos)}`;
  } else {
    entry.doc.html = `${entry.doc.html}\n${block}`;
  }
  entry.dirty = true;
  return toAdd.length;
}

// 1. Enlace cruzado explícito entre los 3 artículos diferenciados de taladros (cero canibalización)
const DRILL_TRIO = [
  {
    path: "/mejor-marca/el-mejor-taladro-inalambrico-para-uso-domestico-comparativa-de-marcas/",
    anchor: "nuestra comparativa de taladros inalámbricos para uso doméstico y casa",
  },
  {
    path: "/consejos/los-mejores-taladros-inalambricos-con-excelente-relacion-calidad-precio/",
    anchor: "la selección de taladros inalámbricos calidad-precio de gama media",
  },
  {
    path: "/mejor-marca/mejores-taladros-percutores-inalambricos-brushless/",
    anchor: "los mejores taladros percutores inalámbricos brushless profesionales",
  },
];
for (const item of DRILL_TRIO) {
  const e = byPath.get(item.path);
  if (e) {
    injectContextualLinks(
      e,
      DRILL_TRIO.filter((x) => x.path !== item.path)
    );
  }
}

// 2. Contar inlinks actuales en cuerpo hacia los 127 artículos WP desde artículos activos Día 1 (indexed)
const indexedHosts = docs.filter(
  (x) => (x.doc.seoStatus || "indexed") === "indexed" || (x.doc.releaseAt || "2026-12-12") <= "2026-12-13"
);

const wpEntries = docs.filter((x) => x.dir === "wp");
const inlinkCount = new Map(wpEntries.map((x) => [x.doc.path, 0]));
for (const h of indexedHosts) {
  for (const l of getLinks(h.doc.html)) {
    if (inlinkCount.has(l)) inlinkCount.set(l, inlinkCount.get(l) + 1);
  }
}

// Track how many extra injections each host received (keep hosts clean, max 1 injection block per host)
const hostUsed = new Set();

// Sort WP targets by GSC impressions descending so Top GSC winners pick the strongest same-category hosts first
const wpSorted = wpEntries
  .slice()
  .sort((a, b) => (gscPages[b.doc.path]?.impressions || 0) - (gscPages[a.doc.path]?.impressions || 0));

const pendingByHost = new Map();

for (const wp of wpSorted) {
  const p = wp.doc.path;
  const imp = gscPages[p]?.impressions || 0;
  const goal = imp >= 40 ? 7 : 3;
  let need = goal - (inlinkCount.get(p) || 0);
  if (need <= 0) continue;

  // Candidate hosts: same category first, then same cluster, then any indexed article
  const sameCat = indexedHosts.filter((h) => h.doc.path !== p && h.doc.category === wp.doc.category);
  const sameCluster = indexedHosts.filter(
    (h) => h.doc.path !== p && h.doc.category !== wp.doc.category && h.doc.cluster === wp.doc.cluster
  );
  const others = indexedHosts.filter(
    (h) => h.doc.path !== p && h.doc.category !== wp.doc.category && h.doc.cluster !== wp.doc.cluster
  );

  const candidates = [...sameCat, ...sameCluster, ...others];
  for (const h of candidates) {
    if (need <= 0) break;
    if (getLinks(h.doc.html).has(p)) continue;
    const queue = pendingByHost.get(h.doc.path) || [];
    if (queue.length >= 2) continue;
    if (queue.some((q) => q.path === p)) continue;
    // Prefer hosts that haven't been queued yet, or allow up to 2 links in one neat paragraph
    if (hostUsed.has(h.doc.path) && queue.length >= 2) continue;
    queue.push({ path: p, anchor: wp.doc.seoTitle || wp.doc.title });
    pendingByHost.set(h.doc.path, queue);
    hostUsed.add(h.doc.path);
    inlinkCount.set(p, (inlinkCount.get(p) || 0) + 1);
    need--;
  }
}

let injectedTotal = 0;
for (const [hostPath, targetList] of pendingByHost.entries()) {
  const h = byPath.get(hostPath);
  if (!h) continue;
  injectedTotal += injectContextualLinks(h, targetList);
}

// Save all modified files
let filesSaved = 0;
for (const x of docs) {
  if (!x.dirty) continue;
  fs.writeFileSync(x.full, x.dir === "wp" ? JSON.stringify(x.doc, null, 2) : JSON.stringify(x.doc));
  filesSaved++;
}

// Re-verify final counts
const finalCounts = new Map(wpEntries.map((x) => [x.doc.path, 0]));
for (const h of indexedHosts) {
  for (const l of getLinks(h.doc.html)) {
    if (finalCounts.has(l)) finalCounts.set(l, finalCounts.get(l) + 1);
  }
}
const zeroCount = [...finalCounts.values()].filter((v) => v === 0).length;
const under3 = [...finalCounts.values()].filter((v) => v < 3).length;
const minInlinks = Math.min(...finalCounts.values());
console.log({ filesSaved, injectedTotal, wpTotal: wpEntries.length, zeroCount, under3, minInlinks });
