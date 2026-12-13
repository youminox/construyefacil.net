#!/usr/bin/env node
/**
 * scripts/close-batch.mjs
 * Normaliza, valida y marca "completed" un lote de data/seo-plan.json (estado persistente en disco).
 * Uso:
 *   node scripts/close-batch.mjs --status
 *   node scripts/close-batch.mjs --batch <N> [--allow-missing-image] [--no-index]
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { validateDoc } from "./validate-articles.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLAN_PATH = path.join(ROOT, "data", "seo-plan.json");
const NEW_DIR = path.join(ROOT, "content", "new");
const REP_DIR = path.join(ROOT, "data", "batch-reports");
fs.mkdirSync(REP_DIR, { recursive: true });

const readPlan = () =>
  fs
    .readFileSync(PLAN_PATH, "utf8")
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
const writePlan = (arr) =>
  fs.writeFileSync(PLAN_PATH, arr.map((o) => JSON.stringify(o)).join("\n") + "\n", "utf8");

const plan = readPlan();

if (process.argv.includes("--status")) {
  const counts = {};
  for (const p of plan) counts[p.status] = (counts[p.status] || 0) + 1;
  const next = plan.find((p) => p.status !== "completed");
  console.log({
    total: plan.length,
    ...counts,
    nextBatch: next ? next.batch : null,
    totalBatches: Math.max(...plan.map((p) => p.batch)),
  });
  process.exit(0);
}

const bIdx = process.argv.indexOf("--batch");
const batchNum = bIdx > -1 ? Number(process.argv[bIdx + 1]) : NaN;
const items = plan.filter((p) => p.batch === batchNum);
if (!items.length) {
  console.error("Lote inexistente. Uso: --batch <1..64> | --status");
  process.exit(2);
}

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

// 1. Normalización determinista de metadatos, fechas de bóveda, TOC e imagen verificada
const usedPromptLog = fs.existsSync(path.join(ROOT, "data", "used-image-prompts.json"))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, "data", "used-image-prompts.json"), "utf8"))
  : { images: [] };

for (const it of items) {
  const f = path.join(NEW_DIR, `${it.slug}.json`);
  if (!fs.existsSync(f)) continue;
  let d;
  try {
    d = JSON.parse(fs.readFileSync(f, "utf8"));
  } catch {
    continue;
  }
  d.source = "new";
  d.type = it.type;
  d.slug = it.slug;
  d.category = it.category;
  d.cluster = it.cluster;
  d.path = it.path;
  d.primaryKeyword = it.primaryKeyword;
  d.seoStatus = it.seoStatus;
  d.releaseAt = it.releaseAt;
  d.datePublished = it.releaseAt;
  d.dateModified = it.releaseAt;
  d.requiresImage = Boolean(it.requiresImage);

  // TOC + IDs en h2/h3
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

  // Imagen solo si requiresImage === true y existe < 100 KB
  const imgFile = path.join(ROOT, "public", "img", "articulos", `${it.slug}.webp`);
  if (it.requiresImage && fs.existsSync(imgFile)) {
    const entry = (usedPromptLog.images || []).find((x) => x.slug === it.slug);
    d.image = {
      src: `/img/articulos/${it.slug}.webp`,
      alt: entry?.alt || d.image?.alt || it.imageAltBase || d.title,
      width: entry?.w || 1200,
      height: entry?.h || 675,
    };
  } else if (!it.requiresImage) {
    d.image = null;
  }

  fs.writeFileSync(f, JSON.stringify(d));
}

// 2. Validar todo el lote
const allowMissingImage = process.argv.includes("--allow-missing-image");
const results = items.map((it) => validateDoc(it, { allowMissingImage }));
const okSlugs = new Set(results.filter((r) => r.ok).map((r) => r.slug));

for (const it of items) {
  if (!okSlugs.has(it.slug)) continue;
  const f = path.join(NEW_DIR, `${it.slug}.json`);
  const d = JSON.parse(fs.readFileSync(f, "utf8"));
  d.status = "published";
  d.words = results.find((r) => r.slug === it.slug).words;
  fs.writeFileSync(f, JSON.stringify(d));
}

const fresh = readPlan();
for (const p of fresh) {
  if (p.batch === batchNum) {
    p.status = okSlugs.has(p.slug) ? "completed" : "pending";
  }
}
writePlan(fresh);

if (!process.argv.includes("--no-index")) {
  execSync("node scripts/build-index.mjs", { cwd: ROOT, stdio: "inherit" });
}

const failed = results.filter((r) => !r.ok);
const report = {
  batch: batchNum,
  closedAt: new Date().toISOString(),
  ok: okSlugs.size,
  total: items.length,
  failed: failed.map((r) => ({ slug: r.slug, words: r.words, errors: r.errors })),
};
fs.writeFileSync(path.join(REP_DIR, `batch-${String(batchNum).padStart(2, "0")}.json`), JSON.stringify(report, null, 2));
console.log(`Lote ${batchNum}: ${okSlugs.size}/${items.length} completados`);
for (const f of failed) console.log(`  ✗ ${f.slug} (${f.words || 0} pal.): ${f.errors.join(" | ")}`);
process.exit(failed.length ? 1 : 0);
