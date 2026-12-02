import { useEffect, useMemo, useState } from "react";
import { listarFormulariosPublicados, listarEvaluacionesDesde } from "./evaluaciones.js";
import { listarAsignaciones, agendaDePersona, proyectarFormulario, etiquetaCadencia } from "./asignaciones.js";

export const TEXTO_PERIODO = { diaria: "hoy", semanal: "esta semana", quincenal: "esta quincena", mensual: "este mes", unica: "en total", programada: "en tu fecha" };

/** Programado al azar: qué fecha le toca (ej. "Te toca la del mié 18-11"). */
const DIA_CORTO = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const diaFecha = (f) => { const [a, m, d] = String(f || "").split("-").map(Number); return a ? `${DIA_CORTO[new Date(a, m - 1, d).getDay()]} ${String(d).padStart(2, "0")}-${String(m).padStart(2, "0")}` : ""; };
export function textoProgramada(it) {
  if (it.enRango) {
    const rg = `${String(it.rangoDesde).split("-").reverse().join("-")} → ${String(it.rangoHasta).split("-").reverse().join("-")}`;
    return it.completa ? `✓ Hecha en el rango ${rg}` : `Hazla cualquier día entre ${rg}`;
  }
  if (it.conDesfase) return it.completa ? `✓ Hecha la del ${diaFecha(it.fechaProgramada)}` : `Habilitada la del ${diaFecha(it.fechaProgramada)} (puedes ingresarla con desfase)`;
  if (it.soloDiaProgramado) {
    if (it.fechaProgramada) return it.completa ? `✓ Hecha hoy${it.proxima ? ` · próxima ${diaFecha(it.proxima)}` : ""}` : "Te toca HOY (solo hoy cuenta)";
    return it.proxima ? `Solo el día programado · próxima ${diaFecha(it.proxima)}` : "Sin más fechas programadas";
  }
  if (!it.empezo) return it.proxima ? `Primera fecha: ${diaFecha(it.proxima)}` : "Sin fechas programadas";
  if (it.completa) return `✓ Hecha la del ${diaFecha(it.fechaProgramada)}${it.proxima ? ` · próxima ${diaFecha(it.proxima)}` : ""}`;
  return `Te toca la del ${diaFecha(it.fechaProgramada)}${it.proxima ? ` · próxima ${diaFecha(it.proxima)}` : ""}`;
}

// Las CdR de los últimos ~12 meses bastan para cualquier cadencia (incluida "una sola vez" reciente).
const desdeAgenda = () => new Date(Date.now() - 370 * 86400000).toISOString().slice(0, 10);

/** Datos de la agenda de una persona: sus asignaciones, lo que lleva en el periodo y los formularios publicados. */
export function useAgenda(usuario) {
  const [asignaciones, setAsignaciones] = useState(null);
  const [evals, setEvals] = useState([]);
  const [formularios, setFormularios] = useState([]);
  useEffect(() => listarAsignaciones(setAsignaciones, () => setAsignaciones([])), []);
  useEffect(() => listarEvaluacionesDesde(desdeAgenda(), setEvals, () => {}), []);
  useEffect(() => listarFormulariosPublicados(setFormularios, () => {}), []);
  const items = useMemo(() => {
    if (!asignaciones) return null;
    const publicados = new Map(formularios.map((f) => [f.id, f]));
    return agendaDePersona(asignaciones, usuario, evals)
      .filter((it) => publicados.has(it.asignacion.formularioId)) // un formulario en borrador todavía no se le pide
      .map((it) => ({ ...it, formulario: proyectarFormulario(publicados.get(it.asignacion.formularioId), asignaciones, usuario) }));
  }, [asignaciones, evals, formularios, usuario]);
  return items;
}

/**
 * Lo que le toca a la persona en el periodo vigente, asignación por asignación: cuántas lleva, cuántas le faltan
 * y un botón para hacer la CdR con la reunión ya puesta. Si no tiene asignaciones, no muestra nada.
 */
export default function MiAgenda({ usuario, onIniciar, onIrAMisCdR, compacto = false }) {
  const items = useAgenda(usuario);
  if (!items || items.length === 0) return null;
  const pendientes = items.reduce((s, it) => s + it.pendientes, 0);

  return (
    <div className="ca-card" style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
        <p style={{ margin: 0, fontWeight: 800, fontSize: compacto ? 15 : 16 }}>Mis formularios asignados</p>
        <PildoraPendientes items={items} />
      </div>
      <ListaAgenda items={items} onIniciar={onIniciar} />
      {onIrAMisCdR && pendientes > 0 && (
        <div style={{ marginTop: 12 }}>
          <button className="cdr-nav-btn prim" onClick={onIrAMisCdR}>Ir a hacer mis CdR →</button>
        </div>
      )}
    </div>
  );
}

/** "2 pendientes" o "✓ Todo al día". */
export function PildoraPendientes({ items }) {
  const pendientes = (items || []).reduce((s, it) => s + it.pendientes, 0);
  return (
    <span className={`ca-pill ${pendientes ? "ca-pill-ambar" : "ca-pill-verde"}`}>
      {pendientes ? `${pendientes} pendiente${pendientes === 1 ? "" : "s"}` : "✓ Todo al día"}
    </span>
  );
}

/** Las asignaciones de la persona, cada una con lo que lleva y el botón para iniciar la CdR con la reunión ya puesta. */
export function ListaAgenda({ items, onIniciar }) {
  return (
      <div style={{ display: "grid", gap: 8 }}>
        {items.map((it) => {
          const a = it.asignacion;
          const periodo = TEXTO_PERIODO[it.frecuencia] || "";
          return (
            <div key={a.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", padding: "8px 0", borderTop: "1px solid var(--borde)" }}>
              <div style={{ flex: "1 1 240px", minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>{a.reunionNombre}</div>
                <div style={{ fontSize: 12.5, color: "var(--texto-suave)" }}>
                  {a.formularioNombre || it.formulario.nombre} · {etiquetaCadencia(it.cantidad, it.frecuencia, it.hasta)}
                  {(a.lideres || []).length ? ` · Líder: ${a.lideres.join(", ")}` : ""}
                </div>
              </div>
              <div style={{ flex: "0 0 auto", fontSize: 13.5, fontWeight: 700, color: !it.empezo ? "var(--texto-suave)" : it.completa ? "#0f6e56" : it.vencida ? "#993c1d" : "#ba7517" }}>
                {it.frecuencia === "programada"
                  ? textoProgramada(it)
                  : !it.empezo
                  ? `Empieza el ${it.desde.split("-").reverse().join("-")}`
                  : it.vencida
                  ? `Vencido el ${it.hasta.split("-").reverse().join("-")} · ${it.hechasReales} de ${it.cantidad}`
                  : it.completa
                  ? `✓ ${it.hechasReales} de ${it.cantidad} ${periodo}`
                  : `${it.hechasReales} de ${it.cantidad} ${periodo} · faltan ${it.pendientes}`}
              </div>
              {onIniciar && (
                <button className={`cdr-nav-btn ${it.pendientes ? "prim" : ""}`} disabled={it.bloqueadaHoy || it.completa} title={it.completa ? "Ya cumpliste lo asignado en este periodo" : it.bloqueadaHoy ? "Solo se puede hacer el día programado" : ""} onClick={() => onIniciar(it.formulario, a.reunionId)}>
                  {it.completa ? "✓ Ya realizada" : it.bloqueadaHoy ? "🔒 Hoy no le toca" : "Iniciar"}
                </button>
              )}
            </div>
          );
        })}
      </div>
  );
}
