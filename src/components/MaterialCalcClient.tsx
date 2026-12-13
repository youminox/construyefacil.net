"use client";

import { useState } from "react";

type TaskMode = "concreto" | "ceramica" | "pintura" | "muro_ladrillo";

export default function MaterialCalcClient() {
  const [mode, setMode] = useState<TaskMode>("concreto");
  const [area, setArea] = useState(20);
  const [thicknessCm, setThicknessCm] = useState(10);
  const [wastePct, setWastePct] = useState(10);
  const [coats, setCoats] = useState(2);

  const safeArea = Math.max(1, Number(area) || 1);
  const safeThick = Math.max(1, Number(thicknessCm) || 5);
  const mult = 1 + (Math.max(0, Number(wastePct) || 0) / 100);

  // 1. Concreto 1:2:3 (~210 kg/cm2): por m3 -> ~8.2 sacos 42.5kg cemento, 0.56 m3 arena, 0.84 m3 grava
  const volM3 = safeArea * (safeThick / 100) * mult;
  const cementBags = Math.ceil(volM3 * 8.2);
  const sandM3 = (volM3 * 0.56).toFixed(2);
  const gravelM3 = (volM3 * 0.84).toFixed(2);

  // 2. Cerámica / porcelanato (cajas estándar ~1.44 m2, pegamento ~5 kg/m2 -> sacos 25kg)
  const tileM2 = safeArea * mult;
  const tileBoxes = Math.ceil(tileM2 / 1.44);
  const adhesiveBags = Math.ceil((tileM2 * 5) / 25);
  const groutKg = Math.ceil(tileM2 * 0.45);

  // 3. Pintura acrílica (rendimiento medio 10 m2/litro por mano)
  const paintLiters = Math.ceil(((safeArea * coats) / 10) * mult);
  const primerLiters = Math.ceil((safeArea / 12) * mult);

  // 4. Muro ladrillo King Kong / hueco estándar (~38 ladrillos/m2 en soga, ~0.03 m3 mortero/m2)
  const bricks = Math.ceil(safeArea * 38 * mult);
  const mortarBags = Math.ceil(safeArea * 0.24 * mult);
  const mortarSand = (safeArea * 0.032 * mult).toFixed(2);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { id: "concreto" as const, label: "Piso / Losa de Concreto" },
          { id: "ceramica" as const, label: "Cerámica / Porcelanato" },
          { id: "pintura" as const, label: "Pintura de Paredes" },
          { id: "muro_ladrillo" as const, label: "Muro de Ladrillos" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setMode(t.id)}
            className={`rounded-2xl border px-3.5 py-3 text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              mode === t.id
                ? "border-slate-950 bg-slate-950 text-amber-400 shadow-md"
                : "border-slate-200 bg-white text-slate-700 hover:border-amber-400"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <label className="block">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
            Superficie total (m²)
          </span>
          <input
            type="number"
            min={1}
            max={5000}
            value={area}
            onChange={(e) => setArea(Number(e.target.value))}
            className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-display text-lg font-bold text-slate-900 focus:border-amber-500 focus:outline-none"
          />
        </label>

        {mode === "concreto" && (
          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Espesor (cm)
            </span>
            <input
              type="number"
              min={3}
              max={60}
              value={thicknessCm}
              onChange={(e) => setThicknessCm(Number(e.target.value))}
              className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-display text-lg font-bold text-slate-900 focus:border-amber-500 focus:outline-none"
            />
          </label>
        )}

        {mode === "pintura" && (
          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Número de manos
            </span>
            <select
              value={coats}
              onChange={(e) => setCoats(Number(e.target.value))}
              className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-display text-lg font-bold text-slate-900 focus:border-amber-500 focus:outline-none"
            >
              <option value={1}>1 mano (retoque)</option>
              <option value={2}>2 manos (estándar)</option>
              <option value={3}>3 manos (color oscuro / pared nueva)</option>
            </select>
          </label>
        )}

        <label className="block">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
            Margen de merma (%)
          </span>
          <input
            type="number"
            min={0}
            max={30}
            value={wastePct}
            onChange={(e) => setWastePct(Number(e.target.value))}
            className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-display text-lg font-bold text-slate-900 focus:border-amber-500 focus:outline-none"
          />
        </label>
      </div>

      <div className="rounded-3xl bg-slate-950 p-6 sm:p-8 text-white shadow-xl">
        <p className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
          Estimación técnica (incluye {wastePct}% de merma)
        </p>

        {mode === "concreto" && (
          <dl className="mt-4 grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Volumen total</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-white">{volM3.toFixed(2)} m³</dd>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Cemento (sacos 42.5 kg)</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-amber-400">{cementBags} sacos</dd>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Arena gruesa</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-white">{sandM3} m³</dd>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Piedra / grava</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-white">{gravelM3} m³</dd>
            </div>
          </dl>
        )}

        {mode === "ceramica" && (
          <dl className="mt-4 grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Área a comprar</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-white">{tileM2.toFixed(1)} m²</dd>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Cajas aprox. (1.44 m²)</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-amber-400">{tileBoxes} cajas</dd>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Pegamento (sacos 25 kg)</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-white">{adhesiveBags} sacos</dd>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Fragua / lechada</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-white">{groutKg} kg</dd>
            </div>
          </dl>
        )}

        {mode === "pintura" && (
          <dl className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Pintura total ({coats} manos)</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-amber-400">{paintLiters} litros</dd>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Sellador / imprimación</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-white">{primerLiters} litros</dd>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Equivalente en galones</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-sky-400">
                {Math.ceil(paintLiters / 3.785)} galones
              </dd>
            </div>
          </dl>
        )}

        {mode === "muro_ladrillo" && (
          <dl className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Ladrillos estimados</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-amber-400">{bricks} unidades</dd>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Cemento para mortero</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-white">{mortarBags} sacos</dd>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 border border-white/10">
              <dt className="text-xs text-slate-400">Arena gruesa</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-white">{mortarSand} m³</dd>
            </div>
          </dl>
        )}

        <p className="mt-5 text-xs text-slate-400">
          * Cálculo orientativo basado en dosificaciones estándar de obra civil (concreto 1:2:3, rendimiento medio de pintura 10 m²/L y doble encolado estándar). Para estructuras portantes consulta siempre a un ingeniero civil.
        </p>
      </div>
    </div>
  );
}
