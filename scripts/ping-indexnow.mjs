#!/usr/bin/env node
/**
 * scripts/ping-indexnow.mjs
 * Envía todas las URLs activas (200 OK, excluyendo bóveda futura) al protocolo IndexNow
 * (Bing, Yandex, Naver, ecosistemas IA) y verifica que los 3 sitemaps XML estén vivos.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOST = "construyefacil.net";
const SITE_URL = `https://${HOST}`;
const KEY = "8f4c2e9a1b7d6035c4e8a92d1f703b6e";
const KEY_LOCATION = `${SITE_URL}/${KEY}.txt`;

const index = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "articles-index.json"), "utf8"));
const categories = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "categories.json"), "utf8"));
const today = new Date().toISOString().slice(0, 10);

const activeArticles = index.filter(
  (a) => a.seoStatus === "indexed" || (a.seoStatus === "vault" && a.releaseAt <= today)
);

const urlList = [
  `${SITE_URL}/`,
  `${SITE_URL}/herramientas/`,
  `${SITE_URL}/herramientas/selector-de-taladro-y-broca/`,
  `${SITE_URL}/herramientas/calculadora-materiales-construccion/`,
  `${SITE_URL}/sobre-nosotros/`,
  ...categories.map((c) => `${SITE_URL}/category/${c.slug}/`),
  ...activeArticles.map((a) => `${SITE_URL}${a.path}`),
];

// 1. Verificar clave IndexNow + sitemaps XML en producción
for (const checkUrl of [
  KEY_LOCATION,
  `${SITE_URL}/sitemap-index.xml`,
  `${SITE_URL}/sitemaps/pages.xml`,
  `${SITE_URL}/sitemaps/articles-1.xml`,
]) {
  const r = await fetch(checkUrl);
  console.log(`CHECK ${r.status} ${checkUrl}`);
  if (r.status !== 200) {
    console.error(`ERROR: ${checkUrl} respondió ${r.status}`);
    process.exit(1);
  }
}

// 2. Enviar lote IndexNow (máx. 10,000 URLs por petición)
const payload = {
  host: HOST,
  key: KEY,
  keyLocation: KEY_LOCATION,
  urlList,
};

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload),
});

const body = await res.text();
console.log(`IndexNow POST (${urlList.length} URLs): HTTP ${res.status} ${body || "OK"}`);
if (![200, 202].includes(res.status)) {
  process.exit(1);
}
