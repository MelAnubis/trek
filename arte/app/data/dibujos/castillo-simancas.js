// Castillo de Simancas (Archivo General) — dibujo propio de #ESTODOBAJADA · Arte
// Fortaleza de los Enríquez (1467-1480) sobre la antigua alcazaba, convertida en Archivo de la Corona
// por Carlos V y reformada para ese uso por Juan de Herrera (proyecto de 1578) y Francisco de Mora.
// Dos recintos de piedra (sillería): el exterior, de planta pentagonal, con lienzos almenados y cubos
// cilíndricos levantados a lo largo del terraplén interno de un foso ancho de fuerte talud en alambor,
// que se cruza por dos puentes (oeste y norte); el interior, el castillo-archivo propiamente dicho,
// en torno a un patio, con tres torres-cubo en las esquinas y la cuarta, más fuerte, en casamata
// (el cubo del Archivo). Felipe II mandó rematar las torres en punta; la Torre del Obispo lleva la
// linterna acampanada proyectada en el s. XVI.
// La puerta que queda (de las tres originales) está custodiada por dos grandes cubos y ante ella estuvo
// el puente levadizo; el foso, ahondado y ensanchado, está hoy ajardinado (encinas, almendros, moreras).
// Pendiente: las fuentes no precisan el número de cubos de la barrera, la forma exacta de los puentes
// ni el material de las cubiertas apuntadas (se pintan en tono neutro oscuro, sin afirmar pizarra).
// Fuentes: es.wikipedia.org (Castillo de Simancas), monumentalnet.org (VA-CAS-001),
// terranostrum.es, castillospedia.com, turismocastillayleon.com, arteguias.com, viajesyrutas.es,
// cultura.gob.es (Archivo General de Simancas, obras de urbanización del foso).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, crenels, f, ground, ink, inkFill, rect, roundTree, wash, windowSlit }) {
  const C = { color: '#dccaa0', dark: '#a28c62', light: '#fff4dc' };
  const TECHO = '#77767a', TECHO_OSC = '#4f4d52';
  const B = -12; // borde del terraplén (escarpa) sobre el foso

  // lienzo almenado
  const wall = (x1, x2, top, bot, o = {}) => {
    const body = rect(x1, top, x2 - x1, bot - top);
    let s = wash(body, C.color);
    if (o.crenels !== false) s += wash(crenels(x1, x2, top, 2.6, 2.6) + 'Z', C.color, 0.8);
    s += `<path d="${rect(x1, bot - (bot - top) * 0.4, x2 - x1, (bot - top) * 0.4)}" fill="${C.dark}" fill-opacity="${o.sombra ?? 0.22}" filter="url(#acuarela)"/>`;
    s += courses(x1, top, x2 - x1, bot - top, 3.4, 0.16) + ink(body, 0.85);
    if (o.crenels !== false) s += ink(crenels(x1, x2, top, 2.6, 2.6), 0.75);
    return s;
  };
  // fuste cilíndrico (sin remate)
  const fuste = (cx, r, top, bot) => {
    const x = cx - r;
    const body = `M${f(x)} ${f(top)}L${f(x)} ${f(bot)}Q${f(cx)} ${f(bot + r * 0.4)} ${f(x + 2 * r)} ${f(bot)}L${f(x + 2 * r)} ${f(top)}Q${f(cx)} ${f(top + r * 0.35)} ${f(x)} ${f(top)}Z`;
    let s = wash(body, C.color);
    s += `<path d="${rect(cx + r * 0.2, top, r * 0.8, bot - top)}" fill="${C.dark}" fill-opacity=".45" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(x + r * 0.25, top, r * 0.35, bot - top)}" fill="${C.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    s += courses(x + 0.8, top, 2 * r - 1.6, bot - top, 3.6, 0.16);
    return s + ink(body, 0.85);
  };
  // cubo almenado de la barrera
  const cubo = (cx, r, top, bot) => {
    const cr = crenels(cx - r - 0.4, cx + r + 0.4, top, 2.3, 2.5);
    return fuste(cx, r, top, bot) + wash(cr + 'Z', C.color, 0.8) + ink(cr, 0.7);
  };
  // torre del castillo-archivo rematada «en punta» (chapitel cónico), con cornisa
  const torre = (cx, r, top, bot, alto, o = {}) => {
    let s = fuste(cx, r, top, bot);
    s += ink(`M${f(cx - r - 0.8)} ${f(top + 0.6)}Q${f(cx)} ${f(top + r * 0.4 + 0.6)} ${f(cx + r + 0.8)} ${f(top + 0.6)}`, 0.7, 0.8);
    if (o.campana) {
      // linterna acampanada de la Torre del Obispo
      const bw = r + 1, bh = alto * 0.55;
      const camp = `M${f(cx - bw)} ${f(top)}Q${f(cx - bw * 0.5)} ${f(top - bh * 0.12)} ${f(cx - bw * 0.52)} ${f(top - bh * 0.5)}Q${f(cx - bw * 0.55)} ${f(top - bh)} ${f(cx - bw * 0.2)} ${f(top - bh)}L${f(cx + bw * 0.2)} ${f(top - bh)}Q${f(cx + bw * 0.55)} ${f(top - bh)} ${f(cx + bw * 0.52)} ${f(top - bh * 0.5)}Q${f(cx + bw * 0.5)} ${f(top - bh * 0.12)} ${f(cx + bw)} ${f(top)}Q${f(cx)} ${f(top + 1.6)} ${f(cx - bw)} ${f(top)}Z`;
      s += wash(camp, TECHO) + `<path d="M${f(cx + 1)} ${f(top - bh)}L${f(cx + bw * 0.2)} ${f(top - bh)}Q${f(cx + bw * 0.55)} ${f(top - bh)} ${f(cx + bw * 0.52)} ${f(top - bh * 0.5)}Q${f(cx + bw * 0.5)} ${f(top - bh * 0.12)} ${f(cx + bw)} ${f(top)}L${f(cx + 1)} ${f(top + 1)}Z" fill="${TECHO_OSC}" fill-opacity=".45" filter="url(#acuarela)"/>`;
      s += ink(camp, 0.85);
      // cuerpo de la linterna, con vanos, y su remate en punta
      const lw = bw * 0.24, lt = top - bh - alto * 0.22;
      s += wash(rect(cx - lw, lt, lw * 2, alto * 0.22), C.color) + ink(rect(cx - lw, lt, lw * 2, alto * 0.22), 0.75);
      s += inkFill(rect(cx - 0.6, lt + 1.2, 1.2, alto * 0.22 - 2.4));
      const pt = `M${f(cx - lw - 0.6)} ${f(lt)}L${f(cx)} ${f(lt - alto * 0.28)}L${f(cx + lw + 0.6)} ${f(lt)}Z`;
      s += wash(pt, TECHO) + ink(pt, 0.75) + ink(`M${f(cx)} ${f(lt - alto * 0.28)}l0 -3`, 0.5, 0.85);
    } else {
      const cono = `M${f(cx - r - 1)} ${f(top)}L${f(cx)} ${f(top - alto)}L${f(cx + r + 1)} ${f(top)}Q${f(cx)} ${f(top + 1.6)} ${f(cx - r - 1)} ${f(top)}Z`;
      s += wash(cono, TECHO) + `<path d="M${f(cx)} ${f(top - alto)}L${f(cx + r + 1)} ${f(top)}L${f(cx + r * 0.2)} ${f(top + 1.2)}Z" fill="${TECHO_OSC}" fill-opacity=".5" filter="url(#acuarela)"/>`;
      s += ink(cono, 0.85) + ink(`M${f(cx)} ${f(top - alto)}l0 -2.6`, 0.5, 0.85);
      // hiladas de escamas de la cubierta
      s += ink(Array.from({ length: 3 }, (_, i) => {
        const k = (i + 1) / 4, yy = top - alto * (1 - k), hw = (r + 1) * k;
        return `M${f(cx - hw)} ${f(yy)}Q${f(cx)} ${f(yy + 0.8 * k)} ${f(cx + hw)} ${f(yy)}`;
      }).join(''), 0.4, 0.55);
    }
    for (let i = 0; i < (o.vanos ?? 1); i++) s += windowSlit(cx - 0.8 - r * 0.15, top + 6 + i * 9, 1.6, 3.6);
    return s;
  };

  let s = ground(158, PAL.greenDark);

  // ——— foso ancho con escarpa en talud (alambor) bajo la barrera
  const foso = `M-80 1L-72 1L-66 ${B}L68 ${B}L74 1L82 1Q0 6 -80 1Z`;
  s += wash(`M-74 1Q0 4 76 1L72 -3Q0 -1 -70 -3Z`, '#b7a77d', 0.55);
  const alambor = `M-70 -3L-64 ${B}L66 ${B}L72 -3Q0 -1 -70 -3Z`;
  s += wash(alambor, C.color) + `<path d="${alambor}" fill="${C.dark}" fill-opacity=".38" filter="url(#acuarela)"/>`;
  s += courses(-66, B, 134, 9, 2.6, 0.18) + ink(alambor, 0.85);
  s += `<path d="M-70 -3Q0 -1 72 -3L76 1Q0 4 -74 1Z" fill="#6f6346" fill-opacity=".45" filter="url(#acuarela)"/>`;
  s += ink(`M-70 -3Q0 -1 72 -3`, 0.6, 0.7) + ink(foso, 0.4, 0.4);

  // ——— castillo-archivo (recinto interior, detrás y más alto)
  const IT = -48, IB = B - 14;
  const cuerpo = rect(-36, IT, 76, IB - IT);
  s += wash(cuerpo, C.color) + `<path d="${rect(-36, IT, 76, 6)}" fill="${C.dark}" fill-opacity=".28" filter="url(#acuarela)"/>`;
  s += courses(-36, IT, 76, IB - IT, 3.4, 0.14) + ink(cuerpo, 0.85);
  // cornisa y cubierta a dos aguas del cuerpo del archivo
  s += ink(`M-37 ${IT + 0.6}l78 0`, 0.6, 0.8);
  const tejado = `M-37 ${IT}L-31 ${IT - 6}L35 ${IT - 6}L41 ${IT}Z`;
  s += wash(tejado, TECHO, 0.8) + ink(tejado, 0.7);
  // vanos del archivo (pocos y pequeños)
  for (const x of [-22, -8, 6, 20]) s += inkFill(rect(x, IT + 6, 2.2, 3.4));
  // torres en las esquinas del patio: al fondo, más pequeña
  s += torre(4, 4.2, IT - 8, IT + 2, 13, { vanos: 1 });
  // Torre del Obispo, con su linterna acampanada (izquierda)
  s += torre(-36, 6, IT - 16, IB, 30, { campana: true, vanos: 2 });
  // cubo del Archivo, el más fuerte (derecha)
  s += torre(40, 8, IT - 12, IB, 20, { vanos: 2 });

  // ——— barrera exterior: planta pentagonal con torres en las esquinas. Se ve el lienzo de la
  // puerta de frente y, a la derecha, el lienzo siguiente que se aleja en escorzo.
  const BT = -28;
  // lienzo en escorzo (más lejos: arranca más alto y es más bajo), sobre su escarpa
  const ex1 = 50, ex2 = 74, dy = 7, dh = 3;
  const esc = `M${ex1} ${B}L${ex2} ${B - dy}L${ex2 + 2.4} ${B}Z`;
  s += wash(esc, C.color) + `<path d="${esc}" fill="${C.dark}" fill-opacity=".45" filter="url(#acuarela)"/>` + ink(esc, 0.6, 0.6);
  const lado = `M${ex1} ${BT}L${ex2} ${BT - dy + dh}L${ex2} ${B - dy}L${ex1} ${B}Z`;
  s += wash(lado, C.color) + `<path d="${lado}" fill="${C.dark}" fill-opacity=".32" filter="url(#acuarela)"/>`;
  s += ink(Array.from({ length: 4 }, (_, i) => {
    const k = (i + 1) / 5;
    return `M${f(ex1 + 1)} ${f(BT + (B - BT) * k)}L${f(ex2 - 1)} ${f(BT - dy + dh + (B - BT - dh) * k - 0.4)}`;
  }).join(''), 0.25, 0.35);
  s += ink(lado, 0.8);
  // almenas del lienzo en escorzo, cada vez más pequeñas
  s += ink(Array.from({ length: 6 }, (_, i) => {
    const t = (i + 0.3) / 6, x = ex1 + (ex2 - ex1) * t, y = BT + (-dy + dh) * t, a = 2.4 - t * 0.8;
    return `M${f(x)} ${f(y)}l0 ${f(-a)}l${f(a * 0.9)} ${f(-0.25)}l0 ${f(a)}`;
  }).join(''), 0.6, 0.75);
  // cubo de la esquina del fondo
  s += cubo(ex2, 4.2, BT - dy + dh - 3, B - dy);
  s += windowSlit(ex2 - 0.6, BT - dy + dh, 1.2, 3);

  // lienzo de la puerta, de frente
  s += wall(-62, ex1, BT, B);
  s += cubo(-62, 5.6, BT - 4, B) + cubo(-30, 4.4, BT - 3, B) + cubo(ex1, 5.6, BT - 4, B);
  s += windowSlit(-62.8, BT + 2, 1.4, 3.4) + windowSlit(-30.6, BT + 3, 1.2, 3) + windowSlit(ex1 - 0.8, BT + 2, 1.4, 3.4);

  // la puerta, custodiada por dos grandes cubos (más altos y gruesos que los demás)
  const gx = 12, gc = 9.2, gr = 6.4;
  s += cubo(gx - gc, gr, BT - 7, B) + cubo(gx + gc, gr, BT - 7, B);
  for (const cx of [gx - gc, gx + gc]) s += windowSlit(cx - 0.7, BT - 3, 1.4, 3.6) + windowSlit(cx - 0.6, BT + 6, 1.2, 3);
  // vano de medio punto con sus dovelas y el escudo encima, en el paño entre los cubos
  const ar = 3.2, ay = B - 6.5;
  s += inkFill(`M${f(gx - ar)} ${B}L${f(gx - ar)} ${f(ay)}A${ar} ${ar} 0 0 1 ${f(gx + ar)} ${f(ay)}L${f(gx + ar)} ${B}Z`);
  s += ink(`M${f(gx - ar - 1.4)} ${f(ay)}A${f(ar + 1.4)} ${f(ar + 1.4)} 0 0 1 ${f(gx + ar + 1.4)} ${f(ay)}`, 0.55, 0.8);
  s += ink(Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI * (i + 1) / 8, c = Math.cos(a), sn = Math.sin(a);
    return `M${f(gx - c * ar)} ${f(ay - sn * ar)}L${f(gx - c * (ar + 1.4))} ${f(ay - sn * (ar + 1.4))}`;
  }).join(''), 0.35, 0.6);
  s += ink(`M${f(gx - 1.7)} ${f(ay - 9)}l3.4 0l0 2.6q-1.7 2.3 -3.4 0Z`, 0.55, 0.85);

  // ——— puente ante la puerta, donde estuvo el puente levadizo: tablero de madera sobre el foso
  const pt = `M${f(gx - ar - 0.6)} ${B}L${f(gx - 8)} 1L${f(gx + 8)} 1L${f(gx + ar + 0.6)} ${B}Z`;
  s += wash(pt, '#b89a6a') + `<path d="M${f(gx + 1)} ${B}L${f(gx + ar + 0.6)} ${B}L${f(gx + 8)} 1L${f(gx + 2)} 1Z" fill="${C.dark}" fill-opacity=".3" filter="url(#acuarela)"/>`;
  s += ink(pt, 0.8);
  s += ink(Array.from({ length: 6 }, (_, i) => {
    const t = (i + 1) / 7, y = B + (1 - B) * t, hw = ar + 0.6 + (8 - ar - 0.6) * t;
    return `M${f(gx - hw)} ${f(y)}l${f(hw * 2)} 0`;
  }).join(''), 0.35, 0.5);
  s += ink(`M${f(gx - ar - 0.6)} ${B}L${f(gx - 8)} 1M${f(gx + ar + 0.6)} ${B}L${f(gx + 8)} 1`, 0.9);

  // ——— el foso, hoy ajardinado: encinas, almendros y moreras al pie de la escarpa
  for (const [x, sc, sd] of [[-77, 1.05, 3], [-48, 0.8, 5], [36, 0.85, 11], [-20, 0.7, 8], [80, 1, 17]]) s += roundTree(x, 1.5, sc, sd);

  // hierba al borde del foso
  s += ink(Array.from({ length: 10 }, (_, i) => `M${f(-74 + i * 16 + R() * 4)} ${f(1.5)}q${f(-0.6 + R())} -2 ${f(-0.3 + R())} -3.4`).join(''), 0.4, 0.5);
  return { body: `<g transform="scale(.95)">${s}</g>`, w: 158, h: 110 };
}
