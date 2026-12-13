#!/usr/bin/env node
/**
 * scripts/manage_vault.mjs
 * CLI de inspección y liberación manual de la Bóveda ISR de ConstruyeFácil.
 * Uso:
 *   node scripts/manage_vault.mjs status [--as-of YYYY-MM-DD]
 *   node scripts/manage_vault.mjs release --count 10
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INDEX_PATH = path.join(ROOT, "data", "articles-index.json");
const PLAN_PATH = path.join(ROOT, "data", "seo-plan.json");

const args = process.argv.slice(2);
const cmd = args[0] || "status";
const todayDefault = new Date().toISOString().slice(0, 10);

function getArg(flag, fallback) {
  const i = args.indexOf(flag);
  return i > -1 && args[i + 1] ? args[i + 1] : fallback;
}

function isPublished(a, asOf) {
  const st = a.seoStatus || "indexed";
  if (st === "indexed") return true;
  if (st === "vault" && a.releaseAt) return asOf >= a.releaseAt;
  return false;
}

if (cmd === "status") {
  const asOf = getArg("--as-of", todayDefault);
  const index = fs.existsSync(INDEX_PATH) ? JSON.parse(fs.readFileSync(INDEX_PATH, "utf8")) : [];
  const plan = fs.existsSync(PLAN_PATH)
    ? fs.readFileSync(PLAN_PATH, "utf8").trim().split("\n").map((l) => JSON.parse(l))
    : [];

  const active = index.filter((a) => isPublished(a, asOf));
  const wpActive = active.filter((a) => a.source === "wp");
  const newDay1 = index.filter((a) => a.source === "new" && a.seoStatus === "indexed");
  const unlocked = index.filter((a) => a.seoStatus === "vault" && a.releaseAt && asOf >= a.releaseAt);
  const pendingVault = index
    .filter((a) => a.seoStatus === "vault" && a.releaseAt && asOf < a.releaseAt)
    .sort((a, b) => a.releaseAt.localeCompare(b.releaseAt));

  console.log(`=== ESTADO DE BÓVEDA ISR construyefacil.net (a fecha ${asOf}) ===`);
  console.log(`Artículos construidos en disco:  ${index.length}`);
  console.log(`  Activos e indexables hoy:      ${active.length} (${wpActive.length} WP depurados + ${newDay1.length} nuevos Día 1 + ${unlocked.length} desbloqueados)`);
  console.log(`  En bóveda (noindex futuro):    ${pendingVault.length}`);
  console.log(`  Con imagen verificada (<100K): ${active.filter((a) => a.image).length} activos (${active.filter((a) => a.source === "new" && a.image).length} nuevos)`);

  if (plan.length) {
    const completed = plan.filter((p) => p.status === "completed").length;
    console.log(`Plan SEO total (data/seo-plan):  ${completed}/${plan.length} completados`);
  }

  const byMonth = {};
  for (const a of pendingVault) {
    const ym = a.releaseAt.slice(0, 7);
    byMonth[ym] = (byMonth[ym] || 0) + 1;
  }
  const months = Object.keys(byMonth).sort();
  if (months.length) {
    console.log("\nCalendario mensual pendiente en bóveda:");
    for (const ym of months) {
      console.log(`  ${ym}: +${byMonth[ym]} artículos`);
    }
    console.log("\nPróximos 10 lanzamientos programados:");
    for (const a of pendingVault.slice(0, 10)) {
      console.log(`  ${a.releaseAt} | [${a.type === "transactional" ? "TX" : "IN"}] ${a.path}`);
    }
  }
  process.exit(0);
}

if (cmd === "release") {
  const count = Math.max(1, Number(getArg("--count", "5")));
  const today = todayDefault;
  const index = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
  const pending = index
    .filter((a) => a.seoStatus === "vault" && a.releaseAt && today < a.releaseAt)
    .sort((a, b) => a.releaseAt.localeCompare(b.releaseAt))
    .slice(0, count);

  const promotedSlugs = new Set();
  for (const item of pending) {
    const filePath = path.join(ROOT, item.file);
    if (!fs.existsSync(filePath)) continue;
    const doc = JSON.parse(fs.readFileSync(filePath, "utf8"));
    doc.seoStatus = "indexed";
    doc.releaseAt = today;
    doc.datePublished = today;
    doc.dateModified = today;
    fs.writeFileSync(filePath, JSON.stringify(doc, null, 2));
    promotedSlugs.add(doc.slug);
    console.log(`+ Liberado: ${doc.path} (${doc.title})`);
  }

  if (fs.existsSync(PLAN_PATH) && promotedSlugs.size) {
    const plan = fs.readFileSync(PLAN_PATH, "utf8").trim().split("\n").map((l) => JSON.parse(l));
    for (const p of plan) {
      if (promotedSlugs.has(p.slug)) {
        p.seoStatus = "indexed";
        p.releaseAt = today;
      }
    }
    fs.writeFileSync(PLAN_PATH, plan.map((o) => JSON.stringify(o)).join("\n") + "\n");
  }

  execSync("node scripts/build-index.mjs", { cwd: ROOT, stdio: "inherit" });
  console.log(`Total promovidos manualmente a indexed (${today}): ${promotedSlugs.size}`);
  process.exit(0);
}

console.error("Uso: node scripts/manage_vault.mjs status [--as-of YYYY-MM-DD] | release --count N");
process.exit(1);
