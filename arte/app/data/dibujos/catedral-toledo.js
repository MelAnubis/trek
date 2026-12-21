// Catedral de Toledo — dibujo propio de #ESTODOBAJADA · Arte
// Catedral Primada de Santa María, vista desde la plaza del Ayuntamiento (fachada occidental):
// · Piedra blanca de las canteras de Olihuelas.
// · Fachada con tres portadas: a la izquierda la del Infierno (o de la Torre), en el centro la
//   del Perdón, mayor, y a la derecha la del Juicio Final (o de los Escribanos). Remodelada en el
//   s. XVIII (Eugenio López Durango) por la mala calidad de la piedra.
// · Torre en el ángulo norte (izquierda): base cuadrada y cuerpos superpuestos (Alvar Martínez),
//   cuerpo octogonal (Hanequin de Bruselas) y flecha de pizarra con tres coronas, a modo de tiara
//   papal; unos 92 m.
// · En el ángulo sur (derecha), en el arranque de la segunda torre que no se llegó a construir,
//   la capilla Mozárabe: planta cuadrada bajo cúpula octogonal de ocho paños con linterna
//   (Jorge Manuel Theotocópuli, terminada en 1631).
// · Tímpano del Perdón: la Virgen impone la casulla a san Ildefonso.
// · Cuerpo alto central (Eugenio López Durango, 1775–1787; escultura de Mariano Salvatierra y
//   otros en piedra blanca de Colmenar): la Última Cena y santos en hornacinas, a buena altura,
//   que tapan en parte el gran rosetón; lo corona un frontón de líneas herrerianas con tres
//   pirámides rematadas en bolas en sus ángulos.
// No confirmado y por eso simplificado o de composición: proporciones y número exacto de cuerpos
// de la torre, vanos y pináculos, número de hornacinas y de figuras de la Cena, la escultura de
// los tímpanos laterales (las fuentes no coinciden), las galerías de columnas jónicas sobre las
// portadas laterales y la estatua de «la Religión» que remataría el conjunto (cada una la cita
// una sola fuente: no se dibujan); la nave y el tejado de detrás no se dibujan.
// Fuentes: es.wikipedia (vía ninos.kiddle.co, Catedral de Toledo), urbipedia.org (Catedral de
// Santa María de Toledo), catedralprimada.es (Capilla Mozárabe), fuenterrebollo.com (Catedral
// de Toledo), encirclephotos.com (torre norte), realacademiatoledo.es (M. Revuelta, «Obras del
// siglo XVIII en la catedral de Toledo»; «Arte escultórico en la catedral de Toledo»),
// procomun.intef.es y waymarking.com (tímpano de la Puerta del Perdón).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, archDoor, courses, f, ground, ink, inkFill, rect, shade, wash, windowSlit }) {
  const S = { color: '#e9dcb8', dark: '#ab946a', light: '#f8f0dc' }; // piedra blanca
  const sl = '#7f8288', slDark = '#5d6068', gold = '#c9a45a', hole = '#5a4636';

  // pináculo gótico: fuste con aguja y florón
  const pinaculo = (cx, y, h = 7, w = 2.2) => {
    const d = `M${f(cx - w / 2)} ${f(y)}L${f(cx - w / 2)} ${f(y - h * 0.45)}L${f(cx)} ${f(y - h)}L${f(cx + w / 2)} ${f(y - h * 0.45)}L${f(cx + w / 2)} ${f(y)}Z`;
    return wash(d, S.color, 0.9) + ink(d, 0.6) + ink(`M${f(cx)} ${f(y - h)}l0 -1.4`, 0.6);
  };
  // ventana apuntada con parteluz
  const ojiva = (cx, y, w, h) => {
    const x = cx - w / 2;
    const d = `M${f(x)} ${f(y + h)}L${f(x)} ${f(y + w * 0.5)}Q${f(x)} ${f(y)} ${f(cx)} ${f(y - w * 0.2)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + w * 0.5)}L${f(x + w)} ${f(y + h)}Z`;
    return inkFill(d, hole) + ink(`M${f(cx)} ${f(y + h)}L${f(cx)} ${f(y + w * 0.4)}`, 0.45, 0.8);
  };
  // portada abocinada: arquivoltas apuntadas concéntricas alrededor de la puerta
  const portada = (cx, w, h, n, ildefonso = false) => {
    let s = '';
    for (let i = n; i >= 1; i--) {
      const ww = w + i * 2.4, hh = h + i * 2.2, x = cx - ww / 2;
      const d = `M${f(x)} 0L${f(x)} ${f(-hh + ww / 2)}Q${f(x)} ${f(-hh)} ${f(cx)} ${f(-hh - ww * 0.18)}Q${f(x + ww)} ${f(-hh)} ${f(x + ww)} ${f(-hh + ww / 2)}L${f(x + ww)} 0`;
      s += wash(d + 'Z', i % 2 ? S.light : S.color, 0.55) + ink(d, 0.5, 0.75);
    }
    // tímpano y puerta adintelada
    const t = `M${f(cx - w / 2)} ${f(-h * 0.58)}L${f(cx - w / 2)} ${f(-h + w / 2)}Q${f(cx - w / 2)} ${f(-h)} ${f(cx)} ${f(-h - w * 0.18)}Q${f(cx + w / 2)} ${f(-h)} ${f(cx + w / 2)} ${f(-h + w / 2)}L${f(cx + w / 2)} ${f(-h * 0.58)}Z`;
    s += wash(t, S.dark, 0.35) + ink(t, 0.6);
    if (ildefonso) {
      // la Virgen, sentada y con halo, impone la casulla a san Ildefonso, arrodillado ante ella
      const vx = cx - w * 0.16, by = -h * 0.6;
      s += wash(`M${f(vx - 1.5)} ${f(by)}L${f(vx - 0.9)} ${f(by - 3.2)}L${f(vx + 0.9)} ${f(by - 3.2)}L${f(vx + 1.6)} ${f(by)}Z`, S.light, 0.8);
      s += ink(`M${f(vx - 1.5)} ${f(by)}L${f(vx - 0.9)} ${f(by - 3.2)}L${f(vx + 0.9)} ${f(by - 3.2)}L${f(vx + 1.6)} ${f(by)}`, 0.42, 0.8);
      s += ink(`M${f(vx - 0.55)} ${f(by - 3.9)}a.6 .6 0 1 0 1.1 0a.6 .6 0 1 0 -1.1 0`, 0.4, 0.85) + ink(`M${f(vx - 1.1)} ${f(by - 3.9)}a1.1 1.1 0 0 1 2.2 0`, 0.3, 0.6);
      const ix = cx + w * 0.24;
      s += wash(`M${f(ix - 1.4)} ${f(by)}L${f(ix - 0.6)} ${f(by - 2.2)}L${f(ix + 0.8)} ${f(by - 2.2)}L${f(ix + 1.2)} ${f(by)}Z`, S.dark, 0.45);
      s += ink(`M${f(ix - 1.4)} ${f(by)}L${f(ix - 0.6)} ${f(by - 2.2)}L${f(ix + 0.8)} ${f(by - 2.2)}L${f(ix + 1.2)} ${f(by)}`, 0.42, 0.8);
      s += ink(`M${f(ix - 0.75)} ${f(by - 2.7)}a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0`, 0.4, 0.85);
      // la casulla, tendida desde las manos de la Virgen sobre los hombros del santo
      s += ink(`M${f(vx + 0.9)} ${f(by - 2.6)}Q${f(cx + w * 0.05)} ${f(by - 3.6)} ${f(ix - 0.5)} ${f(by - 2.3)}`, 0.4, 0.8);
    } else {
      s += ink(`M${f(cx - w * 0.3)} ${f(-h * 0.68)}l0 -${f(h * 0.14)}M${f(cx)} ${f(-h * 0.66)}l0 -${f(h * 0.2)}M${f(cx + w * 0.3)} ${f(-h * 0.68)}l0 -${f(h * 0.14)}`, 0.45, 0.6);
    }
    s += inkFill(rect(cx - w / 2, -h * 0.58, w, h * 0.58), PAL.door);
    s += ink(`M${f(cx)} 0L${f(cx)} ${f(-h * 0.58)}`, 0.5, 0.7);
    return s;
  };

  let s = ground(150);

  // ——— capilla Mozárabe (derecha): arranque de torre cuadrado, tambor y cúpula octogonal
  {
    const x = 32, w = 26, top = -46;
    s += wash(rect(x, top, w, -top), S.color) + shade(x, top, w, -top, 0.4, S.dark, 0.38) + courses(x, top, w, -top, 4.4, 0.18);
    s += ink(rect(x, top, w, -top)) + ink(`M${x} ${top + 4}l${w} 0`, 0.6, 0.8);
    s += ojiva(x + w / 2, -32, 4.6, 11);
    for (const cx of [x + 1, x + w - 1]) s += pinaculo(cx, top, 6, 2);
    // tambor octogonal: tres caras visibles
    const tx = x + 4, tw = w - 8, tt = top - 10;
    s += wash(rect(tx, tt, tw, 10), S.color) + shade(tx, tt, tw, 10, 0.3, S.dark, 0.45);
    s += ink(rect(tx, tt, tw, 10)) + ink(`M${f(tx + tw * 0.25)} ${tt}l0 10M${f(tx + tw * 0.75)} ${tt}l0 10`, 0.55, 0.8);
    for (const cx of [tx + tw * 0.5, tx + tw * 0.12, tx + tw * 0.88]) s += inkFill(`M${f(cx - 0.9)} ${tt + 7.5}l0 -3.5q.9 -1.6 1.8 0l0 3.5Z`, hole);
    // cúpula de ocho paños: perfil apuntado con nervios
    const cx = x + w / 2, dh = 16;
    const dome = `M${f(tx - 0.6)} ${tt}Q${f(tx)} ${f(tt - dh * 0.95)} ${f(cx)} ${f(tt - dh)}Q${f(tx + tw)} ${f(tt - dh * 0.95)} ${f(tx + tw + 0.6)} ${tt}Z`;
    s += wash(dome, sl, 0.85) + wash(`M${f(cx + tw * 0.25)} ${tt}Q${f(cx + tw * 0.25)} ${f(tt - dh * 0.8)} ${f(cx)} ${f(tt - dh)}Q${f(tx + tw)} ${f(tt - dh * 0.95)} ${f(tx + tw + 0.6)} ${tt}Z`, slDark, 0.45);
    s += ink(dome) + ink(`M${f(cx - tw * 0.25)} ${tt}Q${f(cx - tw * 0.25)} ${f(tt - dh * 0.8)} ${f(cx)} ${f(tt - dh)}M${f(cx + tw * 0.25)} ${tt}Q${f(cx + tw * 0.25)} ${f(tt - dh * 0.8)} ${f(cx)} ${f(tt - dh)}`, 0.6, 0.85);
    // linterna con cupulín y cruz
    const ly = tt - dh;
    s += wash(rect(cx - 2.2, ly - 6, 4.4, 6), S.color) + ink(rect(cx - 2.2, ly - 6, 4.4, 6), 0.7) + inkFill(rect(cx - 0.6, ly - 4.8, 1.2, 3), hole);
    s += wash(`M${f(cx - 2.8)} ${f(ly - 6)}Q${f(cx)} ${f(ly - 10.5)} ${f(cx + 2.8)} ${f(ly - 6)}Z`, sl, 0.9) + ink(`M${f(cx - 2.8)} ${f(ly - 6)}Q${f(cx)} ${f(ly - 10.5)} ${f(cx + 2.8)} ${f(ly - 6)}Z`, 0.7);
    s += ink(`M${f(cx)} ${f(ly - 9.4)}L${f(cx)} ${f(ly - 15)}M${f(cx - 1.6)} ${f(ly - 13)}l3.2 0`, 0.8);
  }

  // ——— fachada occidental: tres calles separadas por contrafuertes
  {
    const x = -32, w = 64, top = -50;
    s += wash(rect(x, top, w, -top), S.color) + shade(x, top, w, -top, 0.22, S.dark, 0.22);
    s += courses(x, top, w, -top, 4.8, 0.15) + ink(rect(x, top, w, -top));
    // cuerpo alto: friso de arquillos y crestería de pináculos
    for (const [a, b] of [[x, -12.5], [12.5, x + w]]) {
      s += ink(`M${a} ${top + 7}L${b} ${top + 7}M${a} ${top + 9.5}L${b} ${top + 9.5}`, 0.6, 0.8);
      const n = Math.round((b - a - 2) / 3.9);
      s += ink(Array.from({ length: n }, (_, i) => `M${f(a + 1 + i * 3.9)} ${top + 7}l0 -3q1.4 -2 2.8 0l0 3`).join(''), 0.42, 0.7);
    }
    for (const px of [-24, -16, 16, 24]) s += pinaculo(px, top, 5.2, 1.8);
    // cuerpo alto central de Durango: se alza sobre la calle del Perdón y acaba en frontón
    {
      const bx = -12.5, bw = 25, bt = -62;
      s += wash(rect(bx, bt, bw, -bt + top), S.color) + shade(bx, bt, bw, -bt + top, 0.3, S.dark, 0.25);
      s += courses(bx, bt, bw, -bt + top, 4.8, 0.15) + ink(`M${bx} ${top}L${bx} ${bt}L${bx + bw} ${bt}L${bx + bw} ${top}`);
      // cornisa y frontón triangular de líneas herrerianas
      const fr = `M${bx - 1.2} ${bt}L0 ${bt - 8.5}L${bx + bw + 1.2} ${bt}Z`;
      s += wash(fr, S.light, 0.85) + ink(fr, 0.85) + ink(`M${bx - 1.2} ${bt + 1.3}L${bx + bw + 1.2} ${bt + 1.3}`, 0.6);
      s += ink(`M${bx + 3.4} ${bt - 0.9}L0 ${bt - 6.3}L${bx + bw - 3.4} ${bt - 0.9}Z`, 0.4, 0.7);
      // tres pirámides con bola en los ángulos del frontón
      for (const [px, py] of [[bx - 0.6, bt], [0, bt - 8.5], [bx + bw + 0.6, bt]]) {
        const pd = `M${f(px - 1.3)} ${f(py)}L${f(px)} ${f(py - 5.2)}L${f(px + 1.3)} ${f(py)}Z`;
        s += wash(pd, S.color, 0.9) + ink(pd, 0.55) + ink(`M${f(px - 0.7)} ${f(py - 5.9)}a.7 .7 0 1 0 1.4 0a.7 .7 0 1 0 -1.4 0`, 0.55);
      }
    }
    // gran rosetón, tapado en parte por el grupo de la Cena
    const ry = -45, rr = 6.6;
    s += `<circle cx="0" cy="${ry}" r="${rr}" fill="${hole}" fill-opacity=".7"/>` + ink(`M${-rr - 1.1} ${ry}a${rr + 1.1} ${rr + 1.1} 0 1 0 ${2 * rr + 2.2} 0a${rr + 1.1} ${rr + 1.1} 0 1 0 ${-2 * rr - 2.2} 0`, 0.7) + ink(`M${-rr} ${ry}a${rr} ${rr} 0 1 0 ${2 * rr} 0a${rr} ${rr} 0 1 0 ${-2 * rr} 0`, 0.8);
    s += ink(Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `M${f(Math.cos(a) * 1.7)} ${f(ry + Math.sin(a) * 1.7)}L${f(Math.cos(a) * rr)} ${f(ry + Math.sin(a) * rr)}`; }).join(''), 0.38, 0.8);
    s += ink(`M-1.7 ${ry}a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0`, 0.5);
    // la Última Cena y santos en hornacinas, sobre la portada del Perdón
    {
      const yb = -30, yt = -39.5, xl = -10.5, xr = 10.5;
      s += wash(rect(xl - 0.6, yt - 0.8, xr - xl + 1.2, yb - yt + 0.8), S.light, 0.95) + ink(rect(xl - 0.6, yt - 0.8, xr - xl + 1.2, yb - yt + 0.8), 0.6);
      // hornacinas laterales con un santo cada una
      for (const nx of [-8.6, -5.6, 5.6, 8.6]) {
        const nd = `M${f(nx - 1.1)} ${yb}L${f(nx - 1.1)} ${f(yt + 1.8)}Q${f(nx)} ${f(yt + 0.4)} ${f(nx + 1.1)} ${f(yt + 1.8)}L${f(nx + 1.1)} ${yb}`;
        s += wash(nd + 'Z', S.dark, 0.4) + ink(nd, 0.45, 0.8);
        s += ink(`M${f(nx)} ${yb}l0 -4.6M${f(nx - 0.45)} ${f(yb - 5.3)}a.45 .45 0 1 0 .9 0a.45 .45 0 1 0 -.9 0M${f(nx - 0.6)} ${yb}l0.6 -4.2l0.6 4.2`, 0.4, 0.8);
      }
      // hornacina central, más ancha: Cristo y los apóstoles tras la mesa
      const cd = `M-3.9 ${yb}L-3.9 ${f(yt + 2.2)}Q0 ${f(yt - 0.4)} 3.9 ${f(yt + 2.2)}L3.9 ${yb}`;
      s += wash(cd + 'Z', S.dark, 0.4) + ink(cd, 0.5, 0.85);
      s += ink(Array.from({ length: 7 }, (_, i) => { const hx = -3 + i; const hy = yb - 4.6 - (i === 3 ? 0.6 : 0); return `M${f(hx - 0.36)} ${f(hy)}a.36 .36 0 1 0 .72 0a.36 .36 0 1 0 -.72 0M${f(hx)} ${f(hy + 0.4)}l0 1.6`; }).join(''), 0.36, 0.8);
      s += wash(rect(-3.6, yb - 2.7, 7.2, 1.4), S.light, 0.9) + ink(`M-3.6 ${yb - 2.7}l7.2 0M-3.3 ${yb - 1.3}l0 1.3M3.3 ${yb - 1.3}l0 1.3`, 0.45, 0.85);
      s += ink(`M${xl - 1} ${yb}L${xr + 1} ${yb}M${xl - 1} ${yt - 0.8}L${xr + 1} ${yt - 0.8}`, 0.65);
    }
    // contrafuertes con retallos y pináculo
    for (const cx of [-31, -12.5, 12.5, 31]) {
      const bw = 4;
      s += wash(rect(cx - bw / 2, top + 4, bw, -top - 4), S.light, 0.7) + shade(cx - bw / 2, top + 4, bw, -top - 4, 0.45, S.dark, 0.35);
      s += ink(rect(cx - bw / 2, top + 4, bw, -top - 4), 0.75) + ink(`M${f(cx - bw / 2)} -18l${bw} 0M${f(cx - bw / 2)} -34l${bw} 0`, 0.5, 0.7);
      s += pinaculo(cx, top + 4, 9, bw);
    }
    // portadas: Infierno (izq.), Perdón (centro, mayor) y Juicio Final (dcha.)
    s += portada(-22, 6, 13.5, 3);
    s += portada(0, 8.2, 15, 4, true);
    s += portada(22, 6, 13.5, 3);
    // estatuas en las jambas del Perdón
    s += ink([-10.8, -8.9, 8.9, 10.8].map((xx) => `M${f(xx)} -6l0 -5.5M${f(xx - 0.5)} -11.5a.6 .6 0 1 0 1 0`).join(''), 0.45, 0.75);
  }

  // ——— torre (izquierda)
  {
    const x = -58, w = 26, cx = x + w / 2;
    s += wash(rect(x, -88, w, 88), S.color) + shade(x, -88, w, 88, 0.36, S.dark, 0.36);
    s += courses(x, -88, w, 88, 4.4, 0.18) + ink(rect(x, -88, w, 88));
    // cuerpos marcados por impostas
    for (const y of [-26, -46, -66, -88]) s += ink(`M${x - 0.6} ${y}l${w + 1.2} 0M${x - 0.6} ${y + 1.6}l${w + 1.2} 0`, 0.55, 0.8);
    // esquinas con contrafuertes
    for (const bx of [x, x + w - 3]) s += wash(rect(bx, -88, 3, 88), S.light, 0.45) + ink(`M${bx + 3 * (bx === x ? 1 : 0)} 0L${bx + 3 * (bx === x ? 1 : 0)} -88`, 0.45, 0.7);
    // vanos por cuerpo
    s += windowSlit(cx - 0.8, -18) + windowSlit(cx - 0.8, -40);
    s += ojiva(cx - 4.5, -62, 4, 11) + ojiva(cx + 4.5, -62, 4, 11);
    s += ojiva(cx - 4.5, -83, 4, 13) + ojiva(cx + 4.5, -83, 4, 13);
    // crestería del cuerpo cuadrado con pináculos de esquina
    s += ink(Array.from({ length: 8 }, (_, i) => `M${f(x + 1 + i * 3.1)} -88l0 -2.4q1.2 -1.8 2.4 0l0 2.4`).join(''), 0.42, 0.75);
    for (const px of [x + 1.5, x + w - 1.5]) s += pinaculo(px, -88, 11, 3);
    // cuerpo octogonal: tres caras visibles, ventanales y pináculos
    const ox = cx - 8, ow = 16, ot = -110;
    s += wash(rect(ox, ot, ow, 22), S.color) + shade(ox, ot, ow, 22, 0.34, S.dark, 0.42);
    s += ink(rect(ox, ot, ow, 22)) + ink(`M${f(ox + 4)} ${ot}l0 22M${f(ox + ow - 4)} ${ot}l0 22`, 0.55, 0.8);
    s += ojiva(cx, ot + 6, 4.2, 12) + ojiva(ox + 2, ot + 9, 2, 9) + ojiva(ox + ow - 2, ot + 9, 2, 9);
    s += ink(`M${ox - 0.6} ${ot}l${ow + 1.2} 0`, 0.7);
    for (const px of [ox + 0.4, ox + 4, ox + ow - 4, ox + ow - 0.4]) s += pinaculo(px, ot, 7, 1.8);
    // flecha de pizarra con tres coronas (tiara)
    const fb = ot, ft = -150;
    const flecha = `M${f(cx - 6.5)} ${fb}L${f(cx)} ${ft}L${f(cx + 6.5)} ${fb}Z`;
    s += wash(flecha, sl, 0.88) + wash(`M${f(cx)} ${fb}L${f(cx)} ${ft}L${f(cx + 6.5)} ${fb}Z`, slDark, 0.45) + ink(flecha);
    for (const [y, hw] of [[-117, 5.6], [-127, 4.1], [-137, 2.7]]) {
      const n = 4, st = (2 * hw) / n;
      s += wash(rect(cx - hw - 0.6, y - 0.2, 2 * hw + 1.2, 2.6), gold, 0.9) + ink(rect(cx - hw - 0.6, y - 0.2, 2 * hw + 1.2, 2.6), 0.55);
      s += ink(`M${f(cx - hw - 0.6)} ${y}` + Array.from({ length: n }, () => `l${f(st / 2 + 0.15)} -3.6l${f(st / 2 + 0.15)} 3.6`).join(''), 0.65);
    }
    s += ink(`M${f(cx)} ${ft}L${f(cx)} ${ft - 7}M${f(cx - 2.2)} ${ft - 4.6}l4.4 0`, 0.9);
  }
  return { body: s, w: 150, h: 160 };
}
