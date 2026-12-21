// Castillo Mayor de Daroca (Daroca, Zaragoza) — dibujo propio de #ESTODOBAJADA · Arte
// También castillo de la Morica Encantada. Antigua alcazaba musulmana (s. X-XI), en lo alto del
// cerro que domina la ciudad (844 m), donde arranca el recinto amurallado de unos 4 km y 114
// torreones. Hoy es una ruina consolidada. Lo que dicen las fuentes:
// · Ocupa el centro una construcción de planta rectangular, muy alterada, con torreones de planta
//   cuadrangular; aparejo de mampostería (castillosenaragon.es, ficha CD.5; ancient-history-sites:
//   «rubble masonry», torres cuadradas sobre un palacio de planta rectangular; all-andorra.com).
//   Conjunto muy grande, de unos 80 × 30 m (caminodelcid.org).
// · Lo preside una torre de base cuadrada, de mampostería y argamasa, con un arco apuntado
//   (caminodelcid.org; el arco apuntado solo lo da esta fuente).
// · Quedan partes de la vieja muralla, de mampostería y tapial, en desigual estado (caminodelcid.org;
//   la guía de castillos del Camino del Cid: «construido en tapial en época musulmana»).
// · Junto a la torre, restos muy arruinados de un edificio rectangular del s. XIX, de las Guerras
//   Carlistas (castillosenaragon; ancient-history-sites: cuartel carlista).
// · Un enorme aljibe de planta cuadrada junto al recinto, frente a la torre de Zoma
//   (castillosenaragon; ancient-history-sites; caminodelcid: «square-base tank»).
// · La torre de Zoma, de mampostería, algo apartada del conjunto (caminodelcid; castillosenaragon:
//   «debió formar parte de la alcazaba»). Bajo ella, un túnel con escaleras en la roca (no se ve).
// · Ruina consolidada pero muy deteriorada y alterada (ancient-history-sites); en 2019 se derrumbó
//   un tramo de la muralla del Castillo Mayor (en.wikipedia, Wall of Daroca).
// De composición (no lo precisan las fuentes): el punto de vista desde la ciudad, la forma del
// cerro, cuántos torreones se ven y su altura, el perfil roto de cada ruina, qué tramos son de
// tapial y cuáles de mampostería, el sitio del arco en la torre, el alzado del aljibe (solo se da
// su planta: se dibuja bajo y sin cubierta inventada), dónde queda la torre de Zoma (a la derecha)
// y si la torre que preside es la misma de Zoma (las fuentes no lo aclaran: se dibujan aparte),
// los lienzos con torreones que bajan hacia la ciudad y el caserío al pie.
// Fuentes: castillosenaragon.es (ficha CD.5 Daroca, Castillo Mayor), caminodelcid.org (Castillo
// Mayor de Daroca y guía de castillos y fortalezas, Zaragoza), ancient-history-sites.com (La Morica
// Encantada), all-andorra.com (Daroca), turismodearagon.com, en.wikipedia.org (Wall of Daroca).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, f, ground, ink, inkFill, rect, roundTree, shade, wash, windowSlit }) {
  const M = { color: '#d9c59c', dark: '#a28762', light: '#efe3c4' };   // mampostería
  const TP = { color: '#d4ad80', dark: '#9e7650' };                     // tapial
  const C = { color: '#c8a679', dark: '#99784f', deep: '#74573a' };    // el cerro

  // perfil roto de una ruina: de x1 a x2 alrededor de y, con caídas irregulares
  const roto = (x1, x2, y, amp = 3) => {
    const n = Math.max(3, Math.round((x2 - x1) / 3));
    let d = '';
    for (let i = 1; i < n; i++) {
      const x = x1 + (x2 - x1) * i / n + (R() - 0.5) * 1.2;
      const yy = y + R() * amp * (R() > 0.6 ? 1.6 : 0.6);
      d += `L${f(x)} ${f(yy)}`;
    }
    return d;
  };
  // mampostería: piedras irregulares en hiladas sueltas
  const mamp = (x, y, w, h, op = 0.34) => {
    let d = '';
    for (let yy = y + 2.6 + R() * 1.2; yy < y + h - 1; yy += 2.7 + R()) {
      let xx = x + R() * 2;
      while (xx < x + w - 2) {
        const len = 1.6 + R() * 3, e = Math.min(len, x + w - xx - 0.6);
        d += `M${f(xx)} ${f(yy)}q${f(e / 2)} ${f(-0.4 - R() * 0.5)} ${f(e)} 0`;
        xx += len + 0.9 + R() * 2;
      }
    }
    return ink(d, 0.36, op);
  };
  // tapial: cajones (juntas horizontales) y filas de mechinales
  const tapial = (x, y, w, h) => {
    let d = '', m = '';
    for (let yy = y + 3.4; yy < y + h - 0.5; yy += 3.4) {
      d += `M${f(x + 0.4)} ${f(yy + (R() - 0.5) * 0.3)}l${f(w - 0.8)} 0`;
      for (let xx = x + 1.5 + R() * 2; xx < x + w - 1; xx += 4 + R() * 1.5) m += `M${f(xx)} ${f(yy - 0.5)}l0.5 0`;
    }
    for (let xx = x + 6 + R() * 3; xx < x + w - 2; xx += 8 + R() * 4) d += `M${f(xx)} ${f(y + 2 + R() * 2)}l0 ${f(h * 0.5)}`;
    return ink(d, 0.32, 0.45) + ink(m, 0.7, 0.55);
  };
  // lienzo arruinado (mampostería o tapial), con base en bot y coronación rota hacia top
  const lienzo = (x1, x2, top, bot, o = {}) => {
    const c = o.tapial ? TP : M;
    const body = `M${f(x1)} ${f(bot)}L${f(x1)} ${f(top + (o.t1 || 0))}${roto(x1, x2, top, o.amp ?? 3)}L${f(x2)} ${f(top + (o.t2 || 0))}L${f(x2)} ${f(bot)}Z`;
    let s = wash(body, c.color) + `<path d="${rect(x1, top + 3, x2 - x1, bot - top - 3)}" fill="${c.dark}" fill-opacity=".16" filter="url(#acuarela)"/>`;
    s += o.tapial ? tapial(x1, top + 2, x2 - x1, bot - top - 2) : mamp(x1, top + 2, x2 - x1, bot - top - 2, 0.28);
    s += ink(body.replace(/Z$/, ''), 0.85);
    return s;
  };
  // torreón cuadrado arruinado, con dos caras a la vista y la coronación rota
  const torreon = (x, w, top, bot, o = {}) => {
    const fw = w * 0.72;   // cara frontal; el resto, la lateral en sombra
    const front = `M${f(x)} ${f(bot)}L${f(x)} ${f(top + (o.t1 || 0))}${roto(x, x + fw, top, o.amp ?? 2.4)}L${f(x + fw)} ${f(top)}L${f(x + fw)} ${f(bot)}Z`;
    const side = `M${f(x + fw)} ${f(bot)}L${f(x + fw)} ${f(top)}L${f(x + w)} ${f(top + 1.6 + (o.t2 || 0))}L${f(x + w)} ${f(bot - 0.6)}Z`;
    let s = wash(front, M.color) + wash(side, M.color) + `<path d="${side}" fill="${M.dark}" fill-opacity=".5" filter="url(#acuarela)"/>`;
    s += mamp(x, top + 2, fw, bot - top - 2, 0.34) + mamp(x + fw, top + 3, w - fw, bot - top - 3, 0.24);
    // esquinas reforzadas
    s += ink(Array.from({ length: Math.floor((bot - top - 3) / 4) }, (_, i) =>
      `M${f(x + fw)} ${f(bot - 2 - i * 4)}l${f(i % 2 ? -2.6 : -1.6)} 0M${f(x)} ${f(bot - 2 - i * 4)}l${f(i % 2 ? 2.6 : 1.6)} 0`).join(''), 0.38, 0.55);
    s += ink(front.replace(/Z$/, ''), 1) + ink(side.replace(/Z$/, ''), 0.9);
    return s;
  };

  let s = ground(150, PAL.green);

  // ——— el cerro que domina la ciudad
  const B = -30;   // meseta donde asienta el castillo
  const cerro = `M-80 2Q-66 -6 -56 -16Q-46 -26 -38 -29L50 -29Q58 -26 64 -16Q72 -6 80 2Z`;
  s += wash(cerro, C.color);
  s += `<path d="M24 -29L50 -29Q58 -26 64 -16Q72 -6 80 2L30 2Z" fill="${C.dark}" fill-opacity=".34" filter="url(#acuarela)"/>`;
  s += `<path d="M-38 -29L-26 -29Q-36 -18 -44 -8Q-48 -2 -50 2L-80 2Q-66 -6 -56 -16Q-46 -26 -38 -29Z" fill="#e2c9a0" fill-opacity=".3" filter="url(#acuarela)"/>`;
  s += ink(cerro.replace(/Z$/, ''), 0.9);
  // cárcavas y estratos del cerro
  let v = '';
  for (const [x, y, l] of [[-34, -26, 10], [-18, -27, 14], [-2, -27, 12], [14, -27, 16], [30, -27, 12], [44, -25, 10], [58, -16, 8]]) {
    v += `M${f(x + R())} ${f(y)}q${f(-1 + R() * 2)} ${f(l / 2)} ${f(-0.5 + R())} ${f(l)}`;
  }
  s += ink(v, 0.38, 0.45) + ink('M-40 -14q8 0.6 14 0M-8 -18q10 0.6 20 0M30 -12q8 -0.5 14 0.3M0 -8q9 0.6 18 0', 0.32, 0.4);
  // matojos en la ladera
  for (const [x, y] of [[-30, -20], [-16, -10], [8, -20], [26, -8], [44, -18], [-46, -6]]) s += ink(`M${f(x)} ${f(y)}q0.8 -1.6 1.6 0q0.8 -1.2 1.6 0`, 0.45, 0.6);

  // ——— lienzo del recinto que baja del castillo hacia la ciudad, con torreones cuadrados
  const bajada = (pts, torres, alto = 5.5) => {
    let d = '', top = '';
    pts.forEach(([x, y], i) => { d += `${i ? 'L' : 'M'}${f(x)} ${f(y)}`; top += `${i ? 'L' : 'M'}${f(x)} ${f(y - alto)}`; });
    const poly = d + pts.slice().reverse().map(([x, y]) => `L${f(x)} ${f(y - alto)}`).join('') + 'Z';
    let r = wash(poly, TP.color, 0.95) + `<path d="${d}" fill="none" stroke="${TP.dark}" stroke-opacity=".35" stroke-width="2" filter="url(#acuarela)"/>`;
    r += ink(d, 0.6, 0.8) + ink(top, 0.8);
    for (const [x, y, w, h] of torres) r += torreon(x, w, y - h, y, { amp: 1.4 });
    return r;
  };
  s += bajada([[-36, -26], [-44, -18.5], [-52, -11.5], [-60, -5], [-67, 0]], [[-56.5, -6.5, 8, 12], [-45, -16, 7, 11]], 6.5);

  // ——— el castillo: edificio rectangular muy alterado, con torreones cuadrangulares en ruina
  // fondo del recinto (lienzo de tapial, más lejano)
  s += lienzo(-30, 40, B - 15, B - 2, { tapial: true, amp: 3.5 });
  // edificio carlista, muy arruinado, junto a la torre: muros bajos con huecos de ventana
  const cx0 = -25, cx1 = -4, ct = B - 11;
  s += lienzo(cx0, cx1, ct, B + 0.6, { amp: 4.5, t1: 2, t2: 3 });
  for (const wx of [cx0 + 4, cx0 + 10, cx0 + 16]) s += inkFill(rect(wx, ct + 4.4, 2.4, 3.8), PAL.door);
  // lienzo delantero del recinto: un tramo de tapial y otro de mampostería, con una brecha
  s += lienzo(13, 25, B - 12, B + 0.8, { tapial: true, amp: 3 });
  s += lienzo(26.5, 36, B - 9, B + 0.8, { amp: 3.4, t1: 3 });
  // torreones cuadrangulares de las esquinas del edificio
  s += torreon(-37, 12, B - 24, B + 0.8, { amp: 3 });
  s += torreon(35, 12, B - 21, B + 0.8, { amp: 2.6 });
  s += windowSlit(-32.5, B - 17, 1.2, 4) + windowSlit(39.4, B - 14, 1.2, 4);
  // la torre que preside: base cuadrada, mampostería y argamasa, con el arco apuntado
  const tx = -4, tw = 17, tt = B - 52;
  s += torreon(tx, tw, tt, B + 0.8, { amp: 2.2, t1: 1.4 });
  const fx = tx + tw * 0.72 / 2;
  s += inkFill(`M${f(fx - 2.8)} ${f(B - 16)}L${f(fx - 2.8)} ${f(B - 24)}Q${f(fx - 2.8)} ${f(B - 28.4)} ${f(fx)} ${f(B - 30.4)}Q${f(fx + 2.8)} ${f(B - 28.4)} ${f(fx + 2.8)} ${f(B - 24)}L${f(fx + 2.8)} ${f(B - 16)}Z`);
  s += ink(`M${f(fx - 4.1)} ${f(B - 23.6)}Q${f(fx - 4.1)} ${f(B - 29.8)} ${f(fx)} ${f(B - 32.2)}Q${f(fx + 4.1)} ${f(B - 29.8)} ${f(fx + 4.1)} ${f(B - 23.6)}`, 0.5, 0.85);
  s += ink(`M${f(fx - 3.8)} ${f(B - 16)}l7.6 0`, 0.5, 0.8);
  s += windowSlit(fx - 0.6, tt + 7, 1.2, 4.4) + windowSlit(tx + tw * 0.86, tt + 14, 1, 3.6);
  // huellas de forjados perdidos: mechinales en la cara de la torre
  s += ink(`M${f(tx + 1.6)} ${f(B - 38)}l0.5 0M${f(tx + 4.6)} ${f(B - 38)}l0.5 0M${f(tx + 7.6)} ${f(B - 38)}l0.5 0M${f(tx + 10.6)} ${f(B - 38)}l0.5 0`, 0.8, 0.6);

  // ——— el aljibe de planta cuadrada, junto al recinto (bajo, sin cubierta inventada)
  const ax = 47.5, aw = 9, at = B - 5;
  s += wash(rect(ax, at, aw, B - at + 2), M.dark, 0.7) + mamp(ax, at, aw, B - at + 1, 0.32);
  s += wash(`M${f(ax - 0.4)} ${f(at)}L${f(ax + 1.8)} ${f(at - 1.8)}L${f(ax + aw + 1.8)} ${f(at - 1.8)}L${f(ax + aw + 0.4)} ${f(at)}Z`, M.color, 0.9);
  s += ink(`M${f(ax)} ${f(B + 2)}L${f(ax)} ${f(at)}L${f(ax + aw)} ${f(at)}L${f(ax + aw)} ${f(B + 3)}M${f(ax)} ${f(at)}L${f(ax + 1.8)} ${f(at - 1.8)}L${f(ax + aw + 1.8)} ${f(at - 1.8)}L${f(ax + aw)} ${f(at)}`, 0.8);

  // ——— la torre de Zoma, algo apartada del conjunto (en el hombro del cerro, de composición)
  s += torreon(60, 10, -40, -14.5, { amp: 2.6 });
  s += windowSlit(63.2, -34, 1.1, 3.8);

  // ——— caserío al pie del cerro (de composición)
  for (const [x, y, w, h] of [[-50, 0, 8, 6], [-41.5, 1, 7.4, 5.4], [-12, 1, 8, 6.4], [-3, 1.5, 7, 5.6], [40, 1, 8, 6], [49, 1.5, 7, 5.4]]) {
    const roofH = w * 0.32, yb = y;
    s += wash(rect(x, yb - h, w, h), PAL.wall, 0.95) + shade(x, yb - h, w, h, 0.35, PAL.stoneDark, 0.3);
    s += wash(`M${f(x - 0.6)} ${f(yb - h)}L${f(x + w / 2)} ${f(yb - h - roofH)}L${f(x + w + 0.6)} ${f(yb - h)}Z`, PAL.roof, 0.9);
    s += ink(rect(x, yb - h, w, h), 0.6) + ink(`M${f(x - 0.6)} ${f(yb - h)}L${f(x + w / 2)} ${f(yb - h - roofH)}L${f(x + w + 0.6)} ${f(yb - h)}`, 0.6);
    s += inkFill(rect(x + w * 0.2, yb - h * 0.75, w * 0.16, h * 0.22)) + inkFill(rect(x + w * 0.6, yb - h * 0.42, w * 0.18, h * 0.42));
  }
  for (const [x, y, sc, k] of [[-66, 0, 1, 61], [-26, 1, 0.9, 62], [22, 0.5, 0.95, 63], [64, 0, 1, 64]]) s += roundTree(x, y, sc, k);
  s += wash('M-80 3Q-40 0 0 2Q40 0 80 3Q40 6 0 5.5Q-40 6 -80 3Z', PAL.green, 0.5);

  return { body: s, w: 150, h: 90 };
}
