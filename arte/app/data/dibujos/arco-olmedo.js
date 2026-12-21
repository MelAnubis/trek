// Arco de San Miguel (Olmedo) — dibujo propio de #ESTODOBAJADA · Arte
// Una de las dos puertas que se conservan de la muralla de Olmedo (s. XII-XIII), obra
// gótico-mudéjar junto a la iglesia de San Miguel, en el lado sur del recinto.
// Lo que dicen las fuentes y se dibuja:
// - Doble arco de ladrillo: la puerta abre en arco de medio punto, cobijado al exterior por
//   otro más amplio.
// - La obra de ladrillo empieza a la altura del arranque de los arcos, sobre piedra sillar y
//   mampostería.
// - Flanqueada por dos cubos de mampostería, uno cuadrado y otro circular, rematados en
//   dientes de sierra (frisos de esquinillas de ladrillo, como el que remata los lienzos).
// - Lienzos laterales de mampostería y hormigón (mortero).
// - Al fondo, a la derecha del arco (pie de foto de romeartlover.it: «a la izquierda el Arco, a la
//   derecha la torre»; aragonmudejar.com: el arco se abre a la izquierda del hastial y la torre
//   está a los pies del templo), la torre-campanario de San Miguel: cuerpo único de ladrillo de
//   finales del s. XVIII (obras de 1782), planta cuadrada con esquinas redondeadas, levantado
//   sobre un cubo de mampostería de la muralla; en cada lado, dos amplios vanos de medio punto
//   para las campanas entre pilastras adosadas.
// No confirmado y por eso no se dibuja: almenas (ninguna fuente las menciona), escudos o
// inscripciones; el remate o tejado de la torre (ninguna fuente lo describe: se deja la cornisa
// sola) y las campanas; los «tres alargados rehundidos ciegos que cierran a doble vertiente» sobre
// el arco que cita una sola fuente (recorriendoeuropa.es), pendientes de una segunda. Qué cubo
// queda a cada lado tampoco se precisa (aquí el cuadrado a la izquierda, por composición); una
// fuente habla de «cubos rectos». No se sabe si la vista de la torre es desde dentro o fuera.
// Fuentes: romanicodigital.com (Enciclopedia del Románico, Olmedo), recorriendoeuropa.es (Olmedo,
// puertas y murallas), minube.com y lalaviajera.com (Arco de San Miguel), viajesyrutas.es,
// aragonmudejar.com (iglesia de San Miguel de Olmedo), arteguias.com, romeartlover.it (Olmedo).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, f, ground, ink, inkFill, rect, wash }) {
  const B = { color: '#c97b52', dark: '#8f5136', light: '#e3a57c' };   // ladrillo
  const M = { color: '#c9b48f', dark: '#8d7a5a', light: '#efe1c3' };   // mampostería
  const H = { color: '#bfae8e', dark: '#8a7b5f' };                     // hormigón de los lienzos

  // piedras irregulares de mampostería
  const mamposteria = (x, y, w, h, op = 0.34) => {
    let d = '';
    const n = Math.round((w * h) / 16);
    for (let i = 0; i < n; i++) {
      const cx = x + 1.5 + R() * (w - 3), cy = y + 1.5 + R() * (h - 3);
      const a = 1.3 + R() * 1.4, b = 0.45 + R() * 0.55;
      d += `M${f(cx - a)} ${f(cy)}Q${f(cx - a)} ${f(cy - b)} ${f(cx)} ${f(cy - b)}Q${f(cx + a)} ${f(cy - b)} ${f(cx + a)} ${f(cy)}Q${f(cx + a * 0.8)} ${f(cy + b)} ${f(cx)} ${f(cy + b)}Q${f(cx - a)} ${f(cy + b)} ${f(cx - a)} ${f(cy)}`;
    }
    return ink(d, 0.3, op);
  };

  // friso de dientes de sierra (esquinillas de ladrillo)
  const sierra = (x1, x2, y, h = 2.4) => {
    const n = Math.max(3, Math.round((x2 - x1) / (h * 1.2)));
    const st = (x2 - x1) / n;
    let band = rect(x1, y - h, x2 - x1, h);
    let s = wash(band, B.color, 0.9);
    let tri = '';
    for (let i = 0; i < n; i++) {
      const a = x1 + i * st;
      tri += `M${f(a)} ${f(y)}L${f(a + st / 2)} ${f(y - h)}L${f(a + st)} ${f(y)}Z`;
    }
    s += `<path d="${tri}" fill="${B.dark}" fill-opacity=".6" filter="url(#acuarela)"/>`;
    s += ink(tri, 0.35, 0.8) + ink(band, 0.5, 0.8);
    return s;
  };

  let s = ground(170, PAL.green);

  // ——— torre-campanario de San Miguel, al fondo a la derecha: cuerpo de ladrillo de finales del
  // s. XVIII, de planta cuadrada con esquinas redondeadas, levantado sobre un cubo de mampostería
  // de la muralla; en cada lado, dos amplios vanos de medio punto entre pilastras adosadas.
  {
    const tx = 49, tw = 22, base = -37, top = -67;   // cubo de mampostería hasta base, ladrillo hasta top
    const cubo = rect(tx - 1, base, tw + 2, -base);
    s += wash(cubo, M.color, 0.8);
    s += `<path d="${rect(tx + tw * 0.62, base, tw * 0.38 + 1, -base)}" fill="${M.dark}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    s += mamposteria(tx - 1, base, tw + 2, -base, 0.26);
    s += ink(cubo, 0.75, 0.85);
    // cuerpo de ladrillo con las esquinas redondeadas (sombras en degradado en los cantos)
    const r = 2.2;
    const cuerpo = `M${tx} ${base}L${tx} ${top + r}Q${tx} ${top} ${tx + r} ${top}L${tx + tw - r} ${top}Q${tx + tw} ${top} ${tx + tw} ${top + r}L${tx + tw} ${base}Z`;
    s += wash(cuerpo, B.color, 0.85);
    s += courses(tx, top, tw, base - top, 2.2, 0.22);
    s += `<path d="${rect(tx + tw - 3.2, top, 3.2, base - top)}" fill="${B.dark}" fill-opacity=".4" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(tx, top, 2.2, base - top)}" fill="${B.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    s += ink(`M${tx + 1.1} ${base}L${tx + 1.1} ${top + 1.5}M${tx + tw - 1.1} ${base}L${tx + tw - 1.1} ${top + 1.5}`, 0.25, 0.5);
    // pilastras adosadas (cantos y centro) y los dos vanos de medio punto entre ellas
    const pw = 2.6, vy = top + 5, vb = base - 6;   // arranque superior e inferior de los vanos
    const pil = [tx + 1.2, tx + tw / 2 - pw / 2, tx + tw - 1.2 - pw];
    for (const px of pil) {
      s += `<path d="${rect(px, top + 2, pw, base - top - 2)}" fill="${B.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
      s += ink(`M${f(px)} ${base}L${f(px)} ${top + 2}M${f(px + pw)} ${base}L${f(px + pw)} ${top + 2}`, 0.35, 0.7);
    }
    for (let i = 0; i < 2; i++) {
      const x1 = pil[i] + pw + 0.9, x2 = pil[i + 1] - 0.9, vr = (x2 - x1) / 2, mx = (x1 + x2) / 2;
      const vano = `M${f(x1)} ${vb}L${f(x1)} ${f(vy + vr)}A${f(vr)} ${f(vr)} 0 0 1 ${f(x2)} ${f(vy + vr)}L${f(x2)} ${vb}Z`;
      s += inkFill(vano, PAL.door);
      s += ink(`M${f(x1 - 0.9)} ${f(vy + vr)}A${f(vr + 0.9)} ${f(vr + 0.9)} 0 0 1 ${f(x2 + 0.9)} ${f(vy + vr)}`, 0.4, 0.7);
      s += ink(`M${f(x1 - 0.6)} ${vb + 0.3}L${f(x2 + 0.6)} ${vb + 0.3}`, 0.45, 0.75); // antepecho
      s += ink(`M${f(mx)} ${f(vy - 0.9)}l0 0.9`, 0.25, 0.6);
    }
    // impostas: arranque del cuerpo de ladrillo y moldura bajo la cornisa
    s += ink(`M${tx - 1.4} ${base}L${tx + tw + 1.4} ${base}M${tx - 0.6} ${top + 2}L${tx + tw + 0.6} ${top + 2}`, 0.55, 0.8);
    s += ink(cuerpo, 0.8, 0.9);
  }

  // ——— lienzos laterales de mampostería y hormigón
  const lienzo = (x1, x2, h) => {
    const top = `M${x1} 0L${x1} ${-h}L${f((x1 + x2) / 2)} ${f(-h - 0.8)}L${x2} ${-h + 0.4}L${x2} 0Z`;
    let t = wash(top, H.color);
    t += `<path d="${rect(x1, -h * 0.32, x2 - x1, h * 0.32)}" fill="${H.dark}" fill-opacity=".22" filter="url(#acuarela)"/>`;
    t += mamposteria(x1, -h, x2 - x1, h, 0.32);
    t += ink(top, 0.85);
    t += sierra(x1, x2, -h + 0.2, 1.8);
    return t;
  };
  s += lienzo(-80, -34, 28) + lienzo(34, 80, 28);

  // ——— cuerpo de la puerta
  const gx = 22, GH = 47, spr = -21;       // medio ancho, alto y arranque de los arcos
  const ro = 13.5, ri = 7.6;               // radios del arco exterior y del de la puerta
  const cuerpo = rect(-gx, -GH, 2 * gx, GH);
  // zócalo de sillería y mampostería hasta el arranque, ladrillo encima
  s += wash(rect(-gx, -GH, 2 * gx, GH + spr), B.color);
  s += wash(rect(-gx, spr, 2 * gx, -spr), M.color);
  s += courses(-gx, -GH, 2 * gx, GH + spr, 2.2, 0.3);
  s += mamposteria(-gx, spr, 2 * gx, -spr);
  s += ink(`M${-gx} ${spr}L${gx} ${spr}`, 0.5, 0.7);

  // arco exterior, más amplio, que cobija la puerta: hueco en sombra
  const arcoExt = `M${-ro} 0L${-ro} ${spr}A${ro} ${ro} 0 0 1 ${ro} ${spr}L${ro} 0Z`;
  s += wash(arcoExt, B.dark, 0.7);
  s += courses(-ro, spr - ro, 2 * ro, ro + 1, 2.2, 0.25);
  s += `<path d="${rect(-ro, spr, 2 * ro, -spr)}" fill="${M.dark}" fill-opacity=".45" filter="url(#acuarela)"/>`;
  s += ink(arcoExt, 0.9);
  // rosca de ladrillo del arco exterior
  const dov = (r1, r2, n, y0) => ink(Array.from({ length: n }, (_, i) => {
    const a = Math.PI * (i + 0.5) / n;
    return `M${f(-Math.cos(a) * r1)} ${f(y0 - Math.sin(a) * r1)}L${f(-Math.cos(a) * r2)} ${f(y0 - Math.sin(a) * r2)}`;
  }).join(''), 0.32, 0.75);
  s += ink(`M${-ro - 2.4} ${spr}A${ro + 2.4} ${ro + 2.4} 0 0 1 ${ro + 2.4} ${spr}`, 0.55, 0.8);
  s += dov(ro, ro + 2.4, 21, spr);

  // la puerta, de medio punto, al fondo
  const pspr = -15;
  const puerta = `M${-ri} 0L${-ri} ${pspr}A${ri} ${ri} 0 0 1 ${ri} ${pspr}L${ri} 0Z`;
  s += inkFill(puerta, PAL.door);
  s += ink(`M${-ri - 2} 0L${-ri - 2} ${pspr}A${ri + 2} ${ri + 2} 0 0 1 ${ri + 2} ${pspr}L${ri + 2} 0`, 0.6, 0.85);
  s += dov(ri, ri + 2, 13, pspr);
  // impostas de piedra en el arranque
  s += ink(`M${-ro} ${spr}l-2.4 0M${ro} ${spr}l2.4 0M${-ri - 2} ${pspr}l-1.4 0M${ri + 2} ${pspr}l1.4 0`, 0.7);

  s += `<path d="${rect(gx - 9, -GH, 9, GH)}" fill="${B.dark}" fill-opacity=".18" filter="url(#acuarela)"/>`;
  s += ink(cuerpo, 0.95);
  s += sierra(-gx, gx, -GH + 4, 2.4) + sierra(-gx, gx, -GH, 1.8);

  // ——— cubo cuadrado (izquierda)
  const qx = -38, qw = 17, qh = 54;
  const q = rect(qx, -qh, qw, qh);
  s += wash(q, M.color);
  s += `<path d="${rect(qx + qw * 0.62, -qh, qw * 0.38, qh)}" fill="${M.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
  s += `<path d="${rect(qx, -qh, qw * 0.3, qh)}" fill="${M.light}" fill-opacity=".3" filter="url(#acuarela)"/>`;
  s += mamposteria(qx, -qh, qw, qh);
  s += ink(`M${qx} ${-qh + 15}l${qw} 0M${qx} ${-qh + 33}l${qw} 0`, 0.35, 0.5); // verdugadas
  s += ink(q, 0.95);
  s += sierra(qx - 0.4, qx + qw + 0.4, -qh + 4, 2.4) + sierra(qx - 0.4, qx + qw + 0.4, -qh, 1.8);

  // ——— cubo circular (derecha)
  const cx = 30, r = 9.5, ch = 52;
  const body = `M${cx - r} ${-ch}L${cx - r} 0Q${cx} ${f(r * 0.35)} ${cx + r} 0L${cx + r} ${-ch}Q${cx} ${f(-ch + r * 0.35)} ${cx - r} ${-ch}Z`;
  s += wash(body, M.color);
  s += `<path d="${rect(cx + r * 0.2, -ch, r * 0.8, ch)}" fill="${M.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
  s += `<path d="${rect(cx - r * 0.75, -ch, r * 0.35, ch)}" fill="${M.light}" fill-opacity=".32" filter="url(#acuarela)"/>`;
  s += mamposteria(cx - r, -ch, 2 * r, ch);
  s += ink(`M${cx - r} ${-ch + 15}Q${cx} ${f(-ch + 15 + r * 0.35)} ${cx + r} ${-ch + 15}M${cx - r} ${-ch + 33}Q${cx} ${f(-ch + 33 + r * 0.35)} ${cx + r} ${-ch + 33}`, 0.35, 0.5);
  s += ink(body, 0.95);
  s += sierra(cx - r - 0.4, cx + r + 0.4, -ch + 4, 2.4) + sierra(cx - r - 0.4, cx + r + 0.4, -ch, 1.8);

  return { body: s, w: 176, h: 72 };
}
