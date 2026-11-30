import { useEffect, useMemo, useRef, useState } from "react";
import logoLomasBayas from "./assets/logo-lomasbayas.png";
import { filaDeEvaluador, esLaPersona, tramosDe } from "./asignaciones.js";
import { fechaCdR } from "./estadisticas.js";
import InformeSecciones from "./InformeSecciones.jsx";
import { listarCierres } from "./compromisosLider.js";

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
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const hoyISO = iso(hoy);
  const [desde, setDesde] = useState(iso(new Date(hoy.getFullYear(), hoy.getMonth(), 1)));
  const [hasta, setHasta] = useState(hoyISO);

  function atajo(k) {
    const a = hoy.getFullYear(), m = hoy.getMonth();
    const fin = (y, mm) => iso(new Date(y, mm + 1, 0));
    if (k === "mes") { setDesde(iso(new Date(a, m, 1))); setHasta(hoyISO); }
    else if (k === "ant") { setDesde(iso(new Date(a, m - 1, 1))); setHasta(fin(a, m - 1)); }
    else if (k === "7d") { setDesde(iso(new Date(a, m, hoy.getDate() - 6))); setHasta(hoyISO); }
    else if (k === "3m") { setDesde(iso(new Date(a, m - 2, 1))); setHasta(hoyISO); }
    else if (k === "anio") { setDesde(`${a}-01-01`); setHasta(hoyISO); }
  }

  // Periodo por tipo: mes, trimestre, semestre, año o fechas libres.
  const [tipo, setTipo] = useState("fechas");
  const [pAnio, setPAnio] = useState(hoy.getFullYear());
  const [pMes, setPMes] = useState(hoy.getMonth());
  const [pTri, setPTri] = useState(Math.floor(hoy.getMonth() / 3));
  const [pSem, setPSem] = useState(Math.floor(hoy.getMonth() / 6));
  function aplicar(t, y, m, q, h) {
    const fin = (yy, mm) => iso(new Date(yy, mm + 1, 0));
    if (t === "mes") { setDesde(iso(new Date(y, m, 1))); setHasta(fin(y, m)); }
    else if (t === "tri") { setDesde(iso(new Date(y, q * 3, 1))); setHasta(fin(y, q * 3 + 2)); }
    else if (t === "sem") { setDesde(iso(new Date(y, h * 6, 1))); setHasta(fin(y, h * 6 + 5)); }
    else if (t === "anio") { setDesde(`${y}-01-01`); setHasta(`${y}-12-31`); }
  }
  const cambiar = (t, y = pAnio, m = pMes, q = pTri, h = pSem) => { setTipo(t); setPAnio(y); setPMes(m); setPTri(q); setPSem(h); aplicar(t, y, m, q, h); };
  const aniosSel = [hoy.getFullYear() - 2, hoy.getFullYear() - 1, hoy.getFullYear()];

  const rangoValido = !!desde && !!hasta && desde <= hasta;
  const meses = useMemo(() => {
    if (!rangoValido) return [];
    const out = [];
    const [ya, ym] = desde.split("-").map(Number);
    const [za, zm] = hasta.split("-").map(Number);
    for (let i = idx(ya, ym - 1); i <= idx(za, zm - 1) && out.length < 24; i++) out.push({ anio: Math.floor(i / 12), mes: i % 12 });
    return out;
  }, [desde, hasta, rangoValido]);

  const datosRef = useRef(null);
  const [exportando, setExportando] = useState(false);
  const [cierres, setCierres] = useState(new Map());
  useEffect(() => listarCierres(setCierres, () => {}), []);

  // Evaluaciones enviadas del formulario elegido: las del rango y las del periodo anterior de igual largo.
  const base = useMemo(() => (todas || []).filter((e) => e.estado === "enviada" && !e.anulada && (!formularioId || e.formularioId === formularioId)), [todas, formularioId]);
  const sumarDias = (isoF, n) => { const d = new Date(`${isoF}T12:00:00`); d.setDate(d.getDate() + n); return iso(d); };
  const evRango = useMemo(() => (rangoValido ? base.filter((e) => { const f = fechaCdR(e); return f >= desde && f <= hasta; }) : []), [base, desde, hasta, rangoValido]);
  const previo = useMemo(() => {
    if (!rangoValido) return { desde: "", hasta: "", ev: [] };
    const dias = Math.round((new Date(`${hasta}T12:00:00`) - new Date(`${desde}T12:00:00`)) / 86400000) + 1;
    const h = sumarDias(desde, -1), d = sumarDias(desde, -dias);
    return { desde: d, hasta: h, ev: base.filter((e) => { const f = fechaCdR(e); return f >= d && f <= h; }) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, desde, hasta, rangoValido]);

  const lista = useMemo(() => (asignaciones || []).filter((a) => !formularioId || a.formularioId === formularioId), [asignaciones, formularioId]);

  const filas = useMemo(() => {
    const personas = new Map();
    lista.forEach((a) =>
      tramosDe(a).flatMap((t) => t.personas || []).forEach((p) => {
        const u = (usuarios || []).find((d) => esLaPersona(p, d));
        const sinTildes = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
        const nombre = u?.nombreUsuario || p.nombre;
        // Una sola fila por persona, aunque aparezca con y sin uid o con distinta escritura.
        const k = u?.uid || p.uid || `n:${sinTildes(nombre)}`;
        const ya = [...personas.entries()].find(([kk, x]) => kk === k || sinTildes(x.nombre) === sinTildes(nombre));
        if (!ya) personas.set(k, { uid: u?.uid || p.uid, nombre, area: u?.area || "" });
      })
    );
    if (!rangoValido) return [];
    return [...personas.values()]
      .map((p) => {
        const porMes = meses.map(({ anio, mes }) => filaDeEvaluador(p, lista, todas || [], anio, mes, hoy, { desde, hasta }));
        const exigido = porMes.reduce((s, f) => s + f.exigido, 0);
        const hechas = porMes.reduce((s, f) => s + f.hechas, 0);
        const reales = porMes.reduce((s, f) => s + f.reales, 0);
        return { nombre: p.nombre, area: p.area, porMes, exigido, hechas, reales, porcentaje: pct(hechas, exigido) };
      })
      .filter((f) => f.exigido > 0)
      .sort((x, y) => (x.porcentaje ?? 999) - (y.porcentaje ?? 999) || x.nombre.localeCompare(y.nombre, "es"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lista, todas, usuarios, meses, rangoValido, desde, hasta]);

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

  const fmt = (i) => { const [y, m, d] = i.split("-"); return `${d}-${m}-${y}`; };
  const periodo = !rangoValido ? "" : `del ${fmt(desde)} al ${fmt(hasta)}`;

  const frase = general === null ? "" : `Entre el ${fmt(desde)} y el ${fmt(hasta)} se confirmaron ${hechas} de ${exigido} asignaciones exigidas (${general}%).` +
    ` ${verde} evaluador${verde === 1 ? "" : "es"} en verde, ${ambar} en ámbar y ${rojo} en rojo.` +
    (rojo ? ` Más atrasados: ${filas.filter((f) => f.porcentaje < 80).slice(0, 3).map((f) => `${f.nombre} (${f.porcentaje}%)`).join(", ")}.` : "");

  const sel = { fontFamily: "inherit", fontSize: 14, padding: "7px 8px", border: "1px solid var(--borde, #D3D1C7)", borderRadius: 8, background: "#fff" };
  const chip = { ...sel, cursor: "pointer", fontWeight: 700 };
  const th = { textAlign: "left", padding: "7px 8px", fontSize: 12, color: "#5F5E5A", borderBottom: "1px solid #D3D1C7" };
  const td = { padding: "7px 8px", fontSize: 13.5, borderBottom: "1px solid #EEECE5" };
  const num = { ...td, textAlign: "center", whiteSpace: "nowrap" };

  // Imprime en una ventana aparte para que el informe se reparta bien en varias hojas.
  function imprimir() {
    const el = document.getElementById("informe-ejecutivo");
    if (!el) return;
    const w = window.open("", "_blank");
    if (!w) return window.print();
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe ejecutivo · ${formularioNombre || "Todos los formularios"} · ${periodo}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: #2C2C2A; margin: 0; }
  table { width: 100%; border-collapse: collapse; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  h2 { margin: 2px 0; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
</style></head><body>${el.innerHTML}</body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => { w.print(); }, 300);
  }

  async function ppt() {
    if (!datosRef.current) return;
    setExportando(true);
    try {
      const { exportarPpt } = await import("./informePpt.js");
      await exportarPpt({
        formulario: formularioNombre || "Todos los formularios",
        periodo: `Del ${fmt(desde)} al ${fmt(hasta)}`,
        cump: { filas, hechas, exigido, reales, general, verde, ambar, rojo, frase },
        datos: datosRef.current,
        logoUrl: logoLomasBayas,
        nombreArchivo: `Informe-ejecutivo-${desde}_${hasta}.pptx`,
      });
    } catch (e) {
      window.alert(`No se pudo generar el PowerPoint (${e.message || e}).`);
    } finally {
      setExportando(false);
    }
  }

  function csv() {
    const cab = ["Evaluador", "Área", ...meses.map((m) => `${CORTOS[m.mes]}-${m.anio}`), "Hechas", "Exigidas", "%"];
    const l = [cab, ...filas.map((f) => [f.nombre, f.area, ...f.porMes.map((x) => (x.exigido ? `${x.hechas}/${x.exigido}` : "")), f.hechas, f.exigido, f.porcentaje ?? ""])];
    const t = l.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + t], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `informe-cumplimiento-${desde}_${hasta}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (asignaciones === null) return <p style={{ color: "var(--texto-suave)" }}>Cargando…</p>;

  return (
    <div>
      <div className="ca-card no-imprimir" style={{ marginBottom: 14, display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
        <div>
          <div className="ca-label">Periodo</div>
          <select style={sel} value={tipo} onChange={(e) => (e.target.value === "fechas" ? setTipo("fechas") : cambiar(e.target.value))}>
            <option value="fechas">Rango de fechas</option>
            <option value="mes">Mes específico</option>
            <option value="tri">Trimestre</option>
            <option value="sem">Semestre</option>
            <option value="anio">Año completo</option>
          </select>
        </div>
        {tipo === "mes" && <div><div className="ca-label">Mes</div><select style={sel} value={pMes} onChange={(e) => cambiar("mes", pAnio, Number(e.target.value))}>{MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></div>}
        {tipo === "tri" && <div><div className="ca-label">Trimestre</div><select style={sel} value={pTri} onChange={(e) => cambiar("tri", pAnio, pMes, Number(e.target.value))}>{["T1 · ene–mar", "T2 · abr–jun", "T3 · jul–sep", "T4 · oct–dic"].map((t, i) => <option key={t} value={i}>{t}</option>)}</select></div>}
        {tipo === "sem" && <div><div className="ca-label">Semestre</div><select style={sel} value={pSem} onChange={(e) => cambiar("sem", pAnio, pMes, pTri, Number(e.target.value))}>{["S1 · ene–jun", "S2 · jul–dic"].map((t, i) => <option key={t} value={i}>{t}</option>)}</select></div>}
        {tipo !== "fechas" && <div><div className="ca-label">Año</div><select style={sel} value={pAnio} onChange={(e) => cambiar(tipo, Number(e.target.value))}>{aniosSel.map((x) => <option key={x}>{x}</option>)}</select></div>}
        {tipo === "fechas" && <>
        <div>
          <div className="ca-label">Desde</div>
          <input type="date" style={sel} value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} />
        </div>
        <div>
          <div className="ca-label">Hasta</div>
          <input type="date" style={sel} value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} />
        </div>
        </>}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[["7d", "Últimos 7 días"], ["mes", "Este mes"], ["ant", "Mes anterior"], ["3m", "Últimos 3 meses"], ["anio", "Año en curso"]].map(([k, t]) => <button key={k} type="button" style={chip} onClick={() => { setTipo("fechas"); atajo(k); }}>{t}</button>)}
        </div>
        <div style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
          <button type="button" style={chip} disabled={!filas.length} onClick={csv}>⬇ CSV</button>
          <button type="button" style={chip} disabled={exportando || !rangoValido} onClick={ppt}>{exportando ? "Generando…" : "📊 PowerPoint"}</button>
          <button type="button" style={{ ...chip, background: "var(--verde, #009899)", color: "#fff", borderColor: "var(--verde, #009899)" }} disabled={!filas.length} onClick={imprimir}>🖨 Imprimir / PDF</button>
        </div>
      </div>

      {!rangoValido && <p style={{ color: "#993c1d", fontWeight: 700 }}>La fecha «Desde» debe ser anterior o igual a «Hasta».</p>}
      {meses.length >= 24 && <p style={{ color: "#ba7517", fontSize: 13 }}>Se consideran como máximo 24 meses.</p>}

      {rangoValido && (
        <div id="informe-ejecutivo" className="ca-card" style={{ padding: "18px 20px" }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase", color: "#5F5E5A" }}>Informe ejecutivo</div>
          <h2 style={{ margin: "2px 0 2px", fontSize: 20 }}>{formularioNombre || "Todos los formularios"}</h2>
          <div style={{ fontSize: 13.5, color: "#5F5E5A", marginBottom: 14, textTransform: "none" }}>{periodo}</div>

          <h3 style={{ fontSize: 15, margin: "0 0 8px" }}>1 · Cumplimiento de asignaciones</h3>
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
              <p style={{ fontSize: 11.5, color: "#888780", margin: "10px 0 0" }}>Semáforo: 95–100 % verde · 80–95 % ámbar · bajo 80 % rojo. «Hechas» cuenta hasta lo exigido; lo realizado de más se muestra entre paréntesis. Cada periodo (semana, quincena, mes o fecha programada) cuenta según el día en que cierra, dentro del rango. Lo que aún no vence no castiga.</p>
            </>
          )}
          <InformeSecciones evRango={evRango} previo={previo} base={base} desde={desde} hasta={hasta} cierres={cierres} onDatos={(d) => { datosRef.current = d; }} />
        </div>
      )}
    </div>
  );
}
