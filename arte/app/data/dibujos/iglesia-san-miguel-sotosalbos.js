// Iglesia de San Miguel Arcángel (Sotosalbos, Segovia) — dibujo propio de #ESTODOBAJADA · Arte
// Románico segoviano de los ss. XII-XIII, Monumento Nacional (1973). Nave única con cabecera
// rectangular; torre junto al muro norte de la cabecera; galería porticada añadida al sur, que
// es lo que la ha hecho famosa.
// Lo que dicen las fuentes y se dibuja:
// - Galería porticada en el lado sur, de buena sillería, con acceso al sur y otro al este; a
//   cada lado de la entrada sur, una arquería: al oeste, tres arcos (dos ligeramente apuntados y
//   uno de medio punto); al este, cuatro de medio punto; columnas pareadas con capiteles dobles.
//   Cornisa de arquillos sobre canecillos figurados y metopas (terranostrum.es; es.wikipedia;
//   turismocastillayleon.com y spain.info: puertas a levante y al sur, atrio con arcos y
//   capiteles historiados).
// - Torre maciza, de planta casi cuadrada, con arquerías en su cuerpo alto (terranostrum.es,
//   es.wikipedia, guiarepsol.com: torre maciza con arquerías ciegas).
// - Piedra dorada por los siglos y el sol (Marqués de Lozoya, citado en terranostrum.es).
// Visto en la foto real de Turismo de Castilla y León (vista desde el sur) y dibujado así: la
//   portada sur de cinco arquivoltas en un cuerpo saliente, las dos arquerías, la cornisa de
//   canecillos bajo el tejado de la galería, el muro de la nave con su cornisa y el tejado a
//   cuatro aguas detrás; a la derecha, la torre: cuerpo con dos arcos sobre columna por cara,
//   cuerpo de campanas con dos vanos adintelados por cara y tejado bajo con veleta.
// De composición: qué arcos del oeste son los apuntados, número exacto de canecillos, de
//   sillares y de arquivoltas, la puerta del este (no se ve desde el sur, no se dibuja).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, f, ground, ink, inkFill, rect, wash }) {
  const S = { color: '#e2cb9c', dark: '#b39869', light: '#f3e4c2' };  // sillería dorada
  const TEJA = '#b8644a', vano = '#3a2c22', sombraArco = '#9c8360';
  const sombra = (d, c, op) => `<path d="${d}" fill="${c}" fill-opacity="${op}" filter="url(#acuarela)"/>`;
  // hiladas de sillería con juntas alternas
  const sillares = (x, y, w, h, step = 3.4, op = 0.26) => {
    let d = '';
    for (let yy = y + step, k = 0; yy < y + h - 0.5; yy += step, k++) {
      d += `M${f(x)} ${f(yy)}l${f(w)} 0`;
      for (let xx = x + (k % 2 ? 2.6 : 5.4) + R() * 0.6; xx < x + w - 1; xx += 5.6) d += `M${f(xx)} ${f(yy)}l0 ${f(-step)}`;
    }
    return ink(d, 0.28, op);
  };
  // faldón de teja con canales verticales
  const tejado = (pts, x1, x2, yTop, yBot, step = 2.1) => {
    let d = '';
    for (let x = x1 + 1; x < x2 - 0.5; x += step) d += `M${f(x)} ${f(yBot(x) - 0.3)}L${f(x)} ${f(yTop(x) + 0.4)}`;
    return wash(pts, TEJA, 0.85) + ink(d, 0.28, 0.5) + ink(pts, 0.75, 0.9);
  };
  // cornisa sobre canecillos
  const canecillos = (x1, x2, y, paso = 2.6, h = 1.8) => {
    let d = `M${f(x1 - 0.6)} ${f(y - 0.9)}L${f(x2 + 0.6)} ${f(y - 0.9)}M${f(x1 - 0.6)} ${f(y)}L${f(x2 + 0.6)} ${f(y)}`;
    let c = '';
    for (let x = x1 + 0.8; x < x2 - 0.6; x += paso) c += `M${f(x)} ${f(y)}l0 ${f(h)}q0.55 0.5 1.1 0l0 ${f(-h)}`;
    return wash(rect(x1 - 0.6, y - 0.9, x2 - x1 + 1.2, 0.9), S.light, 0.9) + inkFill(c || 'M0 0', S.dark) + ink(d, 0.6, 0.85);
  };
  // arco sobre columnas pareadas: luz w, arranque a la altura yS; apuntado si pt
  const arcoPortico = (cx, w, yS, pt) => {
    const r = w / 2, x1 = cx - r, x2 = cx + r;
    const top = pt ? `Q${f(x1)} ${f(yS - r * 1.25)} ${f(cx)} ${f(yS - r * 1.25)}Q${f(x2)} ${f(yS - r * 1.25)} ${f(x2)} ${f(yS)}`
      : `A${f(r)} ${f(r)} 0 0 1 ${f(x2)} ${f(yS)}`;
    const hueco = `M${f(x1)} -3L${f(x1)} ${f(yS)}${top}L${f(x2)} -3Z`;
    let s = sombra(hueco, sombraArco, 0.8) + sombra(`M${f(x1)} -3L${f(x1)} ${f(yS)}${top}L${f(x2)} ${f(yS + 3)}L${f(x1 + 1)} ${f(yS + 3)}L${f(x1 + 1)} -3Z`, vano, 0.35);
    s += ink(hueco.replace(/Z$/, ''), 0.65, 0.9);
    // rosca del arco
    const R2 = r + 1.3;
    const rosca = pt ? `M${f(cx - R2)} ${f(yS)}Q${f(cx - R2)} ${f(yS - R2 * 1.22)} ${f(cx)} ${f(yS - R2 * 1.22)}Q${f(cx + R2)} ${f(yS - R2 * 1.22)} ${f(cx + R2)} ${f(yS)}`
      : `M${f(cx - R2)} ${f(yS)}A${f(R2)} ${f(R2)} 0 0 1 ${f(cx + R2)} ${f(yS)}`;
    return s + ink(rosca, 0.45, 0.7);
  };
  // columnas pareadas con capitel doble y basa
  const columnas = (x, yS, yB = -3.4) => {
    const fuste = [-1.5, -0.4, 0.4, 1.5].map((dx) => `M${f(x + dx)} ${f(yB)}L${f(x + dx)} ${f(yS + 1.6)}`).join('');
    const cap = `M${f(x - 2.1)} ${f(yS + 1.8)}L${f(x - 2.4)} ${f(yS)}L${f(x + 2.4)} ${f(yS)}L${f(x + 2.1)} ${f(yS + 1.8)}Z`;
    return wash(rect(x - 1.6, yS + 1.6, 3.2, yB - yS - 1.6), S.light, 0.95) + ink(fuste, 0.45, 0.85)
      + wash(cap, S.color, 0.95) + ink(cap, 0.55) + ink(`M${f(x - 2.4)} ${f(yS - 0.4)}l4.8 0M${f(x - 2)} ${f(yB)}l4 0`, 0.55, 0.85);
  };

  let s = ground(158);

  // ——— torre, detrás de la nave, a la derecha (cara oeste en escorzo y cara sur)
  {
    const xs = 12, xf = 25, xe = 54, top = -80, base = -46;
    s += wash(rect(xs, top, xf - xs, base - top), S.dark, 0.9) + wash(rect(xf, top, xe - xf, base - top), S.color, 0.95);
    s += sombra(rect(xs, top, xf - xs, base - top), '#8a7350', 0.35);
    s += sillares(xs, top + 2, xf - xs, base - top - 2, 3.4, 0.2) + sillares(xf, top + 2, xe - xf, base - top - 2);
    // impostas entre cuerpos
    s += ink(`M${xs - 0.6} -51L${xe + 0.6} -51M${xs - 0.6} -65.5L${xe + 0.6} -65.5`, 0.55, 0.8);
    // cuerpo de arquerías: dos arcos sobre columna por la cara sur, uno en la oeste
    const arcosTorre = (cx, w, yS, yB) => {
      const r = w / 2;
      const d = `M${f(cx - r)} ${f(yB)}L${f(cx - r)} ${f(yS)}A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(yS)}L${f(cx + r)} ${f(yB)}`;
      return sombra(d + 'Z', sombraArco, 0.55) + ink(d, 0.6, 0.9)
        + ink(`M${f(cx - r - 1.2)} ${f(yS)}A${f(r + 1.2)} ${f(r + 1.2)} 0 0 1 ${f(cx + r + 1.2)} ${f(yS)}`, 0.4, 0.6);
    };
    s += arcosTorre(33.2, 9, -58.5, -51.4) + arcosTorre(45.8, 9, -58.5, -51.4);
    s += columnas(39.5, -58.5, -51.4);
    s += arcosTorre(18.5, 6, -57.5, -51.4);
    s += inkFill('M39.5 -63a0.9 0.9 0 1 1 0.01 0Z', vano);
    // cuerpo de campanas: dos vanos adintelados por cara sur, uno en la oeste
    s += inkFill(rect(28, -77.6, 6.4, 9.6), vano) + inkFill(rect(43, -77.6, 6.4, 9.6), vano) + inkFill(rect(16.6, -77, 4, 9), vano);
    // cornisa y tejado bajo a cuatro aguas, con veleta
    s += wash(rect(xs - 0.8, top - 1.2, xe - xs + 1.6, 1.4), S.light, 0.95) + ink(rect(xs - 0.8, top - 1.2, xe - xs + 1.6, 1.4), 0.6);
    const tej = `M${xs - 1.5} ${top - 1.2}L${xs + 7} ${top - 4.6}L${xe - 8} ${top - 4.6}L${xe + 1.5} ${top - 1.2}Z`;
    s += tejado(tej, xs - 1, xe + 1, () => top - 4.6, () => top - 1.2);
    s += ink(`M37 ${top - 4.6}L37 ${top - 10}M35.6 ${top - 8.4}l2.8 0`, 0.55);
    s += ink(`M${xs} ${top}L${xs} ${base}M${xf} ${top}L${xf} ${base}M${xe} ${top}L${xe} ${base}`, 0.9);
  }

  // ——— nave: tejado a cuatro aguas y muro sur con su cornisa de canecillos
  {
    const roof = 'M-75 -44L-64 -52L46 -52L55 -44Z';
    s += tejado(roof, -75, 55, (x) => (x < -64 ? -44 - (x + 75) * (8 / 11) : x > 46 ? -52 + (x - 46) * (8 / 9) : -52), () => -44);
    s += wash(rect(-74, -44, 128, 5), S.color, 0.95) + sombra(rect(-74, -42, 128, 3), S.dark, 0.3);
    s += canecillos(-74, 54, -44, 3, 1.4);
  }

  // ——— galería porticada: muro, tejado a un agua y cornisa de canecillos
  {
    const x1 = -75, x2 = 75, yc = -35;
    // tejado de la galería (a un agua, contra el muro de la nave)
    const tg = `M${x1 - 1} ${yc}L${x1 + 1} -39.6L${x2 - 1} -39.6L${x2 + 1} ${yc}Z`;
    s += tejado(tg, x1, x2, () => -39.6, () => yc, 2.4);
    // muro de la galería, con zócalo
    s += wash(rect(x1, yc, x2 - x1, -yc), S.color, 0.95);
    s += sillares(x1, yc + 2.6, x2 - x1, -yc - 2.6);
    s += sombra(rect(x1, -3.4, x2 - x1, 3.4), S.dark, 0.35) + ink(`M${x1} -3.4L${x2} -3.4`, 0.5, 0.8);
    s += canecillos(x1, x2, yc, 2.5, 2.1);
    // metopas entre canecillos (una banda sombreada bajo la cornisa)
    s += sombra(rect(x1, yc + 2.1, x2 - x1, 1.1), S.dark, 0.25);
    s += sombra(rect(x2 - 9, yc + 2, 9, -yc - 2), '#8a7350', 0.25);
    s += ink(rect(x1, yc, x2 - x1, -yc), 0.95);

    // arquería oeste: tres arcos (dos ligeramente apuntados y uno de medio punto)
    const yS = -17.5;
    const oeste = [-52, -42.2, -32.4];
    oeste.forEach((cx, i) => { s += arcoPortico(cx, 8.2, yS, i < 2); });
    [-56.9, -47.1, -37.3, -27.5].forEach((x) => { s += columnas(x, yS); });
    // arquería este: cuatro arcos de medio punto
    const este = [17.6, 27.4, 37.2, 47];
    este.forEach((cx) => { s += arcoPortico(cx, 8.2, yS, false); });
    [12.7, 22.5, 32.3, 42.1, 51.9].forEach((x) => { s += columnas(x, yS); });

    // portada sur: cuerpo saliente con arco de medio punto de cinco arquivoltas
    {
      const cx = -6.5, px1 = -21, px2 = 8, ys = -14.5;
      s += wash(rect(px1, -30, px2 - px1, 30), S.light, 0.95) + sillares(px1, -30, px2 - px1, 30, 3.4, 0.2);
      s += sombra(rect(px2 - 2.4, -30, 2.4, 30), S.dark, 0.4);
      s += ink(rect(px1, -30, px2 - px1, 30), 0.85);
      for (let k = 5; k >= 1; k--) {
        const r = 4 + k * 1.75;
        const d = `M${f(cx - r)} ${f(ys)}A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(ys)}L${f(cx + r)} 0L${f(cx - r)} 0Z`;
        s += wash(d, k % 2 ? S.color : S.light, 0.95) + ink(`M${f(cx - r)} 0L${f(cx - r)} ${f(ys)}A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(ys)}L${f(cx + r)} 0`, k === 5 ? 0.8 : 0.45, 0.85);
      }
      // chambrana e impostas
      s += ink(`M${f(cx - 14)} ${f(ys)}A14 14 0 0 1 ${f(cx + 14)} ${f(ys)}`, 0.6, 0.8);
      s += ink(`M${f(cx - 13.4)} ${f(ys)}l7 0M${f(cx + 6.4)} ${f(ys)}l7 0`, 0.6, 0.85);
      // hueco de entrada al atrio
      s += inkFill(`M${f(cx - 4)} 0L${f(cx - 4)} ${f(ys)}A4 4 0 0 1 ${f(cx + 4)} ${f(ys)}L${f(cx + 4)} 0Z`, vano);
      // peldaños
      s += ink(`M${f(cx - 8)} -0.2l16 0M${f(cx - 6)} -1.3l12 0`, 0.5, 0.7);
    }
  }

  // ——— pino a la izquierda, como en la plaza (no tapa la galería)
  {
    const px = -82;
    let d = '';
    for (let k = 0; k < 6; k++) {
      const y = -6 - k * 6.2, w = 8.5 - k * 1.2;
      d += `M${f(px - w)} ${f(y)}Q${f(px)} ${f(y - 7)} ${f(px + w)} ${f(y)}Q${f(px)} ${f(y - 2)} ${f(px - w)} ${f(y)}Z`;
    }
    s += `<path d="M${px} 0L${px} -40" stroke="${PAL.trunk}" stroke-width="1.1"/>`;
    s += wash(d, PAL.pineDark, 0.85) + ink(d, 0.45, 0.6);
  }

  return { body: s, w: 176, h: 92 };
}
