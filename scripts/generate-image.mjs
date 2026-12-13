#!/usr/bin/env node
/**
 * scripts/generate-image.mjs
 * Pipeline de imágenes con TOPE ESTRICTO: exactamente 20 imágenes en artículos transaccionales.
 * - Solo procesa ítems con requiresImage === true en data/seo-plan.json
 * - Llama a la Edge Function construyefacil-images (gpt-image-2.5-flare · quality: low · webp)
 * - Bloqueo duro local y en servidor (MAX_TOTAL_IMAGES = 20)
 * - Compresión sharp a 1200x675 .webp < 95 KB + control anti-similitud en data/used-image-prompts.json
 * Uso: node scripts/generate-image.mjs --slug <slug> | --all
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAX_TOTAL_IMAGES = 20;
const MAX_BYTES = 95 * 1000;
const ENDPOINT = "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/construyefacil-images";
const OUT_DIR = path.join(ROOT, "public", "img", "articulos");
const LOG = path.join(ROOT, "data", "used-image-prompts.json");
const PLAN = path.join(ROOT, "data", "seo-plan.json");

const envPath = path.join(ROOT, ".env.local");
const env = Object.fromEntries(
  (fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);
const TOKEN = process.env.CF_IMG_TOKEN || env.CF_IMG_TOKEN;
if (!TOKEN) throw new Error("Falta CF_IMG_TOKEN en .env.local");

const log = fs.existsSync(LOG)
  ? JSON.parse(fs.readFileSync(LOG, "utf8"))
  : { max: MAX_TOTAL_IMAGES, apiCalls: 0, images: [] };
const saveLog = () => fs.writeFileSync(LOG, JSON.stringify(log, null, 2));

const plan = fs
  .readFileSync(PLAN, "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l));

const SETTINGS = [
  "a bright solid-wood carpentry workshop with pegboard tools in soft bokeh",
  "a modern residential renovation room with exposed brick and freshly framed drywall",
  "a clean concrete garage workbench with metal organizer drawers",
  "an outdoor timber deck construction project in morning daylight",
  "a sunny patio terrace being renovated with porcelain tiles",
  "a steel fabrication bench in a tidy metalworking workshop",
  "a kitchen remodeling jobsite with unfinished oak cabinet frames",
  "a basement workshop with galvanized shelving and clamped lumber",
  "a newly built house interior with exposed ceiling joists and subfloor",
  "a residential backyard framing a wooden pergola on concrete footings",
  "a clean tiled bathroom renovation with level spacers and mortar bucket",
  "a sunlit balcony overlooking suburban rooftops during window installation",
  "a tidy utility room with painted drywall and electrical conduit",
  "a covered outdoor porch with sawhorses and stacked pine boards",
  "a bright loft studio renovation with sanded hardwood floor",
  "a stone courtyard entrance during front door hardware installation",
  "a well-organized tool van tailgate parked at a residential driveway",
  "a concrete masonry wall jobsite with chalk lines and safety helmet",
  "a clean paint-prep living room with drop cloths and masked baseboards",
  "a custom furniture studio with walnut slabs and bar clamps",
];

const SETTINGS_ES = [
  "en un taller de carpintería luminoso",
  "en una reforma residencial con muro de ladrillo y drywall",
  "sobre un banco metálico de garaje ordenado",
  "en la construcción de una terraza de madera exterior",
  "en la remodelación de un patio con porcelanato",
  "en un taller de herrería sobre mesa de acero",
  "en la instalación de muebles de cocina de madera",
  "en un taller doméstico organizado",
  "en una vivienda en obra con estructura de madera",
  "en la construcción de una pérgola exterior",
  "en la reforma de un baño con revestimiento cerámico",
  "en un balcón durante instalación de carpintería",
  "en un cuarto técnico con canalización limpia",
  "en un porche cubierto con caballetes y listones",
  "en una reforma interior con suelo de madera lijada",
  "en la entrada de piedra durante montaje de puerta",
  "junto a una furgoneta de instalador equipada",
  "en un muro de hormigón con trazado de obra",
  "en un salón preparado para pintar con suelos protegidos",
  "en un taller de ebanistería con tableros de nogal",
];

const LIGHT = [
  "crisp natural morning window light",
  "warm late-afternoon directional sunlight",
  "bright even overcast daylight",
  "clean overhead workshop daylight LEDs mixed with window light",
  "soft natural side lighting highlighting metal and wood textures",
];

const ANGLE = [
  "three-quarter eye-level editorial angle with shallow depth of field",
  "slightly elevated 35-degree workbench perspective",
  "close-up hero framing focusing on the tool body and working material",
  "wide environmental establishing shot of the workspace",
  "dynamic low angle along the workbench surface",
];

const hash = (s) => parseInt(crypto.createHash("md5").update(s).digest("hex").slice(0, 8), 16);

function buildPrompt(item) {
  const usedSigs = new Set(log.images.map((i) => i.signature));
  const usedSettings = new Set(log.images.map((i) => i.setting));
  let h = hash(item.slug);
  for (let k = 0; k < 500; k++, h++) {
    const idx = h % SETTINGS.length;
    const setting = SETTINGS[idx];
    if (usedSettings.has(setting) && usedSettings.size < SETTINGS.length) continue;
    const light = LIGHT[(h >>> 3) % LIGHT.length];
    const angle = ANGLE[(h >>> 5) % ANGLE.length];
    const signature = `${setting}|${light}|${angle}`;
    if (usedSigs.has(signature)) continue;
    const subject = item.imageSubject || `professional power tool for ${item.primaryKeyword}`;
    const prompt = `Photograph of ${subject}, in ${setting}, ${angle}, ${light}`;
    const alt = `${item.imageAltBase || item.title} ${SETTINGS_ES[idx]}`;
    return { prompt, setting, light, angle, subject, signature, alt };
  }
  throw new Error("No quedan combinaciones visuales únicas");
}

async function compress(buf) {
  for (const q of [72, 64, 56, 48, 42, 36]) {
    const out = await sharp(buf)
      .resize(1200, 675, { fit: "cover", position: "attention" })
      .webp({ quality: q, effort: 6 })
      .toBuffer();
    if (out.length < MAX_BYTES) return out;
  }
  return sharp(buf).resize(1000, 563, { fit: "cover" }).webp({ quality: 38 }).toBuffer();
}

async function generate(item) {
  const dest = path.join(OUT_DIR, `${item.slug}.webp`);
  if (fs.existsSync(dest) && fs.statSync(dest).size < MAX_BYTES) {
    console.log("✓ ya existe", item.slug);
    return;
  }
  const done = fs.existsSync(OUT_DIR) ? fs.readdirSync(OUT_DIR).filter((f) => f.endsWith(".webp")).length : 0;
  if (log.apiCalls >= MAX_TOTAL_IMAGES || done >= MAX_TOTAL_IMAGES) {
    throw new Error(`TOPE ALCANZADO: ${MAX_TOTAL_IMAGES} imágenes. Bloqueada cualquier llamada extra al API.`);
  }
  if (!item.requiresImage) throw new Error(`${item.slug} no tiene requiresImage: true`);

  const p = buildPrompt(item);
  const r = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", "x-cf-token": TOKEN },
    body: JSON.stringify({ slug: item.slug, prompt: p.prompt }),
  });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(`API: ${j.error || r.status}`);
  log.apiCalls++;

  const out = await compress(Buffer.from(j.b64, "base64"));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(dest, out);
  const meta = await sharp(out).metadata();
  log.images.push({
    slug: item.slug,
    ...p,
    model: j.model,
    quality: "low",
    bytes: out.length,
    w: meta.width || 1200,
    h: meta.height || 675,
    createdAt: new Date().toISOString(),
  });
  saveLog();
  console.log(`✓ ${item.slug} · ${(out.length / 1024).toFixed(1)} KB · ${log.apiCalls}/${MAX_TOTAL_IMAGES}`);
}

const arg = process.argv.indexOf("--slug");
const targets =
  arg > -1
    ? plan.filter((i) => i.slug === process.argv[arg + 1])
    : process.argv.includes("--all")
    ? plan.filter((i) => i.requiresImage)
    : [];

if (!targets.length) {
  console.log("Uso: node scripts/generate-image.mjs --slug <slug> | --all");
  process.exit(1);
}
if (plan.filter((i) => i.requiresImage).length > MAX_TOTAL_IMAGES) {
  throw new Error(`El plan marca más de ${MAX_TOTAL_IMAGES} requiresImage`);
}

let hadError = false;
for (const t of targets) {
  try {
    await generate(t);
  } catch (e) {
    hadError = true;
    console.error("✗", t.slug, e.message);
    if (/TOPE|billing|quota|unauthorized|model|cap_reached/i.test(e.message)) {
      process.exit(2);
    }
  }
}
process.exit(hadError ? 1 : 0);
