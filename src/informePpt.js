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
  const e = nueva("Evolución por dimensión", ev ? `Puntaje promedio por ${ev.modo === "fecha" ? "fecha de medición" : ev.modo === "semana" ? "semana" : "mes"} · ${datos.nEval} evaluaciones` : "");
  if (!ev) T(e, "Sin evaluaciones enviadas en el periodo.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  else {
    const paleta = [C.teal, C.navy, C.ambar, C.naranja, C.verde, C.gris, C.rojo, "7A5AA6"];
    const muchas = ev.cols.length > 8;
    e.addChart(pres.charts.LINE, ev.filas.map((f) => ({ name: corta(f.nombre, 28), labels: ev.cols.map((c) => c.etiqueta), values: f.serie })), {
      x: 0.3, y: 1.15, w: 6.1, h: 3.95, chartColors: paleta.slice(0, ev.filas.length), lineSize: 2.5, lineDataSymbolSize: 7,
      showValue: true, dataLabelPosition: "t", dataLabelFormatCode: '0"%"', dataLabelFontSize: muchas ? 6.5 : 8, dataLabelFontFace: FONT, dataLabelColor: C.navy, displayBlanksAs: "gap",
      showLegend: true, legendPos: "b", legendFontSize: 9, legendFontFace: FONT, legendColor: C.navy,
      catAxisLabelFontSize: muchas ? 7 : 9, catAxisLabelFontFace: FONT, catAxisLabelColor: C.gris, catAxisLabelRotate: muchas ? 270 : 0,
      valAxisLabelFontSize: 9, valAxisLabelFontFace: FONT, valAxisLabelColor: C.gris, valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20,
      valGridLine: { color: "E2E6E5", size: 0.75 }, catGridLine: { style: "none" },
    });
    const rows = [[th("Dimensión"), th("Prom.", "center"), th("vs ant.", "center")]];
    ev.filas.forEach((f) => rows.push([tc(corta(f.nombre, 24), { bold: true, fontSize: 9 }), tc(`${f.prom}%`, { align: "center", bold: true, color: colorDim(f.prom) }), tc(flecha(f.delta), { align: "center", bold: true, color: colorFlecha(f.delta), fontSize: 9 })]));
    e.addTable(rows, { x: 6.5, y: 1.3, w: 3.1, colW: [1.6, 0.7, 0.8], rowH: 0.34, border: borde, valign: "middle" });
    T(e, "Cada punto es el promedio de esa dimensión en la fecha de medición. «vs ant.»: puntos porcentuales frente a un periodo de igual largo previo.", { x: 6.5, y: 4.4, w: 3.1, h: 0.7, fontSize: 8, color: C.gris, valign: "top" });
  }

  // ── Pareto de preguntas por brecha (todas) + resultado general ──
  const b = nueva("Pareto de preguntas por brecha", "Barras: brecha de cada pregunta (100 % menos el logro) · Línea: % acumulado de la brecha total");
  const top = datos.brechas;
  if (!top.length) T(b, "Sin evaluaciones enviadas en el periodo.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  else {
    const corte = (() => { const i = top.findIndex((c) => c.acum >= 80); return i === -1 ? top.length - 1 : i; })();
    // Pareto dibujado con formas (así el nombre de cada pregunta va dentro de su barra).
    const px0 = 0.85, pw = 5.55, py0 = 1.45, ph = 3.05, base = py0 + ph;
    const n = top.length, bw = pw / n, anchoBarra = bw * 0.74;
    const tope = Math.max(10, Math.ceil(Math.max(...top.map((c) => c.brecha)) / 10) * 10);
    const yB = (v) => base - (v / tope) * ph, yA = (v) => base - (v / 100) * ph;
    [0, 25, 50, 75, 100].forEach((t) => {
      b.addShape(pres.shapes.LINE, { x: px0, y: yA(t), w: pw, h: 0, line: { color: "E2E6E5", width: 0.75 } });
      T(b, `${t}%`, { x: px0 + pw + 0.05, y: yA(t) - 0.09, w: 0.4, h: 0.18, fontSize: 7, color: C.gris, valign: "middle" });
    });
    [0, tope / 2, tope].forEach((t) => T(b, String(t), { x: px0 - 0.42, y: yB(t) - 0.09, w: 0.37, h: 0.18, fontSize: 7, color: C.gris, align: "right", valign: "middle" }));
    b.addShape(pres.shapes.LINE, { x: px0, y: yA(80), w: pw, h: 0, line: { color: C.naranja, width: 1, dashType: "dash" } });
    T(b, "80 %", { x: px0 + 0.03, y: yA(80) - 0.2, w: 0.5, h: 0.18, fontSize: 7, bold: true, color: C.naranja });
    const fsName = bw < 0.22 ? 6.5 : bw < 0.3 ? 7.5 : 8.5;
    top.forEach((c, i) => {
      const x = px0 + bw * i + (bw - anchoBarra) / 2, h = Math.max(0.02, base - yB(c.brecha)), cx = px0 + bw * i + bw / 2;
      b.addShape(pres.shapes.RECTANGLE, { x, y: yB(c.brecha), w: anchoBarra, h, fill: { color: c.urgente ? C.rojo : i <= corte ? C.teal : "B7C2C0" }, line: { color: c.urgente ? C.rojo : i <= corte ? C.teal : "B7C2C0", width: 0 }, objectName: `barra ${c.codigo}` });
      // Si el nombre no cabe, se achica la letra (hasta 5,5 pt); solo si aun así no cabe se corta.
      const fsAj = Math.max(5.5, Math.min(fsName, (h * 72 - 8) / (c.nombre.length * 0.58)));
      const maxCar = Math.floor((h * 72 - 8) / (fsAj * 0.58));
      if (maxCar >= 4 && h > 0.4) {
        const t = c.nombre.length > maxCar ? `${c.nombre.slice(0, maxCar - 1).trim()}…` : c.nombre;
        T(b, t, { x: cx - h / 2, y: yB(c.brecha) + h / 2 - anchoBarra / 2, w: h, h: anchoBarra, rotate: 270, fontSize: fsAj, bold: true, color: C.blanco, align: "left", valign: "middle", objectName: `nombre ${c.codigo}` });
      }
      T(b, n > 18 ? String(Math.round(c.brecha)) : String(c.brecha), { x: cx - 0.2, y: yB(c.brecha) - 0.17, w: 0.4, h: 0.16, fontSize: n > 18 ? 6.5 : 7.5, bold: true, color: C.navy, align: "center", valign: "middle" });
      T(b, c.codigo, { x: cx - bw / 2, y: base + 0.04, w: bw, h: 0.18, fontSize: n > 18 ? 6 : 7.5, bold: true, color: C.navy, align: "center", valign: "middle" });
    });
    // Línea de % acumulado
    top.forEach((c, i) => {
      const cx = px0 + bw * i + bw / 2, cy = yA(c.acum);
      if (i < top.length - 1) {
        const nx = px0 + bw * (i + 1) + bw / 2, ny = yA(top[i + 1].acum);
        b.addShape(pres.shapes.LINE, { x: cx, y: Math.min(cy, ny), w: nx - cx, h: Math.abs(ny - cy), flipV: ny < cy, line: { color: C.navy, width: 2 }, objectName: "línea acumulado" });
      }
      b.addShape(pres.shapes.OVAL, { x: cx - 0.035, y: cy - 0.035, w: 0.07, h: 0.07, fill: { color: C.navy }, line: { color: C.navy, width: 0 } });
    });
    // Leyenda
    b.addShape(pres.shapes.RECTANGLE, { x: 2.3, y: 4.8, w: 0.14, h: 0.1, fill: { color: C.teal }, line: { color: C.teal, width: 0 } });
    T(b, "Brecha (pts)", { x: 2.5, y: 4.75, w: 0.9, h: 0.2, fontSize: 8, color: C.navy, valign: "middle" });
    b.addShape(pres.shapes.LINE, { x: 3.6, y: 4.85, w: 0.25, h: 0, line: { color: C.navy, width: 2 } });
    T(b, "% acumulado", { x: 3.9, y: 4.75, w: 1, h: 0.2, fontSize: 8, color: C.navy, valign: "middle" });
    b.addShape(pres.shapes.RECTANGLE, { x: 5.0, y: 4.8, w: 0.14, h: 0.1, fill: { color: C.rojo }, line: { color: C.rojo, width: 0 } });
    T(b, "Crítica con logro ≤ 50 %", { x: 5.2, y: 4.75, w: 1.6, h: 0.2, fontSize: 8, color: C.navy, valign: "middle" });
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

    // Detalle: cada pregunta con su nombre y su gráfico de líneas (porcentaje en cada medición)
    const PORP = 5;
    const nPag = Math.ceil(top.length / PORP);
    for (let pg = 0; pg < nPag; pg++) {
      const d = nueva(`Evolución por pregunta${nPag > 1 ? ` (${pg + 1}/${nPag})` : ""}`, "De mayor a menor brecha · porcentaje de logro en cada medición · en rojo = pregunta crítica con logro de 50 % o menos");
      top.slice(pg * PORP, pg * PORP + PORP).forEach((c, i) => {
        const y = 1.18 + i * 0.78;
        d.addShape(pres.shapes.LINE, { x: 0.5, y: y + 0.76, w: 9, h: 0, line: { color: "E2E6E5", width: 0.75 } });
        T(d, [{ text: `${c.codigo}  `, options: { bold: true, color: c.urgente ? C.rojo : C.teal } }, { text: c.nombre, options: { bold: true, color: c.urgente ? C.rojo : C.navy } }, { text: c.critico ? "   ● crítica" : "", options: { bold: true, color: c.urgente ? C.rojo : C.gris, fontSize: 8.5 } }], { x: 0.5, y: y + 0.05, w: 2.9, h: 0.5, fontSize: 10, valign: "top" });
        T(d, `Brecha ${c.brecha} pts · logro ${c.cumplimiento}%`, { x: 0.5, y: y + 0.52, w: 2.9, h: 0.2, fontSize: 8, color: C.gris, valign: "middle" });
        const pts = (c.serie || []).map((v, k) => ({ v, e: (c.semanas || [])[k] })).filter((o) => o.v !== null);
        if (pts.length === 0) return T(d, "Sin mediciones", { x: 3.6, y: y + 0.25, w: 5, h: 0.25, fontSize: 9, color: C.gris });
        d.addChart(pres.charts.LINE, [{ name: "Logro", labels: pts.map((o) => o.e), values: pts.map((o) => o.v) }], {
          x: 3.5, y, w: 6.1, h: 0.76, chartColors: [c.urgente ? C.rojo : C.teal], lineSize: 2, lineDataSymbolSize: 6, showLegend: false,
          showValue: true, dataLabelPosition: "t", dataLabelFormatCode: '0"%"', dataLabelFontSize: 7.5, dataLabelFontFace: FONT, dataLabelColor: C.navy,
          catAxisLabelFontSize: 7, catAxisLabelFontFace: FONT, catAxisLabelColor: C.gris, valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 125,
          valGridLine: { style: "none" }, catGridLine: { style: "none" },
        });
      });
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
  // Todas las acciones comprometidas (las vencidas en rojo)
  if (cm.filas && cm.filas.length) {
    const POR_A = 4;
    const nA = Math.ceil(cm.filas.length / POR_A);
    for (let pg = 0; pg < nA; pg++) {
      const v = nueva(`Acciones comprometidas y respuestas${nA > 1 ? ` (${pg + 1}/${nA})` : ""}`, "Acción, estado y respuestas del líder y del evaluador · vencidas o no cumplidas en rojo");
      const rows = [[th("Líder"), th("Acción comprometida"), th("Plazo", "center"), th("Estado", "center"), th("Respuestas")]];
      cm.filas.slice(pg * POR_A, pg * POR_A + POR_A).forEach((c) => {
        const mala = ["Vencido", "No cumplido"].includes(c.estado);
        const resp = (c.respuestas || []).length
          ? c.respuestas.flatMap((x, i, arr) => [{ text: `${x.t}${x.c ? ": " : ""}`, options: { bold: true, color: C.gris, fontSize: 7.5, breakLine: false } }, { text: x.c || "", options: { color: C.navy, fontSize: 7.5, breakLine: i < arr.length - 1 } }])
          : [{ text: "Sin respuesta", options: { color: C.gris, fontSize: 7.5 } }];
        rows.push([tc(corta(c.lider, 22), { bold: true, fontSize: 8.5 }), tc(corta(`${c.accion}${c.responsable && c.responsable !== c.lider ? ` (resp.: ${c.responsable})` : ""}`, 170), { fontSize: 8, color: mala ? C.rojo : C.navy }), tc(c.fecha ? `${c.fecha.slice(8, 10)}-${c.fecha.slice(5, 7)}` : "—", { align: "center", fontSize: 8.5 }), tc(c.estado, { align: "center", bold: true, fontSize: 8.5, color: mala ? C.rojo : ["Ejecutado", "Cumplido"].includes(c.estado) ? C.verde : C.navy }), { text: resp, options: { fontFace: FONT, valign: "top" } }]);
      });
      v.addTable(rows, { x: 0.5, y: 1.2, w: 9, colW: [1.2, 2.6, 0.6, 0.85, 3.75], rowH: [0.3, 0.85, 0.85, 0.85, 0.85], border: borde, valign: "middle" });
    }
  }

  // ── Oportunidades y fortalezas: resumen ──
  const o = nueva("Oportunidades de mejora y fortalezas", "Solo las preguntas del Pareto (80 % de la brecha) y las 5 mejor evaluadas · en rojo, críticas con logro de 50 % o menos");
  const op = datos.opor;
  const col = (x, titulo, color, items, vacio) => {
    o.addShape(pres.shapes.RECTANGLE, { x, y: 1.3, w: 4.4, h: 0.05, fill: { color }, line: { color, width: 0 } });
    T(o, titulo, { x, y: 1.4, w: 4.4, h: 0.35, fontSize: 12, bold: true, color });
    if (!items.length) return T(o, vacio, { x, y: 1.85, w: 4.4, h: 0.4, fontSize: 10, color: C.gris });
    T(o, items.map((g, i) => ({ text: `${corta(g.criterio, 44)} — ${g.n}`, options: { bullet: true, breakLine: i < items.length - 1, paraSpaceAfter: 4, color: g.urgente ? C.rojo : C.navy, bold: !!g.urgente } })), { x, y: 1.85, w: 4.4, h: 2.2, fontSize: 10, color: C.navy, valign: "top" });
  };
  col(0.5, `Oportunidades en las ${op.nVitales} preguntas del Pareto (${op.total} de ${op.registradasOp})`, C.ambar, op.oportunidades.slice(0, 7), "Sin oportunidades registradas.");
  col(5.1, `Fortalezas en las 5 mejor evaluadas (${op.fortalezas.reduce((t, g) => t + g.n, 0)} de ${op.registradasFo})`, C.verde, op.fortalezas.slice(0, 7), "Sin fortalezas registradas.");
  if (op.repetidas.length) {
    T(o, "Se repiten en el mismo líder", { x: 0.5, y: 4.15, w: 9, h: 0.3, fontSize: 11, bold: true, color: C.rojo });
    T(o, op.repetidas.slice(0, 3).map((x) => `${x.lider} · ${corta(x.criterio, 40)} (×${x.n})`).join("     "), { x: 0.5, y: 4.45, w: 9, h: 0.6, fontSize: 9.5, color: C.rojo, valign: "top" });
  }

  // Tarjetas con los comentarios de las personas (se reparten en las láminas que hagan falta)
  const tarjetas = (titulo, sub, items, color, campos) => {
    const CHARS = 145, LH = 0.14;
    const alto = (it) => { const lineas = campos(it).reduce((n, [et, t]) => n + Math.max(1, Math.ceil((et.length + 2 + t.length) / CHARS)), 0); return 0.34 + lineas * LH + 0.1; };
    const paginas = []; let act = [], usado = 0;
    items.forEach((it) => { const h = alto(it); if (act.length && usado + h > 4.0) { paginas.push(act); act = []; usado = 0; } act.push({ it, h }); usado += h; });
    if (act.length) paginas.push(act);
    paginas.forEach((pgItems, k) => {
      const sl = nueva(`${titulo}${paginas.length > 1 ? ` (${k + 1}/${paginas.length})` : ""}`, sub);
      let y = 1.15;
      pgItems.forEach(({ it, h }) => {
        const rojo = it.urgente;
        sl.addShape(pres.shapes.RECTANGLE, { x: 0.5, y, w: 0.06, h: h - 0.06, fill: { color: rojo ? C.rojo : color }, line: { color: rojo ? C.rojo : color, width: 0 } });
        T(sl, [{ text: `${it.lider} · ${it.reunion || ""} · ${it.fecha}`, options: { color: C.gris } }, { text: it.criterio ? `  ·  ${it.criterio}${it.critico ? " (crítico)" : ""}` : "", options: { color: rojo ? C.rojo : C.navy } }], { x: 0.7, y, w: 8.8, h: 0.24, fontSize: 8.5, bold: true, valign: "middle" });
        T(sl, campos(it).map(([et, t], i, arr) => ({ text: `${et}: `, options: { bold: true, color: C.gris, breakLine: false } })).flatMap((r, i) => [r, { text: campos(it)[i][1], options: { color: C.navy, breakLine: i < campos(it).length - 1 } }]), { x: 0.7, y: y + 0.26, w: 8.8, h: h - 0.36, fontSize: 8.5, valign: "top" });
        y += h;
      });
    });
  };
  const camposFb = (x) => [["Situación", x.situacion], ["Comportamiento", x.comportamiento], ["Impacto", x.impacto]].filter(([, t]) => t);
  if (op.detalleOportunidades.length) tarjetas("Comentarios · oportunidades de mejora", "Comentarios de las preguntas del Pareto, de mayor a menor brecha · en rojo, críticas con logro de 50 % o menos", op.detalleOportunidades, C.ambar, camposFb);
  if (op.detalleFortalezas.length) tarjetas("Comentarios · fortalezas", "Comentarios de las 5 preguntas mejor evaluadas", op.detalleFortalezas, C.verde, camposFb);

  // ── Feedback de la reunión (todo) ──
  if (!datos.fb.citas.length) {
    const f = nueva("Feedback de la reunión", `${datos.fb.sesiones} sesiones · ${datos.fb.conFb} con feedback escrito`);
    T(f, "Ninguna sesión del periodo tiene feedback de la reunión escrito.", { x: 0.5, y: 1.4, w: 9, h: 0.4, fontSize: 12, color: C.gris });
  } else tarjetas("Feedback de la reunión", `${datos.fb.sesiones} sesiones · ${datos.fb.conFb} con feedback escrito`, datos.fb.citas.map((c) => ({ lider: c.lider || "—", reunion: c.referencia, fecha: c.fecha, criterio: "", texto: c.texto })), C.teal2, (x) => [["Comentario", x.texto]]);

  await pres.writeFile({ fileName: nombreArchivo });
}
