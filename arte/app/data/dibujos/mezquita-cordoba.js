// Mezquita-catedral de Córdoba — dibujo propio de #ESTODOBAJADA · Arte
// Vista desde la calle Cardenal Herrero, por fuera del patio de los Naranjos:
// · Torre campanario, la construcción más alta de la ciudad (54 m), levantada desde 1593 con
//   proyecto de Hernán Ruiz III sobre el alminar de Abd al-Rahman III (951-952), que quedó forrado
//   de piedra dentro de ella. De abajo arriba: cuerpo bajo, ancho, con balaustrada y pináculos;
//   segundo cuerpo con dos ventanas y balcón con balaustrada; cuerpo de campanas, con una
//   serliana en cada cara (arco de medio punto entre dos vanos adintelados, con sus campanas);
//   cuerpo del reloj (Juan Sequero de Matilla, 1616-1617), más estrecho, con arco y campana; la
//   linterna de Gaspar de la Peña (1664) con su cupulino y, en lo alto, el san Rafael dorado de
//   Pedro de la Paz y Bernabé Gómez del Río.
// · Puerta del Perdón, en la base de la torre: portada mudéjar de 1377 (Enrique II) con arco
//   apuntado de herradura, alfiz de yeserías con dos escudos en las enjutas, pilares con arcos
//   lobulados ciegos a los lados y hojas de pino forradas de bronce de casi 10 m; encima, la gran
//   cornisa con friso de triglifos y el relieve del Padre Eterno de Sebastián Vidal (1650), con el
//   arco de descarga rebajado.
// · A los lados, los muros del recinto, con contrafuertes y rematados por almenas escalonadas;
//   por encima asoman los cipreses y palmeras del patio de los Naranjos.
// No confirmado y por eso simplificado o de composición: número exacto de vanos y de pináculos por
// cuerpo, forma de ventanas y escudos del segundo cuerpo, ritmo de los contrafuertes y almenas de
// este tramo del muro, y las pinturas sobre el alfiz (solo se insinúan). La proporción de los
// cuerpos sigue una foto real de la torre desde el patio (M. A. Sullivan, Bluffton University) y la
// de la portada, otra foto de la Puerta del Perdón del mismo sitio.
// Fuentes: mezquita-catedraldecordoba.es (Torre campanario y guía «Bell tower» del cabildo, M.
// Nieto Cumplido), artencordoba.com (Torre campanario: serlianas; Puerta del Perdón),
// en.wikipedia (Mosque–Cathedral of Córdoba: contrafuertes, 1664, san Rafael), material didáctico de
// la Junta de Andalucía (almenas escalonadas) y homepages.bluffton.edu (fotos).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, f, ground, ink, inkFill, rect, shade, courses, wash }) {
  const S = { color: '#e2c48c', dark: '#a8814e', light: '#f2e2bc' }; // calcarenita dorada
  const hole = '#4e3b2e';
  const bronce = '#55604a';
  const oro = '#d9a93a';

  // balaustrada con pináculos (obeliscos con bola) en las esquinas
  const balaustrada = (x1, x2, y, h = 2.6, pin = 5) => {
    let s = wash(rect(x1, y - h, x2 - x1, h), S.light, 0.6) + ink(`M${f(x1)} ${f(y - h)}L${f(x2)} ${f(y - h)}M${f(x1)} ${f(y)}L${f(x2)} ${f(y)}`, 0.6);
    let d = '';
    for (let x = x1 + 1.2; x < x2 - 0.6; x += 1.4) d += `M${f(x)} ${f(y - 0.3)}l0 ${f(-h + 0.6)}`;
    s += ink(d, 0.4, 0.75);
    for (const x of [x1, x2]) {
      const p = `M${f(x - 0.9)} ${f(y - h)}L${f(x - 0.35)} ${f(y - h - pin)}L${f(x + 0.35)} ${f(y - h - pin)}L${f(x + 0.9)} ${f(y - h)}Z`;
      s += wash(p, S.color, 0.9) + ink(p, 0.5) + ink(`M${f(x - 0.55)} ${f(y - h - pin - 0.6)}a.55 .55 0 1 0 1.1 0a.55 .55 0 1 0 -1.1 0`, 0.5);
    }
    return s;
  };
  // cornisa saliente
  const cornisa = (x1, x2, y, h = 1.6) => wash(rect(x1, y - h, x2 - x1, h), S.light, 0.95) + ink(`M${f(x1)} ${f(y)}L${f(x2)} ${f(y)}M${f(x1)} ${f(y - h)}L${f(x2)} ${f(y - h)}`, 0.65);
  // vano de medio punto (con campana si se pide)
  const arco = (cx, yb, w, h, campana = false) => {
    let s = inkFill(`M${f(cx - w / 2)} ${f(yb)}L${f(cx - w / 2)} ${f(yb - h + w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(cx + w / 2)} ${f(yb - h + w / 2)}L${f(cx + w / 2)} ${f(yb)}Z`, hole);
    if (campana) s += campanaEn(cx, yb - h * 0.32, w * 0.36);
    return s;
  };
  const campanaEn = (cx, y, r) => {
    const d = `M${f(cx - r)} ${f(y)}Q${f(cx - r * 0.8)} ${f(y - r * 1.9)} ${f(cx)} ${f(y - r * 1.9)}Q${f(cx + r * 0.8)} ${f(y - r * 1.9)} ${f(cx + r)} ${f(y)}Z`;
    return wash(d, oro, 0.85) + ink(d, 0.45);
  };
  // arco lobulado ciego (nicho)
  const lobulado = (cx, yb, w, h) => {
    const r = w / 6, ys = yb - h + w / 2;
    let d = `M${f(cx - w / 2)} ${f(yb)}L${f(cx - w / 2)} ${f(ys)}`;
    for (let i = 0; i < 3; i++) d += `a${f(r)} ${f(r)} 0 0 1 ${f(2 * r)} ${f(i === 1 ? 0 : (i === 0 ? -r * 0.9 : r * 0.9))}`;
    d += `L${f(cx + w / 2)} ${f(yb)}`;
    return wash(d + 'Z', S.dark, 0.35) + ink(d, 0.45, 0.85);
  };

  let s = ground(150);

  // ——— cipreses y palmeras del patio, detrás del muro
  const ciprés = (x, h) => {
    const d = `M${f(x)} ${f(-h)}Q${f(x + 3)} ${f(-h * 0.6)} ${f(x + 2.6)} -20Q${f(x)} -18 ${f(x - 2.6)} -20Q${f(x - 3)} ${f(-h * 0.6)} ${f(x)} ${f(-h)}Z`;
    return wash(d, PAL.pineDark, 0.85) + ink(d, 0.5, 0.7);
  };
  const palmera = (x, h) => {
    let d = `M${f(x)} -20L${f(x + 0.6)} ${f(-h)}`;
    let s2 = ink(d, 0.9, 0.85);
    let hojas = '';
    for (const [dx, dy] of [[-6, 1], [-4.5, -2.4], [-1, -3.6], [2.5, -3.2], [5.5, -1], [6, 2]]) hojas += `M${f(x + 0.6)} ${f(-h)}q${f(dx * 0.5)} ${f(dy - 2)} ${f(dx)} ${f(dy + 1.5)}`;
    s2 += `<path d="${hojas}" fill="none" stroke="${PAL.green}" stroke-width="1.6" stroke-opacity=".8" stroke-linecap="round" filter="url(#acuarela)"/>` + ink(hojas, 0.45, 0.7);
    return s2;
  };
  s += ciprés(-52, 50) + palmera(-34, 38) + ciprés(-24, 44) + palmera(40, 36) + ciprés(56, 48);

  // ——— muros del recinto con contrafuertes y almenas escalonadas
  const H = 24;
  const muro = (x1, x2) => {
    let m = wash(rect(x1, -H, x2 - x1, H), S.color) + courses(x1, -H, x2 - x1, H, 3.8, 0.2);
    m += `<path d="${rect(x1, -H * 0.3, x2 - x1, H * 0.3)}" fill="${S.dark}" fill-opacity=".18" filter="url(#acuarela)"/>`;
    m += ink(rect(x1, -H, x2 - x1, H), 0.9);
    // almenas escalonadas de tipo sirio
    let d = '';
    const cw = 4.4, n = Math.round((x2 - x1) / 5.4), step = (x2 - x1) / n;
    for (let i = 0; i < n; i++) {
      const a = x1 + i * step + (step - cw) / 2;
      d += `M${f(a)} ${-H}l0 -1.6l.9 0l0 -1.4l.9 0l0 -1.5l.8 0l0 1.5l.9 0l0 1.4l.9 0l0 1.6`;
    }
    m += wash(d + 'Z', S.color, 0.9) + ink(d, 0.7);
    return m;
  };
  s += muro(-75, -17) + muro(17, 75);
  // contrafuertes: prismas que sobresalen, más altos que el muro, con su propia almena
  for (const x of [-66, -48, -30, 30, 48, 66]) {
    const w = 5.6, top = -H - 2;
    s += wash(rect(x - w / 2, top, w, -top), S.color, 0.95) + shade(x - w / 2, top, w, -top, 0.4, S.dark, 0.35);
    s += ink(rect(x - w / 2, top, w, -top), 0.85);
    const a = x - 2.2;
    const d = `M${f(a)} ${top}l0 -1.6l.9 0l0 -1.4l.9 0l0 -1.5l.8 0l0 1.5l.9 0l0 1.4l.9 0l0 1.6`;
    s += wash(d + 'Z', S.color, 0.9) + ink(d, 0.7);
  }

  // ——— torre campanario
  const T = { w0: 34, y1: -58, w1: 30, y2: -79, w2: 28, y3: -103, w3: 19, y4: -120, w4: 11, y5: -132 };
  {
    // cuerpo bajo (con la Puerta del Perdón delante)
    const x = -T.w0 / 2;
    s += wash(rect(x, T.y1, T.w0, -T.y1), S.color) + shade(x, T.y1, T.w0, -T.y1, 0.3, S.dark, 0.35);
    s += courses(x, T.y1, T.w0, -T.y1, 4.2, 0.18) + ink(rect(x, T.y1, T.w0, -T.y1));
    s += ink(`M${x + 2.2} -46L${x + 2.2} ${T.y1 + 2}M${-x - 2.2} -46L${-x - 2.2} ${T.y1 + 2}`, 0.5, 0.75); // pilastras
    s += arco(0, -48.5, 4.2, 7) ; // vano sobre la portada
    s += cornisa(x - 1, -x + 1, T.y1) + balaustrada(x - 0.4, -x + 0.4, T.y1 - 1.6, 2.6, 5.5);
  }
  {
    // segundo cuerpo: dos ventanas, relieve central y balcón
    const x = -T.w1 / 2, hgt = T.y1 - 4.2 - T.y2;
    const yb = T.y1 - 4.2;
    s += wash(rect(x, T.y2, T.w1, hgt), S.color) + shade(x, T.y2, T.w1, hgt, 0.3, S.dark, 0.35);
    s += courses(x, T.y2, T.w1, hgt, 3.8, 0.15) + ink(rect(x, T.y2, T.w1, hgt));
    s += ink(`M${x + 1.8} ${yb}L${x + 1.8} ${T.y2 + 1}M${-x - 1.8} ${yb}L${-x - 1.8} ${T.y2 + 1}`, 0.5, 0.75);
    for (const cx of [-7.5, 7.5]) {
      s += inkFill(rect(cx - 1.7, yb - 10, 3.4, 4.4), hole);
      s += ink(`M${f(cx - 2.4)} ${yb - 10.6}l4.8 0`, 0.55, 0.85);
    }
    // escudo / relieve en el centro
    s += ink(`M-2 ${yb - 11}l4 0l0 3.6q-2 2.6 -4 0Z`, 0.5, 0.85) + wash(`M-2 ${yb - 11}l4 0l0 3.6q-2 2.6 -4 0Z`, S.dark, 0.3);
    s += cornisa(x - 1, -x + 1, T.y2) + balaustrada(x - 0.4, -x + 0.4, T.y2 - 1.6, 2.6, 5);
  }
  {
    // cuerpo de campanas: serliana (arco central entre dos vanos adintelados), con campanas
    const x = -T.w2 / 2, yb = T.y2 - 4.2, hgt = yb - T.y3;
    s += wash(rect(x, T.y3, T.w2, hgt), S.color) + shade(x, T.y3, T.w2, hgt, 0.3, S.dark, 0.35);
    s += courses(x, T.y3, T.w2, hgt, 3.8, 0.13) + ink(rect(x, T.y3, T.w2, hgt));
    s += ink(`M${x + 1.6} ${yb}L${x + 1.6} ${T.y3 + 1}M${-x - 1.6} ${yb}L${-x - 1.6} ${T.y3 + 1}`, 0.5, 0.75);
    s += arco(0, yb - 1.5, 6.4, 15, true);
    for (const cx of [-7.6, 7.6]) {
      s += inkFill(rect(cx - 2, yb - 12, 4, 10.5), hole) + campanaEn(cx, yb - 4.6, 1.5);
      s += ink(`M${f(cx - 2.6)} ${yb - 12}l5.2 0`, 0.6, 0.85); // dintel / entablamento de la serliana
    }
    s += cornisa(x - 1, -x + 1, T.y3) + balaustrada(x - 0.4, -x + 0.4, T.y3 - 1.6, 2.4, 5.5);
  }
  {
    // cuerpo del reloj: más estrecho, arco con campana, aletones y pináculos
    const x = -T.w3 / 2, yb = T.y3 - 4, hgt = yb - T.y4;
    s += wash(rect(x, T.y4, T.w3, hgt), S.color) + shade(x, T.y4, T.w3, hgt, 0.3, S.dark, 0.35);
    s += ink(rect(x, T.y4, T.w3, hgt));
    s += ink(`M${x} ${yb}q-3 -1 -3.4 -4M${-x} ${yb}q3 -1 3.4 -4`, 0.55, 0.85);
    s += arco(0, yb - 1.4, 5.6, 11.5, true);
    for (const px of [x + 1.6, -x - 1.6]) s += ink(`M${f(px)} ${yb}L${f(px)} ${T.y4 + 1}`, 0.5, 0.75);
    s += cornisa(x - 0.8, -x + 0.8, T.y4, 1.4) + balaustrada(x - 0.2, -x + 0.2, T.y4 - 1.4, 2.2, 4.5);
  }
  {
    // linterna con cupulino y san Rafael
    const x = -T.w4 / 2, yb = T.y4 - 3.6, hgt = yb - T.y5;
    s += wash(rect(x, T.y5, T.w4, hgt), S.color) + shade(x, T.y5, T.w4, hgt, 0.3, S.dark, 0.35) + ink(rect(x, T.y5, T.w4, hgt), 0.85);
    s += arco(-2.4, yb - 1, 2.2, 6) + arco(2.4, yb - 1, 2.2, 6);
    s += cornisa(x - 0.7, -x + 0.7, T.y5, 1.2);
    const cb = T.y5 - 1.2, cw = T.w4 + 1;
    const cup = `M${f(-cw / 2)} ${f(cb)}Q${f(-cw / 2)} ${f(cb - 6)} 0 ${f(cb - 6.4)}Q${f(cw / 2)} ${f(cb - 6)} ${f(cw / 2)} ${f(cb)}Z`;
    s += wash(cup, S.color, 0.9) + wash(`M${f(cw * 0.15)} ${f(cb)}Q${f(cw * 0.15)} ${f(cb - 5.6)} 0 ${f(cb - 6.4)}Q${f(cw / 2)} ${f(cb - 6)} ${f(cw / 2)} ${f(cb)}Z`, S.dark, 0.4);
    s += ink(cup, 0.8) + ink(`M${f(-cw * 0.18)} ${f(cb)}Q${f(-cw * 0.15)} ${f(cb - 5.2)} 0 ${f(cb - 6.4)}M${f(cw * 0.18)} ${f(cb)}Q${f(cw * 0.15)} ${f(cb - 5.2)} 0 ${f(cb - 6.4)}`, 0.42, 0.8);
    // peana y arcángel dorado: túnica, cabeza, alas y bordón
    const by = cb - 6.4;
    s += wash(rect(-1, by - 1.4, 2, 1.4), S.light, 0.9) + ink(rect(-1, by - 1.4, 2, 1.4), 0.5);
    const py = by - 1.4;
    const cuerpo = `M-1.1 ${f(py)}L-0.5 ${f(py - 4.6)}L0.5 ${f(py - 4.6)}L1.1 ${f(py)}Z`;
    s += wash(cuerpo, oro, 0.95) + ink(cuerpo, 0.5);
    s += wash(`M-.55 ${f(py - 5.2)}a.55 .55 0 1 0 1.1 0a.55 .55 0 1 0 -1.1 0`, oro, 0.95) + ink(`M-.55 ${f(py - 5.2)}a.55 .55 0 1 0 1.1 0a.55 .55 0 1 0 -1.1 0`, 0.5);
    const alas = `M-0.4 ${f(py - 4.2)}Q-3 ${f(py - 7.4)} -3.4 ${f(py - 4.4)}Q-2 ${f(py - 3.8)} -0.5 ${f(py - 3.2)}M0.4 ${f(py - 4.2)}Q3 ${f(py - 7.4)} 3.4 ${f(py - 4.4)}Q2 ${f(py - 3.8)} 0.5 ${f(py - 3.2)}`;
    s += wash(alas + 'Z', oro, 0.8) + ink(alas, 0.5);
    s += ink(`M1.4 ${f(py + 0.2)}L1.9 ${f(py - 6.6)}`, 0.5);
  }

  // ——— Puerta del Perdón, en la base de la torre
  {
    const x1 = -15, x2 = 15, top = -44;
    // portada con su cornisa, friso de triglifos y el Padre Eterno
    s += wash(rect(x1, top, x2 - x1, -top), S.light, 0.6) + ink(rect(x1, top, x2 - x1, -top), 0.9);
    s += wash(rect(x1 - 1.6, top - 2.4, x2 - x1 + 3.2, 2.4), S.light, 0.95);
    s += ink(`M${x1 - 1.6} ${top}l${x2 - x1 + 3.2} 0M${x1 - 1.6} ${top - 2.4}l${x2 - x1 + 3.2} 0`, 0.75);
    let tri = '';
    for (let x = x1 + 1.5; x < x2 - 1; x += 3) if (Math.abs(x) > 3) tri += `M${f(x)} ${top + 0.6}l0 2.6M${f(x + 0.6)} ${top + 0.6}l0 2.6`;
    s += ink(tri, 0.4, 0.8) + ink(`M${x1} ${top + 3.8}l${x2 - x1} 0`, 0.5, 0.8);
    s += wash(`M-2.4 ${top + 3.6}Q0 ${top - 1} 2.4 ${top + 3.6}Z`, S.dark, 0.4) + ink(`M-2.4 ${top + 3.6}Q0 ${top - 1} 2.4 ${top + 3.6}Z`, 0.5, 0.85);
    s += ink(`M-.5 ${top + 1.4}a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0`, 0.4, 0.85);
    // pinturas sobre el alfiz (solo insinuadas) bajo el arco de descarga rebajado
    for (const cx of [-6, 0, 6]) s += wash(rect(cx - 2.4, top + 5, 4.8, 3.6), '#c48f6a', 0.45) + ink(rect(cx - 2.4, top + 5, 4.8, 3.6), 0.35, 0.7);
    s += ink(`M${x1 + 2.5} -8L${x1 + 2.5} ${top + 10.5}Q0 ${top + 6.5} ${x2 - 2.5} ${top + 10.5}L${x2 - 2.5} -8`, 0.55, 0.8);
    // alfiz con yeserías y dos escudos en las enjutas
    const ax = 9.4, ay = -32;
    s += wash(rect(-ax, ay, 2 * ax, -ay), S.dark, 0.25);
    s += ink(rect(-ax, ay, 2 * ax, -ay), 0.75) + ink(rect(-ax + 1.2, ay + 1.2, 2 * ax - 2.4, -ay - 1.2), 0.4, 0.7);
    let rombos = '';
    for (let y = ay + 2.4; y < -4; y += 2.4) rombos += `M${-ax + 0.6} ${f(y)}l.6 -.6l.6 .6l-.6 .6ZM${ax - 1.8} ${f(y)}l.6 -.6l.6 .6l-.6 .6Z`;
    s += ink(rombos, 0.3, 0.7);
    for (const ex of [-6.2, 6.2]) s += wash(`M${ex - 1.4} ${ay + 2.6}l2.8 0l0 2.4q-1.4 2 -2.8 0Z`, S.color, 0.9) + ink(`M${ex - 1.4} ${ay + 2.6}l2.8 0l0 2.4q-1.4 2 -2.8 0Z`, 0.5);
    // arco apuntado de herradura con su rosca, y las hojas de bronce
    const w = 11, ys = -19; // arranque
    const arc = (k) => `M${f(-w / 2 + k)} 0L${f(-w / 2 + k)} ${ys}C${f(-w / 2 - 2.8 + k)} ${f(ys - 3)} ${f(-w / 2 - 0.6 + k)} ${f(ys - 10)} 0 ${f(-30 + k)}C${f(w / 2 + 0.6 - k)} ${f(ys - 10)} ${f(w / 2 + 2.8 - k)} ${f(ys - 3)} ${f(w / 2 - k)} ${ys}L${f(w / 2 - k)} 0`;
    s += wash(arc(-1.2) + 'Z', S.light, 0.9) + ink(arc(-1.2), 0.7);
    s += inkFill(arc(0) + 'Z', bronce) + ink(`M0 0L0 -27.6`, 0.5, 0.8);
    let clavos = '';
    for (let y = -3; y > -24; y -= 3) clavos += `M-3.6 ${y}l2.4 0M1.2 ${y}l2.4 0`;
    s += ink(clavos, 0.3, 0.6);
    // pilares laterales con arcos lobulados ciegos
    for (const cx of [-12.3, 12.3]) {
      s += lobulado(cx, -21, 3.6, 8) + lobulado(cx, -8, 3.6, 8);
      s += ink(`M${f(cx - 2.2)} 0L${f(cx - 2.2)} ${top + 6}M${f(cx + 2.2)} 0L${f(cx + 2.2)} ${top + 6}`, 0.4, 0.6);
    }
  }
  return { body: s, w: 150, h: 142 };
}
