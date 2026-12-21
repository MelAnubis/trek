// La Redonda (Logroño) — dibujo propio de #ESTODOBAJADA · Arte
// Concatedral de Santa María de la Redonda, fachada de los pies (oeste), vista desde la plaza.
// · Las «gemelas»: torres barrocas de Martín de Beratúa (1748–1762), sobre el modelo de la de
//   Santo Tomás de Haro. Alto fuste hermético de cubos superpuestos y sobrios, el más alto
//   enmarcado por doble pilastra; encima, el campanario rico, con vanos de medio punto, frontones
//   rotos y óculos, y el remate con linterna cargada de pináculos y bolas.
// · Entre ellas, la fachada en hornacina trazada por Juan Bautista Arbaiza (1742): gran nicho
//   cubierto con bóveda de horno (relieves de los cuatro evangelistas, cuatro ángeles y el Padre
//   Eterno) que cobija un retablo de piedra de tres cuerpos y siete calles, encuadrado por
//   esbeltas columnas corintias y cerrado abajo por una verja.
// · Nidos de cigüeña en lo alto de las torres (las fuentes los citan como su rasgo más visible
//   desde la calle).
// El campanario es ochavado («de estructura octogonal», viajerosdelarteensanturtzi.blogspot.com;
// Barrio Loza dice que el de Briones, con su ochavada sala de campanas, es «todo como en La Redonda»).
// No confirmado y por eso de composición: proporciones, número de cubos del fuste (se dibujan
// tres), la forma exacta del chapitel bajo la linterna y el color de la piedra.
// La de San Pablo (sur, a la derecha) es algo más alta que la de San Pedro (norte, a la izquierda):
// 58,15 m frente a 56 m (nuevecuatrouno.com, 2025; viajerosdelarteensanturtzi.blogspot.com;
// lalentedenestor.com: «la de la cara norte, torre de San Pedro, es algo menor que la del sur, de
// San Pablo»). En qué cuerpo está la diferencia no lo dicen: se reparte en el fuste.
// Sigue de composición el remate de la fachada.
// Fuentes: J. Á. Barrio Loza, «Martín de Beratua y las torres campanario de La Rioja», Astola 4
// (gerediaga.eus); inspain.org; es.hispanopedia.com (Concatedral de Logroño); campaners.com;
// en.wikipedia.org (Co-Cathedral of Logroño).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, f, ground, ink, inkFill, rect, shade, wash }) {
  const S = { color: '#dcc497', dark: '#a6875a', light: '#f3e6c6' }; // sillería
  const vano = '#4f3e30', relieve = '#8a7354';

  // moldura saliente: banda con dos líneas
  const imposta = (x, w, y, sal = 1.4, h = 2.2) => wash(rect(x - sal, y - h, w + 2 * sal, h), S.light, 0.95) + ink(rect(x - sal, y - h, w + 2 * sal, h), 0.75) + ink(`M${f(x - sal)} ${f(y - h * 0.45)}l${f(w + 2 * sal)} 0`, 0.4, 0.6);
  // arco de medio punto relleno (vano)
  const arco = (cx, yb, w, h, col = vano) => `M${f(cx - w / 2)} ${f(yb)}L${f(cx - w / 2)} ${f(yb - h + w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(cx + w / 2)} ${f(yb - h + w / 2)}L${f(cx + w / 2)} ${f(yb)}Z`;
  // bola sobre pedestal
  const bola = (x, y, r = 1.5) => wash(rect(x - r * 0.8, y - r, r * 1.6, r), S.color) + ink(rect(x - r * 0.8, y - r, r * 1.6, r), 0.55)
    + wash(`M${f(x - r)} ${f(y - r * 2)}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0Z`, S.color) + ink(`M${f(x - r)} ${f(y - r * 2)}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0Z`, 0.6);
  // pináculo: pedestal y aguja con bola
  const pinaculo = (x, y, h = 7, w = 2.2) => {
    const p = `M${f(x - w / 2)} ${f(y)}L${f(x - w / 2)} ${f(y - 2)}L${f(x - w * 0.3)} ${f(y - 2)}L${f(x)} ${f(y - h)}L${f(x + w * 0.3)} ${f(y - 2)}L${f(x + w / 2)} ${f(y - 2)}L${f(x + w / 2)} ${f(y)}Z`;
    return wash(p, S.color) + ink(p, 0.6) + ink(`M${f(x - 0.6)} ${f(y - h - 0.6)}a.6 .6 0 1 0 1.2 0a.6 .6 0 1 0 -1.2 0`, 0.55);
  };
  // frontón roto (dos tramos curvos que no se cierran) con óculo entre ellos
  const fronton = (cx, y, w) => ink(`M${f(cx - w / 2)} ${f(y)}Q${f(cx - w / 2 + 1)} ${f(y - 3.4)} ${f(cx - w * 0.16)} ${f(y - 3.6)}M${f(cx + w / 2)} ${f(y)}Q${f(cx + w / 2 - 1)} ${f(y - 3.4)} ${f(cx + w * 0.16)} ${f(y - 3.6)}`, 0.8);
  const oculo = (cx, cy, r) => inkFill(`M${f(cx - r)} ${f(cy)}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0Z`, vano) + ink(`M${f(cx - r - 0.7)} ${f(cy)}a${r + 0.7} ${r + 0.7} 0 1 0 ${f(2 * r + 1.4)} 0a${r + 0.7} ${r + 0.7} 0 1 0 ${f(-2 * r - 1.4)} 0`, 0.5);

  // ——— una torre gemela
  // alto: lo que crece el fuste (la de San Pablo, al sur, mide 58,15 m y la de San Pedro, 56 m)
  const torre = (cx, nido, alto = 0) => {
    const w = 22, x = cx - w / 2, k = 1 + alto / 92;
    const c1 = -38 * k, c2 = -66 * k, c3 = -92 * k; // remates de los tres cubos del fuste
    let t = '';
    // fuste hermético: tres cubos de sillería con impostas, casi sin vanos
    t += wash(rect(x, c3, w, -c3), S.color) + shade(x, c3, w, -c3, 0.36, S.dark, 0.38);
    t += `<path d="${rect(x + w * 0.1, c3, w * 0.22, -c3)}" fill="${S.light}" fill-opacity=".3" filter="url(#acuarela)"/>`;
    t += courses(x, c3, w, -c3, 3.6, 0.17) + ink(rect(x, c3, w, -c3));
    t += wash(rect(x - 1.2, -4, w + 2.4, 4), S.dark, 0.35) + ink(rect(x - 1.2, -4, w + 2.4, 4), 0.7); // zócalo
    t += imposta(x, w, c1) + imposta(x, w, c2);
    t += inkFill(rect(cx - 0.8, -26 * k, 1.6, 4.4), vano) + inkFill(rect(cx - 0.8, -55 * k, 1.6, 4.4), vano);
    // cubo alto: doble pilastra en cada arista y un pequeño vano con frontón
    for (const px of [x + 0.4, x + 3.2, x + w - 2.6, x + w - 5.4]) t += wash(rect(px, c3 + 1, 2.2, c2 - c3 - 3.2), S.light, 0.7) + ink(rect(px, c3 + 1, 2.2, c2 - c3 - 3.2), 0.45, 0.8);
    t += inkFill(arco(cx, c2 - 8, 3.4, 8), vano) + ink(`M${f(cx - 3)} ${f(c2 - 16.5)}L${f(cx)} ${f(c2 - 18.5)}L${f(cx + 3)} ${f(c2 - 16.5)}`, 0.55);
    t += imposta(x, w, c3, 2, 3);
    // bolas en las esquinas del fuste, al pie del campanario
    t += bola(x - 0.4, c3 - 3) + bola(x + w + 0.4, c3 - 3);
    // campanario ochavado: tres caras vistas, vanos de medio punto, frontones rotos y óculos
    const ow = 17, ox = cx - ow / 2, b1 = c3 - 3, b2 = b1 - 25;
    const lat = ow * 0.24;
    t += wash(rect(ox, b2, ow, b1 - b2), S.color) + shade(ox, b2, ow, b1 - b2, 0.3, S.dark, 0.45);
    t += `<path d="${rect(ox, b2, lat, b1 - b2)}" fill="${S.dark}" fill-opacity=".15" filter="url(#acuarela)"/>`;
    t += ink(rect(ox, b2, ow, b1 - b2)) + ink(`M${f(ox + lat)} ${f(b1)}L${f(ox + lat)} ${f(b2)}M${f(ox + ow - lat)} ${f(b1)}L${f(ox + ow - lat)} ${f(b2)}`, 0.55, 0.85);
    // pilastras en las aristas del octógono
    for (const px of [ox, ox + lat - 0.8, ox + ow - lat - 0.8, ox + ow - 1.6]) t += ink(rect(px, b2 + 1, 1.6, b1 - b2 - 1), 0.35, 0.65);
    t += inkFill(arco(cx, b1 - 3, 6, 15), vano) + ink(arco(cx, b1 - 3, 7.6, 16), 0.5, 0.8);
    t += inkFill(arco(ox + lat / 2, b1 - 4, 2, 11), vano) + inkFill(arco(ox + ow - lat / 2, b1 - 4, 2, 11), vano);
    t += ink(`M${f(cx - 4.4)} ${f(b1 - 3)}l8.8 0`, 0.6) + ink(`M${f(cx - 3)} ${f(b1 - 3)}l0 -2.6M${f(cx + 3)} ${f(b1 - 3)}l0 -2.6`, 0.4, 0.7); // antepecho
    t += fronton(cx, b1 - 19.5, 9) + oculo(cx, b1 - 22, 1.1);
    t += imposta(ox, ow, b2, 1.6, 2.6);
    // pináculos sobre las aristas
    for (const px of [ox - 0.6, ox + lat, ox + ow - lat, ox + ow + 0.6]) t += pinaculo(px, b2 - 2.6, 7.5);
    // cúpula de costillas sobre el campanario
    const d0 = b2 - 2.6, dw = 13, dh = 9;
    const cup = `M${f(cx - dw / 2)} ${f(d0)}Q${f(cx - dw / 2)} ${f(d0 - dh)} ${f(cx)} ${f(d0 - dh)}Q${f(cx + dw / 2)} ${f(d0 - dh)} ${f(cx + dw / 2)} ${f(d0)}Z`;
    t += wash(cup, S.color) + `<path d="M${f(cx)} ${f(d0)}L${f(cx)} ${f(d0 - dh)}Q${f(cx + dw / 2)} ${f(d0 - dh)} ${f(cx + dw / 2)} ${f(d0)}Z" fill="${S.dark}" fill-opacity=".4" filter="url(#acuarela)"/>`;
    t += ink(cup, 0.9) + ink(`M${f(cx - 2.6)} ${f(d0)}Q${f(cx - 2.4)} ${f(d0 - dh * 0.8)} ${f(cx)} ${f(d0 - dh)}M${f(cx + 2.6)} ${f(d0)}Q${f(cx + 2.4)} ${f(d0 - dh * 0.8)} ${f(cx)} ${f(d0 - dh)}`, 0.45, 0.8);
    // linterna con vanitos, bolas y pináculos
    const l0 = d0 - dh + 1, lw = 6, lh = 8;
    t += wash(rect(cx - lw / 2, l0 - lh, lw, lh), S.color) + shade(cx - lw / 2, l0 - lh, lw, lh, 0.4, S.dark, 0.4) + ink(rect(cx - lw / 2, l0 - lh, lw, lh), 0.85);
    t += inkFill(arco(cx, l0 - 1.5, 2, 5), vano);
    t += ink(`M${f(cx - lw / 2 - 1)} ${f(l0 - lh)}l${lw + 2} 0`, 0.8);
    t += pinaculo(cx - lw / 2 - 1.4, l0 + 0.2, 5, 1.6) + pinaculo(cx + lw / 2 + 1.4, l0 + 0.2, 5, 1.6);
    t += bola(cx - lw / 2 - 0.2, l0 - lh, 1) + bola(cx + lw / 2 + 0.2, l0 - lh, 1);
    // cupulín, bola y veleta con cruz
    const k0 = l0 - lh, kc = `M${f(cx - 2.6)} ${f(k0)}Q${f(cx - 2.4)} ${f(k0 - 4)} ${f(cx)} ${f(k0 - 4.4)}Q${f(cx + 2.4)} ${f(k0 - 4)} ${f(cx + 2.6)} ${f(k0)}Z`;
    t += wash(kc, S.color) + ink(kc, 0.75);
    t += ink(`M${f(cx - 0.8)} ${f(k0 - 5.2)}a.8 .8 0 1 0 1.6 0a.8 .8 0 1 0 -1.6 0M${f(cx)} ${f(k0 - 6)}l0 -6.5M${f(cx - 1.8)} ${f(k0 - 10)}l3.6 0`, 0.8);
    t += ink(`M${f(cx)} ${f(k0 - 8)}l3.4 0.6l-0.6 1.2l-2.8 -0.4`, 0.5);
    if (nido) {
      // nido de cigüeña sobre la cornisa del campanario, con su cigüeña
      const nx = nido * (ow / 2 - 2) + cx, ny = b2 - 2.6;
      t += wash(`M${f(nx - 4)} ${f(ny)}Q${f(nx)} ${f(ny + 1)} ${f(nx + 4)} ${f(ny)}L${f(nx + 3.4)} ${f(ny - 2)}L${f(nx - 3.4)} ${f(ny - 2)}Z`, '#8a6a44') + ink(`M${f(nx - 4)} ${f(ny)}Q${f(nx)} ${f(ny + 1)} ${f(nx + 4)} ${f(ny)}M${f(nx - 3.4)} ${f(ny - 2)}l6.8 0M${f(nx - 3)} ${f(ny - 1)}l2 -0.8l1.6 0.9l2 -0.9`, 0.55);
      const bird = `M${f(nx - 1.6)} ${f(ny - 2)}Q${f(nx - 2.2)} ${f(ny - 5)} ${f(nx)} ${f(ny - 5.4)}Q${f(nx + 1.6)} ${f(ny - 5)} ${f(nx + 1.2)} ${f(ny - 2)}Z`;
      t += wash(bird, '#f6f1e6', 0.95) + ink(bird, 0.55) + ink(`M${f(nx + 0.2)} ${f(ny - 5.4)}l0.4 -2.6`, 0.5) + ink(`M${f(nx + 0.6)} ${f(ny - 8.3)}l2.6 0.9`, 0.5) + wash(`M${f(nx + 0.6)} ${f(ny - 8.4)}l2.6 0.9l-2.6 -0.2Z`, PAL.roof);
      t += wash(`M${f(nx)} ${f(ny - 4.6)}Q${f(nx + 1.8)} ${f(ny - 3.6)} ${f(nx + 1.2)} ${f(ny - 2)}L${f(nx)} ${f(ny - 2.4)}Z`, PAL.ink, 0.6);
    }
    return t;
  };

  let s = ground(150);
  // tejado de la nave gótica asomando detrás de la fachada
  s += wash('M-37 -70L0 -82L37 -70Z', PAL.roof, 0.7) + ink('M-37 -70L0 -82L37 -70', 0.75);
  // ——— muro de la fachada en hornacina
  const fw = 37, fh = 72;
  s += wash(rect(-fw, -fh, 2 * fw, fh), S.color) + shade(-fw, -fh, 2 * fw, fh, 0.22, S.dark, 0.22) + courses(-fw, -fh, 2 * fw, fh, 4.6, 0.15);
  s += ink(rect(-fw, -fh, 2 * fw, fh)) + imposta(-fw, 2 * fw, -fh, 1, 2.6);
  s += wash(rect(-fw - 1, -4, 2 * fw + 2, 4), S.dark, 0.3);
  // gran nicho con bóveda de horno
  const nr = 23, ns = -44;
  const nicho = `M${-nr} 0L${-nr} ${ns}A${nr} ${nr} 0 0 1 ${nr} ${ns}L${nr} 0Z`;
  s += wash(nicho, '#b9996a', 0.95);
  // sombra honda de la bóveda (más oscura arriba) y su arista interior
  s += wash(`M${-nr} ${ns}A${nr} ${nr} 0 0 1 ${nr} ${ns}L${nr - 3} ${ns + 3}A${nr - 3} ${nr - 6} 0 0 0 ${-nr + 3} ${ns + 3}Z`, S.dark, 0.55);
  s += wash(`M${-nr + 3} ${ns + 3}A${nr - 3} ${nr - 6} 0 0 1 ${nr - 3} ${ns + 3}L${nr - 3} -14L${-nr + 3} -14Z`, S.dark, 0.18);
  // casetones de la bóveda con los relieves: evangelistas, ángeles y el Padre Eterno al centro
  const cR = (a, k) => [-Math.cos(a) * (nr - 3 - k), ns + 3 - Math.sin(a) * (nr - 6 - k * 0.7)];
  s += ink(Array.from({ length: 8 }, (_, i) => { const a = Math.PI * (i + 1) / 9; const [x0, y0] = cR(a, 0); return `M${f(x0)} ${f(y0)}L${f(-Math.cos(a) * nr)} ${f(ns - Math.sin(a) * nr)}`; }).join('')
    + `M${-nr + 3} ${ns + 3}A${nr - 3} ${nr - 6} 0 0 1 ${nr - 3} ${ns + 3}`, 0.5, 0.8);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (i + 0.5) / 9, [x0, y0] = cR(a, -2.6);
    s += inkFill(`M${f(x0 - 0.9)} ${f(y0 + 0.9)}a.9 1.1 0 1 0 1.8 0a.9 1.1 0 1 0 -1.8 0Z`, relieve);
  }
  s += inkFill(`M-2.2 ${ns - 4}a2.2 2.6 0 1 0 4.4 0a2.2 2.6 0 1 0 -4.4 0Z`, relieve) + ink(`M-3.4 ${ns - 4}a3.4 3.8 0 1 0 6.8 0a3.4 3.8 0 1 0 -6.8 0`, 0.5, 0.8);
  // retablo de piedra: tres cuerpos y siete calles con hornacinas e imágenes
  const rx = nr - 3, cuerpos = [-14, -27, -38.5, ns + 3];
  s += ink(cuerpos.map((y) => `M${-rx} ${y}L${rx} ${y}`).join(''), 0.65, 0.85);
  for (let i = 1; i < 7; i++) { const x = -rx + (i * 2 * rx) / 7; s += ink(`M${f(x - 0.5)} -14L${f(x - 0.5)} ${ns + 3}M${f(x + 0.5)} -14L${f(x + 0.5)} ${ns + 3}`, 0.4, 0.7); }
  for (let k = 0; k < 3; k++) {
    const yb = cuerpos[k] - 1.2, hh = cuerpos[k] - cuerpos[k + 1] - 3;
    for (let i = 0; i < 7; i++) {
      const x = -rx + ((i + 0.5) * 2 * rx) / 7, hw = i === 3 ? 1.9 : 1.4;
      s += inkFill(arco(x, yb, 2 * hw, hh), '#7d6649');
      s += wash(`M${f(x - hw * 0.5)} ${f(yb)}L${f(x - hw * 0.4)} ${f(yb - hh * 0.6)}Q${f(x)} ${f(yb - hh * 0.85)} ${f(x + hw * 0.4)} ${f(yb - hh * 0.6)}L${f(x + hw * 0.5)} ${f(yb)}Z`, S.light, 0.75);
    }
  }
  // esbeltas columnas corintias que encuadran la hornacina
  for (const cx of [-nr - 3, nr + 3]) {
    s += wash(rect(cx - 1.6, -50, 3.2, 46), S.light, 0.95) + shade(cx - 1.6, -50, 3.2, 46, 0.4, S.dark, 0.3) + ink(rect(cx - 1.6, -50, 3.2, 46), 0.7);
    s += ink(`M${cx - 2.4} -4l4.8 0M${cx - 2.2} -6l4.4 0`, 0.6);
    s += ink(`M${cx - 2.6} -50l5.2 0M${cx - 2.6} -50q0 -2.4 -0.8 -3.2M${cx + 2.6} -50q0 -2.4 0.8 -3.2M${cx - 1.6} -50q0.4 -2 0 -3M${cx + 1.6} -50q-0.4 -2 0 -3M${cx - 3.4} -53.6l6.8 0`, 0.55);
  }
  // entablamento curvo sobre la hornacina, con escudo en la clave
  s += ink(`M${-nr - 6} ${ns - nr + 1}Q0 ${ns - nr - 9} ${nr + 6} ${ns - nr + 1}`, 0.85);
  s += wash('M-2.6 -69l5.2 0l0 3.6q0 2.6 -2.6 3.4q-2.6 -0.8 -2.6 -3.4Z', S.light, 0.95) + ink('M-2.6 -69l5.2 0l0 3.6q0 2.6 -2.6 3.4q-2.6 -0.8 -2.6 -3.4Z', 0.6);
  // puerta y alta verja de hierro que cierra la hornacina
  s += inkFill(arco(0, 0, 9, 12), PAL.door);
  s += ink(`M${-nr + 0.5} -13L${nr - 0.5} -13M${-nr + 0.5} -1.5L${nr - 0.5} -1.5` + Array.from({ length: 23 }, (_, i) => `M${f(-nr + 1 + i * ((2 * nr - 2) / 22))} 0l0 -14.5`).join(''), 0.45, 0.9);
  s += ink(Array.from({ length: 23 }, (_, i) => `M${f(-nr + 1 + i * ((2 * nr - 2) / 22) - 0.5)} -14.3l0.5 -1.2l0.5 1.2`).join(''), 0.4, 0.8);

  // ——— las gemelas
  // San Pedro (norte) a la izquierda y San Pablo (sur), algo más alta, a la derecha
  s += torre(-48, 1) + torre(48, -1, (58.15 / 56 - 1) * 150);
  void R;
  return { body: s, w: 150, h: 168 };
}
