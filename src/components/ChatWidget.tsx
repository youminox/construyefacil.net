"use client";

import { useEffect, useRef, useState } from "react";
import { CHAT_FUNCTION_URL } from "@/lib/site";

interface RecommendedArticle {
  slug: string;
  title: string;
  category: string;
  categoryName: string;
  url: string;
  readTime: string;
  excerpt: string;
}

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  articles?: RecommendedArticle[];
  options?: string[];
}

const DEFAULT_WELCOME =
  "¡Hola! Soy el asistente técnico de ConstruyeFácil. Te ayudo a elegir taladro, rotomartillo, brocas, sierras o calcular materiales para tu proyecto. ¿En qué estás trabajando?";

const INITIAL_OPTIONS = [
  "¿Qué taladro inalámbrico me conviene para concreto?",
  "DeWalt vs Makita vs Milwaukee: ¿cuál elegir?",
  "¿Qué broca necesito para porcelanato o pared?",
];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [visitorId, setVisitorId] = useState("anon");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    { role: "assistant", content: DEFAULT_WELCOME, options: INITIAL_OPTIONS },
  ]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      let vid = window.localStorage.getItem("cf_visitor_id");
      if (!vid) {
        vid = `cf_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
        window.localStorage.setItem("cf_visitor_id", vid);
      }
      setVisitorId(vid);
    } catch {
      // ignore
    }

    fetch(CHAT_FUNCTION_URL)
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg && cfg.is_enabled === false) setEnabled(false);
        if (cfg?.welcome_message) {
          setMessages([{ role: "assistant", content: cfg.welcome_message, options: INITIAL_OPTIONS }]);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  if (!enabled) return null;

  const trackClick = (a: RecommendedArticle) => {
    fetch(CHAT_FUNCTION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "track_click",
        session_id: sessionId,
        visitor_id: visitorId,
        article_slug: a.slug,
        article_title: a.title,
        category: a.category,
        target_url: a.url,
        page_url: typeof window !== "undefined" ? window.location.href : "https://construyefacil.net/",
      }),
    }).catch(() => {});
  };

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: clean }]);
    setLoading(true);
    try {
      const res = await fetch(CHAT_FUNCTION_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          session_id: sessionId,
          visitor_id: visitorId,
          page_url: typeof window !== "undefined" ? window.location.href : "https://construyefacil.net/",
        }),
      });
      const data = await res.json();
      if (data.session_id) setSessionId(data.session_id);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || "No pude responder ahora mismo. Intenta reformular tu consulta técnica.",
          articles: Array.isArray(data.recommended_articles) ? data.recommended_articles : [],
          options: Array.isArray(data.suggested_options) ? data.suggested_options : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Hubo un problema temporal de conexión. Puedes usar el selector de taladro o explorar las guías del menú superior.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open && (
        <div
          role="dialog"
          aria-label="Asistente técnico de ConstruyeFácil"
          className="mb-3 flex h-[500px] max-h-[80vh] w-[355px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between bg-slate-950 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-slate-950 font-extrabold text-sm">
                CF
              </span>
              <div>
                <p className="font-display text-sm font-bold leading-tight">Asistente ConstruyeFácil</p>
                <p className="text-[11px] text-amber-300">Herramientas, taladros y obra · ES</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar asistente"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-slate-900 text-white rounded-br-sm"
                      : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-2xs"
                  }`}
                >
                  {m.content}
                </div>

                {m.articles && m.articles.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {m.articles.map((a) => (
                      <a
                        key={a.url}
                        href={a.url}
                        onClick={() => trackClick(a)}
                        className="block rounded-xl border border-amber-300/70 bg-amber-50/70 p-2.5 text-xs hover:bg-amber-100/70 transition-colors"
                      >
                        <p className="font-bold text-slate-900">{a.title}</p>
                        <p className="text-[11px] text-amber-900 mt-0.5">{a.categoryName} · {a.readTime} →</p>
                      </a>
                    ))}
                  </div>
                )}

                {m.options && m.options.length > 0 && idx === messages.length - 1 && !loading && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.options.slice(0, 3).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => sendMessage(opt)}
                        className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-amber-500 hover:text-amber-800 cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="inline-block rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                Consultando especificaciones...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregunta sobre taladros, brocas o obra..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm focus:border-amber-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-40 cursor-pointer"
            >
              Enviar
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Abrir chat técnico de ConstruyeFácil"
        className="flex items-center gap-2 rounded-full bg-slate-950 px-4 py-3 text-xs sm:text-sm font-extrabold text-white shadow-xl ring-2 ring-amber-400/70 hover:bg-amber-500 hover:text-slate-950 transition-all cursor-pointer"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        <span>{open ? "Cerrar chat" : "Asesor IA Taller"}</span>
      </button>
    </div>
  );
}
