import { useMemo, useState } from "react";
import { filaDeEvaluador, esLaPersona, tramosDe } from "./asignaciones.js";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// Semáforo: 95–100 verde · 80–95 ámbar · bajo 80 rojo (igual que el resto de la app).
const colorP = (p) => (p === null || p === undefined ? "#888780" : p >= 95 ? "#0f6e56" : p >= 80 ? "#ba7517" : "#993c1d");
const pct = (h, e) => (e > 0 ? Math.round((h / e) * 100) : null);
const idx = (anio, mes) => anio * 12 + mes;

/**
 * Informe ejecutivo · Sección 1: cumplimiento de asignaciones (confirmaciones hechas / exigidas)
 * en un rango de meses. Usa la misma cuenta que «Plan de evaluadores», así que las cifras coinciden.
 */
export default function InformeEjecutivo({ asignaciones, todas, usuarios, formularioId = "", formularioNombre = "" }) {
  const hoy = new Date();
  const [desde, setDesde] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
  const [hasta, setHasta] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
  const anios = [hoy.getFullYear() - 1, hoy.getFullYear()];

  function atajo(k) {
    const a = hoy.getFullYear(), m = hoy.getMonth();
    const d = (n) => { const x = new Date(a, m - n, 1); return { anio: x.getFullYear(), mes: x.getMonth() }; };
    if (k === "mes") { setDesde(d(0)); setHasta(d(0)); }
    else if (k === "ant") { setDesde(d(1)); setHasta(d(1)); }
    else if (k === "3m") { setDesde(d(2)); setHasta(d(0)); }
    else if (k === "anio") { setDesde({ anio: a, mes: 0 }); setHasta(d(0)); }
  }

  const meses = useMemo(() => {
    const out = [];
    for (let i = idx(desde.anio, desde.mes); i <= idx(hasta.anio, hasta.mes) && out.length < 24; i++) out.push({ anio: Math.floor(i / 12), mes: i % 12 });
    return out;
  }, [desde, hasta]);
  const rangoValido = idx(desde.anio, desde.mes) <= idx(hasta.anio, hasta.mes);

  const lista = useMemo(() => (asignaciones || []).filter((a) => !formularioId || a.formularioId === formularioId), [asignaciones, formularioId]);

  const filas = useMemo(() => {
    const personas = new Map();
    lista.forEach((a) =>
      tramosDe(a).flatMap((t) => t.personas || []).forEach((p) => {
        const u = (usuarios || []).find((d) => esLaPersona(p, d));
        const k = p.uid || `n:${p.nombre}`;
        if (!personas.has(k)) personas.set(k, { uid: p.uid, nombre: u?.nombreUsuario || p.nombre, area: u?.area || "" });
      })
    );
    if (!rangoValido) return [];
    return [...personas.values()]
      .map((p) => {
        const porMes = meses.map(({ anio, mes }) => filaDeEvaluador(p, lista, todas || [], anio, mes, hoy));
        const exigido = porMes.reduce((s, f) => s + f.exigido, 0);
        const hechas = porMes.reduce((s, f) => s + f.hechas, 0);
        const reales = porMes.reduce((s, f) => s + f.reales, 0);
        return { nombre: p.nombre, area: p.area, porMes, exigido, hechas, reales, porcentaje: pct(hechas, exigido) };
      })
      .filter((f) => f.exigido > 0)
      .sort((x, y) => (x.porcentaje ?? 999) - (y.porcentaje ?? 999) || x.nombre.localeCompare(y.nombre, "es"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lista, todas, usuarios, meses, rangoValido]);

  const exigido = filas.reduce((s, f) => s + f.exigido, 0);
  const hechas = filas.reduce((s, f) => s + f.hechas, 0);
  const reales = filas.reduce((s, f) => s + f.reales, 0);
  const general = pct(hechas, exigido);
  const verde = filas.filter((f) => (f.porcentaje ?? 0) >= 95).length;
  const ambar = filas.filter((f) => f.porcentaje !== null && f.porcentaje >= 80 && f.porcentaje < 95).length;
  const rojo = filas.filter((f) => f.porcentaje !== null && f.porcentaje < 80).length;
  const totalMes = meses.map((_, i) => {
    const e = filas.reduce((s, f) => s + f.porMes[i].exigido, 0);
    const h = filas.reduce((s, f) => s + f.porMes[i].hechas, 0);
    return { e, h, p: pct(h, e) };
  });

  const etiquetaMes = ({ anio, mes }) => `${MESES[mes]} ${anio}`;
  const periodo = !rangoValido ? "" : meses.length === 1 ? etiquetaMes(meses[0]) : `${etiquetaMes(meses[0])} – ${etiquetaMes(meses[meses.length - 1])}`;

  const frase = general === null ? "" : `En ${periodo} se confirmaron ${hechas} de ${exigido} asignaciones exigidas (${general}%).` +
    ` ${verde} evaluador${verde === 1 ? "" : "es"} en verde, ${ambar} en ámbar y ${rojo} en rojo.` +
    (rojo ? ` Más atrasados: ${filas.filter((f) => f.porcentaje < 80).slice(0, 3).map((f) => `${f.nombre} (${f.porcentaje}%)`).join(", ")}.` : "");

  const sel = { fontFamily: "inherit", fontSize: 14, padding: "7px 8px", border: "1px solid var(--borde, #D3D1C7)", borderRadius: 8, background: "#fff" };
  const chip = { ...sel, cursor: "pointer", fontWeight: 700 };
  const th = { textAlign: "left", padding: "7px 8px", fontSize: 12, color: "#5F5E5A", borderBottom: "1px solid #D3D1C7" };
  const td = { padding: "7px 8px", fontSize: 13.5, borderBottom: "1px solid #EEECE5" };
  const num = { ...td, textAlign: "center", whiteSpace: "nowrap" };

  function csv() {
    const cab = ["Evaluador", "Área", ...meses.map((m) => `${CORTOS[m.mes]}-${m.anio}`), "Hechas", "Exigidas", "%"];
    const l = [cab, ...filas.map((f) => [f.nombre, f.area, ...f.porMes.map((x) => (x.exigido ? `${x.hechas}/${x.exigido}` : "")), f.hechas, f.exigido, f.porcentaje ?? ""])];
    const t = l.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + t], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `informe-cumplimiento-${desde.anio}-${desde.mes + 1}_${hasta.anio}-${hasta.mes + 1}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (asignaciones === null) return <p style={{ color: "var(--texto-suave)" }}>Cargando…</p>;

  return (
    <div>
      <style>{`@media print { body * { visibility: hidden !important; } #informe-ejecutivo, #informe-ejecutivo * { visibility: visible !important; } #informe-ejecutivo { position: absolute; left: 0; top: 0; width: 100%; } .no-imprimir { display: none !important; } }`}</style>
      <div className="ca-card no-imprimir" style={{ marginBottom: 14, display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
        <div>
          <div className="ca-label">Desde</div>
          <select style={sel} value={desde.mes} onChange={(e) => setDesde({ ...desde, mes: Number(e.target.value) })}>{MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>{" "}
          <select style={sel} value={desde.anio} onChange={(e) => setDesde({ ...desde, anio: Number(e.target.value) })}>{anios.map((x) => <option key={x}>{x}</option>)}</select>
        </div>
        <div>
          <div className="ca-label">Hasta</div>
          <select style={sel} value={hasta.mes} onChange={(e) => setHasta({ ...hasta, mes: Number(e.target.value) })}>{MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>{" "}
          <select style={sel} value={hasta.anio} onChange={(e) => setHasta({ ...hasta, anio: Number(e.target.value) })}>{anios.map((x) => <option key={x}>{x}</option>)}</select>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[["mes", "Este mes"], ["ant", "Mes anterior"], ["3m", "Últimos 3 meses"], ["anio", "Año en curso"]].map(([k, t]) => <button key={k} type="button" style={chip} onClick={() => atajo(k)}>{t}</button>)}
        </div>
        <div style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
          <button type="button" style={chip} disabled={!filas.length} onClick={csv}>⬇ CSV</button>
          <button type="button" style={{ ...chip, background: "var(--verde, #009899)", color: "#fff", borderColor: "var(--verde, #009899)" }} disabled={!filas.length} onClick={() => window.print()}>🖨 Imprimir / PDF</button>
        </div>
      </div>

      {!rangoValido && <p style={{ color: "#993c1d", fontWeight: 700 }}>El mes «Desde» debe ser anterior o igual al «Hasta».</p>}
      {meses.length >= 24 && <p style={{ color: "#ba7517", fontSize: 13 }}>Se muestran como máximo 24 meses.</p>}

      {rangoValido && (
        <div id="informe-ejecutivo" className="ca-card" style={{ padding: "18px 20px" }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase", color: "#5F5E5A" }}>Informe ejecutivo · Cumplimiento de asignaciones</div>
          <h2 style={{ margin: "2px 0 2px", fontSize: 20 }}>{formularioNombre || "Todos los formularios"}</h2>
          <div style={{ fontSize: 13.5, color: "#5F5E5A", marginBottom: 14, textTransform: "capitalize" }}>{periodo}</div>

          {filas.length === 0 ? (
            <p style={{ color: "var(--texto-suave)" }}>No hay asignaciones con exigencia en este periodo.</p>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10, marginBottom: 12 }}>
                {[
                  ["Cumplimiento", general === null ? "—" : `${general}%`, colorP(general)],
                  ["Confirmaciones hechas", `${hechas} / ${exigido}`, undefined],
                  ["Realizadas en total", reales, undefined],
                  ["Evaluadores en verde", verde, "#0f6e56"],
                  ["En ámbar", ambar, ambar ? "#ba7517" : undefined],
                  ["En rojo", rojo, rojo ? "#993c1d" : undefined],
                ].map(([t, v, c]) => (
                  <div key={t} style={{ border: "1px solid #E2DFD6", borderRadius: 10, padding: "9px 12px" }}>
                    <div style={{ fontSize: 11.5, color: "#5F5E5A", fontWeight: 700 }}>{t}</div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: c }}>{v}</div>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 14, margin: "0 0 14px" }}>{frase}</p>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th style={th}>Evaluador</th>
                      <th style={th}>Área</th>
                      {meses.length > 1 && meses.map((m) => <th key={idx(m.anio, m.mes)} style={{ ...th, textAlign: "center", textTransform: "capitalize" }}>{CORTOS[m.mes]} {String(m.anio).slice(2)}</th>)}
                      <th style={{ ...th, textAlign: "center" }}>Hechas / exigidas</th>
                      <th style={{ ...th, textAlign: "center" }}>%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map((f) => (
                      <tr key={f.nombre}>
                        <td style={{ ...td, fontWeight: 700 }}>{f.nombre}</td>
                        <td style={td}>{f.area}</td>
                        {meses.length > 1 && f.porMes.map((x, i) => <td key={i} style={{ ...num, color: x.exigido ? colorP(pct(x.hechas, x.exigido)) : "#B4B2A9" }}>{x.exigido ? `${x.hechas}/${x.exigido}` : "—"}</td>)}
                        <td style={num}><b>{f.hechas} / {f.exigido}</b>{f.reales > f.hechas ? <span style={{ color: "#5F5E5A", fontSize: 11.5 }}> ({f.reales} hechas)</span> : null}</td>
                        <td style={{ ...num, fontWeight: 800, color: colorP(f.porcentaje) }}>{f.porcentaje === null ? "—" : `${f.porcentaje}%`}</td>
                      </tr>
                    ))}
                    <tr>
                      <td style={{ ...td, fontWeight: 800 }} colSpan={2}>Total</td>
                      {meses.length > 1 && totalMes.map((x, i) => <td key={i} style={{ ...num, fontWeight: 800 }}>{x.e ? `${x.h}/${x.e}` : "—"}</td>)}
                      <td style={{ ...num, fontWeight: 800 }}>{hechas} / {exigido}</td>
                      <td style={{ ...num, fontWeight: 800, color: colorP(general) }}>{general === null ? "—" : `${general}%`}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p style={{ fontSize: 11.5, color: "#888780", margin: "10px 0 0" }}>Semáforo: 95–100 % verde · 80–95 % ámbar · bajo 80 % rojo. «Hechas» cuenta hasta lo exigido; lo realizado de más se muestra entre paréntesis. El mes en curso no castiga antes de tiempo.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
