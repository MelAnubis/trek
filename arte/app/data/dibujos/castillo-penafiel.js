// Castillo de Peñafiel — dibujo propio de #ESTODOBAJADA · Arte
// Peñafiel: el «buque de Castilla». Planta muy alargada (≈ 210 m de largo por 20–23 de ancho)
// sobre la cresta de un cerro estrecho, espigón de la meseta caliza que domina el Duero, el
// Duratón y el Botijas; piedra caliza blanca de Campaspero, que brilla desde lejos. Doble muralla:
// la exterior, más antigua, lisa y baja, con la puerta de medio punto en el lado oriental entre dos
// torres cilíndricas; la interior, almenada, con 28 cubos almenados equidistantes que alternan
// torreones grandes y torrecillas pequeñas (escapadarural.com; terranostrum: «torrecillas y
// torreones cilíndricos adosados»; estudio de Santander Estudios de Patrimonio, unican.es:
// «28 cubos, grandes y pequeños, dispuestos en posiciones alternas»). En el
// centro, «a modo de mástil», la torre del homenaje rectangular (> 30 m, 34 según El Español),
// almenada y rematada por ocho torrecillas cilíndricas, con escudos de Pedro Girón; parte el
// recinto en dos patios.
// Fuentes: terranostrum.es (castillo de Peñafiel, museo del vino), agronewscastillayleon.com,
// elespanol.com (2026, «forma de buque», piedra de Campaspero).
// De composición: las alturas (la torre algo exagerada respecto a los 210 m de largo), el reparto
// de los cubos, el remate de los extremos, el sitio de las torrecillas en la torre (se ven tres de
// las ocho), los vanos y el escudo (liso, sin inventar su heráldica). La puerta del recinto
// interior (entre torreones con grandes ménsulas) no se dibuja: no consta en qué lado está.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, crenels, f, ground, ink, inkFill, rect, shade, wash, windowSlit }) {
  const C = { color: '#ece3c8', dark: '#b6a57c', light: '#fffaf0' };
  const B = -25; // cresta del cerro, pie de la muralla interior

  // lienzo almenado (o liso) entre dos alturas
  const wall = (x1, x2, top, bot, o = {}) => {
    const body = rect(x1, top, x2 - x1, bot - top);
    let s = wash(body, o.color || C.color);
    if (o.crenels !== false) s += wash(crenels(x1, x2, top, 2.2, 2.4) + 'Z', C.color, 0.8);
    s += `<path d="${rect(x1, bot - (bot - top) * 0.4, x2 - x1, (bot - top) * 0.4)}" fill="${C.dark}" fill-opacity=".24" filter="url(#acuarela)"/>`;
    if (o.texture !== false) s += courses(x1, top, x2 - x1, bot - top, 2.8, 0.16);
    s += ink(body, 0.85);
    if (o.crenels !== false) s += ink(crenels(x1, x2, top, 2.2, 2.4), 0.7);
    else s += ink(`M${f(x1 - 0.4)} ${f(top + 0.9)}L${f(x2 + 0.4)} ${f(top + 0.9)}`, 0.45, 0.6);
    return s;
  };
  // torre cilíndrica adosada (cubo), con su almenado
  const cubo = (cx, r, top, bot, o = {}) => {
    const x = cx - r;
    const body = `M${f(x)} ${f(top)}L${f(x)} ${f(bot)}Q${f(cx)} ${f(bot + r * 0.4)} ${f(x + 2 * r)} ${f(bot)}L${f(x + 2 * r)} ${f(top)}Q${f(cx)} ${f(top + r * 0.35)} ${f(x)} ${f(top)}Z`;
    let s = wash(body, C.color);
    s += `<path d="${rect(cx + r * 0.15, top, r * 0.85, bot - top)}" fill="${C.dark}" fill-opacity=".5" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(x + r * 0.2, top, r * 0.4, bot - top)}" fill="${C.light}" fill-opacity=".45" filter="url(#acuarela)"/>`;
    const cr = crenels(x - 0.4, x + 2 * r + 0.4, top, Math.min(2, r * 0.7), 2.2);
    s += wash(cr + 'Z', C.color, 0.8) + ink(body, 0.8) + ink(cr, 0.7);
    if (o.slit) s += windowSlit(cx - 0.5 - r * 0.2, top + (bot - top) * 0.35, 1, 2.6);
    return s;
  };
  // torrecilla cilíndrica volada sobre una repisa cónica de ménsulas
  const torrecilla = (cx, r, top, bot) => {
    const x = cx - r;
    let s = cubo(cx, r, top, bot);
    const cone = `M${f(x)} ${f(bot)}Q${f(x + r * 0.3)} ${f(bot + 2.2)} ${f(cx)} ${f(bot + 3.2)}Q${f(x + r * 1.7)} ${f(bot + 2.2)} ${f(x + 2 * r)} ${f(bot)}`;
    s += wash(cone + 'Z', C.color) + `<path d="M${f(cx)} ${f(bot)}L${f(x + 2 * r)} ${f(bot)}Q${f(x + r * 1.7)} ${f(bot + 2.2)} ${f(cx)} ${f(bot + 3.2)}Z" fill="${C.dark}" fill-opacity=".4" filter="url(#acuarela)"/>`;
    s += ink(cone, 0.75);
    s += ink([0.55, 1.1, 1.6].map((k) => `M${f(x + r * k)} ${f(bot + 0.3)}l0 ${f(1.2 + (1 - Math.abs(k - 1.1)) * 0.8)}`).join(''), 0.45, 0.65);
    s += windowSlit(cx - 0.5 - r * 0.2, top + 3, 1, 2.2);
    return s;
  };
  // escudo liso
  const escudo = (cx, y) => {
    const d = `M${f(cx - 1.6)} ${f(y)}L${f(cx + 1.6)} ${f(y)}L${f(cx + 1.6)} ${f(y + 2)}Q${f(cx + 1.6)} ${f(y + 3.6)} ${f(cx)} ${f(y + 4.2)}Q${f(cx - 1.6)} ${f(y + 3.6)} ${f(cx - 1.6)} ${f(y + 2)}Z`;
    return wash(d, C.light, 0.9) + ink(d, 0.55);
  };

  let s = ground(150, PAL.greenDark);

  // ——— el cerro: espigón de caliza, cresta larga y estrecha, laderas empinadas con cárcavas
  const cerro = `M-82 1Q-76 0 -72 -6Q-68 -15 -64 -21Q-63 -22.5 -60 -22.5L58 -22.5Q61 -22.5 63 -21Q69 -14 73 -6Q77 0 84 1Z`;
  s += wash(cerro, '#d3c29a');
  s += wash(`M24 -22.5L58 -22.5Q61 -22.5 63 -21Q69 -14 73 -6Q77 0 84 1L30 1Z`, '#a8936a', 0.38);
  s += wash(`M-64 -21Q-63 -22.5 -60 -22.5L-20 -22.5L-26 -4L-74 -3Q-68 -15 -64 -21Z`, '#f2e8cc', 0.3);
  s += ink(`M-82 1Q-76 0 -72 -6Q-68 -15 -64 -21Q-63 -22.5 -60 -22.5M58 -22.5Q61 -22.5 63 -21Q69 -14 73 -6Q77 0 84 1`, 0.85);
  // estratos de la caliza (solo a trozos) y cárcavas que bajan en diagonal por las laderas
  s += ink(`M-58 -20.5q8 0.6 15 0M-14 -19.6q10 -0.6 18 0.2M30 -20.4q9 0.4 16 -0.4M-66 -10q7 0.8 13 0.2M8 -9.4q9 -0.8 16 0.2M50 -10.2q8 0.6 14 0`, 0.45, 0.4);
  s += ink(Array.from({ length: 14 }, (_, i) => {
    const x = -60 + i * 9 + R() * 4, side = x < 0 ? -1 : 1, len = 5 + R() * 6;
    return `M${f(x)} ${f(B + 3 + R() * 6)}q${f(side * (0.6 + R()))} ${f(len / 2)} ${f(side * (1.5 + R() * 2))} ${f(len)}`;
  }).join(''), 0.4, 0.45);
  // matorral y pinos en la ladera
  for (let i = 0; i < 18; i++) {
    const x = -74 + i * 8.6 + R() * 3, y = -1.5 - R() * 10;
    if (Math.abs(x) < 72 - (-y) * 0.6) s += wash(`M${f(x)} ${f(y)}q1.7 -2.6 3.4 0q-1.7 1.2 -3.4 0Z`, PAL.pine, 0.62);
  }

  // ——— torre del homenaje en el centro, «a modo de mástil» (detrás de la muralla interior)
  const tx = -10, tw = 20, tt = -65;
  s += wash(rect(tx, tt, tw, B - tt), C.color) + shade(tx, tt, tw, B - tt, 0.38, C.dark, 0.45);
  s += `<path d="${rect(tx + 1.4, tt, 3.4, B - tt)}" fill="${C.light}" fill-opacity=".45" filter="url(#acuarela)"/>`;
  s += courses(tx, tt, tw, B - tt, 3, 0.18);
  s += ink(rect(tx, tt, tw, B - tt), 1);
  s += wash(crenels(tx + 2, tx + tw - 2, tt, 2.2, 2.6) + 'Z', C.color, 0.85) + ink(crenels(tx + 2, tx + tw - 2, tt, 2.2, 2.6), 0.8);
  s += windowSlit(-0.8, -60.5, 1.6, 4) + windowSlit(-0.7, -45.5, 1.4, 3.6);
  s += escudo(0, -53.5);
  // tres de las ocho torrecillas: las dos esquinas de esta cara y la del centro
  s += torrecilla(0, 2.4, -70, -64);
  s += torrecilla(tx, 2.8, -70.5, -63.5) + torrecilla(tx + tw, 2.8, -70.5, -63.5);

  // ——— muralla interior: largo lienzo almenado con sus torres circulares, las proas más bajas
  s += wall(-63, -54, -32.5, B) + wall(53, 62, -32.5, B);
  s += wall(-54, 53, -35.5, B);
  // 28 cubos en todo el recinto, equidistantes, alternando torreones grandes y torrecillas
  // pequeñas: en esta cara se ven 13, empezando y acabando en grande
  for (let i = 0; i < 13; i++) {
    const cx = -48 + i * 8, big = i % 2 === 0;
    s += big ? cubo(cx, 2.7, -39.5, B, { slit: i % 4 === 2 }) : cubo(cx, 1.5, -37.2, B);
  }
  s += cubo(-63.5, 3, -35.5, B, { slit: true }) + cubo(62.5, 3, -35.5, B, { slit: true });

  // ——— muralla exterior, más antigua, lisa y baja, siguiendo el borde de la cresta
  const hull = `M-68 -30L66 -30Q62 -25.5 57 -22.5L-59 -22.5Q-64 -25.5 -68 -30Z`;
  s += wash(hull, C.color) + `<path d="M-62 -25L60 -25L57 -22.5L-59 -22.5Z" fill="${C.dark}" fill-opacity=".28" filter="url(#acuarela)"/>`;
  s += `<path d="M40 -30L66 -30Q62 -25.5 57 -22.5L40 -22.5Z" fill="${C.dark}" fill-opacity=".22" filter="url(#acuarela)"/>`;
  s += ink(hull, 0.85) + ink(`M-67 -29L65 -29`, 0.45, 0.55);
  // puerta oriental de medio punto entre dos torres cilíndricas
  const gx = 42;
  s += cubo(gx - 5, 3, -32.5, -22.5, { slit: true }) + cubo(gx + 5, 3, -32.5, -22.5, { slit: true });
  s += wash(rect(gx - 2, -30, 4, 7.5), C.color) + ink(`M${gx - 2} -30L${gx + 2} -30`, 0.6, 0.8);
  s += inkFill(`M${gx - 1.6} -22.5L${gx - 1.6} -25.8A1.6 1.6 0 0 1 ${gx + 1.6} -25.8L${gx + 1.6} -22.5Z`, PAL.door);
  s += ink(`M${gx - 2.4} -22.5L${gx - 2.4} -25.8A2.4 2.4 0 0 1 ${gx + 2.4} -25.8L${gx + 2.4} -22.5`, 0.5, 0.75);
  // camino de subida a la puerta
  s += ink(`M${gx} -22Q${gx + 9} -17 ${gx + 2} -12Q${gx - 8} -7 ${gx + 6} -1`, 0.5, 0.55);

  return { body: s, w: 150, h: 76 };
}
