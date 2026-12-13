#!/usr/bin/env node
/**
 * scripts/verify-wp-migration.mjs
 * Comprueba contra el servidor de producción (next start) que:
 * 1. Todas las 1,019 URLs históricas del XML + archivos heredados cumplen su destino exacto
 *    (200 OK en keep_and_boost, 301 de 1 solo salto -> 200 OK en change_url_301 / merge_301,
 *     410 Gone o 301 -> 200 OK en delete_prune, 0 errores 404 accidentales y 0 cadenas).
 * 2. /?p=<id> redirige con 301 o responde 410 según decisión.
 * 3. /ads.txt responde 200 OK con el Publisher ID verificado.
 * 4. /sitemap-index.xml y sub-sitemaps contienen SOLO URLs activas 200 OK (0 301, 0 410, 0 bóveda futura).
 * 5. Muestras de URLs en bóveda responden <meta name="robots" content="noindex, follow">.
 * Uso: node scripts/verify-wp-migration.mjs [--serve] [--base http://localhost:3124]
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 3124;
const argBase = process.argv.indexOf("--base");
const BASE = argBase > -1 ? process.argv[argBase + 1] : `http://localhost:${PORT}`;
const SERVE = process.argv.includes("--serve");

let server;
if (SERVE) {
  server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: ROOT,
    stdio: "ignore",
    detached: true,
  });
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`${BASE}/robots.txt`);
      if (r.ok) { ready = true; break; }
    } catch {
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  if (!ready) throw new Error("No respondió next start en puerto " + PORT);
}

const stop = () => {
  if (server) {
    try { process.kill(-server.pid); } catch {}
  }
};

try {
  const { urls } = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "wp-migrated-urls.json"), "utf8"));
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "articles-index.json"), "utf8"));
  const idMap = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "wp-id-map.json"), "utf8"));
  const pruned410 = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "pruned-410.json"), "utf8")));
  const redirects = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "redirects.json"), "utf8")).map((r) => r.source));

  async function checkUrl(u) {
    const r = await fetch(BASE + u.path, { redirect: "manual" });
    const res = { path: u.path, expect: u.expect, status: r.status, ok: false };
    if (u.expect === 200) {
      res.ok = r.status === 200;
      if (!res.ok) res.error = `esperado 200, recibido ${r.status}`;
      return res;
    }
    if (u.expect === 410) {
      res.ok = r.status === 410;
      if (!res.ok) res.error = `esperado 410, recibido ${r.status}`;
      return res;
    }
    if (u.expect === 301) {
      if (r.status !== 301) {
        res.error = `esperado 301, recibido ${r.status}`;
        return res;
      }
      const loc = new URL(r.headers.get("location"), BASE).pathname;
      res.location = loc;
      if (u.target && loc !== u.target) {
        res.error = `destino ${loc} ≠ esperado ${u.target}`;
        return res;
      }
      const r2 = await fetch(BASE + loc, { redirect: "manual" });
      res.finalStatus = r2.status;
      res.ok = r2.status === 200;
      if (!res.ok) res.error = r2.status >= 300 && r2.status < 400 ? "cadena de redirecciones" : `destino responde ${r2.status}`;
      return res;
    }
    res.error = `expect desconocido: ${u.expect}`;
    return res;
  }

  const results = [];
  const queue = urls.slice();
  await Promise.all(
    Array.from({ length: 16 }, async () => {
      while (queue.length) {
        const u = queue.shift();
        try {
          results.push(await checkUrl(u));
        } catch (e) {
          results.push({ path: u.path, expect: u.expect, ok: false, error: String(e.message) });
        }
      }
    })
  );

  // Check ?p=<id> sample (15 redirects + 15 410s)
  const idEntries = Object.entries(idMap);
  const sample301Ids = idEntries.filter(([, v]) => v.status === 301).slice(0, 15);
  const sample410Ids = idEntries.filter(([, v]) => v.status === 410).slice(0, 15);
  for (const [id, spec] of [...sample301Ids, ...sample410Ids]) {
    const r = await fetch(`${BASE}/?p=${id}`, { redirect: "manual" });
    if (spec.status === 410) {
      results.push({ path: `/?p=${id}`, expect: 410, status: r.status, ok: r.status === 410, error: r.status === 410 ? undefined : `esperado 410, recibido ${r.status}` });
    } else {
      const loc = r.status === 301 ? new URL(r.headers.get("location"), BASE).pathname : null;
      const ok = r.status === 301 && loc === spec.target;
      results.push({ path: `/?p=${id}`, expect: 301, status: r.status, location: loc, ok, error: ok ? undefined : `esperado 301 -> ${spec.target}, got ${r.status} -> ${loc}` });
    }
  }

  // Check /ads.txt
  const adsRes = await fetch(`${BASE}/ads.txt`);
  const adsText = (await adsRes.text()).trim();
  const adsOk = adsRes.status === 200 && adsText.includes("pub-1070738569472471");

  // Check Sitemaps (only active 200 OK URLs, 0 redirects, 0 pruned 410, 0 vault future)
  const today = new Date().toISOString().slice(0, 10);
  const activeSet = new Set(
    index
      .filter((a) => a.seoStatus === "indexed" || (a.seoStatus === "vault" && a.releaseAt <= today))
      .map((a) => a.path)
  );
  const vaultFutureSet = new Set(
    index
      .filter((a) => a.seoStatus === "vault" && a.releaseAt > today)
      .map((a) => a.path)
  );

  const idxXml = await (await fetch(`${BASE}/sitemap-index.xml`)).text();
  const childMaps = [...idxXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const inSitemaps = new Set();
  for (const cm of childMaps) {
    const x = await (await fetch(BASE + cm)).text();
    for (const m of x.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      inSitemaps.add(new URL(m[1]).pathname);
    }
  }
  const missingFromSitemap = [...activeSet].filter((p) => !inSitemaps.has(p));
  const vaultLeakedInSitemap = [...vaultFutureSet].filter((p) => inSitemaps.has(p));
  const badStatusInSitemap = [...inSitemaps].filter((p) => pruned410.has(p) || redirects.has(p));

  // Verify sample future vault URLs return noindex, follow
  let vaultNoindexChecked = 0;
  let vaultNoindexFailed = 0;
  for (const vp of [...vaultFutureSet].slice(0, 5)) {
    vaultNoindexChecked++;
    const r = await fetch(BASE + vp);
    const html = await r.text();
    if (r.status !== 200 || !/content="noindex,\s*follow"/i.test(html)) {
      vaultNoindexFailed++;
    }
  }

  const failed = results.filter((r) => !r.ok);
  const summary = {
    checkedAt: new Date().toISOString(),
    base: BASE,
    totalChecked: results.length,
    ok200: results.filter((r) => r.ok && r.status === 200).length,
    ok301: results.filter((r) => r.ok && r.status === 301).length,
    ok410: results.filter((r) => r.ok && r.status === 410).length,
    failed: failed.length,
    adsOk,
    sitemapUrls: inSitemaps.size,
    missingFromSitemap: missingFromSitemap.length,
    vaultLeakedInSitemap: vaultLeakedInSitemap.length,
    badStatusInSitemap: badStatusInSitemap.length,
    vaultNoindexChecked,
    vaultNoindexFailed,
  };

  fs.writeFileSync(
    path.join(ROOT, "data", "verify-report.json"),
    JSON.stringify({ summary, failed: failed.slice(0, 100), missingFromSitemap: missingFromSitemap.slice(0, 50), vaultLeakedInSitemap, badStatusInSitemap }, null, 2)
  );
  console.log("=== VERIFICACIÓN MIGRACIÓN WP + BÓVEDA ISR ===");
  console.log(summary);
  if (failed.length) console.log("Primeros fallos:", failed.slice(0, 15));
  if (missingFromSitemap.length) console.log("Faltan en sitemap:", missingFromSitemap.slice(0, 10));
  if (vaultLeakedInSitemap.length) console.log("Bóveda filtrada en sitemap:", vaultLeakedInSitemap.slice(0, 10));

  stop();
  const okAll =
    failed.length === 0 &&
    adsOk &&
    missingFromSitemap.length === 0 &&
    vaultLeakedInSitemap.length === 0 &&
    badStatusInSitemap.length === 0 &&
    vaultNoindexFailed === 0;
  process.exit(okAll ? 0 : 1);
} catch (err) {
  stop();
  console.error(err);
  process.exit(1);
}
