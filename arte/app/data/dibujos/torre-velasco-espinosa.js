// Torre de los Velasco o de la Riba (Espinosa de los Monteros) — dibujo propio de #ESTODOBAJADA · Arte
// Siglo XV, probablemente sobre restos anteriores; BIC desde 1949. Lo que dicen las fuentes:
// · Dos cuerpos rectangulares unidos: una torre esbelta y alargada y una construcción secundaria
//   más baja que hizo de caballeriza.
// · Sillarejo y mampostería. La torre sigue rematada por su cuerpo de almenas.
// · Al piso noble se sube por un patín (escalera exterior) protegido con almenas y saeteras;
//   encima de la escalera, dos ventanitas enrejadas y, sobre ellas, los cinco escudos de los
//   Velasco, sobrios, sin adorno alguno (Hispania Nostra; Deia: «luce los cinco escudos»).
// · A media altura, en las cuatro fachadas, una fila de largos mechinales con doble hilera de
//   canes que sostenían una galería volada de madera (hoy desaparecida).
// · Entera por fuera y vacía por dentro; en una finca privada rodeada por un muro.
// De composición (no lo precisan las fuentes): proporciones y alturas, el lado por el que sube el
// patín y su número de tramos, la puerta del piso noble, la posición de saeteras y ventanas
// altas, el remate liso de la caballeriza y su puerta, la altura y el aparejo del muro de la
// finca, y los árboles. Los blasones van como escudos lisos: no se inventa su heráldica.
// Fuentes: castillosnet.org (BU-CAS-008, Torre de los Velasco), asturnatura.com (Torre de los
// Velasco), es.wikipedia.org (Torre de los Velasco, Espinosa de los Monteros), Lista Roja de
// Hispania Nostra (ficha Torre de los Velasco), deia.eus (recorrido por Espinosa, 2024).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, crenels, f, ground, ink, inkFill, rect, roundTree, shade, wash, windowSlit }) {
  const M = { color: '#d6bf95', dark: '#9c8058', light: '#ecdcbb' }; // mampostería / sillarejo
  const OSC = '#8a7050';

  // aparejo de mampostería: piedras irregulares en hiladas sueltas
  const mamposteria = (x, y, w, h, op = 0.42) => {
    let d = '';
    for (let yy = y + 3 + R() * 1.5; yy < y + h - 1; yy += 3.2 + R() * 1.2) {
      let xx = x + R() * 2.5;
      while (xx < x + w - 2.5) {
        const len = 2.2 + R() * 4.2;
        const e = Math.min(len, x + w - xx - 0.8);
        d += `M${f(xx)} ${f(yy)}q${f(e / 2)} ${f(-0.5 - R() * 0.6)} ${f(e)} 0`;
        xx += len + 1 + R() * 2.4;
      }
    }
    return ink(d, 0.42, op);
  };
  // escudo liso
  const escudo = (cx, y, w = 4.2, h = 5) => {
    const d = `M${f(cx - w / 2)} ${f(y)}L${f(cx + w / 2)} ${f(y)}L${f(cx + w / 2)} ${f(y + h * 0.55)}Q${f(cx + w / 2)} ${f(y + h)} ${f(cx)} ${f(y + h)}Q${f(cx - w / 2)} ${f(y + h)} ${f(cx - w / 2)} ${f(y + h * 0.55)}Z`;
    return wash(d, M.light) + ink(d, 0.6) + ink(`M${f(cx - w / 2 + 0.8)} ${f(y + 1.2)}L${f(cx + w / 2 - 0.8)} ${f(y + 1.2)}`, 0.35, 0.6);
  };
  // ventanita enrejada
  const reja = (x, y, w = 3.6, h = 4.4) => inkFill(rect(x, y, w, h)) + ink(`M${f(x + w / 3)} ${f(y)}l0 ${f(h)}M${f(x + 2 * w / 3)} ${f(y)}l0 ${f(h)}M${f(x)} ${f(y + h / 2)}l${f(w)} 0`, 0.45, 0.9);

  let s = ground(150);
  // árboles detrás de la finca
  s += roundTree(-58, -2, 1.5, 21) + roundTree(56, -2, 1.6, 22) + roundTree(66, -1, 1.1, 23);

  // ——— caballeriza: cuerpo bajo y rectangular, adosado a la derecha
  const cx0 = 4, cw = 40, ch = 34;
  s += wash(rect(cx0, -ch, cw, ch), M.color) + shade(cx0, -ch, cw, ch, 0.3, M.dark, 0.3);
  s += mamposteria(cx0, -ch, cw, ch, 0.36);
  s += wash(rect(cx0 - 0.5, -ch - 2, cw + 1, 2), M.light, 0.9);
  s += ink(rect(cx0, -ch, cw, ch), 0.95) + ink(rect(cx0 - 0.5, -ch - 2, cw + 1, 2), 0.7);
  // portón de la caballeriza y ventanucos de ventilación
  const pd = `M${f(24)} 0L${f(24)} -9Q${f(28.5)} -14 ${f(33)} -9L${f(33)} 0Z`;
  s += inkFill(pd) + ink('M24 -9Q28.5 -14 33 -9', 0.6, 0.7);
  s += windowSlit(12, -26, 1.5, 4) + windowSlit(39, -26, 1.5, 4) + inkFill(rect(14, -14, 2.6, 2.6));

  // ——— torre esbelta y alargada, con la cara lateral izquierda en escorzo
  const tx = -30, tw = 34, th = 108, top = -th;
  const sideW = 8, sk = 3; // cara lateral: ancho aparente y caída de la perspectiva
  const side = `M${f(tx - sideW)} ${f(top + sk)}L${f(tx)} ${f(top)}L${f(tx)} 0L${f(tx - sideW)} ${f(-0.6)}Z`;
  s += wash(side, M.dark, 0.8) + mamposteria(tx - sideW, top + sk, sideW, th - sk, 0.3) + ink(side, 0.9);
  s += wash(rect(tx, top, tw, th), M.color);
  s += `<path d="${rect(tx + tw * 0.7, top, tw * 0.3, th)}" fill="${M.dark}" fill-opacity=".26" filter="url(#acuarela)"/>`;
  s += `<path d="${rect(tx + 3, top, tw * 0.3, th)}" fill="${M.light}" fill-opacity=".3" filter="url(#acuarela)"/>`;
  s += mamposteria(tx, top, tw, th);
  // esquinas de sillarejo algo más regular
  s += ink(Array.from({ length: 19 }, (_, i) => { const y = -4 - i * 5.5; return `M${f(tx + 0.3)} ${f(y)}l${i % 2 ? 4.2 : 2.6} 0M${f(tx + tw - 0.3)} ${f(y)}l${i % 2 ? -2.6 : -4.2} 0`; }).join(''), 0.45, 0.6);
  s += ink(rect(tx, top, tw, th), 1.05);
  // cuerpo de almenas que aún la remata (también en la cara lateral)
  s += wash(crenels(tx - 0.6, tx + tw + 0.6, top, 3.6, 3.8) + 'Z', M.color, 0.85) + ink(crenels(tx - 0.6, tx + tw + 0.6, top, 3.6, 3.8), 1);
  s += wash(`M${f(tx - sideW)} ${f(top + sk)}l0 -3.6l2.8 -0.9l0 3.6Z`, M.dark, 0.8) + ink(`M${f(tx - sideW)} ${f(top + sk)}l0 -3.6l2.8 -0.9l0 3.6`, 0.8);
  s += wash(`M${f(tx - 3)} ${f(top + 1.1)}l0 -3.6l2.4 -0.8l0 3.6Z`, M.dark, 0.8) + ink(`M${f(tx - 3)} ${f(top + 1.1)}l0 -3.6l2.4 -0.8`, 0.8);
  // vanos altos: saeteras y una ventana
  s += windowSlit(tx + 8, top + 14, 1.6, 5) + windowSlit(tx + 24, top + 20, 1.6, 5) + windowSlit(tx + 15.5, top + 34, 2.6, 6.5);

  // ——— a media altura: fila de largos mechinales y doble hilera de canes de la galería volada
  const ym = top + 50;
  let canes = '';
  for (let i = 0; i < 9; i++) {
    const x = tx + 2 + i * (tw - 4) / 8;
    canes += `M${f(x - 0.9)} ${f(ym - 7)}L${f(x + 0.9)} ${f(ym - 7)}L${f(x + 0.7)} ${f(ym - 5.4)}L${f(x - 0.7)} ${f(ym - 5.4)}Z`;
  }
  s += inkFill(Array.from({ length: 9 }, (_, i) => rect(tx + 1.4 + i * (tw - 4) / 8, ym, 1.4, 2.8)).join(''));
  s += wash(canes, OSC, 0.9) + ink(canes, 0.5, 0.85);
  s += inkFill(Array.from({ length: 2 }, (_, i) => `M${f(tx - sideW + 2 + i * 3.4)} ${f(ym + sk * 0.55 - i * 0.4)}l1.2 -0.3l0 2.8l-1.2 0.3Z`).join(''));
  s += ink(`M${f(tx + 0.5)} ${f(ym + 3.6)}L${f(tx + tw - 0.5)} ${f(ym + 3.6)}`, 0.35, 0.45);

  // ——— encima de la escalera: dos ventanitas enrejadas y, sobre ellas, los cinco escudos de
  // los Velasco, sobrios, sin adorno (en fila bajo la galería: la disposición es de composición)
  s += reja(tx + 7, top + 63, 3.6, 4.2) + reja(tx + 16.5, top + 63, 3.6, 4.2);
  const ex = tx + 13.6;
  for (let i = -2; i <= 2; i++) s += escudo(ex + i * 4.9, top + 55.4, 3.7, 4.5);
  // puerta del piso noble, al final del patín
  const dx = tx + 25.6, dy = -26;
  s += inkFill(`M${f(dx)} ${f(dy)}L${f(dx)} ${f(dy - 9)}Q${f(dx + 2.8)} ${f(dy - 12.6)} ${f(dx + 5.6)} ${f(dy - 9)}L${f(dx + 5.6)} ${f(dy)}Z`);
  s += ink(`M${f(dx - 1)} ${f(dy - 9)}Q${f(dx + 2.8)} ${f(dy - 13.8)} ${f(dx + 6.6)} ${f(dy - 9)}`, 0.55, 0.8);

  // ——— patín: escalera exterior de piedra, protegida con almenas y saeteras
  const px0 = tx - 12, px1 = dx + 6.4, py = dy;
  const masa = `M${f(px0)} 0L${f(px1 - 9)} ${f(py)}L${f(px1)} ${f(py)}L${f(px1)} 0Z`;
  s += wash(masa, M.color) + shade(px0, py, px1 - px0, -py, 0.25, M.dark, 0.25);
  s += mamposteria(px1 - 14, py, 14, -py, 0.32);
  // pretil inclinado con almenas que sigue la escalera
  const ph = 4.5;
  const pretil = `M${f(px0)} 0L${f(px0)} ${f(-ph)}L${f(px1 - 9)} ${f(py - ph)}L${f(px1)} ${f(py - ph)}L${f(px1)} ${f(py)}L${f(px1 - 9)} ${f(py)}L${f(px0 + 4)} 0Z`;
  s += wash(pretil, M.light, 0.95);
  let alm = '';
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / (n + 1);
    const ax = px0 + (px1 - 9 - px0) * t, ay = -ph + (py) * t;
    alm += `M${f(ax - 1.4)} ${f(ay + 0.4)}L${f(ax - 1.4)} ${f(ay - 3)}L${f(ax + 1.4)} ${f(ay - 3.4)}L${f(ax + 1.4)} ${f(ay - 0.3)}`;
  }
  alm += `M${f(px1 - 7.5)} ${f(py - ph)}l0 -3.2l2.8 0l0 3.2M${f(px1 - 2.8)} ${f(py - ph)}l0 -3.2l2.8 0l0 3.2`;
  s += wash(alm + 'Z', M.light, 0.85) + ink(alm, 0.8);
  s += ink(pretil, 0.95);
  // saeteras del pretil
  for (const t of [0.3, 0.62]) {
    const ax = px0 + (px1 - 9 - px0) * t, ay = -ph + py * t;
    s += windowSlit(ax - 0.6, ay + 0.8, 1.2, 3);
  }
  s += windowSlit(px1 - 5, py + 6, 1.4, 4.5) + windowSlit(px1 - 5, py + 17, 1.4, 4.5);

  // ——— muro de la finca, bajo, en primer término
  const mw = (x1, x2, h) => wash(rect(x1, -h, x2 - x1, h + 1), M.light, 0.9) + mamposteria(x1, -h, x2 - x1, h + 1, 0.3) + ink(`M${f(x1)} 1L${f(x1)} ${f(-h)}L${f(x2)} ${f(-h)}L${f(x2)} 1`, 0.8);
  s += `<g transform="translate(0 4)">${mw(-74, -46, 7)}${mw(-40, 74, 7)}</g>`;
  s += wash('M-80 6Q-40 3 0 5Q40 3 80 6Q40 9 0 8.5Q-40 9 -80 6Z', PAL.green, 0.55);

  return { body: s, w: 150, h: 118 };
}
