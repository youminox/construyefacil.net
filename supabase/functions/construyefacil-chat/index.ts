import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const SITE = "https://construyefacil.net";
const AMAZON_TAG_ES = "charlielingan-21";
const AMAZON_TAG_US = "charlielingan-20";
const AMAZON_SEARCH_TIMEOUT_MS = 2200;
const ALLOWED_MODELS = ["gpt-4o-mini", "gpt-4o"];
const WELCOME =
  "¡Hola! Soy el asistente técnico de ConstruyeFácil. Te ayudo a elegir taladro, rotomartillo, brocas, sierras o calcular materiales para tu proyecto. ¿En qué estás trabajando?";

interface ArticleRow {
  slug: string;
  title: string;
  category: string;
  category_name: string;
  excerpt: string | null;
  featured_image: string | null;
  read_time: string | null;
  search_text: string | null;
}

interface ArticleCard {
  slug: string;
  title: string;
  category: string;
  categoryName: string;
  url: string;
  readTime: string;
  excerpt: string;
}

interface CuratedProduct {
  name: string;
  query: string;
  badge: string;
  keywords: string[];
}

interface RecommendedProduct {
  asin: string | null;
  title: string;
  badge: string;
  image_url: string | null;
  url: string;
  price_display: string | null;
  list_price_display: string | null;
  savings_percentage: number | null;
  in_stock: boolean | null;
  is_out_of_stock: boolean | null;
  fetched_at: string | null;
  live: boolean;
  region: "ES" | "US";
  source: "amazon-creators-api" | "amazon-cache" | "curated-catalog";
}

interface CachedAmazonItem {
  asin?: string | null;
  title?: string | null;
  detail_page_url?: string | null;
  image_large_url?: string | null;
  image_medium_url?: string | null;
  price_display?: string | null;
  list_price_display?: string | null;
  savings_percentage?: number | null;
  availability_type?: string | null;
  in_stock?: boolean | null;
  is_out_of_stock?: boolean | null;
  fetched_at?: string | null;
}

const CURATED_CATALOG: CuratedProduct[] = [
  {
    name: "DeWalt DCD796D2 Taladro Percutor Brushless 18V XR",
    query: "DeWalt DCD796D2 taladro percutor 18V brushless",
    badge: "Estrella en obra",
    keywords: ["taladro", "percutor", "dewalt", "inalambrico", "18v", "20v", "brushless", "remodelacion", "obra", "atornillador"],
  },
  {
    name: "Bosch Professional GLL 2-15 G Nivel Láser Verde",
    query: "Bosch Professional GLL 2-15 G nivel laser verde",
    badge: "Top medición láser",
    keywords: ["nivel", "laser", "medicion", "bosch", "verde", "replanteo", "alicatado", "obra", "remodelacion", "pared"],
  },
  {
    name: "Makita HR2470 Rotomartillo Electroneumático SDS-Plus",
    query: "Makita HR2470 martillo combinado SDS Plus",
    badge: "Hormigón armado",
    keywords: ["rotomartillo", "sds", "hormigon", "concreto", "makita", "martillo", "cincel", "obra", "perforar"],
  },
  {
    name: "Bosch Professional GSB 18V-55 Taladro Percutor Brushless",
    query: "Bosch Professional GSB 18V-55 taladro percutor",
    badge: "Calidad-precio 18V",
    keywords: ["taladro", "bosch", "percutor", "18v", "atornillador", "bricolaje", "hogar", "remodelacion"],
  },
  {
    name: "Bosch Professional GLM 40 Medidor de Distancia Láser",
    query: "Bosch Professional GLM 40 medidor laser",
    badge: "Medición rápida",
    keywords: ["medidor", "metro", "laser", "distancia", "m2", "ventana", "medir", "presupuesto"],
  },
  {
    name: "DeWalt DCS565N Sierra Circular Brushless 18V 165 mm",
    query: "DeWalt DCS565 sierra circular 18V brushless",
    badge: "Corte limpio",
    keywords: ["sierra", "circular", "madera", "corte", "dewalt", "carpinteria", "tablero"],
  },
  {
    name: "Bosch Professional GWS 18V-7 Amoladora Angular 125 mm",
    query: "Bosch Professional GWS 18V-7 amoladora 125mm",
    badge: "Corte y desbaste",
    keywords: ["amoladora", "radial", "esmeril", "disco", "corte", "metal", "ceramica"],
  },
  {
    name: "Bosch Professional GOP 18V-28 Multiherramienta Oscilante",
    query: "Bosch Professional GOP 18V-28 multiherramienta StarlockPlus",
    badge: "Reformas finas",
    keywords: ["multiherramienta", "oscilante", "reforma", "puerta", "juntas", "corte", "bano"],
  },
  {
    name: "Bosch Professional Set Brocas CYL-9 MultiConstruction",
    query: "Bosch CYL-9 MultiConstruction juego brocas",
    badge: "Multimaterial",
    keywords: ["broca", "brocas", "porcelanato", "azulejo", "pared", "hormigon", "metal", "madera"],
  },
];

function calculateCostUsd(model: string, promptTokens: number, completionTokens: number): number {
  if (model.includes("mini")) {
    return Number((promptTokens * 0.00000015 + completionTokens * 0.0000006).toFixed(6));
  }
  return Number((promptTokens * 0.0000025 + completionTokens * 0.00001).toFixed(6));
}

const norm = (s: string) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const STOPWORDS = new Set([
  "como", "cual", "cuales", "que", "quien", "donde", "cuando", "por", "para", "con", "sin",
  "una", "uno", "unos", "unas", "los", "las", "del", "al", "hola", "buenas", "quiero",
  "puedo", "saber", "dime", "favor", "recomienda", "recomiendas", "mejor", "mejores",
  "sobre", "este", "esta", "mas", "muy", "hay", "tiene", "son", "todo", "toda", "guia",
  "pagina", "comprar", "amazon", "precio", "barato", "modelo", "modelos",
]);

const extractTokens = (text: string) =>
  Array.from(new Set(norm(text).split(" ").filter((w) => w.length >= 3 && !STOPWORDS.has(w))));

function buildAmazonSearchUrl(query: string, region: "ES" | "US"): string {
  const clean = (query || "taladro percutor brushless").trim();
  const encoded = encodeURIComponent(clean);
  return region === "ES"
    ? `https://www.amazon.es/s?k=${encoded}&tag=${AMAZON_TAG_ES}`
    : `https://www.amazon.com/s?k=${encoded}&tag=${AMAZON_TAG_US}`;
}

function buildAmazonDpUrl(asin: string, region: "ES" | "US"): string {
  const clean = asin.trim().toUpperCase();
  return region === "ES"
    ? `https://www.amazon.es/dp/${clean}?tag=${AMAZON_TAG_ES}`
    : `https://www.amazon.com/dp/${clean}?tag=${AMAZON_TAG_US}`;
}

function matchCuratedProducts(query: string, region: "ES" | "US", limit = 3): RecommendedProduct[] {
  const tokens = extractTokens(query);
  const scored = CURATED_CATALOG.map((item, idx) => {
    const hay = norm(`${item.name} ${item.query} ${item.keywords.join(" ")}`);
    let score = 0;
    for (const tk of tokens) {
      if (item.keywords.includes(tk)) score += 4;
      else if (hay.includes(tk)) score += 2;
    }
    return { item, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const picked =
    scored[0]?.score > 0
      ? scored.filter((s) => s.score > 0).slice(0, limit).map((s) => s.item)
      : CURATED_CATALOG.slice(0, limit);

  return picked.map((p) => ({
    asin: null,
    title: p.name,
    badge: p.badge,
    image_url: null,
    url: buildAmazonSearchUrl(p.query, region),
    price_display: null,
    list_price_display: null,
    savings_percentage: null,
    in_stock: null,
    is_out_of_stock: null,
    fetched_at: null,
    live: false,
    region,
    source: "curated-catalog",
  }));
}

function buildSearchKeywords(userMessage: string): string {
  const tokens = extractTokens(userMessage);
  if (tokens.length === 0) return "taladro percutor brushless nivel laser";
  return tokens.slice(0, 5).join(" ");
}

function mapCachedOrLiveItem(
  raw: CachedAmazonItem,
  source: "amazon-creators-api" | "amazon-cache"
): RecommendedProduct | null {
  const asin = String(raw.asin || "").trim().toUpperCase();
  const title = String(raw.title || "").trim();
  if (!asin || !title) return null;

  const avail = String(raw.availability_type || "").toUpperCase();
  const isOut =
    raw.is_out_of_stock === true ||
    avail === "OUT_OF_STOCK" ||
    avail === "UNAVAILABLE" ||
    avail === "PREORDER_UNAVAILABLE";
  const inStock =
    !isOut &&
    (raw.in_stock === true ||
      avail === "IN_STOCK" ||
      avail === "IN_STOCK_SCARCE" ||
      Boolean(raw.price_display));

  const savingsPct =
    typeof raw.savings_percentage === "number" && raw.savings_percentage > 0
      ? Math.round(raw.savings_percentage)
      : null;

  return {
    asin,
    title,
    badge: savingsPct ? `Oferta -${savingsPct}%` : "Disponible en Amazon.es",
    image_url: raw.image_large_url || raw.image_medium_url || null,
    url: raw.detail_page_url || buildAmazonDpUrl(asin, "ES"),
    price_display: raw.price_display || null,
    list_price_display:
      raw.list_price_display && raw.list_price_display !== raw.price_display
        ? raw.list_price_display
        : null,
    savings_percentage: savingsPct,
    in_stock: inStock,
    is_out_of_stock: isOut,
    fetched_at: raw.fetched_at || null,
    live: true,
    region: "ES",
    source,
  };
}

async function resolveRecommendedProducts(
  userMessage: string,
  region: "ES" | "US"
): Promise<RecommendedProduct[]> {
  const curatedFallback = matchCuratedProducts(userMessage, region, 3);
  if (region !== "ES") return curatedFallback;

  const searchKeywords = buildSearchKeywords(userMessage);
  const queryKey = `all:${searchKeywords.toLowerCase()}`;
  const nowIso = new Date().toISOString();

  // 1) Check amazon_search_cache in Supabase first
  try {
    const { data: searchCacheRow } = await supabase
      .from("amazon_search_cache")
      .select("items")
      .eq("country", "ES")
      .eq("partner_tag", AMAZON_TAG_ES)
      .eq("query_key", queryKey)
      .gt("expires_at", nowIso)
      .maybeSingle();

    if (searchCacheRow && Array.isArray(searchCacheRow.items) && searchCacheRow.items.length > 0) {
      const mapped = (searchCacheRow.items as CachedAmazonItem[])
        .map((item) => mapCachedOrLiveItem(item, "amazon-cache"))
        .filter((x): x is RecommendedProduct => Boolean(x))
        .sort((a, b) => Number(Boolean(b.in_stock)) - Number(Boolean(a.in_stock)))
        .slice(0, 3);
      if (mapped.length > 0) return mapped;
    }
  } catch {
    // ignore cache lookup errors
  }

  // 2) Check amazon_products_cache by token match
  try {
    const tokens = extractTokens(userMessage).slice(0, 4);
    if (tokens.length > 0) {
      const { data: cachedProducts } = await supabase
        .from("amazon_products_cache")
        .select(
          "asin, title, detail_page_url, image_large_url, image_medium_url, price_display, list_price_display, savings_percentage, availability_type, fetched_at"
        )
        .eq("country", "ES")
        .eq("partner_tag", AMAZON_TAG_ES)
        .gt("expires_at", nowIso)
        .limit(60);

      if (Array.isArray(cachedProducts) && cachedProducts.length > 0) {
        const scored = (cachedProducts as CachedAmazonItem[])
          .map((row) => {
            const titleNorm = norm(String(row.title || ""));
            let score = 0;
            for (const tk of tokens) {
              if (titleNorm.includes(tk)) score += 2;
            }
            return { row, score };
          })
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 3);

        const mapped = scored
          .map(({ row }) => mapCachedOrLiveItem(row, "amazon-cache"))
          .filter((x): x is RecommendedProduct => Boolean(x));
        if (mapped.length > 0) return mapped;
      }
    }
  } catch {
    // ignore product cache errors
  }

  // 3) Live call to amazon-products Edge Function (2200ms timeout, silent fallback)
  if (SUPABASE_URL) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AMAZON_SEARCH_TIMEOUT_MS);
    try {
      const fnUrl = `${SUPABASE_URL.replace(/\/+$/, "")}/functions/v1/amazon-products`;
      const res = await fetch(fnUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "search",
          country: "ES",
          partner_tag: AMAZON_TAG_ES,
          keywords: searchKeywords,
          limit: 3,
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.live === true && Array.isArray(data?.results) && data.results.length > 0) {
          const mapped = (data.results as CachedAmazonItem[])
            .map((item) => mapCachedOrLiveItem(item, "amazon-creators-api"))
            .filter((x): x is RecommendedProduct => Boolean(x))
            .slice(0, 3);
          if (mapped.length > 0) return mapped;
        }
      }
    } catch {
      // silent fallback to curated catalog
    } finally {
      clearTimeout(timer);
    }
  }

  return curatedFallback;
}

let catalogCache: { at: number; rows: ArticleRow[] } | null = null;
async function loadCatalog(): Promise<ArticleRow[]> {
  if (catalogCache && Date.now() - catalogCache.at < 10 * 60 * 1000 && catalogCache.rows.length > 0) {
    return catalogCache.rows;
  }
  const { data } = await supabase
    .from("construyefacil_articles")
    .select("slug, title, category, category_name, excerpt, featured_image, read_time, search_text")
    .eq("active", true)
    .limit(2000);
  const rows = (data || []) as ArticleRow[];
  catalogCache = { at: Date.now(), rows };
  return rows;
}

function findMatchingArticles(rows: ArticleRow[], query: string, limit = 3): ArticleCard[] {
  const tokens = extractTokens(query);
  if (tokens.length === 0 || rows.length === 0) return [];
  const scored: { row: ArticleRow; score: number }[] = [];
  for (const r of rows) {
    const hay = norm(`${r.title} ${r.category_name} ${r.search_text || ""}`);
    const titleNorm = norm(r.title);
    let score = 0;
    for (const tk of tokens) {
      if (titleNorm.includes(tk)) score += 3;
      else if (hay.includes(tk)) score += 1;
    }
    if (score > 0) scored.push({ row: r, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(({ row }) => ({
    slug: row.slug,
    title: row.title,
    category: row.category,
    categoryName: row.category_name,
    url: `${SITE}/${row.category}/${row.slug}/`,
    readTime: row.read_time || "6 min",
    excerpt: row.excerpt || "",
  }));
}

const jsonResp = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { data: cfgRow } = await supabase
      .from("construyefacil_chat_config")
      .select("*")
      .eq("id", "default")
      .maybeSingle();
    const config = cfgRow || {
      is_enabled: true,
      ai_model: "gpt-4o-mini",
      temperature: 0.35,
      max_messages_per_session: 30,
      daily_budget_usd: 5.0,
      welcome_message: WELCOME,
      custom_instructions: "",
    };
    const publicConfig = {
      is_enabled: config.is_enabled,
      ai_model: ALLOWED_MODELS.includes(config.ai_model) ? config.ai_model : "gpt-4o-mini",
      welcome_message: config.welcome_message,
    };

    if (req.method === "GET") return jsonResp(publicConfig);
    const body = await req.json().catch(() => ({}));
    if (body.mode === "config") return jsonResp(publicConfig);

    if (body.mode === "sync_articles" && Array.isArray(body.articles)) {
      const authHeader = req.headers.get("authorization") || "";
      if (!SUPABASE_SERVICE_ROLE_KEY || !authHeader.includes(SUPABASE_SERVICE_ROLE_KEY)) {
        return jsonResp({ error: "Unauthorized" }, 401);
      }
      const rows = body.articles.slice(0, 500);
      if (rows.length > 0) {
        await supabase.from("construyefacil_articles").upsert(rows, { onConflict: "slug" });
        catalogCache = null;
      }
      return jsonResp({ ok: true, synced: rows.length });
    }

    if (body.mode === "track_click") {
      const targetUrl = String(body.target_url || "").slice(0, 500);
      if (targetUrl) {
        await supabase.from("construyefacil_chat_clicks").insert({
          session_id: body.session_id || null,
          visitor_id: String(body.visitor_id || "").slice(0, 120) || null,
          article_slug: String(body.article_slug || "").slice(0, 200) || null,
          article_title: String(body.article_title || "").slice(0, 240) || null,
          category: String(body.category || "").slice(0, 100) || null,
          target_url: targetUrl,
          page_url: String(body.page_url || SITE).slice(0, 500),
        });
        if (body.session_id) {
          const { data: sRow } = await supabase
            .from("construyefacil_chat_sessions")
            .select("clicks_count, clicked_urls")
            .eq("id", body.session_id)
            .maybeSingle();
          if (sRow) {
            const urls = Array.isArray(sRow.clicked_urls) ? [...sRow.clicked_urls, targetUrl] : [targetUrl];
            await supabase
              .from("construyefacil_chat_sessions")
              .update({ clicks_count: (sRow.clicks_count || 0) + 1, clicked_urls: urls.slice(-20) })
              .eq("id", body.session_id);
          }
        }
      }
      return jsonResp({ ok: true });
    }

    if (!config.is_enabled) {
      return jsonResp({
        reply: "El asistente está desactivado temporalmente. Puedes usar las calculadoras y guías del menú superior.",
        recommended_articles: [],
        recommended_products: [],
        suggested_options: [],
      });
    }

    const userMessage = String(body.message || "").trim().slice(0, 800);
    if (!userMessage) return jsonResp({ error: "Mensaje vacío" }, 400);
    const region: "ES" | "US" = String(body.region || "ES").trim().toUpperCase() === "US" ? "US" : "ES";
    const visitorId = String(body.visitor_id || "anon").slice(0, 120);
    const pageUrl = String(body.page_url || `${SITE}/`).slice(0, 500);
    const userAgent = (req.headers.get("user-agent") || "").slice(0, 300);

    const utcMidnight = new Date();
    utcMidnight.setUTCHours(0, 0, 0, 0);
    const { data: todaySessions } = await supabase
      .from("construyefacil_chat_sessions")
      .select("estimated_cost_usd")
      .gte("last_message_at", utcMidnight.toISOString());
    const spentToday = (todaySessions || []).reduce(
      (acc: number, row: { estimated_cost_usd: number }) => acc + Number(row.estimated_cost_usd || 0),
      0
    );
    if (spentToday >= Number(config.daily_budget_usd || 5.0)) {
      return jsonResp({
        reply: "Hoy hemos alcanzado el límite diario de consultas del asistente. Usa nuestro Selector de Taladro y Broca o explora las categorías técnicas.",
        recommended_articles: [],
        recommended_products: [],
        suggested_options: [],
      });
    }

    const activeModel = ALLOWED_MODELS.includes(config.ai_model) ? config.ai_model : "gpt-4o-mini";

    let sessionId: string | null = body.session_id || null;
    let sessionRow: Record<string, unknown> | null = null;
    if (sessionId) {
      const { data } = await supabase.from("construyefacil_chat_sessions").select("*").eq("id", sessionId).maybeSingle();
      if (data) sessionRow = data;
      else sessionId = null;
    }
    if (!sessionId) {
      const { data: created } = await supabase
        .from("construyefacil_chat_sessions")
        .insert({
          visitor_id: visitorId,
          page_url: pageUrl,
          user_agent: userAgent,
          first_user_message: userMessage,
          last_user_message: userMessage,
          model_used: activeModel,
        })
        .select("*")
        .single();
      sessionRow = created;
      sessionId = created?.id || null;
    }

    const currentMsgCount = Number(sessionRow?.messages_count || 0);
    if (currentMsgCount >= Number(config.max_messages_per_session || 30) * 2) {
      return jsonResp({
        session_id: sessionId,
        reply: "Hemos llegado al límite de mensajes de esta sesión. Puedes revisar las guías recomendadas o iniciar otra consulta más tarde.",
        recommended_articles: [],
        recommended_products: [],
        suggested_options: [],
      });
    }

    if (sessionId) {
      await supabase.from("construyefacil_chat_messages").insert({
        session_id: sessionId,
        role: "user",
        content: userMessage,
      });
    }

    const history: { role: "user" | "assistant"; content: string }[] = [];
    if (sessionId) {
      const { data: prevMsgs } = await supabase
        .from("construyefacil_chat_messages")
        .select("role, content")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false })
        .limit(8);
      if (prevMsgs) {
        for (const m of [...prevMsgs].reverse()) {
          history.push({ role: m.role as "user" | "assistant", content: m.content });
        }
      }
    }
    if (history.length === 0) history.push({ role: "user", content: userMessage });

    const [catalog, recommendedProducts] = await Promise.all([
      loadCatalog(),
      resolveRecommendedProducts(userMessage, region),
    ]);

    const matched = findMatchingArticles(catalog, userMessage, 3);
    const catalogContext =
      matched.length > 0
        ? matched.map((a) => `- ${a.title} (${a.url})`).join("\n")
        : `- Selector de taladro y broca (${SITE}/herramientas/selector-de-taladro-y-broca/)\n- Calculadora de materiales por m² (${SITE}/herramientas/calculadora-materiales-construccion/)`;

    const productsContext =
      recommendedProducts.length > 0
        ? recommendedProducts
            .map((p) =>
              p.live && p.price_display
                ? `- ${p.title} (${p.price_display}, ${p.in_stock ? "en stock" : "consultar stock"})`
                : `- ${p.title} (ver disponibilidad en ${region === "ES" ? "Amazon.es" : "Amazon.com"})`
            )
            .join("\n")
        : "";

    const systemPrompt = `Eres el Asistente Técnico IA de ConstruyeFácil (${SITE}), especialista en español en herramientas eléctricas, taladros inalámbricos, rotomartillos SDS, baterías Li-Ion, sierras, medición láser, bricolaje y proyectos de construcción.
Responde SIEMPRE en español claro, directo y técnico (máximo 2-3 párrafos breves o lista puntual).
Reglas obligatorias:
1. Al recomendar herramientas, considera: material a trabajar (hormigón armado, ladrillo, porcelanato, acero, madera, drywall), frecuencia de uso (hogar vs obra), voltaje (12V vs 18V/20V) y ecosistema de baterías.
2. Seguridad: recuerda siempre el uso de EPI (gafas, protección auditiva, mascarilla P2/P3 ante sílice/polvo), cortar la corriente eléctrica antes de tocar circuitos y no sustituir cálculos estructurales profesionales.
3. No inventes precios exactos ni stock; si las tarjetas inferiores muestran precios en vivo de Amazon.es, menciona que pueden comprobar las tarjetas recomendadas abajo.
4. Guías relevantes disponibles en ConstruyeFácil:
${catalogContext}
${productsContext ? `\nHerramientas que se mostrarán en tarjetas debajo de tu respuesta:\n${productsContext}` : ""}
${config.custom_instructions ? `\nInstrucciones adicionales:\n${config.custom_instructions}` : ""}

Devuelve EXCLUSIVAMENTE un JSON válido con:
{
  "reply": "Tu respuesta técnica útil en español",
  "suggested_options": ["Hasta 3 preguntas de seguimiento breves en español"]
}`;

    let replyText =
      "Gracias por tu consulta técnica. Revisa las herramientas y guías de ConstruyeFácil que he seleccionado para tu proyecto o prueba el selector de taladro y broca.";
    let suggestedOptions: string[] = [
      "¿Qué broca necesito para este material?",
      "Comparar 18V brushless vs 12V",
    ];
    let promptTokens = 0;
    let completionTokens = 0;

    if (OPENAI_API_KEY) {
      const oaRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: activeModel,
          temperature: Number(config.temperature ?? 0.35),
          response_format: { type: "json_object" },
          max_tokens: 450,
          messages: [{ role: "system", content: systemPrompt }, ...history],
        }),
      });
      if (oaRes.ok) {
        const oaJson = await oaRes.json();
        promptTokens = oaJson?.usage?.prompt_tokens || 0;
        completionTokens = oaJson?.usage?.completion_tokens || 0;
        const rawContent = oaJson?.choices?.[0]?.message?.content || "{}";
        try {
          const parsed = JSON.parse(rawContent);
          if (parsed.reply) replyText = String(parsed.reply);
          if (Array.isArray(parsed.suggested_options)) {
            suggestedOptions = parsed.suggested_options.slice(0, 3).map(String);
          }
        } catch {
          if (rawContent) replyText = rawContent;
        }
      }
    }

    const totalTokens = promptTokens + completionTokens;
    const costUsd = calculateCostUsd(activeModel, promptTokens, completionTokens);

    if (sessionId) {
      await supabase.from("construyefacil_chat_messages").insert({
        session_id: sessionId,
        role: "assistant",
        content: replyText,
        recommended_articles: matched,
        recommended_products: recommendedProducts,
        suggested_options: suggestedOptions,
        model: activeModel,
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        total_tokens: totalTokens,
        cost_usd: costUsd,
      });

      await supabase
        .from("construyefacil_chat_sessions")
        .update({
          last_user_message: userMessage,
          messages_count: currentMsgCount + 2,
          recommended_articles: matched,
          prompt_tokens: Number(sessionRow?.prompt_tokens || 0) + promptTokens,
          completion_tokens: Number(sessionRow?.completion_tokens || 0) + completionTokens,
          total_tokens: Number(sessionRow?.total_tokens || 0) + totalTokens,
          estimated_cost_usd: Number(sessionRow?.estimated_cost_usd || 0) + costUsd,
          model_used: activeModel,
          last_message_at: new Date().toISOString(),
        })
        .eq("id", sessionId);
    }

    return jsonResp({
      session_id: sessionId,
      region,
      reply: replyText,
      recommended_articles: matched,
      recommended_products: recommendedProducts,
      suggested_options: suggestedOptions,
    });
  } catch (e) {
    return jsonResp({ error: String((e as Error).message || e) }, 500);
  }
});
