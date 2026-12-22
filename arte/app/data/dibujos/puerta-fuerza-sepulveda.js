// Puerta de la Fuerza (Sepúlveda) — dibujo propio de #ESTODOBAJADA · Arte
// Una de las siete puertas de la muralla urbana de Sepúlveda (ss. XI-XII), a las afueras de la
// villa, junto a la iglesia de Santiago y al borde de las hoces del Duratón; de ella baja la
// antigua calzada hacia el puente de Picazos. Lienzos y puertas, monumento desde 1951.
// Lo que dicen las fuentes y se dibuja:
// - Puerta románica sobre basamentos árabes: arco central de medio punto flanqueado por cubos de
//   planta rectangular (castillosnet.org / monumentalnet.org SG-CAS-017-FUE, Los Pueblos Más
//   Bonitos de España, iglesiaslocales.com). En la muralla de Sepúlveda las puertas se reducen a
//   un arco entre dos cubos, sin rastrillo, y los cubos son poco salientes (es.wikipedia, Muralla
//   de Sepúlveda).
// - Hoy en ruinas, sin almenas: coronación rota y con hierba (castillosnet; fotos de castillosnet,
//   J. A. García Cuevas, 2009, y de iglesiaslocales.com).
// Visto en esas dos fotos y dibujado así: cuerpo de mampostería con esquinas de sillería; el arco,
//   con jambas y dovelas de sillar, deja ver el paso abovedado; a la izquierda, un murete bajo de
//   mampostería; a la derecha, el cubo y un lienzo arruinado que baja hasta un machón de sillería.
// De composición: proporciones exactas, número de dovelas y piedras; el cubo de la izquierda se
//   entiende como el macizo con esquina de sillar a ese lado del arco.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, f, j, ground, ink, inkFill, rect, wash }) {
  const M = { color: '#d2bb8f', dark: '#957d57', light: '#f0e2c2' };   // mampostería caliza
  const S = { color: '#dcc49a', dark: '#a48a60' };                     // sillería (esquinas, arco)
  const G = { color: '#9aa864', dark: '#6b7a43' };                     // hierba de la coronación

  // piedras irregulares de mampostería
  const mamposteria = (x, y, w, h, op = 0.34) => {
    let d = '';
    const n = Math.round((w * h) / 15);
    for (let i = 0; i < n; i++) {
      const cx = x + 1.5 + R() * (w - 3), cy = y + 1.5 + R() * (h - 3);
      const a = 1.2 + R() * 1.5, b = 0.5 + R() * 0.6;
      d += `M${f(cx - a)} ${f(cy)}Q${f(cx - a)} ${f(cy - b)} ${f(cx)} ${f(cy - b)}Q${f(cx + a)} ${f(cy - b)} ${f(cx + a)} ${f(cy)}Q${f(cx + a * 0.8)} ${f(cy + b)} ${f(cx)} ${f(cy + b)}Q${f(cx - a)} ${f(cy + b)} ${f(cx - a)} ${f(cy)}`;
    }
    return ink(d, 0.3, op);
  };
  // esquina de sillería: sillares alternos (a soga y a tizón) en un canto
  const esquina = (x, y0, y1, dir = 1) => {
    let d = '';
    let alt = 0;
    for (let y = y0; y > y1 + 2.5; y -= 3.4) {
      const w = alt++ % 2 ? 3.2 : 5.4;
      d += `M${f(x)} ${f(y - 3.4)}L${f(x + dir * w)} ${f(y - 3.4)}L${f(x + dir * w)} ${f(y)}`;
    }
    return wash(rect(Math.min(x, x + dir * 5.4), y1, 5.4, y0 - y1), S.color, 0.55) + ink(d, 0.35, 0.7);
  };
  // coronación rota: línea quebrada entre (x1, y1) y (x2, y2)
  const rota = (x1, y1, x2, y2, amp = 1.6) => {
    const n = Math.max(3, Math.round(Math.abs(x2 - x1) / 3.2));
    let d = '';
    for (let i = 1; i < n; i++) {
      const t = i / n;
      d += `L${f(x1 + (x2 - x1) * t)} ${f(y1 + (y2 - y1) * t - R() * amp)}`;
    }
    return d + `L${x2} ${y2}`;
  };
  // matas de hierba sobre la ruina
  const matas = (x1, x2, y, n) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const x = x1 + R() * (x2 - x1), h = 1.6 + R() * 2.2;
      d += `M${f(x - 1.4)} ${f(y)}L${f(x - 0.6 + j(0.3))} ${f(y - h)}M${f(x)} ${f(y)}L${f(x + j(0.4))} ${f(y - h * 1.2)}M${f(x + 1.4)} ${f(y)}L${f(x + 0.7 + j(0.3))} ${f(y - h * 0.9)}`;
    }
    return ink(d, 0.35, 0.65);
  };

  let s = ground(172, PAL.green);
  // afloramiento de roca caliza bajo el suelo (la puerta asoma a las hoces)
  s += ink(`M-86 3.5q6 2 10 0.5t9 1.5M58 3q5 2.2 11 0.6t10 1.4M66 6q4 1.6 9 0.4`, 0.45, 0.5);

  // ——— murete bajo de mampostería, a la izquierda
  {
    const top = `M-80 0L-80 -9${rota(-80, -9, -40, -11, 1.2)}L-40 0Z`;
    s += wash(top, M.color, 0.8);
    s += mamposteria(-80, -11, 40, 11, 0.3);
    s += ink(top, 0.75, 0.85);
  }

  // ——— lienzo arruinado a la derecha, que baja hasta un machón de sillería
  {
    const x1 = 22, x2 = 62;
    const top = `M${x1} 0L${x1} -33${rota(x1, -33, 48, -21, 2.4)}${rota(48, -21, x2, -19, 1)}L${x2} 0Z`;
    s += wash(top, M.color);
    s += `<path d="${rect(x1, -12, x2 - x1, 12)}" fill="${M.dark}" fill-opacity=".2" filter="url(#acuarela)"/>`;
    s += mamposteria(x1, -31, 10, 31, 0.3) + mamposteria(x1 + 10, -26, 16, 26, 0.3) + mamposteria(x1 + 26, -19, x2 - x1 - 26, 19, 0.3);
    // derrubio de piedras sueltas en la rotura
    s += ink(`M30 -30.5l1.6 -1.1l1.5 0.9M35 -27.4l1.8 -0.8l1.2 1M40 -25l1.4 -1.2l1.6 0.7`, 0.4, 0.7);
    s += ink(top, 0.85);
    s += esquina(x2, 0, -19, -1);
    s += ink(`M${x2 - 5.4} 0L${x2 - 5.4} -19`, 0.3, 0.45);
  }

  // ——— cuerpo de la puerta (entre los dos cubos rectangulares)
  const L = -40, Rx = 22, H = 40;
  {
    const top = `M${L} 0L${L} ${-H + 1}${rota(L, -H + 1, Rx, -H - 1, 1.8)}L${Rx} 0Z`;
    s += wash(top, M.color);
    s += `<path d="${rect(L, -H, 9, H)}" fill="${M.light}" fill-opacity=".3" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(L, -11, Rx - L, 11)}" fill="${M.dark}" fill-opacity=".18" filter="url(#acuarela)"/>`;
    s += mamposteria(L, -H, Rx - L, H);
    s += esquina(L, 0, -H + 1, 1);
    s += ink(top, 0.95);
    // hierba sobre la coronación
    s += wash(`M${L + 1} ${-H + 0.5}Q${L + 20} ${-H - 3.5} ${Rx - 1} ${-H - 0.5}L${Rx - 1} ${-H + 1.2}L${L + 1} ${-H + 1.8}Z`, G.color, 0.6);
    s += matas(L + 2, Rx - 2, -H + 0.4, 9);
  }

  // ——— arco de medio punto con jambas y dovelas de sillar
  const cx = -11, r = 8.6, spr = -19, ro = r + 3.2;
  {
    const hueco = `M${cx - r} 0L${cx - r} ${spr}A${r} ${r} 0 0 1 ${cx + r} ${spr}L${cx + r} 0Z`;
    s += inkFill(hueco, PAL.door);
    // paso abovedado: el arco interior, más bajo, deja ver el campo al otro lado
    const fondo = `M${cx - r + 2.6} 0L${cx - r + 2.6} ${spr + 3}A${r - 2.6} ${r - 2.6} 0 0 1 ${cx + r - 2.6} ${spr + 3}L${cx + r - 2.6} 0Z`;
    s += wash(fondo, PAL.green, 0.35);
    s += `<path d="${fondo}" fill="${PAL.door}" fill-opacity=".25" filter="url(#acuarela)"/>`;
    s += ink(fondo, 0.4, 0.6);
    // jambas de sillería
    for (const sx of [cx - ro, cx + r]) {
      s += wash(rect(sx, spr, 3.2, -spr), S.color, 0.75);
      let d = '';
      for (let y = 0; y > spr + 1; y -= 3.8) d += `M${f(sx)} ${f(y - 3.8)}l3.2 0`;
      s += ink(d, 0.3, 0.65) + ink(`M${f(sx)} 0L${f(sx)} ${spr}M${f(sx + 3.2)} 0L${f(sx + 3.2)} ${spr}`, 0.5, 0.85);
    }
    // rosca de dovelas
    const rosca = `M${cx - ro} ${spr}A${ro} ${ro} 0 0 1 ${cx + ro} ${spr}L${cx + r} ${spr}A${r} ${r} 0 0 0 ${cx - r} ${spr}Z`;
    s += wash(rosca, S.color, 0.8);
    const n = 13;
    let d = '';
    for (let i = 1; i < n; i++) {
      const a = Math.PI * i / n;
      d += `M${f(cx - Math.cos(a) * r)} ${f(spr - Math.sin(a) * r)}L${f(cx - Math.cos(a) * ro)} ${f(spr - Math.sin(a) * ro)}`;
    }
    s += ink(d, 0.35, 0.75) + ink(rosca, 0.6, 0.9);
    // impostas
    s += ink(`M${cx - ro - 0.8} ${spr}l${4} 0M${cx + r - 0.2} ${spr}l${4} 0`, 0.7, 0.9);
    s += ink(hueco, 0.6, 0.6);
  }

  // ——— cubo rectangular de la derecha, poco saliente y desmochado
  {
    const qx = 12, qw = 13, qh = 43;
    const top = `M${qx} 0L${qx} ${-qh + 1}${rota(qx, -qh + 1, qx + qw, -qh + 3, 1.6)}L${qx + qw} 0Z`;
    s += wash(top, M.color);
    s += `<path d="${rect(qx + qw * 0.5, -qh, qw * 0.5, qh)}" fill="${M.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
    s += mamposteria(qx, -qh, qw, qh, 0.32);
    s += esquina(qx + qw, 0, -qh + 3, -1);
    s += ink(top, 0.95);
    s += matas(qx + 1, qx + qw - 1, -qh + 1.6, 3);
  }

  return { body: s, w: 172, h: 50 };
}
