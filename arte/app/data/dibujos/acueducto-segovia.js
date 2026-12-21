// Acueducto de Segovia — dibujo propio de #ESTODOBAJADA · Arte
// Puente del acueducto romano (finales del s. I – principios del s. II) visto en el
// Azoguejo, su tramo más alto (≈ 28 m con la cimentación).
// Lo que dicen las fuentes y se dibuja:
// - Dos niveles de arcos de medio punto sobre pilares; los pilares de arriba son más bajos
//   y estrechos (≈ 1,8 × 2,5 m) que los de abajo (≈ 2,4 × 3 m) y los arcos superiores tienen
//   ≈ 5 m de luz; en el tramo alto los arcos van doblados (44 arcos dobles).
// - Bloques de granito colocados sin argamasa, en hiladas como de ladrillo grande.
// - Molduras sencillas: la cornisa que separa los dos niveles y la imposta de los arcos.
// - Sotabanco intermedio: tres hiladas de sillares sobre la cornisa entre los dos niveles, que
//   sirven de basamento a los tres pilares centrales de arriba, enmarcado por piezas molduradas;
//   en sus dos caras iba la dedicatoria de letras de bronce, de la que quedan los agujeros de los
//   anclajes (se dibujan en dos renglones). Los dos arcos de arriba que apoyan en él son más cortos.
// - Hornacinas en el pilar central de arriba, una por cara (hoy con una Virgen; la otra, vacía).
// - Los tres pilares centrales de abajo, los más altos, se recrecen cada 3,6 m (12 pies) ≈ medio
//   pie por escalón, cada uno subrayado con cornisa corrida; el cuerpo de arriba mide 5,1 m.
// - Ático corrido sobre la cornisa superior, con el canal (specus) en su coronación.
// - El terreno sube hacia los lados, de modo que los arcos de abajo se acortan.
// De composición (las fuentes no lo precisan): el número de arcos visibles, la altura exacta
// de cada piso, el tamaño de la hornacina y el texto de la dedicatoria (no se escribe). No se
// dibujan las «huellas del demonio» ni casas.
// Fuentes: en.wikipedia.org (Aqueduct of Segovia), turismodesegovia.com (folleto del Acueducto
// 2025), jcyl.es (folleto del Acueducto: «largo sotabanco enmarcado por piezas molduradas» entre
// las dos hileras de arcos), Informes de la Construcción (CSIC, estudio del Acueducto: sotabanco,
// nichos del pilar central, escalonamiento de los pilares), miradormadrid.com (hornacinas).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, f, j, ground, ink, inkFill, rect, wash }) {
  const G = { color: '#bdb5a2', dark: '#7f7867', light: '#e2dccb' };  // granito
  const paper = '#f4ecd9';
  const n = 8, W = 150, x0 = -W / 2, bay = W / n;
  const gnd = (x) => -14 * Math.pow(Math.min(1, Math.abs(x) / 75), 2);   // terreno que sube a los lados

  // cotas
  const TOP = -108, COPE = -104.5, ATTIC = -96;  // remate, canal y arranque del ático
  const U_SPR = -86, U_BASE = -73;               // arcos de arriba: arranque y base
  const CORN = -69.5;                            // cornisa entre los dos niveles
  const L_SPR = -59;                             // arranque de los arcos de abajo
  const upPier = 5.4, loPier = 7.2;
  const SOT = 7;                                 // sotabanco intermedio: tres hiladas sobre la cornisa
  const STEPPED = [3, 4, 5];                     // los tres pilares centrales, los más altos, escalonan
  const STEPS = [[-39, 0.5], [-25, 1], [-11, 1.5]];  // cada 3,6 m (≈ 14) un recrecimiento con cornisa

  let s = '';

  // masa de granito (silueta completa) y luz/sombra general
  const silhouette = `M${x0} ${f(gnd(x0))}L${x0} ${TOP}L${x0 + W} ${TOP}L${x0 + W} ${f(gnd(x0 + W))}Q0 2 ${x0} ${f(gnd(x0))}Z`;
  s += wash(silhouette, G.color, 0.9);
  s += `<path d="${rect(x0, TOP, W, 14)}" fill="${G.dark}" fill-opacity=".18" filter="url(#acuarela)"/>`;

  // huecos de los arcos (se ve el papel a través)
  // lado de un hueco, de abajo arriba; junto a un pilar escalonado se estrecha hacia el suelo
  const side = (x, yb, stepped, dir) => {
    if (!stepped) return [[x, yb]];
    const pts = [];
    for (let k = STEPS.length - 1; k >= 0; k--) {
      const [y, off] = STEPS[k], below = k === STEPS.length - 1 ? yb : STEPS[k + 1][0];
      pts.push([x + dir * off, below], [x + dir * off, y]);
    }
    pts.push([x, STEPS[0][0]]);
    return pts;
  };
  const holeEdges = (h, ya = h.yb, yb2 = h.yb) => {
    const r = h.ow / 2, a = h.cx - r, b = h.cx + r;
    const L = side(a, ya, h.sl, 1), Rr = side(b, yb2, h.sr, -1).reverse();
    return `M${L.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}L${f(a)} ${f(h.yspr)}A${f(r)} ${f(r)} 0 0 1 ${f(b)} ${f(h.yspr)}L${Rr.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}`;
  };
  const holes = [];
  for (let i = 0; i < n; i++) {
    const cx = x0 + bay * (i + 0.5);
    holes.push({ cx, ow: bay - loPier, yb: 2, yspr: L_SPR, low: true, sl: STEPPED.includes(i), sr: STEPPED.includes(i + 1) });
    // los dos arcos de arriba que apoyan en el sotabanco arrancan más altos
    const onSot = STEPPED.includes(i) && STEPPED.includes(i + 1);
    holes.push({ cx, ow: bay - upPier, yb: onSot ? U_BASE - SOT : U_BASE, yspr: U_SPR, low: false });
  }
  for (const h of holes) s += `<path d="${holeEdges(h)}Z" fill="${paper}"/>`;

  // el suelo se ve por los arcos de abajo
  const slope = Array.from({ length: 31 }, (_, i) => { const x = x0 + (W * i) / 30; return `L${f(x)} ${f(gnd(x) + 0.4)}`; }).join('');
  s += ground(170, PAL.green);
  s += wash(`M-92 3L-92 ${f(gnd(x0) + 4)}Q-86 ${f(gnd(x0) - 1)} ${x0} ${f(gnd(x0) + 0.4)}${slope}Q86 ${f(gnd(x0 + W) - 1)} 92 ${f(gnd(x0 + W) + 4)}L92 3Z`, PAL.green, 0.7);
  s += ink(`M${x0} ${f(gnd(x0) + 0.4)}${slope}`, 0.6, 0.55);

  // sombra en el intradós y en la cara lateral de cada pilar
  for (const h of holes) {
    const r = h.ow / 2, yb = h.low ? gnd(h.cx + r) : h.yb;
    s += `<path d="M${f(h.cx + r - 2.4)} ${f(yb)}L${f(h.cx + r - 2.4)} ${f(h.yspr)}A${f(r)} ${f(r)} 0 0 0 ${f(h.cx + r * 0.2)} ${f(h.yspr - r * 0.98)}A${f(r)} ${f(r)} 0 0 1 ${f(h.cx + r)} ${f(h.yspr)}L${f(h.cx + r)} ${f(yb)}Z" fill="${G.dark}" fill-opacity=".38" filter="url(#acuarela)"/>`;
  }
  // luz en la cara de los pilares
  for (let i = 0; i <= n; i++) {
    const px = x0 + bay * i;
    if (i > 0 && i < n) s += `<path d="${rect(px - loPier / 2 + 0.6, L_SPR, 2.2, Math.max(4, gnd(px) - L_SPR))}" fill="${G.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
  }

  // sillares de granito: hiladas con juntas verticales, solo sobre la fábrica (no en los huecos)
  const inHole = (x, y) => holes.some((h) => {
    const r = h.ow / 2;
    if (x < h.cx - r - 0.3 || x > h.cx + r + 0.3 || y > h.yb) return false;
    if (y >= h.yspr) return true;
    return Math.hypot(x - h.cx, y - h.yspr) <= r + 0.3;
  });
  let joints = '';
  let row = 0;
  for (let y = TOP + 3.2; y < -1; y += 3.2, row++) {
    let x = x0 + (row % 2 ? 1.5 : 3.5);
    while (x < x0 + W - 1) {
      const len = 3.6 + R() * 2.4;
      const xe = Math.min(x + len, x0 + W);
      if (y < gnd(x) && y < gnd(xe) && !inHole(x, y) && !inHole(xe, y) && !inHole((x + xe) / 2, y) && R() > 0.25) {
        joints += `M${f(x)} ${f(y)}l${f(xe - x)} 0`;
        if (!inHole(xe, y - 1.6) && R() > 0.35) joints += `M${f(xe)} ${f(y)}l0 -3.2`;
      }
      x = xe + 0.4;
    }
  }
  s += ink(joints, 0.4, 0.42);

  // dovelas de los arcos
  let vous = '';
  for (const h of holes) {
    const r = h.ow / 2, k = h.low ? 7 : 7;
    for (let q = 1; q < k; q++) {
      const a = Math.PI - (q * Math.PI) / k;
      const c = Math.cos(a), sn = Math.sin(a);
      vous += `M${f(h.cx + c * r)} ${f(h.yspr - sn * r)}l${f(c * 2.6)} ${f(-sn * 2.6)}`;
    }
  }
  s += ink(vous, 0.5, 0.75);

  // molduras: cornisa entre niveles, imposta de arranque y moldura intermedia de los pilares bajos
  s += wash(rect(x0 - 1.2, CORN - 1.6, W + 2.4, 3.2), G.light, 0.6);
  s += ink(`M${x0 - 1.2} ${CORN - 1.6}L${x0 + W + 1.2} ${CORN - 1.6}M${x0 - 1.2} ${CORN + 1.6}L${x0 + W + 1.2} ${CORN + 1.6}`, 0.8);
  s += `<path d="${rect(x0 - 1.2, CORN + 1.6, W + 2.4, 1.6)}" fill="${G.dark}" fill-opacity=".35" filter="url(#acuarela)"/>`;
  let imp = '', stp = '';
  for (let i = 0; i <= n; i++) {
    const px = x0 + bay * i;
    const lo = [Math.max(x0, px - loPier / 2), Math.min(x0 + W, px + loPier / 2)];
    const up = [Math.max(x0, px - upPier / 2), Math.min(x0 + W, px + upPier / 2)];
    imp += `M${f(lo[0] - (i > 0 ? 0.8 : 0))} ${L_SPR}L${f(lo[1] + (i < n ? 0.8 : 0))} ${L_SPR}`;
    imp += `M${f(up[0] - (i > 0 ? 0.7 : 0))} ${U_SPR}L${f(up[1] + (i < n ? 0.7 : 0))} ${U_SPR}`;
    // recrecimientos de los pilares centrales, cada uno subrayado con cornisa corrida
    if (STEPPED.includes(i)) for (const [y, off] of STEPS) {
      s += wash(rect(lo[0] - off - 0.7, y - 0.4, loPier + 2 * off + 1.4, 1.5), G.light, 0.55);
      stp += `M${f(lo[0] - off - 0.7)} ${y}L${f(lo[1] + off + 0.7)} ${y}`;
      s += `<path d="${rect(lo[0] - off - 0.7, y + 0.3, loPier + 2 * off + 1.4, 1)}" fill="${G.dark}" fill-opacity=".3" filter="url(#acuarela)"/>`;
    }
  }
  s += ink(imp, 0.75, 0.9) + ink(stp, 0.55, 0.8);

  // ático con el canal y su remate
  s += ink(`M${x0} ${ATTIC}L${x0 + W} ${ATTIC}`, 0.55, 0.6);
  s += wash(rect(x0 - 0.8, TOP, W + 1.6, COPE - TOP), G.light, 0.55);
  s += ink(`M${x0 - 0.8} ${COPE}L${x0 + W + 0.8} ${COPE}`, 0.8);

  // sotabanco intermedio: basamento de los tres pilares centrales de arriba, enmarcado por
  // molduras; en él iba la dedicatoria de letras de bronce (quedan los agujeros de los anclajes)
  {
    const sx1 = -bay - upPier / 2, sx2 = bay + upPier / 2, sy2 = CORN - 1.6, sy1 = U_BASE - SOT;
    s += wash(rect(sx1, sy1, sx2 - sx1, sy2 - sy1), G.light, 0.6);
    s += ink(rect(sx1, sy1, sx2 - sx1, sy2 - sy1), 0.8);
    s += ink(rect(sx1 + 1.1, sy1 + 1.1, sx2 - sx1 - 2.2, sy2 - sy1 - 2.2), 0.45, 0.8);   // marco moldurado
    s += ink(`M${f(sx1)} ${f(sy1 + (sy2 - sy1) / 3)}l1.1 0M${f(sx2)} ${f(sy1 + (sy2 - sy1) / 3)}l-1.1 0M${f(sx1)} ${f(sy1 + 2 * (sy2 - sy1) / 3)}l1.1 0M${f(sx2)} ${f(sy1 + 2 * (sy2 - sy1) / 3)}l-1.1 0`, 0.35, 0.6);
    let pins = '';
    for (const yy of [sy1 + 2.9, sy2 - 2.6]) for (let q = 0; q < 30; q++) {
      if (R() > 0.3) pins += `M${f(sx1 + 3 + q * ((sx2 - sx1 - 6) / 29) + j(0.3))} ${f(yy + j(0.4))}l.45 0`;
    }
    s += ink(pins, 0.55, 0.55);
  }

  // hornacina en el pilar central de arriba (hoy con una Virgen; la de la otra cara, vacía)
  const nx = 0, nyb = U_BASE - SOT - 1.2, nw = 3.4, nh = 10.5;
  s += ink(`M${f(nx - nw / 2 - 0.8)} ${f(nyb + 0.6)}L${f(nx + nw / 2 + 0.8)} ${f(nyb + 0.6)}`, 0.6);  // repisa
  s += inkFill(`M${f(nx - nw / 2)} ${f(nyb)}L${f(nx - nw / 2)} ${f(nyb - nh + nw / 2)}A${f(nw / 2)} ${f(nw / 2)} 0 0 1 ${f(nx + nw / 2)} ${f(nyb - nh + nw / 2)}L${f(nx + nw / 2)} ${f(nyb)}Z`, '#6d6456');
  s += wash(`M${f(nx - 1.1)} ${f(nyb - 0.3)}L${f(nx - 0.7)} ${f(nyb - 6.6)}Q${f(nx)} ${f(nyb - 8.4)} ${f(nx + 0.7)} ${f(nyb - 6.6)}L${f(nx + 1.1)} ${f(nyb - 0.3)}Z`, '#e8dcc0', 0.95);
  s += ink(`M${f(nx - 1.1)} ${f(nyb - 0.3)}L${f(nx - 0.7)} ${f(nyb - 6.6)}Q${f(nx)} ${f(nyb - 8.4)} ${f(nx + 0.7)} ${f(nyb - 6.6)}L${f(nx + 1.1)} ${f(nyb - 0.3)}`, 0.45, 0.85);
  s += `<circle cx="${nx}" cy="${f(nyb - 8.3)}" r=".8" fill="#e8dcc0" stroke="${PAL.ink}" stroke-width=".35"/>`;

  // contornos de tinta: silueta y arcos
  s += ink(`M${x0} ${f(gnd(x0))}L${x0} ${TOP}L${x0 + W} ${TOP}L${x0 + W} ${f(gnd(x0 + W))}`, 1.1);
  for (const h of holes) {
    const r = h.ow / 2;
    const ya = h.low ? gnd(h.cx - r) : h.yb, yb2 = h.low ? gnd(h.cx + r) : h.yb;
    s += ink(holeEdges(h, ya, yb2), h.low ? 0.95 : 0.85);
  }

  // matas al pie
  for (const x of [-70, -36, 38, 66]) s += wash(`M${x - 4} ${f(gnd(x) + 0.5)}Q${x - 2} ${f(gnd(x) - 4)} ${x} ${f(gnd(x) - 3)}Q${x + 3} ${f(gnd(x) - 4.5)} ${x + 5} ${f(gnd(x) + 0.5)}Z`, PAL.greenDark, 0.6);

  return { body: s, w: 175, h: 120 };
}
