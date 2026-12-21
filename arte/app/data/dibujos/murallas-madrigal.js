// Murallas de Madrigal de las Altas Torres — dibujo propio de #ESTODOBAJADA · Arte
// Recinto ovalado de ≈ 2.300 m (ss. XII-XIII), de tradición mudéjar, con cuatro puertas
// (Medina, Arévalo, Peñaranda y Cantalapiedra). Se dibuja la Puerta de Cantalapiedra, al oeste,
// la más reconocible, con un tramo de lienzo y cubo a cada lado.
// Lo que dicen las fuentes y se dibuja:
// - Puerta de Cantalapiedra: ingreso ojival / vano apuntado entre dos torres de distinta altura,
//   una de planta pentagonal y gran tamaño, «de frente agudo», con el cuerpo inferior macizo y
//   dos grandes vanos ojivales; la otra, cuadrada.
//   Según aragonmudejar.com (Parque Temático del Mudéjar), la pentagonal queda a la derecha y la
//   cuadrada, más baja y pequeña, a la izquierda; el gran torreón lleva hoy almenas (restauradas;
//   unblogdepalo.com, «un gran torreón con almenas y un primer piso con galerías», y la foto de
//   ancient-history-sites.com, «torre almenada junto a un ingreso apuntado»).
// - Fábrica: tapial de tierra apisonada y canto de río, en cajones encintados de ladrillo
//   (hiladas dobles horizontales, machones verticales y esquinas de ladrillo).
// - Cubos cuadrados, macizos hasta el adarve y salientes del lienzo; hoy quedan unos veinte.
// No confirmado y por eso no se dibuja: almenas en la torre cuadrada y en los lienzos, barbacana y
// foso (perdidos), escudos. Pendiente: terranostrum.es (repetido literal en trapatroles) llama
// albarrana a la otra torre, sin que otra lo confirme; arteguias sitúa los dos vanos «en el
// interior», sin aclarar si en la cara hacia la villa (aquí se dejan en las caras exteriores).
// De composición: si la vista es desde fuera (se supone), la altura exacta de cada torre, la forma
// y el número de almenas, dónde se abren los dos vanos y el número de cajones.
// Fuentes: arteguias.com (Madrigal de las Altas Torres), turismoavila.com (Puerta de
// Cantalapiedra), turismocastillayleon.com (Murallas de Madrigal), castillosdeespaña.es (AEAC),
// monumentalnet.org (AV-CAS-501), vilssa.com (La muralla de Madrigal).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, f, ground, ink, inkFill, rect, wash }) {
  const T = { color: '#cdae7e', dark: '#93754f', light: '#efdcb6' };   // tapial
  const B = { color: '#c27650', dark: '#8b4f35' };                     // ladrillo

  // cantos de río en la masa del tapial
  const cantos = (x, y, w, h, op = 0.32) => {
    let d = '';
    const n = Math.round((w * h) / 22);
    for (let i = 0; i < n; i++) {
      const cx = x + 1 + R() * (w - 2), cy = y + 1 + R() * (h - 2);
      const a = 0.6 + R() * 0.8, b = 0.35 + R() * 0.4;
      d += `M${f(cx - a)} ${f(cy)}Q${f(cx)} ${f(cy - b * 1.6)} ${f(cx + a)} ${f(cy)}Q${f(cx)} ${f(cy + b * 1.6)} ${f(cx - a)} ${f(cy)}`;
    }
    return ink(d, 0.25, op);
  };
  // verdugada: hilada doble de ladrillo entre cajones
  const verdugada = (x1, x2, y, h = 1.3) => {
    const d = rect(x1, y - h, x2 - x1, h);
    return wash(d, B.color, 0.85) + ink(`M${x1} ${f(y - h)}L${x2} ${f(y - h)}M${x1} ${f(y - h / 2)}L${x2} ${f(y - h / 2)}M${x1} ${y}L${x2} ${y}`, 0.25, 0.6);
  };
  // machón o esquina de ladrillo (vertical)
  const machon = (x, y, w, h) => {
    let s = wash(rect(x, y, w, h), B.color, 0.8);
    let d = '';
    for (let yy = y + 1.1; yy < y + h; yy += 1.1) d += `M${f(x)} ${f(yy)}l${w} 0`;
    return s + ink(d, 0.18, 0.5) + ink(rect(x, y, w, h), 0.35, 0.7);
  };
  // paño de tapial encintado, de x1 a x2 y de y0 (abajo) a y1 (arriba)
  const tapial = (x1, x2, y0, y1, { caj = 7.5, machones = 0, esquinas = false } = {}) => {
    let s = wash(rect(x1, y1, x2 - x1, y0 - y1), T.color);
    s += cantos(x1, y1, x2 - x1, y0 - y1);
    for (let y = y0 - caj; y > y1 + 2; y -= caj) s += verdugada(x1, x2, y);
    if (machones) for (let x = x1 + machones; x < x2 - 3; x += machones) s += machon(x - 1, y1, 2, y0 - y1);
    if (esquinas) s += machon(x1, y1, 2.2, y0 - y1) + machon(x2 - 2.2, y1, 2.2, y0 - y1);
    return s;
  };
  // borde superior gastado (sin almenas)
  const coronacion = (x1, x2, y) => {
    let d = `M${x1} ${y}`;
    const n = Math.max(3, Math.round((x2 - x1) / 4));
    for (let i = 1; i <= n; i++) d += `L${f(x1 + (i * (x2 - x1)) / n)} ${f(y + (i < n ? R() * 0.9 : 0))}`;
    return d;
  };

  let s = ground(176, PAL.green);

  // ——— lienzos laterales, más bajos, con un cubo cuadrado saliente a cada lado
  const LH = 24;
  for (const [x1, x2] of [[-84, -30], [40, 84]]) {
    const top = coronacion(x1, x2, -LH);
    s += tapial(x1, x2, 0, -LH, { machones: 12.5 });
    s += `<path d="${rect(x1, -LH * 0.3, x2 - x1, LH * 0.3)}" fill="${T.dark}" fill-opacity=".2" filter="url(#acuarela)"/>`;
    s += ink(`M${x1} 0L${x1} ${-LH}${top.slice(top.indexOf('L'))}L${x2} 0`, 0.85);
  }
  for (const cx of [-66, 64]) {
    const w = 13, h = 31, x = cx - w / 2;
    s += tapial(x, x + w, 0, -h, { esquinas: true });
    s += `<path d="${rect(x + w * 0.6, -h, w * 0.4, h)}" fill="${T.dark}" fill-opacity=".38" filter="url(#acuarela)"/>`;
    const top = coronacion(x, x + w, -h);
    s += ink(`M${x} 0L${x} ${-h}${top.slice(top.indexOf('L'))}L${x + w} 0Z`, 0.95);
  }

  // ——— cuerpo de la puerta, entre las dos torres
  const gx1 = -14, gx2 = 12, GH = 34;
  s += tapial(gx1, gx2, 0, -GH, { caj: 8.5 });
  s += ink(`M${gx1} 0L${gx1} ${-GH}L${gx2} ${-GH}L${gx2} 0`, 0.85);
  // ingreso ojival con rosca de ladrillo
  const ax = -1, aw = 8.2, spr = -14;
  // arco apuntado: dos arcos de radio igual a la luz (equilátero)
  const arco = (r) => `M${f(ax - r)} 0L${f(ax - r)} ${spr}A${f(2 * r)} ${f(2 * r)} 0 0 1 ${ax} ${f(spr - r * 1.732)}A${f(2 * r)} ${f(2 * r)} 0 0 1 ${f(ax + r)} ${spr}L${f(ax + r)} 0`;
  s += wash(`${arco(aw + 2.4)}Z`, B.color, 0.9);
  // juntas de las dovelas de ladrillo, radiales respecto al centro de cada arco
  let dv = '';
  for (const side of [-1, 1]) {
    const c = ax - side * aw;          // centro del arco de ese lado (en el arranque opuesto)
    for (let i = 1; i <= 5; i++) {
      const a = (Math.PI / 3) * (i / 6);
      const ux = side * Math.cos(a), uy = -Math.sin(a);
      dv += `M${f(c + ux * 2 * aw)} ${f(spr + uy * 2 * aw)}L${f(c + ux * (2 * aw + 2.4))} ${f(spr + uy * (2 * aw + 2.4))}`;
    }
  }
  s += inkFill(`${arco(aw)}Z`, PAL.door);
  s += ink(arco(aw + 2.4), 0.8) + ink(dv, 0.3, 0.7);

  // ——— torre cuadrada (izquierda), más baja y pequeña
  {
    const x = -32, w = 18, h = 44;
    s += tapial(x, x + w, 0, -h, { esquinas: true });
    s += `<path d="${rect(x + w * 0.58, -h, w * 0.42, h)}" fill="${T.dark}" fill-opacity=".4" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(x, -h, w * 0.25, h)}" fill="${T.light}" fill-opacity=".28" filter="url(#acuarela)"/>`;
    const top = coronacion(x, x + w, -h);
    s += ink(`M${x} 0L${x} ${-h}${top.slice(top.indexOf('L'))}L${x + w} 0Z`, 1);
  }

  // ——— torre pentagonal (derecha), mayor, con el frente agudo hacia fuera
  {
    const xl = 12, xr = 44, xp = 28;   // aristas: izquierda, derecha y proa
    const h = 56, dp = 2.6;                // la proa, más cercana, asoma un poco arriba y abajo
    const caraIzq = `M${xl} 0L${xl} ${-h}L${xp} ${-h - dp}L${xp} ${dp * 0.6}Z`;
    const caraDer = `M${xp} ${dp * 0.6}L${xp} ${-h - dp}L${xr} ${-h}L${xr} 0Z`;
    s += wash(caraIzq, T.color) + wash(caraDer, T.color);
    s += `<path d="${caraDer}" fill="${T.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
    s += `<path d="${caraIzq}" fill="${T.light}" fill-opacity=".22" filter="url(#acuarela)"/>`;
    s += cantos(xl, -h, xr - xl, h);
    // verdugadas siguiendo la perspectiva de cada cara
    let vd = '';
    for (let y = -7.5; y > -h + 2; y -= 7.5) {
      const yp = y - dp * (-y / h) + dp * 0.6 * (1 + y / h);
      vd += `M${xl} ${f(y)}L${xp} ${f(yp)}L${xr} ${f(y)}M${xl} ${f(y - 1.3)}L${xp} ${f(yp - 1.3)}L${xr} ${f(y - 1.3)}`;
    }
    s += `<path d="${vd}" fill="none" stroke="${B.color}" stroke-width="1" stroke-opacity=".6" filter="url(#acuarela)"/>`;
    s += ink(vd, 0.22, 0.6);
    // ladrillo en las tres aristas
    s += machon(xl, -h, 2.2, h) + machon(xr - 2.2, -h, 2.2, h) + machon(xp - 1.1, -h - dp, 2.2, h + dp * 1.6);
    // cuerpo inferior macizo; encima, los dos grandes vanos ojivales
    s += ink(`M${xl} -24L${xp} ${f(-24 - dp * 0.4)}L${xr} -24`, 0.5, 0.75);
    const vano = (cx, w, y0, y1) => `M${f(cx - w / 2)} ${y0}L${f(cx - w / 2)} ${f(y1 + w * 0.6)}Q${f(cx - w / 2)} ${f(y1)} ${f(cx)} ${f(y1 - w * 0.25)}Q${f(cx + w / 2)} ${f(y1)} ${f(cx + w / 2)} ${f(y1 + w * 0.6)}L${f(cx + w / 2)} ${y0}Z`;
    for (const cx of [19.8, 36.2]) {
      s += wash(vano(cx, 8.4, -28, -45), B.color, 0.85);
      s += inkFill(vano(cx, 5.6, -29, -43.5), PAL.door);
      s += ink(vano(cx, 8.4, -28, -45), 0.6, 0.85);
    }
    // almenas (hoy restauradas) siguiendo las dos caras del frente agudo
    const yAt = (x) => (x <= xp ? -h - dp * (x - xl) / (xp - xl) : -h - dp * (xr - x) / (xr - xp));
    let alm = '', almL = '';
    for (const [a, b, n] of [[xl, xp, 3], [xp, xr, 3]]) {
      const step = (b - a) / n, cw = step * 0.56;
      for (let i = 0; i < n; i++) {
        const x1 = a + i * step + (step - cw) / 2, x2 = x1 + cw, ch = 5.4;
        const y1 = yAt(x1), y2 = yAt(x2);
        const d = `M${f(x1)} ${f(y1)}L${f(x1)} ${f(y1 - ch)}L${f(x2)} ${f(y2 - ch)}L${f(x2)} ${f(y2)}Z`;
        alm += d;
        almL += `M${f(x1)} ${f(y1)}L${f(x1)} ${f(y1 - ch)}L${f(x2)} ${f(y2 - ch)}L${f(x2)} ${f(y2)}`;
      }
    }
    s += wash(alm, T.color, 0.95) + `<path d="${alm}" fill="${T.dark}" fill-opacity=".3" filter="url(#acuarela)"/>`;
    s += ink(almL, 0.8);
    const top = `M${xl} ${-h}L${xp} ${-h - dp}L${xr} ${-h}`;
    s += ink(`M${xl} 0L${xl} ${-h}`, 1) + ink(top, 1) + ink(`M${xr} ${-h}L${xr} 0`, 1);
    s += ink(`M${xp} ${-h - dp}L${xp} ${dp * 0.6}`, 0.8) + ink(`M${xl} 0L${xp} ${dp * 0.6}L${xr} 0`, 0.7, 0.8);
  }

  return { body: s, w: 176, h: 66 };
}
