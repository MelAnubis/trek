// Castillo de Portillo — dibujo propio de #ESTODOBAJADA · Arte
// En lo alto del cerro de la villa, dominando la Tierra de Pinares. Visto desde el oeste (el pueblo):
// el norte a la izquierda, el sur a la derecha.
// · Recinto interior, el más antiguo y más alto, de planta casi cuadrada (≈ 36 m de lado), con cubos
//   circulares en tres esquinas (desde el oeste se ve el del noroeste) y en la cuarta, la suroeste,
//   la torre del homenaje: planta cuadrada de 13 m, 28 m de altura, muros de más de 3 m, fachada
//   sobria; rematada por un matacán corrido sobre ménsulas cuyo almenado no se conserva (borde roto).
//   Ventana gótica de arco conopial y otras cuatro ventanas con tres escudos repetidos (del conde de
//   Benavente) encima de cada una; aspilleras rectas y de cruz y troneras de orbe para arcabuz.
// · Delante, la barrera artillera del conde de Benavente (c. 1470), más baja, de ≈ 50 m de lado, con
//   gruesos torreones cilíndricos en las esquinas y en el centro de los lienzos; las almenas de ambos
//   recintos se alzan unos 2 m sobre el adarve. La puerta principal, la del oeste, es acodada, de arco
//   de medio punto por fuera, flanqueada por torres y con una garita semicircular volada encima.
// · Los fosos de Pimentel han desaparecido (apenas un rehundido); la liza entre recintos (≤ 5 m) no se
//   ve de frente. Obra de piedra.
// No confirmado y por eso simplificado: el sitio exacto de cada ventana en la torre, el número de
// torreones del lienzo oeste aparte de los de la puerta, y el remate de los torreones de la barrera.
// Fuentes: es.wikipedia.org (Castillo de Portillo), terranostrum.es, ancient-history-sites.com,
// agronewscastillayleon.com, monumentalnet.org (VA-CAS-018), turismocastillayleon.com.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, crenels, f, ground, ink, inkFill, rect, shade, wash, windowSlit }) {
  const C = { color: '#ddcba3', dark: '#a28c62', light: '#fff4dc' };
  const B = -14; // cresta del cerro, pie de la barrera
  const ALM = 3.4; // almenas altas (≈ 2 m sobre el adarve)

  // lienzo almenado
  const wall = (x1, x2, top, bot, o = {}) => {
    const body = rect(x1, top, x2 - x1, bot - top);
    let s = wash(body, C.color);
    const cr = crenels(x1, x2, top, 2.6, ALM);
    s += wash(cr + 'Z', C.color, 0.8);
    s += `<path d="${rect(x1, bot - (bot - top) * 0.4, x2 - x1, (bot - top) * 0.4)}" fill="${C.dark}" fill-opacity="${o.sombra ?? 0.22}" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(x1, top, x2 - x1, 1.6)}" fill="${C.dark}" fill-opacity=".18" filter="url(#acuarela)"/>`; // sombra del adarve
    s += courses(x1, top, x2 - x1, bot - top, 3.6, 0.16) + ink(body, 0.85) + ink(cr, 0.75);
    return s;
  };
  // torreón cilíndrico: base y cabeza curvas, bandas de sombra e hiladas curvas (para que se lea redondo)
  const cubo = (cx, r, top, bot, o = {}) => {
    const x1 = cx - r, x2 = cx + r, k = r * 0.32;
    const body = `M${f(x1)} ${f(top)}L${f(x1)} ${f(bot)}Q${f(cx)} ${f(bot + k)} ${f(x2)} ${f(bot)}L${f(x2)} ${f(top)}Q${f(cx)} ${f(top + k)} ${f(x1)} ${f(top)}Z`;
    let s = wash(body, C.color);
    s += `<path d="${rect(cx + r * 0.15, top, r * 0.85, bot - top)}" fill="${C.dark}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(cx + r * 0.55, top, r * 0.45, bot - top)}" fill="${C.dark}" fill-opacity=".3" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(x1 + r * 0.25, top, r * 0.4, bot - top)}" fill="${C.light}" fill-opacity=".4" filter="url(#acuarela)"/>`;
    let h = '';
    for (let y = top + 3.8; y < bot - 1; y += 3.8) {
      const a = x1 + 0.6 + R() * r * 0.5, b = x2 - 0.6 - R() * r * 0.5;
      h += `M${f(a)} ${f(y + k * (1 - ((a - cx) / r) ** 2))}Q${f(cx)} ${f(y + k * 1.05)} ${f(b)} ${f(y + k * (1 - ((b - cx) / r) ** 2))}`;
    }
    s += ink(h, 0.3, 0.42);
    // cabeza almenada siguiendo la curva
    const n = Math.max(3, Math.round(r / 1.6));
    let cr = '';
    for (let i = 0; i < n; i++) {
      const t = -1 + 2 * (i + 0.5) / n, mx = cx + t * r * 0.92, y0 = top + k * (1 - t * t), w = r * 0.62 / n * 2 * Math.sqrt(1 - t * t * 0.7);
      cr += `M${f(mx - w / 2)} ${f(y0)}L${f(mx - w / 2)} ${f(y0 - ALM)}L${f(mx + w / 2)} ${f(y0 - ALM)}L${f(mx + w / 2)} ${f(y0)}`;
    }
    s += wash(cr + 'Z', C.color, 0.85) + ink(cr, 0.7);
    s += ink(body, 0.9);
    if (o.tronera) s += cruz(cx - r * 0.3, (top + bot) / 2 - 3);
    if (o.orbe) s += orbe(cx - r * 0.3, bot - 5);
    return s;
  };
  // aspillera de cruz con orbe (ballesta y arcabuz) y tronera de orbe suelta
  const cruz = (cx, y) => ink(`M${f(cx)} ${f(y)}l0 5M${f(cx - 1.1)} ${f(y + 1.6)}l2.2 0`, 0.7) + inkFill(`M${f(cx - 0.75)} ${f(y + 5.5)}a.75 .75 0 1 0 1.5 0a.75 .75 0 1 0 -1.5 0Z`);
  const orbe = (cx, y) => inkFill(`M${f(cx - 0.8)} ${f(y)}a.8 .8 0 1 0 1.6 0a.8 .8 0 1 0 -1.6 0Z`) + ink(`M${f(cx)} ${f(y - 0.8)}l0 -2.2`, 0.6);
  // tres escudos repetidos sobre una ventana
  const escudos = (cx, y) => ink([-2.1, 0, 2.1].map((d) => `M${f(cx + d - 0.7)} ${f(y + 0.3)}l1.4 0l0 1q-.7 1.1 -1.4 0Z`).join(''), 0.45, 0.85);
  const ventana = (cx, y, w = 2.6, h = 3.6) => inkFill(rect(cx - w / 2, y, w, h)) + ink(`M${f(cx - w / 2 - 0.6)} ${f(y + h)}l${f(w + 1.2)} 0`, 0.5, 0.8) + escudos(cx, y - 2.6);

  let s = ground(150, PAL.greenDark);

  // ——— el cerro de la villa, con pinos al pie
  const cerro = `M-84 1Q-74 -2 -68 -7Q-62 -12 -56 ${B}L60 ${B}Q66 -12 72 -7Q78 -2 86 1Z`;
  s += wash(cerro, '#c9b88e') + wash(`M22 ${B}L60 ${B}Q66 -12 72 -7Q78 -2 86 1L26 1Z`, '#9c875c', 0.3);
  s += ink(`M-84 1Q-74 -2 -68 -7Q-62 -12 -56 ${B}M60 ${B}Q66 -12 72 -7Q78 -2 86 1`, 0.85);
  // los fosos desaparecidos: apenas un rehundido al pie de la barrera
  s += ink(`M-56 ${B + 1.6}Q0 ${B + 3.2} 60 ${B + 1.6}`, 0.45, 0.5);
  s += ink(Array.from({ length: 9 }, (_, i) => `M${f(-46 + i * 11 + R() * 3)} ${f(B + 4 + R() * 2)}q${f(-1 + R())} 3 ${f(-0.5 + R())} ${f(6 + R() * 4)}`).join(''), 0.4, 0.45);
  for (let i = 0; i < 18; i++) {
    const x = -80 + i * 9.6 + R() * 3;
    if (Math.abs(x) > 62) {
      const hh = 4 + R() * 2;
      s += wash(`M${f(x - 3)} -1.5q${f(3)} ${f(-hh)} 6 0q-3 1.4 -6 0Z`, PAL.pine, 0.75);
      s += ink(`M${f(x)} -1.5l0 2`, 0.4, 0.6);
    }
  }

  // ——— recinto interior, más alto (detrás)
  const IT = -56;
  s += wall(-44, 22, IT, -32, { sombra: 0.15 });
  s += cubo(-44, 5.6, IT - 5, -32, { tronera: true }); // cubo de la esquina noroeste
  s += cruz(-31, -50) + cruz(13, -50);

  // ——— torre del homenaje (esquina suroeste): cuadrada, alta y austera
  const tl = 18, tr = 46, tt = -102, tb = -32;
  const torre = rect(tl, tt, tr - tl, tb - tt);
  s += wash(torre, C.color);
  s += `<path d="${rect(tl + 1.5, tt, 3, tb - tt)}" fill="${C.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
  s += shade(tl, tt, tr - tl, tb - tt, 0.3, C.dark, 0.45);
  s += courses(tl, tt, tr - tl, tb - tt, 3.8, 0.2);
  s += ink(torre, 1);
  // matacán corrido sobre ménsulas de piedra; el almenado no se conserva (borde roto)
  const my = tt - 5;
  const banda = rect(tl - 2.2, my, tr - tl + 4.4, 5);
  s += wash(banda, C.color) + `<path d="${banda}" fill="${C.dark}" fill-opacity=".25" filter="url(#acuarela)"/>` + ink(banda, 0.9);
  s += ink(Array.from({ length: 11 }, (_, i) => {
    const x = tl - 1.2 + i * (tr - tl + 2.4) / 10;
    return `M${f(x - 0.8)} ${f(tt)}L${f(x - 0.8)} ${f(tt + 0.8)}Q${f(x - 0.8)} ${f(tt + 2.8)} ${f(x)} ${f(tt + 3.2)}Q${f(x + 0.8)} ${f(tt + 2.8)} ${f(x + 0.8)} ${f(tt + 0.8)}L${f(x + 0.8)} ${f(tt)}`;
  }).join(''), 0.55, 0.85);
  // huecos del matacán entre ménsulas (sombra)
  s += `<path d="${rect(tl - 1.4, tt - 0.4, tr - tl + 2.8, 0.9)}" fill="${PAL.door}" fill-opacity=".45" filter="url(#acuarela)"/>`;
  const roto = `M${f(tl - 2.2)} ${f(my)}L${f(tl - 2.2)} ${f(my - 2.4)}L${f(tl + 1.5)} ${f(my - 2.4)}L${f(tl + 2.6)} ${f(my - 0.8)}L${f(tl + 9)} ${f(my - 1)}L${f(tl + 10)} ${f(my - 2.8)}L${f(tl + 13)} ${f(my - 2.6)}L${f(tl + 13.8)} ${f(my - 0.6)}L${f(tr - 6)} ${f(my - 0.9)}L${f(tr - 5)} ${f(my - 2.6)}L${f(tr + 2.2)} ${f(my - 2.4)}L${f(tr + 2.2)} ${f(my)}Z`;
  s += wash(roto, C.color, 0.85) + ink(roto, 0.75);
  // ventana gótica conopial, con su escudo encima
  const cx = 32;
  s += inkFill(`M${f(cx - 2.2)} -62L${f(cx - 2.2)} -68Q${f(cx - 2.2)} -70.6 ${f(cx)} -71.4Q${f(cx + 0.4)} -72.6 ${f(cx)} -73.6Q${f(cx + 0.6)} -72.4 ${f(cx + 2.2)} -70.8Q${f(cx + 2.2)} -69.8 ${f(cx + 2.2)} -68L${f(cx + 2.2)} -62Z`);
  s += ink(`M${f(cx - 3.2)} -61.4l6.4 0M${f(cx)} -73.6l0 -1.4`, 0.6, 0.85);
  s += ink(`M${f(cx - 3.6)} -70.2Q${f(cx - 3.6)} -73.2 ${f(cx)} -74.2Q${f(cx + 3.6)} -73.2 ${f(cx + 3.6)} -70.2`, 0.4, 0.6); // guardapolvo
  // cuatro ventanas con tres escudos repetidos encima de cada una (sitio exacto no confirmado)
  s += ventana(25, -90) + ventana(39, -90) + ventana(25, -80) + ventana(39, -80);
  s += windowSlit(32, -94, 1.2, 4);
  s += cruz(24, -50) + cruz(40, -54) + orbe(32, -40);

  // ——— barrera de c. 1470 (delante): más baja, almenada, gruesos torreones cilíndricos
  const BT = -33;
  s += wall(-62, 62, BT, B);
  s += orbe(-40, B - 5) + orbe(26, B - 5) + orbe(44, B - 5);
  s += cubo(-62, 6.4, BT - 4, B, { tronera: true, orbe: true }); // esquina noroeste
  s += cubo(62, 6.4, BT - 4, B, { tronera: true, orbe: true }); // esquina suroeste
  // puerta principal del oeste, en el centro del lienzo: acodada, de medio punto, entre dos torres
  const gx = -6;
  s += cubo(gx - 10, 5.2, BT - 6, B, { tronera: true }) + cubo(gx + 10, 5.2, BT - 6, B, { tronera: true });
  const arco = `M${f(gx - 2.8)} ${B}L${f(gx - 2.8)} ${f(B - 6.4)}A2.8 2.8 0 0 1 ${f(gx + 2.8)} ${f(B - 6.4)}L${f(gx + 2.8)} ${B}Z`;
  s += inkFill(arco);
  // dovelas del medio punto
  s += ink(Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI * (i + 0.5) / 7;
    return `M${f(gx - Math.cos(a) * 2.8)} ${f(B - 6.4 - Math.sin(a) * 2.8)}L${f(gx - Math.cos(a) * 4.4)} ${f(B - 6.4 - Math.sin(a) * 4.4)}`;
  }).join('') + `M${f(gx - 4.4)} ${f(B - 6.4)}A4.4 4.4 0 0 1 ${f(gx + 4.4)} ${f(B - 6.4)}`, 0.45, 0.75);
  // el codo: el paso gira dentro (se insinúa con un muro de fondo iluminado a un lado)
  s += `<path d="${rect(gx + 0.6, B - 5, 2, 5)}" fill="${C.color}" fill-opacity=".55" filter="url(#acuarela)"/>`;
  // garita semicircular volada encima de la puerta
  const gr = 2.8, gt = BT - 4.5, gb = BT + 3.4;
  const garita = `M${f(gx - gr)} ${f(gt)}L${f(gx - gr)} ${f(gb)}Q${f(gx)} ${f(gb + 3.6)} ${f(gx + gr)} ${f(gb)}L${f(gx + gr)} ${f(gt)}Q${f(gx)} ${f(gt + 1)} ${f(gx - gr)} ${f(gt)}Z`;
  s += wash(garita, C.color) + `<path d="${rect(gx + 0.4, gt, gr - 0.4, gb - gt)}" fill="${C.dark}" fill-opacity=".45" filter="url(#acuarela)"/>`;
  const gcr = crenels(gx - gr - 0.3, gx + gr + 0.3, gt, 1.8, 2.4);
  s += wash(gcr + 'Z', C.color, 0.8) + ink(gcr, 0.65) + ink(garita, 0.85);
  s += ink(`M${f(gx - gr)} ${f(gb)}Q${f(gx)} ${f(gb + 6.5)} ${f(gx + gr)} ${f(gb)}M${f(gx - gr * 0.6)} ${f(gb + 1.6)}Q${f(gx)} ${f(gb + 4.6)} ${f(gx + gr * 0.6)} ${f(gb + 1.6)}`, 0.5, 0.75); // repisa
  s += windowSlit(gx - 0.5, gt + 2.2, 1, 2.6);
  // camino de subida a la puerta
  s += ink(`M${f(gx - 3)} ${B}Q${f(gx - 8)} ${f(B + 6)} ${f(gx - 20)} ${f(B + 11)}M${f(gx + 3)} ${B}Q${f(gx - 2)} ${f(B + 7)} ${f(gx - 12)} ${f(B + 13)}`, 0.45, 0.55);
  return { body: `<g transform="scale(.95)">${s}</g>`, w: 150, h: 110 };
}
