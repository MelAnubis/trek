// Catedral de Santa María de Girona — dibujo propio de #ESTODOBAJADA · Arte
// Vista desde la plaza de la Catedral, al pie de la escalinata:
// · Escalinata barroca de noventa peldaños (finales del s. XVII), en tres tramos, con
//   balaustrada de piedra a los lados.
// · Fachada barroca (proyecto de Pere Costa, 1730; terminada en el s. XX): unos 41 m de alto por
//   19 de ancho, muro liso con portada a modo de retablo de tres cuerpos y tres calles, con
//   columnas pareadas entre las hornacinas: en el primero, la puerta entre san Pedro y san Pablo;
//   en el segundo, tres hornacinas (la Virgen con el Niño, san Jaime y san José); en el tercero,
//   san Juan Evangelista y san Narciso. A cada lado del último tramo, un balcón con balaustrada
//   (Bartomeu Soriano). Encima, el gran rosetón de 1733 coronado por un frontón peraltado, con las
//   esculturas de la Esperanza y la Caridad; en lo alto, una galería de siete vanos de arco
//   rebajado y la cornisa doble.
// · Campanario nuevo a la derecha de la fachada: torre prismática de planta octogonal, de unos
//   67 m, empezada en 1580 y acabada a partir de 1757 (Agustí Soriano), con cupulino y, en lo
//   alto, el ángel giratorio (el actual, de 1968).
// No confirmado y por eso simplificado o de composición: número y forma de los cuerpos del
// campanario y de sus vanos, el perfil exacto del cupulino, la forma de las columnas, frontones
// y remates del retablo y el diseño de las balaustradas; la nave gótica de detrás, la torre de
// Carlomagno y los edificios vecinos no se dibujan. La composición general sigue la foto de
// Commons «Girona Cathedral 2020.jpg» (vista a través de la acuarela automática).
// Fuentes: ca.wikipedia (Catedral de Girona: Façana principal, Campanar nou, escalinata),
// es.wikipedia (Catedral de Santa María de Gerona), enciclopedia.cat (catedral de Girona:
// noventa peldaños, Pere Costa 1730), campaners.com (campanas y cupulino de la catedral).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, f, ground, ink, inkFill, rect, shade, courses, wash }) {
  const S = { color: '#e3cf9f', dark: '#a88c5a', light: '#f3e6c4' }; // piedra dorada de Girona
  const hole = '#5a4636';
  const P = -20; // rellano alto de la escalinata, al pie de la puerta

  // balaustrada: pasamanos, zócalo y balaustres, con bolas en los extremos
  const balaustrada = (x1, y1, x2, y2, h = 3.2, bolas = true) => {
    let s = wash(`M${f(x1)} ${f(y1)}L${f(x1)} ${f(y1 - h)}L${f(x2)} ${f(y2 - h)}L${f(x2)} ${f(y2)}Z`, S.light, 0.5);
    s += ink(`M${f(x1)} ${f(y1 - h)}L${f(x2)} ${f(y2 - h)}M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, 0.6);
    const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 1.6));
    let d = '';
    for (let i = 1; i < n; i++) {
      const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
      d += `M${f(x)} ${f(y - 0.3)}l0 ${f(-h + 0.7)}`;
    }
    s += ink(d, 0.4, 0.75);
    if (bolas) for (const [x, y] of [[x1, y1], [x2, y2]]) {
      s += wash(rect(x - 0.9, y - h - 1.6, 1.8, h + 1.6), S.color, 0.9) + ink(rect(x - 0.9, y - h - 1.6, 1.8, h + 1.6), 0.55);
      s += ink(`M${f(x - 0.75)} ${f(y - h - 2.3)}a.75 .75 0 1 0 1.5 0a.75 .75 0 1 0 -1.5 0`, 0.55);
    }
    return s;
  };
  // hornacina con una estatua
  const hornacina = (cx, yb, w, h) => {
    const d = `M${f(cx - w / 2)} ${f(yb)}L${f(cx - w / 2)} ${f(yb - h + w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(cx + w / 2)} ${f(yb - h + w / 2)}L${f(cx + w / 2)} ${f(yb)}`;
    let s = wash(d + 'Z', S.dark, 0.45) + ink(d, 0.5, 0.85);
    const hy = yb - h * 0.78;
    s += ink(`M${f(cx - 0.5)} ${f(hy)}a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M${f(cx - 0.8)} ${f(yb - 0.3)}L${f(cx - 0.4)} ${f(hy + 0.7)}L${f(cx + 0.4)} ${f(hy + 0.7)}L${f(cx + 0.8)} ${f(yb - 0.3)}`, 0.42, 0.85);
    return s;
  };
  // pareja de columnas con basa y capitel
  const columnas = (cx, yb, yt) => {
    let s = '';
    for (const dx of [-0.75, 0.75]) {
      const x = cx + dx;
      s += wash(rect(x - 0.45, yt, 0.9, yb - yt), S.light, 0.9) + ink(`M${f(x - 0.45)} ${f(yb)}L${f(x - 0.45)} ${f(yt)}M${f(x + 0.45)} ${f(yb)}L${f(x + 0.45)} ${f(yt)}`, 0.4, 0.8);
    }
    s += ink(`M${f(cx - 1.6)} ${f(yt)}l3.2 0M${f(cx - 1.6)} ${f(yb)}l3.2 0`, 0.55, 0.85);
    return s;
  };

  let s = ground(130);
  const E = 8; // la escalinata sube 8 más: fachada y torre van desplazadas
  s += `<g transform="translate(0 ${-E})">`;

  // ——— campanario octogonal (derecha): tres caras visibles, seis cuerpos, cupulino y ángel
  {
    const x = 24, w = 16, cx = x + w / 2, top = -146;
    const q = 3.6; // caras oblicuas
    s += wash(rect(x, top, w, -top + P), S.color) + shade(x, top, w, -top + P, 0.3, S.dark, 0.4);
    s += `<path d="${rect(x, top, q, -top + P)}" fill="${S.dark}" fill-opacity=".18" filter="url(#acuarela)"/>`;
    s += courses(x, top, w, -top + P, 4.6, 0.15);
    s += ink(`M${x} ${P}L${x} ${top}L${x + w} ${top}L${x + w} ${P}`) + ink(`M${x + q} ${P}L${x + q} ${top}M${x + w - q} ${P}L${x + w - q} ${top}`, 0.55, 0.8);
    // impostas de los seis cuerpos
    const cuerpos = [P, -41, -62, -83, -105, -125, top];
    for (const y of cuerpos.slice(1)) s += ink(`M${x - 0.7} ${y}l${w + 1.4} 0M${x - 0.7} ${y + 1.3}l${w + 1.4} 0`, 0.55, 0.85);
    // vanos: ventanucos abajo; ventanales de arco con campana en los dos cuerpos altos
    for (const y of [-31, -52, -73, -94]) s += inkFill(`M${f(cx - 0.8)} ${y + 3}l0 -4q.8 -1.4 1.6 0l0 4Z`, hole);
    for (const [y0, y1] of [[-105, -125], [-125, top]]) {
      const vh = (y0 - y1) * 0.62, vb = y0 - 3;
      const vw = 4.4;
      s += inkFill(`M${f(cx - vw / 2)} ${f(vb)}L${f(cx - vw / 2)} ${f(vb - vh + vw / 2)}A${vw / 2} ${vw / 2} 0 0 1 ${f(cx + vw / 2)} ${f(vb - vh + vw / 2)}L${f(cx + vw / 2)} ${f(vb)}Z`, hole);
      s += ink(`M${f(cx - 1.3)} ${f(vb - vh * 0.28)}q1.3 -3.4 2.6 0Z`, 0.5) + ink(`M${f(cx)} ${f(vb - vh * 0.28 - 2.6)}l0 -1.2`, 0.4);
      for (const ox of [x + q / 2, x + w - q / 2]) s += inkFill(`M${f(ox - 0.6)} ${f(vb)}l0 ${f(-vh * 0.7)}q.6 -1 1.2 0l0 ${f(vh * 0.7)}Z`, hole);
    }
    // cornisa y balaustrada de coronación
    s += wash(rect(x - 1.2, top - 1.6, w + 2.4, 1.6), S.light, 0.9) + ink(rect(x - 1.2, top - 1.6, w + 2.4, 1.6), 0.7);
    s += balaustrada(x - 0.6, top - 1.6, x + w + 0.6, top - 1.6, 2.6);
    // cupulino octogonal con linterna, cruz de hierro y el ángel
    const cb = top - 1.6, cw = 9;
    const cup = `M${f(cx - cw / 2)} ${f(cb)}Q${f(cx - cw / 2)} ${f(cb - 7)} ${f(cx)} ${f(cb - 8)}Q${f(cx + cw / 2)} ${f(cb - 7)} ${f(cx + cw / 2)} ${f(cb)}Z`;
    s += wash(cup, S.color, 0.9) + wash(`M${f(cx + cw * 0.18)} ${f(cb)}Q${f(cx + cw * 0.18)} ${f(cb - 7)} ${f(cx)} ${f(cb - 8)}Q${f(cx + cw / 2)} ${f(cb - 7)} ${f(cx + cw / 2)} ${f(cb)}Z`, S.dark, 0.4);
    s += ink(cup, 0.8) + ink(`M${f(cx - cw * 0.18)} ${f(cb)}Q${f(cx - cw * 0.18)} ${f(cb - 6.4)} ${f(cx)} ${f(cb - 8)}M${f(cx + cw * 0.18)} ${f(cb)}Q${f(cx + cw * 0.18)} ${f(cb - 6.4)} ${f(cx)} ${f(cb - 8)}`, 0.45, 0.8);
    const ay = cb - 8;
    s += ink(`M${f(cx)} ${f(ay)}l0 -2.2`, 0.7);
    // ángel: cuerpo con túnica, cabeza y alas abiertas
    const by = ay - 2.2;
    s += wash(`M${f(cx - 0.9)} ${f(by)}L${f(cx - 0.4)} ${f(by - 3.6)}L${f(cx + 0.4)} ${f(by - 3.6)}L${f(cx + 0.9)} ${f(by)}Z`, S.dark, 0.7);
    s += ink(`M${f(cx - 0.9)} ${f(by)}L${f(cx - 0.4)} ${f(by - 3.6)}L${f(cx + 0.4)} ${f(by - 3.6)}L${f(cx + 0.9)} ${f(by)}Z`, 0.5);
    s += ink(`M${f(cx - 0.45)} ${f(by - 4.2)}a.45 .45 0 1 0 .9 0a.45 .45 0 1 0 -.9 0`, 0.5);
    s += ink(`M${f(cx - 0.3)} ${f(by - 3.2)}Q${f(cx - 2.6)} ${f(by - 5.6)} ${f(cx - 3)} ${f(by - 3.4)}Q${f(cx - 1.8)} ${f(by - 3)} ${f(cx - 0.4)} ${f(by - 2.4)}M${f(cx + 0.3)} ${f(by - 3.2)}Q${f(cx + 2.6)} ${f(by - 5.6)} ${f(cx + 3)} ${f(by - 3.4)}Q${f(cx + 1.8)} ${f(by - 3)} ${f(cx + 0.4)} ${f(by - 2.4)}`, 0.5);
    s += ink(`M${f(cx + 0.5)} ${f(by - 3)}l1.6 -3.6`, 0.45);
  }

  // ——— fachada: muro liso con la portada-retablo
  {
    const x = -24, w = 48, top = -106;
    s += wash(rect(x, top, w, -top + P), S.color) + shade(x, top, w, -top + P, 0.18, S.dark, 0.22);
    s += courses(x, top, w, -top + P, 5, 0.13) + ink(rect(x, top, w, -top + P));
    // cornisa doble
    s += wash(rect(x - 1, top - 2.4, w + 1, 2.4), S.light, 0.9);
    s += ink(`M${x - 1} ${top}l${w + 1} 0M${x - 1} ${top - 1.2}l${w + 1} 0M${x - 1} ${top - 2.4}l${w + 1} 0`, 0.65);
    // galería de siete vanos de arco rebajado
    for (let i = 0; i < 7; i++) {
      const vx = -15 + i * 5;
      s += inkFill(`M${f(vx - 1.3)} ${top + 7}l0 -3.4q1.3 -1.2 2.6 0l0 3.4Z`, hole);
    }
    s += ink(`M${x + 3} ${top + 8.2}l${w - 6} 0`, 0.45, 0.7);

    // retablo: tres cuerpos entre x = ±13
    const L = -13, Rr = 13;
    const c1 = -43, c2 = -61, c3 = -76;
    s += wash(rect(L, c3, Rr - L, -c3 + P), S.light, 0.55);
    s += ink(rect(L, c3, Rr - L, -c3 + P), 0.6, 0.8);
    for (const y of [c1, c2]) s += wash(rect(L - 0.8, y - 1, Rr - L + 1.6, 1.8), S.light, 0.95) + ink(`M${L - 0.8} ${y + 0.8}l${Rr - L + 1.6} 0M${L - 0.8} ${y - 1}l${Rr - L + 1.6} 0`, 0.6);
    // primer cuerpo: puerta adintelada con frontón curvo, san Pedro y san Pablo
    s += inkFill(rect(-3.4, P - 13, 6.8, 13), PAL.door) + ink(`M0 ${P}L0 ${P - 13}`, 0.5, 0.7);
    s += ink(`M-4.6 ${P - 14}Q0 ${P - 18.4} 4.6 ${P - 14}Z`, 0.55, 0.85);
    s += hornacina(-8.4, P - 3, 3.2, 12) + hornacina(8.4, P - 3, 3.2, 12);
    for (const cx of [-11.4, -5.2, 5.2, 11.4]) s += columnas(cx, P, c1 + 0.8);
    // segundo cuerpo: la Virgen con el Niño, san Jaime y san José
    s += hornacina(0, c1 - 1.5, 4, 14) + hornacina(-8.4, c1 - 2, 3.2, 12) + hornacina(8.4, c1 - 2, 3.2, 12);
    for (const cx of [-11.4, -4.6, 4.6, 11.4]) s += columnas(cx, c1 - 1, c2 + 0.8);
    // tercer cuerpo: san Juan y san Narciso, más estrecho, con aletones
    s += hornacina(-4.8, c2 - 1.5, 3, 11) + hornacina(4.8, c2 - 1.5, 3, 11);
    for (const cx of [-8.2, 0, 8.2]) s += columnas(cx, c2 - 1, c3 + 0.8);
    s += ink(`M-9.6 ${c3}Q-13 ${c3 + 4} -13 ${c2 - 1}M9.6 ${c3}Q13 ${c3 + 4} 13 ${c2 - 1}`, 0.55, 0.85);
    s += ink(`M-10.4 ${c3}l20.8 0`, 0.7);
    // balcones con balaustrada a los lados del último tramo
    for (const [a, b] of [[-22, -13], [13, 22]]) {
      s += wash(rect(a, c2 - 1.4, b - a, 1.4), S.light, 0.9) + ink(rect(a, c2 - 1.4, b - a, 1.4), 0.6);
      s += balaustrada(a, c2 - 1.4, b, c2 - 1.4, 3, false);
      s += inkFill(rect((a + b) / 2 - 1.6, c2 - 9.6, 3.2, 8.2), hole);
    }
    // rosetón de 1733
    const ry = -85, rr = 5.4;
    s += `<circle cx="0" cy="${ry}" r="${rr}" fill="${hole}" fill-opacity=".72"/>`;
    s += ink(`M${-rr - 1.2} ${ry}a${rr + 1.2} ${rr + 1.2} 0 1 0 ${2 * rr + 2.4} 0a${rr + 1.2} ${rr + 1.2} 0 1 0 ${-2 * rr - 2.4} 0`, 0.75) + ink(`M${-rr} ${ry}a${rr} ${rr} 0 1 0 ${2 * rr} 0a${rr} ${rr} 0 1 0 ${-2 * rr} 0`, 0.8);
    s += ink(Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `M${f(Math.cos(a) * 1.5)} ${f(ry + Math.sin(a) * 1.5)}L${f(Math.cos(a) * rr)} ${f(ry + Math.sin(a) * rr)}`; }).join(''), 0.36, 0.8);
    s += ink(`M-1.5 ${ry}a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0`, 0.5);
    // frontón peraltado sin base sobre el rosetón, con decoración vegetal
    s += ink(`M-8.6 ${ry - 3}Q-8.4 ${ry - 9.5} 0 ${ry - 11.5}Q8.4 ${ry - 9.5} 8.6 ${ry - 3}`, 0.8);
    s += ink(`M-7.2 ${ry - 3.4}Q-7 ${ry - 8.4} 0 ${ry - 10}Q7 ${ry - 8.4} 7.2 ${ry - 3.4}`, 0.45, 0.75);
    s += ink(`M-8.6 ${ry - 3}q-1.6 1 -1.2 3M8.6 ${ry - 3}q1.6 1 1.2 3M-1 ${ry - 11.5}q1 -2 2 0`, 0.45, 0.8);
    // la Esperanza y la Caridad, a los lados del rosetón
    for (const ex of [-10.6, 10.6]) {
      const yb = c3 - 0.2;
      s += wash(`M${f(ex - 1)} ${f(yb)}L${f(ex - 0.5)} ${f(yb - 4.2)}L${f(ex + 0.5)} ${f(yb - 4.2)}L${f(ex + 1)} ${f(yb)}Z`, S.light, 0.9);
      s += ink(`M${f(ex - 1)} ${f(yb)}L${f(ex - 0.5)} ${f(yb - 4.2)}L${f(ex + 0.5)} ${f(yb - 4.2)}L${f(ex + 1)} ${f(yb)}M${f(ex - 0.5)} ${f(yb - 4.9)}a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0`, 0.45, 0.85);
    }
  }

  s += '</g>';

  // ——— escalinata de tres tramos con balaustradas
  {
    const P = -20 - E;
    // muros laterales de los rellanos
    for (const sg of [-1, 1]) {
      const d = `M${f(sg * 25)} 0L${f(sg * 25)} ${P + 10}L${f(sg * 40)} ${P + 10}L${f(sg * 40)} 0Z`;
      s += wash(d, S.dark, 0.5) + courses(Math.min(sg * 25, sg * 40), P + 10, 15, -P - 10, 3.4, 0.18) + ink(d, 0.8);
      s += balaustrada(Math.min(sg * 26, sg * 39.5), P + 10, Math.max(sg * 26, sg * 39.5), P + 10, 3);
    }
    // tramos: el de abajo más ancho; entre tramos, rellanos
    const tramos = [[0, -8, 23], [-9.5, -17.5, 20.5], [-19, P, 18]];
    for (const [yb, yt, hw] of tramos) {
      s += wash(rect(-hw, yt, 2 * hw, yb - yt), S.light, 0.75);
      s += `<path d="${rect(-hw, yt, 2 * hw, (yb - yt) * 0.4)}" fill="${S.dark}" fill-opacity=".16" filter="url(#acuarela)"/>`;
      let d = '';
      for (let y = yt + 0.9; y < yb; y += 0.9) d += `M${f(-hw + 0.6)} ${f(y)}L${f(hw - 0.6)} ${f(y)}`;
      s += ink(d, 0.35, 0.6);
    }
    for (const [yb, yt] of [[-8, -9.5], [-17.5, -19]]) s += wash(rect(-24, yt, 48, yb - yt), S.color, 0.8) + ink(`M-24 ${yt}l48 0`, 0.5, 0.8);
    // balaustradas que suben a ambos lados de cada tramo
    for (const [yb, yt, hw] of tramos) for (const sg of [-1, 1]) s += balaustrada(sg * (hw + 1), yb, sg * (hw - 0.4), yt, 3);
  }
  return { body: s, w: 130, h: 173 };
}
