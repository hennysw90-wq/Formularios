// Salida en PDF de las mismas láminas del informe: reproduce el subconjunto de pptxgenjs que usa informePpt.js
// (textos, formas, tablas, gráficos de líneas e imágenes) como páginas HTML de 10 x 5,625 pulgadas y las imprime.
const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const hex = (c) => (c ? `#${c}` : "transparent");
const PX = 96;

// Texto (cadena o tramos) → párrafos HTML. Cada tramo puede traer breakLine, bullet, bold, color, fontSize.
function textoHtml(texto, base = {}) {
  const runs = Array.isArray(texto) ? texto : [{ text: texto, options: {} }];
  const parrafos = [];
  let act = { spans: [], bullet: false, after: 0 };
  const cerrar = () => { parrafos.push(act); act = { spans: [], bullet: false, after: 0 }; };
  runs.forEach((r) => {
    const o = { ...base, ...(r.options || {}) };
    const partes = String(r.text ?? "").split("\n");
    partes.forEach((p, i) => {
      if (i > 0) cerrar();
      if (o.bullet) act.bullet = true;
      if (o.paraSpaceAfter) act.after = o.paraSpaceAfter;
      const st = [o.bold ? "font-weight:700" : "", o.color ? `color:${hex(o.color)}` : "", o.fontSize ? `font-size:${o.fontSize}pt` : "", o.italic ? "font-style:italic" : ""].filter(Boolean).join(";");
      if (p !== "") act.spans.push(`<span style="${st}">${esc(p)}</span>`);
    });
    if (r.options && r.options.breakLine) cerrar();
  });
  if (act.spans.length || !parrafos.length) cerrar();
  return parrafos
    .map((p) => `<div style="${p.bullet ? "padding-left:0.16in;text-indent:-0.16in;" : ""}${p.after ? `margin-bottom:${p.after}pt;` : ""}min-height:1em">${p.bullet ? "• " : ""}${p.spans.join("") || "&nbsp;"}</div>`)
    .join("");
}

const ALINEA = { left: "left", center: "center", right: "right" };
const VALINEA = { top: "flex-start", middle: "center", bottom: "flex-end" };

function lineaSvg(o) {
  const w = Math.max(o.w || 0, 0.001), h = Math.max(o.h || 0, 0.001);
  const [y1, y2] = o.flipV ? [h, 0] : [0, h];
  const l = o.line || {};
  const dash = l.dashType === "dash" ? "stroke-dasharray:6 4;" : "";
  return `<svg style="position:absolute;left:${o.x}in;top:${o.y}in;width:${w}in;height:${h}in;overflow:visible" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><line x1="0" y1="${y1}" x2="${w}" y2="${y2}" style="stroke:${hex(l.color)};stroke-width:${l.width ?? 1}pt;${dash}" vector-effect="non-scaling-stroke"/></svg>`;
}

function graficoSvg(series, o) {
  const W = o.w * PX, H = o.h * PX, pt = PX / 72;
  const max = o.valAxisMaxVal ?? 100, min = o.valAxisMinVal ?? 0, paso = o.valAxisMajorUnit || 20;
  const labs0 = (series[0] && series[0].labels) || [];
  const fs0 = (o.catAxisLabelFontSize || 8) * pt;
  const rot = o.catAxisLabelRotate === 270 || Math.max(0, ...labs0.map((x) => String(x).length)) * fs0 * 0.62 > (W - 0.54 * PX) / Math.max(1, labs0.length);
  const leyenda = !!o.showLegend;
  const L = 0.42 * PX, R = 0.12 * PX, T = 0.22 * PX, B = (rot ? 0.5 : 0.24) * PX + (leyenda ? 0.3 * PX : 0);
  const pw = W - L - R, ph = H - T - B;
  const labels = (series[0] && series[0].labels) || [];
  const n = Math.max(1, labels.length), slot = pw / n;
  const X = (i) => L + slot * (i + 0.5), Y = (v) => T + ph - ((v - min) / (max - min)) * ph;
  const colores = o.chartColors || [];
  let s = `<svg style="position:absolute;left:${o.x}in;top:${o.y}in" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Montserrat, Arial, sans-serif">`;
  for (let v = min; v <= max + 0.001; v += paso) {
    s += `<line x1="${L}" y1="${Y(v)}" x2="${L + pw}" y2="${Y(v)}" stroke="${hex((o.valGridLine || {}).color || "E2E6E5")}" stroke-width="0.75"/>`;
    s += `<text x="${L - 6}" y="${Y(v) + 3}" text-anchor="end" font-size="${(o.valAxisLabelFontSize || 8) * pt}" fill="${hex(o.valAxisLabelColor || "5C6E6B")}">${v}</text>`;
  }
  s += `<line x1="${L}" y1="${Y(min)}" x2="${L + pw}" y2="${Y(min)}" stroke="#9AA8A5" stroke-width="0.75"/>`;
  labels.forEach((l, i) => {
    const fs = (o.catAxisLabelFontSize || 8) * pt;
    s += rot
      ? `<text transform="translate(${X(i) + 3},${Y(min) + 6}) rotate(-90)" text-anchor="end" font-size="${fs}" fill="${hex(o.catAxisLabelColor || "5C6E6B")}">${esc(l)}</text>`
      : `<text x="${X(i)}" y="${Y(min) + 6 + fs}" text-anchor="middle" font-size="${fs}" fill="${hex(o.catAxisLabelColor || "5C6E6B")}">${esc(l)}</text>`;
  });
  series.forEach((se, k) => {
    const col = hex(colores[k] || "00A5A2");
    let d = "", prev = false;
    se.values.forEach((v, i) => {
      if (v === null || v === undefined) { prev = false; return; }
      d += `${prev ? "L" : "M"}${X(i)},${Y(v)} `; prev = true;
    });
    s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${(o.lineSize || 2) * pt}" stroke-linejoin="round"/>`;
    se.values.forEach((v, i) => {
      if (v === null || v === undefined) return;
      s += `<circle cx="${X(i)}" cy="${Y(v)}" r="${((o.lineDataSymbolSize || 6) * pt) / 2}" fill="${col}"/>`;
      if (o.showValue) s += `<text x="${X(i)}" y="${Y(v) - ((o.lineDataSymbolSize || 6) * pt) / 2 - 3}" text-anchor="middle" font-size="${(o.dataLabelFontSize || 8) * pt}" fill="${hex(o.dataLabelColor || "1C3752")}">${Math.round(v)}%</text>`;
    });
  });
  if (leyenda) {
    let x = L;
    series.forEach((se, k) => {
      const col = hex(colores[k] || "00A5A2"), fs = (o.legendFontSize || 8) * pt;
      s += `<line x1="${x}" y1="${H - 10}" x2="${x + 16}" y2="${H - 10}" stroke="${col}" stroke-width="${2 * pt}"/><text x="${x + 21}" y="${H - 6.5}" font-size="${fs}" fill="${hex(o.legendColor || "1C3752")}">${esc(se.name)}</text>`;
      x += 28 + String(se.name).length * fs * 0.56;
    });
  }
  return s + "</svg>";
}

function anilloSvg(series, o) {
  const vals = series[0].values, tot = vals.reduce((a, b) => a + b, 0) || 1, cols = o.chartColors || [];
  const W = o.w * PX, H = o.h * PX, r = Math.min(W, H) / 2, ri = r * ((o.holeSize || 60) / 100), cx = W / 2, cy = H / 2;
  let a0 = -Math.PI / 2, s = `<svg style="position:absolute;left:${o.x}in;top:${o.y}in" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  vals.forEach((v, k) => {
    if (v <= 0) return;
    const a1 = a0 + (v / tot) * Math.PI * 2 - (v / tot >= 0.9999 ? 0.0001 : 0), big = a1 - a0 > Math.PI ? 1 : 0;
    const P = (rad, a) => `${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`;
    s += `<path d="M${P(r, a0)} A${r},${r} 0 ${big} 1 ${P(r, a1)} L${P(ri, a1)} A${ri},${ri} 0 ${big} 0 ${P(ri, a0)} Z" fill="${hex(cols[k] || "CCCCCC")}"/>`;
    a0 += (v / tot) * Math.PI * 2;
  });
  return s + "</svg>";
}

class Lamina {
  constructor(pres, maestro) {
    this.partes = [];
    this.fondo = "FFFFFF";
    this.pres = pres;
    this.num = ++pres.contador;
    if (maestro) {
      maestro.objects.forEach((ob) => {
        if (ob.rect) this.addShape("rect", { ...ob.rect, line: { color: ob.rect.fill.color, width: 0 } });
        if (ob.text) this.addText(ob.text.text, ob.text.options);
        if (ob.image) this.addImage(ob.image);
      });
      if (maestro.slideNumber) this.addText(String(this.num), { ...maestro.slideNumber, margin: 0 });
    }
  }
  set background(b) { this.fondo = (b && b.color) || "FFFFFF"; }
  addShape(tipo, o) {
    if (tipo === "line") return this.partes.push(lineaSvg(o));
    const fill = o.fill && o.fill.color, ln = o.line || {};
    const borde = ln.width ? `border:${ln.width}pt solid ${hex(ln.color)};box-sizing:border-box;` : "";
    const rad = tipo === "ellipse" ? "border-radius:50%;" : tipo === "roundRect" ? `border-radius:${o.rectRadius || 0.1}in;` : "";
    this.partes.push(`<div style="position:absolute;left:${o.x}in;top:${o.y}in;width:${o.w}in;height:${o.h}in;background:${hex(fill)};${borde}${rad}"></div>`);
  }
  addText(texto, o = {}) {
    const m = o.margin === undefined ? 0.05 : o.margin;
    const base = { bold: o.bold, color: o.color, fontSize: o.fontSize };
    const rot = o.rotate ? `transform:rotate(${o.rotate}deg);` : "";
    this.partes.push(`<div style="position:absolute;left:${o.x}in;top:${o.y}in;width:${o.w}in;height:${o.h}in;display:flex;flex-direction:column;justify-content:${VALINEA[o.valign] || "flex-start"};text-align:${ALINEA[o.align] || "left"};padding:${m}in;box-sizing:border-box;font-size:${o.fontSize || 12}pt;${o.bold ? "font-weight:700;" : ""}color:${hex(o.color || "000000")};${o.charSpacing ? `letter-spacing:${o.charSpacing / 100}em;` : ""}line-height:1.2;${rot}overflow:hidden">${textoHtml(texto, base)}</div>`);
  }
  addImage(o) { this.partes.push(`<img src="${o.data}" style="position:absolute;left:${o.x}in;top:${o.y}in;width:${o.w}in;height:${o.h}in">`); }
  addChart(tipo, series, o) { this.partes.push(tipo === "doughnut" ? anilloSvg(series, o) : graficoSvg(series, o)); }
  addTable(filas, o) {
    const b = o.border || {};
    const borde = `${b.pt || 0.75}pt solid ${hex(b.color || "DADFDE")}`;
    const cw = o.colW || [];
    const alto = (i) => (Array.isArray(o.rowH) ? o.rowH[i] : o.rowH) || 0.3;
    const tr = filas
      .map((fila, i) => `<tr style="height:${alto(i)}in">${fila.map((c) => {
        const op = c.options || {};
        const span = op.colspan ? ` colspan="${op.colspan}"` : "";
        const st = `border:${borde};padding:0.03in 0.06in;vertical-align:${op.valign || o.valign || "middle"};text-align:${ALINEA[op.align] || "left"};font-size:${op.fontSize || 9}pt;${op.bold ? "font-weight:700;" : ""}color:${hex(op.color || "1C3752")};${op.fill ? `background:${hex(op.fill.color)};` : ""}`;
        const tope = i > 0 ? `max-height:${Math.max(0.2, alto(i) - 0.06)}in;overflow:hidden;` : "";
        return `<td${span} style="${st}"><div style="${tope}">${textoHtml(c.text, { bold: op.bold, color: op.color, fontSize: op.fontSize })}</div></td>`;
      }).join("")}</tr>`)
      .join("");
    const cols = cw.map((w) => `<col style="width:${w}in">`).join("");
    this.partes.push(`<table style="position:absolute;left:${o.x}in;top:${o.y}in;width:${o.w}in;border-collapse:collapse;table-layout:fixed;line-height:1.15"><colgroup>${cols}</colgroup>${tr}</table>`);
  }
  html() { return `<section class="s" style="background:${hex(this.fondo)}">${this.partes.join("")}</section>`; }
}

export class PresHtml {
  constructor(ventana) {
    this.ventana = ventana;
    this.laminas = [];
    this.maestros = {};
    this.contador = 0;
    this.shapes = { RECTANGLE: "rect", LINE: "line", OVAL: "ellipse", ROUNDED_RECTANGLE: "roundRect" };
    this.charts = { LINE: "line", DOUGHNUT: "doughnut" };
  }
  defineSlideMaster(m) { this.maestros[m.title] = m; }
  addSlide(o) {
    const l = new Lamina(this, o && o.masterName ? this.maestros[o.masterName] : null);
    if (o && o.masterName && this.maestros[o.masterName].background) l.background = this.maestros[o.masterName].background;
    this.laminas.push(l);
    return l;
  }
  async writeFile({ fileName }) {
    const w = this.ventana || window.open("", "_blank");
    if (!w) throw new Error("El navegador bloqueó la ventana del PDF. Permite las ventanas emergentes e inténtalo de nuevo.");
    const nombre = String(fileName || "Informe").replace(/\.(pptx|pdf)$/i, "");
    w.document.open();
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(nombre)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;700&display=swap" rel="stylesheet">
<style>
  @page { size: 10in 5.625in; margin: 0; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #e9ecec; font-family: Montserrat, "Segoe UI", Arial, sans-serif; }
  .s { position: relative; width: 10in; height: 5.625in; overflow: hidden; margin: 0 auto 0.2in; box-shadow: 0 1px 6px rgba(0,0,0,.2); page-break-after: always; break-after: page; }
  .s:last-child { page-break-after: auto; break-after: auto; }
  @media print { html, body { background: #fff; } .s { margin: 0; box-shadow: none; } }
</style></head><body>${this.laminas.map((l) => l.html()).join("")}</body></html>`);
    w.document.close();
    w.focus();
    const imprimir = () => setTimeout(() => w.print(), 400);
    if (w.document.fonts && w.document.fonts.ready) w.document.fonts.ready.then(imprimir, imprimir);
    else imprimir();
  }
}
