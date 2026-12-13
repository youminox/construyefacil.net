# ConstruyeFácil (`https://construyefacil.net/`)

Migración SEO completa de WordPress hacia **Next.js 16 (App Router + Tailwind CSS v4)** lista para despliegue directo en **Vercel** con costo $0 (sin cron jobs).

## Arquitectura y monetización

- **Contenido total en repositorio:** `1,727` artículos (`127` URLs supervivientes/potenciadas de WordPress + `1,600` artículos nuevos: `800` transaccionales + `800` informativos).
- **Poda SEO y redirecciones:** `177` redirecciones `301` limpias de 1 salto (`next.config.ts`) + `754` bajas `410 Gone` (`src/proxy.ts`).
- **Bóveda ISR ($0 Vercel):** `revalidate = 86400` en Home, categorías, artículos y sitemaps. Libera automáticamente ~160 artículos/mes (5–6/día) sin cron jobs. Control CLI:
  ```bash
  node scripts/manage_vault.mjs status
  node scripts/manage_vault.mjs release --count 10
  ```
- **Imágenes:** `20` fotografías flagship `.webp < 100 KB` (`gpt-image-2.5-flare`) + `126` imágenes migradas de WordPress optimizadas `< 95 KB`.
- **Google AdSense:** Publisher ID `ca-pub-1070738569472471` integrado en `<head>` (`src/app/layout.tsx`) y `public/ads.txt`.
- **Amazon Afiliados geolocalizado:** USA `charlielingan-20` (`amazon.com`) y España `charlielingan-21` (`amazon.es`).
- **Chat IA en español:** conectado a Supabase (`construyefacil-chat`) y administrable desde `charlielingan.com`.

## Sitemap para Google Search Console

- Índice principal: `https://construyefacil.net/sitemap-index.xml`
- Sub-sitemaps dinámicos: `/sitemaps/pages.xml` y `/sitemaps/articles-1.xml` (crece automáticamente con el goteo ISR).

## Despliegue en Vercel

1. Importar `youminox/construyefacil.net` en Vercel (`Framework Preset: Next.js`).
2. No requiere variables de entorno obligatorias para producción (el build, ISR, AdSense, Amazon y Chat funcionan directamente). Opcionalmente admite `VAULT_PAUSE_UNTIL=YYYY-MM-DD` o `VAULT_DRIP_DISABLED=true`.
3. Apuntar el dominio `construyefacil.net` y enviar `sitemap-index.xml` en Google Search Console.
