// Castillo de Arévalo — dibujo propio de #ESTODOBAJADA · Arte
// Fortaleza de planta pentagonal en el vértice de la confluencia del Adaja y el Arevalillo, al
// borde de la meseta: los dos cauces le sirven de foso natural; del lado de la villa, foso
// adelantado con restos de defensas.
// · Muros de piedra y ladrillo: sillería en la parte baja y ladrillo en la alta, con cornisa de
//   ladrillo decorada con arquillos apuntados y matacán corrido en la fachada.
// · Lienzos sin ventanas, solo huecos para disparar.
// · Cubos circulares en las esquinas que sobresalen muy poco del adarve: dos alturas, la del
//   patio de armas y la de la torre del homenaje.
// · Torre del homenaje en el vértice derecho delantero: grande, de planta en D (frente
//   semicircular), levantada por el duque de Arévalo (1469-1480) sobre la torre mudéjar anterior:
//   sus dos tercios bajos son de sillería irregular y el tercio alto, de ladrillo, de la reforma
//   de Fernando el Católico, que la desmontó hasta la altura justa para abrir las troneras de
//   buzón que la defienden; es la única con ventana geminada.
// No confirmado y por eso simplificado o de composición: alturas y proporciones, número de cubos
// visibles (el quinto no se conserva), el remate de parapetos (no se dibujan almenas, que las
// fuentes no describen; el parapeto curvo con troneras del s. XVI se quitó en la restauración),
// la posición exacta de ventana y troneras; el foso adelantado (sin detalle en las fuentes) y la puerta
// no se dibujan. Las garitas solo las cita una fuente: no se dibujan.
// Las fuentes discrepan en la extensión del ladrillo (Kiddle/Wikipedia: torre «completamente de
// sillería» con «remates de ladrillo» de la restauración); se sigue el estudio arqueológico.
// Número y reparto de las troneras de buzón y de las saeteras son de composición.
// Fuentes: «El castillo de Arévalo (Ávila). Apuntes arqueológicos» (researchgate.net, pp. 128-133),
// castles.nl (Arévalo Castle: sillería con añadidos posteriores de ladrillo), turismocastillayleon.com (Castillo de Arévalo), terranostrum.es (Ruta de los castillos
// de Arévalo a Ávila), ninos.kiddle.co (Castillo de Arévalo, de es.wikipedia).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, f, ground, ink, inkFill, rect, shade, wash }) {
  const P = { color: '#d3c3a0', dark: '#9c8963', light: '#efe4c9' }; // sillería
  const L = { color: '#c97a55', dark: '#8e4f35' };                    // ladrillo
  const B = -9; // pie de los muros, sobre el escarpe

  // aparejo de sillería: hiladas con llagas alternas
  const sillares = (x, y, w, h, step = 3.4, op = 0.4) => {
    let d = '';
    for (let yy = y + step, k = 0; yy < y + h - 0.5; yy += step, k++) {
      d += `M${f(x + 0.4)} ${f(yy)}L${f(x + w - 0.4)} ${f(yy)}`;
      for (let xx = x + (k % 2 ? 3 : 6); xx < x + w - 1.5; xx += 6 + R() * 1.5) d += `M${f(xx)} ${f(yy - step)}l0 ${f(step)}`;
    }
    return ink(d, 0.42, op);
  };
  // cornisa de ladrillo con arquillos apuntados
  const arquillos = (x1, x2, y, aw = 2.6, ah = 2.2) => {
    const n = Math.max(2, Math.round((x2 - x1) / aw));
    const st = (x2 - x1) / n;
    let d = `M${f(x1)} ${f(y)}L${f(x2)} ${f(y)}`;
    for (let i = 0; i < n; i++) {
      const a = x1 + i * st;
      d += `M${f(a)} ${f(y + ah)}Q${f(a + st * 0.08)} ${f(y + 0.4)} ${f(a + st / 2)} ${f(y)}Q${f(a + st * 0.92)} ${f(y + 0.4)} ${f(a + st)} ${f(y + ah)}`;
    }
    return ink(d, 0.5, 0.75);
  };
  // tronera de buzón: ranura horizontal con orbe
  const buzon = (cx, y, w = 3.4) => inkFill(`M${f(cx - w / 2)} ${f(y - 0.45)}L${f(cx + w / 2)} ${f(y - 0.45)}L${f(cx + w / 2)} ${f(y + 0.45)}L${f(cx - w / 2)} ${f(y + 0.45)}Z`) + inkFill(`M${f(cx - 0.7)} ${f(y)}a.7 .7 0 1 0 1.4 0a.7 .7 0 1 0 -1.4 0Z`);
  // saetera/aspillera pequeña
  const aspillera = (cx, y, h = 2.6) => inkFill(rect(cx - 0.35, y, 0.7, h));

  // lienzo recto: sillería abajo, ladrillo arriba, matacán corrido, cornisa de arquillos y parapeto
  const lienzo = (x, w, top, split, o = {}) => {
    let s = wash(rect(x, split, w, B - split), P.color) + shade(x, split, w, B - split, 0.3, P.dark, 0.3);
    s += sillares(x, split, w, B - split);
    s += wash(rect(x, top + 6, w, split - top - 6), L.color) + shade(x, top + 6, w, split - top - 6, 0.3, L.dark, 0.35);
    s += courses(x, top + 6, w, split - top - 6, 2.4, 0.2);
    s += ink(rect(x, top + 6, w, B - top - 6), 0.95) + ink(`M${f(x)} ${f(split)}L${f(x + w)} ${f(split)}`, 0.55, 0.7);
    if (o.matacan) {
      // matacán corrido: parapeto volado sobre ménsulas
      const band = rect(x - 0.6, top, w + 1.2, 6);
      s += wash(band, L.color) + `<path d="${rect(x - 0.6, top + 3.2, w + 1.2, 2.8)}" fill="${L.dark}" fill-opacity=".35" filter="url(#acuarela)"/>`;
      s += ink(band, 0.85) + arquillos(x - 0.6, x + w + 0.6, top + 3.2, 2.6, 2.4);
      const nm = Math.max(3, Math.round(w / 3.2));
      s += ink(Array.from({ length: nm }, (_, i) => {
        const mx = x + 0.8 + i * (w - 1.6) / (nm - 1);
        return `M${f(mx - 0.7)} ${f(top + 6)}L${f(mx - 0.25)} ${f(top + 9)}L${f(mx + 0.25)} ${f(top + 9)}L${f(mx + 0.7)} ${f(top + 6)}`;
      }).join(''), 0.6, 0.9);
    } else {
      const band = rect(x, top + 2.4, w, 3.6);
      s += wash(band, L.color) + ink(band, 0.7) + arquillos(x, x + w, top + 3.4, 2.4, 2) + wash(rect(x, top, w, 2.4), L.color, 0.9) + ink(rect(x, top, w, 2.4), 0.7);
    }
    return s;
  };

  // cubo cilíndrico, poco más alto que el adarve
  const cubo = (cx, r, top, split) => {
    const x = cx - r;
    const cyl = (y1, y2) => `M${f(x)} ${f(y1)}L${f(x)} ${f(y2)}Q${f(cx)} ${f(y2 + r * 0.3)} ${f(x + 2 * r)} ${f(y2)}L${f(x + 2 * r)} ${f(y1)}Q${f(cx)} ${f(y1 + r * 0.3)} ${f(x)} ${f(y1)}Z`;
    let s = wash(cyl(split, B), P.color) + `<path d="${rect(cx + r * 0.25, split, r * 0.75, B - split)}" fill="${P.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
    s += sillares(x + 0.6, split, 2 * r - 1.2, B - split, 3.4, 0.32);
    s += wash(cyl(top + 5, split), L.color) + `<path d="${rect(cx + r * 0.25, top + 5, r * 0.75, split - top - 5)}" fill="${L.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
    s += courses(x + 1, top + 5, 2 * r - 2, split - top - 5, 2.4, 0.2);
    s += ink(cyl(top + 5, B), 0.95) + ink(`M${f(x)} ${f(split)}Q${f(cx)} ${f(split + r * 0.3)} ${f(x + 2 * r)} ${f(split)}`, 0.55, 0.7);
    const cap = cyl(top, top + 5);
    s += wash(cap, L.color) + ink(cap, 0.8) + arquillos(x + 0.3, x + 2 * r - 0.3, top + 2.4, 2.2, 2.2);
    s += aspillera(cx - r * 0.25, split + 3) + aspillera(cx - r * 0.25, top + 9);
    return s;
  };

  let s = '';
  // ——— meseta y escarpe hacia los ríos
  s += ground(150, PAL.greenDark);
  const escarpe = `M-78 ${B}Q-40 ${B - 0.8} 0 ${B}Q40 ${B + 0.6} 66 ${B}Q76 -6 86 0Q40 1.5 0 0.5Q-44 1.5 -84 0Q-82 -5 -78 ${B}Z`;
  s += wash(escarpe, '#c4ad83') + wash(`M30 ${B}Q50 ${B + 0.4} 66 ${B}Q76 -6 86 0Q60 1 34 0.6Z`, '#94805c', 0.45);
  s += wash(`M-78 ${B}Q-40 ${B - 0.8} 0 ${B}Q40 ${B + 0.6} 66 ${B}L67 ${B + 2.2}Q0 ${B + 3} -79 ${B + 2.2}Z`, PAL.green, 0.45);
  s += ink(`M-84 0Q-82 -5 -78 ${B}M66 ${B}Q76 -6 86 0`, 0.8) + ink(Array.from({ length: 22 }, (_, i) => { const x = -76 + i * 6.8 + R() * 2; return `M${f(x)} ${f(B + 3 + R() * 2)}q${f(1 + R())} ${f(1.6 + R())} ${f(0.6 + R())} ${f(3 + R() * 1.5)}`; }).join(''), 0.4, 0.45);
  s += wash('M-86 -1Q-82 -4 -76 -3L-74 0Z', PAL.green, 0.5);
  // los ríos al pie, foso natural
  s += wash('M-20 1Q20 -1 60 0.5Q78 1 92 -0.5L94 4Q50 6.5 -10 5Q-30 4 -20 1Z', PAL.water, 0.7);
  s += ink('M-4 3.2Q30 2 60 3M30 4.6Q60 5 82 3.4', 0.5, 0.5);

  // ——— lienzos del patio de armas (dos alturas: el adarve y la torre)
  const AT = -44, SPL = -25;
  s += lienzo(-60, 44, AT + 1, SPL);                 // lienzo izquierdo, cornisa de arquillos
  s += lienzo(-16, 42, AT, SPL, { matacan: true });  // fachada con matacán corrido
  // huecos para disparar en los lienzos (sin ventanas)
  for (const x of [-50, -38, -26]) s += aspillera(x, -21, 2.8);
  for (const x of [-6, 6, 18]) s += aspillera(x, -20, 2.8);
  s += [-44, -32].map((x) => aspillera(x, -33, 2.2)).join('');

  // ——— cubos circulares, apenas más altos que el adarve
  s += cubo(-62, 7.5, AT - 3, SPL + 1);
  s += cubo(-16, 6.5, AT - 2.5, SPL + 1);

  // ——— torre del homenaje: planta en D, de sillería irregular en sus dos tercios bajos (obra del
  // duque, 1469-1480) y de ladrillo en el tercio alto (reforma de Fernando el Católico, que la
  // desmontó hasta la altura justa para abrir las troneras de buzón que la defienden)
  const cx = 42, r = 19, top = -92;
  const tx = cx - r;
  const TS = top + 36; // junta entre la sillería y el ladrillo
  const cyl = (y1, y2) => `M${f(tx)} ${f(y1)}L${f(tx)} ${f(y2)}Q${f(cx)} ${f(y2 + r * 0.32)} ${f(tx + 2 * r)} ${f(y2)}L${f(tx + 2 * r)} ${f(y1)}Q${f(cx)} ${f(y1 + r * 0.32)} ${f(tx)} ${f(y1)}Z`;
  const body = cyl(top + 10, B);
  const piedra = cyl(TS, B), ladrillo = cyl(top + 10, TS);
  s += wash(piedra, P.color);
  s += `<path d="${rect(cx + r * 0.22, TS, r * 0.78, B - TS)}" fill="${P.dark}" fill-opacity=".48" filter="url(#acuarela)"/>`;
  s += `<path d="${rect(tx + r * 0.25, TS, r * 0.4, B - TS)}" fill="${P.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
  s += wash(ladrillo, L.color);
  s += `<path d="${rect(cx + r * 0.22, top + 10, r * 0.78, TS - top - 10)}" fill="${L.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
  // hiladas de ladrillo, curvas como la torre
  let hl = '';
  for (let y = top + 12.2; y < TS + r * 0.3 - 0.6; y += 1.9) hl += `M${f(tx + 0.5)} ${f(y)}Q${f(cx)} ${f(y + r * 0.31)} ${f(tx + 2 * r - 0.5)} ${f(y)}`;
  s += ink(hl, 0.22, 0.3);
  // hiladas de sillería irregular, curvas
  let hil = '';
  for (let y = TS + 3.6, k = 0; y < B - 1; y += 3.3 + R() * 0.7, k++) {
    hil += `M${f(tx + 0.4)} ${f(y)}Q${f(cx)} ${f(y + r * 0.3)} ${f(tx + 2 * r - 0.4)} ${f(y)}`;
    for (let i = 0; i < 6; i++) {
      const t = (i + (k % 2 ? 0.5 : 0) + 0.5 + (R() - 0.5) * 0.4) / 6.5, xx = tx + 2 * r * t;
      hil += `M${f(xx)} ${f(y - 3.3 + r * 0.3 * 4 * t * (1 - t))}l0 3.1`;
    }
  }
  s += ink(hil, 0.4, 0.38) + ink(body, 1.05);
  // la junta: el ladrillo arranca sobre la sillería desmontada, con un borde algo irregular
  let junta = '';
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, X = tx + 2 * r * t, Y = TS + r * 0.32 * 4 * t * (1 - t) * 0.5 + (i % 3 === 1 ? 0.6 : i % 3 === 2 ? -0.3 : 0);
    junta += `${i ? 'L' : 'M'}${f(X)} ${f(Y)}`;
  }
  s += ink(junta, 0.6, 0.75);
  // remate de ladrillo: cornisa de arquillos y parapeto
  const rem = `M${f(tx - 1)} ${f(top)}L${f(tx - 1)} ${f(top + 10)}Q${f(cx)} ${f(top + 10 + r * 0.34)} ${f(tx + 2 * r + 1)} ${f(top + 10)}L${f(tx + 2 * r + 1)} ${f(top)}Q${f(cx)} ${f(top + r * 0.34)} ${f(tx - 1)} ${f(top)}Z`;
  s += wash(rem, L.color) + `<path d="${rect(cx + r * 0.3, top, r * 0.75, 10)}" fill="${L.dark}" fill-opacity=".4" filter="url(#acuarela)"/>`;
  s += courses(tx, top, 2 * r, 5, 1.8, 0.22) + ink(rem, 0.95);
  let arc = `M${f(tx - 1)} ${f(top + 5.5)}Q${f(cx)} ${f(top + 5.5 + r * 0.34)} ${f(tx + 2 * r + 1)} ${f(top + 5.5)}`;
  for (let i = 0; i < 13; i++) {
    const t0 = i / 13, t1 = (i + 1) / 13, tm = (t0 + t1) / 2;
    const yc = (t) => top + 5.5 + r * 0.34 * 4 * t * (1 - t) * 0.5;
    const X = (t) => tx - 1 + (2 * r + 2) * t;
    arc += `M${f(X(t0))} ${f(yc(t0) + 2.6)}Q${f(X(t0 + 0.006))} ${f(yc(tm) + 0.6)} ${f(X(tm))} ${f(yc(tm))}Q${f(X(t1 - 0.006))} ${f(yc(tm) + 0.6)} ${f(X(t1))} ${f(yc(t1) + 2.6)}`;
  }
  s += ink(arc, 0.5, 0.75);
  // ventana geminada (la única del castillo): dos arquillos con parteluz bajo un alfiz
  const vx = cx - 4.5, vy = top + 44;
  const vano = (x) => `M${f(x)} ${f(vy + 8)}L${f(x)} ${f(vy + 2)}Q${f(x + 1.4)} ${f(vy)} ${f(x + 2.8)} ${f(vy + 2)}L${f(x + 2.8)} ${f(vy + 8)}Z`;
  s += inkFill(vano(vx) + vano(vx + 3.6));
  s += ink(`M${f(vx - 1.2)} ${f(vy - 1.4)}L${f(vx + 7.6)} ${f(vy - 1.4)}L${f(vx + 7.6)} ${f(vy + 8.6)}L${f(vx - 1.2)} ${f(vy + 8.6)}Z`, 0.55, 0.75);
  // troneras de buzón en el cuerpo de ladrillo, que se rehízo para ellas
  s += buzon(cx - 11, top + 19.5, 3) + buzon(cx, top + 21.5, 3.4) + buzon(cx + 11, top + 19.5, 2.8);
  s += buzon(cx - 6, top + 29, 3) + buzon(cx + 6.5, top + 29, 3);
  // saeteras en la sillería, bajo la ventana
  s += aspillera(cx - 8, top + 62, 3) + aspillera(cx + 9, top + 58, 3);
  // la torre arranca algo más abajo, sobre el escarpe que cae al río
  s += ink(`M${f(tx)} ${B}L${f(tx + 2 * r)} ${B}`, 0.6, 0.5);

  return { body: `<g transform="scale(.92)">${s}</g>`, w: 150, h: 90 };
}
