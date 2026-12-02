// Tabla de lo que le toca hacer a cada evaluador en un mes: nombre, día, detalle, rango de fechas para
// ejecutarlo y su cumplimiento. Sirve para la vista «Tabla» del calendario y para bajarla en Excel.
import { baseDeRango, desdeDelTramo, etiquetaCadencia, fechaLocal, fechasDelRango, hechasEnAsignacion, limitesDelPeriodo as limitesBase, periodosDelMes, soloElDia } from "./asignaciones.js";
import { campoAsignable, datosDePregunta, opcionesQueTocan, patiosProgramados } from "./listados.js";

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const ddmmaaaa = (f) => String(f || "").slice(0, 10).split("-").reverse().join("-");
export const nombreDelDia = (f) => { const d = fechaLocal(f); return d ? DIAS[d.getDay()] : ""; };
const suma = (f, n) => { const d = fechaLocal(f); d.setDate(d.getDate() + n); return iso(d); };

/** Límites reales del periodo (aunque se pasen del mes) según la frecuencia. */
function limitesDelPeriodo(frecuencia, cierra) {
  const f = iso(cierra);
  const [a, m, dd] = f.split("-").map(Number);
  if (frecuencia === "diaria") return [f, f];
  if (frecuencia === "semanal") { const dow = (cierra.getDay() + 6) % 7; return [suma(f, -dow), suma(f, 6 - dow)]; }
  if (frecuencia === "quincenal") return dd <= 15 ? [`${a}-${String(m).padStart(2, "0")}-01`, `${a}-${String(m).padStart(2, "0")}-15`] : [`${a}-${String(m).padStart(2, "0")}-16`, iso(new Date(a, m, 0))];
  return [`${a}-${String(m).padStart(2, "0")}-01`, iso(new Date(a, m, 0))]; // mensual
}

/**
 * Filas del mes (mes = "AAAA-MM") para una o varias asignaciones.
 * estado: "cumplida" | "atrasada" | "hoy" | "en_curso" | "por_venir"
 * estandarDe(asignación, persona, frecuencia, fecha, cantidad) → el estándar específico que toca (texto).
 */
export function filasDeTabla(asignaciones, evals, mes, hoy, nombreFormulario = () => "", estandarDe = () => "") {
  const [anio, mesN] = mes.split("-").map(Number);
  const filas = [];
  for (const a of asignaciones) {
    const personas = (a.personas || []).filter((p) => p && (p.nombre || p.uid));
    for (const p of personas) {
      const frecuencia = p.frecuencia || "semanal";
      const reunion = a.reunionNombre || "";
      const formulario = nombreFormulario(a) || "";
      const base = [formulario, reunion].filter(Boolean).join(" · ");
      const hechas = hechasEnAsignacion(a, p, evals, frecuencia);
      const baseR = baseDeRango(a, p);
      if (baseR) {
        // Ejecutar en cualquier día del rango: una fila por semana/quincena/mes con las fechas sorteadas dentro.
        const grupos = new Map();
        [...new Set(p.fechas || [])].sort().forEach((f) => { const [d1] = limitesBase(baseR, f); if (!grupos.has(d1)) grupos.set(d1, fechasDelRango(baseR, p.fechas, f)); });
        for (const [d1, fs] of [...grupos.entries()].sort()) {
          const d2 = limitesBase(baseR, d1)[1];
          if (!(d1.startsWith(mes) || d2.startsWith(mes))) continue;
          const hs = hechas.filter((h) => fs.includes(h.periodo)).length;
          const n = fs.length;
          const estandar = [...new Set(fs.map((f) => estandarDe(a, p, "programada", f, 1)).filter(Boolean))].join(" · ");
          filas.push({
            nombre: p.nombre, fecha: d1, dia: "Cualquier día del rango", estandar,
            detalle: `${base}${base ? " · " : ""}${etiquetaCadencia(n, baseR)}`,
            desde: d1, hasta: d2, hechas: Math.min(hs, n), exigido: n,
            estado: hs >= n ? "cumplida" : d2 < hoy ? "atrasada" : d1 > hoy ? "por_venir" : "en_curso",
          });
        }
        continue;
      }
      if (frecuencia === "programada") {
        const estricto = soloElDia(a);
        const fechas = [...new Set(p.fechas || [])].sort();
        fechas.filter((f) => f.startsWith(mes)).forEach((f) => {
          const sig = fechas.find((x) => x > f);
          const hecha = hechas.some((h) => h.periodo === f);
          const hab = (a.desfases || []).some((d) => d.fecha === f && (p.uid ? d.uid === p.uid : d.nombre === p.nombre));
          // Solo el día programado: se ejecuta ese día. Si no, hasta el día antes de la siguiente fecha.
          const hasta = estricto || !sig ? f : suma(sig, -1);
          filas.push({
            nombre: p.nombre, fecha: f, dia: `${nombreDelDia(f)} ${ddmmaaaa(f)}`, estandar: estandarDe(a, p, "programada", f, 1),
            detalle: `${base}${base ? " · " : ""}${etiquetaCadencia(1, "programada", "", p.base)}${hab ? " · habilitada con desfase" : ""}`,
            desde: f, hasta, hechas: hecha ? 1 : 0, exigido: 1,
            estado: hecha ? "cumplida" : f < hoy ? "atrasada" : f === hoy ? "hoy" : "por_venir",
          });
        });
        continue;
      }
      if (frecuencia === "unica") {
        const desde = desdeDelTramo(a, p) || "";
        const hasta = p.hasta || "";
        const n = Math.max(1, Number(p.cantidad) || 1);
        const hs = hasta || desde ? hechas.filter((h) => (!desde || h.fecha >= desde) && (!hasta || h.fecha <= hasta)).length : hechas.length;
        if ((desde && desde.slice(0, 7) > mes) || (hasta && hasta.slice(0, 7) < mes)) continue;
        filas.push({
          nombre: p.nombre, fecha: desde || hasta || `${mes}-01`, dia: "Cualquier día del rango", estandar: "",
          detalle: `${base}${base ? " · " : ""}${etiquetaCadencia(n, "unica", "")}`,
          desde, hasta, hechas: Math.min(hs, n), exigido: n,
          estado: hs >= n ? "cumplida" : hasta && hasta < hoy ? "atrasada" : desde && desde > hoy ? "por_venir" : "en_curso",
        });
        continue;
      }
      const n = Math.max(1, Number(p.cantidad) || 1);
      const desdeControl = desdeDelTramo(a, p);
      periodosDelMes(frecuencia, anio, mesN - 1).forEach(({ clave, cierra }) => {
        const [d1, d2] = limitesDelPeriodo(frecuencia, cierra);
        if (desdeControl && d2 < desdeControl) return; // aún no le tocaba
        const hs = hechas.filter((h) => h.periodo === clave).length;
        filas.push({
          nombre: p.nombre, fecha: d1, dia: frecuencia === "diaria" ? `${nombreDelDia(d1)} ${ddmmaaaa(d1)}` : "Cualquier día del rango",
          estandar: estandarDe(a, p, frecuencia, d1, n),
          detalle: `${base}${base ? " · " : ""}${etiquetaCadencia(n, frecuencia)}`,
          desde: d1, hasta: d2, hechas: Math.min(hs, n), exigido: n,
          estado: hs >= n ? "cumplida" : d2 < hoy ? "atrasada" : d1 > hoy ? "por_venir" : "en_curso",
        });
      });
    }
  }
  return filas.sort((x, y) => x.fecha.localeCompare(y.fecha) || String(x.nombre).localeCompare(String(y.nombre), "es"));
}

/** Crea la función que dice qué estándar (opción del listado) le toca a la persona, según el formulario y los listados. */
export function crearEstandarDe(formDe, listados) {
  return (a, p, frecuencia, fecha, cantidad = 1) => {
    const campo = campoAsignable(formDe(a));
    if (!campo || !p || frecuencia === "unica") return "";
    const datos = datosDePregunta(campo, listados);
    if (frecuencia === "programada") return (patiosProgramados({ asignacionId: a.id, persona: p, alcance: p.alcance, datos }).find((x) => x.fecha === fecha) || {}).opcion || "";
    return opcionesQueTocan({ asignacionId: a.id, persona: p, alcance: p.alcance, datos, frecuencia, cantidad, fecha: fechaLocal(fecha) || new Date() }).join(" · ");
  };
}

export const ETIQUETA_FILA = { cumplida: "Cumplida", atrasada: "No cumplida", hoy: "Para hoy", en_curso: "En curso", por_venir: "Por venir" };

/** Cumplimiento del conjunto: cumplidas sobre lo que ya debía estar (vencido o cumplido). */
export function cumplimientoDeFilas(filas) {
  const exigible = filas.filter((f) => f.estado === "cumplida" || f.estado === "atrasada");
  const hechas = exigible.filter((f) => f.estado === "cumplida").length;
  return { hechas, exigible: exigible.length, porcentaje: exigible.length ? Math.round((hechas * 100) / exigible.length) : null };
}

/** Baja la tabla en Excel (.xlsx). */
export async function descargarExcel(filas, { titulo = "Programación", archivo = "programacion" } = {}) {
  const XLSX = await import("xlsx");
  const cab = ["Nombre", "Día", "Estándar", "Detalle", "Ejecutar desde", "Ejecutar hasta", "Hechas", "Exigidas", "Cumplimiento"];
  const datos = filas.map((f) => [
    f.nombre, f.dia, f.estandar || "", f.detalle, ddmmaaaa(f.desde), ddmmaaaa(f.hasta), f.hechas, f.exigido, ETIQUETA_FILA[f.estado] || f.estado,
  ]);
  const ws = XLSX.utils.aoa_to_sheet([cab, ...datos]);
  ws["!cols"] = [{ wch: 26 }, { wch: 24 }, { wch: 44 }, { wch: 60 }, { wch: 14 }, { wch: 14 }, { wch: 8 }, { wch: 9 }, { wch: 14 }];
  ws["!autofilter"] = { ref: `A1:I${datos.length + 1}` };
  ws["!freeze"] = { xSplit: 0, ySplit: 1 };
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, String(titulo).replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Programación");
  XLSX.writeFile(wb, `${archivo}.xlsx`);
}
