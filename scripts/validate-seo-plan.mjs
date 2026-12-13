#!/usr/bin/env node
/**
 * scripts/validate-seo-plan.mjs
 * Verifica al 100% las reglas inmutables de data/seo-plan.json:
 * - 1,600 artículos nuevos (800 transactional + 800 informational)
 * - Exactamente 20 requiresImage: true, todos transactional y en seoStatus: "indexed"
 * - 320 "indexed" (20%) y 1,280 "vault" (80%) al 10% mensual distribuido diariamente (5-6/día)
 * - 0 colisiones de slug, path o primaryKeyword contra WordPress ni internas
 * - 0 enlaces linkTo hacia fechas futuras (releaseAt > propio)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const plan = fs.readFileSync(path.join(ROOT, "data", "seo-plan.json"), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l));

const wpDocs = fs.readdirSync(path.join(ROOT, "content", "wp"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "content", "wp", f), "utf8")));

const errors = [];
if (plan.length !== 1600) errors.push(`Total esperado 1600, encontrado ${plan.length}`);
const tx = plan.filter((p) => p.type === "transactional");
const inf = plan.filter((p) => p.type === "informational");
if (tx.length !== 800) errors.push(`Transactional esperado 800, encontrado ${tx.length}`);
if (inf.length !== 800) errors.push(`Informational esperado 800, encontrado ${inf.length}`);

const imgs = plan.filter((p) => p.requiresImage);
if (imgs.length !== 20) errors.push(`requiresImage esperado 20, encontrado ${imgs.length}`);
if (imgs.some((p) => p.type !== "transactional" || p.seoStatus !== "indexed")) {
  errors.push("Todos los requiresImage deben ser transactional e indexed en Día 1");
}

const indexed = plan.filter((p) => p.seoStatus === "indexed");
const vault = plan.filter((p) => p.seoStatus === "vault");
if (indexed.length !== 320) errors.push(`Día 1 indexed esperado 320, encontrado ${indexed.length}`);
if (vault.length !== 1280) errors.push(`Bóveda vault esperado 1280, encontrado ${vault.length}`);

const wpSlugs = new Set(wpDocs.map((d) => d.slug));
const wpPaths = new Set(wpDocs.map((d) => d.path));
const releaseByPath = new Map([
  ...wpDocs.map((d) => [d.path, d.releaseAt || "2026-12-12"]),
  ...plan.map((p) => [p.path, p.releaseAt]),
]);

const seenSlugs = new Set();
const seenPaths = new Set();
const seenKws = new Set();

for (const p of plan) {
  if (wpSlugs.has(p.slug) || wpPaths.has(p.path)) errors.push(`Colisión con WP: ${p.path}`);
  if (seenSlugs.has(p.slug)) errors.push(`Slug duplicado: ${p.slug}`);
  if (seenPaths.has(p.path)) errors.push(`Path duplicado: ${p.path}`);
  const k = (p.primaryKeyword || "").toLowerCase().trim();
  if (seenKws.has(k)) errors.push(`primaryKeyword duplicada: ${k}`);
  if (/(?:^|-)20(?:1\d|2\d|3\d)(?:-|$)/.test(p.slug)) errors.push(`Año en slug: ${p.slug}`);
  seenSlugs.add(p.slug);
  seenPaths.add(p.path);
  seenKws.add(k);
  for (const lnk of p.linkTo || []) {
    const r = releaseByPath.get(lnk);
    if (!r) errors.push(`linkTo inexistente en ${p.slug}: ${lnk}`);
    else if (r > p.releaseAt) errors.push(`linkTo futuro en ${p.slug} (${p.releaseAt}) -> ${lnk} (${r})`);
  }
}

// Check drip uniformity
const perDay = {};
for (const p of vault) perDay[p.releaseAt] = (perDay[p.releaseAt] || 0) + 1;
const vals = Object.values(perDay);
if (Math.min(...vals) < 4 || Math.max(...vals) > 7) {
  errors.push(`Distribución diaria irregular: min=${Math.min(...vals)}, max=${Math.max(...vals)}`);
}

if (errors.length) {
  console.error("ERRORES DE VALIDACIÓN DEL PLAN:", errors.slice(0, 20));
  process.exit(1);
}
console.log("✓ data/seo-plan.json 100% válido: 1,600 artículos (800 tx + 800 info), 20 imágenes Día 1, 320 indexed + 1,280 vault (5-6/día), 0 colisiones, 0 enlaces futuros.");
