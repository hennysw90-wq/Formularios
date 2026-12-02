import { useMemo, useState } from "react";
import { estaActiva, hoyLocalISO } from "./asignaciones.js";
import { useListados } from "./listados.js";
import { crearEstandarDe, cumplimientoDeFilas, ddmmaaaa, descargarExcel, ETIQUETA_FILA, filasDeTabla } from "./tablaProgramacion.js";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const btn = { border: "1px solid var(--borde, #D3D1C7)", background: "#fff", borderRadius: 8, padding: "6px 11px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const campo = { border: "1px solid var(--borde, #D3D1C7)", background: "#fff", borderRadius: 8, padding: "6px 8px", fontSize: 13, fontFamily: "inherit", maxWidth: 230 };
const PILL = {
  cumplida: { fondo: "#E1F5EE", texto: "#0F6E56" },
  atrasada: { fondo: "#FAECE7", texto: "#993C1D" },
  hoy: { fondo: "#FAEEDA", texto: "#8A5A12" },
  en_curso: { fondo: "#FAEEDA", texto: "#8A5A12" },
  por_venir: { fondo: "#F1EFE8", texto: "#5F5E5A" },
};
const th = { textAlign: "left", padding: "9px 12px", fontSize: 12, fontWeight: 800, letterSpacing: ".04em", textTransform: "uppercase", color: "#fff", background: "var(--verde, #009899)", whiteSpace: "nowrap", position: "sticky", top: 0 };
const td = { padding: "8px 12px", fontSize: 13.5, borderBottom: "1px solid #EEECE6", verticalAlign: "top" };

/** Tabla del mes con lo que le toca a cada evaluador en TODOS los formularios (o el elegido): bajable a Excel. */
export default function TablaProgramada({ asignaciones, evals, formPorId }) {
  const hoy = hoyLocalISO();
  const listados = useListados();
  const [mes, setMes] = useState(hoy.slice(0, 7));
  const [formulario, setFormulario] = useState("");
  const [persona, setPersona] = useState("");
  const [estado, setEstado] = useState("");
  const [bajando, setBajando] = useState(false);
  const [aviso, setAviso] = useState("");

  const activas = useMemo(() => (asignaciones || []).filter(estaActiva), [asignaciones]);
  const nombreForm = (a) => a.formularioNombre || formPorId?.get(a.formularioId)?.nombre || "";
  const formularios = useMemo(() => [...new Map(activas.map((a) => [a.formularioId, nombreForm(a)])).entries()].sort((x, y) => String(x[1]).localeCompare(String(y[1]), "es")), [activas]); // eslint-disable-line react-hooks/exhaustive-deps
  const delFormulario = activas.filter((a) => !formulario || a.formularioId === formulario);
  const todas = useMemo(() => filasDeTabla(delFormulario, evals || [], mes, hoy, nombreForm, crearEstandarDe((a) => formPorId?.get(a.formularioId), listados)), [delFormulario, evals, mes, hoy, listados, formPorId]); // eslint-disable-line react-hooks/exhaustive-deps
  const personas = useMemo(() => [...new Set(todas.map((f) => f.nombre))].sort((x, y) => String(x).localeCompare(String(y), "es")), [todas]);
  const filas = todas.filter((f) => (!persona || f.nombre === persona) && (!estado || f.estado === estado));
  const cumpl = cumplimientoDeFilas(filas);

  const [a, m] = mes.split("-").map(Number);
  const moverMes = (k) => { const d = new Date(a, m - 1 + k, 1); setMes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); };

  async function excel() {
    setBajando(true);
    setAviso("");
    try {
      await descargarExcel(filas, { titulo: `${MESES[m - 1]} ${a}`, archivo: `programacion-evaluaciones-${mes}` });
    } catch (e) {
      setAviso(`No se pudo generar el Excel (${e.message || e}).`);
    } finally {
      setBajando(false);
    }
  }

  if (asignaciones === null) return <p style={{ fontSize: 14 }}>Cargando…</p>;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <button style={btn} onClick={() => moverMes(-1)} aria-label="Mes anterior">‹</button>
        <b style={{ fontSize: 16, textTransform: "capitalize", minWidth: 120, textAlign: "center" }}>{MESES[m - 1]} {a}</b>
        <button style={btn} onClick={() => moverMes(1)} aria-label="Mes siguiente">›</button>
        <select style={campo} value={formulario} onChange={(e) => { setFormulario(e.target.value); setPersona(""); }} aria-label="Formulario">
          <option value="">Todos los formularios</option>
          {formularios.map(([id, n]) => <option key={id} value={id}>{n || id}</option>)}
        </select>
        <select style={campo} value={persona} onChange={(e) => setPersona(e.target.value)} aria-label="Persona">
          <option value="">Todas las personas</option>
          {personas.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <select style={campo} value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Cumplimiento">
          <option value="">Todo el cumplimiento</option>
          {Object.entries(ETIQUETA_FILA).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </select>
        <span style={{ flex: 1 }} />
        <button style={{ ...btn, background: "var(--verde, #009899)", borderColor: "var(--verde, #009899)", color: "#fff" }} disabled={bajando || !filas.length} onClick={excel}>
          {bajando ? "Generando…" : "⬇ Descargar Excel"}
        </button>
      </div>
      {aviso && <p style={{ margin: "0 0 8px", fontSize: 13, fontWeight: 700, color: "#993C1D" }}>{aviso}</p>}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10, fontSize: 12.5, fontWeight: 700 }}>
        <span style={{ background: "#F1EFE8", borderRadius: 999, padding: "3px 10px" }}>{filas.length} fila{filas.length === 1 ? "" : "s"}</span>
        <span style={{ background: "#E1F5EE", color: "#0F6E56", borderRadius: 999, padding: "3px 10px" }}>✓ {filas.filter((f) => f.estado === "cumplida").length} cumplidas</span>
        <span style={{ background: "#FAECE7", color: "#993C1D", borderRadius: 999, padding: "3px 10px" }}>{filas.filter((f) => f.estado === "atrasada").length} no cumplidas</span>
        {cumpl.porcentaje !== null && <span style={{ background: "#1F3347", color: "#fff", borderRadius: 999, padding: "3px 10px" }}>Cumplimiento {cumpl.porcentaje}% ({cumpl.hechas}/{cumpl.exigible})</span>}
      </div>

      <TablaFilas filas={filas} />
    </div>
  );
}

/** Solo la tabla (Nombre · Día · Detalle · Rango de fechas para ejecutar · Cumplimiento). */
export function TablaFilas({ filas }) {
  const conEstandar = filas.some((f) => f.estandar);
  return (
    <>
      {filas.length === 0 ? (
        <p style={{ fontSize: 14, color: "var(--texto-suave)" }}>No hay evaluaciones programadas para este mes con estos filtros.</p>
      ) : (
        <div style={{ overflow: "auto", maxHeight: "68vh", border: "1px solid #E2DFD6", borderRadius: 10, background: "#fff" }}>
          <table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", minWidth: 820 }}>
            <thead>
              <tr>
                <th style={th}>Nombre</th>
                <th style={th}>Día</th>
                {conEstandar && <th style={th}>Estándar</th>}
                <th style={th}>Detalle</th>
                <th style={th}>Rango de fechas para ejecutar</th>
                <th style={th}>Cumplimiento</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f, i) => {
                const pill = PILL[f.estado];
                const rango = f.desde && f.hasta ? (f.desde === f.hasta ? ddmmaaaa(f.desde) : `${ddmmaaaa(f.desde)} → ${ddmmaaaa(f.hasta)}`) : f.hasta ? `hasta ${ddmmaaaa(f.hasta)}` : f.desde ? `desde ${ddmmaaaa(f.desde)}` : "Sin fecha límite";
                return (
                  <tr key={i} style={{ background: i % 2 ? "#FBFAF7" : "#fff" }}>
                    <td style={{ ...td, fontWeight: 700, whiteSpace: "nowrap" }}>{f.nombre}</td>
                    <td style={{ ...td, textTransform: "capitalize", whiteSpace: "nowrap" }}>{f.dia}</td>
                    {conEstandar && <td style={{ ...td, fontWeight: 700 }}>{f.estandar || "—"}</td>}
                    <td style={td}>{f.detalle}</td>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>{rango}</td>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>
                      <span style={{ background: pill.fondo, color: pill.texto, borderRadius: 999, padding: "2px 10px", fontSize: 12.5, fontWeight: 800 }}>
                        {ETIQUETA_FILA[f.estado]}{f.exigido > 1 ? ` · ${f.hechas}/${f.exigido}` : ""}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
