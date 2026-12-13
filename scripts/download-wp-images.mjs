#!/usr/bin/env node
/**
 * scripts/download-wp-images.mjs
 * Descarga y optimiza con sharp (< 95 KB .webp 1200x675) las imágenes destacadas válidas
 * de los artículos supervivientes de WordPress (content/wp/*.json).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WP_DIR = path.join(ROOT, "content", "wp");
const OUT_DIR = path.join(ROOT, "public", "img", "wp");
const MAX_BYTES = 95 * 1000;
fs.mkdirSync(OUT_DIR, { recursive: true });

const files = fs.readdirSync(WP_DIR).filter((f) => f.endsWith(".json"));
let ok = 0, skipped = 0, failed = 0;

async function compress(buf) {
  for (const q of [72, 64, 56, 48, 40]) {
    const out = await sharp(buf).resize(1200, 675, { fit: "cover", position: "attention" }).webp({ quality: q, effort: 5 }).toBuffer();
    if (out.length < MAX_BYTES) return out;
  }
  return sharp(buf).resize(960, 540, { fit: "cover" }).webp({ quality: 38 }).toBuffer();
}

const queue = files.slice();
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const f = queue.shift();
      const abs = path.join(WP_DIR, f);
      const doc = JSON.parse(fs.readFileSync(abs, "utf8"));
      if (!doc.wpThumbUrl) { skipped++; continue; }
      const dest = path.join(OUT_DIR, `${doc.slug}.webp`);
      if (fs.existsSync(dest) && fs.statSync(dest).size < MAX_BYTES) {
        doc.image = { src: `/img/wp/${doc.slug}.webp`, alt: doc.title, width: 1200, height: 675 };
        fs.writeFileSync(abs, JSON.stringify(doc, null, 2));
        ok++;
        continue;
      }
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 8000);
        const res = await fetch(doc.wpThumbUrl, { signal: ctrl.signal, headers: { "user-agent": "Mozilla/5.0 ConstruyeFacilMigrator/1.0" } });
        clearTimeout(t);
        if (!res.ok) { failed++; continue; }
        const ct = res.headers.get("content-type") || "";
        if (!ct.startsWith("image/")) { failed++; continue; }
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 3000) { failed++; continue; }
        const out = await compress(buf);
        fs.writeFileSync(dest, out);
        const meta = await sharp(out).metadata();
        doc.image = { src: `/img/wp/${doc.slug}.webp`, alt: doc.title, width: meta.width || 1200, height: meta.height || 675 };
        fs.writeFileSync(abs, JSON.stringify(doc, null, 2));
        ok++;
      } catch {
        failed++;
      }
    }
  })
);
console.log({ total: files.length, optimized: ok, skipped, failed });
