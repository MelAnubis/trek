// Villa romana de Almenara-Puras — dibujo propio de #ESTODOBAJADA · Arte
// Museo de las Villas Romanas (Almenara de Adaja y Puras, Valladolid). Villa bajoimperial
// (fines s. III – s. IV) vista en perspectiva caballera bajo la cubierta del museo (Roberto Valle,
// 1998): cuatro bóvedas de chapa nervada lacada, en arco atirantado por cables, con lucernario en la
// clave, sobre una retícula de vigas en H y solo tres pilares interiores de acero corten; cierre
// perimetral de celosía de iroko sobre dados de hormigón blanco (el frente, en corte, se deja
// abierto para ver la villa). Debajo, la pars urbana excavada sobre un mismo
// eje: patio norte ajardinado con sus 8 soportes en el pasillo, oecus de cabecera pentagonal,
// triclinio cuadrado con exedra semicircular, el patio sur columnado (sin excavar del todo), el
// pasillo que acaba en el aula triconca y las termas (frigidarium con piscina de opus signinum,
// tepidarium y caldarium sobre hipocausto). Mosaicos geométricos (octógonos, meandro de
// esvásticas) y la pasarela elevada de la visita. Dirección de las bóvedas, flecha de los arcos,
// sitio de los pilares, ritmo de las lamas y medidas relativas de las salas son de composición.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, f, ground, ink, inkFill, rect, wash }) {
  const corten = '#9a5a34', chapa = '#e6e2d8', chapaS = '#bdb8ab', iroko = '#8a5a36', hormigon = '#f3f1ea';
  const tierra = '#d9c39a', muro = '#c98f68', muroTop = '#e3b896';
  // planta → dibujo (perspectiva caballera): u a lo largo del eje, v en profundidad (0 delante)
  const P = (u, v) => [f(u + v * 0.5), f(-v * 0.62)];
  const poly = (pts) => 'M' + pts.map(([u, v]) => P(u, v).join(' ')).join('L') + 'Z';
  const line = (pts) => 'M' + pts.map(([u, v]) => P(u, v).join(' ')).join('L');
  const box = (u, v, w, d) => poly([[u, v], [u + w, v], [u + w, v + d], [u, v + d]]);
  let s = ground(156);

  // —— celosía de iroko del fondo (cierra el recinto bajo la cubierta) ——
  const H = 34;
  const slat = (d, o = 0.75) => `<path d="${d}" fill="none" stroke="${iroko}" stroke-width=".55" stroke-opacity="${o}"/>`;
  const dado = (x, y) => wash(rect(x - 1.3, y - 1.4, 2.6, 1.4), hormigon, 0.95) + ink(rect(x - 1.3, y - 1.4, 2.6, 1.4), 0.35, 0.6);
  {
    const [a, b] = P(-77, 44), [c] = P(66, 44);
    s += wash(`M${a} ${b}L${c} ${b}L${c} ${f(b - H)}L${a} ${f(b - H)}Z`, '#cfdde0', 0.35);
    let d = '';
    for (let x = a + 1.2; x < c; x += 2) d += `M${f(x)} ${b}L${f(x)} ${f(b - H)}`;
    s += slat(d, 0.55) + ink(`M${a} ${b}L${c} ${b}`, 0.4, 0.6);
    for (let x = a + 3; x < c; x += 9) s += dado(f(x), b);
  }

  // —— suelo excavado ——
  s += wash(poly([[-76, 0], [66, 0], [66, 40], [-76, 40]]), tierra, 0.9);
  s += ink(poly([[-76, 0], [66, 0], [66, 40], [-76, 40]]), 0.6, 0.7);

  // mosaicos (se pintan antes de los muros)
  const tile = (u, v, w, d, c1, c2) => {
    let m = wash(box(u, v, w, d), c1, 0.9), q = '';
    for (let a = u + 1.5; a < u + w - 1; a += 3) for (let b = v + 1.5; b < v + d - 1; b += 3) {
      const [x, y] = P(a, b);
      q += `M${f(x - 1)} ${y}l.5 -.4l1 0l.5 .4l-.5 .4l-1 0Z`; // octógonos achatados
    }
    m += `<path d="${q}" fill="none" stroke="${c2}" stroke-width=".45" stroke-opacity=".95"/>`;
    return m + ink(box(u, v, w, d), 0.4, 0.6);
  };
  const meander = (u, v, w) => {
    let d = '';
    for (let a = u; a < u + w - 2; a += 2.4) d += line([[a, v], [a, v + 1.2], [a + 1.2, v + 1.2], [a + 1.2, v + 0.6]]);
    return ink(d, 0.35, 0.75);
  };
  // pasillo del patio norte: octógonos y círculos secantes
  s += tile(-70, 4, 30, 3, '#d7b98a', PAL.brickDark) + tile(-70, 33, 30, 3, '#d7b98a', PAL.brickDark);
  // oecus (eje norte, al fondo del patio): gran sala con cabecera pentagonal
  s += wash(poly([[-62, 37], [-48, 37], [-48, 44], [-55, 47], [-62, 44]]), '#cfae7c', 0.85);
  s += ink(poly([[-62, 37], [-48, 37], [-48, 44], [-55, 47], [-62, 44]]), 0.5, 0.6);
  // triclinio cuadrado con meandro de esvásticas y exedra
  s += tile(-34, 22, 12, 12, '#c9a06a', '#5a87a3') + meander(-33.5, 22.6, 11);
  // patio sur: triclinio con mosaico del baño de Pegaso (cartela figurada)
  s += tile(-14, 24, 12, 10, '#d2b07c', PAL.brickDark);
  const [px, py] = P(-8, 29);
  s += wash(`M${px - 2.6} ${py}a2.6 1.8 0 1 0 5.2 0a2.6 1.8 0 1 0 -5.2 0Z`, '#e8dcc0', 0.95) + ink(`M${px - 2.6} ${py}a2.6 1.8 0 1 0 5.2 0a2.6 1.8 0 1 0 -5.2 0Z`, 0.4, 0.8);
  s += ink(`M${px - 1.4} ${py + 0.3}q.6 -.9 1.6 -.5l.6 -.6l.2 .7q.6 .1 .6 .6`, 0.35, 0.9); // Pegaso en miniatura
  s += ink(`M${px - 0.4} ${py - 0.2}q-.4 -.8 .3 -1.2M${px + 0.1} ${py - 0.2}q.2 -.9 .9 -1`, 0.3, 0.8); // alas
  // pasillo hacia el aula triconca
  s += tile(4, 16, 26, 3, '#d7b98a', PAL.brickDark);

  // —— muros arrasados de ladrillo (bajos) ——
  const wall = (pts, h = 2.4) => {
    let d = '', top = '';
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = P(...pts[i]), [x2, y2] = P(...pts[i + 1]);
      d += `M${x1} ${y1}L${x2} ${y2}L${x2} ${f(y2 - h)}L${x1} ${f(y1 - h)}Z`;
      top += `M${x1} ${f(y1 - h)}L${x2} ${f(y2 - h)}`;
    }
    return wash(d, muro, 0.9) + `<path d="${top}" fill="none" stroke="${muroTop}" stroke-width="1" stroke-opacity=".8"/>` + ink(d, 0.45, 0.75);
  };
  // patio norte (9 × 8 m) con su pasillo perimetral
  s += wall([[-70, 4], [-40, 4], [-40, 36], [-70, 36], [-70, 4]]);
  s += wall([[-64, 9], [-46, 9]], 1) + wall([[-64, 31], [-46, 31]], 1) + wall([[-64, 9], [-64, 31]], 1) + wall([[-46, 9], [-46, 31]], 1);
  // jardín del patio
  s += wash(box(-63, 10, 16, 20), PAL.green, 0.55);
  // 8 soportes del pasillo
  for (const [u, v] of [[-64, 9], [-55, 9], [-46, 9], [-46, 20], [-46, 31], [-55, 31], [-64, 31], [-64, 20]]) {
    const [x, y] = P(u, v);
    s += wash(rect(x - 1, y - 6, 2, 6), PAL.stone) + ink(rect(x - 1, y - 6, 2, 6), 0.5, 0.8);
  }
  s += wall([[-62, 37], [-48, 37], [-48, 44], [-55, 47], [-62, 44], [-62, 37]], 1.3); // oecus
  // triclinio con exedra semicircular
  s += wall([[-34, 22], [-22, 22], [-22, 34], [-34, 34], [-34, 22]]);
  {
    let ex = [];
    for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; ex.push([-28 + 5 * Math.cos(a), 34 + 4 * Math.sin(a)]); }
    s += wall(ex, 1.3);
  }
  // estancias de servicio y dormitorio junto al patio
  s += wall([[-38, 4], [-24, 4], [-24, 16], [-38, 16], [-38, 4]]) + wall([[-31, 4], [-31, 16]], 1.2);
  // patio sur columnado (orden toscano), excavado solo en parte
  s += wall([[-18, 2], [2, 2], [2, 20]]);
  s += wall([[-14, 24], [-2, 24], [-2, 34], [-14, 34], [-14, 24]]);
  for (const u of [-15, -10, -5]) {
    const [x, y] = P(u, 6);
    s += wash(rect(x - 0.8, y - 7, 1.6, 7), PAL.stone) + ink(rect(x - 0.8, y - 7, 1.6, 7), 0.5, 0.8);
    s += ink(`M${f(x - 1.3)} ${f(y - 7)}l2.6 0M${f(x - 1.1)} ${y}l2.2 0`, 0.5, 0.8); // capitel y basa toscanos
  }
  s += wash(poly([[-18, 9], [2, 9], [2, 20], [-18, 20]]), '#e4d2ae', 0.6); // sin excavar
  s += ink(line([[-18, 9], [-12, 12], [-6, 9.5], [2, 12]]), 0.4, 0.5);
  // pasillo y aula triconca al final
  s += wall([[4, 16], [30, 16]]) + wall([[4, 19], [30, 19]]);
  {
    const lobe = (cu, cv, r, a0) => { const p = []; for (let k = 0; k <= 6; k++) { const a = a0 + Math.PI * k / 6; p.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]); } return p; };
    s += wash(box(30, 12, 10, 11), '#cfae7c', 0.85);
    s += wall([[30, 19], [30, 23]]) + wall([[30, 16], [30, 12]]);
    s += wall(lobe(35, 23, 5, 0), 1.6) + wall(lobe(40, 17.5, 5.5, -Math.PI / 2), 1.6) + wall(lobe(35, 12, 5, Math.PI), 1.6);
  }
  // termas: frigidarium con piscina de opus signinum, tepidarium y caldarium sobre hipocausto
  s += wall([[44, 2], [64, 2], [64, 12], [44, 12], [44, 2]]);
  s += wash(box(47, 4, 6, 6), '#c78a78', 0.85) + wash(box(48, 5, 4, 4), PAL.water, 0.55) + ink(box(47, 4, 6, 6), 0.5, 0.8);
  s += wall([[56, 2], [56, 12]]) + wall([[44, 26], [64, 26], [64, 36], [44, 36], [44, 26]]) + wall([[54, 26], [54, 36]]);
  {
    let pil = '';
    for (let a = 45.5; a < 63; a += 2.2) for (let b = 27.5; b < 35; b += 2.2) { const [x, y] = P(a, b); pil += rect(x - 0.4, y - 1.4, 0.8, 1.4); }
    s += inkFill(pil, PAL.brickDark);
  }

  // —— pasarela elevada de la visita ——
  {
    const [a1, b1] = P(-74, 18), [a2, b2] = P(64, 18);
    const yb = -9;
    s += wash(`M${a1} ${f(b1 + yb)}L${a2} ${f(b2 + yb)}L${a2} ${f(b2 + yb + 1.6)}L${a1} ${f(b1 + yb + 1.6)}Z`, '#b08a5a', 0.95);
    let posts = '';
    for (let u = -72; u <= 62; u += 12) { const [x, y] = P(u, 18); posts += `M${x} ${f(y + yb + 1.6)}L${x} ${y}`; }
    s += ink(posts, 0.5, 0.7);
    s += ink(`M${a1} ${f(b1 + yb)}L${a2} ${f(b2 + yb)}M${a1} ${f(b1 + yb - 3.6)}L${a2} ${f(b2 + yb - 3.6)}`, 0.6, 0.9);
    let rail = '';
    for (let u = -72; u <= 62; u += 6) { const [x, y] = P(u, 18); rail += `M${x} ${f(y + yb)}l0 -3.6`; }
    s += ink(rail, 0.35, 0.7);
  }

  // —— los tres pilares interiores de acero corten (la cabeza queda bajo la chapa) ——
  for (const u of [-40, 0, 40]) {
    const [x, y] = P(u, 22);
    s += wash(rect(x - 1.1, y - H, 2.2, H), corten, 0.9) + ink(rect(x - 1.1, y - H, 2.2, H), 0.55, 0.8) + dado(x, y);
  }

  // —— celosía de los costados (se ve la villa a través de las lamas) ——
  for (const u of [-77, 66]) {
    const [x0, y0] = P(u, 0), [x1, y1] = P(u, 44);
    s += wash(`M${x0} ${y0}L${x1} ${y1}L${x1} ${f(y1 - H)}L${x0} ${f(y0 - H)}Z`, '#cfdde0', 0.12);
    let d = '';
    for (let v = 1.5; v < 44; v += 3.4) { const [x, y] = P(u, v); d += `M${x} ${y}L${x} ${f(y - H)}`; }
    s += slat(d, 0.35) + ink(`M${x0} ${y0}L${x1} ${y1}`, 0.4, 0.6);
    for (let v = 4; v < 44; v += 10) s += dado(...P(u, v));
  }

  // —— cubierta: cuatro bóvedas de chapa nervada lacada, en arco atirantado por cables, sobre la
  //    retícula de vigas en H; lucernario en la clave de cada bóveda ——
  const U0 = -77, U1 = 66, n = 4, span = (U1 - U0) / n, rise = 6, NK = 14;
  const [dx, dy] = P(0, 44);
  const arc = (i, ox = 0, oy = 0) => {
    const pts = [];
    for (let k = 0; k <= NK; k++) {
      const t = k / NK;
      pts.push([f(U0 + span * (i + t) + ox), f(-H - 1.2 - rise * Math.sin(Math.PI * t) + oy)]);
    }
    return pts;
  };
  const pl = (pts) => pts.map(([x, y]) => `${x} ${y}`).join('L');
  for (let i = n - 1; i >= 0; i--) {
    const fr = arc(i), bk = arc(i, dx, dy);
    // lomo de la bóveda (de la arista delantera a la trasera); la mitad en sombra, a la derecha
    const half = NK / 2;
    s += `<path d="M${pl(fr)}L${pl(bk.slice().reverse())}Z" fill="${chapa}"/>`; // la chapa es opaca: tapa la celosía del fondo
    s += wash(`M${pl(fr.slice(0, half + 1))}L${pl(bk.slice(0, half + 1).reverse())}Z`, chapa, 0.92);
    s += wash(`M${pl(fr.slice(half))}L${pl(bk.slice(half).reverse())}Z`, chapaS, 0.92);
    // nervios de la chapa: siguen la curva del arco
    let nv = '';
    for (let q = 0.12; q < 1; q += 0.12) nv += 'M' + pl(arc(i, dx * q, dy * q));
    s += ink(nv, 0.25, 0.3);
    // lucernario en la clave, a todo lo largo
    const c0 = fr[half], c1 = bk[half];
    const lz = `M${f(c0[0] - 1.8)} ${c0[1]}L${f(c1[0] - 1.8)} ${c1[1]}L${f(c1[0] + 1.8)} ${c1[1]}L${f(c0[0] + 1.8)} ${c0[1]}Z`;
    s += wash(lz, PAL.water, 0.7) + ink(lz, 0.35, 0.6);
    s += ink('M' + pl(bk), 0.4, 0.5);
    // frente abierto de la bóveda: intradós en sombra y cable tirante bajo el arco
    s += wash(`M${pl(fr)}Z`, PAL.stoneDark, 0.3);
    s += ink('M' + pl(fr), 0.75, 0.9);
    s += `<path d="M${fr[0][0]} ${f(fr[0][1] - 0.8)}L${fr[NK][0]} ${f(fr[NK][1] - 0.8)}" fill="none" stroke="${PAL.ink}" stroke-width=".35" stroke-opacity=".8"/>`;
  }
  // canto de la retícula de vigas en H (1 m) en el frente y en el costado
  s += wash(rect(U0, -H - 1.2, U1 - U0, 2.4), corten, 0.95) + ink(rect(U0, -H - 1.2, U1 - U0, 2.4), 0.7);
  {
    const sd = `M${U1} ${-H - 1.2}L${f(U1 + dx)} ${f(-H - 1.2 + dy)}L${f(U1 + dx)} ${f(-H + 1.2 + dy)}L${U1} ${-H + 1.2}Z`;
    s += wash(sd, corten, 0.8) + ink(sd, 0.6);
  }

  return { body: s, w: 160, h: 66 };
}
