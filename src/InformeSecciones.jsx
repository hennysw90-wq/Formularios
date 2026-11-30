import { useEffect, useMemo } from "react";
import { fechaCdR, porBloque, porCriterio, compromisos as listarCompromisos, norm } from "./estadisticas.js";
import { referenciaEval } from "./referencia.js";
import { MOTIVOS_RECHAZO } from "./compromisosLider.js";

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

/** Agrupa las evaluaciones por cada fecha de medición (si son pocas), o por semana o mes. */
function buckets(ev) {
  const fechas = [...new Set(ev.map(fechaCdR))].sort();
  const dias = fechas.length ? Math.round((new Date(`${fechas[fechas.length - 1]}T12:00:00`) - new Date(`${fechas[0]}T12:00:00`)) / 86400000) : 0;
  const modo = fechas.length <= 16 ? "fecha" : dias <= 70 ? "semana" : "mes";
  const lunes = (iso) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const grupos = new Map();
  ev.forEach((e) => { const f = fechaCdR(e); const k = modo === "fecha" ? f : modo === "semana" ? lunes(f) : f.slice(0, 7); grupos.set(k, [...(grupos.get(k) || []), e]); });
  let claves = [...grupos.keys()].sort();
  if (modo !== "fecha" && claves.length > 12) claves = claves.slice(-12);
  const etiqueta = (k) => (modo === "mes" ? `${CORTOS[Number(k.slice(5, 7)) - 1]} ${k.slice(2, 4)}` : dd(k));
  return { claves, grupos, modo, etiqueta };
}

function Spark({ valores, w = 90, h = 24, auto = false }) {
  const v = valores.filter((x) => x !== null);
  if (v.length < 2) return <span style={{ color: "#B4B2A9" }}>—</span>;
  const min = auto ? Math.max(0, Math.min(...v) - 5) : Math.min(...v, 0), max = auto ? Math.min(100, Math.max(...v) + 5) : Math.max(...v, 100);
  const pts = valores.map((x, i) => (x === null ? null : [(i * (w - 6)) / Math.max(1, valores.length - 1) + 3, h - 3 - ((x - min) / (max - min || 1)) * (h - 6)])).filter(Boolean);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#009899" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.6" fill="#009899" />
    </svg>
  );
}


/** Pareto: barras = brecha de cada pregunta (100 − logro), línea = % acumulado de la brecha total. */
/** Resultado general del periodo y mini gráfico de evolución del índice. */
function PanelGeneral({ g }) {
  const w = 230, h = 70;
  const v = g.serie.map((x) => x.v).filter((x) => x !== null);
  const min = Math.min(...v, 100) === 100 ? Math.max(0, Math.min(...v) - 10) : Math.max(0, Math.min(...v) - 5);
  const max = Math.min(100, Math.max(...v) + 5);
  const pts = g.serie.map((x, i) => [g.serie.length === 1 ? w / 2 : 8 + (i * (w - 16)) / (g.serie.length - 1), x.v === null ? null : h - 10 - ((x.v - min) / (max - min || 1)) * (h - 20)]).filter((p) => p[1] !== null);
  const tot = g.n || 1;
  return (
    <div style={{ flex: "0 0 250px", border: "1px solid #E2DFD6", borderRadius: 12, padding: "12px 14px", background: "#fff" }}>
      <div style={{ fontSize: 11.5, fontWeight: 800, color: "#5F5E5A", letterSpacing: ".04em", textTransform: "uppercase" }}>Resultado general</div>
      <div style={{ fontSize: 34, fontWeight: 800, color: colorP(g.indice), lineHeight: 1.1 }}>{g.indice === null ? "—" : `${g.indice}%`}</div>
      <div style={{ fontSize: 12.5, color: "#5F5E5A", marginBottom: 8 }}>índice promedio · {g.n} evaluaciones{g.delta !== null && <> · <b style={{ color: colorFlecha(g.delta) }}>{flecha(g.delta)} pts</b> vs anterior</>}</div>
      {pts.length > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto", display: "block" }} aria-label="Evolución del índice">
          <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#009899" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
          {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="2.8" fill="#009899" />)}
          <text x="2" y={h - 1} fontSize="8.5" fill="#888780">{g.serie[0].etiqueta}</text>
          <text x={w - 2} y={h - 1} fontSize="8.5" fill="#888780" textAnchor="end">{g.serie[g.serie.length - 1].etiqueta}</text>
        </svg>
      )}
      <div style={{ fontSize: 11.5, color: "#5F5E5A", margin: "2px 0 8px" }}>Evolución del índice por {g.semanal ? "medición" : "mes"}</div>
      <div style={{ display: "flex", height: 9, borderRadius: 5, overflow: "hidden", background: "#EEECE5" }}>
        <div style={{ width: `${(g.dist.efectiva * 100) / tot}%`, background: "#1D7A5F" }} />
        <div style={{ width: `${(g.dist.desarrollo * 100) / tot}%`, background: "#E0A030" }} />
        <div style={{ width: `${(g.dist.intervencion * 100) / tot}%`, background: "#C0392B" }} />
      </div>
      <div style={{ fontSize: 11.5, color: "#5F5E5A", marginTop: 4 }}>Efectivas {g.dist.efectiva} · En desarrollo {g.dist.desarrollo} · Intervención {g.dist.intervencion}</div>
    </div>
  );
}

function Pareto({ datos, general }) {
  const barras = datos; // todas las preguntas con brecha
  const W = Math.max(560, 40 + 30 * datos.length), H = 340, ml = 44, mr = 44, mt = 14, mb = 34;
  const iw = W - ml - mr, ih = H - mt - mb;
  const tope = Math.max(10, Math.ceil(Math.max(...barras.map((c) => c.brecha)) / 10) * 10);
  const bw = iw / barras.length;
  const yB = (v) => mt + ih - (v / tope) * ih;
  const yA = (v) => mt + ih - (v / 100) * ih;
  const vitales = barras.findIndex((c) => c.acum >= 80); // hasta aquí se explica el 80 %
  const corte = vitales === -1 ? barras.length - 1 : vitales;
  const linea = barras.map((c, i) => `${ml + bw * i + bw / 2},${yA(c.acum)}`).join(" ");
  const nCrit = datos.filter((c) => c.critico).length;
  const peque = datos.length > 18;
  return (
    <>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
      <div style={{ flex: "1 1 480px", minWidth: 0, overflowX: "auto" }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", minWidth: Math.min(W, 640), height: "auto", display: "block" }} role="img" aria-label="Pareto de preguntas por brecha">
        {[0, 25, 50, 75, 100].map((t) => <g key={t}><line x1={ml} x2={W - mr} y1={yA(t)} y2={yA(t)} stroke="#E2E6E5" strokeWidth="1" /><text x={W - mr + 6} y={yA(t) + 4} fontSize="10" fill="#5F5E5A">{t}%</text></g>)}
        {[0, tope / 2, tope].map((t) => <text key={t} x={ml - 6} y={yB(t) + 4} fontSize="10" fill="#5F5E5A" textAnchor="end">{t}</text>)}
        <line x1={ml} x2={W - mr} y1={yA(80)} y2={yA(80)} stroke="#D65511" strokeWidth="1.2" strokeDasharray="5 4" />
        <text x={ml + 4} y={yA(80) - 4} fontSize="10" fill="#D65511" fontWeight="700">80 %</text>
        {barras.map((c, i) => (
          <g key={c.clave}>
            <rect x={ml + bw * i + bw * 0.14} y={yB(c.brecha)} width={bw * 0.72} height={Math.max(1, yB(0) - yB(c.brecha))} fill={c.urgente ? "#C0392B" : i <= corte ? "#00A5A2" : "#B7C2C0"} rx="2" />
            {(() => {
              const alto = yB(0) - yB(c.brecha), tope_fs = bw < 22 ? 8.5 : 10, cx = ml + bw * i + bw / 2;
              // Si el nombre no cabe, se achica la letra (hasta 6); solo si aun así no cabe se corta.
              const fs = Math.max(6, Math.min(tope_fs, (alto - 8) / (c.nombre.length * 0.56)));
              const maxCar = Math.floor((alto - 8) / (fs * 0.56));
              if (maxCar < 4) return null;
              const t = c.nombre.length > maxCar ? `${c.nombre.slice(0, maxCar - 1).trim()}…` : c.nombre;
              return <text x={cx + fs * 0.35} y={yB(0) - 6} fontSize={fs} fontWeight="600" fill="#fff" transform={`rotate(-90 ${cx + fs * 0.35} ${yB(0) - 6})`}>{t}</text>;
            })()}
            <text x={ml + bw * i + bw / 2} y={yB(c.brecha) - 4} fontSize={peque ? 8 : 10} fontWeight="700" fill="#1C3752" textAnchor="middle">{peque ? Math.round(c.brecha) : c.brecha}</text>
            <text x={ml + bw * i + bw / 2} y={H - mb + 15} fontSize={peque ? 8.5 : 10.5} fontWeight="700" fill="#1C3752" textAnchor="middle">{c.codigo}</text>
          </g>
        ))}
        <polyline points={linea} fill="none" stroke="#1C3752" strokeWidth="2" strokeLinejoin="round" />
        {barras.map((c, i) => <circle key={c.clave} cx={ml + bw * i + bw / 2} cy={yA(c.acum)} r="3.2" fill="#1C3752" />)}
        <text x={ml - 34} y={mt + ih / 2} fontSize="10" fill="#5F5E5A" transform={`rotate(-90 ${ml - 34} ${mt + ih / 2})`} textAnchor="middle">Brecha (pts)</text>
      </svg>
      </div>
      <PanelGeneral g={general} />
      </div>
      <p style={{ fontSize: 13, margin: "6px 0 8px" }}>
        {corte + 1} pregunta{corte === 0 ? "" : "s"} de {datos.length} explica{corte === 0 ? "" : "n"} el {barras[corte].acum}% de la brecha total.
        {nCrit > 0 && <> {nCrit} de las {datos.length} con brecha {nCrit === 1 ? "es" : "son"} críticas.</>}
      </p>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={th}>#</th><th style={th}>Pregunta</th><th style={th}>Dimensión</th><th style={{ ...th, textAlign: "center" }}>Logro</th><th style={{ ...th, textAlign: "center" }}>Brecha</th><th style={{ ...th, textAlign: "center" }}>% acumulado</th><th style={{ ...th, textAlign: "center" }}>Líderes</th><th style={{ ...th, textAlign: "center" }}>vs anterior</th><th style={{ ...th, textAlign: "center" }}>Evolución</th></tr></thead>
          <tbody>
            {barras.map((c, i) => (
              <tr key={c.clave}>
                <td style={{ ...td, fontWeight: 800 }}>{i + 1}</td>
                <td style={{ ...td, fontWeight: 700, color: c.urgente ? "#C0392B" : undefined }}>{c.clave}{c.critico ? <span style={{ fontSize: 11.5, color: c.urgente ? "#C0392B" : "#5F5E5A" }}> · crítico</span> : null}</td>
                <td style={td}>{c.bloque}</td>
                <td style={{ ...num, color: colorP(c.cumplimiento) }}>{c.cumplimiento}%</td>
                <td style={{ ...num, fontWeight: 800, color: "#993c1d" }}>{c.brecha} pts</td>
                <td style={num}>{c.acum}%</td>
                <td style={num}>{c.lideres}</td>
                <td style={{ ...num, fontWeight: 700, color: colorFlecha(c.delta) }}>{c.delta === null ? "—" : flecha(c.delta)}</td>
                <td style={num}><Spark valores={c.serie || []} auto /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={nota}>Evolución: logro de la pregunta en cada medición (fecha, o semana si hay muchas). Brecha = 100 % menos el logro promedio de la pregunta (2 = 100 %, 1 = 50 %, 0 = 0 %; N/A no cuenta). Barras turquesa: las preguntas que explican hasta el 80 % de la brecha total (donde conviene actuar primero). Barras rojas: preguntas críticas con logro de 50 % o menos. Línea: % acumulado. Se muestran todas las preguntas con brecha ({datos.length}). «Líderes» = líderes distintos con la pregunta bajo el máximo.</p>
    </>
  );
}

/** Secciones del informe ejecutivo que salen de las evaluaciones enviadas en el rango. */
export default function InformeSecciones({ evRango, previo, base, desde, hasta, cierres, onDatos = null }) {
  // ── Evolución por dimensión ─────────────────────────────────────────
  const evolucion = useMemo(() => {
    if (!evRango.length) return null;
    const { claves, grupos, modo, etiqueta } = buckets(evRango);
    const semanal = modo !== "mes";
    const cols = claves.map((k) => ({ k, etiqueta: etiqueta(k), mapa: new Map(porBloque(grupos.get(k)).map((b) => [b.clave, b.promedio])), n: grupos.get(k).length }));
    const total = porBloque(evRango);
    const antes = new Map(porBloque(previo.ev).map((b) => [b.clave, b.promedio]));
    const filas = total.map((b) => ({ nombre: b.clave, prom: b.promedio, n: b.n, serie: cols.map((c) => (c.mapa.has(b.clave) ? c.mapa.get(b.clave) : null)), delta: antes.has(b.clave) ? Math.round((b.promedio - antes.get(b.clave)) * 10) / 10 : null, antes: antes.get(b.clave) ?? null }))
      .sort((a, b) => a.prom - b.prom);
    return { cols, filas, semanal, modo };
  }, [evRango, previo]);

  // ── Resultado general y mini evolución del índice ──────────────────
  const general = useMemo(() => {
    const prom = (l) => (l.length ? Math.round((l.reduce((s, e) => s + (e.resultado?.indice ?? 0), 0) / l.length) * 10) / 10 : null);
    const indice = prom(evRango), previoI = prom(previo.ev);
    const dist = { efectiva: 0, desarrollo: 0, intervencion: 0 };
    evRango.forEach((e) => { const c = e.resultado?.clasificacion; if (c in dist) dist[c] += 1; });
    const bk = buckets(evRango);
    const semanal = bk.modo !== "mes";
    const serie = bk.claves.map((k) => ({ etiqueta: bk.etiqueta(k), v: prom(bk.grupos.get(k)) }));
    return { indice, previo: previoI, delta: indice !== null && previoI !== null ? Math.round((indice - previoI) * 10) / 10 : null, dist, serie, n: evRango.length, semanal };
  }, [evRango, previo]);

  // ── Top 5 preguntas con mayor brecha ───────────────────────────────
  const brechas = useMemo(() => {
    if (!evRango.length) return [];
    const antes = new Map(porCriterio(previo.ev).map((c) => [c.clave, c.cumplimiento]));
    const bk = buckets(evRango);
    const semanas = bk.claves.map((k) => bk.etiqueta(k));
    const cumpSemana = bk.claves.map((k) => new Map(porCriterio(bk.grupos.get(k)).map((c) => [c.clave, c.cumplimiento])));
    const lideresPorCriterio = new Map();
    evRango.forEach((e) => (e.formulario?.bloques || []).forEach((b) => b.criterios.forEach((c) => {
      const r = e.respuestas?.[c.codigo];
      if (!r || r.nivel === "NA" || r.nivel === "" || r.nivel === undefined || Number(r.nivel) >= 2) return;
      const kc = `${c.codigo} · ${c.nombre}`;
      const s = lideresPorCriterio.get(kc) || new Set();
      s.add(norm(e.lider) || "(sin líder)");
      lideresPorCriterio.set(kc, s);
    })));
    return porCriterio(evRango)
      .map((c) => ({ ...c, brecha: Math.round((100 - c.cumplimiento) * 10) / 10, nombre: String(c.clave).split(" · ").slice(1).join(" · ") || c.clave, lideres: (lideresPorCriterio.get(c.clave) || new Set()).size, delta: antes.has(c.clave) ? Math.round((c.cumplimiento - antes.get(c.clave)) * 10) / 10 : null, serie: cumpSemana.map((m) => (m.has(c.clave) ? m.get(c.clave) : null)), semanas, urgente: !!c.critico && c.cumplimiento <= 50 }))
      .filter((c) => c.brecha > 0)
      .sort((a, b) => b.brecha - a.brecha || b.n - a.n)
      .map((c, _i, arr) => ({ ...c, _tot: arr.reduce((t, x) => t + x.brecha, 0) }))
      .reduce((acc, c) => { const previoAcum = acc.length ? acc[acc.length - 1]._acum : 0; const a = previoAcum + c.brecha; acc.push({ ...c, _acum: a, aporte: Math.round((c.brecha * 1000) / c._tot) / 10, acum: Math.round((a * 1000) / c._tot) / 10 }); return acc; }, []);
  }, [evRango, previo]);

  // ── Compromisos de los líderes ─────────────────────────────────────
  const comp = useMemo(() => {
    const todos = listarCompromisos(base).filter((c) => c.fechaCdR >= desde && c.fechaCdR <= hasta);
    const filas = todos.map((c) => {
      const cierre = cierres.get(c.id);
      let estado = c.estado;
      if (cierre?.estado === "ejecutado") estado = "Ejecutado";
      else if (cierre?.estado === "rechazado") estado = "Rechazado";
      // Respuestas: lo que contestó el líder y lo que vio el evaluador en la evaluación siguiente.
      const fch = (iso) => (iso ? `${String(iso).slice(8, 10)}-${String(iso).slice(5, 7)}` : "");
      const partes = [];
      if (cierre?.estado === "ejecutado") partes.push({ t: `Líder · ejecutado${cierre.cerradoFecha ? ` el ${fch(cierre.cerradoFecha)}` : ""}${cierre.cerradoPorNombre ? ` (${cierre.cerradoPorNombre})` : ""}`, c: (cierre.comentario || "").trim() });
      else if (cierre?.estado === "rechazado") partes.push({ t: `Líder · rechazó: ${MOTIVOS_RECHAZO[cierre.motivoRechazo] || cierre.motivoRechazo || ""}${cierre.cerradoFecha ? ` el ${fch(cierre.cerradoFecha)}` : ""}${cierre.cerradoPorNombre ? ` (${cierre.cerradoPorNombre})` : ""}`, c: (cierre.comentario || "").trim() });
      else if ((cierre?.comentario || "").trim()) partes.push({ t: `Líder · avance${cierre.comentadoFecha ? ` el ${fch(cierre.comentadoFecha)}` : ""}${cierre.comentadoPor ? ` (${cierre.comentadoPor})` : ""}`, c: cierre.comentario.trim() });
      if (c.seguimiento) partes.push({ t: `Evaluador · seguimiento: ${c.seguimiento}${c.seguimientoFecha ? ` (${fch(c.seguimientoFecha)})` : ""}`, c: c.seguimientoComentario });
      return { ...c, estado, respuestas: partes, respuesta: partes.map((x) => (x.c ? `${x.t}: ${x.c}` : x.t)).join("\n") };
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
    // Se hace el match con el Pareto: oportunidades = las preguntas que explican el 80 % de la brecha;
    // fortalezas = las 5 preguntas mejor evaluadas.
    const corte = (() => { const i = brechas.findIndex((c) => c.acum >= 80); return i === -1 ? brechas.length - 1 : i; })();
    const vitales = new Map(brechas.slice(0, corte + 1).map((c, i) => [c.clave, { rank: i, urgente: c.urgente }]));
    const mejoresL = porCriterio(evRango).sort((a, b) => b.cumplimiento - a.cumplimiento || b.n - a.n).slice(0, 5);
    const mejores = new Map(mejoresL.map((c, i) => [c.clave, { rank: i, cumplimiento: c.cumplimiento }]));
    const nombreCrit = (e, cod) => {
      const c = String(cod || "").trim();
      for (const b of e.formulario?.bloques || []) { const f = (b.criterios || []).find((x) => x.codigo === c); if (f) return `${c} · ${f.nombre}`; }
      return c || "(sin criterio)";
    };
    const esCritico = (e, cod) => (e.formulario?.bloques || []).some((b) => (b.criterios || []).some((x) => x.codigo === String(cod || "").trim() && x.critico));
    const todos = (campo) => evRango.flatMap((e) => (e.feedback?.[campo] || []).map((x) => ({ e, x, nombre: nombreCrit(e, x.criterio) })));
    const detalle = (campo, permitidas) => todos(campo)
      .filter(({ nombre }) => permitidas.has(nombre))
      .map(({ e, x, nombre }) => ({ lider: e.lider || "(sin líder)", evaluador: e.evaluadorNombre || "", reunion: referenciaEval(e, ""), fechaIso: fechaCdR(e), fecha: dd(fechaCdR(e)), criterio: nombre, critico: esCritico(e, x.criterio), urgente: !!permitidas.get(nombre)?.urgente, rank: permitidas.get(nombre).rank, situacion: (x.situacion || "").trim(), comportamiento: (x.comportamiento || "").trim(), impacto: (x.impacto || "").trim() }))
      .sort((a, b) => a.rank - b.rank || b.fechaIso.localeCompare(a.fechaIso) || a.lider.localeCompare(b.lider, "es"));
    const contar = (campo, permitidas) => {
      const m = new Map();
      todos(campo).filter(({ nombre }) => permitidas.has(nombre)).forEach(({ e, x, nombre }) => {
        const g = m.get(nombre) || { criterio: nombre, n: 0, lideres: new Map(), critico: false, urgente: !!permitidas.get(nombre)?.urgente, rank: permitidas.get(nombre).rank };
        g.n += 1;
        if (esCritico(e, x.criterio)) g.critico = true;
        const l = norm(e.lider) || "(sin líder)";
        g.lideres.set(l, { nombre: e.lider || "(sin líder)", n: (g.lideres.get(l)?.n || 0) + 1 });
        m.set(nombre, g);
      });
      return [...m.values()].sort((a, b) => a.rank - b.rank || b.n - a.n);
    };
    const o = contar("oportunidades", vitales);
    const repetidas = [];
    o.forEach((g) => [...g.lideres.values()].filter((l) => l.n >= 2).forEach((l) => repetidas.push({ criterio: g.criterio, urgente: g.urgente, lider: l.nombre, n: l.n })));
    const totOp = todos("oportunidades").length, totFo = todos("fortalezas").length;
    const detO = detalle("oportunidades", vitales), detF = detalle("fortalezas", mejores);
    return {
      oportunidades: o, fortalezas: contar("fortalezas", mejores), detalleOportunidades: detO, detalleFortalezas: detF,
      repetidas: repetidas.sort((a, b) => b.n - a.n).slice(0, 6), total: o.reduce((s, g) => s + g.n, 0),
      registradasOp: totOp, registradasFo: totFo, nVitales: vitales.size,
    };
  }, [evRango, brechas]);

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
    return { sesiones: evRango.length, conFb: con.length, citas: con.slice(0, 5), todas: con, porReunion: [...porReunion.values()].sort((a, b) => b.sesiones - a.sesiones).slice(0, 8) };
  }, [evRango]);

  const indiceGen = evRango.length ? Math.round((evRango.reduce((s, e) => s + (e.resultado?.indice ?? 0), 0) / evRango.length) * 10) / 10 : null;
  // Entrega lo calculado al informe (para exportarlo a PowerPoint sin recalcular).
  useEffect(() => {
    if (!onDatos) return;
    onDatos({
      evolucion, brechas, comp, opor, general, indice: indiceGen, nEval: evRango.length,
      fb: { sesiones: fb.sesiones, conFb: fb.conFb, citas: fb.todas.map((e) => ({ lider: e.lider, evaluador: e.evaluadorNombre || "", referencia: referenciaEval(e, ""), fecha: dd(fechaCdR(e)), texto: (e.feedback.reunion || "").trim() })) },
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
          <p style={nota}>Promedio del puntaje de cada dimensión en cada {evolucion.modo === "fecha" ? "fecha de medición" : evolucion.modo === "semana" ? "semana (inicio lunes)" : "mes"}. Semáforo: 85 % o más verde · 70–85 % ámbar · bajo 70 % rojo. «vs anterior» compara con un periodo de igual largo justo antes (puntos porcentuales).</p>
        </>
      )}

      <h3 style={h3}>3 · Pareto de preguntas por brecha</h3>
      {brechas.length === 0 ? sinDatos : <Pareto datos={brechas} general={general} />}

      <h3 style={h3}>4 · Compromisos de los líderes</h3>
      {comp.total === 0 ? <p style={{ color: "var(--texto-suave)", fontSize: 13.5 }}>No hay compromisos de mejora registrados en este periodo.</p> : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8, marginBottom: 10 }}>
            {[["Compromisos", comp.total, undefined], ["Cumplidos", comp.ok, "#0f6e56"], ["Parciales", comp.parcial, "#ba7517"], ["Pendientes", comp.pend, undefined], ["En proceso de implementación", comp.venc + comp.noc, comp.venc + comp.noc ? "#ba7517" : undefined], ["Rechazados", comp.rech, undefined]].map(([t, v, c]) => (
              <div key={t} style={{ border: "1px solid #E2DFD6", borderRadius: 10, padding: "7px 10px" }}><div style={{ fontSize: 11.5, color: "#5F5E5A", fontWeight: 700 }}>{t}</div><div style={{ fontSize: 22, fontWeight: 800, color: c }}>{v}</div></div>
            ))}
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={th}>Líder</th><th style={{ ...th, textAlign: "center" }}>Compromisos</th><th style={{ ...th, textAlign: "center" }}>Cumplidos</th><th style={{ ...th, textAlign: "center" }}>Pendientes</th><th style={{ ...th, textAlign: "center" }}>En proceso</th></tr></thead>
            <tbody>{comp.lideres.map((l) => <tr key={l.lider}><td style={{ ...td, fontWeight: 700 }}>{l.lider}</td><td style={num}>{l.total}</td><td style={{ ...num, color: "#0f6e56" }}>{l.ok}</td><td style={num}>{l.pend}</td><td style={{ ...num, color: l.venc ? "#993c1d" : undefined, fontWeight: l.venc ? 800 : 400 }}>{l.venc}</td></tr>)}</tbody>
          </table>
          <div style={{ fontSize: 12.5, fontWeight: 800, margin: "12px 0 4px" }}>Todas las acciones comprometidas ({comp.filas.length})</div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><th style={th}>Líder</th><th style={th}>Acción comprometida</th><th style={th}>Responsable</th><th style={{ ...th, textAlign: "center" }}>Plazo</th><th style={{ ...th, textAlign: "center" }}>Estado</th><th style={th}>Respuestas</th></tr></thead>
              <tbody>
                {comp.filas.map((c) => (
                  <tr key={c.id}>
                    <td style={{ ...td, fontWeight: 700 }}>{c.lider}</td>
                    <td style={td}>{c.accion}</td>
                    <td style={td}>{c.responsable}</td>
                    <td style={num}>{c.fecha ? `${c.fecha.slice(8, 10)}-${c.fecha.slice(5, 7)}` : "—"}</td>
                    <td style={{ ...num, fontWeight: 700, color: ["Vencido", "No cumplido"].includes(c.estado) ? "#ba7517" : ["Ejecutado", "Cumplido"].includes(c.estado) ? "#0f6e56" : "#5F5E5A" }}>{["Vencido", "No cumplido"].includes(c.estado) ? "En proceso de implementación" : c.estado}</td>
                    <td style={{ ...td, fontSize: 12 }}>{c.respuestas.length === 0 ? <span style={{ color: "#B4B2A9" }}>Sin respuesta</span> : c.respuestas.map((x, i) => <div key={i}><b>{x.t}</b>{x.c ? <>: {x.c}</> : null}</div>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h3 style={h3}>5 · Oportunidades de mejora y fortalezas</h3>
      {opor.total === 0 && opor.fortalezas.length === 0 ? sinDatos : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: "#ba7517", marginBottom: 4 }}>Oportunidades en las {opor.nVitales} preguntas del Pareto ({opor.total} de {opor.registradasOp})</div>
            {opor.oportunidades.map((g) => <div key={g.criterio} style={{ fontSize: 13, padding: "3px 0", borderBottom: "1px solid #EEECE5", color: g.urgente ? "#C0392B" : undefined, fontWeight: g.urgente ? 700 : 400 }}>{g.criterio} <b style={{ float: "right" }}>{g.n}</b></div>)}
            {opor.repetidas.length > 0 && <>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: "#993c1d", margin: "10px 0 4px" }}>Se repiten en el mismo líder</div>
              {opor.repetidas.map((r, i) => <div key={i} style={{ fontSize: 13, padding: "3px 0" }}><b>{r.lider}</b> · {r.criterio} <span style={{ color: "#993c1d", fontWeight: 700 }}>×{r.n}</span></div>)}
            </>}
          </div>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: "#0f6e56", marginBottom: 4 }}>Fortalezas en las 5 preguntas mejor evaluadas ({opor.fortalezas.reduce((t, g) => t + g.n, 0)} de {opor.registradasFo})</div>
            {opor.fortalezas.map((g) => <div key={g.criterio} style={{ fontSize: 13, padding: "3px 0", borderBottom: "1px solid #EEECE5", color: g.urgente ? "#C0392B" : undefined, fontWeight: g.urgente ? 700 : 400 }}>{g.criterio} <b style={{ float: "right" }}>{g.n}</b></div>)}
            {opor.fortalezas.length === 0 && <div style={{ fontSize: 13, color: "#888780" }}>Sin fortalezas registradas.</div>}
          </div>
        </div>
      )}
      {[["Comentarios · oportunidades de mejora", opor.detalleOportunidades, "#ba7517"], ["Comentarios · fortalezas", opor.detalleFortalezas, "#0f6e56"]].map(([titulo, lista, color]) => lista.length > 0 && (
        <div key={titulo}>
          <div style={{ fontSize: 12.5, fontWeight: 800, color, margin: "14px 0 4px" }}>{titulo} ({lista.length})</div>
          {lista.map((x, i) => (
            <div key={i} style={{ borderLeft: `3px solid ${x.urgente ? "#C0392B" : color}`, background: "#FAFAF7", borderRadius: 6, padding: "6px 10px", margin: "5px 0", fontSize: 12.5, breakInside: "avoid" }}>
              <div style={{ fontSize: 11.5, color: "#5F5E5A", marginBottom: 2 }}><b>{x.lider}</b> · {x.reunion} · {x.fecha} · <b style={{ color: x.urgente ? "#C0392B" : undefined }}>{x.criterio}{x.critico ? " (crítico)" : ""}</b>{x.evaluador ? ` · emitió ${x.evaluador}` : ""}</div>
              {x.situacion && <div><b>Situación:</b> {x.situacion}</div>}
              {x.comportamiento && <div><b>Comportamiento:</b> {x.comportamiento}</div>}
              {x.impacto && <div><b>Impacto:</b> {x.impacto}</div>}
            </div>
          ))}
        </div>
      ))}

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
          {fb.todas.map((e) => (
            <div key={e.id} style={{ borderLeft: "3px solid #009899", background: "#F6F9F8", borderRadius: 6, padding: "6px 10px", margin: "6px 0", fontSize: 13 }}>
              <div style={{ fontSize: 12, color: "#5F5E5A", marginBottom: 2 }}><b>{e.lider || "—"}</b> · {referenciaEval(e, "")} · {dd(fechaCdR(e))} · emitió {e.evaluadorNombre || "—"}</div>
              <div style={{ whiteSpace: "pre-wrap" }}>{(e.feedback.reunion || "").trim()}</div>
            </div>
          ))}
          {fb.conFb === 0 && <p style={{ color: "var(--texto-suave)", fontSize: 13 }}>Ninguna sesión del periodo tiene feedback de la reunión escrito.</p>}
        </>
      )}
    </div>
  );
}
