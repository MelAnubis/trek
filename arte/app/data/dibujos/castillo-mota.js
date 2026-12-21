// Castillo de la Mota (Medina del Campo) — dibujo propio de #ESTODOBAJADA · Arte
// Todo de ladrillo rojizo (forro sobre hormigón de cal y canto); la piedra solo en troneras y escudos.
// Dos recintos de planta trapezoidal:
// · Delante, la barrera artillera baja de los Reyes Católicos (1476-1483): muros gruesos con talud
//   acusado hacia el foso, cubos cilíndricos de flanqueo en las esquinas y en el centro de los lados,
//   merlones rectangulares y dos líneas de troneras. La puerta, protegida por dos torres fuertes, se
//   abre bajo un arco con el escudo de los Reyes Católicos y la fecha de 1483, y se llega a ella
//   por dos puentes sobre el profundo foso, uno de ellos levadizo. El foso rodea la barrera y está
//   excavado en el estrato natural, «formando una gran depresión»; los muros tienen un talud
//   acusado en la parte baja contra el minado. Se dibuja el foso hondo, con la escarpa de tierra
//   bajo el talud de la barrera, y, de frente, la pila del puente fijo y el tablero levadizo con
//   sus cadenas ante la puerta.
// · Detrás, el recinto interior de Enrique IV, de muros muy altos, con torres cuadrangulares
//   coronadas por garitas y matacanes.
// · En el ángulo NE, la torre del homenaje: cuadrada, ≈ 38-40 m de alto por ≈ 13 m de ancho, con
//   matacanes y ocho garitas en lo alto y, en el centro, una torre menor (Torre Caballero) con arcos;
//   en sus paños se ven mechinales.
// No confirmado y por eso simplificado o de composición: la posición exacta de las garitas
// (se dibujan en las esquinas y el centro del paño), el número y forma de los vanos de la torre,
// el número de torres de cada recinto visibles desde un punto, la forma, el orden y la anchura de
// los dos puentes (no se precisan: aquí una pila de ladrillo y el levadizo al final), la
// profundidad y anchura del foso y si su escarpa está revestida.
// Almenas y parapetos son de la restauración de 1913-1916.
// Fuentes: terranostrum.es (Castillo de La Mota), ninos.kiddle.co (Castillo de la Mota, de
// es.wikipedia), elespanol.com (mayo de 2026), en.wikipedia.org (La Mota Castle).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, crenels, f, ground, ink, inkFill, j, rect, shade, wash, windowSlit }) {
  const B = { color: '#c56c45', dark: '#8a4a31', light: '#e7a079' };
  const brickShade = (x, y, w, h, frac = 0.34, op = 0.42) => shade(x, y, w, h, frac, B.dark, op);

  // garita cilíndrica volada sobre ménsula cónica
  const garita = (cx, top, r = 2.6, h = 8) => {
    const x = cx - r, bot = top + h;
    const body = `M${f(x)} ${f(top)}L${f(x)} ${f(bot)}Q${f(cx)} ${f(bot + r * 1.6)} ${f(cx)} ${f(bot + r * 1.9)}Q${f(cx)} ${f(bot + r * 1.6)} ${f(x + 2 * r)} ${f(bot)}L${f(x + 2 * r)} ${f(top)}Z`;
    let s = wash(body, B.color) + `<path d="${rect(cx + r * 0.15, top, r * 0.85, h)}" fill="${B.dark}" fill-opacity=".45" filter="url(#acuarela)"/>`;
    s += ink(body, 0.75);
    const cr = crenels(x - 0.3, x + 2 * r + 0.3, top, 1.3, 1.8);
    s += wash(cr + 'Z', B.color, 0.85) + ink(cr, 0.6);
    s += inkFill(rect(cx - 0.4, top + 2.5, 0.8, 2.4));
    return s;
  };

  // torre cuadrada de ladrillo con matacanes corridos y almenas
  const torre = (x, w, top, bot, o = {}) => {
    const h = bot - top;
    let s = wash(rect(x, top, w, h), B.color);
    s += `<path d="${rect(x + 1.2, top, 2.4, h)}" fill="${B.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    s += brickShade(x, top, w, h);
    s += courses(x, top, w, h, o.step || 3.4, 0.22);
    s += ink(rect(x, top, w, h), 1);
    // matacanes: cuerpo volado sobre ménsulas
    const my = top - 4;
    const band = rect(x - 1.2, my, w + 2.4, 4);
    s += wash(band, B.color) + `<path d="${band}" fill="${B.dark}" fill-opacity=".25" filter="url(#acuarela)"/>` + ink(band, 0.8);
    const nm = Math.max(3, Math.round(w / 2.6));
    s += ink(Array.from({ length: nm }, (_, i) => {
      const mx = x - 0.6 + i * (w + 1.2) / (nm - 1);
      return `M${f(mx - 0.6)} ${f(top)}L${f(mx - 0.3)} ${f(top + 2)}L${f(mx + 0.3)} ${f(top + 2)}L${f(mx + 0.6)} ${f(top)}`;
    }).join(''), 0.45, 0.85);
    const cr = crenels(x - 1.2, x + w + 1.2, my, 2, 2.6);
    s += wash(cr + 'Z', B.color, 0.85) + ink(cr, 0.65);
    return s;
  };

  const D = 13;                              // hondo del foso
  let s = '';

  // ——— recinto interior de Enrique IV: muros muy altos y torres cuadrangulares con garitas
  const IT = -46;
  s += wash(rect(-54, IT, 74, 30), B.color);
  s += `<path d="${rect(-54, IT + 18, 72, 12)}" fill="${B.dark}" fill-opacity=".22" filter="url(#acuarela)"/>`;
  s += courses(-54, IT, 72, 30, 3.4, 0.18) + ink(rect(-54, IT, 72, 30), 0.9);
  const icr = crenels(-54, 16, IT, 2.4, 2.6);
  s += wash(icr + 'Z', B.color, 0.8) + ink(icr, 0.7);
  // torre de esquina (izquierda) y torre intermedia
  s += torre(-62, 14, -58, -24);
  s += garita(-62.4, -69, 2.3, 7) + garita(-47.6, -69, 2.3, 7);
  s += windowSlit(-55.8, -50, 1.4, 4);
  s += torre(-24, 11, -54, -26);
  s += garita(-18.5, -64.5, 2.2, 6.5);
  s += windowSlit(-19.3, -46, 1.3, 3.8);

  // ——— torre del homenaje (ángulo NE, a la derecha): cuadrada, la más alta
  const hx = 17, hw = 25, ht = -96;
  s += torre(hx, hw, ht, -24, { step: 3 });
  // Torre Caballero en el centro, con arcos
  const cx0 = hx + hw / 2, cw = 12, ct = ht - 18;
  s += wash(rect(cx0 - cw / 2, ct, cw, 14), B.color) + brickShade(cx0 - cw / 2, ct, cw, 14, 0.4);
  s += courses(cx0 - cw / 2, ct, cw, 14, 3, 0.2) + ink(rect(cx0 - cw / 2, ct, cw, 14), 0.9);
  for (const ax of [cx0 - 3, cx0 + 3]) s += inkFill(`M${f(ax - 1.4)} ${f(ct + 11)}L${f(ax - 1.4)} ${f(ct + 5.4)}A1.4 1.4 0 0 1 ${f(ax + 1.4)} ${f(ct + 5.4)}L${f(ax + 1.4)} ${f(ct + 11)}Z`);
  const ccr = crenels(cx0 - cw / 2 - 0.4, cx0 + cw / 2 + 0.4, ct, 1.8, 2.4);
  s += wash(ccr + 'Z', B.color, 0.85) + ink(ccr, 0.6);
  // garitas en lo alto (de las ocho, las que dan a este lado)
  for (const gx of [hx - 0.4, cx0, hx + hw + 0.4]) s += garita(gx, ht - 11, 2.7, 8.5);
  // vanos y mechinales
  s += windowSlit(cx0 - 0.8, ht + 10, 1.6, 4.8) + windowSlit(cx0 - 0.8, ht + 30, 1.6, 4.8) + windowSlit(cx0 - 0.8, ht + 50, 1.6, 4.8);
  s += inkFill(`M${f(hx + 5)} ${f(ht + 18)}l0 -4a1.3 1.3 0 0 1 2.6 0l0 4Z`);
  s += ink(Array.from({ length: 14 }, () => {
    const mx = hx + 2 + R() * (hw - 4), my = ht + 4 + R() * 46;
    return `M${f(mx)} ${f(my)}l.7 0`;
  }).join(''), 0.7, 0.6);

  // ——— barrera artillera de los Reyes Católicos: baja, con talud, merlones y troneras
  const BT = -20, L = -72, Rr = 72;
  const talud = `M${f(L - 3)} 0L${f(L)} -8L${f(Rr)} -8L${f(Rr + 3)} 0Z`;
  s += wash(rect(L, BT, Rr - L, 12), B.color) + wash(talud, B.color);
  s += `<path d="${talud}" fill="${B.dark}" fill-opacity=".3" filter="url(#acuarela)"/>`;
  s += courses(L, BT, Rr - L, 20, 3.2, 0.2);
  s += ink(rect(L, BT, Rr - L, 12), 0.9) + ink(talud, 0.9);
  // merlones rectangulares (con su tronera cada uno)
  const mcr = crenels(L, Rr, BT, 4.2, 3.6);
  s += wash(mcr + 'Z', B.color, 0.85) + ink(mcr, 0.75);
  // dos líneas de troneras (de cruz y orbe, piedra)
  const tronera = (x, y) => ink(`M${f(x)} ${f(y - 1.6)}l0 2.2`, 0.55, 0.9) + inkFill(`M${f(x - 0.7)} ${f(y + 1.2)}a.7 .7 0 1 0 1.4 0a.7 .7 0 1 0 -1.4 0Z`);
  for (const [y, step, off] of [[-15, 9, 0], [-5.5, 11, 4]])
    for (let x = L + 5 + off; x < Rr - 3; x += step)
      if (Math.abs(x + 18) > 9) s += tronera(x, y);

  // cubos cilíndricos de flanqueo (esquinas, centro del lado y los dos de la puerta)
  const cubo = (cx, r, top) => {
    const x = cx - r;
    const body = `M${f(x)} ${f(top)}L${f(x - 1.4)} 0Q${f(cx)} ${f(r * 0.4)} ${f(x + 2 * r + 1.4)} 0L${f(x + 2 * r)} ${f(top)}Q${f(cx)} ${f(top + r * 0.35)} ${f(x)} ${f(top)}Z`;
    let c = wash(body, B.color);
    c += `<path d="${rect(cx + r * 0.2, top, r * 0.8, -top)}" fill="${B.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
    c += `<path d="${rect(x + r * 0.25, top, r * 0.35, -top)}" fill="${B.light}" fill-opacity=".3" filter="url(#acuarela)"/>`;
    c += courses(x + 0.6, top, 2 * r - 1.2, -top, 3.2, 0.2) + ink(body, 0.9);
    const cr = crenels(x - 0.4, x + 2 * r + 0.4, top, 3, 3.4);
    c += wash(cr + 'Z', B.color, 0.85) + ink(cr, 0.7);
    c += tronera(cx - r * 0.2, top + 6) + tronera(cx - r * 0.2, top + 15);
    return c;
  };
  for (const [cx, r, top] of [[-72, 7, -26], [-28, 6.4, -27], [-8, 6.4, -27], [32, 6.4, -24], [72, 7, -26]]) s += cubo(cx, r, top);

  // puerta entre las dos torres fuertes, con el escudo de los Reyes Católicos y la fecha de 1483
  const gx = -18, gw = 6.4, gTop = -16;
  const arco = `M${f(gx - gw / 2 - 1.6)} -8L${f(gx - gw / 2 - 1.6)} ${f(gTop)}A${f(gw / 2 + 1.6)} ${f(gw / 2 + 1.6)} 0 0 1 ${f(gx + gw / 2 + 1.6)} ${f(gTop)}L${f(gx + gw / 2 + 1.6)} -8Z`;
  s += wash(arco, PAL.stone, 0.85) + ink(arco, 0.6, 0.8);
  s += inkFill(`M${f(gx - gw / 2)} -8L${f(gx - gw / 2)} ${f(gTop)}A${f(gw / 2)} ${f(gw / 2)} 0 0 1 ${f(gx + gw / 2)} ${f(gTop)}L${f(gx + gw / 2)} -8Z`);
  const ey = gTop - gw / 2 - 6.4;
  const escudo = `M${f(gx - 2.4)} ${f(ey)}L${f(gx + 2.4)} ${f(ey)}L${f(gx + 2.4)} ${f(ey + 2.8)}Q${f(gx + 2.4)} ${f(ey + 4.8)} ${f(gx)} ${f(ey + 5.4)}Q${f(gx - 2.4)} ${f(ey + 4.8)} ${f(gx - 2.4)} ${f(ey + 2.8)}Z`;
  s += wash(escudo, PAL.stone, 0.95) + ink(escudo, 0.55) + ink(`M${f(gx)} ${f(ey)}l0 5M${f(gx - 2.4)} ${f(ey + 2.4)}l4.8 0`, 0.35, 0.7);

  // ——— el foso, profundo, excavado en el terreno natural: escarpa de tierra bajo el talud de la
  // barrera, de y = 0 (pie del talud) a y = D (fondo del foso, el suelo del dibujo)
  const esc = `M${f(L - 3)} 0L${f(Rr + 3)} 0L${f(Rr + 10)} ${D}L${f(L - 10)} ${D}Z`;
  const tierra = '#b89a6c', tierraOsc = '#7d6342';
  let fz = wash(esc, tierra, 0.9);
  fz += `<path d="${esc}" fill="${tierraOsc}" fill-opacity=".5" filter="url(#acuarela)"/>`;
  // la mitad baja, más honda, en sombra
  fz += `<path d="M${f(L - 6.5)} ${f(D / 2)}L${f(Rr + 6.5)} ${f(D / 2)}L${f(Rr + 10)} ${D}L${f(L - 10)} ${D}Z" fill="${tierraOsc}" fill-opacity=".3" filter="url(#acuarela)"/>`;
  // regueros de la tierra, siguiendo la pendiente
  let reg = '';
  for (let x = L + 2; x < Rr - 2; x += 5 + R() * 6) { const k = x / (Rr + 3); reg += `M${f(x)} ${f(1 + R() * 2)}l${f(k * 3)} ${f(4 + R() * 5)}`; }
  fz += ink(reg, 0.25, 0.45);
  // estratos del terreno excavado
  let est = '';
  for (let y = 2.6; y < D - 1; y += 2.4 + R() * 1.2) {
    const k = y / D, xa = L - 3 - 7 * k, xb = Rr + 3 + 7 * k;
    let x = xa + 1;
    while (x < xb - 2) { const l = 4 + R() * 12; est += `M${f(x)} ${f(y + j(0.3))}l${f(Math.min(l, xb - 1 - x))} ${f(j(0.3))}`; x += l + 2 + R() * 6; }
  }
  fz += ink(est, 0.3, 0.55) + ink(esc, 0.85);
  // sombra de la barrera sobre la escarpa
  fz += `<path d="M${f(L - 3)} 0L${f(Rr + 3)} 0L${f(Rr + 4)} 3Q0 4.5 ${f(L - 4)} 3Z" fill="${tierraOsc}" fill-opacity=".35" filter="url(#acuarela)"/>`;
  s = fz + s;

  // ——— dos puentes: el fijo, de ladrillo, sobre una pila que arranca del fondo del foso (visto
  // de frente), y el levadizo, el último tramo ante la puerta, tablero con sus cadenas
  const dk = -8;                            // tablero a la altura del umbral
  const pila = `M${f(gx - 5)} ${dk + 2.2}L${f(gx + 5)} ${dk + 2.2}L${f(gx + 6.4)} ${D}L${f(gx - 6.4)} ${D}Z`;
  s += wash(pila, B.color) + `<path d="${rect(gx + 1.2, dk + 2.2, 5, D - dk - 2.2)}" fill="${B.dark}" fill-opacity=".4" filter="url(#acuarela)"/>`;
  s += courses(gx - 5, dk + 2.2, 10, D - dk - 2.2, 2.8, 0.22) + ink(pila, 0.85);
  // tajamar / zarpa al pie de la pila
  s += ink(`M${f(gx - 7.4)} ${D}L${f(gx - 6.4)} ${f(D - 2)}L${f(gx + 6.4)} ${f(D - 2)}L${f(gx + 7.4)} ${D}`, 0.6, 0.8);
  // tablero del levadizo (madera) y pretiles del fijo
  const tab = rect(gx - 7.6, dk, 15.2, 2.2);
  s += wash(tab, '#9a7448', 0.95) + ink(tab, 0.75);
  s += ink(Array.from({ length: 6 }, (_, i) => `M${f(gx - 7.6 + (i + 1) * 15.2 / 7)} ${dk}l0 2.2`).join(''), 0.3, 0.6);
  s += ink(`M${f(gx - 7.2)} ${dk}l0 -3.4M${f(gx + 7.2)} ${dk}l0 -3.4`, 0.7, 0.9);
  // cadenas del levadizo, desde las ranuras sobre el arco hasta el extremo del tablero
  const cad = (x0, y0, x1, y1) => {
    let d = '', n = 9;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; d += `M${f(x0 + (x1 - x0) * t - 0.25)} ${f(y0 + (y1 - y0) * t)}l.5 0`; }
    return ink(`M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`, 0.45, 0.8) + ink(d, 0.7, 0.9);
  };
  for (const sg of [-1, 1]) {
    const rx = gx + sg * (gw / 2 + 3.2), ry = gTop - 3.4;
    s += inkFill(rect(rx - 0.35, ry - 1.6, 0.7, 2.2));
    s += cad(rx, ry, gx + sg * 7.2, dk - 3.4);
  }

  // labios del foso a los lados, el terreno natural a la altura del pie de la barrera
  let lab = '';
  for (const sg of [-1, 1]) {
    const xi = sg * (Rr + 10), xo = sg * (Rr + 18);
    const d = `M${f(xi)} ${D}L${f(xi + sg * 3)} 0L${f(xo)} -0.6L${f(xo)} ${D}Z`;
    lab += wash(d, '#b89a6c', 0.85) + `<path d="${d}" fill="#7d6342" fill-opacity=".2" filter="url(#acuarela)"/>`;
    lab += ink(`M${f(xi)} ${D}L${f(xi + sg * 3)} 0L${f(xo)} -0.6`, 0.75);
    lab += wash(`M${f(xi + sg * 3)} 0L${f(xo)} -0.6L${f(xo)} 1.6L${f(xi + sg * 3.4)} 1.6Z`, PAL.greenDark, 0.6);
  }
  const body = ground(176, PAL.greenDark) + `<g transform="translate(0 ${-D})">${lab}${s}</g>`;
  return { body: `<g transform="scale(.95)">${body}</g>`, w: 176, h: 136 };
}
