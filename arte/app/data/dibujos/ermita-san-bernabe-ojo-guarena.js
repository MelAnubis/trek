// Ermita de San Tirso y San Bernabé (Ojo Guareña, Merindad de Sotoscueva) — dibujo propio de
// #ESTODOBAJADA · Arte
// Ermita semirrupestre a la entrada del complejo kárstico de Ojo Guareña: la nave es una cueva y
// por fuera solo asoman los muros de sillería que la cierran, cobijados bajo un gran abrigo de
// roca caliza. Bóveda de cañón románica; muy reformada en los ss. XVII-XIX; pinturas murales
// populares (1705-1877) dentro. Monumento Histórico-Artístico (1970).
// Lo que dicen las fuentes y se dibuja:
// - Cerramiento de sillería que por fuera parece una sucesión de pequeñas fachadas, precedidas de
//   una escalinata y fundidas con las oquedades de la roca, al abrigo de un alto risco; espadaña
//   con campanas y una cruz; un pequeño púlpito de piedra preside la explanada (domuspucelae.
//   blogspot.com, 2016; acampamos.com; spain.info: nave única con sillar al exterior; Junta de
//   Castilla y León, Guía de lugares arqueológicos: ermita semirrupestre junto a una de las
//   entradas de la cueva).
// Visto en las fotos de domuspucelae (2016) y dibujado así, de izquierda a derecha: el púlpito
//   sobre una columna; un pórtico de sillería con un gran arco de medio punto cerrado por un
//   portón de madera y tejado de teja a dos aguas con bolas en las esquinas; el cuerpo de la
//   espadaña, de dos troneras de medio punto con sus campanas, bolas a los lados y remate con
//   cruz, con una puerta adintelada y un ventanuco debajo; un cuerpo bajo de mampostería con
//   tejado de teja a un agua; y, metida en la boca de la cueva, la fachada de sillería con puerta
//   de medio punto, cornisa, tronera con campana y óculo. Delante, la escalinata.
// De composición: proporciones, número de peldaños y de sillares, perfil de la peña.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, f, j, ground, ink, inkFill, rect, wash }) {
  const ROCK = { color: '#c9c4b6', dark: '#8f8a7d', light: '#e6e2d6' };  // caliza gris del risco
  const S = { color: '#ddc8a0', dark: '#a99068' };                     // sillería arenisca
  const M = { color: '#cdb994', dark: '#97825e' };                     // mampostería
  const TEJA = '#b8644a', MAD = '#7a4a2c', vano = '#3a2c22';
  const sombra = (d, c, op) => `<path d="${d}" fill="${c}" fill-opacity="${op}" filter="url(#acuarela)"/>`;
  // hiladas de sillería con juntas alternas
  const sillares = (x, y, w, h, step = 3.6, op = 0.3) => {
    let d = '';
    for (let yy = y + step, k = 0; yy < y + h - 0.5; yy += step, k++) {
      d += `M${f(x)} ${f(yy)}l${f(w)} 0`;
      for (let xx = x + (k % 2 ? 3 : 6); xx < x + w - 1; xx += 6) d += `M${f(xx)} ${f(yy)}l0 ${f(-step)}`;
    }
    return ink(d, 0.3, op);
  };
  const mamposteria = (x, y, w, h, op = 0.3) => {
    let d = '';
    const n = Math.round((w * h) / 16);
    for (let i = 0; i < n; i++) {
      const cx = x + 1.5 + R() * (w - 3), cy = y + 1.5 + R() * (h - 3), a = 1.1 + R() * 1.3, b = 0.5 + R() * 0.5;
      d += `M${f(cx - a)} ${f(cy)}Q${f(cx)} ${f(cy - b * 1.6)} ${f(cx + a)} ${f(cy)}Q${f(cx)} ${f(cy + b * 1.6)} ${f(cx - a)} ${f(cy)}`;
    }
    return ink(d, 0.3, op);
  };
  // tejado de teja: faldón con canales
  const tejas = (pts, x1, x2, yTop, yBot, step = 2.2) => {
    let d = '';
    for (let x = x1 + 1; x < x2 - 0.5; x += step) d += `M${f(x)} ${f(yBot(x) - 0.3)}L${f(x)} ${f(yTop(x) + 0.4)}`;
    return wash(pts, TEJA, 0.85) + ink(d, 0.3, 0.55) + ink(pts, 0.75, 0.9);
  };
  const bola = (x, y, r = 1.5) => inkFill(`M${f(x - 0.6)} ${f(y)}l0 -1.2l1.2 0l0 1.2ZM${f(x - r)} ${f(y - 1.2 - r)}a${r} ${r} 0 1 1 ${f(2 * r)} 0a${r} ${r} 0 1 1 ${f(-2 * r)} 0Z`, S.color);
  const campana = (cx, y) => inkFill(`M${f(cx - 1.7)} ${f(y)}Q${f(cx - 1.4)} ${f(y - 3.4)} ${f(cx)} ${f(y - 3.6)}Q${f(cx + 1.4)} ${f(y - 3.4)} ${f(cx + 1.7)} ${f(y)}Z`, '#8a6a3a');
  const tronera = (cx, base, w, h) => {
    const r = w / 2;
    return inkFill(`M${f(cx - r)} ${f(base)}L${f(cx - r)} ${f(base - h + r)}A${r} ${r} 0 0 1 ${f(cx + r)} ${f(base - h + r)}L${f(cx + r)} ${f(base)}Z`, vano) + campana(cx, base - 1.2);
  };

  let s = '';

  // ——— el risco: gran abrigo de caliza que vuela sobre la ermita
  {
    const peña = 'M-86 2L-84 -18Q-88 -30 -82 -38L-84 -50Q-80 -60 -72 -64L-70 -74Q-62 -84 -48 -86L-40 -92Q-24 -95 -14 -93L-4 -97Q14 -99 28 -96L36 -98Q52 -97 60 -92L68 -86Q78 -82 80 -72L78 -62Q86 -56 84 -44L88 -30Q86 -14 88 2Z';
    s += wash(peña, ROCK.color, 0.85);
    // la boca del abrigo, en sombra: bajo el vuelo de la peña
    const boca = 'M-74 2L-72 -36Q-70 -60 -56 -70Q-30 -78 -2 -76Q22 -75 30 -66Q34 -58 34 -44L36 2Z';
    s += sombra(boca, ROCK.dark, 0.55);
    s += sombra('M-70 -40Q-62 -66 -40 -72Q-10 -76 22 -72Q30 -70 32 -62Q10 -68 -20 -67Q-50 -64 -70 -40Z', '#4d4a42', 0.35);
    // luz en el labio del vuelo y en el espolón de la derecha
    s += sombra('M-60 -80Q-30 -90 10 -88Q40 -87 60 -80Q36 -82 8 -82Q-30 -82 -60 -80Z', ROCK.light, 0.7);
    // estratos y grietas de la caliza
    s += ink('M-74 -70Q-40 -84 0 -86T66 -82M-66 -84Q-30 -94 10 -94T58 -90M-80 -48q3 -10 8 -16M60 -70q12 2 20 10M48 -40q8 -6 16 -2t14 -10M56 -20q6 4 12 0t12 4M-80 -14q2 -8 6 -10', 0.45, 0.5);
    s += ink('M-70 -70q-4 -6 -10 -2M74 -52l-4 9 3 7M66 -10l3 -7-2 -6', 0.35, 0.5);
    s += ink(peña, 0.95);
    s += ink(boca, 0.7, 0.75);
  }

  // ——— explanada y escalinata
  s += ground(176);
  {
    let d = '';
    for (let k = 0; k < 4; k++) {
      const y = -k * 1.7, x1 = -27 + k * 1.2, x2 = 30 - k * 0.8;
      d += `M${f(x1)} ${f(y)}L${f(x1)} ${f(y - 1.7)}L${f(x2)} ${f(y - 1.7)}`;
    }
    s += wash('M-27 0L-27 -1.7L-25.8 -1.7L-25.8 -3.4L-24.6 -3.4L-24.6 -5.1L-23.4 -5.1L-23.4 -6.8L27.6 -6.8L30 0Z', S.color, 0.6);
    s += ink(d, 0.5, 0.75);
  }
  const P = -6.8; // plataforma sobre la escalinata

  // ——— cuerpo bajo de mampostería, tejado de teja a un agua
  {
    const x1 = 2, x2 = 24, ht = -28, hb = -22;
    s += wash(`M${x1} ${P}L${x1} ${ht}L${x2} ${hb}L${x2} ${P}Z`, M.color, 0.92);
    s += sombra(rect(x1, ht, x2 - x1, P - ht), M.dark, 0.25);
    s += mamposteria(x1, hb, x2 - x1, P - hb);
    s += ink(`M${x1} ${P}L${x1} ${ht}M${x2} ${hb}L${x2} ${P}`, 0.85);
    s += inkFill(rect(12, -19, 2.4, 4), vano);
    s += tejas(`M${x1 - 1} ${ht + 0.6}L${x1 - 1} ${ht - 2.2}L${x2 + 1.5} ${hb - 2}L${x2 + 1.5} ${hb + 0.4}Z`, x1, x2 + 1.5,
      (x) => ht - 2.2 + (x - x1 + 1) * (hb - ht + 0.2) / (x2 - x1 + 2.5), (x) => ht + 0.6 + (x - x1 + 1) * (hb - ht - 0.2) / (x2 - x1 + 2.5));
  }

  // ——— cuerpo de la espadaña
  {
    const x1 = -18, x2 = 2, top = -42;
    s += wash(rect(x1, top, x2 - x1, P - top), S.color, 0.95);
    s += sombra(rect(x2 - 6, top, 6, P - top), S.dark, 0.35);
    s += sillares(x1, top, x2 - x1, P - top);
    s += ink(rect(x1, top, x2 - x1, P - top), 0.9);
    s += inkFill(rect(-12, -22, 5, P + 22), MAD);
    s += ink('M-12.6 -22.4l6.2 0', 0.6);
    s += inkFill(rect(-3.6, -30, 2, 3.4), vano);
    // la espadaña: cornisa, dos troneras con campana, bolas y remate con cruz
    const ex1 = -16, ex2 = 0, et = -58;
    s += ink(`M${x1 - 1} ${top}l${x2 - x1 + 2} 0M${x1 - 0.6} ${top - 1.2}l${x2 - x1 + 1.2} 0`, 0.7);
    s += wash(rect(ex1, et, ex2 - ex1, top - 1.2 - et), S.color, 0.95);
    s += sombra(rect(ex2 - 4, et, 4, top - 1.2 - et), S.dark, 0.35);
    s += sillares(ex1, et, ex2 - ex1, top - 1.2 - et, 3.6, 0.25);
    s += ink(rect(ex1, et, ex2 - ex1, top - 1.2 - et), 0.9);
    s += tronera(-11.6, top - 3.4, 4.6, 11) + tronera(-4.4, top - 3.4, 4.6, 11);
    s += ink(`M${ex1 - 0.8} ${et}l${ex2 - ex1 + 1.6} 0`, 0.7);
    const rem = `M${ex1 + 2} ${et}L${ex1 + 2} ${et - 3}Q-8 ${et - 9} ${ex2 - 2} ${et - 3}L${ex2 - 2} ${et}Z`;
    s += wash(rem, S.color, 0.95) + ink(rem, 0.8);
    s += ink(`M-8 ${et - 6.4}l0 -6M-10.2 ${et - 10.6}l4.4 0`, 0.9);
    s += bola(ex1 + 0.6, et) + bola(ex2 - 0.6, et);
    s += bola(x1 + 0.8, top - 1.2, 1.2);
  }

  // ——— pórtico: gran arco de medio punto con portón de madera, tejado a dos aguas
  {
    const x1 = -54, x2 = -18, eave = -40, cx = (x1 + x2) / 2, r = 11.5, spr = -24;
    s += wash(rect(x1, eave, x2 - x1, P - eave), S.color, 0.95);
    s += sombra(rect(x1, eave, 6, P - eave), '#fff6e0', 0.35);
    s += sillares(x1, eave, x2 - x1, P - eave, 3.6, 0.22);
    // pilastras de las esquinas
    for (const px of [x1, x2 - 4.6]) s += ink(rect(px, eave, 4.6, P - eave), 0.55, 0.75) + ink(`M${px - 0.6} ${spr}l5.8 0`, 0.6);
    // portón de madera bajo el arco, sobre un zócalo de sillares
    const hueco = `M${cx - r} -14L${cx - r} ${spr}A${r} ${r} 0 0 1 ${cx + r} ${spr}L${cx + r} -14Z`;
    s += inkFill(hueco, MAD);
    let tablas = '';
    for (let x = cx - r + 2.4; x < cx + r - 1; x += 2.4) tablas += `M${f(x)} -14.4L${f(x)} ${f(spr - Math.sqrt(Math.max(0, r * r - (x - cx) ** 2)) + 0.6)}`;
    s += ink(tablas, 0.3, 0.55) + ink(`M${cx - r} -17.5l${2 * r} 0`, 0.35, 0.6);
    s += ink(`M${cx - r - 1} -14l${2 * r + 2} 0`, 0.7);
    // rosca de dovelas
    const ro = r + 2.6;
    let dv = '';
    for (let i = 1; i < 11; i++) {
      const a = Math.PI * i / 11;
      dv += `M${f(cx - Math.cos(a) * r)} ${f(spr - Math.sin(a) * r)}L${f(cx - Math.cos(a) * ro)} ${f(spr - Math.sin(a) * ro)}`;
    }
    s += ink(`M${cx - ro} ${spr}A${ro} ${ro} 0 0 1 ${cx + ro} ${spr}`, 0.6, 0.85) + ink(dv, 0.3, 0.6);
    s += ink(rect(x1, eave, x2 - x1, P - eave), 0.95);
    // cornisa y tejado de teja a dos aguas
    s += ink(`M${x1 - 1.2} ${eave}l${x2 - x1 + 2.4} 0`, 0.8);
    const peak = eave - 8;
    s += tejas(`M${x1 - 2} ${eave}L${cx} ${peak}L${x2 + 2} ${eave}Z`, x1 - 2, x2 + 2,
      (x) => peak + Math.abs(x - cx) * (eave - peak) / (cx - x1 + 2), () => eave);
    s += bola(x1 + 0.4, eave - 0.6) + bola(x2 - 0.4, eave - 0.6);
  }

  // ——— fachada metida en la boca de la cueva (a la derecha)
  {
    const x1 = 30, x2 = 58, top = -50;
    const boca = `M${x1 - 3} 0L${x1 - 3} -36Q${x1} ${top - 6} 44 ${top - 7}Q${x2 + 4} ${top - 5} ${x2 + 3} -34L${x2 + 3} 0Z`;
    s += sombra(boca, '#3f3b33', 0.45);
    const fach = `M${x1} 0L${x1} -36Q${x1 + 2} ${top} 44 ${top - 1}Q${x2} ${top} ${x2} -34L${x2} 0Z`;
    s += wash(fach, S.color, 0.95);
    s += sombra(rect(x1, top, 6, 50), ROCK.dark, 0.3);
    s += sillares(x1, top + 3, x2 - x1, -top - 3, 3.6, 0.22);
    s += ink(fach, 0.9);
    // arco de descarga que sigue la boca de la cueva
    s += ink(`M${x1 + 2} -36Q${x1 + 4} ${top + 2.4} 44 ${top + 1.6}Q${x2 - 2.4} ${top + 2.4} ${x2 - 2.4} -34`, 0.5, 0.7);
    // cornisa
    s += ink(`M${x1 - 0.6} -27l${x2 - x1 + 1.2} 0M${x1} -25.8l${x2 - x1} 0`, 0.7);
    // puerta de medio punto, de madera, con su rosca
    const dc = 49, dr = 4.6;
    s += inkFill(`M${dc - dr} 0L${dc - dr} -12A${dr} ${dr} 0 0 1 ${dc + dr} -12L${dc + dr} 0Z`, MAD);
    s += ink(`M${dc - dr - 2} 0L${dc - dr - 2} -12A${dr + 2} ${dr + 2} 0 0 1 ${dc + dr + 2} -12L${dc + dr + 2} 0`, 0.5, 0.75);
    s += ink(`M${dc} -0.4L${dc} -16`, 0.35, 0.6);
    // tronera con campana y óculo en el cuerpo alto
    s += tronera(48, -30, 4.4, 10);
    s += inkFill(`M54.4 -34a1.6 1.6 0 1 1 0.01 0Z`, vano);
    // escalones hasta la puerta
    s += ink(`M${dc - 9} 0L${dc - 9} -1.6L${dc + 8} -1.6`, 0.5, 0.75);
  }

  // ——— la roca abraza la fachada: borde de la boca de la cueva y peña volada a su derecha
  {
    const borde = 'M56.5 0Q58 -10 56.5 -22Q59 -34 57 -44Q58 -54 50 -58Q42 -60 34 -56Q27 -50 27 -40';
    const der = borde.replace('M56.5 0', 'M86 2L56.5 0') + 'Q25 -48 22 -58Q40 -70 66 -66Q80 -60 86 -40Z';
    s += wash(der, ROCK.color, 0.95) + sombra('M56.5 0Q58 -10 56.5 -22Q59 -34 57 -44Q62 -40 64 -26Q66 -12 64 0Z', ROCK.dark, 0.35);
    s += ink(borde, 0.85, 0.9);
    s += ink('M62 -40q3 6 2 12M68 -20q-2 6 0 12M60 -52q5 -2 8 -6M36 -60q8 -4 16 -2M74 -48q4 4 6 10', 0.35, 0.55);
  }

  // ——— púlpito de piedra sobre una columna, delante del pórtico
  {
    const px = -64;
    s += wash(rect(px - 1.2, -11, 2.4, 11), S.color, 0.95) + ink(rect(px - 1.2, -11, 2.4, 11), 0.7);
    const copa = `M${px - 4} -16L${px + 4} -16L${px + 3} -11L${px - 3} -11Z`;
    s += wash(copa, S.color, 0.95) + ink(copa, 0.8) + ink(`M${px - 4.6} -16l9.2 0`, 0.7);
  }

  // ——— matorral y encinas sobre el risco
  {
    let d = '';
    for (const [x, y] of [[-66, -78], [-60, -82], [-44, -88], [-36, -93], [-30, -94], [-8, -97], [22, -97], [32, -97], [40, -98], [62, -89], [66, -86], [74, -78]]) {
      const r = 1.6 + R() * 2.2;
      const c = `M${f(x - r)} ${f(y)}a${f(r)} ${f(r * 0.8)} 0 1 1 ${f(2 * r)} 0Z`;
      s += wash(c, PAL.greenDark, 0.75);
      d += c;
    }
    s += ink(d, 0.45, 0.6);
    s += wash('M-82 -20q2 -6 5 -4q1 -5 4 -2l0 26l-9 0Z', PAL.green, 0.55);
  }

  return { body: s, w: 176, h: 100 };
}
