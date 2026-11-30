import { useEffect, useMemo } from "react";
import { fechaCdR, porBloque, porCriterio, compromisos as listarCompromisos, norm } from "./estadisticas.js";
import { referenciaEval } from "./referencia.js";

const CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const colorP = (p) => (p === null || p === undefined ? "#888780" : p >= 85 ? "#0f6e56" : p >= 70 ? "#ba7517" : "#993c1d"); // umbrales por defecto del formulario
const th = { textAlign: "left", padding: "6px 8px", fontSize: 12, color: "#5F5E5A", borderBottom: "1px solid #D3D1C7" };
const td = { padding: "6px 8px", fontSize: 13, borderBottom: "1px solid #EEECE5" };
const num = { ...td, textAlign: "center", whiteSpace: "nowrap" };
const h3 = { fontSize: 15, margin: "22px 0 6px", paddingTop: 12, borderTop: "2px solid #E2DFD6" };
const nota = { fontSize: 11.5, color: "#888780", margin: "6px 0 0" };
const dd = (iso) => `${iso.slice(8, 10)}-${iso.slice(5, 7)}`;
const flecha = (d) => (d === null || d === undefined ? "" : d > 0.4 ? `▲ +${d.toFixed(1)}` : d < -0.4 ? `▼ ${d.toFixed(1)}` : "＝");
const colorFlecha = (d, bajaEsBueno = false) => (d === null || d === undefined || Math.abs(d) <= 0.4 ? "#888780" : (d > 0) !== bajaEsBueno ? "#0f6e56" : "#993c1d");

function Spark({ valores, w = 90, h = 24 }) {
  const v = valores.filter((x) => x !== null);
  if (v.length < 2) return <span style={{ color: "#B4B2A9" }}>—</span>;
  const min = Math.min(...v, 0), max = Math.max(...v, 100);
  const pts = valores.map((x, i) => (x === null ? null : [(i * (w - 6)) / Math.max(1, valores.length - 1) + 3, h - 3 - ((x - min) / (max - min || 1)) * (h - 6)])).filter(Boolean);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#009899" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.6" fill="#009899" />
    </svg>
  );
}

/** Secciones del informe ejecutivo que salen de las evaluaciones enviadas en el rango. */
export default function InformeSecciones({ evRango, previo, base, desde, hasta, cierres, onDatos = null }) {
  // ── Evolución por dimensión ─────────────────────────────────────────
  const evolucion = useMemo(() => {
    if (!evRango.length) return null;
    const fechas = evRango.map(fechaCdR).sort();
    const dias = Math.round((new Date(`${fechas[fechas.length - 1]}T12:00:00`) - new Date(`${fechas[0]}T12:00:00`)) / 86400000);
    const semanal = dias <= 70;
    const lunes = (iso) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const grupos = new Map();
    evRango.forEach((e) => { const f = fechaCdR(e); const k = semanal ? lunes(f) : f.slice(0, 7); grupos.set(k, [...(grupos.get(k) || []), e]); });
    let claves = [...grupos.keys()].sort();
    if (claves.length > 12) claves = claves.slice(-12);
    const cols = claves.map((k) => ({ k, etiqueta: semanal ? dd(k) : `${CORTOS[Number(k.slice(5, 7)) - 1]} ${k.slice(2, 4)}`, mapa: new Map(porBloque(grupos.get(k)).map((b) => [b.clave, b.promedio])), n: grupos.get(k).length }));
    const total = porBloque(evRango);
    const antes = new Map(porBloque(previo.ev).map((b) => [b.clave, b.promedio]));
    const filas = total.map((b) => ({ nombre: b.clave, prom: b.promedio, n: b.n, serie: cols.map((c) => (c.mapa.has(b.clave) ? c.mapa.get(b.clave) : null)), delta: antes.has(b.clave) ? Math.round((b.promedio - antes.get(b.clave)) * 10) / 10 : null, antes: antes.get(b.clave) ?? null }))
      .sort((a, b) => a.prom - b.prom);
    return { cols, filas, semanal };
  }, [evRango, previo]);

  // ── Top 5 preguntas con mayor brecha ───────────────────────────────
  const brechas = useMemo(() => {
    if (!evRango.length) return [];
    const antes = new Map(porCriterio(previo.ev).map((c) => [c.codigo, c.cumplimiento]));
    const lideresPorCriterio = new Map();
    evRango.forEach((e) => (e.formulario?.bloques || []).forEach((b) => b.criterios.forEach((c) => {
      const r = e.respuestas?.[c.codigo];
      if (!r || r.nivel === "NA" || r.nivel === "" || r.nivel === undefined || Number(r.nivel) >= 2) return;
      const s = lideresPorCriterio.get(c.codigo) || new Set();
      s.add(norm(e.lider) || "(sin líder)");
      lideresPorCriterio.set(c.codigo, s);
    })));
    return porCriterio(evRango)
      .map((c) => ({ ...c, brecha: Math.round((100 - c.cumplimiento) * 10) / 10, lideres: (lideresPorCriterio.get(c.codigo) || new Set()).size, delta: antes.has(c.codigo) ? Math.round((c.cumplimiento - antes.get(c.codigo)) * 10) / 10 : null }))
      .filter((c) => c.brecha > 0)
      .sort((a, b) => b.brecha - a.brecha || b.n - a.n)
      .slice(0, 5);
  }, [evRango, previo]);

  // ── Compromisos de los líderes ─────────────────────────────────────
  const comp = useMemo(() => {
    const todos = listarCompromisos(base).filter((c) => c.fechaCdR >= desde && c.fechaCdR <= hasta);
    const filas = todos.map((c) => {
      const cierre = cierres.get(c.id);
      let estado = c.estado;
      if (cierre?.estado === "ejecutado") estado = "Ejecutado";
      else if (cierre?.estado === "rechazado") estado = "Rechazado";
      return { ...c, estado };
    });
    const cuenta = (...es) => filas.filter((c) => es.includes(c.estado)).length;
    const porLider = new Map();
    filas.forEach((c) => {
      const k = norm(c.lider) || "(sin líder)";
      const g = porLider.get(k) || { lider: c.lider || "(sin líder)", total: 0, ok: 0, venc: 0, pend: 0 };
      g.total += 1;
      if (["Ejecutado", "Cumplido"].includes(c.estado)) g.ok += 1;
      else if (c.estado === "Vencido" || c.estado === "No cumplido") g.venc += 1;
      else if (c.estado === "Pendiente" || c.estado === "Parcial") g.pend += 1;
      porLider.set(k, g);
    });
    return {
      filas, total: filas.length,
      ok: cuenta("Ejecutado", "Cumplido"), parcial: cuenta("Parcial"), pend: cuenta("Pendiente"), venc: cuenta("Vencido"), noc: cuenta("No cumplido"), rech: cuenta("Rechazado"),
      lideres: [...porLider.values()].sort((a, b) => b.venc - a.venc || b.total - a.total),
      vencidos: filas.filter((c) => c.estado === "Vencido" || c.estado === "No cumplido").slice(0, 8),
    };
  }, [base, desde, hasta, cierres]);

  // ── Oportunidades de mejora y fortalezas ───────────────────────────
  const opor = useMemo(() => {
    const contar = (campo) => {
      const m = new Map();
      evRango.forEach((e) => (e.feedback?.[campo] || []).forEach((x) => {
        const k = (x.criterio || "").trim() || "(sin criterio)";
        const g = m.get(k) || { criterio: k, n: 0, lideres: new Map() };
        g.n += 1;
        const l = norm(e.lider) || "(sin líder)";
        g.lideres.set(l, { nombre: e.lider || "(sin líder)", n: (g.lideres.get(l)?.n || 0) + 1 });
        m.set(k, g);
      }));
      return [...m.values()].sort((a, b) => b.n - a.n);
    };
    const o = contar("oportunidades");
    const repetidas = [];
    o.forEach((g) => [...g.lideres.values()].filter((l) => l.n >= 2).forEach((l) => repetidas.push({ criterio: g.criterio, lider: l.nombre, n: l.n })));
    return { oportunidades: o, fortalezas: contar("fortalezas"), repetidas: repetidas.sort((a, b) => b.n - a.n).slice(0, 6), total: o.reduce((s, g) => s + g.n, 0) };
  }, [evRango]);

  // ── Feedback de la reunión ─────────────────────────────────────────
  const fb = useMemo(() => {
    const con = evRango.filter((e) => (e.feedback?.reunion || "").trim()).sort((a, b) => fechaCdR(b).localeCompare(fechaCdR(a)));
    const porReunion = new Map();
    evRango.forEach((e) => {
      const k = referenciaEval(e, "") || "(sin reunión)";
      const g = porReunion.get(k) || { reunion: k, sesiones: 0, conFb: 0 };
      g.sesiones += 1;
      if ((e.feedback?.reunion || "").trim()) g.conFb += 1;
      porReunion.set(k, g);
    });
    return { sesiones: evRango.length, conFb: con.length, citas: con.slice(0, 5), porReunion: [...porReunion.values()].sort((a, b) => b.sesiones - a.sesiones).slice(0, 8) };
  }, [evRango]);

  const indiceGen = evRango.length ? Math.round((evRango.reduce((s, e) => s + (e.resultado?.indice ?? 0), 0) / evRango.length) * 10) / 10 : null;
  // Entrega lo calculado al informe (para exportarlo a PowerPoint sin recalcular).
  useEffect(() => {
    if (!onDatos) return;
    onDatos({
      evolucion, brechas, comp, opor, indice: indiceGen, nEval: evRango.length,
      fb: { sesiones: fb.sesiones, conFb: fb.conFb, citas: fb.citas.map((e) => ({ lider: e.lider, referencia: referenciaEval(e, ""), fecha: dd(fechaCdR(e)), texto: (e.feedback.reunion || "").trim() })) },
    });
  });

  const sinDatos = <p style={{ color: "var(--texto-suave)", fontSize: 13.5 }}>Sin evaluaciones enviadas en este periodo.</p>;
  const indice = evRango.length ? Math.round((evRango.reduce((s, e) => s + (e.resultado?.indice ?? 0), 0) / evRango.length) * 10) / 10 : null;
  const indicePrevio = previo.ev.length ? Math.round((previo.ev.reduce((s, e) => s + (e.resultado?.indice ?? 0), 0) / previo.ev.length) * 10) / 10 : null;

  return (
    <div>
      {/* Resultado de las evaluaciones */}
      <h3 style={h3}>2 · Evolución por dimensión</h3>
      {!evolucion ? sinDatos : (
        <>
          <p style={{ fontSize: 13.5, margin: "0 0 8px" }}>
            {evRango.length} evaluaciones enviadas · índice promedio <b style={{ color: colorP(indice) }}>{indice}%</b>
            {indicePrevio !== null && <> (periodo anterior {dd(previo.desde)} al {dd(previo.hasta)}: {indicePrevio}% <b style={{ color: colorFlecha(indice - indicePrevio) }}>{flecha(Math.round((indice - indicePrevio) * 10) / 10)}</b>)</>}.
            {evolucion.filas.length > 1 && <> Más débil: <b>{evolucion.filas[0].nombre}</b> ({evolucion.filas[0].prom}%). Más fuerte: <b>{evolucion.filas[evolucion.filas.length - 1].nombre}</b> ({evolucion.filas[evolucion.filas.length - 1].prom}%).</>}
          </p>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={th}>Dimensión</th>
                  {evolucion.cols.map((c) => <th key={c.k} style={{ ...th, textAlign: "center" }}>{c.etiqueta}</th>)}
                  <th style={{ ...th, textAlign: "center" }}>Tendencia</th>
                  <th style={{ ...th, textAlign: "center" }}>Promedio</th>
                  <th style={{ ...th, textAlign: "center" }}>vs anterior</th>
                </tr>
              </thead>
              <tbody>
                {evolucion.filas.map((f) => (
                  <tr key={f.nombre}>
                    <td style={{ ...td, fontWeight: 700 }}>{f.nombre}</td>
                    {f.serie.map((v, i) => <td key={i} style={{ ...num, color: colorP(v) }}>{v === null ? "—" : `${v}%`}</td>)}
                    <td style={num}><Spark valores={f.serie} /></td>
                    <td style={{ ...num, fontWeight: 800, color: colorP(f.prom) }}>{f.prom}%</td>
                    <td style={{ ...num, fontWeight: 700, color: colorFlecha(f.delta) }}>{f.delta === null ? "—" : flecha(f.delta)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={nota}>Promedio del puntaje de cada dimensión por {evolucion.semanal ? "semana (inicio lunes)" : "mes"}. Semáforo: 85 % o más verde · 70–85 % ámbar · bajo 70 % rojo. «vs anterior» compara con un periodo de igual largo justo antes (puntos porcentuales).</p>
        </>
      )}

      <h3 style={h3}>3 · Top 5 de preguntas con mayor brecha</h3>
      {brechas.length === 0 ? sinDatos : (
        <>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><th style={th}>#</th><th style={th}>Pregunta</th><th style={th}>Dimensión</th><th style={{ ...th, textAlign: "center" }}>Logro</th><th style={{ ...th, textAlign: "center" }}>Brecha</th><th style={{ ...th, textAlign: "center" }}>Con 0 pts</th><th style={{ ...th, textAlign: "center" }}>Líderes afectados</th><th style={{ ...th, textAlign: "center" }}>vs anterior</th></tr></thead>
              <tbody>
                {brechas.map((c, i) => (
                  <tr key={c.codigo}>
                    <td style={{ ...td, fontWeight: 800 }}>{i + 1}</td>
                    <td style={{ ...td, fontWeight: 700 }}>{c.clave}{c.critico ? <span style={{ color: "#993c1d", fontSize: 11.5 }}> · crítico</span> : null}</td>
                    <td style={td}>{c.bloque}</td>
                    <td style={{ ...num, color: colorP(c.cumplimiento) }}>{c.cumplimiento}%</td>
                    <td style={{ ...num, fontWeight: 800, color: "#993c1d" }}>{c.brecha} pts</td>
                    <td style={num}>{c.pctCero}%</td>
                    <td style={num}>{c.lideres}</td>
                    <td style={{ ...num, fontWeight: 700, color: colorFlecha(c.delta) }}>{c.delta === null ? "—" : flecha(c.delta)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={nota}>Brecha = 100 % menos el logro promedio de la pregunta (2 = 100 %, 1 = 50 %, 0 = 0 %; N/A no cuenta). «Líderes afectados» = líderes distintos con la pregunta bajo el máximo.</p>
        </>
      )}

      <h3 style={h3}>4 · Compromisos de los líderes</h3>
      {comp.total === 0 ? <p style={{ color: "var(--texto-suave)", fontSize: 13.5 }}>No hay compromisos de mejora registrados en este periodo.</p> : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8, marginBottom: 10 }}>
            {[["Compromisos", comp.total, undefined], ["Cumplidos", comp.ok, "#0f6e56"], ["Parciales", comp.parcial, "#ba7517"], ["Pendientes", comp.pend, undefined], ["Vencidos / no cumplidos", comp.venc + comp.noc, comp.venc + comp.noc ? "#993c1d" : undefined], ["Rechazados", comp.rech, undefined]].map(([t, v, c]) => (
              <div key={t} style={{ border: "1px solid #E2DFD6", borderRadius: 10, padding: "7px 10px" }}><div style={{ fontSize: 11.5, color: "#5F5E5A", fontWeight: 700 }}>{t}</div><div style={{ fontSize: 22, fontWeight: 800, color: c }}>{v}</div></div>
            ))}
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={th}>Líder</th><th style={{ ...th, textAlign: "center" }}>Compromisos</th><th style={{ ...th, textAlign: "center" }}>Cumplidos</th><th style={{ ...th, textAlign: "center" }}>Pendientes</th><th style={{ ...th, textAlign: "center" }}>Vencidos</th></tr></thead>
            <tbody>{comp.lideres.map((l) => <tr key={l.lider}><td style={{ ...td, fontWeight: 700 }}>{l.lider}</td><td style={num}>{l.total}</td><td style={{ ...num, color: "#0f6e56" }}>{l.ok}</td><td style={num}>{l.pend}</td><td style={{ ...num, color: l.venc ? "#993c1d" : undefined, fontWeight: l.venc ? 800 : 400 }}>{l.venc}</td></tr>)}</tbody>
          </table>
          {comp.vencidos.length > 0 && (
            <>
              <div style={{ fontSize: 12.5, fontWeight: 800, margin: "10px 0 4px" }}>Vencidos o no cumplidos</div>
              {comp.vencidos.map((c) => <div key={c.id} style={{ fontSize: 13, padding: "4px 0", borderBottom: "1px solid #EEECE5" }}><b>{c.lider}</b> · {c.accion} <span style={{ color: "#888780" }}>· plazo {c.fecha ? `${c.fecha.slice(8, 10)}-${c.fecha.slice(5, 7)}` : "sin fecha"} · {c.responsable}</span></div>)}
            </>
          )}
        </>
      )}

      <h3 style={h3}>5 · Oportunidades de mejora y fortalezas</h3>
      {opor.total === 0 && opor.fortalezas.length === 0 ? sinDatos : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: "#ba7517", marginBottom: 4 }}>Oportunidades más frecuentes ({opor.total})</div>
            {opor.oportunidades.slice(0, 5).map((g) => <div key={g.criterio} style={{ fontSize: 13, padding: "3px 0", borderBottom: "1px solid #EEECE5" }}>{g.criterio} <b style={{ float: "right" }}>{g.n}</b></div>)}
            {opor.repetidas.length > 0 && <>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: "#993c1d", margin: "10px 0 4px" }}>Se repiten en el mismo líder</div>
              {opor.repetidas.map((r, i) => <div key={i} style={{ fontSize: 13, padding: "3px 0" }}><b>{r.lider}</b> · {r.criterio} <span style={{ color: "#993c1d", fontWeight: 700 }}>×{r.n}</span></div>)}
            </>}
          </div>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: "#0f6e56", marginBottom: 4 }}>Fortalezas más frecuentes</div>
            {opor.fortalezas.slice(0, 5).map((g) => <div key={g.criterio} style={{ fontSize: 13, padding: "3px 0", borderBottom: "1px solid #EEECE5" }}>{g.criterio} <b style={{ float: "right" }}>{g.n}</b></div>)}
            {opor.fortalezas.length === 0 && <div style={{ fontSize: 13, color: "#888780" }}>Sin fortalezas registradas.</div>}
          </div>
        </div>
      )}

      <h3 style={h3}>6 · Feedback de la reunión</h3>
      {fb.sesiones === 0 ? sinDatos : (
        <>
          <p style={{ fontSize: 13.5, margin: "0 0 8px" }}>{fb.sesiones} sesiones en el periodo; {fb.conFb} con feedback de la reunión escrito ({fb.sesiones ? Math.round((fb.conFb * 100) / fb.sesiones) : 0}%).</p>
          {fb.porReunion.length > 0 && (
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 8 }}>
              <thead><tr><th style={th}>Reunión</th><th style={{ ...th, textAlign: "center" }}>Sesiones</th><th style={{ ...th, textAlign: "center" }}>Con feedback</th></tr></thead>
              <tbody>{fb.porReunion.map((r) => <tr key={r.reunion}><td style={{ ...td, fontWeight: 700 }}>{r.reunion}</td><td style={num}>{r.sesiones}</td><td style={num}>{r.conFb}</td></tr>)}</tbody>
            </table>
          )}
          {fb.citas.map((e) => (
            <div key={e.id} style={{ borderLeft: "3px solid #009899", background: "#F6F9F8", borderRadius: 6, padding: "6px 10px", margin: "6px 0", fontSize: 13 }}>
              <div style={{ fontSize: 12, color: "#5F5E5A", marginBottom: 2 }}><b>{e.lider || "—"}</b> · {referenciaEval(e, "")} · {dd(fechaCdR(e))} · emitió {e.evaluadorNombre || "—"}</div>
              <div style={{ whiteSpace: "pre-wrap" }}>{(e.feedback.reunion || "").trim().slice(0, 320)}{(e.feedback.reunion || "").trim().length > 320 ? "…" : ""}</div>
            </div>
          ))}
          {fb.conFb === 0 && <p style={{ color: "var(--texto-suave)", fontSize: 13 }}>Ninguna sesión del periodo tiene feedback de la reunión escrito.</p>}
        </>
      )}
    </div>
  );
}
