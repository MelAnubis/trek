// Castillo de Íscar — dibujo propio de #ESTODOBAJADA · Arte
// En lo alto del cerro que domina la villa y el mar de pinares. Torre del homenaje de grandes
// sillares (s. XIII, reforzada en el XV), hoy sin almenas: conserva el corrido de matacanes sobre
// modillones. Al oeste, Pedro de Zúñiga (1478-1493) le adosó un gran espolón que hace pentagonal
// su planta: cuatro ángulos rematados con torrecillas cilíndricas y el quinto, el vértice, con el
// gran escudo de los Zúñiga y Avellaneda. Delante del espolón, una barrera artillera adelantada de
// cuatro cubos circulares con troneras; al recinto primitivo, en ruinas, se le añadieron tres cubos
// iguales. En el lado opuesto, un cuerpo torreado a modo de barbacana servía de antepuerta, con
// puente levadizo sobre el foso excavado en la caliza.
// Emplazamiento: lo más antiguo sigue el perímetro del cerro; en el frente que une el cerro con el
// páramo se abrió el foso, excavado en la roca caliza, que defendía el acceso desde el páramo
// (turismocastillayleon.com, terranostrum.es, es.wikipedia vía kiddle). El castillo domina el
// pueblo y el mar de pinares (terranostrum.es, kiddle). Aquí: la villa al pie de la ladera izquierda
// y el páramo con pinos a la derecha, tras el foso. De composición: anchura y hondura del foso, el
// lado de la villa y el número de casas. Pendiente: una fuente sitúa los escudos de Zúñiga y
// Velasco en una de las torrecillas del espolón y no en su vértice, y habla de tres cubos en la
// barrera en lugar de cuatro; no se cambia hasta confirmarlo.
// Fuentes: castillospedia.com, castillospeninsulares (jimdo), castillosnet.org, arteviajero.com,
// aqmapacolorca.blogspot.com, visitarvalladolid.com, terranostrum.es, turismocastillayleon.com.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, crenels, f, ground, ink, inkFill, pineTree, rect, shade, wash, windowSlit }) {
  const C = { color: '#e2d3ae', dark: '#a99468', light: '#fff5df' };
  const B = -24; // cresta del cerro, pie de las murallas

  // lienzo almenado
  const wall = (x1, x2, top, bot, o = {}) => {
    const body = rect(x1, top, x2 - x1, bot - top);
    let s = wash(body, C.color);
    if (o.crenels !== false) s += wash(crenels(x1, x2, top, 2.4, 2.4) + 'Z', C.color, 0.8);
    s += `<path d="${rect(x1, bot - (bot - top) * 0.4, x2 - x1, (bot - top) * 0.4)}" fill="${C.dark}" fill-opacity=".22" filter="url(#acuarela)"/>`;
    s += courses(x1, top, x2 - x1, bot - top, 3.4, 0.16) + ink(body, 0.85);
    if (o.crenels !== false) s += ink(crenels(x1, x2, top, 2.4, 2.4), 0.75);
    return s;
  };
  // cubo cilíndrico (con tronera de buzón opcional)
  const cubo = (cx, r, top, bot, o = {}) => {
    const x = cx - r;
    const body = `M${f(x)} ${f(top)}L${f(x)} ${f(bot)}Q${f(cx)} ${f(bot + r * 0.4)} ${f(x + 2 * r)} ${f(bot)}L${f(x + 2 * r)} ${f(top)}Q${f(cx)} ${f(top + r * 0.35)} ${f(x)} ${f(top)}Z`;
    let s = wash(body, C.color);
    s += `<path d="${rect(cx + r * 0.2, top, r * 0.8, bot - top)}" fill="${C.dark}" fill-opacity=".45" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(x + r * 0.25, top, r * 0.35, bot - top)}" fill="${C.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    if (o.crenels !== false) {
      const cr = crenels(x - 0.4, x + 2 * r + 0.4, top, 2.2, 2.2);
      s += wash(cr + 'Z', C.color, 0.8) + ink(cr, 0.7);
    }
    s += ink(body, 0.85);
    if (o.buzon) s += inkFill(rect(cx - r * 0.45, (top + bot) / 2 - 0.5, r * 0.9, 1.1)); // tronera de buzón
    return s;
  };
  // torrecilla volada sobre ménsulas
  const garita = (cx, r, top, bot) => {
    const x = cx - r;
    let s = cubo(cx, r, top, bot, { crenels: false });
    const corb = `M${f(x)} ${f(bot)}Q${f(cx)} ${f(bot + 4)} ${f(x + 2 * r)} ${f(bot)}`;
    s += wash(`${corb}Z`, C.dark, 0.6) + ink(corb, 0.7);
    return s;
  };

  let s = ground(150, PAL.greenDark);

  // ——— el cerro: ladera empinada hacia la villa (izquierda) y, a la derecha, el frente que lo une
  // con el páramo, cortado por el foso excavado en la caliza
  const FX1 = 50.5, FX2 = 57.5, FB = -7; // bordes y fondo del foso
  const cerro = `M-82 1Q-70 -2 -62 -10Q-56 -20 -48 ${B}L${FX1} ${B}L${FX1 + 1} ${FB}L${FX2 - 1} ${FB}L${FX2} ${B}L70 ${B}Q74 -21 76 -13Q78 -4 82 1Z`;
  s += wash(cerro, '#c7b489') + wash(`M14 ${B}L${FX1} ${B}L${FX1 + 1} ${FB}L${FX2 - 1} ${FB}L${FX2} ${B}L70 ${B}Q74 -21 76 -13Q78 -4 82 1L18 1Z`, '#9c875c', 0.35);
  s += ink(`M-82 1Q-70 -2 -62 -10Q-56 -20 -48 ${B}M${FX2} ${B}L70 ${B}Q74 -21 76 -13Q78 -4 82 1`, 0.85);
  s += ink(Array.from({ length: 11 }, (_, i) => `M${f(-52 + i * 10 + R() * 3)} ${f(B + 3 + R() * 2)}q${f(-1 + R())} 4 ${f(-0.5 + R())} ${f(8 + R() * 5)}`).join(''), 0.4, 0.5);
  // foso: tajo de paredes casi verticales en la roca, con los estratos de la caliza
  const tajo = `M${FX1} ${B}L${FX1 + 1} ${FB}L${FX2 - 1} ${FB}L${FX2} ${B}`;
  s += wash(`${tajo}Z`, '#6f5d3c', 0.6) + `<path d="M${FX1 + 4} ${B}L${FX2} ${B}L${FX2 - 1} ${FB}L${FX1 + 4} ${FB}Z" fill="#4e4029" fill-opacity=".35" filter="url(#acuarela)"/>`;
  s += ink(tajo, 0.8) + ink(`M${FX1 + 1} ${FB}q${(FX2 - FX1) / 2 - 1} 1 ${FX2 - FX1 - 2} 0`, 0.5, 0.7);
  s += ink([-21, -17, -13, -9.5].map((y) => `M${f(FX1 + 0.3)} ${y}l${f(1.6 + R())} 0.2M${f(FX2 - 0.4)} ${f(y + 1)}l${f(-1.6 - R())} 0.2`).join(''), 0.4, 0.6);
  // estratos de la caliza en el frente del páramo y en la ladera
  s += ink(`M${FX2 + 3} ${B + 3}q6 0.6 9 0M${FX2 + 1} ${B + 7}q7 -0.5 12 0.4M-60 -15q6 0.6 11 0M-70 -6q7 0.5 12 0`, 0.4, 0.4);
  // la villa al pie de la ladera, bajo el castillo
  for (const [x, w, h] of [[-81, 7.5, 5.6], [-72.5, 6.4, 6.6], [-64.5, 7.6, 5]]) {
    const roofH = w * 0.36;
    s += wash(rect(x, -h + 1, w, h), PAL.wall, 0.95) + shade(x, -h + 1, w, h, 0.35, PAL.stoneDark, 0.3);
    s += wash(`M${f(x - 0.6)} ${f(-h + 1)}L${f(x + w / 2)} ${f(-h + 1 - roofH)}L${f(x + w + 0.6)} ${f(-h + 1)}Z`, PAL.roof, 0.9);
    s += ink(rect(x, -h + 1, w, h), 0.6) + ink(`M${f(x - 0.6)} ${f(-h + 1)}L${f(x + w / 2)} ${f(-h + 1 - roofH)}L${f(x + w + 0.6)} ${f(-h + 1)}`, 0.6);
    s += inkFill(rect(x + w * 0.42, -h * 0.4 + 1, w * 0.18, h * 0.4));
  }

  // ——— murallas del recinto, en ruinas, siguiendo la cresta, con los tres cubos iguales añadidos
  const ruina = (x1, x2, top, bot) => {
    const n = Math.round((x2 - x1) / 4);
    let d = `M${f(x1)} ${f(bot)}L${f(x1)} ${f(top + R() * 2)}`;
    for (let i = 1; i <= n; i++) d += `L${f(x1 + (i * (x2 - x1)) / n)} ${f(top + R() * 2.6 + (i % 3 === 0 ? 1.6 : 0))}`;
    d += `L${f(x2)} ${f(bot)}Z`;
    let o = wash(d, C.color);
    o += `<path d="${rect(x1, bot - (bot - top) * 0.4, x2 - x1, (bot - top) * 0.4)}" fill="${C.dark}" fill-opacity=".22" filter="url(#acuarela)"/>`;
    o += courses(x1, top + 2.6, x2 - x1, bot - top - 2.6, 3.4, 0.16) + ink(d, 0.85);
    return o;
  };
  s += ruina(-48, 34, -35, B);
  s += cubo(-42, 2.8, -37, B, { crenels: false }) + cubo(-31, 2.8, -37, B, { crenels: false }) + cubo(21, 2.8, -37, B, { crenels: false });

  // ——— torre del homenaje de grandes sillares, pentagonal: al oeste (izquierda) el gran espolón
  // adosado del s. XV hace de proa; en su vértice, el gran escudo de los Zúñiga y Avellaneda
  const tt = -80, tb = -35, xw = -28, xp = -23, xl = -12, xr = 12;
  const caraP = `M${f(xp)} ${f(tt + 1)}L${f(xl)} ${f(tt)}L${f(xl)} ${f(tb)}L${f(xp)} ${f(tb + 1)}Z`;
  const caraS = rect(xl, tt, xr - xl, tb - tt);
  const caraW = `M${f(xw)} ${f(tt)}L${f(xp)} ${f(tt + 1)}L${f(xp)} ${f(tb + 1)}L${f(xw)} ${f(tb)}Z`;
  s += wash(caraW, C.color) + `<path d="${caraW}" fill="${C.dark}" fill-opacity=".5" filter="url(#acuarela)"/>`;
  s += wash(caraP, C.color) + `<path d="${caraP}" fill="${C.light}" fill-opacity=".4" filter="url(#acuarela)"/>`;
  s += wash(caraS, C.color) + shade(xl, tt, xr - xl, tb - tt, 1, C.dark, 0.5);
  s += courses(xp, tt + 1, xl - xp, tb - tt - 1, 3.6, 0.18) + courses(xl, tt, xr - xl, tb - tt, 3.6, 0.2);
  s += courses(xw, tt, xp - xw, tb - tt, 3.6, 0.12) + ink(caraW, 1) + ink(caraP, 1) + ink(caraS, 1);
  // corrido de matacanes sobre modillones; las almenas se perdieron (remate desmochado)
  const my = tt - 4.4;
  const top = (x1, x2, y1, y2) => `M${f(x1)} ${f(y1 + 4.4)}L${f(x1)} ${f(y1)}` +
    Array.from({ length: 6 }, (_, i) => `L${f(x1 + ((i + 1) * (x2 - x1)) / 6)} ${f(y1 + (y2 - y1) * (i + 1) / 6 + (i % 2 ? 0.6 : -0.2) + R() * 0.5)}`).join('') +
    `L${f(x2)} ${f(y2 + 4.4)}Z`;
  const parP = top(xp, xl, my + 1, my), parS = top(xl, xr + 1.6, my, my), parW = top(xw - 1.6, xp, my, my + 1);
  s += wash(parW, C.color) + `<path d="${parW}" fill="${C.dark}" fill-opacity=".45" filter="url(#acuarela)"/>` + ink(parW, 0.9);
  s += wash(parP, C.color) + `<path d="${parP}" fill="${C.light}" fill-opacity=".35" filter="url(#acuarela)"/>` + wash(parS, C.color) + ink(parP, 0.9) + ink(parS, 0.9);
  const mods = (x1, x2, y1, y2, n) => Array.from({ length: n }, (_, i) => {
    const x = x1 + 0.8 + (i * (x2 - x1 - 1.6)) / (n - 1), y = y1 + ((y2 - y1) * i) / (n - 1);
    return `M${f(x - 0.5)} ${f(y + 4.4)}l0 2.2q0.5 0.8 1 0l0 -2.2`;
  }).join('');
  s += ink(mods(xw - 1.6, xp, my, my + 1, 3) + mods(xp, xl, my + 1, my, 5) + mods(xl, xr + 1.6, my, my, 8), 0.5, 0.85);
  s += ink(Array.from({ length: 5 }, (_, i) => `M${f(xl + 3 + i * 4.6)} ${f(tt)}l0 -1.6`).join(''), 0.4, 0.6); // buhederas
  // garitas cilíndricas voladas en los ángulos (la del fondo asoma tras la torre); sin almenas
  s += garita(xw - 1.6, 2.4, my - 5.6, my + 2.6);
  s += garita(xl, 2.6, my - 6, my + 2.6);
  s += garita(xr + 1.6, 2.6, my - 6, my + 2.6);
  // gran escudo en el vértice del espolón
  s += wash(`M${f(xp - 2.6)} -71l5.2 0l0 4q-2.6 3.6 -5.2 0Z`, C.light, 0.75) + ink(`M${f(xp - 2.6)} -71l5.2 0l0 4q-2.6 3.6 -5.2 0Z`, 0.65, 0.9);
  s += ink(`M${f(xp - 3.6)} -72.2l7.2 0`, 0.45, 0.7) + ink(`M${f(xp - 1.4)} -68.6l2.4 0M${f(xp - 1.4)} -67l2.4 0`, 0.35, 0.6);
  // vanos: saeteras y una ventana en alto
  s += windowSlit(-17.5, -60, 1.2, 4) + windowSlit(-4, -70, 1.6, 4.6) + windowSlit(-4, -54, 1.4, 4) + windowSlit(5.5, -63, 1.4, 4.2);
  s += inkFill(`M5 -46L5 -50.5A1.6 1.6 0 0 1 8.2 -50.5L8.2 -46Z`);

  // ——— barrera artillera adelantada ante el espolón: cuatro cubos circulares con troneras
  s += wall(-66, -30, -28, B + 3, { crenels: false });
  s += cubo(-66, 3.2, -30, B + 3, { buzon: true, crenels: false }) + cubo(-54, 3.2, -30, B + 3, { buzon: true, crenels: false });
  s += cubo(-42, 3.2, -30, B + 3, { buzon: true, crenels: false }) + cubo(-30, 3.2, -30, B + 3, { buzon: true, crenels: false });

  // ——— barbacana torreada ante el acceso (derecha) y puente levadizo
  s += wall(30, 46, -40, B);
  s += cubo(46, 3.2, -44, B);
  s += inkFill(`M35.5 ${B}L35.5 ${B - 5}A2.5 2.5 0 0 1 40.5 ${B - 5}L40.5 ${B}Z`);
  s += wash(`M35.5 ${B}L35.5 ${B - 1}L46.5 ${B + 0.2}L46.5 ${B + 1}Z`, PAL.trunk, 0.8) + ink(`M35.5 ${B}L46.5 ${B + 1}M40.5 ${B - 6}L46.5 ${B + 0.4}`, 0.5, 0.8);

  // ——— el mar de pinares: pinos sobre el páramo, más allá del foso, y entre las casas de la villa
  // (al final: pineTree resiembra el azar)
  for (const [x, y, sc, k] of [[61, B, 0.62, 1], [66.5, B, 0.7, 2], [72.5, -20.5, 0.6, 3], [-76.5, 1, 0.62, 5], [-58, -1, 0.66, 6]]) {
    s += pineTree(x, y, sc, 31 + k);
  }
  return { body: `<g transform="scale(.95)">${s}</g>`, w: 150, h: 92 };
}
