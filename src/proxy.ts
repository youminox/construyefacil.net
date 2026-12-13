import { NextResponse, type NextRequest } from "next/server";
import wpIdMapRaw from "../data/wp-id-map.json";
import pruned410Raw from "../data/pruned-410.json";

type IdEntry = { status: 301; target: string } | { status: 410 };
const idMap = wpIdMapRaw as Record<string, IdEntry>;
const prunedSet = new Set<string>(pruned410Raw as string[]);

const WP_CAT_ID_MAP: Record<string, string> = {
  "1": "/",
  "2": "/category/bateria/",
  "3": "/category/black-and-decker/",
  "4": "/category/bosch/",
  "5": "/category/bricolaje/",
  "6": "/category/casa/",
  "7": "/category/consejos/",
  "8": "/category/dewalt/",
  "9": "/category/einhell/",
  "10": "/category/makita/",
  "11": "/category/mejor-marca/",
  "12": "/category/milwaukee/",
  "13": "/category/piso/",
  "14": "/category/puerta/",
  "15": "/category/ventana/",
  "16": "/category/voltaje/",
};

const HTML_410 = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>410 Contenido retirado | ConstruyeFácil</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#f8fafc;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px}
    .card{max-width:560px;background:#1e293b;border:1px solid #334155;border-radius:20px;padding:36px}
    .badge{display:inline-block;background:#f59e0b;color:#0f172a;font-weight:800;font-size:12px;padding:4px 10px;border-radius:999px;letter-spacing:.06em;text-transform:uppercase}
    h1{margin:14px 0 10px;font-size:28px;line-height:1.15}
    p{color:#cbd5e1;line-height:1.6}
    .links{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
    a{background:#f59e0b;color:#0f172a;text-decoration:none;font-weight:700;padding:10px 16px;border-radius:10px;font-size:14px}
    a.sec{background:#334155;color:#f8fafc}
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">HTTP 410 Gone</span>
    <h1>Este contenido antiguo fue retirado</h1>
    <p>Hemos depurado nuestro archivo histórico para mantener únicamente guías técnicas verificadas sobre herramientas eléctricas, taladros, bricolaje y construcción fácil.</p>
    <div class="links">
      <a href="/">Ir a ConstruyeFácil</a>
      <a class="sec" href="/category/mejor-marca/">Mejores Taladros</a>
      <a class="sec" href="/herramientas/">Calculadoras de Obra</a>
    </div>
  </main>
</body>
</html>`;

function gone410() {
  return new NextResponse(HTML_410, {
    status: 410,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "public, max-age=86400",
    },
  });
}

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // 1. Parámetros heredados de WordPress en la portada (?p=, ?page_id=, ?cat=)
  if (pathname === "/") {
    const wpId =
      searchParams.get("p") ||
      searchParams.get("page_id") ||
      searchParams.get("attachment_id");
    if (wpId !== null) {
      const entry = idMap[wpId];
      if (!entry) return NextResponse.redirect(new URL("/", request.url), 301);
      if (entry.status === 410) return gone410();
      return NextResponse.redirect(new URL(entry.target, request.url), 301);
    }
    const catId = searchParams.get("cat");
    if (catId !== null) {
      const target = WP_CAT_ID_MAP[catId] || "/";
      return NextResponse.redirect(new URL(target, request.url), 301);
    }
  }

  // 2. Bajas definitivas SEO (410 Gone) de clones doorway y contenido fuera de nicho
  const normalized = pathname.endsWith("/") ? pathname : `${pathname}/`;
  if (prunedSet.has(normalized)) {
    return gone410();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|img/|favicon.ico|icon.svg|ads.txt|robots.txt|sitemap).*)",
  ],
};
