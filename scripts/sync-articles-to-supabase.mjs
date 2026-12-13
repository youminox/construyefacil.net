#!/usr/bin/env node
/**
 * scripts/sync-articles-to-supabase.mjs
 * Sincroniza el catálogo de artículos actualmente publicados (activos hoy, nunca bóveda futura)
 * con la tabla construyefacil_articles de Supabase para el chat IA.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(ROOT, ".env.local");
const env = Object.fromEntries(
  (fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);
const TOKEN = process.env.CF_IMG_TOKEN || env.CF_IMG_TOKEN;
if (!TOKEN) throw new Error("Falta CF_IMG_TOKEN en .env.local");

const cats = Object.fromEntries(
  JSON.parse(fs.readFileSync(path.join(ROOT, "data", "categories.json"), "utf8")).map((c) => [c.slug, c.name])
);
const today = new Date().toISOString().slice(0, 10);
const index = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "articles-index.json"), "utf8")).filter(
  (a) => a.seoStatus === "indexed" || (a.seoStatus === "vault" && a.releaseAt <= today)
);

const rows = index.map((a) => ({
  slug: a.slug,
  title: a.title,
  category: a.category,
  category_name: cats[a.category] || a.category,
  excerpt: a.excerpt,
  featured_image: a.image?.src ? `https://construyefacil.net${a.image.src}` : null,
  read_time: `${a.readingMinutes} min`,
  search_text: [a.primaryKeyword, a.title, a.excerpt, a.slug.replace(/-/g, " ")].filter(Boolean).join(" "),
}));

const CHUNK = 400;
let totalUpserted = 0;
for (let i = 0; i < rows.length; i += CHUNK) {
  const slice = rows.slice(i, i + CHUNK);
  const r = await fetch("https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/construyefacil-sync", {
    method: "POST",
    headers: { "content-type": "application/json", "x-cf-token": TOKEN },
    body: JSON.stringify({ rows: slice, deactivateMissing: false }),
  });
  const text = await r.text();
  console.log(`chunk ${i / CHUNK + 1} (${slice.length}):`, r.status, text);
  if (!r.ok) process.exit(1);
  try { totalUpserted += JSON.parse(text).upserted || 0; } catch {}
}
console.log(`Total sincronizado en Supabase construyefacil_articles: ${totalUpserted}/${rows.length}`);
