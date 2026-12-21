// Castillo de los Duques de Frías (Frías, Burgos) — dibujo propio de #ESTODOBAJADA · Arte
// Corona el cerro de la Muela, sobre la ciudad, y vigila el valle de Tobalina y el paso del Ebro.
// Origen a fines del s. XII; el grueso es del s. XV, con elementos del XVI. Lo que dicen las fuentes:
// · La torre del homenaje se alza sobre un peñasco propio, separado del resto del castillo, con
//   su propio sistema de defensa (escapadarural.com; Los Pueblos Más Bonitos de España: «sobre una
//   roca separada del resto del conjunto»). Planta poligonal, en el ángulo sur, en lo alto del
//   peñasco; mampostería con torrecillas elevadas sobre modillones en las esquinas, terraza
//   almenada en lo alto y una ventana enrejada de arco rebajado (terranostrum.es; lo de las
//   torrecillas solo lo da esta fuente, y se ve en las fotos de Commons).
// · Mampostería de piedra de toba; sillería en algunos vanos, en las torrecillas y en las esquinas
//   (terranostrum.es). Muros altos con saeteras rematados por un cuerpo almenado (escapadarural).
// · Plaza de armas cuadrada irregular, con foso y cubos; una torre cuadrada cubre la puerta, con
//   barrera y foso delante (turismocastillayleon.com). Se entra por un puente, en origen levadizo,
//   sobre un foso excavado en la roca viva, a una puerta de arco ojival defendida con almenas y
//   troneras (terranostrum.es, escapadarural). Torres circulares separan el castillo del resto de
//   la muralla (turismocastillayleon). Conserva tres ajimeces con capiteles románicos de inicios
//   del s. XIII (turismocastillayleon; Los Pueblos Más Bonitos: ventanas con capiteles románicos).
// De composición (no lo precisan las fuentes): el punto de vista, las proporciones de la peña y
// del tajo que la separa, la altura de la torre, el número de torrecillas y almenas, el lado de la
// puerta y la forma del puente, dónde se ve el ajimez, el cubo del extremo y el caserío al pie.
// Fuentes: turismocastillayleon.com (Castillo de los Duques de Frías), terranostrum.es (Castillo
// de los Duques de Frías), escapadarural.com (Castillo de Frías), lospueblosmasbonitosdeespana.org
// (Castillo de Frías), en.wikipedia.org (Frias Castle).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, crenels, f, ground, ink, inkFill, rect, roundTree, shade, wash, windowSlit }) {
  const T = { color: '#dccaa0', dark: '#a48c60', light: '#f2e5c6' };   // mampostería de toba
  const P = { color: '#cdb98e', dark: '#8f7650', deep: '#6e5a3a' };     // la peña de toba

  // mampostería: piedras irregulares en hiladas sueltas
  const mamp = (x, y, w, h, op = 0.36) => {
    let d = '';
    for (let yy = y + 2.6 + R() * 1.2; yy < y + h - 1; yy += 2.8 + R()) {
      let xx = x + R() * 2;
      while (xx < x + w - 2) {
        const len = 1.8 + R() * 3.4, e = Math.min(len, x + w - xx - 0.6);
        d += `M${f(xx)} ${f(yy)}q${f(e / 2)} ${f(-0.4 - R() * 0.5)} ${f(e)} 0`;
        xx += len + 0.9 + R() * 2;
      }
    }
    return ink(d, 0.38, op);
  };
  // esquinas de sillería
  const esquina = (x, y1, y2, dir) => ink(Array.from({ length: Math.floor((y2 - y1) / 4) }, (_, i) =>
    `M${f(x)} ${f(y2 - 2 - i * 4)}l${f(dir * (i % 2 ? 3.4 : 2))} 0`).join(''), 0.4, 0.6);
  // lienzo almenado con saeteras
  const lienzo = (x1, x2, top, bot, o = {}) => {
    const body = `M${f(x1)} ${f(bot)}L${f(x1)} ${f(top)}L${f(x2)} ${f(top)}L${f(x2)} ${f(bot)}Z`;
    let s = wash(body, o.color || T.color) + shade(x1, top, x2 - x1, bot - top, 0.35, T.dark, 0.25);
    s += mamp(x1, top, x2 - x1, bot - top, 0.28);
    const cr = crenels(x1, x2, top, 2.2, 2.4);
    s += wash(cr + 'Z', T.color, 0.85) + ink(cr, 0.7) + ink(body, 0.85);
    for (const t of o.saeteras || []) s += windowSlit(x1 + (x2 - x1) * t - 0.5, top + 3.2, 1, 3.4);
    return s;
  };
  // cubo circular
  const cubo = (cx, r, top, bot) => {
    const x = cx - r;
    const body = `M${f(x)} ${f(top)}L${f(x)} ${f(bot)}Q${f(cx)} ${f(bot + r * 0.4)} ${f(x + 2 * r)} ${f(bot)}L${f(x + 2 * r)} ${f(top)}Q${f(cx)} ${f(top + r * 0.35)} ${f(x)} ${f(top)}Z`;
    let s = wash(body, T.color) + `<path d="${rect(cx + r * 0.15, top, r * 0.85, bot - top)}" fill="${T.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
    s += mamp(x, top, 2 * r, bot - top, 0.26);
    const cr = crenels(x - 0.4, x + 2 * r + 0.4, top, 2, 2.2);
    s += wash(cr + 'Z', T.color, 0.85) + ink(cr, 0.7) + ink(body, 0.85);
    s += windowSlit(cx - 0.5, top + 4, 1, 3.2);
    return s;
  };
  // torrecilla volada sobre modillones (sillería)
  const torrecilla = (cx, r, top, bot) => {
    const x = cx - r;
    const body = rect(x, top, 2 * r, bot - top);
    let s = wash(body, T.light) + `<path d="${rect(cx, top, r, bot - top)}" fill="${T.dark}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    const cr = crenels(x - 0.3, x + 2 * r + 0.3, top, 1.5, 1.8);
    s += wash(cr + 'Z', T.light, 0.85) + ink(cr, 0.6) + ink(body, 0.75);
    // modillones escalonados bajo la torrecilla
    const m = `M${f(x)} ${f(bot)}L${f(x + 0.8)} ${f(bot + 1.4)}L${f(x + 2 * r - 0.8)} ${f(bot + 1.4)}L${f(x + 2 * r)} ${f(bot)}M${f(x + 1.2)} ${f(bot + 1.4)}L${f(x + 1.8)} ${f(bot + 2.8)}L${f(x + 2 * r - 1.8)} ${f(bot + 2.8)}L${f(x + 2 * r - 1.2)} ${f(bot + 1.4)}`;
    s += wash(m + 'Z', T.dark, 0.7) + ink(m, 0.55, 0.9);
    s += ink(`M${f(x + 0.3)} ${f(top + (bot - top) * 0.5)}l${f(2 * r - 0.6)} 0`, 0.3, 0.5);
    return s;
  };

  let s = ground(150);
  // árboles del valle, detrás
  s += roundTree(-70, -1, 1.2, 41) + roundTree(70, -1, 1.3, 42);

  // ——— la Muela: peña de toba con el peñasco de la torre separado a la izquierda por un tajo
  const B = -42;   // cresta donde asienta el recinto
  const PT = -60;  // cima del peñasco de la torre
  const penasco = `M-74 1Q-68 -6 -64 -16Q-62 -30 -59 -42Q-57 -54 -54 ${PT}L-33 ${PT + 1}Q-31 -52 -30 -44Q-29 -34 -27.5 -25L-25.5 -25Q-24 -36 -22 ${B}L42 ${B}Q48 -38 52 -30Q57 -20 62 -12Q68 -5 76 1Z`;
  s += wash(penasco, P.color);
  // sombras y vetas de la toba (paredes casi verticales en el peñasco)
  s += `<path d="M-46 ${PT + 1}L-33 ${PT + 1}Q-31 -52 -30 -44Q-29 -34 -27.5 -25L-28 0L-50 0Z" fill="${P.dark}" fill-opacity=".38" filter="url(#acuarela)"/>`;
  s += `<path d="M-27.5 -25L-25.5 -25Q-24 -36 -22 ${B}L-14 ${B}L-16 0L-28 0Z" fill="${P.deep}" fill-opacity=".45" filter="url(#acuarela)"/>`;
  s += `<path d="M30 ${B}L42 ${B}Q48 -38 52 -30Q57 -20 62 -12Q68 -5 76 1L40 1Z" fill="${P.dark}" fill-opacity=".3" filter="url(#acuarela)"/>`;
  s += ink(penasco.replace(/Z$/, ''), 0.9);
  // grietas verticales y oquedades de la toba
  let vetas = '';
  for (const [x, y, l] of [[-60, -38, 12], [-55, -50, 16], [-49, -46, 22], [-41, -50, 18], [-36, -44, 26], [-20, -36, 14], [-8, -38, 18], [6, -36, 20], [20, -39, 16], [33, -37, 14], [46, -30, 10]]) {
    vetas += `M${f(x + R())} ${f(y)}q${f(-1 + R() * 2)} ${f(l / 2)} ${f(-0.5 + R())} ${f(l)}`;
  }
  s += ink(vetas, 0.4, 0.5);
  s += inkFill(`M-44 -30q2 -2 4 0q-2 1.5 -4 0Z`, P.deep) + inkFill(`M-6 -24q2.5 -2 5 0q-2.5 1.6 -5 0Z`, P.deep) + inkFill(`M14 -18q2 -1.6 4 0q-2 1.2 -4 0Z`, P.deep);
  // estratos horizontales de la peña
  s += ink('M-62 -28q6 0.6 11 0M-12 -30q8 0.6 16 0M24 -26q7 -0.5 13 0.3M-66 -12q8 0.5 14 0M2 -12q9 0.6 18 0', 0.35, 0.4);

  // ——— recinto sobre la cresta: lienzos almenados con saeteras y el cubo circular del extremo
  s += lienzo(-22, 6, -54, B + 0.5, { saeteras: [0.3, 0.72] });
  // cuerpo de habitación tras el lienzo, con un ajimez de capiteles románicos (columnilla al medio)
  const hx = 6, hw = 20, ht = -66;
  s += wash(rect(hx, ht, hw, B - ht), T.color) + shade(hx, ht, hw, B - ht, 0.3, T.dark, 0.3) + mamp(hx, ht, hw, B - ht, 0.3);
  s += wash(crenels(hx, hx + hw, ht, 2.2, 2.4) + 'Z', T.color, 0.85) + ink(crenels(hx, hx + hw, ht, 2.2, 2.4), 0.7) + ink(rect(hx, ht, hw, B - ht), 0.9);
  s += esquina(hx + 0.3, ht, B, 1);
  const ax = hx + hw / 2, ay = -56;
  s += wash(`M${f(ax - 4.6)} ${f(ay + 6.4)}L${f(ax - 4.6)} ${f(ay)}A4.6 4.6 0 0 1 ${f(ax + 4.6)} ${f(ay)}L${f(ax + 4.6)} ${f(ay + 6.4)}Z`, T.light, 0.8);
  s += inkFill(`M${f(ax - 3.8)} ${f(ay + 6)}L${f(ax - 3.8)} ${f(ay + 1.2)}A1.8 1.8 0 0 1 ${f(ax - 0.4)} ${f(ay + 1.2)}L${f(ax - 0.4)} ${f(ay + 6)}Z`);
  s += inkFill(`M${f(ax + 0.4)} ${f(ay + 6)}L${f(ax + 0.4)} ${f(ay + 1.2)}A1.8 1.8 0 0 1 ${f(ax + 3.8)} ${f(ay + 1.2)}L${f(ax + 3.8)} ${f(ay + 6)}Z`);
  s += ink(`M${f(ax - 4.6)} ${f(ay + 6.4)}L${f(ax - 4.6)} ${f(ay)}A4.6 4.6 0 0 1 ${f(ax + 4.6)} ${f(ay)}L${f(ax + 4.6)} ${f(ay + 6.4)}Z`, 0.6, 0.9);
  s += ink(`M${f(ax)} ${f(ay + 6)}L${f(ax)} ${f(ay + 1.6)}M${f(ax - 0.9)} ${f(ay + 1.4)}l1.8 0M${f(ax - 5.4)} ${f(ay + 6.6)}l10.8 0`, 0.5, 0.9);
  // torre cuadrada que cubre la puerta: arco ojival, almenas y troneras; delante, el puente
  const gx = 26, gw = 14, gt = -64;
  s += wash(rect(gx, gt, gw, B - gt), T.color) + `<path d="${rect(gx + gw * 0.62, gt, gw * 0.38, B - gt)}" fill="${T.dark}" fill-opacity=".38" filter="url(#acuarela)"/>`;
  s += mamp(gx, gt, gw, B - gt, 0.3) + esquina(gx + 0.3, gt, B, 1) + esquina(gx + gw - 0.3, gt, B, -1);
  s += wash(crenels(gx - 0.5, gx + gw + 0.5, gt, 2.2, 2.6) + 'Z', T.color, 0.85) + ink(crenels(gx - 0.5, gx + gw + 0.5, gt, 2.2, 2.6), 0.75) + ink(rect(gx, gt, gw, B - gt), 0.95);
  const dx = gx + gw / 2;
  s += inkFill(`M${f(dx - 3)} ${B}L${f(dx - 3)} ${B - 7}Q${f(dx - 3)} ${B - 10.4} ${f(dx)} ${B - 12}Q${f(dx + 3)} ${B - 10.4} ${f(dx + 3)} ${B - 7}L${f(dx + 3)} ${B}Z`);
  s += ink(`M${f(dx - 4.2)} ${B - 6.6}Q${f(dx - 4.2)} ${B - 11.4} ${f(dx)} ${B - 13.4}Q${f(dx + 4.2)} ${B - 11.4} ${f(dx + 4.2)} ${B - 6.6}`, 0.5, 0.85);
  // troneras de cruz y orbe
  for (const tx0 of [gx + 3.6, gx + gw - 3.6]) s += ink(`M${f(tx0)} ${gt + 3.4}l0 4.4M${f(tx0 - 1)} ${gt + 4.8}l2 0`, 0.7) + inkFill(`M${f(tx0 - 0.7)} ${gt + 8}a0.7 0.7 0 1 1 1.4 0a0.7 0.7 0 1 1 -1.4 0`);
  s += cubo(45, 4, -52, B + 2.5);
  // puente sobre el foso tallado en la roca, hacia la ladera del caserío
  s += wash(`M${f(dx - 3.4)} ${B}L${f(dx + 3.4)} ${B}L${f(dx + 1.4)} ${B + 7}L${f(dx - 1.4)} ${B + 7}Z`, P.deep, 0.55);
  s += ink(`M${f(dx - 3.4)} ${B + 0.2}L${f(dx - 1.6)} ${B + 7}M${f(dx + 3.4)} ${B + 0.2}L${f(dx + 1.6)} ${B + 7}`, 0.5, 0.7);
  s += wash(`M${f(dx - 3)} ${B}L${f(dx + 10)} ${B + 3.6}L${f(dx + 10)} ${B + 5}L${f(dx - 3)} ${B + 1.4}Z`, PAL.trunk, 0.85);
  s += ink(`M${f(dx - 3)} ${B}L${f(dx + 10)} ${B + 3.6}M${f(dx - 3)} ${B + 1.4}L${f(dx + 10)} ${B + 5}M${f(dx - 2.6)} ${B - 3}L${f(dx - 2.6)} ${B + 1}M${f(dx + 9.6)} ${B + 0.6}L${f(dx + 9.6)} ${B + 4.6}M${f(dx - 2.6)} ${B - 3}L${f(dx + 9.6)} ${B + 0.6}`, 0.45, 0.8);

  // ——— torre del homenaje sobre su peñasco: planta poligonal (dos caras a la vista), terraza
  // almenada y torrecillas sobre modillones en las esquinas
  const tl = -54, tm = -44, tr = -33, tt = -112, tb = PT + 0.5;
  const caraL = `M${f(tl)} ${f(tt + 2)}L${f(tm)} ${f(tt)}L${f(tm)} ${f(tb)}L${f(tl)} ${f(tb)}Z`;
  const caraR = `M${f(tm)} ${f(tt)}L${f(tr)} ${f(tt + 1.4)}L${f(tr)} ${f(tb + 0.5)}L${f(tm)} ${f(tb)}Z`;
  s += wash(caraL, T.color) + `<path d="${caraL}" fill="${T.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
  s += wash(caraR, T.color) + `<path d="${caraR}" fill="${T.dark}" fill-opacity=".5" filter="url(#acuarela)"/>`;
  s += mamp(tl, tt + 2, tm - tl, tb - tt - 2, 0.34) + mamp(tm, tt + 1, tr - tm, tb - tt - 1, 0.26);
  s += esquina(tl + 0.3, tt + 2, tb, 1) + esquina(tm, tt, tb, 1) + esquina(tr - 0.3, tt + 1.4, tb, -1);
  s += ink(caraL, 1) + ink(caraR, 1);
  // terraza almenada
  const pl = `M${f(tl - 1)} ${f(tt + 2)}L${f(tm)} ${f(tt)}L${f(tr + 1)} ${f(tt + 1.4)}`;
  s += wash(crenels(tl - 1, tm, tt + 1, 2.2, 2.8) + 'Z', T.color, 0.85) + ink(crenels(tl - 1, tm, tt + 1, 2.2, 2.8), 0.8);
  s += wash(crenels(tm, tr + 1, tt + 0.7, 2.2, 2.8) + 'Z', T.dark, 0.6) + ink(crenels(tm, tr + 1, tt + 0.7, 2.2, 2.8), 0.8);
  s += ink(pl, 0.7);
  // torrecillas en las tres esquinas a la vista
  s += torrecilla(tl, 2.4, tt - 4, tt + 6) + torrecilla(tm, 2.4, tt - 6, tt + 4) + torrecilla(tr, 2.4, tt - 4.6, tt + 5.4);
  // ventana enrejada de arco rebajado y saeteras
  const vx = -50.5, vy = -84;
  s += inkFill(`M${f(vx)} ${f(vy + 6)}L${f(vx)} ${f(vy + 1)}Q${f(vx + 2.6)} ${f(vy - 0.6)} ${f(vx + 5.2)} ${f(vy + 1)}L${f(vx + 5.2)} ${f(vy + 6)}Z`);
  s += ink(`M${f(vx + 1.7)} ${f(vy + 0.4)}l0 5.6M${f(vx + 3.5)} ${f(vy + 0.4)}l0 5.6M${f(vx)} ${f(vy + 3.4)}l5.2 0`, 0.4, 0.9);
  s += ink(`M${f(vx - 0.8)} ${f(vy + 0.8)}Q${f(vx + 2.6)} ${f(vy - 1.6)} ${f(vx + 6)} ${f(vy + 0.8)}`, 0.45, 0.8);
  s += windowSlit(-49, -100, 1.2, 4) + windowSlit(-39, -96, 1.2, 4) + windowSlit(-38.5, -76, 1.2, 4) + windowSlit(-48.5, -70, 1.2, 3.6);
  // pequeño murete de su defensa propia al pie de la torre, al borde del peñasco
  s += wash(`M${f(tr)} ${f(tb + 0.5)}L${f(tr)} ${f(tb - 4)}L${f(tr + 2.6)} ${f(tb - 3.6)}L${f(tr + 2.6)} ${f(tb + 1)}Z`, T.color, 0.9) + ink(`M${f(tr)} ${f(tb - 4)}L${f(tr + 2.6)} ${f(tb - 3.6)}L${f(tr + 2.6)} ${f(tb + 1)}`, 0.6);

  // ——— caserío al pie de la Muela, a la derecha (de composición)
  for (const [x, y, w, h] of [[50, -14, 8, 7], [58.5, -9, 7, 6.4], [65.5, -4, 8, 6], [44, -4, 7.5, 6.6], [52.5, 0, 7.4, 5.4]]) {
    const roofH = w * 0.34, yb = y + 1;
    s += wash(rect(x, yb - h, w, h), PAL.wall, 0.95) + shade(x, yb - h, w, h, 0.35, PAL.stoneDark, 0.3);
    s += wash(`M${f(x - 0.6)} ${f(yb - h)}L${f(x + w / 2)} ${f(yb - h - roofH)}L${f(x + w + 0.6)} ${f(yb - h)}Z`, PAL.roof, 0.9);
    s += ink(rect(x, yb - h, w, h), 0.6) + ink(`M${f(x - 0.6)} ${f(yb - h)}L${f(x + w / 2)} ${f(yb - h - roofH)}L${f(x + w + 0.6)} ${f(yb - h)}`, 0.6);
    s += inkFill(rect(x + w * 0.2, yb - h * 0.75, w * 0.16, h * 0.22)) + inkFill(rect(x + w * 0.6, yb - h * 0.42, w * 0.18, h * 0.42));
  }
  // matorral en las laderas de la Muela
  for (const [x, y, sc, k] of [[-66, -3, 1, 51], [-20, -2, 0.9, 52], [10, -1, 0.85, 53], [40, -20, 0.8, 54], [62, -2, 0.9, 55]]) s += roundTree(x, y, sc, k);
  s += wash('M-80 3Q-40 0 0 2Q40 0 80 3Q40 6 0 5.5Q-40 6 -80 3Z', PAL.green, 0.5);

  return { body: s, w: 150, h: 120 };
}
