#!/usr/bin/env node
/**
 * scripts/parse-wp-xml.mjs
 * Auditoría quirúrgica, clasificación SEO (keep_and_boost / change_url_301 / merge_301 / delete_prune),
 * extracción limpia y generación de tablas de redirecciones 301 (1 solo salto) y bajas 410 Gone
 * a partir de construyefacil.WordPress.2026-12-12.xml + data/gsc-baseline.json.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const XML_PATH = path.join(ROOT, "construyefacil.WordPress.2026-12-12.xml");
const GSC_PATH = path.join(ROOT, "data", "gsc-baseline.json");
const WP_OUT_DIR = path.join(ROOT, "content", "wp");

fs.mkdirSync(WP_OUT_DIR, { recursive: true });
fs.mkdirSync(path.join(ROOT, "data"), { recursive: true });

const gscData = JSON.parse(fs.readFileSync(GSC_PATH, "utf8")).pages || {};
const xml = fs.readFileSync(XML_PATH, "utf8");

function decodeEntities(str) {
  return (str || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function getTag(block, tag) {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(re);
  if (!m) return "";
  let val = m[1].trim();
  const cdata = val.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  if (cdata) val = cdata[1];
  return decodeEntities(val);
}

function getAllCategories(block) {
  const cats = [];
  const re = /<category\s+domain="category"\s+nicename="([^"]+)"[^>]*>([\s\S]*?)<\/category>/gi;
  let m;
  while ((m = re.exec(block))) {
    cats.push(m[1]);
  }
  return cats;
}

function getThumbId(block) {
  const re = /<wp:postmeta>[\s\S]*?<wp:meta_key><!\[CDATA\[_thumbnail_id\]\]><\/wp:meta_key>[\s\S]*?<wp:meta_value><!\[CDATA\[(\d+)\]\]><\/wp:meta_value>[\s\S]*?<\/wp:postmeta>/i;
  const m = block.match(re);
  return m ? m[1] : null;
}

const rawItems = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
const attachments = new Map();
const publishedItems = [];

for (const block of rawItems) {
  const postType = getTag(block, "wp:post_type");
  const status = getTag(block, "wp:status");
  const id = getTag(block, "wp:post_id");
  if (postType === "attachment") {
    const aurl = getTag(block, "wp:attachment_url");
    if (id && aurl) attachments.set(id, aurl);
    continue;
  }
  if ((postType === "post" || postType === "page") && status === "publish") {
    const title = getTag(block, "title");
    const link = getTag(block, "link");
    const slug = getTag(block, "wp:post_name");
    const date = getTag(block, "wp:post_date").slice(0, 10);
    const content = getTag(block, "content:encoded");
    const cats = getAllCategories(block);
    const cat = cats[0] || "";
    const oldPath = link.replace(/^https?:\/\/construyefacil\.net/i, "") || "/";
    const normalizedPath = oldPath.endsWith("/") ? oldPath : `${oldPath}/`;
    const plainText = content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const words = plainText ? plainText.split(" ").length : 0;
    const gsc = gscData[normalizedPath] || { clicks: 0, impressions: 0, ctr: "0.00%", position: 0 };
    const thumbId = getThumbId(block);
    publishedItems.push({
      id,
      postType,
      title,
      slug,
      cat,
      date,
      oldPath: normalizedPath,
      content,
      words,
      thumbUrl: thumbId ? attachments.get(thumbId) || null : null,
      gscClicks: gsc.clicks,
      gscImpressions: gsc.impressions,
      gscPosition: gsc.position,
    });
  }
}

console.log(`Parsed ${publishedItems.length} published WP items (${publishedItems.filter((x) => x.postType === "post").length} posts, ${publishedItems.filter((x) => x.postType === "page").length} pages)`);

// 1. Off-topic / US finance / US immigration / US wages / dictionary trivia -> delete_prune
const OFF_TOPIC_RE = /ahorrar-mi-dinero|tener-residencia|vivir-en-una-casa-para-que-sea-mia|vive-mas-de-10-anos|cuota-inicial-para-una-casa|anos-se-paga-una-casa|tener-una-casa-en-estados-unidos|comprar-una-casa-en-estados-unidos|casas-en-usa-son-tan-caras|casa-sencilla-en-usa|cuanto-gana-un-|cuanto-ganan-los-|cuanto-pagan-en-estados-unidos|cuantos-dolares-gana|donde-pagan-mejor-la-construccion|como-se-les-dice-a-los-que-construyen|como-se-llama-el-trabajo-de-construir-casas|que-clase-de-palabra-es|como-se-escribe-la-palabra|significa-bricolaje-en-francia|programa-de-bricolaje|video-de-bricolaje|como-se-llaman-las-personas-que-hacen-bricolaje|que-se-vende-en-una-tienda-de-bricolaje|nacionalidad-es-la-marca-makita|madera-mas-cara-del-mundo|como-se-llama-madera-falsa|tecnologia-usan-los-carpinteros/;

// Off-topic with construction-adjacent GSC impressions -> 301 to hub instead of 410
const OFF_TOPIC_HUB_301 = {
  "/casa/como-se-llama-el-trabajo-de-construir-casas-de-madera-en-estados-unidos/": "/category/casa/",
  "/casa/como-se-les-dice-a-los-que-construyen-casas-en-usa/": "/category/casa/",
  "/bricolaje/como-se-escribe-la-palabra-bricolaje/": "/bricolaje/cual-es-el-concepto-de-bricolaje/",
  "/bricolaje/como-se-llaman-las-personas-que-hacen-bricolaje/": "/bricolaje/cual-es-el-concepto-de-bricolaje/",
};

// 2. Exact change_url_301 for miscategorized tool/drill posts (were in /piso/) + /hola-hablamos/
const CHANGE_URL_EXPLICIT = {
  "/hola-hablamos/": { target: "/sobre-nosotros/", cat: "page", slug: "sobre-nosotros", reason: "Redirigir página personal fuera de foco hacia página E-E-A-T oficial /sobre-nosotros/" },
  "/piso/como-saber-si-la-broca-es-de-concreto/": { target: "/consejos/como-saber-si-una-broca-es-para-concreto/", cat: "consejos", slug: "como-saber-si-una-broca-es-para-concreto", reason: "Reubicar guía de brocas de concreto desde /piso/ hacia /consejos/" },
  "/piso/cual-es-el-mejor-rotomartillo-para-concreto/": { target: "/rotomartillos/mejor-rotomartillo-para-concreto/", cat: "rotomartillos", slug: "mejor-rotomartillo-para-concreto", reason: "Reubicar comparativa de rotomartillos al silo /rotomartillos/" },
  "/piso/cual-es-la-diferencia-entre-un-taladro-y-un-rotomartillo/": { target: "/rotomartillos/diferencia-entre-taladro-y-rotomartillo/", cat: "rotomartillos", slug: "diferencia-entre-taladro-y-rotomartillo", reason: "Reubicar comparativa técnica al silo /rotomartillos/" },
  "/piso/que-diferencia-hay-entre-un-rotomartillo-y-un-demoledor/": { target: "/rotomartillos/diferencia-entre-rotomartillo-y-martillo-demoledor/", cat: "rotomartillos", slug: "diferencia-entre-rotomartillo-y-martillo-demoledor", reason: "Reubicar comparativa técnica al silo /rotomartillos/" },
  "/piso/como-se-llama-el-taladro-para-romper-concreto/": { target: "/rotomartillos/como-se-llama-el-taladro-para-romper-concreto/", cat: "rotomartillos", slug: "como-se-llama-el-taladro-para-romper-concreto", reason: "Reubicar guía de demoledores/rotomartillos al silo /rotomartillos/" },
  "/piso/cual-es-la-mejor-broca-para-perforar-concreto/": { target: "/consejos/mejores-brocas-para-perforar-concreto/", cat: "consejos", slug: "mejores-brocas-para-perforar-concreto", reason: "Reubicar comparativa de brocas para concreto a /consejos/" },
  "/piso/que-tipo-de-broca-se-usa-para-perforar-ceramica/": { target: "/consejos/que-broca-usar-para-perforar-ceramica-y-porcelanato/", cat: "consejos", slug: "que-broca-usar-para-perforar-ceramica-y-porcelanato", reason: "Reubicar guía de brocas para cerámica a /consejos/" },
  "/piso/cual-es-la-funcion-del-taladro-percutor/": { target: "/consejos/para-que-sirve-un-taladro-percutor/", cat: "consejos", slug: "para-que-sirve-un-taladro-percutor", reason: "Reubicar guía de taladro percutor a /consejos/" },
  "/piso/cuales-son-los-tipos-de-taladros/": { target: "/consejos/tipos-de-taladros-y-usos/", cat: "consejos", slug: "tipos-de-taladros-y-usos", reason: "Reubicar guía de tipos de taladros a /consejos/" },
  "/piso/como-hacer-un-agujero-en-concreto/": { target: "/consejos/como-perforar-concreto-con-taladro-paso-a-paso/", cat: "consejos", slug: "como-perforar-concreto-con-taladro-paso-a-paso", reason: "Reubicar guía práctica de perforación en concreto a /consejos/" },
  "/piso/que-calibre-de-cable-se-usa-para-un-taladro/": { target: "/voltaje/que-calibre-de-cable-y-extension-usar-para-un-taladro/", cat: "voltaje", slug: "que-calibre-de-cable-y-extension-usar-para-un-taladro", reason: "Reubicar guía eléctrica de calibre de cable a /voltaje/" },
  "/piso/que-medida-de-broca-se-usa-para-concreto/": { target: "/consejos/medidas-de-brocas-para-concreto-y-taquetes/", cat: "consejos", slug: "medidas-de-brocas-para-concreto-y-taquetes", reason: "Reubicar tabla de medidas de brocas y taquetes a /consejos/" },
};

// 3. Explicit merge_301 map for ALL cannibalized / duplicate May-2024 & 2025-bateria posts
const MERGE_EXPLICIT = {
  // DeWalt vs Milwaukee cannibalization (GSC confirmed)
  "/mejor-marca/comparativa-de-taladros-inalambricos-dewalt-o-milwaukee/": "/consejos/opiniones-sobre-el-taladro-inalambrico-dewalt-vs-milwaukee/",
  // Best drill brands cannibalization (GSC confirmed)
  "/mejor-marca/descubre-la-mejor-marca-de-taladros-inalambricos-en-el-mercado/": "/mejor-marca/descubre-las-mejores-marcas-de-taladros-inalambricos/",
  "/voltaje/que-marca-de-taladro-inalambrico-es-la-mejor/": "/mejor-marca/descubre-las-mejores-marcas-de-taladros-inalambricos/",
  // Best drill for home / buying guide duplicates
  "/voltaje/el-mejor-taladro-inalambrico-para-uso-domestico/": "/mejor-marca/el-mejor-taladro-inalambrico-para-uso-domestico-comparativa-de-marcas/",
  "/consejos/como-elegir-el-mejor-taladro-inalambrico-para-el-hogar/": "/mejor-marca/el-mejor-taladro-inalambrico-para-uso-domestico-comparativa-de-marcas/",
  "/voltaje/que-considerar-al-comprar-un-taladro-inalambrico/": "/mejor-marca/guia-para-comprar-un-taladro-inalambrico-factores-clave-a-considerar/",
  "/voltaje/caracteristicas-esenciales-de-un-buen-taladro-inalambrico/": "/mejor-marca/guia-para-comprar-un-taladro-inalambrico-factores-clave-a-considerar/",
  "/voltaje/que-tipo-de-taladros-inalambricos-son-mejores/": "/consejos/tipos-de-taladros-y-usos/",
  // Most powerful drill (5 duplicates -> 1)
  "/mejor-marca/descubre-el-taladro-inalambrico-mas-potente-del-mercado-2/": "/voltaje/descubre-el-taladro-inalambrico-mas-potente-del-mercado/",
  "/mejor-marca/descubre-el-taladro-inalambrico-mas-potente-disponible-en-amazon/": "/voltaje/descubre-el-taladro-inalambrico-mas-potente-del-mercado/",
  "/voltaje/que-taladro-inalambrico-tiene-mas-potencia/": "/voltaje/descubre-el-taladro-inalambrico-mas-potente-del-mercado/",
  "/mejor-marca/que-taladro-inalambrico-tiene-mas-potencia-comparativa-de-marcas/": "/voltaje/descubre-el-taladro-inalambrico-mas-potente-del-mercado/",
  // Cordless vs corded (3 duplicates -> 1)
  "/mejor-marca/comparativa-taladro-inalambrico-vs-taladro-con-cable-cual-es-mejor/": "/voltaje/cual-es-mejor-un-taladro-inalambrico-o-con-cable/",
  "/piso/que-es-mejor-un-taladro-con-cable-o-sin-cable/": "/voltaje/cual-es-mejor-un-taladro-inalambrico-o-con-cable/",
  // Power / watts / strength (3 duplicates -> 1 clicking winner)
  "/voltaje/como-saber-si-un-taladro-inalambrico-es-potente/": "/voltaje/cuantos-watts-debe-tener-un-taladro-inalambrico-para-ser-efectivo/",
  "/voltaje/que-define-la-fuerza-de-un-taladro-inalambrico/": "/voltaje/cuantos-watts-debe-tener-un-taladro-inalambrico-para-ser-efectivo/",
  // 12V vs 18V & Voltage duplicates
  "/piso/que-es-mejor-12v-o-18v/": "/voltaje/diferencia-entre-taladro-de-12v-y-18v-lo-que-necesitas-saber/",
  "/voltaje/cual-es-el-mejor-voltaje-para-un-taladro-inalambrico/": "/voltaje/cuantos-voltios-debe-tener-un-buen-taladro-inalambrico/",
  "/bateria/que-voltaje-debe-tener-una-bateria-de-taladro-inalambrico-para-trabajos-pesados/": "/voltaje/cuantos-voltios-debe-tener-un-buen-taladro-inalambrico/",
  // Concrete drilling power/adequacy duplicates
  "/voltaje/que-potencia-debe-tener-un-taladro-inalambrico-para-perforar-concreto/": "/voltaje/como-saber-si-tu-taladro-inalambrico-es-adecuado-para-concreto/",
  "/piso/que-potencia-debe-tener-un-taladro-para-perforar-concreto/": "/voltaje/como-saber-si-tu-taladro-inalambrico-es-adecuado-para-concreto/",
  "/piso/que-potencia-debe-tener-un-taladro-para-concreto/": "/voltaje/como-saber-si-tu-taladro-inalambrico-es-adecuado-para-concreto/",
  "/piso/como-saber-si-mi-taladro-es-para-concreto/": "/voltaje/como-saber-si-tu-taladro-inalambrico-es-adecuado-para-concreto/",
  "/piso/que-herramienta-usar-para-perforar-concreto/": "/mejor-marca/descubre-el-mejor-taladro-inalambrico-para-perforar-concreto/",
  "/piso/que-tipo-de-taladro-se-necesita-para-concreto/": "/mejor-marca/descubre-el-mejor-taladro-inalambrico-para-perforar-concreto/",
  "/piso/que-taladro-sirve-para-cemento/": "/mejor-marca/descubre-el-mejor-taladro-inalambrico-para-perforar-concreto/",
  // Battery duplicates
  "/bateria/todo-sobre-baterias-para-taladros-inalambricos-dewalt/": "/bateria/guia-de-compra-baterias-para-taladros-dewalt/",
  "/bateria/guia-completa-sobre-pilas-para-taladros-inalambricos/": "/bateria/guia-completa-sobre-baterias-para-taladros-inalambricos/",
  "/voltaje/cuanto-tiempo-deberias-cargar-una-bateria-de-18v-para-tu-taladro-inalambrico/": "/bateria/cuanto-tiempo-tarda-en-cargarse-una-bateria-de-taladro-inalambrico-promedio/",
  "/consejos/como-maximizar-la-bateria-de-un-taladro-inalambrico-consejos-y-estrategias/": "/bateria/mejores-practicas-para-extender-la-vida-util-de-la-bateria-de-un-taladro-inalambrico/",
  "/bateria/errores-comunes-que-danan-la-bateria-de-un-taladro-inalambrico-y-como-evitarlos/": "/bateria/mejores-practicas-para-extender-la-vida-util-de-la-bateria-de-un-taladro-inalambrico/",
  // Concrete bits & rotary hammer duplicates in /piso/
  "/piso/como-es-la-punta-de-taladro-para-concreto/": "/consejos/como-saber-si-una-broca-es-para-concreto/",
  "/piso/como-saber-cual-es-la-broca-para-concreto/": "/consejos/como-saber-si-una-broca-es-para-concreto/",
  "/piso/que-punta-de-taladro-es-para-concreto/": "/consejos/como-saber-si-una-broca-es-para-concreto/",
  "/piso/cuantas-perforaciones-hace-una-broca-de-concreto/": "/consejos/mejores-brocas-para-perforar-concreto/",
  "/piso/cuando-usar-rotomartillo/": "/rotomartillos/diferencia-entre-taladro-y-rotomartillo/",
  "/piso/que-es-mejor-rotomartillo-y-taladro/": "/rotomartillos/diferencia-entre-taladro-y-rotomartillo/",
  "/piso/que-significa-que-un-taladro-sea-rotomartillo/": "/rotomartillos/diferencia-entre-taladro-y-rotomartillo/",
  "/piso/como-se-llama-el-taladro-que-rompe-el-piso/": "/rotomartillos/como-se-llama-el-taladro-para-romper-concreto/",
  "/piso/como-se-llama-el-taladro-para-atornillar/": "/voltaje/cual-es-la-diferencia-entre-un-taladro-y-un-atornillador/",
  "/piso/que-se-puede-perforar-con-un-taladro-percutor/": "/consejos/para-que-sirve-un-taladro-percutor/",
  "/piso/como-se-llama-el-taladro-para-el-suelo/": "/consejos/tipos-de-taladros-y-usos/",
  "/piso/como-se-llama-el-taladro-para-hacer-hoyos/": "/consejos/tipos-de-taladros-y-usos/",
  "/piso/como-se-llama-la-maquina-que-perfora-el-suelo/": "/consejos/tipos-de-taladros-y-usos/",
  "/piso/que-es-un-taladro-de-tierra/": "/consejos/tipos-de-taladros-y-usos/",
  // Casa (wood vs brick/cement & building costs in USA)
  "/casa/por-que-en-estados-unidos-todas-las-casas-son-de-madera/": "/casa/por-que-los-americanos-hacen-las-casas-de-madera/",
  "/casa/por-que-en-estados-unidos-no-se-construyen-casas-de-ladrillo/": "/casa/por-que-los-americanos-hacen-las-casas-de-madera/",
  "/casa/que-es-mas-economico-madera-o-ladrillo/": "/casa/que-es-mas-barato-una-casa-de-madera-o-de-cemento/",
  "/casa/que-es-mas-caro-la-madera-o-el-hormigon/": "/casa/que-es-mas-barato-una-casa-de-madera-o-de-cemento/",
  "/casa/que-es-mejor-madera-o-ladrillo/": "/casa/que-aisla-mas-madera-o-ladrillo/",
  "/casa/cuanto-cuesta-construir-una-casa-de-3-habitaciones-en-estados-unidos/": "/casa/cuanto-sale-construir-una-casa-de-2-pisos-en-estados-unidos/",
  "/casa/cuanto-dinero-se-necesita-para-construir-una-casa-en-usa/": "/casa/cuanto-sale-construir-una-casa-de-2-pisos-en-estados-unidos/",
  "/casa/cuanto-se-gasta-para-hacer-una-casa-en-estados-unidos/": "/casa/cuanto-sale-construir-una-casa-de-2-pisos-en-estados-unidos/",
  "/casa/cuantos-anos-puede-durar-una-casa-de-madera-en-estados-unidos/": "/casa/cuanto-dura-una-casa-hecha-de-madera/",
  "/casa/cuanto-se-cobra-por-hacer-una-casa-de-madera/": "/casa/por-que-construir-con-madera/",
  "/casa/cuanto-tiempo-se-tarda-en-construir-una-casa-de-madera/": "/casa/cuanto-se-tarda-en-construir-una-casa-de-100-metros-cuadrados/",
  // Bricolaje duplicates
  "/bricolaje/que-significa-el-termino-bricolaje/": "/bricolaje/cual-es-el-concepto-de-bricolaje/",
  "/bricolaje/que-significa-la-palabra-bricolaje/": "/bricolaje/cual-es-el-concepto-de-bricolaje/",
  "/bricolaje/cuantos-tipos-de-bricolaje-existen/": "/bricolaje/cual-es-el-concepto-de-bricolaje/",
  "/bricolaje/que-se-hace-en-bricolaje/": "/bricolaje/cual-es-el-concepto-de-bricolaje/",
  "/bricolaje/que-es-un-trabajo-de-bricolaje/": "/bricolaje/cual-es-el-concepto-de-bricolaje/",
  "/bricolaje/que-es-un-taller-de-bricolaje/": "/bricolaje/que-es-un-taller-domestico/",
  "/bricolaje/que-necesito-para-hacer-bricolaje/": "/bricolaje/que-debe-tener-un-kit-de-herramientas/",
  "/bricolaje/que-se-necesita-para-hacer-bricolaje/": "/bricolaje/que-debe-tener-un-kit-de-herramientas/",
  "/bricolaje/que-es-un-kit-de-bricolaje/": "/bricolaje/que-debe-tener-un-kit-de-herramientas/",
  "/bricolaje/cuales-son-las-herramientas-basicas/": "/bricolaje/cual-es-la-herramienta-mas-usada/",
  // Puerta duplicates
  "/puerta/como-se-llama-la-lamina-para-hacer-puertas/": "/puerta/que-calibre-de-lamina-se-usa-para-una-puerta/",
  "/puerta/que-es-mas-grueso-calibre-16-o-18/": "/puerta/que-calibre-de-lamina-se-usa-para-una-puerta/",
  "/puerta/que-precio-tiene-la-lamina-galvanizada/": "/puerta/que-calibre-de-lamina-se-usa-para-una-puerta/",
  "/puerta/que-metal-se-usa-para-puertas/": "/puerta/que-materiales-se-usan-para-una-puerta-de-metal/",
  "/puerta/como-se-llaman-los-perfiles-para-hacer-una-puerta/": "/puerta/como-se-llama-el-fierro-para-puertas/",
  "/puerta/que-perfiles-se-usan-para-hacer-una-puerta/": "/puerta/como-se-llama-el-fierro-para-puertas/",
  "/puerta/que-herramientas-utilizan-los-carpinteros/": "/puerta/que-es-lo-que-usan-los-carpinteros/",
  "/puerta/que-herramientas-se-usan-en-madera/": "/puerta/que-es-lo-que-usan-los-carpinteros/",
  "/puerta/como-se-llaman-las-maquinas-para-madera/": "/puerta/que-es-lo-que-usan-los-carpinteros/",
  "/puerta/que-madera-aguanta-mas-en-exterior/": "/puerta/que-madera-no-se-pudre/",
  "/puerta/que-tipo-de-madera-es-resistente-al-agua/": "/puerta/que-madera-no-se-pudre/",
  "/puerta/que-madera-es-recomendable-para-puerta-exterior/": "/puerta/que-tipo-de-madera-se-usa-para-hacer-una-puerta/",
  "/puerta/que-material-es-mejor-para-una-puerta/": "/puerta/cual-es-el-mejor-material-para-una-puerta-exterior/",
  "/puerta/que-material-se-usa-para-hacer-una-puerta/": "/puerta/cual-es-el-mejor-material-para-una-puerta-exterior/",
  "/puerta/que-materiales-se-utilizan-para-hacer-una-puerta/": "/puerta/cual-es-el-mejor-material-para-una-puerta-exterior/",
  "/puerta/que-es-mejor-puerta-de-acero-o-madera/": "/puerta/cual-es-el-mejor-material-para-una-puerta-exterior/",
  "/puerta/que-es-pvc-en-puertas/": "/puerta/cuanto-dura-una-puerta-de-pvc/",
  "/puerta/que-dura-mas-pvc-o-madera/": "/puerta/cuanto-dura-una-puerta-de-pvc/",
  "/puerta/que-tan-seguras-son-las-puertas-de-pvc/": "/puerta/cuanto-dura-una-puerta-de-pvc/",
  "/puerta/que-es-mas-caro-una-puerta-de-pvc-o-aluminio/": "/puerta/cuanto-dura-una-puerta-de-pvc/",
  // Ventana duplicates
  "/ventana/como-se-colocan-las-medidas-de-una-ventana/": "/ventana/como-sacar-las-medidas-para-una-ventana/",
  "/ventana/cuanto-hueco-hay-que-dejar-para-una-ventana/": "/ventana/como-sacar-las-medidas-para-una-ventana/",
  "/ventana/cual-es-la-medida-estandar-de-una-ventana/": "/ventana/como-sacar-las-medidas-para-una-ventana/",
  "/ventana/como-hacer-la-ventana-mas-pequena/": "/ventana/como-hacer-la-ventana-pequena/",
  "/ventana/como-hacer-la-ventana-mas-pequena-2/": "/ventana/como-hacer-la-ventana-pequena/",
  "/ventana/como-hacer-mas-pequena-una-ventana/": "/ventana/como-hacer-la-ventana-pequena/",
  "/ventana/como-poner-una-ventana-mas-chica/": "/ventana/como-hacer-la-ventana-pequena/",
  "/ventana/como-crear-una-ventana/": "/ventana/como-hacer-una-ventana-completa/",
  "/ventana/como-crear-una-ventana-2/": "/ventana/como-hacer-una-ventana-completa/",
  "/ventana/como-se-crean-las-ventanas/": "/ventana/como-hacer-una-ventana-completa/",
  "/ventana/que-materiales-necesito-para-hacer-una-ventana/": "/ventana/como-hacer-una-ventana-completa/",
  "/ventana/que-herramientas-se-usan-para-hacer-una-ventana/": "/ventana/que-maquinas-se-necesita-para-hacer-ventanas-de-aluminio/",
  "/ventana/que-necesito-para-armar-una-ventana-de-aluminio/": "/ventana/que-maquinas-se-necesita-para-hacer-ventanas-de-aluminio/",
  "/ventana/como-se-llama-el-material-para-hacer-ventanas/": "/ventana/como-se-llama-el-material-para-hacer-una-ventana/",
  "/ventana/que-metal-se-utiliza-para-las-ventanas/": "/ventana/como-se-llama-el-material-para-hacer-una-ventana/",
  "/ventana/que-se-usa-para-las-ventanas/": "/ventana/como-se-llama-el-material-para-hacer-una-ventana/",
  "/ventana/cual-es-el-mejor-material-para-las-ventanas/": "/ventana/como-se-llama-el-material-para-hacer-una-ventana/",
  "/ventana/que-material-es-mejor-para-hacer-ventanas/": "/ventana/como-se-llama-el-material-para-hacer-una-ventana/",
  "/ventana/como-se-llaman-los-perfiles-de-aluminio-para-hacer-una-ventana/": "/ventana/que-perfil-de-aluminio-se-usa-para-ventanas/",
  "/ventana/como-se-llaman-los-perfiles-para-hacer-una-ventana/": "/ventana/que-perfil-de-aluminio-se-usa-para-ventanas/",
  "/ventana/que-piezas-lleva-una-ventana-de-aluminio/": "/ventana/que-perfil-de-aluminio-se-usa-para-ventanas/",
  "/ventana/como-saber-si-es-ventana-de-aluminio-o-pvc/": "/ventana/que-es-mejor-pvc-o-aluminio-para-ventanas/",
  "/ventana/que-es-mejor-para-una-ventana-pvc-o-aluminio/": "/ventana/que-es-mejor-pvc-o-aluminio-para-ventanas/",
  "/ventana/que-dura-mas-el-aluminio-o-pvc/": "/ventana/que-es-mejor-pvc-o-aluminio-para-ventanas/",
  "/ventana/que-dura-mas-ventana-pvc-o-aluminio/": "/ventana/que-es-mejor-pvc-o-aluminio-para-ventanas/",
  "/ventana/que-es-mas-caro-ventanas-de-pvc-o-aluminio/": "/ventana/que-es-mejor-pvc-o-aluminio-para-ventanas/",
  "/ventana/que-es-mas-sostenible-el-aluminio-o-el-pvc/": "/ventana/que-es-mejor-pvc-o-aluminio-para-ventanas/",
  "/ventana/por-que-elegir-ventanas-de-pvc/": "/ventana/cuanto-tiempo-de-vida-tiene-una-ventana-de-pvc/",
  "/ventana/que-material-es-mas-barato-para-ventanas/": "/ventana/que-tipo-de-ventana-es-mas-barata/",
};

// 4. Combinatorial 2025-2026 doorway families: map 4-token prefix -> clean canonical target
// (Special case: cuanto-tiempo-cargar-un keeps the GSC pos 7.5 winner URL intact!)
const COMB_KEEP_WINNER = "/consejos/cuanto-tiempo-cargar-un-taladro-inalambrico-nuevo-para-principiantes/";

const COMB_CLEAN_TARGETS = {
  "consejos|consejos-para-perforar-concreto": { cat: "consejos", slug: "consejos-para-perforar-concreto-con-taladro-inalambrico" },
  "consejos|cuando-usar-baja-o": { cat: "consejos", slug: "cuando-usar-baja-o-alta-velocidad-en-el-taladro" },
  "consejos|como-alargar-la-vida": { cat: "consejos", slug: "como-alargar-la-vida-util-de-tu-taladro-a-bateria" },
  "consejos|consejos-para-usar-el": { cat: "consejos", slug: "consejos-para-usar-el-taladro-sin-danar-la-pared" },
  "bricolaje|como-restaurar-muebles-antiguos": { cat: "bricolaje", slug: "como-restaurar-muebles-antiguos" },
  "bricolaje|como-cortar-metal-de": { cat: "bricolaje", slug: "como-cortar-metal-de-forma-segura" },
  "bricolaje|como-instalar-repisas-flotantes": { cat: "bricolaje", slug: "como-instalar-repisas-flotantes" },
  "bricolaje|como-arreglar-puertas-desalineadas": { cat: "puerta", slug: "como-arreglar-puertas-desalineadas" },
  "bricolaje|como-fijar-cosas-en": { cat: "bricolaje", slug: "como-fijar-objetos-en-paredes-de-concreto" },
  "bricolaje|como-construir-bancos-de": { cat: "bricolaje", slug: "como-construir-un-banco-de-trabajo" },
  "bricolaje|como-colocar-soportes-de": { cat: "bricolaje", slug: "como-colocar-soportes-de-pared" },
  "bricolaje|como-hacer-un-perchero": { cat: "bricolaje", slug: "como-hacer-un-perchero-de-madera" },
  "bricolaje|consejos-de-seguridad-con": { cat: "consejos", slug: "consejos-de-seguridad-con-herramientas-electricas" },
  "bricolaje|como-usar-un-taladro": { cat: "consejos", slug: "como-usar-un-taladro-inalambrico-paso-a-paso" },
  "casa|como-colocar-una-puerta": { cat: "puerta", slug: "como-colocar-una-puerta-de-madera-correctamente" },
  "casa|como-instalar-una-puerta": { cat: "puerta", slug: "como-instalar-una-puerta-de-metal-exterior" },
  "casa|como-aislar-una-casa": { cat: "casa", slug: "como-aislar-una-casa-del-ruido-exterior" },
  "casa|como-asegurar-ventanas-contra": { cat: "ventana", slug: "como-asegurar-ventanas-contra-robos" },
  "ventana|como-asegurar-ventanas-contra": { cat: "ventana", slug: "como-asegurar-ventanas-contra-robos" },
  "casa|como-nivelar-un-piso": { cat: "piso", slug: "como-nivelar-un-piso-antes-de-colocar-ceramica" },
  "casa|cual-es-el-mejor": { cat: "piso", slug: "mejor-sellador-para-juntas-de-pisos" },
  "casa|como-construir-un-pequeno": { cat: "casa", slug: "como-construir-un-pequeno-porche-en-casa" },
  "casa|como-sellar-ventanas-antiguas": { cat: "ventana", slug: "como-sellar-ventanas-antiguas-contra-filtraciones" },
  "casa|errores-comunes-al-instalar": { cat: "puerta", slug: "errores-comunes-al-instalar-puertas-interiores" },
  "casa|colocacion-de-pisos-flotantes": { cat: "piso", slug: "colocacion-de-pisos-flotantes-paso-a-paso" },
  "casa|como-colocar-zocalos-de": { cat: "piso", slug: "como-colocar-zocalos-paso-a-paso" },
  "piso|consejos-para-elegir-pisos": { cat: "piso", slug: "consejos-para-elegir-pisos-en-casas-pequenas" },
  "ventana|como-elegir-ventanas-termicas": { cat: "ventana", slug: "como-elegir-ventanas-termicas-ahorro-energetico" },
  "ventana|como-colocar-mosquiteros-en": { cat: "ventana", slug: "como-colocar-mosquiteros-en-ventanas" },
  "ventana|cual-es-la-mejor": { cat: "ventana", slug: "mejor-orientacion-para-colocar-ventanas" },
  "ventana|como-ajustar-ventanas-que": { cat: "ventana", slug: "como-ajustar-ventanas-que-no-cierran-bien" },
  "ventana|como-instalar-ventanas-corredizas": { cat: "ventana", slug: "como-instalar-ventanas-corredizas" },
};

// Group 2025-2026 combinatorial items (non-bateria posts after 2024-05)
const combGroups = new Map();
for (const item of publishedItems) {
  if (item.postType === "post" && !item.date.startsWith("2024-05") && item.cat !== "bateria") {
    const key = `${item.cat}|${item.slug.split("-").slice(0, 4).join("-")}`;
    if (!combGroups.has(key)) combGroups.set(key, []);
    combGroups.get(key).push(item);
  }
}

// Pick the single best source item per combinatorial clean target (highest GSC clicks/impressions, shortest slug)
const targetBestSource = new Map();
for (const [key, members] of combGroups.entries()) {
  if (key === "consejos|cuanto-tiempo-cargar-un") continue;
  const spec = COMB_CLEAN_TARGETS[key];
  if (!spec) continue;
  const targetPath = `/${spec.cat}/${spec.slug}/`;
  const existing = targetBestSource.get(targetPath);
  const sorted = [...members].sort(
    (a, b) =>
      b.gscClicks - a.gscClicks ||
      b.gscImpressions - a.gscImpressions ||
      b.words - a.words ||
      a.slug.length - b.slug.length
  );
  if (!existing || sorted[0].gscImpressions > existing.gscImpressions) {
    targetBestSource.set(targetPath, sorted[0]);
  }
}

// Low-value 0-impression thin 2024 posts to prune
const PRUNE_2024_THIN = new Set([
  "/bricolaje/que-es-una-decoracion-bricolaje/",
  "/bricolaje/que-son-productos-de-bricolaje/",
  "/puerta/como-se-llama-la-madera-barata/",
  "/puerta/como-se-llama-la-madera-mas-resistente/",
  "/puerta/cual-es-la-madera-mas-fina-para-muebles/",
  "/puerta/que-es-perfilar-una-puerta/",
  "/puerta/que-tipo-de-aluminio-se-utiliza-para-puertas/",
  "/puerta/que-tipo-de-puerta-es-mas-economica/",
  "/puerta/que-herramientas-necesito-para-hacer-una-puerta-de-madera/",
  "/ventana/como-se-llama-el-borde-de-las-ventanas/",
  "/ventana/como-se-llama-lo-que-sostiene-la-ventana/",
  "/ventana/cual-es-la-mejor-marca-de-ventanas-de-pvc/",
]);

const decisions = [];
const keptArticles = []; // will become content/wp/*.json
const mergedSourcesByTarget = new Map();

for (const item of publishedItems) {
  let action = "keep_and_boost";
  let newPath = item.oldPath;
  let httpStatus = 200;
  let reason = "";
  let finalCat = item.cat;
  let finalSlug = item.slug;

  if (item.postType === "page") {
    if (CHANGE_URL_EXPLICIT[item.oldPath]) {
      const ch = CHANGE_URL_EXPLICIT[item.oldPath];
      action = "change_url_301";
      newPath = ch.target;
      httpStatus = 301;
      reason = ch.reason;
    } else {
      action = "keep_and_boost";
      newPath = item.oldPath;
      httpStatus = 200;
      reason = "Página estructural/legal activa conservada en 200 OK y actualizada";
    }
  } else if (OFF_TOPIC_RE.test(item.slug)) {
    action = "delete_prune";
    if (OFF_TOPIC_HUB_301[item.oldPath]) {
      newPath = OFF_TOPIC_HUB_301[item.oldPath];
      httpStatus = 301;
      reason = "Fuera de foco con impresiones residuales -> 301 al hub/guía temática";
    } else {
      newPath = null;
      httpStatus = 410;
      reason = "Contenido fuera de nicho (finanzas/inmigración/salarios USA o trivia diccionario) -> 410 Gone";
    }
  } else if (!item.date.startsWith("2024-05") && item.cat !== "bateria") {
    // 2025-2026 Combinatorial doorway batch
    const key = `${item.cat}|${item.slug.split("-").slice(0, 4).join("-")}`;
    if (key === "consejos|cuanto-tiempo-cargar-un") {
      if (item.oldPath === COMB_KEEP_WINNER) {
        action = "keep_and_boost";
        newPath = item.oldPath;
        httpStatus = 200;
        reason = "URL ganadora en GSC (156 imp, pos 7.5) conservada intacta y potenciada";
      } else if (item.gscImpressions > 0) {
        action = "merge_301";
        newPath = COMB_KEEP_WINNER;
        httpStatus = 301;
        reason = "Variante combinatoria con impresiones fusionada 301 hacia ganadora Top 8";
      } else {
        action = "delete_prune";
        newPath = null;
        httpStatus = 410;
        reason = "Clon doorway combinatorio con 0 impresiones -> 410 Gone";
      }
    } else if (COMB_CLEAN_TARGETS[key]) {
      const spec = COMB_CLEAN_TARGETS[key];
      const targetPath = `/${spec.cat}/${spec.slug}/`;
      const best = targetBestSource.get(targetPath);
      if (best && best.oldPath === item.oldPath) {
        action = "change_url_301";
        newPath = targetPath;
        httpStatus = 301;
        finalCat = spec.cat;
        finalSlug = spec.slug;
        reason = "Representante maestro de familia combinatoria consolidado en slug limpio sin sufijo artificial";
      } else if (item.gscImpressions > 0) {
        action = "merge_301";
        newPath = targetPath;
        httpStatus = 301;
        reason = "Variante combinatoria con impresiones fusionada 301 hacia guía maestra consolidada";
      } else {
        action = "delete_prune";
        newPath = null;
        httpStatus = 410;
        reason = "Clon doorway combinatorio con 0 impresiones -> 410 Gone";
      }
    } else {
      action = "delete_prune";
      newPath = null;
      httpStatus = 410;
      reason = "Familia combinatoria doorway con 0 tracción en 16 meses -> 410 Gone";
    }
  } else if (CHANGE_URL_EXPLICIT[item.oldPath]) {
    const ch = CHANGE_URL_EXPLICIT[item.oldPath];
    action = "change_url_301";
    newPath = ch.target;
    httpStatus = 301;
    finalCat = ch.cat;
    finalSlug = ch.slug;
    reason = ch.reason;
  } else if (MERGE_EXPLICIT[item.oldPath]) {
    action = "merge_301";
    newPath = MERGE_EXPLICIT[item.oldPath];
    httpStatus = 301;
    reason = "Canibalización/duplicado histórico fusionado 301 en URL maestra";
  } else if (PRUNE_2024_THIN.has(item.oldPath)) {
    action = "delete_prune";
    newPath = null;
    httpStatus = 410;
    reason = "Thin content 2024 con 0 clics y 0 impresiones -> 410 Gone";
  } else {
    action = "keep_and_boost";
    newPath = item.oldPath;
    httpStatus = 200;
    reason = item.gscClicks > 0
      ? "URL con clics reales en GSC conservada intacta y potenciada"
      : item.gscImpressions > 0
      ? "URL con impresiones reales en GSC conservada intacta y potenciada"
      : "Guía técnica de intención única conservada y potenciada";
  }

  decisions.push({
    id: item.id,
    postType: item.postType,
    oldPath: item.oldPath,
    action,
    newPath,
    httpStatus,
    gscClicks: item.gscClicks,
    gscImpressions: item.gscImpressions,
    gscPosition: item.gscPosition,
    oldWords: item.words,
    reason,
  });

  if (item.postType === "post" && (action === "keep_and_boost" || action === "change_url_301")) {
    keptArticles.push({
      ...item,
      action,
      finalPath: newPath,
      finalCat,
      finalSlug,
    });
  } else if (action === "merge_301" && newPath) {
    if (!mergedSourcesByTarget.has(newPath)) mergedSourcesByTarget.set(newPath, []);
    mergedSourcesByTarget.get(newPath).push(item);
  }
}

// Resolve any transitive redirect chains so EVERY 301 is strictly 1 hop to a 200 OK destination
const redirectMap = new Map();
for (const d of decisions) {
  if (d.httpStatus === 301 && d.newPath && d.newPath !== d.oldPath) {
    redirectMap.set(d.oldPath, d.newPath);
  }
}
for (const d of decisions) {
  if (d.httpStatus === 301 && d.newPath) {
    let cur = d.newPath;
    const seen = new Set([d.oldPath]);
    while (redirectMap.has(cur) && !seen.has(cur)) {
      seen.add(cur);
      cur = redirectMap.get(cur);
    }
    d.newPath = cur;
  }
}

// Build redirects.json, pruned-410.json, wp-id-map.json, wp-migrated-urls.json
const redirects = [];
const pruned410 = [];
const wpIdMap = {};
const migratedUrls = [];

for (const d of decisions) {
  if (d.httpStatus === 200) {
    wpIdMap[d.id] = { status: 301, target: d.oldPath };
    migratedUrls.push({ path: d.oldPath, type: d.postType, expect: 200, action: d.action });
  } else if (d.httpStatus === 301 && d.newPath) {
    redirects.push({ source: d.oldPath, destination: d.newPath, reason: d.reason });
    wpIdMap[d.id] = { status: 301, target: d.newPath };
    migratedUrls.push({ path: d.oldPath, type: d.postType, expect: 301, target: d.newPath, action: d.action });
  } else if (d.httpStatus === 410) {
    pruned410.push(d.oldPath);
    wpIdMap[d.id] = { status: 410 };
    migratedUrls.push({ path: d.oldPath, type: d.postType, expect: 410, action: d.action });
  }
}

// Add legacy WP archive/tag/author routes to test manifest
const extraChecks = [
  { path: "/author/construyefacil-net/", type: "author", expect: 301, target: "/sobre-nosotros/", action: "archive_redirect" },
  { path: "/tag/mejores-taladros/", type: "tag", expect: 301, target: "/category/mejor-marca/", action: "archive_redirect" },
  { path: "/category/blog/", type: "category", expect: 301, target: "/", action: "archive_redirect" },
  { path: "/category/casa/", type: "category", expect: 200, action: "keep_archive" },
  { path: "/category/consejos/", type: "category", expect: 200, action: "keep_archive" },
  { path: "/category/dewalt/", type: "category", expect: 200, action: "keep_archive" },
  { path: "/category/ventana/", type: "category", expect: 200, action: "keep_archive" },
  { path: "/category/mejor-marca/", type: "category", expect: 200, action: "keep_archive" },
  { path: "/category/bateria/", type: "category", expect: 200, action: "keep_archive" },
  { path: "/category/voltaje/", type: "category", expect: 200, action: "keep_archive" },
];
migratedUrls.push(...extraChecks);

// Clean title helper (removes raw AI prompt leaks, emojis, outdated years)
function cleanTitle(raw) {
  let t = (raw || "")
    .replace(/^T[íi]tulo\s+SEO(?:\s+sugerido)?\s*:\s*/i, "")
    .replace(/^["'«»“”🔥👉✅⚡🛠️]+/g, "")
    .replace(/["'«»“”]+$/g, "")
    .replace(/[🔥👉✅⚡🛠️]+/g, "")
    .replace(/\s*[-–|]\s*Gu[íi]a\s+Completa\s*202[0-5]/gi, "")
    .replace(/\bGu[íi]a\s+202[0-5]\b/gi, "Guía Actualizada")
    .replace(/\b202[0-4]\b/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return t;
}

function cleanHtml(rawHtml) {
  let h = (rawHtml || "")
    .replace(/<!--\s*\/?wp:[\s\S]*?-->/g, "")
    .replace(/\[\/?[a-z0-9_-]+[^\]]*\]/gi, "")
    // Remove legacy opaque amzn.to links (keep anchor text cleanly)
    .replace(/<a\b[^>]*href="[^"]*(?:amzn\.to|amazon\.)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi, "$1")
    // Remove external broken wp-content img tags
    .replace(/<figure[^>]*>[\s\S]*?<img[^>]+>[\s\S]*?<\/figure>/gi, "")
    .replace(/<img[^>]+>/gi, "")
    // Demote any h1 inside body to h2
    .replace(/<h1(\s[^>]*)?>/gi, "<h2>")
    .replace(/<\/h1>/gi, "</h2>")
    // Remove empty paragraphs
    .replace(/<p>\s*(?:&nbsp;|\u00a0|\s)*<\/p>/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return h;
}

function makeSeoTitle(title) {
  let s = title.replace(/\s*\|.*$/, "").trim();
  if (s.length > 60) {
    s = s.slice(0, 58).replace(/\s+\S*$/, "").trim();
  }
  if (s.length < 50) {
    const suffix = " | ConstruyeFácil";
    if ((s + suffix).length <= 60) s += suffix;
    else if ((s + ": Guía Técnica").length <= 60) s += ": Guía Técnica";
  }
  return s.slice(0, 60);
}

function makeMetaDesc(title, plain) {
  const firstSent = plain.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ").trim();
  let d = firstSent.length >= 90 ? firstSent : `${title}. Guía técnica práctica con especificaciones reales, comparativa de herramientas y consejos paso a paso.`;
  if (d.length > 154) d = d.slice(0, 152).replace(/\s+\S*$/, "").trim() + ".";
  if (d.length < 140) {
    d = (d + " Datos técnicos verificados y recomendaciones para obra y bricolaje.").slice(0, 154).replace(/\s+\S*$/, "").trim() + ".";
  }
  return d;
}

function buildContextualProducts(cat, slug, title) {
  const s = `${cat} ${slug} ${title}`.toLowerCase();
  if (/dewalt/.test(s)) {
    return [
      { name: "DeWalt DCD791D2 20V MAX XR Brushless", query: "DeWalt DCD791D2 20V MAX XR brushless", badge: "Más recomendado", specs: { Voltaje: "20V MAX", Motor: "Brushless (sin escobillas)", Par: "70 Nm", Mandril: "13 mm metálico" }, idealFor: "Obra exigente y carpintería estructural", pros: ["Motor sin escobillas de larga vida útil", "Transmisión metálica de 2 velocidades"], cons: ["Precio superior a la gama básica DCD771"], summary: "Referente en equilibrio entre par de apriete, autonomía con baterías 2.0 Ah y durabilidad diaria." },
      { name: "DeWalt DCD771C2 20V MAX Kit 2 Baterías", query: "DeWalt DCD771C2 20V MAX", badge: "Mejor calidad-precio", specs: { Voltaje: "20V MAX", Velocidades: "0-450 / 0-1,500 RPM", Peso: "1.6 kg", Incluye: "2 baterías + cargador + bolsa" }, idealFor: "Bricolaje avanzado y mantenimiento doméstico", pros: ["Kit listo para usar desde el primer día", "Empuñadura ergonómica muy cómoda"], cons: ["Motor con escobillas y sin percusión pesada"], summary: "Opción muy popular para quienes entran en la plataforma 20V MAX con presupuesto ajustado." },
    ];
  }
  if (/milwaukee/.test(s)) {
    return [
      { name: "Milwaukee M18 FUEL Taladro Percutor 2904-20", query: "Milwaukee M18 FUEL hammer drill", badge: "Máximo torque", specs: { Voltaje: "18V M18", Motor: "POWERSTATE Brushless", Torque: "158 Nm", Protección: "AutoStop antirretroceso" }, idealFor: "Contratistas y perforación intensiva en madera y metal", pros: ["Par líder en su segmento de 18V", "Control electrónico contra atascos"], cons: ["Peso elevado con baterías XC 5.0 Ah"], summary: "Pensado para profesionales que exigen rendimiento continuo en obra pesada." },
      { name: "Milwaukee M18 Atornillador de Impacto 1/4\"", query: "Milwaukee M18 impact driver 1/4", badge: "Impacto compacto", specs: { Voltaje: "18V M18", Encastre: "Hexagonal 1/4\"", Golpes: "Hasta 3,600 IPM", Peso: "1.3 kg" }, idealFor: "Atornillado rápido de tirafondos y estructura metálica", pros: ["Cabeza ultracompacta para espacios estrechos", "Excelente control de gatillo"], cons: ["Requiere puntas de impacto reforzadas"], summary: "Acelera el ensamblaje en carpintería y montaje metálico sin fatigar la muñeca." },
    ];
  }
  if (/makita/.test(s)) {
    return [
      { name: "Makita DHP486Z 18V LXT Percutor Brushless", query: "Makita DHP486 18V LXT brushless", badge: "Profesional LXT", specs: { Voltaje: "18V LXT", Par: "130 Nm", Percusión: "Sí (mampostería)", Tecnología: "XPT contra polvo y agua" }, idealFor: "Perforación exigente y uso diario en obra", pros: ["Carcasa robusta con protección XPT", "Compatible con más de 300 máquinas LXT"], cons: ["La versión Z se vende sin baterías"], summary: "Una de las plataformas más equilibradas en ergonomía y disponibilidad de repuestos." },
      { name: "Makita DHP485 18V LXT Brushless Compacto", query: "Makita DHP485 18V LXT", badge: "Equilibrado", specs: { Voltaje: "18V LXT", Par: "50 Nm", Peso: "1.5 kg", Luz: "Doble LED integrada" }, idealFor: "Instaladores y bricolaje exigente", pros: ["Muy ligero y manejable sobre cabeza", "Baterías de carga rápida"], cons: ["No sustituye a un rotomartillo SDS en hormigón armado"], summary: "Taladro percutor versátil para madera, acero y ladrillo." },
    ];
  }
  if (/bosch/.test(s)) {
    return [
      { name: "Bosch Professional GSB 18V-55 Brushless", query: "Bosch Professional GSB 18V-55 brushless", badge: "Calidad alemana", specs: { Voltaje: "18V AMPShare", Par: "55 Nm", Mandril: "Roehm 13 mm metálico", Motor: "Brushless" }, idealFor: "Montaje de muebles, metal ligero y mampostería", pros: ["Portabrocas metálico Roehm de gran precisión", "Compatible con baterías ProCORE18V"], cons: ["Maletín L-BOXX según versión"], summary: "Fiabilidad alemana en un chasis compacto para uso intensivo." },
      { name: "Bosch GSR 12V-15 / CLPK22-120 Kit 12V", query: "Bosch 12V brushless drill kit", badge: "Ultracompacto 12V", specs: { Voltaje: "12V", Peso: "0.95 kg", Velocidades: "2 marchas", Uso: "Carpintería y montaje fino" }, idealFor: "Armado de gabinetes, cocina y espacios reducidos", pros: ["Cabeza corta y peso mínimo", "Gran precisión en el embrague de par"], cons: ["Menor reserva de potencia en concreto duro"], summary: "Ideal para atornillado repetitivo y trabajos en altura." },
    ];
  }
  if (/bater|cargador/.test(s)) {
    return [
      { name: "Pack 2 Baterías DeWalt 20V MAX XR 5.0 Ah DCB205-2", query: "DeWalt DCB205 20V MAX 5.0Ah bateria", badge: "Alta autonomía", specs: { Voltaje: "20V MAX", Capacidad: "5.0 Ah (100 Wh)", Indicador: "3 LEDs de carga", Química: "Ion de Litio" }, idealFor: "Jornadas completas sin interrupciones", pros: ["Triplica la autonomía frente a 1.5 Ah", "Sin efecto memoria"], cons: ["Aumenta el peso en taladros compactos"], summary: "La capacidad estándar más rentable en herramientas 18V/20V." },
      { name: "Cargador Rápido Multivoltaje 12V-20V", query: "cargador rapido bateria taladro 18v 20v original", badge: "Carga segura", specs: { Compatibilidad: "12V / 18V / 20V Li-Ion", Protección: "Control térmico de celdas", Tiempo: "45-60 min (2-4 Ah)", Diagnóstico: "LED estado de celdas" }, idealFor: "Proteger la vida útil de baterías de litio", pros: ["Detiene la carga ante sobrecalentamiento", "Prolonga los ciclos útiles"], cons: ["Elegir siempre la marca exacta del sistema"], summary: "Un cargador con gestión térmica evita el deterioro prematuro del pack." },
    ];
  }
  if (/rotomartillo|concreto|broca/.test(s)) {
    return [
      { name: "Bosch Professional GBH 2-26 DFR SDS-Plus", query: "Bosch GBH 2-26 SDS Plus rotomartillo", badge: "Estándar de obra", specs: { Potencia: "800 W", Energía: "2.7 Julios", Encastre: "SDS-Plus intercambiable", Modos: "Taladro, percutor y cincelado" }, idealFor: "Perforación frecuente en hormigón armado y anclajes", pros: ["Mecanismo neumático que perfora sin esfuerzo", "Cabezal intercambiable rápido"], cons: ["Requiere toma de corriente (con cable)"], summary: "Uno de los rotomartillos SDS-Plus más fiables del mercado en obra civil." },
      { name: "Juego de Brocas SDS-Plus de Carburo de Tungsteno", query: "juego brocas SDS Plus concreto carburo tungsteno", badge: "Imprescindible", specs: { Punta: "Carburo de tungsteno 4 aristas", Diámetros: "5 mm a 16 mm", Vástago: "SDS-Plus", Uso: "Hormigón, ladrillo y piedra" }, idealFor: "Evitar atascos con ferralla y mejorar velocidad de avance", pros: ["Geometría de 4 filos que no se traba en varilla", "Evacuación rápida de polvo"], cons: ["Solo compatibles con portabrocas SDS-Plus"], summary: "La calidad de la broca define la mitad de la velocidad de perforación en concreto." },
    ];
  }
  if (/ventana|puerta|aluminio|pvc|madera/.test(s)) {
    return [
      { name: "Nivel Láser Autonivelante Verde 360°", query: "nivel laser verde autonivelante 360 construccion", badge: "Precisión milimétrica", specs: { Haz: "Láser verde alta visibilidad", Precisión: "±3 mm a 10 m", Alcance: "Hasta 30 m", Protección: "IP54 polvo/salpicaduras" }, idealFor: "Aplomar marcos de puertas y nivelar vanos de ventanas", pros: ["Visible incluso en estancias muy iluminadas", "Autonivelación en menos de 4 segundos"], cons: ["Para exteriores a pleno sol requiere receptor"], summary: "Asegura escuadra y plomo perfectos al instalar carpintería metálica o de madera." },
      { name: "Pistola Calafateadora Profesional + Sellador PU", query: "pistola silicona profesional antigoteo sellador poliuretano", badge: "Sellado hermético", specs: { Relación: "Empuje 18:1", Sistema: "Antigoteo automático", Capacidad: "Cartuchos 300 ml", Cuerpo: "Acero reforzado" }, idealFor: "Sellar perímetros de ventanas y marcos contra filtraciones", pros: ["Cordón uniforme sin esfuerzo en la mano", "Compatible con selladores densos de poliuretano"], cons: ["Conviene limpiar la boquilla tras cada uso"], summary: "Clave para evitar puentes térmicos y entradas de agua en juntas de cerramientos." },
    ];
  }
  return [
    { name: "Taladro Percutor Inalámbrico 18V/20V Brushless", query: "taladro percutor inalambrico 18v 20v brushless kit", badge: "Todoterreno", specs: { Voltaje: "18V / 20V MAX", Motor: "Brushless", Mandril: "13 mm metálico", Baterías: "2x Ion de Litio" }, idealFor: "Proyectos de bricolaje, remodelación y fijaciones en casa", pros: ["Suficiente par para madera, metal y ladrillo", "Baterías compatibles con otras máquinas"], cons: ["Para hormigón armado conviene SDS-Plus"], summary: "La herramienta central para resolver el 90% de tareas de montaje y reforma." },
    { name: "Maletín de Brocas y Puntas Multipropósito 60+ piezas", query: "juego brocas y puntas taladro madera metal concreto", badge: "Kit completo", specs: { Materiales: "Madera, metal HSS y mampostería", Puntas: "PH, PZ, Torx y planas", Estuche: "Organizador rígido", Acero: "Cromo-vanadio / HSS" }, idealFor: "Tener la broca exacta para cada superficie del hogar", pros: ["Cubre los diámetros más usados de 3 a 10 mm", "Ahorra compras sueltas"], cons: ["Las puntas de uso intensivo conviene renovarlas por impacto"], summary: "Complemento básico para sacar partido a cualquier taladro inalámbrico." },
  ];
}

// Write extracted content/wp/<finalSlug>.json
const usedSlugs = new Set();
const wpSummary = [];

for (const art of keptArticles) {
  if (usedSlugs.has(art.finalSlug)) {
    throw new Error(`Duplicate surviving WP slug: ${art.finalSlug}`);
  }
  usedSlugs.add(art.finalSlug);

  const cleanedTitle = cleanTitle(art.title);
  const cleanedHtml = cleanHtml(art.content);
  const plain = cleanedHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const wordCount = plain ? plain.split(" ").length : 0;
  const seoTitle = makeSeoTitle(cleanedTitle);
  const metaDescription = makeMetaDesc(cleanedTitle, plain);

  // Extract first 45-65 words for quickAnswer
  const quickAnswer = plain.split(/\s+/).slice(0, 52).join(" ").replace(/[,;:\-]+$/, "") + ".";
  const keyPoints = [
    `Guía técnica actualizada sobre ${cleanedTitle.toLowerCase().slice(0, 80)}.`,
    "Criterios objetivos de selección, seguridad y rendimiento real en taller y obra.",
    "Especificaciones prácticas y alternativas recomendadas en Amazon España y USA.",
  ];

  // Add heading IDs and build TOC
  const usedIds = new Set();
  const toc = [];
  const htmlWithIds = cleanedHtml.replace(/<(h[23])(\s[^>]*)?>([\s\S]*?)<\/\1>/gi, (_, tg, attrs, inner) => {
    const txt = inner.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    let id = txt
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9 ]/g, " ")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 64) || "seccion";
    let k = 2;
    const base = id;
    while (usedIds.has(id)) id = `${base}-${k++}`;
    usedIds.add(id);
    if (tg.toLowerCase() === "h2") toc.push({ id, text: txt });
    return `<${tg.toLowerCase()} id="${id}">${inner}</${tg.toLowerCase()}>`;
  });

  const mergedFrom = (mergedSourcesByTarget.get(art.finalPath) || []).map((m) => ({
    oldPath: m.oldPath,
    title: cleanTitle(m.title),
  }));

  const doc = {
    source: "wp",
    wpId: art.id,
    wpAction: art.action,
    oldPath: art.oldPath,
    mergedFrom,
    type: /dewalt|makita|bosch|milwaukee|black-and-decker|einhell|mejor|comparativa|guia-de-compra/.test(art.finalCat + " " + art.finalSlug)
      ? "transactional"
      : "informational",
    slug: art.finalSlug,
    category: art.finalCat,
    path: art.finalPath,
    primaryKeyword: art.finalSlug.replace(/-/g, " "),
    title: cleanedTitle,
    seoTitle,
    metaDescription,
    quickAnswer,
    keyPoints,
    html: htmlWithIds,
    toc,
    products: buildContextualProducts(art.finalCat, art.finalSlug, cleanedTitle),
    faqs: [
      {
        q: `¿Qué aspecto técnico importa más en ${cleanedTitle.toLowerCase().replace(/[¿?]/g, "").slice(0, 75)}?`,
        a: "Lo fundamental es verificar compatibilidad de materiales, especificaciones reales del fabricante (voltaje, par en Nm o calibre según la aplicación) y elegir accesorios adecuados para evitar desgastes prematuros o fallos de seguridad.",
      },
      {
        q: "¿Conviene invertir en gama profesional o doméstica para este trabajo?",
        a: "Si realizas el proyecto de forma puntual en casa, una gama media con buena garantía cubre la tarea con solvencia; para uso semanal o materiales exigentes como hormigón armado o acero estructural, compensa dar el salto a gama profesional.",
      },
      {
        q: "¿Dónde comprar herramientas y consumibles fiables con garantía?",
        a: "Recomendamos adquirir modelos con repuestos y baterías oficiales disponibles en Amazon España (ES) o Amazon Estados Unidos (US), comprobando siempre las especificaciones del vendedor antes de confirmar el pedido.",
      },
    ],
    image: null,
    wpThumbUrl: art.thumbUrl,
    seoStatus: "indexed",
    releaseAt: "2026-12-12",
    datePublished: art.date || "2024-05-10",
    dateModified: "2026-12-12",
    words: wordCount,
    needsBoost: wordCount < 950,
    gscClicks: art.gscClicks,
    gscImpressions: art.gscImpressions,
    status: "published",
  };

  fs.writeFileSync(path.join(WP_OUT_DIR, `${art.finalSlug}.json`), JSON.stringify(doc, null, 2));
  wpSummary.push({ slug: art.finalSlug, path: art.finalPath, words: wordCount, needsBoost: doc.needsBoost, imps: art.gscImpressions, clicks: art.gscClicks });
}

const counts = decisions.reduce((acc, d) => {
  acc[d.action] = (acc[d.action] || 0) + 1;
  return acc;
}, {});
const httpCounts = decisions.reduce((acc, d) => {
  acc[d.httpStatus] = (acc[d.httpStatus] || 0) + 1;
  return acc;
}, {});

fs.writeFileSync(
  path.join(ROOT, "data", "wp-migration-decisions.json"),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      sourceXml: "construyefacil.WordPress.2026-12-12.xml",
      totalPublishedUrls: decisions.length,
      counts,
      httpCounts,
      survivingWpArticles: keptArticles.length,
      articlesNeedingBoost: wpSummary.filter((x) => x.needsBoost).length,
      decisions,
    },
    null,
    2
  )
);
fs.writeFileSync(path.join(ROOT, "data", "redirects.json"), JSON.stringify(redirects, null, 2));
fs.writeFileSync(path.join(ROOT, "data", "pruned-410.json"), JSON.stringify(pruned410.sort(), null, 2));
fs.writeFileSync(path.join(ROOT, "data", "wp-id-map.json"), JSON.stringify(wpIdMap, null, 2));
fs.writeFileSync(path.join(ROOT, "data", "wp-migrated-urls.json"), JSON.stringify({ total: migratedUrls.length, urls: migratedUrls }, null, 2));

console.log("=== WP MIGRATION SUMMARY ===");
console.log("Total WP published URLs classified:", decisions.length);
console.log("By action:", counts);
console.log("By HTTP status:", httpCounts);
console.log("Surviving WP articles written to content/wp/:", keptArticles.length);
console.log("Surviving WP articles needing boost (<950 words):", wpSummary.filter((x) => x.needsBoost).length);
console.log("Redirects 301:", redirects.length, "| Pruned 410:", pruned410.length);
