// Castillo de Coca — dibujo propio de #ESTODOBAJADA · Arte
// Coca (Fonseca, último tercio del s. XV): gótico-mudéjar de ladrillo, dos recintos cuadrangulares
// «erizados de torres». Las torres esquineras de ambos recintos son poligonales y en su mitad
// superior se cubren de garitas también poligonales; la del homenaje (esquina NE del recinto
// interior) es cuadrada, de corta alzada, con cubos y garitas curvas. Almenas muy altas, de
// ladrillos curvos en líneas verticales (superficie ondulada), sobre arquetes y dos órdenes de
// ladrillos aplantillados. La barrera, de almenado doble, tiene cuatro torreones ochavados en los
// ángulos, garitones en los lienzos y la puerta entre dos cubos ochavados y almenados; delante, el
// gran foso con taludes chapados de ladrillo y el puente. Saeteras y ventanas de piedra.
// El foso es una cava seca, honda y ancha, excavada en el terreno arenoso; el talud (escarpa) baja
// hasta el fondo y se entra por un puente que lo cruza. Aquí el castillo se alza sobre el borde
// del foso, con la escarpa en talud hasta el fondo arenoso y el labio de la contraescarpa delante.
// De composición: la hondura y anchura del foso (una fuente habla de más de 20 m en algunos
// puntos, sin confirmar), el despiece del chapado y la forma y apoyos del puente.
// Fuentes: en.wikipedia.org (Castillo de Coca), lamaletainquieta.com (Castillo de Coca),
// elespanol.com (escapadas, 2026), indomio.es (Castillo de Coca).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, f, ink, inkFill, rect, shade, wash }) {
  const C = { color: '#d98f72', dark: '#a35d44', light: '#f6d9c2', lime: '#fbf1e4', stone: '#e8dcc0' };
  // almenas altas de ladrillo curvo: remate redondeado y estrías verticales
  const merlons = (x1, x2, y, mw = 2.2, mh = 4.4) => {
    const n = Math.max(1, Math.round((x2 - x1) / (mw * 1.75)));
    const st = (x2 - x1) / n;
    let d = '', fl = '';
    for (let i = 0; i < n; i++) {
      const cx = x1 + i * st + (st - mw) / 2;
      d += `M${f(cx)} ${f(y)}L${f(cx)} ${f(y - mh)}Q${f(cx + mw / 2)} ${f(y - mh - mw * 0.7)} ${f(cx + mw)} ${f(y - mh)}L${f(cx + mw)} ${f(y)}Z`;
      fl += `M${f(cx + mw * 0.36)} ${f(y - 0.4)}l0 ${f(-mh + 0.8)}M${f(cx + mw * 0.68)} ${f(y - 0.4)}l0 ${f(-mh + 0.8)}`;
    }
    return { d, fl };
  };
  // parapeto: almenas sobre dos órdenes de ladrillo aplantillado y una fila de arquetes
  const parapet = (x1, x2, y, o = {}) => {
    const mw = o.mw || 2.2, mh = o.mh || 4.4, pw = 2.6;
    const m = merlons(x1, x2, y, mw, mh);
    let s = wash(rect(x1, y, x2 - x1, pw), C.color, 0.95) + wash(m.d, C.color, 0.92);
    s += wash(rect(x1, y + pw * 0.5, x2 - x1, pw * 0.5), C.dark, 0.3);
    s += ink(rect(x1, y, x2 - x1, pw), 0.75) + ink(`M${f(x1)} ${f(y + pw * 0.5)}L${f(x2)} ${f(y + pw * 0.5)}`, 0.4, 0.6);
    s += ink(m.d, 0.7) + ink(m.fl, 0.3, 0.55);
    // arquetes bajo el parapeto
    const n = Math.max(2, Math.round((x2 - x1) / 2.4)), st = (x2 - x1) / n;
    let a = '';
    for (let i = 0; i < n; i++) a += `M${f(x1 + i * st)} ${f(y + pw + 1.3)}Q${f(x1 + (i + 0.5) * st)} ${f(y + pw - 0.2)} ${f(x1 + (i + 1) * st)} ${f(y + pw + 1.3)}`;
    s += ink(a, 0.4, 0.65);
    return s;
  };
  // paño de ladrillo con sombra lateral e hiladas
  const wall = (x, w, top, bot, o = {}) => {
    const h = bot - top;
    let s = wash(rect(x, top, w, h), o.color || C.color) + shade(x, top, w, h, o.frac ?? 0.3, C.dark, o.sh ?? 0.35);
    if (o.round) s += `<path d="${rect(x + w * 0.14, top, w * 0.2, h)}" fill="#fff4e6" fill-opacity=".3" filter="url(#acuarela)"/>`;
    if (w > 6) s += courses(x, top, w, h, 2.4, 0.16);
    s += ink(rect(x, top, w, h), 0.85);
    return s;
  };
  // facetas de un cuerpo poligonal visto de frente
  const facets = (x, w, top, bot, op = 0.5) =>
    ink(`M${f(x + w * 0.27)} ${f(top)}L${f(x + w * 0.27)} ${f(bot)}M${f(x + w * 0.73)} ${f(top)}L${f(x + w * 0.73)} ${f(bot)}`, 0.45, op);
  // garita colgada (poligonal o curva) con su repisa cónica y troneras
  const garita = (cx, w, top, bot, curva = false) => {
    const x = cx - w / 2;
    let s = wall(x, w, top + 2.6, bot, { round: curva, frac: curva ? 0.42 : 0.3, sh: 0.4 });
    if (!curva) s += facets(x, w, top + 2.6, bot);
    s += parapet(x - 0.5, x + w + 0.5, top, { mw: 1.7, mh: 3.6 });
    const tip = `M${f(x)} ${f(bot)}Q${f(cx)} ${f(bot + w * 0.3)} ${f(cx)} ${f(bot + w * 0.95)}Q${f(cx)} ${f(bot + w * 0.3)} ${f(x + w)} ${f(bot)}Z`;
    const cone = `M${f(x)} ${f(bot)}L${f(cx)} ${f(bot + w * 0.95)}L${f(x + w)} ${f(bot)}Z`;
    s += wash(curva ? tip : cone, C.color) + wash(`M${f(cx)} ${f(bot)}L${f(cx)} ${f(bot + w * 0.95)}L${f(x + w)} ${f(bot)}Z`, C.dark, 0.5);
    s += ink(cone, 0.7) + ink(`M${f(x + 0.3)} ${f(bot + 0.9)}L${f(x + w - 0.3)} ${f(bot + 0.9)}`, 0.35, 0.6);
    s += inkFill(rect(cx - 0.35, top + 5, 0.7, 2.4)) + inkFill(`M${f(cx - 0.8)} ${f(top + 7.4)}l1.6 0l0 0.8l-1.6 0Z`);
    return s;
  };
  // torre esquinera poligonal con garitas poligonales en su mitad superior
  const polyTower = (x, w, top, bot, gw = 5.4) => {
    let s = wall(x, w, top + 2.6, bot);
    s += facets(x, w, top + 2.6, bot);
    s += parapet(x - 0.6, x + w + 0.6, top);
    const mid = top + (bot - top) * 0.5;
    for (const gx of [x + gw * 0.3, x + w / 2, x + w - gw * 0.3]) s += garita(gx, gx === x + w / 2 ? gw * 1.1 : gw, top - 2.5, mid);
    return s;
  };
  // saetera de piedra
  const loop = (cx, y, h = 3.6) => wash(rect(cx - 0.9, y - 0.6, 1.8, h + 1.2), C.stone, 0.95) + inkFill(rect(cx - 0.3, y, 0.6, h));
  // lacería blanca: cinta de rombos enlazados
  const laceria = (x1, x2, y, hh = 2.2) => {
    let d = '';
    const n = Math.round((x2 - x1) / (hh * 1.4)), st = (x2 - x1) / n;
    for (let i = 0; i < n; i++) {
      const a = x1 + i * st;
      d += `M${f(a)} ${f(y + hh / 2)}L${f(a + st / 2)} ${f(y)}L${f(a + st)} ${f(y + hh / 2)}L${f(a + st / 2)} ${f(y + hh)}Z`;
    }
    return wash(rect(x1, y - 0.3, x2 - x1, hh + 0.6), C.lime, 0.85) + ink(d, 0.35, 0.7);
  };

  let s = '';
  // ——— recinto interior (detrás, más alto)
  s += wall(-60, 120, -58, -30) + parapet(-60, 60, -60.6);
  s += wall(-25, 9, -66, -30, { round: true, frac: 0.42 }) + parapet(-25.5, -15.5, -68.6, { mw: 1.8 }); // cubo del lienzo
  s += loop(-20.5, -56) + loop(2, -50) + loop(-42, -50);
  s += polyTower(-70, 17, -74, -30); // esquinera izquierda
  s += polyTower(52, 15, -70, -30, 5); // esquinera derecha
  // torre del homenaje: cuadrada, ancha, con cubo central, garitas curvas y cinta de lacería
  s += wall(14, 30, -86, -30, { frac: 0.28 }) + laceria(14, 44, -83);
  s += wall(25.5, 7, -88, -30, { round: true, frac: 0.42 }) + parapet(25, 33, -90.6, { mw: 1.8 });
  s += parapet(13.5, 44.5, -88.6);
  s += garita(14.2, 6, -93, -73, true) + garita(43.8, 6, -93, -73, true);
  for (const wx of [18.4, 36.8]) s += wash(rect(wx, -66.8, 3.6, 5.2), C.stone, 0.95) + inkFill(rect(wx + 0.6, -66, 2.4, 3.8));
  s += loop(29, -56) + loop(20.2, -50) + loop(38.6, -50);

  // ——— barrera exterior: almenado doble, garitones en los lienzos
  s += wall(-72, 144, -30, -12) + parapet(-72, 72, -33);
  s += ink('M-72 -22.5L72 -22.5', 0.45, 0.55) + ink(merlons(-72, 72, -22.5, 1.6, 2.6).d, 0.35, 0.55);
  for (const x of [-56, -38, 22, 44, 60]) s += loop(x, -20, 2.8);
  s += garita(-46, 5, -36, -23) + garita(34, 5, -36, -23);
  // torreones ochavados de los ángulos
  s += polyTower(-84, 16, -44, -12, 5);
  s += polyTower(68, 16, -44, -12, 5);
  // puerta entre dos cubos ochavados y almenados
  s += wall(-15, 12, -36, -12) + parapet(-15, -3, -38.6);
  s += wash('M-12.4 -12L-12.4 -21A3.4 3.4 0 0 1 -5.6 -21L-5.6 -12Z', C.stone, 0.95);
  s += inkFill('M-11.2 -12L-11.2 -20.6A2.2 2.2 0 0 1 -6.8 -20.6L-6.8 -12Z');
  s += ink('M-12.4 -12L-12.4 -21A3.4 3.4 0 0 1 -5.6 -21L-5.6 -12', 0.6);
  for (const cx of [-21, 3]) {
    s += wall(cx - 6, 12, -40, -12, { frac: 0.34 }) + facets(cx - 6, 12, -40, -12) + parapet(cx - 6.5, cx + 6.5, -42.6);
    s += laceria(cx - 6, cx + 6, -38) + loop(cx, -28) + loop(cx, -20, 2.6);
  }

  // El castillo se alza sobre el borde del foso: todo lo anterior sube DF unidades.
  const DF = 14, B = -12 - DF; // B: pie de la barrera, arranque de la escarpa
  s = `<g transform="translate(0 ${-DF})">${s}</g>`;

  // ——— gran foso seco, hondo y ancho, excavado en la arena: la escarpa en talud, chapada de
  // ladrillo, baja desde el pie de la barrera hasta el fondo; delante, el labio de la contraescarpa
  const yF = -7.5; // fondo del foso
  const talud = `M-86 ${B}L86 ${B}L95 ${yF}L-95 ${yF}Z`;
  s += wash(talud, C.color, 0.88) + wash(`M28 ${B}L86 ${B}L95 ${yF}L34 ${yF}Z`, C.dark, 0.38);
  s += wash(`M-95 ${yF}L95 ${yF}L94 ${yF - 3}L-94 ${yF - 3}Z`, C.dark, 0.3); // pie del talud, en sombra
  // hiladas del chapado, que se abren con el talud, y juntas verticales sueltas
  let hil = '', jun = '';
  for (let i = 1; i < 7; i++) {
    const y = B + i * (yF - B) / 7, hw = 86 + 9 * i / 7;
    hil += `M${f(-hw + 0.5)} ${f(y)}L${f(hw - 0.5)} ${f(y)}`;
    for (let x = -hw + 3 + R() * 5; x < hw - 3; x += 7 + R() * 9) jun += `M${f(x)} ${f(y)}l0 ${f((yF - B) / 7)}`;
  }
  s += ink(talud, 0.85) + ink(hil, 0.3, 0.45) + ink(jun, 0.25, 0.35);
  // fondo arenoso del foso
  s += wash(`M-95 ${yF}L95 ${yF}L96 -3L-96 -3Z`, '#cdb47e', 0.8) + wash(`M-95 ${yF}L95 ${yF}L95.5 ${yF + 1.6}L-95.5 ${yF + 1.6}Z`, '#8a7650', 0.45);
  s += ink(`M-95 ${yF}L95 ${yF}`, 0.55, 0.7);
  // labio de la contraescarpa, en primer término, con la hierba del borde
  s += wash('M-97 -3Q-40 -4.4 0 -3.4Q40 -2.4 97 -3L97 0L-97 0Z', '#dcc48f', 0.85);
  s += ink('M-97 -3Q-40 -4.4 0 -3.4Q40 -2.4 97 -3', 0.8, 0.85);
  s += wash('M-98 0Q-40 -0.8 0 0Q40 0.8 98 0L98 3.5Q0 6 -98 3.5Z', PAL.green, 0.55) + ink('M-96 0.2Q-40 -0.6 0 0.3T96 0.2', 0.6, 0.7);

  // ——— puente sobre el foso hasta la puerta, de frente (las fuentes no describen sus apoyos)
  // sombra que el tablero echa sobre el talud y el fondo
  s += wash(`M-5.4 ${B}L-2.6 ${B}L2.4 ${yF}L-1.6 ${yF}Z`, C.dark, 0.5);
  const deck = `M-12.6 ${B}L-5.4 ${B}L-1 -2.6L-17 -2.6Z`;
  s += wash(deck, C.stone, 0.97) + wash(`M-9 ${B}L-5.4 ${B}L-1 -2.6L-9 -2.6Z`, '#bfae8c', 0.4) + ink(deck, 0.8);
  // canto del tablero, que se despega del talud
  const canto = `M-5.4 ${B}L-4.6 ${B + 1.2}L-0.2 -1.6L-1 -2.6Z`;
  s += wash(canto, '#8f7a58', 0.85) + ink(canto, 0.5, 0.8);
  // pretiles
  s += ink(`M-12.6 ${B}L-12.6 ${B - 2.2}L-17 -4.8L-17 -2.6M-5.4 ${B}L-5.4 ${B - 2.2}L-1 -4.8L-1 -2.6`, 0.65);
  s += ink(Array.from({ length: 6 }, (_, i) => { const t = (i + 0.6) / 6.4, y = -4 + (B + 1 + 4) * t; return `M${f(-16.4 + 3.9 * t)} ${f(y)}l${f(14.8 - 6.6 * t)} 0`; }).join(''), 0.28, 0.5);
  s += ink(`M${f(-44 + R())} 2.6l3 0M${f(32 + R())} 2.8l4 0`, 0.4, 0.5);
  return { body: `<g transform="scale(.82)">${s}</g>`, w: 160, h: 94 };
}
