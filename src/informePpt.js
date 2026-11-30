// Informe ejecutivo en PowerPoint (estilo Lomas Bayas: Montserrat, azul oscuro y turquesa sobre fondo blanco).
// Se arma en el navegador con pptxgenjs; la librería se carga solo al exportar.
const C = { navy: "1C3752", teal: "00A5A2", teal2: "00B3B0", ambar: "E0A030", verde: "1D7A5F", rojo: "C0392B", naranja: "D65511", gris: "5C6E6B", claro: "ECEEEE", blanco: "FFFFFF" };
const FONT = "Montserrat";
const colorCump = (p) => (p === null || p === undefined ? C.gris : p >= 95 ? C.verde : p >= 80 ? C.ambar : C.rojo);
const colorDim = (p) => (p === null || p === undefined ? C.gris : p >= 85 ? C.verde : p >= 70 ? C.ambar : C.rojo);
const corta = (t, n) => { const s = String(t || ""); return s.length > n ? `${s.slice(0, n - 1).trim()}…` : s; };
const flecha = (d) => (d === null || d === undefined ? "—" : d > 0.4 ? `▲ +${d.toFixed(1)}` : d < -0.4 ? `▼ ${d.toFixed(1)}` : "＝");
const colLogro = (v) => (v < 80 ? C.rojo : v < 95 ? C.ambar : C.verde);
const colorFlecha = (d) => (d === null || d === undefined || Math.abs(d) <= 0.4 ? C.gris : d > 0 ? C.verde : C.rojo);

async function dataUrl(url) {
  try {
    const blob = await (await fetch(url)).blob();
    return await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  } catch { return null; }
}

export async function exportarPpt({ formulario, periodo, filtros = "", cump, datos, logoUrl, logoOemsUrl, nombreArchivo, formato = "pptx", ventana = null }) {
  const Pptx = formato === "pdf" ? (await import("./informePdf.js")).PresHtml : (await import("pptxgenjs")).default;
  const logo = logoUrl ? await dataUrl(logoUrl) : null;
  const logoOems = logoOemsUrl ? await dataUrl(logoOemsUrl) : null;
  const pres = formato === "pdf" ? new Pptx(ventana) : new Pptx();
  pres.layout = "LAYOUT_16x9"; // 10 x 5.625 pulgadas
  pres.title = formulario;
  pres.company = "Lomas Bayas";
  pres.theme = { headFontFace: FONT, bodyFontFace: FONT };

  pres.defineSlideMaster({
    title: "CONTENIDO", background: { color: C.blanco },
    objects: [
      { rect: { x: 0, y: 0, w: 10, h: 0.09, fill: { color: C.teal2 } } },
      { text: { text: `${formulario} · ${periodo}`, options: { x: 0.5, y: 5.28, w: 8, h: 0.25, fontFace: FONT, fontSize: 8, color: C.gris, margin: 0 } } },
      ...(logoOems ? [{ image: { data: logoOems, x: 8.4, y: 5.3, w: 0.28, h: 0.24 } }] : []),
      ...(logo ? [{ image: { data: logo, x: 8.75, y: 5.31, w: 0.43, h: 0.22 } }] : []),
    ],
    slideNumber: { x: 9.1, y: 5.28, w: 0.45, h: 0.25, fontFace: FONT, fontSize: 8, color: C.gris, align: "right" },
  });

  const T = (s, text, o) => s.addText(text, { isTextBox: true, fontFace: FONT, margin: 0, ...o });
  const nueva = (titulo, sub) => {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    T(s, titulo, { x: 0.5, y: 0.3, w: 9, h: 0.45, fontSize: 17, bold: true, color: C.navy, valign: "middle" });
    if (sub) T(s, sub, { x: 0.5, y: 0.76, w: 9, h: 0.28, fontSize: 9.5, color: C.gris, valign: "middle" });
    return s;
  };
  const kpi = (s, x, y, w, titulo, valor, color = C.navy) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.95, rectRadius: 0.08, fill: { color: C.blanco }, line: { color: "D3D9D8", width: 1 } });
    T(s, titulo, { x: x + 0.12, y: y + 0.08, w: w - 0.24, h: 0.3, fontSize: 9, bold: true, color: C.gris, valign: "middle" });
    T(s, String(valor), { x: x + 0.12, y: y + 0.38, w: w - 0.24, h: 0.5, fontSize: 24, bold: true, color, valign: "middle" });
  };
  const th = (t, align = "left") => ({ text: t, options: { bold: true, color: C.blanco, fill: { color: C.teal2 }, fontSize: 8.5, align, fontFace: FONT } });
  const tc = (t, o = {}) => ({ text: String(t), options: { fontSize: 8.5, color: C.navy, fontFace: FONT, ...o } });
  const borde = { type: "solid", color: "DADFDE", pt: 0.75 };

  // ── Portada ──
  const p = pres.addSlide();
  p.background = { color: C.blanco };
  p.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.45, h: 5.625, fill: { color: C.teal2 }, line: { color: C.teal2, width: 0 } });
  p.addShape(pres.shapes.RECTANGLE, { x: 0.45, y: 0, w: 9.55, h: 0.09, fill: { color: C.navy }, line: { color: C.navy, width: 0 } });
  if (logo) p.addImage({ data: logo, x: 8.0, y: 0.5, w: 1.45, h: 0.75 });
  if (logoOems) p.addImage({ data: logoOems, x: 1.1, y: 0.5, w: 0.89, h: 0.75 });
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
    ["Compromisos en proceso de implementación", datos.comp.venc + datos.comp.noc, C.ambar],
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
      tc(`${f.hechas} / ${f.exigido}`, { align: "center" }),
      tc(f.porcentaje === null ? "—" : `${f.porcentaje}%`, { align: "center", bold: true, color: colorCump(f.porcentaje) }),
    ]));
    if (pg === paginas - 1) rows.push([tc("Total", { bold: true }), tc(""), tc(`${cump.hechas} / ${cump.exigido}`, { align: "center", bold: true }), tc(cump.general === null ? "—" : `${cump.general}%`, { align: "center", bold: true, color: colorCump(cump.general) })]);
    if (filas.length === 0) rows.push([tc("Sin asignaciones con exigencia en el periodo", { colspan: 4 })]);
    s.addTable(rows, { x: 0.5, y: 1.25, w: 9, colW: [3.2, 2.7, 2, 1.1], rowH: 0.32, border: borde, valign: "middle" });
  }

  // ── Evolución por dimensión ──
  const e = nueva("Evolución por dimensión", ev ? `Puntaje promedio por ${ev.modo === "fecha" ? "fecha de medición" : ev.modo === "semana" ? "semana" : "mes"} · ${datos.nEval} evaluaciones` : "");
  if (!ev) T(e, "Sin evaluaciones enviadas en el periodo.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  else {
    const paleta = [C.teal, C.navy, C.ambar, C.naranja, C.verde, C.gris, C.rojo, "7A5AA6"];
    const muchas = ev.cols.length > 8;
    e.addChart(pres.charts.LINE, ev.filas.map((f) => ({ name: corta(f.nombre, 28), labels: ev.cols.map((c) => c.etiqueta), values: f.serie })), {
      x: 0.3, y: 1.15, w: 6.1, h: 3.95, chartColors: paleta.slice(0, ev.filas.length), lineSize: 2.5, lineDataSymbolSize: 7,
      showValue: true, dataLabelPosition: "t", dataLabelFormatCode: '0"%"', dataLabelFontSize: muchas ? 6.5 : 8, dataLabelFontFace: FONT, dataLabelColor: C.navy, displayBlanksAs: "gap",
      showLegend: false,
      catAxisLabelFontSize: muchas ? 7 : 9, catAxisLabelFontFace: FONT, catAxisLabelColor: C.gris, catAxisLabelRotate: muchas ? 270 : 0,
      valAxisLabelFontSize: 9, valAxisLabelFontFace: FONT, valAxisLabelColor: C.gris, valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20,
      valGridLine: { color: "E2E6E5", size: 0.75 }, catGridLine: { style: "none" },
    });
    // Un anillo por dimensión: promedio del periodo con el nombre completo y el cambio frente al periodo anterior.
    const nF = ev.filas.length, cols = nF === 1 ? 1 : 2, filasG = Math.ceil(nF / cols);
    const gx = 6.55, gw = 3.15, cw = gw / cols, ch = Math.min(1.5, 3.7 / filasG), dia = Math.max(0.5, Math.min(1.0, ch - 0.5));
    ev.filas.forEach((f, k) => {
      const cx = gx + (k % cols) * cw, cy = 1.2 + Math.floor(k / cols) * ch, col = colorDim(f.prom);
      const v = Math.max(0, Math.min(100, Number(f.prom) || 0));
      e.addChart(pres.charts.DOUGHNUT, [{ name: f.nombre, labels: ["Promedio", "Brecha"], values: [v, 100 - v] }], {
        x: cx + (cw - dia) / 2, y: cy, w: dia, h: dia, holeSize: 72, chartColors: [col, "E6EBEA"], showLegend: false, showLabel: false, showValue: false, showPercent: false, showTitle: false, dataBorder: { pt: 0, color: "FFFFFF" },
      });
      T(e, `${f.prom}%`, { x: cx + (cw - dia) / 2, y: cy, w: dia, h: dia, fontSize: dia > 0.8 ? 9.5 : 8, bold: true, color: col, align: "center", valign: "middle" });
      T(e, [{ text: "● ", options: { color: paleta[k % paleta.length] } }, { text: f.nombre, options: { color: C.navy } }], { x: cx + 0.05, y: cy + dia + 0.03, w: cw - 0.1, h: 0.4, fontSize: 7.5, bold: true, align: "center", valign: "top" });
      if (f.delta !== null && f.delta !== undefined) T(e, `${flecha(f.delta)} pts vs anterior`, { x: cx + 0.05, y: cy + dia + 0.43, w: cw - 0.1, h: 0.15, fontSize: 6.5, color: colorFlecha(f.delta), align: "center", valign: "top" });
    });
    T(e, "El anillo es el promedio de la dimensión en el periodo. Cada punto del gráfico es su promedio en la fecha de medición.", { x: 6.55, y: 4.75, w: 3.15, h: 0.4, fontSize: 7, color: C.gris, valign: "top" });
  }

  // ── Pareto de preguntas por brecha (todas) + resultado general ──
  const b = nueva("Preguntas por nivel de cumplimiento", "Logro de cada pregunta, de menor a mayor · rojo bajo 80 %, amarillo de 80 a 95 %, verde de 95 a 100 %");
  const top = datos.brechas;
  if (!top.length) T(b, "Sin evaluaciones enviadas en el periodo.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  else {
    // Barras laterales: de menor a mayor cumplimiento (la brecha ya viene de mayor a menor). Las 5 más bajas, en rojo.
    const filasP = top.map((c) => ({ ...c, logroP: Math.round((100 - c.brecha) * 10) / 10 })).sort((x, y) => x.logroP - y.logroP);
    const n = filasP.length, colL = (v) => (v < 80 ? C.rojo : v < 95 ? C.ambar : C.verde), nRojo = filasP.filter((c) => c.logroP < 80).length;
    const ax0 = 0.5, aw = 6.3, y0 = 1.3, hArea = 3.3, xN = 2.7, xB = ax0 + xN + 0.1, wB = aw - xN - 0.55;
    const rowH = Math.min(0.3, hArea / n), barH = rowH * 0.68, fsP = Math.max(5, Math.min(8.5, rowH * 72 * 0.62));
    [0, 25, 50, 75, 100].forEach((t) => {
      const x = xB + (t / 100) * wB;
      b.addShape(pres.shapes.LINE, { x, y: y0 - 0.05, w: 0, h: n * rowH + 0.05, line: { color: t === 0 ? "9AA8A5" : "E2E6E5", width: 0.75 } });
      T(b, `${t}%`, { x: x - 0.25, y: y0 + n * rowH + 0.02, w: 0.5, h: 0.16, fontSize: 7, color: C.gris, align: "center" });
    });
    [80, 95].forEach((t) => b.addShape(pres.shapes.LINE, { x: xB + (t / 100) * wB, y: y0 - 0.05, w: 0, h: n * rowH + 0.05, line: { color: "9AA8A5", width: 1, dashType: "dash" } }));
    filasP.forEach((c, i) => {
      const y = y0 + i * rowH, col = colL(c.logroP), rojo = col === C.rojo;
      const maxCar = Math.floor((xN * 72) / (fsP * 0.56));
      const nom = `${c.codigo} · ${c.nombre}`;
      T(b, nom.length > maxCar ? `${nom.slice(0, maxCar - 1).trim()}…` : nom, { x: ax0, y, w: xN, h: rowH, fontSize: fsP, bold: rojo, color: C.navy, align: "right", valign: "middle", objectName: `nombre ${c.codigo}` });
      b.addShape(pres.shapes.RECTANGLE, { x: xB, y: y + (rowH - barH) / 2, w: Math.max(0.02, (c.logroP / 100) * wB), h: barH, fill: { color: col }, line: { color: col, width: 0 }, objectName: `barra ${c.codigo}` });
      T(b, `${c.logroP}%`, { x: xB + (c.logroP / 100) * wB + 0.05, y, w: 0.5, h: rowH, fontSize: fsP, bold: true, color: col, valign: "middle" });
    });
    // Leyenda
    [[C.rojo, "Menos de 80 %", 0.9], [C.ambar, "80 % a 95 %", 2.4], [C.verde, "95 % a 100 %", 3.8]].forEach(([c, t, x]) => {
      b.addShape(pres.shapes.RECTANGLE, { x, y: 4.8, w: 0.14, h: 0.1, fill: { color: c }, line: { color: c, width: 0 } });
      T(b, t, { x: x + 0.2, y: 4.75, w: 1.3, h: 0.2, fontSize: 8, color: C.navy, valign: "middle" });
    });
    T(b, `${nRojo} de ${n} preguntas están bajo 80 % de logro.`, { x: 0.5, y: 5.0, w: 6.2, h: 0.25, fontSize: 8, color: C.gris });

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
    T(b, `Evolución del índice por ${g.semanal ? "medición" : "mes"}`, { x: 7.15, y: 4.25, w: 2.4, h: 0.2, fontSize: 7.5, color: C.gris });
    T(b, `Efectivas ${g.dist.efectiva} · En desarrollo ${g.dist.desarrollo} · Intervención ${g.dist.intervencion}`, { x: 7.15, y: 4.5, w: 2.4, h: 0.45, fontSize: 8, color: C.navy, valign: "top" });

    // Detalle: cada pregunta con su nombre y su gráfico de líneas (porcentaje en cada medición)
    const PORP = 5;
    const nPag = Math.ceil(top.length / PORP);
    for (let pg = 0; pg < nPag; pg++) {
      const d = nueva(`Evolución por pregunta${nPag > 1 ? ` (${pg + 1}/${nPag})` : ""}`, "Logro de la pregunta en cada medición · rojo bajo 80 %, amarillo de 80 a 95 %, verde de 95 a 100 %");
      top.slice(pg * PORP, pg * PORP + PORP).forEach((c, i) => {
        const y = 1.18 + i * 0.78;
        d.addShape(pres.shapes.LINE, { x: 0.5, y: y + 0.76, w: 9, h: 0, line: { color: "D9DEDD", width: 0.75 } });
        T(d, [{ text: `${c.codigo}  `, options: { bold: true, color: C.navy } }, { text: c.nombre, options: { bold: true, color: C.navy } }, { text: c.critico ? "   (crítica)" : "", options: { color: C.gris, fontSize: 8.5 } }], { x: 0.5, y: y + 0.05, w: 2.9, h: 0.5, fontSize: 10, valign: "top" });
        T(d, `Brecha ${c.brecha} pts · logro ${c.cumplimiento}%`, { x: 0.5, y: y + 0.52, w: 2.9, h: 0.2, fontSize: 8, color: C.gris, valign: "middle" });
        const pts = (c.serie || []).map((v, k) => ({ v, e: (c.semanas || [])[k] })).filter((o) => o.v !== null);
        if (pts.length === 0) return T(d, "Sin mediciones", { x: 3.6, y: y + 0.25, w: 5, h: 0.25, fontSize: 9, color: C.gris });
        const gx = 3.5, gw = 6.1, slot = gw / pts.length, top0 = y + 0.2, bot0 = y + 0.5;
        const px = (k) => gx + slot * (k + 0.5), py = (v) => bot0 - (Math.max(0, Math.min(100, v)) / 100) * (bot0 - top0);
        d.addShape(pres.shapes.LINE, { x: gx, y: bot0 + 0.05, w: gw, h: 0, line: { color: "9AA8A5", width: 0.75 } });
        pts.forEach((o, k) => {
          if (k < pts.length - 1) {
            const x1 = px(k), y1 = py(o.v), x2 = px(k + 1), y2 = py(pts[k + 1].v);
            d.addShape(pres.shapes.LINE, { x: x1, y: Math.min(y1, y2), w: x2 - x1, h: Math.abs(y2 - y1), flipV: y2 < y1, line: { color: "9AA8A5", width: 1, dashType: "dash" } });
          }
        });
        pts.forEach((o, k) => {
          const col = colLogro(o.v);
          d.addShape(pres.shapes.OVAL, { x: px(k) - 0.05, y: py(o.v) - 0.05, w: 0.1, h: 0.1, fill: { color: col }, line: { color: col, width: 0 } });
          T(d, `${Math.round(o.v)}%`, { x: px(k) - slot / 2, y: py(o.v) - 0.2, w: slot, h: 0.15, fontSize: slot < 0.4 ? 6.5 : 7.5, color: C.navy, align: "center", valign: "middle" });
          if (pts.length <= 18 || k % 2 === 0) T(d, o.e || "", { x: px(k) - slot / 2, y: bot0 + 0.08, w: slot, h: 0.15, fontSize: 7, color: C.gris, align: "center", valign: "middle" });
        });
      });
    }
  }

  // ── Compromisos ──
  const m = nueva("Compromisos de los líderes", "Compromisos de mejora registrados en el periodo");
  const cm = datos.comp;
  if (!cm.total) T(m, "No hay compromisos de mejora registrados en el periodo.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  else {
    [["Compromisos", cm.total, C.navy], ["Cumplidos", cm.ok, C.verde], ["Parciales / pendientes", cm.parcial + cm.pend, C.ambar], ["En proceso de implementación", cm.venc + cm.noc, C.ambar], ["Rechazados", cm.rech, C.gris]]
      .forEach(([t, v, c], i) => kpi(m, 0.5 + i * 1.82, 1.2, 1.7, t, v, c));
    const rows = [[th("Líder"), th("Total", "center"), th("Cumplidos", "center"), th("Pendientes", "center"), th("En proceso", "center")]];
    cm.lideres.slice(0, 7).forEach((l) => rows.push([tc(corta(l.lider, 30), { bold: true }), tc(l.total, { align: "center" }), tc(l.ok, { align: "center", color: C.verde }), tc(l.pend, { align: "center" }), tc(l.venc, { align: "center", bold: !!l.venc, color: l.venc ? C.ambar : C.navy })]));
    m.addTable(rows, { x: 0.5, y: 2.4, w: 9, colW: [3.8, 1.2, 1.4, 1.4, 1.2], rowH: 0.32, border: borde, valign: "middle" });
    if (cm.lideres.length > 7) T(m, `y ${cm.lideres.length - 7} líderes más`, { x: 0.5, y: 5.0, w: 9, h: 0.22, fontSize: 8, color: C.gris });
  }
  // Todas las acciones comprometidas
  if (cm.filas && cm.filas.length) {
    const POR_A = 4;
    const nA = Math.ceil(cm.filas.length / POR_A);
    for (let pg = 0; pg < nA; pg++) {
      const v = nueva(`Acciones comprometidas y respuestas${nA > 1 ? ` (${pg + 1}/${nA})` : ""}`, "Acción comprometida, quién la emitió, su estado y las respuestas del líder y del evaluador");
      const rows = [[th("Líder"), th("Emitido por"), th("Acción comprometida"), th("Plazo", "center"), th("Estado", "center"), th("Respuestas")]];
      cm.filas.slice(pg * POR_A, pg * POR_A + POR_A).forEach((c) => {
        const mala = ["Vencido", "No cumplido"].includes(c.estado);
        let presupuesto = 330;
        const resp = (c.respuestas || []).length
          ? c.respuestas.flatMap((x, i, arr) => {
              const et = corta(`${x.t}${x.c ? ": " : ""}`, 80);
              const tx = corta(x.c || "", Math.max(30, presupuesto - et.length));
              presupuesto -= et.length + tx.length;
              return [{ text: et, options: { bold: true, color: C.gris, fontSize: 7, breakLine: false } }, { text: tx, options: { color: C.navy, fontSize: 7, breakLine: i < arr.length - 1 } }];
            })
          : [{ text: "Sin respuesta", options: { color: C.gris, fontSize: 7 } }];
        rows.push([tc(corta(c.lider, 22), { bold: true, fontSize: 8 }), tc(corta(c.evaluador || "—", 22), { fontSize: 7.5 }), tc(corta(`${c.accion}${c.responsable && c.responsable !== c.lider ? ` (resp.: ${c.responsable})` : ""}`, 150), { fontSize: 7.5, color: C.navy }), tc(c.fecha ? `${c.fecha.slice(8, 10)}-${c.fecha.slice(5, 7)}` : "—", { align: "center", fontSize: 8 }), tc(mala ? "En proceso de implementación" : c.estado, { align: "center", bold: true, fontSize: 7, color: mala ? C.ambar : ["Ejecutado", "Cumplido"].includes(c.estado) ? C.verde : C.navy }), { text: resp, options: { fontFace: FONT, valign: "top" } }]);
      });
      v.addTable(rows, { x: 0.5, y: 1.2, w: 9, colW: [1.0, 1.0, 2.1, 0.6, 1.3, 3.0], rowH: [0.28, 0.82, 0.82, 0.82, 0.82], border: borde, valign: "middle" });
    }
  }

  // ── Oportunidades y fortalezas: resumen ──
  const o = nueva("Oportunidades de mejora y fortalezas", "Preguntas con menor cumplimiento (80 % de la brecha) y las 5 mejor evaluadas");
  const op = datos.opor;
  const col = (x, titulo, color, items, vacio) => {
    o.addShape(pres.shapes.LINE, { x, y: 1.32, w: 4.4, h: 0, line: { color: C.navy, width: 1 } });
    T(o, titulo, { x, y: 1.4, w: 4.4, h: 0.35, fontSize: 11, bold: true, color: C.navy });
    if (!items.length) return T(o, vacio, { x, y: 1.85, w: 4.4, h: 0.4, fontSize: 10, color: C.gris });
    T(o, items.map((g, i) => ({ text: `${corta(g.criterio, 44)} — ${g.n}`, options: { bullet: true, breakLine: i < items.length - 1, paraSpaceAfter: 4, color: C.navy } })), { x, y: 1.85, w: 4.4, h: 2.2, fontSize: 10, color: C.navy, valign: "top" });
  };
  col(0.5, `Oportunidades en las ${op.nVitales} preguntas del Pareto (${op.total} de ${op.registradasOp})`, C.ambar, op.oportunidades.slice(0, 7), "Sin oportunidades registradas.");
  col(5.1, `Fortalezas en las 5 mejor evaluadas (${op.fortalezas.reduce((t, g) => t + g.n, 0)} de ${op.registradasFo})`, C.verde, op.fortalezas.slice(0, 7), "Sin fortalezas registradas.");
  if (op.repetidas.length) {
    T(o, "Se repiten en el mismo líder", { x: 0.5, y: 4.15, w: 9, h: 0.3, fontSize: 11, bold: true, color: C.navy });
    T(o, op.repetidas.slice(0, 3).map((x) => `${x.lider} · ${corta(x.criterio, 40)} (×${x.n})`).join("     "), { x: 0.5, y: 4.45, w: 9, h: 0.6, fontSize: 9.5, color: C.navy, valign: "top" });
  }

  // Tarjetas con los comentarios de las personas (se reparten en las láminas que hagan falta)
  const tarjetas = (titulo, sub, items, color, campos) => {
    const CHARS = 150, LH = 0.14;
    const hdr = (it) => (it.criterio ? 0.4 : 0.22);
    const alto = (it) => { const lineas = campos(it).reduce((n, [et, t]) => n + String(t || "").split("\n").reduce((m, par, k) => m + Math.max(1, Math.ceil(((k === 0 ? et.length + 2 : 0) + par.length) / CHARS)), 0), 0); return hdr(it) + lineas * LH + 0.14; };
    const paginas = []; let act = [], usado = 0;
    items.forEach((it) => { const h = alto(it); if (act.length && usado + h > 3.8) { paginas.push(act); act = []; usado = 0; } act.push({ it, h }); usado += h; });
    if (act.length) paginas.push(act);
    paginas.forEach((pgItems, k) => {
      const sl = nueva(`${titulo}${paginas.length > 1 ? ` (${k + 1}/${paginas.length})` : ""}`, sub);
      let y = 1.15;
      pgItems.forEach(({ it, h }) => {
        const rojo = it.urgente;
        T(sl, [{ text: `Emitido por ${it.evaluador || "—"}`, options: { bold: true, color: C.navy } }, { text: `   Líder evaluado: ${it.lider || "—"}${it.reunion ? ` · ${it.reunion}` : ""} · ${it.fecha}`, options: { color: C.gris } }], { x: 0.5, y, w: 9, h: 0.2, fontSize: 8, valign: "middle" });
        if (it.criterio) T(sl, `${it.criterio}${it.critico ? " (crítica)" : ""}`, { x: 0.5, y: y + 0.2, w: 9, h: 0.2, fontSize: 8, bold: true, color: rojo ? C.rojo : C.navy, valign: "middle" });
        T(sl, campos(it).flatMap(([et, t], i, arr) => [{ text: `${et}: `, options: { bold: true, color: C.gris, breakLine: false } }, { text: t, options: { color: C.navy, breakLine: i < arr.length - 1 } }]), { x: 0.5, y: y + hdr(it) + 0.02, w: 9, h: h - hdr(it) - 0.1, fontSize: 8, valign: "top" });
        sl.addShape(pres.shapes.LINE, { x: 0.5, y: y + h - 0.05, w: 9, h: 0, line: { color: "D9DEDD", width: 0.75 } });
        y += h;
      });
    });
  };
  const camposFb = (x) => [["Situación", x.situacion], ["Comportamiento", x.comportamiento], ["Impacto", x.impacto]].filter(([, t]) => t);
  if (op.detalleOportunidades.length) tarjetas("Comentarios · oportunidades de mejora", "Comentarios de las preguntas con menor cumplimiento, de mayor a menor brecha", op.detalleOportunidades, C.ambar, camposFb);
  if (op.detalleFortalezas.length) tarjetas("Comentarios · fortalezas", "Comentarios de las 5 preguntas mejor evaluadas", op.detalleFortalezas, C.verde, camposFb);

  // ── Feedback de la reunión (todo) ──
  if (!datos.fb.citas.length) {
    const f = nueva("Feedback de la reunión", `${datos.fb.sesiones} sesiones · ${datos.fb.conFb} con feedback escrito`);
    T(f, "Ninguna sesión del periodo tiene feedback de la reunión escrito.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  } else tarjetas("Feedback de la reunión", `${datos.fb.sesiones} sesiones · ${datos.fb.conFb} con feedback escrito`, datos.fb.citas.map((c) => ({ lider: c.lider || "—", evaluador: c.evaluador, reunion: c.referencia, fecha: c.fecha, criterio: "", texto: c.texto })), C.teal2, (x) => [["Comentario", x.texto]]);

  await pres.writeFile({ fileName: nombreArchivo });
}
