// Puerta de Alfonso VIII o de Trascastillo (Fuentidueña) — dibujo propio de #ESTODOBAJADA · Arte
// La más importante de las tres puertas de la muralla de Fuentidueña (ss. XII-XIII; BIC con el
// castillo), en la cara sur del recinto, muy cerca de la iglesia de San Martín.
// Lo que dicen las fuentes y se dibuja:
// - Arco de medio punto edificado entre dos cubos de muralla de sección cuadrada (arquivoltas.com,
//   A. García Omedes; castillosnet.org SG-CAS-020-TRA la sitúa en la Travesía del Río y la llama
//   también de Trascastillo; terranostrum.es y visitacastillayleon.es: cara sur, muy deteriorada,
//   «una de las más bellas imágenes» de la muralla).
// Visto en la foto de castillosnet.org (J. A. García Cuevas, 2011, desde fuera) y dibujado así:
//   los dos cubos, altos y macizos, de mampostería y sillarejo, con la parte baja rehecha en
//   ladrillo; entre ellos, el cuerpo de la puerta algo retranqueado, con una pequeña saetera sobre
//   el arco; coronaciones desmochadas (sin almenas en la puerta); a la izquierda, el lienzo con su
//   almenado; a la derecha, lienzo liso de mampostería.
// No confirmado: la fecha y el motivo del ladrillo de la base (restauración, se supone); si el
//   almenado del lienzo es original o restaurado. De composición: proporciones exactas, número de
//   almenas y piedras.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, f, crenels, ground, ink, inkFill, rect, wash }) {
  const M = { color: '#d6c39c', dark: '#9b8761', light: '#f1e5c8' };   // mampostería caliza
  const B = { color: '#c98a64', dark: '#93583d' };                     // ladrillo de la base

  const mamposteria = (x, y, w, h, op = 0.32) => {
    let d = '';
    const n = Math.round((w * h) / 15);
    for (let i = 0; i < n; i++) {
      const cx = x + 1.4 + R() * (w - 2.8), cy = y + 1.4 + R() * (h - 2.8);
      const a = 1.2 + R() * 1.5, b = 0.45 + R() * 0.55;
      d += `M${f(cx - a)} ${f(cy)}Q${f(cx - a)} ${f(cy - b)} ${f(cx)} ${f(cy - b)}Q${f(cx + a)} ${f(cy - b)} ${f(cx + a)} ${f(cy)}Q${f(cx + a * 0.8)} ${f(cy + b)} ${f(cx)} ${f(cy + b)}Q${f(cx - a)} ${f(cy + b)} ${f(cx - a)} ${f(cy)}`;
    }
    return ink(d, 0.3, op);
  };
  // sillarejo: hiladas irregulares de piedra algo escuadrada
  const sillarejo = (x, y, w, h, op = 0.4) => {
    let d = '';
    for (let yy = y + 3; yy < y + h - 0.5; yy += 3 + R() * 0.6) {
      d += `M${f(x)} ${f(yy)}L${f(x + w)} ${f(yy + (R() - 0.5) * 0.4)}`;
      let xx = x + R() * 4;
      while (xx < x + w - 1.5) { d += `M${f(xx)} ${f(yy)}l0 -3`; xx += 3.5 + R() * 3.5; }
    }
    return ink(d, 0.28, op);
  };
  const ladrillo = (x, y, w, h) => {
    let d = '';
    let k = 0;
    for (let yy = y + 1.2; yy < y + h; yy += 1.2) {
      d += `M${f(x)} ${f(yy)}l${w} 0`;
      for (let xx = x + (k++ % 2 ? 1.6 : 0.2); xx < x + w; xx += 3.2) d += `M${f(xx)} ${f(yy)}l0 -1.2`;
    }
    return wash(rect(x, y, w, h), B.color, 0.8) + ink(d, 0.18, 0.5);
  };
  const rota = (x1, y1, x2, y2, amp = 1.2) => {
    const n = Math.max(3, Math.round(Math.abs(x2 - x1) / 3));
    let d = '';
    for (let i = 1; i < n; i++) {
      const t = i / n;
      d += `L${f(x1 + (x2 - x1) * t)} ${f(y1 + (y2 - y1) * t - R() * amp)}`;
    }
    return d + `L${x2} ${y2}`;
  };

  let s = ground(168, PAL.green);

  // ——— lienzo izquierdo, almenado
  {
    const x1 = -82, x2 = -22, h = 32;
    s += wash(rect(x1, -h, x2 - x1, h), M.color);
    s += `<path d="${rect(x1, -h * 0.35, x2 - x1, h * 0.35)}" fill="${M.dark}" fill-opacity=".2" filter="url(#acuarela)"/>`;
    s += mamposteria(x1, -h, x2 - x1, h);
    const alm = crenels(x1 + 1, x2 - 2, -h, 3.4, 3.6);
    s += wash(alm + 'Z', M.color, 0.8) + ink(alm, 0.7, 0.9);
    s += ink(`M${x1} 0L${x1} ${-h}L${x2} ${-h}`, 0.85);
  }

  // ——— lienzo derecho, liso y algo más bajo
  {
    const x1 = 22, x2 = 82, h = 27;
    const top = `M${x1} 0L${x1} ${-h - 1}${rota(x1, -h - 1, x2, -h + 1, 0.8)}L${x2} 0Z`;
    s += wash(top, M.color);
    s += `<path d="${rect(x1, -h * 0.25, x2 - x1, h * 0.25)}" fill="${M.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    s += mamposteria(x1, -h, x2 - x1, h, 0.3);
    s += ink(top, 0.85);
  }

  // ——— cuerpo central, retranqueado, con el arco de medio punto y una saetera
  {
    const x1 = -9, x2 = 9, h = 50;
    const top = `M${x1} 0L${x1} ${-h}${rota(x1, -h, x2, -h + 0.6, 0.8)}L${x2} 0Z`;
    s += wash(top, M.color);
    s += `<path d="${rect(x1, -h, x2 - x1, h)}" fill="${M.dark}" fill-opacity=".25" filter="url(#acuarela)"/>`;
    s += sillarejo(x1, -h, x2 - x1, h - 22, 0.35);
    s += ink(top, 0.85);
    // arco de medio punto que ocupa casi todo el ancho entre los cubos
    const r = 8, spr = -15;
    const hueco = `M${-r} 0L${-r} ${spr}A${r} ${r} 0 0 1 ${r} ${spr}L${r} 0Z`;
    s += inkFill(hueco, PAL.door);
    // al fondo, el interior de la villa: muro claro bajo la bóveda
    const fondo = `M${-r + 1.2} 0L${-r + 1.2} ${spr + 2}A${r - 1.2} ${r - 1.2} 0 0 1 ${r - 1.2} ${spr + 2}L${r - 1.2} -2.2L${-r + 1.2} -2.2Z`;
    s += wash(fondo, M.light, 0.6) + mamposteria(-r + 1.5, spr - 4, 2 * r - 3, -spr + 1.5, 0.25);
    s += ink(`M${-r - 1.6} ${spr}A${r + 1.6} ${r + 1.6} 0 0 1 ${r + 1.6} ${spr}`, 0.55, 0.85);
    let d = '';
    for (let i = 1; i < 11; i++) {
      const a = Math.PI * i / 11;
      d += `M${f(-Math.cos(a) * r)} ${f(spr - Math.sin(a) * r)}L${f(-Math.cos(a) * (r + 1.6))} ${f(spr - Math.sin(a) * (r + 1.6))}`;
    }
    s += ink(d, 0.3, 0.7) + ink(hueco, 0.7, 0.8);
    // saetera sobre el arco
    s += inkFill(rect(-0.8, -37, 1.6, 3.6), PAL.door);
  }

  // ——— los dos cubos de sección cuadrada
  for (const [qx, luz] of [[-23, 'izq'], [9, 'der']]) {
    const qw = 14, qh = 55, base = 10;
    const top = `M${qx} 0L${qx} ${-qh + 0.6}${rota(qx, -qh + 0.6, qx + qw, -qh - 0.4, 0.9)}L${qx + qw} 0Z`;
    s += wash(top, M.color);
    // cara en sombra hacia el hueco de la puerta y luz en el canto exterior
    if (luz === 'izq') s += `<path d="${rect(qx + qw - 4.5, -qh, 4.5, qh)}" fill="${M.dark}" fill-opacity=".4" filter="url(#acuarela)"/>`;
    else s += `<path d="${rect(qx, -qh, 4.5, qh)}" fill="${M.dark}" fill-opacity=".4" filter="url(#acuarela)"/>`;
    s += sillarejo(qx, -qh, qw, qh - base);
    s += ladrillo(qx, -base, qw, base);
    s += ink(`M${qx} ${-base}l${qw} 0`, 0.4, 0.75);
    s += ink(top, 1);
  }

  return { body: s, w: 168, h: 58 };
}
