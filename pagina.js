/* Construye la página y mantiene sincronizados los controles con el motor. */
(function () {
"use strict";
const D = window.D, P = D.params, R = D.R, M = window.MOTOR;
const $ = s => document.querySelector(s);
const el = (t, c, h) => { const n = document.createElement(t);
  if (c) n.className = c; if (h !== undefined) n.innerHTML = h; return n; };

/* ------------------------------------------------------------- formato --- */
const nf = (x, d) => new Intl.NumberFormat("es-CO",
  { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).format(x);
const pes = (x, d) => "$" + nf(x, d);
const pct = (x, d) => nf(x * 100, d === undefined ? 1 : d) + "%";
const mm = x => "$" + nf(x / 1e6, 0) + " M";
const mmm = x => nf(x / 1e9, 2) + " mm";
const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
             "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
function mesEs(s) { const p = s.split("-"); return MES[+p[1] - 1] + " de " + p[0]; }
function mesSig(s) { const p = s.split("-"); let a = +p[0], m = +p[1] + 1;
  if (m === 13) { a++; m = 1; } return MES[m - 1] + " de " + a; }

const ULT = mesEs(R.ultimo_si), DESDE = mesSig(R.ultimo_si);
const UMBRAL = P.UMBRAL;

/* --------------------------------------------------------------- SVG ----- */
const NS = "http://www.w3.org/2000/svg";
function svg(w, h) {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 " + w + " " + h);
  s.setAttribute("role", "img");
  return s;
}
function nodo(p, t, a, txt) {
  const n = document.createElementNS(NS, t);
  for (const k in a) n.setAttribute(k, a[k]);
  if (txt !== undefined) n.textContent = txt;
  p.appendChild(n); return n;
}
const CSSVAR = v => getComputedStyle(document.documentElement)
  .getPropertyValue(v).trim();

/* Gráfico de líneas, con escala logarítmica opcional. */
function lineas(cont, cfg) {
  cont.innerHTML = "";
  const W = 980, H = cfg.h || 330, mR = 14, mB = 34;
  const mL = cfg.mL || 62, mT = cfg.leyenda ? 32 : 14;
  const s = svg(W, H); cont.appendChild(s);
  const n = cfg.labels.length;
  const todos = cfg.series.reduce((a, se) => a.concat(se.v.filter(v => v > 0)), []);
  let lo = cfg.min !== undefined ? cfg.min : Math.min.apply(null, todos);
  let hi = cfg.max !== undefined ? cfg.max : Math.max.apply(null, todos);
  if (cfg.extra) { lo = Math.min(lo, cfg.extra); hi = Math.max(hi, cfg.extra); }
  const log = !!cfg.log;
  const tr = v => log ? Math.log10(Math.max(v, 1e-9)) : v;
  if (log) { lo = Math.pow(10, Math.floor(Math.log10(lo)));
             hi = Math.pow(10, Math.ceil(Math.log10(hi))); }
  else { hi = hi * 1.06; lo = 0; }
  const X = i => mL + (W - mL - mR) * (n === 1 ? .5 : i / (n - 1));
  const Y = v => H - mB - (H - mT - mB) * (tr(v) - tr(lo)) / (tr(hi) - tr(lo));
  const borde = CSSVAR("--borde"), tinta2 = CSSVAR("--tinta-2");

  const ticks = [];
  if (log) { for (let e = Math.log10(lo); e <= Math.log10(hi) + 1e-9; e++)
               ticks.push(Math.pow(10, e)); }
  else { for (let i = 0; i <= 4; i++) ticks.push(lo + (hi - lo) * i / 4); }
  ticks.forEach(t => {
    nodo(s, "line", { x1: mL, x2: W - mR, y1: Y(t), y2: Y(t), stroke: borde,
                      "stroke-width": 1 });
    nodo(s, "text", { x: mL - 9, y: Y(t) + 4, "text-anchor": "end",
                      fill: tinta2, "font-size": 12 },
         cfg.fmtY ? cfg.fmtY(t) : nf(t));
  });
  (cfg.xticks || []).forEach(t => {
    nodo(s, "text", { x: X(t.i), y: H - 10, "text-anchor": "middle",
                      fill: tinta2, "font-size": 12 }, t.t);
  });
  if (cfg.extra !== undefined) {
    nodo(s, "line", { x1: mL, x2: W - mR, y1: Y(cfg.extra), y2: Y(cfg.extra),
                      stroke: CSSVAR("--terracota"), "stroke-width": 2,
                      "stroke-dasharray": "7 5" });
    nodo(s, "text", { x: mL + 8, y: Y(cfg.extra) - 8, fill: CSSVAR("--terracota"),
                      "font-size": 13, "font-weight": 700 }, cfg.extraTxt || "");
  }
  if (cfg.corte !== undefined) {
    nodo(s, "line", { x1: X(cfg.corte), x2: X(cfg.corte), y1: mT, y2: H - mB,
                      stroke: tinta2, "stroke-width": 1, "stroke-dasharray": "3 4" });
  }
  cfg.series.forEach(se => {
    let dd = "", abierto = false;
    se.v.forEach((v, i) => {
      if (v <= 0 && log) { abierto = false; return; }
      dd += (abierto ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1) + " ";
      abierto = true;
    });
    nodo(s, "path", { d: dd, fill: "none", stroke: se.c,
                      "stroke-width": se.w || 2, "stroke-linejoin": "round",
                      opacity: se.o || 1 });
  });
  if (cfg.puntos) {
    cfg.puntos.forEach(pt => nodo(s, "circle",
      { cx: X(pt.i), cy: Y(pt.v), r: 2.1, fill: pt.c, opacity: .75 }));
  }
  if (cfg.leyenda) {
    let x = mL;
    cfg.leyenda.forEach(l => {
      nodo(s, "line", { x1: x, x2: x + 22, y1: 11, y2: 11, stroke: l.c,
                        "stroke-width": 3 });
      nodo(s, "text", { x: x + 28, y: 15, fill: tinta2, "font-size": 12.5 }, l.t);
      x += 36 + l.t.length * 6.6;
    });
  }
  return s;
}

/* Barras verticales, simples o apiladas. */
function barras(cont, cfg) {
  cont.innerHTML = "";
  const W = 980, H = cfg.h || 300, mL = 64, mR = 14, mT = 20, mB = 36;
  const s = svg(W, H); cont.appendChild(s);
  const n = cfg.labels.length;
  const tot = cfg.labels.map((_, i) =>
    cfg.series.reduce((a, se) => a + se.v[i], 0));
  const hi = Math.max.apply(null, tot) * 1.14;
  const bw = (W - mL - mR) / n * .64;
  const X = i => mL + (W - mL - mR) * (i + .5) / n;
  const Y = v => H - mB - (H - mT - mB) * v / hi;
  const borde = CSSVAR("--borde"), tinta2 = CSSVAR("--tinta-2");
  for (let i = 0; i <= 4; i++) {
    const v = hi * i / 4;
    nodo(s, "line", { x1: mL, x2: W - mR, y1: Y(v), y2: Y(v), stroke: borde });
    nodo(s, "text", { x: mL - 9, y: Y(v) + 4, "text-anchor": "end", fill: tinta2,
                      "font-size": 12 }, cfg.fmtY ? cfg.fmtY(v) : nf(v));
  }
  cfg.labels.forEach((L, i) => {
    let acum = 0;
    cfg.series.forEach(se => {
      const v = se.v[i];
      nodo(s, "rect", { x: X(i) - bw / 2, y: Y(acum + v), width: bw,
                        height: Math.max(0, Y(acum) - Y(acum + v)),
                        fill: typeof se.c === "function" ? se.c(v, i) : se.c, rx: 1.5 });
      acum += v;
    });
    if (cfg.etiq) nodo(s, "text", { x: X(i), y: Y(acum) - 7, "text-anchor": "middle",
      fill: tinta2, "font-size": 11.5 }, cfg.etiq(tot[i]));
    nodo(s, "text", { x: X(i), y: H - 12, "text-anchor": "middle", fill: tinta2,
                      "font-size": 11.5 }, L);
  });
  if (cfg.linea !== undefined) {
    nodo(s, "line", { x1: mL, x2: W - mR, y1: Y(cfg.linea), y2: Y(cfg.linea),
                      stroke: CSSVAR("--petroleo"), "stroke-width": 2,
                      "stroke-dasharray": "7 5" });
    nodo(s, "text", { x: mL + 8, y: Y(cfg.linea) - 8, fill: CSSVAR("--petroleo"),
                      "font-size": 13, "font-weight": 700 }, cfg.lineaTxt || "");
  }
  if (cfg.leyenda) {
    let x = mL;
    cfg.leyenda.forEach(l => {
      nodo(s, "rect", { x: x, y: mT - 14, width: 13, height: 13, fill: l.c, rx: 2 });
      nodo(s, "text", { x: x + 19, y: mT - 3, fill: tinta2, "font-size": 12.5 }, l.t);
      x += 30 + l.t.length * 6.6;
    });
  }
  return s;
}

/* ===================================================== PORTADA ========== */
$("#cifras-hero").append(...[
  [pes(R.tot_it), "Impuesto causado por el gas de Chuchupa entre 2012 y 2026, en los dos sistemas de transporte"],
  [pes(R.por_km_anio), "Participación de Manaure por cada kilómetro de ducto certificado, por año"],
  [nf(R.n_cola) + " meses", "Consecutivos por debajo del umbral computando solo el campo Ballena"],
  [pct(R.sh_media, 1), "De la producción imputada al municipio proviene de un yacimiento fuera de su jurisdicción"],
].map(([v, t]) => el("div", "cifra", "<b class='num'>" + v + "</b><span>" + t + "</span>")));

/* ===================================================== EL HALLAZGO ====== */
const S = D.series;
const etiX = [];
S.umbral.forEach((r, i) => { if (r[0].slice(5) === "01" && +r[0].slice(0, 4) % 2 === 0)
  etiX.push({ i: i, t: r[0].slice(0, 4) }); });
const iCorte = S.umbral.findIndex(r => r[0] === R.ultimo_si);

const UNIV = [
  { k: "A", idx: 1, n: "A · Total hoy imputado", c: "--acero" },
  { k: "B", idx: 2, n: "B · Solo campo Ballena", c: "--petroleo" },
  { k: "C", idx: 3, n: "C · Cuota de participación", c: "--terracota" },
];
let universos = { A: true, B: true, C: false };

function pintaUmbral() {
  const act = UNIV.filter(u => universos[u.k]);
  lineas($("#g-umbral"), {
    h: 340, log: true, labels: S.umbral.map(r => r[0]), xticks: etiX,
    extra: UMBRAL, extraTxt: "Umbral legal: 7.500 BPDe", corte: iCorte,
    series: act.map(u => ({ v: S.umbral.map(r => r[u.idx]), c: CSSVAR(u.c),
                            w: u.k === "B" ? 2.4 : 1.8 })),
    leyenda: act.map(u => ({ t: u.n, c: CSSVAR(u.c) })),
  });
  $("#cap-umbral").textContent = "Barriles equivalentes promedio diario, escala logarítmica. " +
    "La línea punteada vertical marca " + ULT + ", el último mes en que el campo Ballena superó " +
    "el umbral por sí solo.";
}
const segU = $("#segm-universo");
UNIV.forEach(u => {
  const b = el("button", null, u.n);
  b.setAttribute("aria-pressed", String(universos[u.k]));
  b.onclick = () => {
    if (universos[u.k] && UNIV.filter(x => universos[x.k]).length === 1) return;
    universos[u.k] = !universos[u.k];
    b.setAttribute("aria-pressed", String(universos[u.k])); pintaUmbral();
  };
  segU.appendChild(b);
});
pintaUmbral();

$("#t-universos").innerHTML =
  "<thead><tr><th>Universo</th><th class='d'>Meses sobre el umbral</th>" +
  "<th class='d'>Promedio del período</th></tr></thead><tbody>" +
  [["A · Total hoy imputado", R.sup_A, R.media_A],
   ["B · Solo campo Ballena", R.sup_B, R.media_B],
   ["C · Cuota de participación", R.sup_C, R.media_C]]
  .map(r => "<tr><td>" + r[0] + "</td><td class='d'>" + nf(r[1]) + " de " +
       nf(R.n_meses) + "</td><td class='d'>" + nf(r[2]) + " BPDe</td></tr>").join("") +
  "</tbody>";

$("#txt-corte").innerHTML = "El último mes en que el campo Ballena superó el umbral por sí solo " +
  "fue <strong style='color:#fff'>" + ULT + "</strong>. Desde " + DESDE + " han transcurrido " +
  "<strong style='color:#fff'>" + nf(R.n_cola) + " meses consecutivos</strong> por debajo, sin " +
  "una sola excepción: el máximo del tramo llega a " + nf(R.max_cola) + " BPDe, el " +
  pct(R.max_cola / UMBRAL) + " del umbral, y el promedio a " + nf(R.med_cola) + " BPDe.";

$("#txt-honesto").textContent = "el campo sí superó el umbral entre " + nf(R.anios_sup_min) +
  " y " + nf(R.anios_sup_max) + ", en " + nf(R.sup_B) + " de los " + nf(R.n_meses) +
  " meses de la serie. La condición se verifica período a período, de modo que ese hecho ordena " +
  "la pretensión en el tiempo y no la desvirtúa. Se declara por iniciativa propia, y por eso la " +
  "fecha de inicio se plantea en dos niveles.";

barras($("#g-anual"), {
  h: 300, labels: S.anualB.map(r => r[0]),
  series: [{ v: S.anualB.map(r => r[1]),
             c: v => v > UMBRAL ? CSSVAR("--terracota") : CSSVAR("--acero") }],
  linea: UMBRAL, lineaTxt: "Umbral legal", etiq: v => nf(v),
});


$("#t-validacion").innerHTML =
  "<thead><tr><th>Período</th><th class='d'>Volumen del anexo</th>" +
  "<th class='d'>Campo Chuchupa según la ANH</th></tr></thead><tbody>" +
  [["Abril de 2025", "63,05 Mpcd", "63,04 Mpcd"],
   ["Julio de 2025", "59,87 Mpcd", "59,871 Mpcd"],
   ["Promedio de 2025", "61,15 Mpcd", "60,9 Mpcd"]]
  .map(r => "<tr><td>" + r[0] + "</td><td class='d'>" + r[1] + "</td><td class='d'>" +
       r[2] + "</td></tr>").join("") + "</tbody>";

/* ===================================================== LA EVIDENCIA ===== */
$("#fichas-pruebas").append(...[
  ["Prueba t de una cola", nf(R.tt_sigmas, 1) + " σ",
   "La media del tramo queda a esa distancia del umbral, medida en errores estándar. El valor p " +
   "es inferior a 2,2e-16 y el límite superior del intervalo del 95% se sitúa " +
   nf(UMBRAL - R.tt_ic_sup) + " BPDe por debajo del umbral."],
  ["Remuestreo por bloques", nf(R.boot_n) + " réplicas",
   "Ninguna alcanza el umbral. El máximo de todas ellas llega a " + nf(R.boot_max) +
   " BPDe. Esta prueba no supone independencia entre meses, que es el supuesto que una serie " +
   "de producción no cumple."],
  ["Binomial exacta", pct(R.bt_ic_sup, 2),
   "Cota superior del intervalo del 95% para la proporción de meses sobre el umbral. No depende " +
   "del supuesto de normalidad. La superación no es un fenómeno ocasional del tramo: es " +
   "inexistente."],
].map(([k, v, p]) => el("div", "ficha",
  "<div class='k'>" + k + "</div><div class='v'>" + v + "</div><p>" + p + "</p>")));

$("#txt-sin-modelo").innerHTML = "En los " + nf(R.solo_anh_n) + " meses que la propia ANH " +
  "desagregó por campo —donde no interviene ninguna estimación— hay <strong>" +
  nf(R.sup_anh) + " meses sobre el umbral</strong> y el máximo llega a " + nf(R.max_anh) +
  " barriles equivalentes, el " + pct(R.max_anh / UMBRAL) + " del umbral. La extensión de la " +
  "serie a los meses sin desagregación oficial refuerza la conclusión; no la sostiene. Es la " +
  "respuesta anticipada a la objeción más previsible. Como control adicional, el cálculo " +
  "reproduce el de la ANH con una desviación máxima de " + nf(R.desv_anh, 6) + " BPDe: no hay " +
  "un método propio que cuestionar, hay el método de la entidad aplicado a una serie más larga.";

/* ==================================================== LA DECLINACIÓN ==== */
$("#txt-declinacion").innerHTML = "El complejo Ballena–Chuchupa declina a una tasa efectiva " +
  "anual de <strong>" + pct(R.decl, 2) + "</strong>, con intervalo de confianza del 95% entre " +
  pct(R.decl_inf, 2) + " y " + pct(R.decl_sup, 2) + ", y un coeficiente de determinación de " +
  nf(R.dec_r2, 4) + " sobre " + nf(R.dec_n) + " meses. Ninguna recuperación verosímil del campo " +
  "revertiría la conclusión del bloque anterior.";

const etiD = [];
S.decl.forEach((r, i) => { if (r[0].slice(5) === "01") etiD.push({ i: i, t: r[0].slice(0, 4) }); });
const tasaM = Math.log(1 - R.decl) / 12;
const base0 = S.decl.slice(0, 6).reduce((a, r) => a + r[1], 0) / 6;
lineas($("#g-decl"), {
  h: 300, log: true, labels: S.decl.map(r => r[0]), xticks: etiD,
  series: [{ v: S.decl.map((_, i) => base0 * Math.exp(tasaM * i)),
             c: CSSVAR("--terracota"), w: 2.4 }],
  puntos: S.decl.map((r, i) => ({ i: i, v: r[1], c: CSSVAR("--acero") })),
  leyenda: [{ t: "Ajuste exponencial de la declinación", c: CSSVAR("--terracota") }],
});

$("#txt-diagnostico").innerHTML = "El diagnóstico muestra residuos autocorrelacionados " +
  "(estadístico de Durbin-Watson de " + nf(R.dw, 3) + ", autocorrelación de primer orden de " +
  nf(R.ac1, 3) + "), lo que es propio de una serie de producción. Ello no sesga la pendiente, " +
  "pero amplía su intervalo: <strong>el ajuste fija un orden de magnitud de la declinación y " +
  "acota el horizonte de agotamiento, no pronostica el volumen de un mes en particular</strong>. " +
  "Se declara en lugar de presentar el modelo como más preciso de lo que es.";

/* ================================================= LA CUANTIFICACIÓN ==== */
barras($("#g-impuesto"), {
  h: 310, labels: S.itAnual.map(r => r[0]),
  series: [{ v: S.itAnual.map(r => r[1]), c: CSSVAR("--petroleo") },
           { v: S.itAnual.map(r => r[2]), c: CSSVAR("--arena") }],
  fmtY: v => nf(v / 1e9, 1), etiq: v => nf(v / 1e9, 1),
  leyenda: [{ t: "TGI · Ballena–Barrancabermeja", c: CSSVAR("--petroleo") },
            { t: "Promigas · Ballena–Cartagena", c: CSSVAR("--arena") }],
});
$("#cap-impuesto").textContent = "Impuesto causado por año y por sistema de transporte, en " +
  "miles de millones de pesos constantes de diciembre de 2025, bajo la tarifa del 2%. El total " +
  "del período es de " + pes(R.tot_it) + ": esa es la bolsa que se reparte entre los municipios " +
  "no productores atravesados por los ductos, no la participación de Manaure.";

$("#fichas-impuesto").append(...[
  ["TGI", pes(R.tot_tgi), "El " + pct(R.sh_tgi) + " del impuesto causado. Trayecto " +
   "Ballena–Barrancabermeja, " + nf(R.km_tgi) + " km de troncal y ramales."],
  ["Promigas", pes(R.tot_pro), "El " + pct(1 - R.sh_tgi) + " restante. Trayecto " +
   "Ballena–Cartagena, " + nf(R.km_pro, 1) + " km."],
  ["Por kilómetro-año", pes(R.por_km_anio), "Promedio del período. Cada transportador liquida " +
   "y recauda de forma independiente, de modo que la pretensión se dirige a ambos."],
  ["Retroactivo desde feb-2016", pes(R["retro_2016-02"]), "Con 20 km y sin capitalizar. Desde " +
   "enero de 2012 serían " + pes(R["retro_2012-01"]) + "."],
].map(([k, v, p]) => el("div", "ficha",
  "<div class='k'>" + k + "</div><div class='v'>" + v + "</div><p>" + p + "</p>")));

/* ================================================= EL VALOR PRESENTE ==== */
const REF = { km: 20, tau: 0.02, tsd: 0.09, hz: 2032, nivelIP: P.IP_BIENIO, w: 0.45 };
let E = Object.assign({}, REF);

function segmento(cont, opciones, leer, fijar) {
  const host = $(cont); host.innerHTML = "";
  opciones.forEach(o => {
    const b = el("button", null, o.t);
    b.onclick = () => { fijar(o.v); sincroniza(); };
    b.dataset.v = String(o.v);
    host.appendChild(b);
  });
  host._leer = leer;
}
segmento("#segm-tau", [{ t: "2%", v: 0.02 }, { t: "6%", v: 0.06 }],
         () => E.tau, v => E.tau = v);
segmento("#segm-tsd", [{ t: "6%", v: 0.06 }, { t: "9%", v: 0.09 }, { t: "12%", v: 0.12 }],
         () => E.tsd, v => E.tsd = v);
segmento("#segm-hz", [{ t: "2030", v: 2030 }, { t: "2032", v: 2032 },
                      { t: "2035", v: 2035 }, { t: "2040", v: 2040 }],
         () => E.hz, v => E.hz = v);
segmento("#segm-ip", [{ t: "Bienio 23–24", v: P.IP_MIN }, { t: "Central", v: P.IP_BIENIO },
                      { t: "Bienio 25–26", v: P.IP_MAX }],
         () => E.nivelIP, v => E.nivelIP = v);

$("#c-km").oninput = e => { E.km = +e.target.value; sincroniza(); };
$("#c-w").oninput = e => { E.w = +e.target.value / 100; sincroniza(); };
$("#btn-reset").onclick = () => { E = Object.assign({}, REF);
  $("#c-km").value = REF.km; $("#c-w").value = REF.w * 100; sincroniza(); };

const CUADRANTES = [
  { it: true, ip: true, t: "Con impuesto y con incentivo", d: "Cuadrante objetivo", obj: true },
  { it: true, ip: false, t: "Con impuesto y sin incentivo", d: "Se gana una cuenta y se pierde otra mayor" },
  { it: false, ip: true, t: "Sin impuesto y con incentivo", d: "Statu quo" },
  { it: false, ip: false, t: "Sin impuesto y sin incentivo", d: "Cuadrante de riesgo" },
];

function sincroniza() {
  /* botones */
  ["#segm-tau", "#segm-tsd", "#segm-hz", "#segm-ip"].forEach(sel => {
    const h = $(sel), val = h._leer();
    [].forEach.call(h.children, b =>
      b.setAttribute("aria-pressed", String(Math.abs(+b.dataset.v - val) < 1e-6)));
  });
  $("#v-km").textContent = nf(E.km) + " km";
  $("#v-tau").textContent = pct(E.tau, 0);
  $("#v-tsd").textContent = pct(E.tsd, 0) + " real";
  $("#v-hz").textContent = "dic-" + E.hz;
  $("#v-ip").textContent = mm(E.nivelIP) + " / bienio";
  $("#v-w").textContent = pct(E.w, 0);

  /* matriz */
  const host = $("#matriz"); host.innerHTML = "";
  const vals = CUADRANTES.map(c => M.vpn(Object.assign({}, E, { conIT: c.it, conIP: c.ip })));
  CUADRANTES.forEach((c, i) => {
    const v = vals[i];
    host.appendChild(el("div", "cuad" + (c.obj ? " obj" : ""),
      "<div class='t'>" + c.t + "</div>" +
      "<div class='v'>" + pes(v.total) + "</div>" +
      "<div class='d'>" + c.d + "</div>" +
      (v.total > 0 ? "<div class='desglose'>Prospectiva " + mm(v.pros) +
         " · Retroactiva " + mm(v.retro) + "</div>" : "")));
  });

  const incremental = vals[0].total - vals[2].total;
  const porKm = M.vpn(Object.assign({}, E, { conIT: true, conIP: false, km: 1 })).total;
  const eq = M.equilibrio(E);

  const fh = $("#fichas-vpn"); fh.innerHTML = "";
  [["Valor incremental de la gestión", pes(incremental),
    "Lo que el municipio gana si la actuación prospera y conserva el incentivo."],
   ["Valor por kilómetro certificado", pes(porKm),
    "Cada kilómetro añade esta cifra al valor presente. La relación es estrictamente lineal."],
   ["Punto de equilibrio", nf(eq, 1) + " km",
    "Kilometraje en que el impuesto igualaría al incentivo. Se calcula para dimensionar el " +
    "riesgo, no para proponer un intercambio entre cuentas."],
  ].forEach(([k, v, p]) => fh.appendChild(el("div", "ficha",
    "<div class='k'>" + k + "</div><div class='v'>" + v + "</div><p>" + p + "</p>")));

  /* punto de equilibrio */
  const KMAX = 80, paso = [];
  for (let k = 0; k <= KMAX; k += 2) paso.push(k);
  const inc = vals[2].total;
  const por2 = M.vpn(Object.assign({}, E, { conIT: true, conIP: false, km: 1, tau: 0.02 })).total;
  const por6 = M.vpn(Object.assign({}, E, { conIT: true, conIP: false, km: 1, tau: 0.06 })).total;
  lineas($("#g-equilibrio"), {
    h: 320, labels: paso, min: 0, mL: 96, fmtY: v => nf(v / 1e9, 1) + " mm",
    xticks: paso.filter(k => k % 20 === 0).map(k => ({ i: k / 2, t: k + " km" })),
    series: [
      { v: paso.map(k => k * por2), c: CSSVAR("--petroleo"), w: 2.4 },
      { v: paso.map(k => k * por6), c: CSSVAR("--acero"), w: 1.8 },
      { v: paso.map(() => inc), c: CSSVAR("--terracota"), w: 2 },
    ],
    leyenda: [{ t: "Impuesto al 2%", c: CSSVAR("--petroleo") },
              { t: "Impuesto al 6%", c: CSSVAR("--acero") },
              { t: "Incentivo a la producción", c: CSSVAR("--terracota") }],
  });
  $("#cap-equilibrio").textContent = "Valor presente del impuesto de transporte según el " +
    "kilometraje certificado, frente al valor presente del incentivo. Con los supuestos activos, " +
    "las dos cuentas se igualan en " + nf(eq, 1) + " km con la tarifa del 2% y en " +
    nf(M.equilibrio(Object.assign({}, E, { tau: 0.06 })), 1) + " km con la del 6%.";

  $("#aviso-panel").innerHTML = "El escenario de referencia es 20 km, tarifa del 2%, tasa del 9% " +
    "real, horizonte a diciembre de 2032 y nivel central del incentivo. El kilometraje es el " +
    "único parámetro que el municipio no posee: debe certificarlo el Ministerio.";

  /* tabla de robustez */
  const tasas = [0.06, 0.09, 0.12], kms = [10, 20, 30, 40];
  let h = "<thead><tr><th>Tasa de descuento</th>" +
    kms.map(k => "<th class='d'>" + k + " km</th>").join("") + "</tr></thead><tbody>";
  tasas.forEach(t => {
    h += "<tr><td>" + pct(t, 0) + " real</td>" + kms.map(k => {
      const v = M.vpn(Object.assign({}, E, { conIT: true, conIP: true, km: k, tsd: t })).total;
      const act = Math.abs(t - E.tsd) < 1e-9 && k === E.km;
      return "<td class='d'" + (act ? " style='background:var(--papel-3);font-weight:700'" : "") +
             ">" + mmm(v) + "</td>";
    }).join("") + "</tr>";
  });
  $("#t-sens").innerHTML = h + "</tbody>";
}
$("#c-km").value = REF.km; $("#c-w").value = REF.w * 100;
sincroniza();


/* ===================================================== CONCEPTOS ======== */
$("#t-cuentas").innerHTML =
  "<thead><tr><th>Cuenta</th><th>Qué es jurídicamente</th><th>Qué la activa</th>" +
  "<th>Manaure</th></tr></thead><tbody>" +
  [["Regalías",
    "Una <strong>contraprestación</strong> por explotar un recurso natural no renovable que es del Estado. No es un impuesto: es el precio por extraer algo que pertenece a todos.",
    "Que haya explotación atribuible al territorio", "La percibe"],
   ["Incentivo a la producción",
    "Una <strong>asignación</strong> del Sistema General de Regalías, financiada con parte de los rendimientos financieros del sistema, que premia a los municipios donde hay producción.",
    "Tener la condición de municipio productor", "Lo percibe"],
   ["Impuesto de transporte",
    "Un <strong>tributo</strong> que grava el transporte de hidrocarburos por ducto y que la Nación cedió a las entidades territoriales. Compensa el desgaste de que un ducto cruce el territorio.",
    "Ser municipio <strong>no</strong> productor y que un ducto cruce la jurisdicción",
    "<strong style='color:var(--terracota)'>No lo percibe</strong>"]]
  .map(r => "<tr><td><strong>" + r[0] + "</strong></td><td>" + r[1] + "</td><td>" +
       r[2] + "</td><td>" + r[3] + "</td></tr>").join("") + "</tbody>";

$("#glosario").append(...[
  ["Umbral de 7.500 BPDe",
   "La frontera legal entre municipio productor y no productor. Se considera productor aquel en que se exploten más de 7.500 barriles promedio mensual diario. El tributo se reserva a quien soporta el paso del ducto sin tener la compensación de la explotación."],
  ["Barril equivalente",
   "El umbral está en barriles, pero Manaure produce gas. La ley fija la equivalencia: 5.700 pies cúbicos de gas equivalen a un barril, que es aproximadamente la misma energía. De ahí sale la unidad BPDe que se usa en toda esta página."],
  ["Tarifa regulada y BEO",
   "El precio del servicio de transporte no lo fija el transportador sino el regulador, y se publica en el Boletín Electrónico de Operación de cada empresa. Al ser pública y regulada, no es un supuesto del consultor: es un dato verificable."],
  ["Valor presente neto",
   "Un peso hoy vale más que un peso dentro de diez años. Para comparar sumas que llegan en momentos distintos se traen todas a una misma fecha; el resultado de sumarlas es el valor presente neto."],
  ["Tasa social de descuento",
   "La tasa a la que una entidad pública hace esa conversión. No es la rentabilidad de una empresa, sino el costo de oportunidad que la sociedad atribuye a esos recursos. En Colombia la fija el DNP: 9% efectivo anual en términos reales."],
  ["Pesos constantes",
   "Comparar pesos de 2012 con pesos de 2026 sin corregir la inflación produce conclusiones falsas. Todas las cifras están en pesos de diciembre de 2025, que es la base en que se expresan las tarifas reguladas de transporte."],
].map(([k, t]) => el("div", "ficha",
  "<div class='k'>" + k + "</div><p style='margin-top:4px'>" + t + "</p>")));

/* ===================================================== LA PRUEBA ======== */
const GUAJIRA = [["Hatonuevo", 94552989], ["Fonseca", 88920257], ["Riohacha", 87251600],
  ["San Juan del Cesar", 61752115], ["Barrancas", 60160213], ["Villanueva", 49906994],
  ["El Molino", 49544298], ["Albania", 29586513], ["Urumita", 28470784],
  ["La Jagua del Pilar", 27802066], ["Distracción", 25820967], ["Manaure", 0]];
const G_TOT = GUAJIRA.reduce((a, r) => a + r[1], 0);

(function () {
  const cont = $("#g-guajira");
  cont.innerHTML = "";
  const W = 980, fila = 30, H = GUAJIRA.length * fila + 26;
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 " + W + " " + H);
  cont.appendChild(s);
  const mL = 168, mR = 120;
  const max = Math.max.apply(null, GUAJIRA.map(r => r[1]));
  GUAJIRA.forEach((r, i) => {
    const y = 14 + i * fila, cero = r[1] === 0;
    const w = cero ? 0 : (W - mL - mR) * r[1] / max;
    nodo(s, "text", { x: mL - 12, y: y + 14, "text-anchor": "end",
      fill: cero ? CSSVAR("--terracota") : CSSVAR("--tinta"),
      "font-size": 13, "font-weight": cero ? 700 : 400 }, r[0]);
    nodo(s, "rect", { x: mL, y: y + 3, width: Math.max(w, cero ? 3 : 0),
      height: fila - 12, rx: 2,
      fill: cero ? CSSVAR("--terracota") : CSSVAR("--petroleo"),
      opacity: cero ? 1 : 0.92 });
    nodo(s, "text", { x: mL + Math.max(w, 3) + 10, y: y + 14,
      fill: cero ? CSSVAR("--terracota") : CSSVAR("--tinta-2"),
      "font-size": 12.5, "font-weight": cero ? 700 : 400 },
      cero ? "$0 — excluido" : pes(r[1]));
  });
})();
$("#cap-guajira").textContent = "Distribución del impuesto de transporte del sistema de TGI " +
  "entre los municipios de La Guajira, segundo trimestre de 2026: " + pes(G_TOT) +
  " en un solo trimestre. Fuente: Ministerio de Minas y Energía, Dirección de Hidrocarburos, " +
  "Resolución 01591 del 23 de agosto de 2026, anexo de liquidación. Corresponde únicamente al " +
  "sistema de TGI; Promigas liquida por acto separado.";

/* ==================================================== REFERENCIAS ======= */
const REFS = [
  ["Normativa", [
    "Congreso de la República de Colombia. (1931). <em>Ley 37 de 1931</em>, por la cual se dictan algunas disposiciones sobre hidrocarburos.",
    "Congreso de la República de Colombia. (1994). <em>Ley 141 de 1994</em>, por la cual se crean el Fondo Nacional de Regalías y la Comisión Nacional de Regalías. Diario Oficial No. 41.414.",
    "Congreso de la República de Colombia. (2002). <em>Ley 756 de 2002</em>. Diario Oficial No. 44.878.",
    "Congreso de la República de Colombia. (2012). <em>Ley 1530 de 2012</em>. Diario Oficial No. 48.433.",
    "Congreso de la República de Colombia. (2020). <em>Ley 2056 de 2020</em>. Diario Oficial No. 51.453.",
    "Presidencia de la República de Colombia. (1953). <em>Decreto Ley 1056 de 1953</em>, Código de Petróleos. Diario Oficial No. 28.215.",
    "Presidencia de la República de Colombia. (1995). <em>Decreto 1747 de 1995</em>.",
    "Presidencia de la República de Colombia. (2006). <em>Decreto 1572 de 2006</em>.",
  ]],
  ["Actos administrativos", [
    "Departamento Nacional de Planeación. (2022). <em>Resolución 1092 de 2022</em>, por la cual se adopta la Tasa Social de Descuento. Diario Oficial No. 52.011.",
    "Ministerio de Minas y Energía. (2013). <em>Resolución 72537 de 2013</em>, criterios generales para el recaudo y pago del impuesto de transporte por oleoductos y gasoductos.",
    "Ministerio de Minas y Energía, Dirección de Hidrocarburos. (2026). <em>Resolución 01591 del 23 de agosto de 2026</em>, liquidación del impuesto de transporte por ductos — TGI S.A. E.S.P., segundo trimestre de 2026.",
    "Ministerio de Minas y Energía. (2006). <em>Resoluciones 124129 y 124130 de 2006</em>, participación de entidades territoriales en los campos Chuchupa y Ballena.",
  ]],
  ["Jurisprudencia", [
    "Corte Constitucional de Colombia. (1996). <em>Sentencia C-036 de 1996</em>.",
    "Corte Constitucional de Colombia. (2000). <em>Sentencia C-127 de 2000</em>.",
  ]],
  ["Obras de referencia", [
    "Blank, L. T., y Tarquin, A. J. (2006). <em>Ingeniería económica</em> (6.ª ed.). McGraw-Hill Interamericana.",
    "Mokate, K. M. (2004). <em>Evaluación financiera de proyectos de inversión</em> (2.ª ed.). Universidad de los Andes; Alfaomega.",
    "Departamento Nacional de Planeación. (2018). <em>Actualización de la tasa de rendimiento del capital en Colombia bajo la metodología de Harberger</em> (Archivos de Economía, Documento 487).",
  ]],
];
$("#referencias").append(...REFS.map(([t, items]) => el("div", null,
  "<h4 style='font-family:var(--display);font-size:13px;letter-spacing:.09em;" +
  "text-transform:uppercase;color:var(--terracota);margin:18px 0 8px'>" + t + "</h4>" +
  items.map(r => "<p style='font-size:14px;color:var(--tinta-2);margin:0 0 8px;" +
    "padding-left:22px;text-indent:-22px'>" + r + "</p>").join(""))));

/* ======================================================== ALERTAS ======= */
const ALERTAS = [
  ["A-1", "Alta", "Crítico", "Que la administración conteste invocando el universo A y dé por cerrado el asunto",
   "Es la respuesta de menor esfuerzo. Se neutraliza exigiendo pronunciamiento expreso sobre el universo de cómputo aplicable y su fundamento normativo, con constancia de que la omisión configura respuesta incompleta."],
  ["A-2", "Media", "Crítico", "Que se sostenga que el umbral de 7.500 barriles no está vigente tras la derogatoria parcial de la Ley 141 de 1994",
   "Es el único punto por el que la discusión sale del terreno cuantitativo. Se neutraliza obligando a indicar qué criterio reemplaza al umbral: si no está vigente, la clasificación actual carece de soporte."],
  ["A-6", "Baja", "Crítico", "Que la petición se interprete como una renuncia a las regalías o al incentivo a la producción",
   "Sería el único escenario en que la gestión destruye valor. Lo neutraliza la regla de redacción: el municipio nunca afirma que no es productor, sino que no es productor del campo Chuchupa por título territorial."],
  ["A-3", "Alta", "Moderado", "Que la objeción se concentre en el trienio 2012–2016, en el que el campo Ballena sí superó el umbral",
   "Previsible y ya anticipada. Se neutraliza declarándolo de forma proactiva y planteando la fecha de inicio en dos niveles, con febrero de 2016 como pretensión subsidiaria de fundamento propio."],
  ["A-4", "Media", "Alto", "Que el kilometraje no se certifique, o se certifique por un valor marginal",
   "Convierte una pretensión cierta en una cifra simbólica. Se neutraliza solicitando la certificación con plazo cierto y, en subsidio, requiriendo directamente a los transportadores, que disponen del trazado georreferenciado."],
  ["A-5", "Media", "Moderado", "Que se discuta la tarifa y se imponga la lectura del 2% sobre una pretensión formulada al 6%",
   "Una cifra que la administración pueda desmontar en la tarifa desacredita el resto del expediente. Se neutraliza formulando al 2% con reserva expresa del mayor valor."],
  ["A-7", "Media", "Moderado", "Que la certificación mensual del Ministerio no se expida en los primeros quince días de cada mes",
   "Sin certificación mensual el transportador no tiene a quién girar. Se neutraliza solicitando la expedición y dejando constancia del incumplimiento del plazo reglamentario del Decreto 1747 de 1995."],
  ["A-8", "Media", "Alto", "Que la entrada de Sirius, Copoazú y Sandía modifique el reparto antes de que Manaure esté reconocido",
   "El gas de Sirius llega por línea submarina a la estación Ballena, en Manaure, y entra allí al sistema nacional. Si la resolución de distribución se expide sin Manaure reconocido, el municipio queda fuera de un reparto mucho mayor que el actual."],
];
$("#lista-alertas").append(...ALERTAS.map(([c, p, i, t, n]) =>
  el("div", "alerta" + (i === "Crítico" ? " crit" : ""),
    "<div class='cab'><span class='cod'>" + c + "</span>" +
    "<span class='tag" + (i === "Crítico" ? " crit" : i === "Alto" ? " alto" : "") +
    "'>Impacto " + i.toLowerCase() + "</span>" +
    "<span class='tag'>Probabilidad " + p.toLowerCase() + "</span></div>" +
    "<div class='t'>" + t + "</div><div class='n'>" + n + "</div>")));

/* =============================================== PUERTAS DE DECISIÓN ==== */
const PUERTAS = [
  ["PD-1", "¿Desde qué fecha se reclama?", "La serie completa como pretensión principal y febrero de 2016 como subsidiaria, con fundamento propio e independiente.", "Antes de radicar el memorial"],
  ["PD-2", "¿Con qué tarifa se formula la pretensión?", "Al 2%, con reserva expresa del mayor valor, y pidiendo que el Ministerio defina la tarifa aplicable en su respuesta.", "Antes de radicar el memorial"],
  ["PD-3", "¿Se espera la certificación del kilometraje?", "Conceder plazo cierto al Ministerio y, vencido, requerir directamente a TGI y a Promigas, que disponen del trazado georreferenciado.", "Al vencimiento del término"],
  ["PD-4", "¿Vía judicial o mesa técnica?", "Agotar la mesa mientras la administración se pronuncie sobre el fondo. Pasar a la vía judicial si omite el universo de cómputo o el fundamento del umbral.", "Tras la primera respuesta de fondo"],
  ["PD-5", "¿Cuándo se abre el frente de los campos nuevos?", "De inmediato y en paralelo, mediante oficio a la ANH, sin esperar el desenlace del frente principal.", "Inmediato"],
  ["PD-6", "¿Y si sostienen que el umbral no está vigente?", "Requerir que indiquen el criterio que lo reemplaza. Si no lo hacen, la clasificación vigente queda sin soporte y así debe alegarse.", "Si y cuando ocurra"],
];
$("#lista-puertas").append(...PUERTAS.map(([c, q, cr, m]) =>
  el("div", "puerta", "<div class='cod'>" + c + "</div><div class='q'>" + q + "</div>" +
    "<div class='c'>" + cr + "</div><div class='m'>" + m + "</div>")));

/* ====================================================== HOJA DE RUTA ==== */
const RUTA = [
  ["01", "Impulso de la actuación", "Diciembre de 2026 · enero de 2027",
   ["Radicar el memorial con la cuantificación y el anexo por transportador",
    "Solicitar la certificación del kilometraje con plazo cierto",
    "Exigir pronunciamiento sobre el universo de cómputo y la vigencia del umbral"], false],
  ["02", "Coordinación interinstitucional", "Diciembre de 2026 · enero de 2027",
   ["Oficiar a TGI y a Promigas por el trazado georreferenciado y los volúmenes",
    "Oficiar a la ANH por la distribución de los campos entrantes",
    "Pedir la certificación mensual del Decreto 1747 de 1995"], false],
  ["03", "Mesa técnica", "Enero · febrero de 2027",
   ["Preparar la carpeta de soporte y el guion de la mesa",
    "Sostener la mesa técnica con el Ministerio",
    "Actualizar el modelo con los parámetros que la mesa certifique"], false],
  ["04", "Campos entrantes", "Enero · febrero de 2027",
   ["Cuantificar Sirius, Copoazú y Sandía con el modelo existente",
    "Calcular la franja de 40 millas náuticas y la participación territorial",
    "Radicar el oficio ante la ANH antes de la resolución de distribución"], true],
];
$("#lista-ruta").append(...RUTA.map(([n, t, f, items, ya]) =>
  el("div", "frente" + (ya ? " ya" : ""),
    "<div class='n'>" + n + "</div><h4>" + t + "</h4><div class='f'>" + f + "</div><ul>" +
    items.map(i => "<li>" + i + "</li>").join("") + "</ul>")));

/* =================================================== REPRODUCIBILIDAD === */
$("#t-fuentes").innerHTML = "<thead><tr><th>Archivo</th><th>Qué contiene</th></tr></thead><tbody>" +
  [["Analisis_Manaure.Rmd", "Análisis descriptivo e inferencial ejecutable en RStudio, con el código de cada cifra"],
   ["Modelo_impuesto_transporte_VPN_Manaure.xlsx", "Modelo auditable de siete hojas, con todas las fórmulas abiertas"],
   ["base_mensual.csv", nf(R.n_meses) + " meses de producción y gas comercializado por campo, con la trazabilidad de cada celda"],
   ["umbral_mensual.csv", "Barriles equivalentes bajo los tres universos y marca de superación del umbral"],
   ["serie_impuesto_referencia.csv", "Base gravable, impuesto causado y participación, desagregados por transportador"],
   ["proyeccion.csv", "Volumen proyectado por la curva de declinación, para cuatro horizontes"]]
  .map(r => "<tr><td><code>" + r[0] + "</code></td><td>" + r[1] + "</td></tr>").join("") +
  "</tbody>";

$("#pie-fecha").textContent = "Cifras en pesos constantes de diciembre de 2025 · período " +
  "analizado: enero de 2012 a octubre de 2026";

/* Repinta los gráficos si cambia el esquema de color del sistema. */
if (window.matchMedia) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const repinta = () => { pintaUmbral(); sincroniza(); };
  if (mq.addEventListener) mq.addEventListener("change", repinta);
}
})();
