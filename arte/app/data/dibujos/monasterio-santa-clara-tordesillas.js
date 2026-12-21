// Real Monasterio de Santa Clara (Tordesillas) — dibujo propio de #ESTODOBAJADA · Arte
// Antiguo palacio mudéjar de Alfonso XI (h. 1340), convertido en monasterio de clarisas por Pedro I.
// Visto desde el compás (antiguo patio de armas), frente a la «fachada de Alfonso XI», de piedra,
// antecedente de la del Alcázar de Sevilla:
//  · cuerpo inferior: vano rectangular cerrado, en lugar de arco, por un dintel adovelado de
//    dovelas dentadas (engatilladas) y, encima, una inscripción en caracteres árabes; a ambos
//    lados, dos lápidas cristianas (una con la crónica de la batalla del Salado, de 1340);
//  · sobre la puerta, un ventanal ajimezado: dos arcos angrelados apuntados apoyados en dos
//    columnas laterales y en la central o parteluz;
//  · encima, arcos murales ciegos de perfil mixtilíneo que, al cruzarse, forman una sebka (red de
//    rombos) que llega hasta el tejado;
//  · incrustadas en la fachada, dos «llaves del Paraíso» de cerámica vidriada verde.
// Detrás, a la derecha, la iglesia gótica de una nave (s. XV - principios del XVI), de piedra y
// ladrillo, adosada al palacio: aquí, zócalo de sillería y muros de ladrillo.
// No confirmado y por eso simplificado: el material de la fachada (se pinta piedra), la posición
// exacta de las llaves (aquí, a los lados de la ventana), el número de lóbulos de los arcos y el
// de rombos de la sebka, el reparto piedra/ladrillo de la iglesia, si la iglesia tiene torre o espadaña (las fuentes no
// la mencionan, así que no se dibuja), sus contrafuertes y la forma de los muros del compás.
// Fuentes: es.wikipedia.org (vía hispanopedia), turismocastillayleon.com, hoteles.net,
// waymarking.com (Real Monasterio de Santa Clara), arteguias.com (convento de Santa Clara, 2026;
// Tordesillas), urbipedia.org.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, f, ground, ink, inkFill, rect, shade, wash, j }) {
  const S = { color: '#dccaa0', dark: '#a38d63', light: '#fff3da' };

  let s = ground(150, PAL.greenDark);

  // ——— iglesia gótica de ladrillo, una sola nave, adosada (detrás, a la derecha)
  const iL = 30, iR = 76, iT = -66;
  const nave = rect(iL, iT, iR - iL, -iT);
  s += wash(nave, PAL.brickLight, 0.8);
  s += shade(iL, iT, iR - iL, -iT, 0.3, PAL.brickDark, 0.35);
  s += courses(iL, iT, iR - iL, -iT, 2.6, 0.2);
  // zócalo de sillería bajo el ladrillo (piedra y ladrillo)
  const zoc = rect(iL, -12, iR - iL, 12);
  s += wash(zoc, S.color, 0.9) + shade(iL, -12, iR - iL, 12, 0.3, S.dark, 0.3) + courses(iL, -12, iR - iL, 12, 4, 0.22);
  s += ink(`M${f(iL)} -12L${f(iR)} -12`, 0.6, 0.85);
  s += ink(nave, 0.85);
  const tejaI = `M${f(iL - 2)} ${f(iT)}L${f(iL + 6)} ${f(iT - 10)}L${f(iR - 4)} ${f(iT - 10)}L${f(iR + 2)} ${f(iT)}Z`;
  s += wash(tejaI, PAL.roof, 0.85) + ink(tejaI, 0.85);
  s += ink(Array.from({ length: 8 }, (_, i) => `M${f(iL + 6 + i * 5)} ${f(iT - 9.4)}l${f(j(0.3))} 9`).join(''), 0.3, 0.5);
  // ventanas apuntadas altas (sin número confirmado: solo se sugieren dos)
  for (const wx of [48, 62]) s += inkFill(`M${wx} -30L${wx} -46Q${wx} -51 ${wx + 2} -52Q${wx + 4} -51 ${wx + 4} -46L${wx + 4} -30Z`);

  // ——— muro del compás (izquierda), bajo, con albardilla
  const cL = -74, cR = -30, cT = -24;
  const compas = rect(cL, cT, cR - cL, -cT);
  s += wash(compas, PAL.wall, 0.9) + courses(cL, cT, cR - cL, -cT, 4.4, 0.12) + ink(compas, 0.8);
  s += ink(`M${f(cL - 1)} ${f(cT)}L${f(cR)} ${f(cT)}`, 1.1);

  // ——— fachada de Alfonso XI: piedra
  const L = -32, Rr = 30, T = -88;
  const muro = rect(L, T, Rr - L, -T);
  s += wash(muro, S.color);
  s += `<path d="${rect(L + 2, T, 4, -T)}" fill="${S.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
  s += shade(L, T, Rr - L, -T, 0.18, S.dark, 0.35);
  s += courses(L, -40, Rr - L, 40, 4.2, 0.16);           // sillería del cuerpo bajo
  s += ink(muro, 1);
  // tejado (alero) que remata la fachada
  const alero = `M${f(L - 4)} ${f(T)}L${f(L + 1)} ${f(T - 7)}L${f(Rr - 1)} ${f(T - 7)}L${f(Rr + 4)} ${f(T)}Z`;
  s += wash(alero, PAL.roof, 0.9) + ink(alero, 0.9);
  s += ink(Array.from({ length: 11 }, (_, i) => `M${f(L + 2 + i * 5.6)} ${f(T - 6.6)}l0 6.4`).join(''), 0.3, 0.5);
  s += ink(`M${f(L - 2)} ${f(T + 1.6)}L${f(Rr + 2)} ${f(T + 1.6)}`, 0.5, 0.7); // cornisa bajo el alero

  // paño de sebka: arcos ciegos mixtilíneos que al cruzarse forman la red de rombos hasta el tejado
  const sx0 = L + 7, sx1 = Rr - 7, sy0 = T + 4, sy1 = -62;
  s += `<path d="${rect(sx0, sy0, sx1 - sx0, sy1 - sy0)}" fill="${S.dark}" fill-opacity=".24" filter="url(#acuarela)"/>`;
  const cols = 6, dw = (sx1 - sx0) / cols, dh = dw * 1.5;
  // lado de rombo mixtilíneo: dos curvas con un quiebro (lóbulo) en el centro
  const lado = (x1, y1, x2, y2) => {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, nx = -(y2 - y1) * 0.09, ny = (x2 - x1) * 0.09;
    return `Q${f((x1 + mx) / 2 + nx)} ${f((y1 + my) / 2 + ny)} ${f(mx)} ${f(my)}Q${f((mx + x2) / 2 - nx)} ${f((my + y2) / 2 - ny)} ${f(x2)} ${f(y2)}`;
  };
  let red = '';
  const base = sy1 - 2.4; // arranque de los arcos sobre las columnillas
  const H = base - sy0, steps = Math.ceil(H / (dh / 2)) + 1;
  for (let k = -steps; k <= cols + steps; k++) {
    const x = sx0 + k * dw;
    // cada arco ciego nace en una columnilla y sube en diagonal a ambos lados (recortado al paño)
    for (const dir of [-1, 1]) {
      let px = x, py = base, d = `M${f(px)} ${f(py)}`;
      for (let n = 0; n < steps; n++) {
        const nx = px + dir * dw / 2, ny = py - dh / 2;
        d += lado(px, py, nx, ny); px = nx; py = ny;
      }
      red += d;
    }
  }
  const clip = 'sebka-santa-clara';
  s += `<clipPath id="${clip}"><path d="${rect(sx0, sy0, sx1 - sx0, base - sy0)}"/></clipPath>`;
  s += `<g clip-path="url(#${clip})">${ink(red, 0.4, 0.8)}</g>`;
  s += ink(Array.from({ length: cols + 1 }, (_, k) => `M${f(sx0 + k * dw)} ${f(sy1)}L${f(sx0 + k * dw)} ${f(base)}`).join(''), 0.7, 0.85); // columnillas
  s += ink(rect(sx0, sy0, sx1 - sx0, sy1 - sy0), 0.7);
  s += ink(`M${f(sx0 - 1)} ${f(sy1 + 1)}L${f(sx1 + 1)} ${f(sy1 + 1)}`, 0.6, 0.8); // imposta

  // ventanal ajimezado: dos arcos angrelados apuntados sobre dos columnas laterales y el parteluz
  const vy = -42, vh = 16, vw = 6.6, gap = 2.2; // vy = pie de la ventana
  const angrelado = (cx, w, yb, h) => {
    const r = w / 2, ys = yb - h + w * 0.95, n = 3;  // n lóbulos por lado, hasta la clave apuntada
    let d = `M${f(cx - r)} ${f(yb)}L${f(cx - r)} ${f(ys)}`;
    const side = (sgn) => {
      let t = '';
      for (let i = 1; i <= n; i++) {
        const u = i / n;
        const px = cx + sgn * r * (1 - u), py = ys - (yb - h - ys) * -Math.sin(u * Math.PI / 2);
        t += `A${f(r * 0.32)} ${f(r * 0.32)} 0 0 1 ${f(px)} ${f(py)}`;
      }
      return t;
    };
    d += side(-1);
    // bajada simétrica desde la clave
    for (let i = n - 1; i >= 0; i--) {
      const u = i / n;
      const px = cx + r * (1 - u), py = ys - (yb - h - ys) * -Math.sin(u * Math.PI / 2);
      d += `A${f(r * 0.32)} ${f(r * 0.32)} 0 0 1 ${f(px)} ${f(py)}`;
    }
    return d + `L${f(cx + r)} ${f(yb)}Z`;
  };
  const xA = -(vw + gap) / 2, xB = (vw + gap) / 2;
  const frame = rect(-vw - gap / 2 - 4, vy - vh - 2.6, 2 * vw + gap + 8, vh + 3.6);
  s += wash(frame, S.light, 0.55) + ink(frame, 0.6, 0.85);
  s += inkFill(angrelado(xA, vw, vy, vh)) + inkFill(angrelado(xB, vw, vy, vh));
  // columnas: dos laterales y el parteluz, con capitel y basa
  const colu = (x) => {
    const top = vy - vh + vw * 0.95 + 0.4;
    const c = rect(x - 0.6, top, 1.2, vy - top);
    return wash(c, S.light, 0.9) + ink(c, 0.45) + ink(`M${f(x - 1.3)} ${f(top)}L${f(x + 1.3)} ${f(top)}M${f(x - 1.1)} ${f(vy)}L${f(x + 1.1)} ${f(vy)}`, 0.6, 0.9);
  };
  s += colu(0) + colu(-vw - gap / 2 - 1.4) + colu(vw + gap / 2 + 1.4);
  s += ink(`M${f(-vw - gap / 2 - 4.6)} ${f(vy + 1)}L${f(vw + gap / 2 + 4.6)} ${f(vy + 1)}`, 0.8); // alféizar

  // llaves del Paraíso de cerámica verde (posición aproximada)
  const llave = (x, y, flip) => {
    const k = flip ? -1 : 1;
    const d = `M${f(x - 1.8)} ${f(y - 6)}a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M${f(x)} ${f(y - 4.4)}L${f(x)} ${f(y + 5)}l${f(k * 2)} 0M${f(x)} ${f(y + 2.6)}l${f(k * 1.6)} 0`;
    return `<path d="M${f(x - 1.8)} ${f(y - 6)}a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0" fill="#5f9a6a" fill-opacity=".85" filter="url(#acuarela)"/>`
      + `<path d="${rect(x - 0.7, y - 4.4, 1.4, 9.4)}" fill="#5f9a6a" fill-opacity=".85" filter="url(#acuarela)"/>` + ink(d, 0.6);
  };
  s += llave(-17, -52, false) + llave(17, -52, true);

  // inscripción en caracteres árabes, en una banda sobre la puerta
  const iy = -34, ix0 = -11, ix1 = 11;
  s += wash(rect(ix0, iy, ix1 - ix0, 4.2), S.light, 0.55) + ink(rect(ix0, iy, ix1 - ix0, 4.2), 0.5, 0.85);
  let letras = '';
  for (let x = ix0 + 1.2; x < ix1 - 1.5; x += 1.6 + R() * 1.2) {
    const h = R() > 0.55 ? 2.6 : 1.1;
    letras += `M${f(x)} ${f(iy + 3.3)}l0 ${f(-h)}M${f(x)} ${f(iy + 3.3)}q${f(0.6)} ${f(0.5)} ${f(1.3)} 0`;
  }
  s += ink(letras, 0.32, 0.8);

  // puerta con dintel adovelado
  const pw = 13, ph = 20, py = -ph;
  s += inkFill(rect(-pw / 2, py, pw, ph));
  const dv = rect(-pw / 2 - 1.5, py - 5, pw + 3, 5);
  s += wash(dv, S.color) + `<path d="${dv}" fill="${S.dark}" fill-opacity=".2" filter="url(#acuarela)"/>` + ink(dv, 0.75);
  // dovelas dentadas: cada junta lleva un diente (engatillado) a media altura
  const nd = 9;
  s += ink(Array.from({ length: nd - 1 }, (_, i) => {
    const xb = -pw / 2 + (i + 1) * pw / nd;           // junta en la cara inferior
    const xt = xb * 1.32;                              // abierta en abanico hacia arriba
    const xm1 = xb + (xt - xb) * 0.42, xm2 = xb + (xt - xb) * 0.58;
    return `M${f(xb)} ${f(py)}L${f(xm1)} ${f(py - 2.1)}L${f(xm1 + 0.9)} ${f(py - 2.1)}L${f(xm2 + 0.9)} ${f(py - 2.9)}L${f(xt)} ${f(py - 5)}`;
  }).join(''), 0.4, 0.85);
  s += ink(`M${f(-pw / 2 - 1.5)} 0L${f(-pw / 2 - 1.5)} ${f(py)}M${f(pw / 2 + 1.5)} 0L${f(pw / 2 + 1.5)} ${f(py)}`, 0.5, 0.8); // jambas
  s += ink(`M0 ${f(py + 0.5)}L0 -0.5`, 0.35, 0.6); // dos hojas

  // lápidas cristianas a ambos lados de la puerta (una, la de la batalla del Salado)
  for (const lx of [-22, 14]) {
    const lap = rect(lx, -30, 8, 11);
    s += wash(lap, '#efe4c8', 0.85) + ink(lap, 0.6);
    s += ink(Array.from({ length: 5 }, (_, i) => `M${f(lx + 1.2)} ${f(-28 + i * 1.9)}l${f(5.2 + j(0.4))} 0`).join(''), 0.25, 0.6);
  }
  return { body: `<g transform="scale(.97)">${s}</g>`, w: 150, h: 98 };
}
