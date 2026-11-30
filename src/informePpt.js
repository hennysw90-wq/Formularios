// Informe ejecutivo en PowerPoint (estilo Lomas Bayas: Montserrat, azul oscuro y turquesa sobre fondo blanco).
// Se arma en el navegador con pptxgenjs; la librería se carga solo al exportar.
const C = { navy: "1C3752", teal: "00A5A2", teal2: "00B3B0", ambar: "E0A030", verde: "1D7A5F", rojo: "C0392B", naranja: "D65511", gris: "5C6E6B", claro: "ECEEEE", blanco: "FFFFFF" };
const FONT = "Montserrat";
const colorCump = (p) => (p === null || p === undefined ? C.gris : p >= 95 ? C.verde : p >= 80 ? C.ambar : C.rojo);
const colorDim = (p) => (p === null || p === undefined ? C.gris : p >= 85 ? C.verde : p >= 70 ? C.ambar : C.rojo);
const corta = (t, n) => { const s = String(t || ""); return s.length > n ? `${s.slice(0, n - 1).trim()}…` : s; };
const flecha = (d) => (d === null || d === undefined ? "—" : d > 0.4 ? `▲ +${d.toFixed(1)}` : d < -0.4 ? `▼ ${d.toFixed(1)}` : "＝");
const colorFlecha = (d) => (d === null || d === undefined || Math.abs(d) <= 0.4 ? C.gris : d > 0 ? C.verde : C.rojo);

async function dataUrl(url) {
  try {
    const blob = await (await fetch(url)).blob();
    return await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  } catch { return null; }
}

export async function exportarPpt({ formulario, periodo, filtros = "", cump, datos, logoUrl, nombreArchivo }) {
  const { default: Pptx } = await import("pptxgenjs");
  const logo = logoUrl ? await dataUrl(logoUrl) : null;
  const pres = new Pptx();
  pres.layout = "LAYOUT_16x9"; // 10 x 5.625 pulgadas
  pres.title = `Informe ejecutivo · ${formulario}`;
  pres.company = "Lomas Bayas";
  pres.theme = { headFontFace: FONT, bodyFontFace: FONT };

  pres.defineSlideMaster({
    title: "CONTENIDO", background: { color: C.blanco },
    objects: [
      { rect: { x: 0, y: 0, w: 10, h: 0.09, fill: { color: C.teal2 } } },
      { text: { text: `${formulario} · ${periodo}`, options: { x: 0.5, y: 5.28, w: 8, h: 0.25, fontFace: FONT, fontSize: 8, color: C.gris, margin: 0 } } },
    ],
    slideNumber: { x: 9.1, y: 5.28, w: 0.5, h: 0.25, fontFace: FONT, fontSize: 8, color: C.gris },
  });

  const T = (s, text, o) => s.addText(text, { isTextBox: true, fontFace: FONT, margin: 0, ...o });
  const nueva = (titulo, sub) => {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    T(s, titulo, { x: 0.5, y: 0.28, w: 9, h: 0.5, fontSize: 20, bold: true, color: C.navy, valign: "middle" });
    if (sub) T(s, sub, { x: 0.5, y: 0.78, w: 9, h: 0.3, fontSize: 10.5, color: C.gris, valign: "middle" });
    return s;
  };
  const kpi = (s, x, y, w, titulo, valor, color = C.navy) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.95, rectRadius: 0.08, fill: { color: C.blanco }, line: { color: "D3D9D8", width: 1 } });
    T(s, titulo, { x: x + 0.12, y: y + 0.08, w: w - 0.24, h: 0.3, fontSize: 9, bold: true, color: C.gris, valign: "middle" });
    T(s, String(valor), { x: x + 0.12, y: y + 0.38, w: w - 0.24, h: 0.5, fontSize: 24, bold: true, color, valign: "middle" });
  };
  const th = (t, align = "left") => ({ text: t, options: { bold: true, color: C.blanco, fill: { color: C.teal2 }, fontSize: 9.5, align, fontFace: FONT } });
  const tc = (t, o = {}) => ({ text: String(t), options: { fontSize: 9.5, color: C.navy, fontFace: FONT, ...o } });
  const borde = { type: "solid", color: "DADFDE", pt: 0.75 };

  // ── Portada ──
  const p = pres.addSlide();
  p.background = { color: C.blanco };
  p.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.45, h: 5.625, fill: { color: C.teal2 }, line: { color: C.teal2, width: 0 } });
  p.addShape(pres.shapes.RECTANGLE, { x: 0.45, y: 0, w: 9.55, h: 0.09, fill: { color: C.navy }, line: { color: C.navy, width: 0 } });
  if (logo) p.addImage({ data: logo, x: 7.6, y: 0.45, w: 1.9, h: 0.98 });
  T(p, "INFORME EJECUTIVO", { x: 1.1, y: 1.7, w: 7, h: 0.35, fontSize: 12, bold: true, color: C.teal, charSpacing: 3 });
  T(p, "Cumplimiento y resultados de las evaluaciones", { x: 1.1, y: 2.1, w: 7.8, h: 1.1, fontSize: 28, bold: true, color: C.navy, valign: "top" });
  T(p, formulario, { x: 1.1, y: 3.35, w: 7.8, h: 0.4, fontSize: 16, color: C.navy, bold: true });
  T(p, periodo, { x: 1.1, y: 3.8, w: 7.8, h: 0.35, fontSize: 13, color: C.gris });
  if (filtros) T(p, corta(filtros, 160), { x: 1.1, y: 4.2, w: 7.8, h: 0.5, fontSize: 9.5, color: C.gris, valign: "top" });
  T(p, `Emitido el ${new Date().toLocaleDateString("es-CL")}`, { x: 1.1, y: 4.9, w: 5, h: 0.3, fontSize: 10, color: C.gris });

  // ── Resumen ejecutivo ──
  const r = nueva("Resumen ejecutivo", periodo);
  const k = [
    ["Cumplimiento", cump.general === null ? "—" : `${cump.general}%`, colorCump(cump.general)],
    ["Confirmaciones hechas", `${cump.hechas} / ${cump.exigido}`, C.navy],
    ["Índice promedio de las evaluaciones", datos.indice === null ? "—" : `${datos.indice}%`, colorDim(datos.indice)],
    ["Evaluadores en verde / ámbar / rojo", `${cump.verde} / ${cump.ambar} / ${cump.rojo}`, C.navy],
    ["Compromisos cumplidos", `${datos.comp.ok} de ${datos.comp.total}`, datos.comp.total ? colorCump(Math.round((datos.comp.ok * 100) / datos.comp.total)) : C.gris],
    ["Compromisos vencidos", datos.comp.venc + datos.comp.noc, datos.comp.venc + datos.comp.noc ? C.rojo : C.verde],
  ];
  k.forEach(([t, v, c], i) => kpi(r, 0.5 + (i % 3) * 3.05, 1.3 + Math.floor(i / 3) * 1.1, 2.9, t, v, c));
  const msgs = [];
  if (cump.frase) msgs.push(cump.frase);
  const ev = datos.evolucion;
  if (ev && ev.filas.length > 1) msgs.push(`Dimensión más débil: ${ev.filas[0].nombre} (${ev.filas[0].prom}%). Más fuerte: ${ev.filas[ev.filas.length - 1].nombre} (${ev.filas[ev.filas.length - 1].prom}%).`);
  if (datos.brechas[0]) msgs.push(`Mayor brecha: ${corta(datos.brechas[0].clave, 70)} (logro ${datos.brechas[0].cumplimiento}%).`);
  T(r, msgs.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < msgs.length - 1, paraSpaceAfter: 6 } })), { x: 0.5, y: 3.65, w: 9, h: 1.5, fontSize: 11, color: C.navy, valign: "top" });

  // ── Cumplimiento por evaluador ──
  const filas = cump.filas;
  const POR = 10;
  const paginas = Math.max(1, Math.ceil(filas.length / POR));
  for (let pg = 0; pg < paginas; pg++) {
    const s = nueva(`Cumplimiento de asignaciones${paginas > 1 ? ` (${pg + 1}/${paginas})` : ""}`, "Confirmaciones hechas sobre exigidas por evaluador · semáforo 95 % verde, 80 % ámbar");
    const rows = [[th("Evaluador"), th("Área"), th("Hechas / exigidas", "center"), th("%", "center")]];
    filas.slice(pg * POR, pg * POR + POR).forEach((f) => rows.push([
      tc(corta(f.nombre, 34), { bold: true }), tc(corta(f.area, 30)),
      tc(`${f.hechas} / ${f.exigido}${f.reales > f.hechas ? ` (${f.reales} hechas)` : ""}`, { align: "center" }),
      tc(f.porcentaje === null ? "—" : `${f.porcentaje}%`, { align: "center", bold: true, color: colorCump(f.porcentaje) }),
    ]));
    if (pg === paginas - 1) rows.push([tc("Total", { bold: true }), tc(""), tc(`${cump.hechas} / ${cump.exigido}`, { align: "center", bold: true }), tc(cump.general === null ? "—" : `${cump.general}%`, { align: "center", bold: true, color: colorCump(cump.general) })]);
    if (filas.length === 0) rows.push([tc("Sin asignaciones con exigencia en el periodo", { colspan: 4 })]);
    s.addTable(rows, { x: 0.5, y: 1.25, w: 9, colW: [3.2, 2.7, 2, 1.1], rowH: 0.32, border: borde, valign: "middle" });
  }

  // ── Evolución por dimensión ──
  const e = nueva("Evolución por dimensión", ev ? `Puntaje promedio por ${ev.semanal ? "semana" : "mes"} · ${datos.nEval} evaluaciones` : "");
  if (!ev) T(e, "Sin evaluaciones enviadas en el periodo.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  else {
    const llena = (serie) => { let ult = null; const sinInicio = serie.find((v) => v !== null) ?? 0; return serie.map((v) => { if (v !== null) ult = v; return ult ?? sinInicio; }); };
    const paleta = [C.teal, C.navy, C.ambar, C.naranja, C.verde, C.gris, C.rojo, "7A5AA6"];
    e.addChart(pres.charts.LINE, ev.filas.map((f) => ({ name: corta(f.nombre, 28), labels: ev.cols.map((c) => c.etiqueta), values: llena(f.serie) })), {
      x: 0.4, y: 1.15, w: 5.6, h: 3.95, chartColors: paleta, lineSize: 2.5, lineDataSymbolSize: 7,
      showLegend: true, legendPos: "b", legendFontSize: 9, legendFontFace: FONT, legendColor: C.navy,
      catAxisLabelFontSize: 9, catAxisLabelFontFace: FONT, catAxisLabelColor: C.gris,
      valAxisLabelFontSize: 9, valAxisLabelFontFace: FONT, valAxisLabelColor: C.gris, valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20,
      valGridLine: { color: "E2E6E5", size: 0.75 }, catGridLine: { style: "none" },
    });
    const rows = [[th("Dimensión"), th("Prom.", "center"), th("vs ant.", "center")]];
    ev.filas.forEach((f) => rows.push([tc(corta(f.nombre, 24), { bold: true, fontSize: 9 }), tc(`${f.prom}%`, { align: "center", bold: true, color: colorDim(f.prom) }), tc(flecha(f.delta), { align: "center", bold: true, color: colorFlecha(f.delta), fontSize: 9 })]));
    e.addTable(rows, { x: 6.2, y: 1.3, w: 3.4, colW: [1.7, 0.8, 0.9], rowH: 0.34, border: borde, valign: "middle" });
    T(e, "Si una semana o mes no tuvo evaluaciones de una dimensión, la línea mantiene el valor anterior. «vs ant.»: puntos porcentuales frente a un periodo de igual largo previo.", { x: 6.2, y: 4.35, w: 3.4, h: 0.75, fontSize: 8, color: C.gris, valign: "top" });
  }

  // ── Pareto de preguntas por brecha (todas) + resultado general ──
  const b = nueva("Pareto de preguntas por brecha", "Barras: brecha de cada pregunta (100 % menos el logro) · Línea: % acumulado de la brecha total");
  const top = datos.brechas;
  if (!top.length) T(b, "Sin evaluaciones enviadas en el periodo.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  else {
    const labels = top.map((c) => c.codigo);
    const corte = (() => { const i = top.findIndex((c) => c.acum >= 80); return i === -1 ? top.length - 1 : i; })();
    const muchas = top.length > 16;
    b.addChart([
      { type: pres.charts.BAR, data: [{ name: "Brecha (pts)", labels, values: top.map((c) => c.brecha) }], options: { chartColors: top.map((_, i) => (i <= corte ? C.teal : "B7C2C0")), barGapWidthPct: 30, showValue: !muchas, dataLabelPosition: "outEnd", dataLabelFontSize: 8, dataLabelFontFace: FONT, dataLabelColor: C.navy } },
      { type: pres.charts.LINE, data: [{ name: "% acumulado", labels, values: top.map((c) => c.acum) }], options: { chartColors: [C.navy], lineSize: 2, lineDataSymbolSize: muchas ? 4 : 6, secondaryValAxis: true, secondaryCatAxis: true } },
    ], {
      x: 0.3, y: 1.15, w: 6.5, h: 3.95,
      valAxes: [
        { valAxisLabelFontSize: 8, valAxisLabelFontFace: FONT, valAxisLabelColor: C.gris, valAxisMinVal: 0, valGridLine: { color: "E2E6E5", size: 0.75 } },
        { valAxisLabelFontSize: 8, valAxisLabelFontFace: FONT, valAxisLabelColor: C.gris, valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 25, valGridLine: { style: "none" } },
      ],
      catAxes: [
        { catAxisLabelFontSize: muchas ? 7 : 9, catAxisLabelFontFace: FONT, catAxisLabelColor: C.navy },
        { catAxisHidden: true },
      ],
      showLegend: true, legendPos: "b", legendFontSize: 9, legendFontFace: FONT, legendColor: C.navy,
    });
    T(b, `${corte + 1} de ${top.length} preguntas explican el ${top[corte].acum}% de la brecha total (barras turquesa). Detalle en las láminas siguientes.`, { x: 0.5, y: 5.0, w: 6.2, h: 0.25, fontSize: 8, color: C.gris });

    // Resultado general + mini evolución del índice
    const g = datos.general;
    b.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.0, y: 1.2, w: 2.7, h: 3.85, rectRadius: 0.08, fill: { color: C.blanco }, line: { color: "D3D9D8", width: 1 } });
    T(b, "RESULTADO GENERAL", { x: 7.15, y: 1.3, w: 2.4, h: 0.25, fontSize: 8.5, bold: true, color: C.gris, charSpacing: 1 });
    T(b, g.indice === null ? "—" : `${g.indice}%`, { x: 7.15, y: 1.55, w: 2.4, h: 0.6, fontSize: 32, bold: true, color: colorDim(g.indice), valign: "middle" });
    T(b, `índice promedio · ${g.n} evaluaciones` + (g.delta !== null ? `\n${flecha(g.delta)} pts vs periodo anterior` : ""), { x: 7.15, y: 2.15, w: 2.4, h: 0.5, fontSize: 8.5, color: g.delta !== null ? colorFlecha(g.delta) : C.gris, valign: "top" });
    if (g.serie.length > 1) {
      b.addChart(pres.charts.LINE, [{ name: "Índice", labels: g.serie.map((x) => x.etiqueta), values: g.serie.map((x) => x.v ?? 0) }], {
        x: 7.05, y: 2.7, w: 2.6, h: 1.55, chartColors: [C.teal], lineSize: 2.25, lineDataSymbolSize: 5, showLegend: false,
        catAxisLabelFontSize: 7, catAxisLabelFontFace: FONT, catAxisLabelColor: C.gris, valAxisLabelFontSize: 7, valAxisLabelFontFace: FONT, valAxisLabelColor: C.gris,
        valAxisMinVal: Math.max(0, Math.floor((Math.min(...g.serie.map((x) => x.v ?? 100)) - 10) / 10) * 10), valAxisMaxVal: 100, valAxisMajorUnit: 20,
        valGridLine: { color: "E2E6E5", size: 0.5 }, catGridLine: { style: "none" },
      });
    }
    T(b, `Evolución del índice por ${g.semanal ? "semana" : "mes"}`, { x: 7.15, y: 4.25, w: 2.4, h: 0.2, fontSize: 7.5, color: C.gris });
    T(b, `Efectivas ${g.dist.efectiva} · En desarrollo ${g.dist.desarrollo} · Intervención ${g.dist.intervencion}`, { x: 7.15, y: 4.5, w: 2.4, h: 0.45, fontSize: 8, color: C.navy, valign: "top" });

    // Detalle: todas las preguntas, 11 por lámina
    const PORP = 11;
    const nPag = Math.ceil(top.length / PORP);
    for (let pg = 0; pg < nPag; pg++) {
      const d = nueva(`Brecha por pregunta${nPag > 1 ? ` (${pg + 1}/${nPag})` : ""}`, "De mayor a menor brecha · ● = pregunta crítica");
      const rows = [[th("#", "center"), th("Cód."), th("Pregunta"), th("Dimensión"), th("Logro", "center"), th("Brecha", "center"), th("Acum.", "center"), th("vs ant.", "center")]];
      top.slice(pg * PORP, pg * PORP + PORP).forEach((c, i) => rows.push([
        tc(pg * PORP + i + 1, { align: "center", bold: true, fontSize: 8.5 }), tc(c.codigo, { bold: true, fontSize: 8.5 }),
        tc(corta(String(c.clave).split(" · ").slice(1).join(" · ") || c.clave, 46) + (c.critico ? " ●" : ""), { fontSize: 8.5 }), tc(corta(c.bloque, 22), { fontSize: 8.5 }),
        tc(`${c.cumplimiento}%`, { align: "center", fontSize: 8.5, color: colorDim(c.cumplimiento) }), tc(`${c.brecha}`, { align: "center", bold: true, color: C.rojo, fontSize: 8.5 }),
        tc(`${c.acum}%`, { align: "center", fontSize: 8.5 }), tc(flecha(c.delta), { align: "center", bold: true, color: colorFlecha(c.delta), fontSize: 8 }),
      ]));
      d.addTable(rows, { x: 0.5, y: 1.2, w: 9, colW: [0.4, 0.6, 3.2, 1.8, 0.7, 0.75, 0.775, 0.775], rowH: 0.3, border: borde, valign: "middle" });
    }
  }

  // ── Compromisos ──
  const m = nueva("Compromisos de los líderes", "Compromisos de mejora registrados en el periodo");
  const cm = datos.comp;
  if (!cm.total) T(m, "No hay compromisos de mejora registrados en el periodo.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  else {
    [["Compromisos", cm.total, C.navy], ["Cumplidos", cm.ok, C.verde], ["Parciales / pendientes", cm.parcial + cm.pend, C.ambar], ["Vencidos / no cumplidos", cm.venc + cm.noc, cm.venc + cm.noc ? C.rojo : C.verde], ["Rechazados", cm.rech, C.gris]]
      .forEach(([t, v, c], i) => kpi(m, 0.5 + i * 1.82, 1.2, 1.7, t, v, c));
    const rows = [[th("Líder"), th("Total", "center"), th("Cumplidos", "center"), th("Pendientes", "center"), th("Vencidos", "center")]];
    cm.lideres.slice(0, 7).forEach((l) => rows.push([tc(corta(l.lider, 30), { bold: true }), tc(l.total, { align: "center" }), tc(l.ok, { align: "center", color: C.verde }), tc(l.pend, { align: "center" }), tc(l.venc, { align: "center", bold: !!l.venc, color: l.venc ? C.rojo : C.navy })]));
    m.addTable(rows, { x: 0.5, y: 2.4, w: 9, colW: [3.8, 1.2, 1.4, 1.4, 1.2], rowH: 0.32, border: borde, valign: "middle" });
    if (cm.lideres.length > 7) T(m, `y ${cm.lideres.length - 7} líderes más`, { x: 0.5, y: 5.0, w: 9, h: 0.22, fontSize: 8, color: C.gris });
  }
  if (cm.vencidos.length) {
    const v = nueva("Compromisos vencidos o no cumplidos", "Los más recientes del periodo");
    const rows = [[th("Líder"), th("Compromiso"), th("Plazo", "center"), th("Responsable")]];
    cm.vencidos.forEach((c) => rows.push([tc(corta(c.lider, 24), { bold: true, fontSize: 9 }), tc(corta(c.accion, 90), { fontSize: 9 }), tc(c.fecha ? `${c.fecha.slice(8, 10)}-${c.fecha.slice(5, 7)}` : "—", { align: "center", fontSize: 9 }), tc(corta(c.responsable, 22), { fontSize: 9 })]));
    v.addTable(rows, { x: 0.5, y: 1.3, w: 9, colW: [1.9, 4.6, 0.8, 1.7], rowH: 0.4, border: borde, valign: "middle" });
  }

  // ── Oportunidades y fortalezas ──
  const o = nueva("Oportunidades de mejora y fortalezas", "Lo que más se repite en el feedback de las evaluaciones");
  const op = datos.opor;
  const col = (x, titulo, color, items, vacio) => {
    o.addShape(pres.shapes.RECTANGLE, { x, y: 1.3, w: 4.4, h: 0.05, fill: { color }, line: { color, width: 0 } });
    T(o, titulo, { x, y: 1.4, w: 4.4, h: 0.35, fontSize: 12, bold: true, color });
    if (!items.length) return T(o, vacio, { x, y: 1.85, w: 4.4, h: 0.4, fontSize: 10, color: C.gris });
    T(o, items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1, paraSpaceAfter: 5 } })), { x, y: 1.85, w: 4.4, h: 2.4, fontSize: 10.5, color: C.navy, valign: "top" });
  };
  col(0.5, `Oportunidades más frecuentes (${op.total})`, C.ambar, op.oportunidades.slice(0, 6).map((g) => `${corta(g.criterio, 48)} — ${g.n}`), "Sin oportunidades registradas.");
  col(5.1, "Fortalezas más frecuentes", C.verde, op.fortalezas.slice(0, 6).map((g) => `${corta(g.criterio, 48)} — ${g.n}`), "Sin fortalezas registradas.");
  if (op.repetidas.length) {
    T(o, "Se repiten en el mismo líder", { x: 0.5, y: 4.0, w: 9, h: 0.3, fontSize: 11, bold: true, color: C.rojo });
    T(o, op.repetidas.slice(0, 3).map((x) => `${x.lider} · ${corta(x.criterio, 40)} (×${x.n})`).join("     "), { x: 0.5, y: 4.3, w: 9, h: 0.6, fontSize: 9.5, color: C.navy, valign: "top" });
  }

  // ── Feedback de la reunión ──
  const f = nueva("Feedback de la reunión", `${datos.fb.sesiones} sesiones · ${datos.fb.conFb} con feedback escrito`);
  if (!datos.fb.citas.length) T(f, "Ninguna sesión del periodo tiene feedback de la reunión escrito.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  datos.fb.citas.slice(0, 4).forEach((c, i) => {
    const y = 1.25 + i * 0.97;
    f.addShape(pres.shapes.RECTANGLE, { x: 0.5, y, w: 0.06, h: 0.85, fill: { color: C.teal2 }, line: { color: C.teal2, width: 0 } });
    T(f, `${c.lider || "—"} · ${c.referencia} · ${c.fecha}`, { x: 0.7, y, w: 8.8, h: 0.25, fontSize: 9, bold: true, color: C.gris });
    T(f, corta(c.texto, 260), { x: 0.7, y: y + 0.27, w: 8.8, h: 0.58, fontSize: 10, color: C.navy, valign: "top" });
  });

  await pres.writeFile({ fileName: nombreArchivo });
}
