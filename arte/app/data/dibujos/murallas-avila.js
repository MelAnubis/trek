// Murallas de Ávila — dibujo propio de #ESTODOBAJADA · Arte
// Vista de la Puerta del Alcázar, en el lienzo este, con los tramos de muralla a los lados.
// Recinto románico de granito (2.516 m, 87 cubos, 9 puertas), muros de ≈ 12 m de alto y 3 m de
// espesor con hiladas alternas grandes y pequeñas; los cubos son semicirculares, macizos, apenas
// más altos que el lienzo. El almenado (≈ 2.500 almenas) es de merlones de sillería que la
// restauración de principios del s. XX remató casi todos con un tejadillo a dos aguas.
// La Puerta del Alcázar: dos grandes torres-cubo de ≈ 20 m unidas en lo alto por un puente volado
// sobre un arco de medio punto, con el paso abovedado entre ellas; sus almenas son de 1907
// (Repullés), copiadas de la Puerta de San Vicente.
// Sobre el arco, la lápida con la inscripción que recuerda las obras de 1596 (Felipe II); el puente
// arranca de grandes ménsulas, que sostuvieron la cimbra de madera al construirlo.
// No confirmado y por eso no se dibuja: el cimorro de la catedral (cubo 1, con triple almenado y
// matacán corrido) que queda cerca, el foso y la barbacana desaparecidos, el escudo (solo una fuente
// lo cita junto a la inscripción), el texto y el tamaño de la lápida, las hojas de la puerta y el
// número exacto de cubos en este tramo (se dibujan dos a cada lado, por composición).
// El friso de ladrillo bajo las almenas es sobre todo de los lados norte y oeste: aquí no se pone.
// Fuentes: muralladeavila.com (Edad Media; cómo se construyó), en.wikipedia.org / wikiwand
// (Walls of Ávila), ancient-history-sites.com, turismocastillayleon.com, romanicodigital.com
// (Gutiérrez Robledo, «Las murallas de Ávila»), monumentalnet.org (AV-CAS-019-ALC).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, f, ground, ink, inkFill, rect, wash }) {
  const G = { color: '#ccb893', dark: '#8f7c5c', light: '#fff3da', grey: '#b3ab98' };

  // merlones con tejadillo a dos aguas (restauración de principios del s. XX)
  const merlones = (x1, x2, y, cw = 2.6, ch = 2.8, cap = 1.3) => {
    const n = Math.max(2, Math.round((x2 - x1) / (cw * 1.85)));
    const step = (x2 - x1) / n;
    let d = '';
    for (let i = 0; i < n; i++) {
      const cx = x1 + i * step + (step - cw) / 2;
      d += `M${f(cx)} ${f(y)}L${f(cx)} ${f(y - ch)}L${f(cx + cw / 2)} ${f(y - ch - cap)}L${f(cx + cw)} ${f(y - ch)}L${f(cx + cw)} ${f(y)}`;
    }
    return wash(d + 'Z', G.color, 0.85) + ink(d, 0.7);
  };

  // cubo semicircular (cilindro en alzado), macizo
  const cubo = (cx, r, h, o = {}) => {
    const x = cx - r, top = -h;
    const body = `M${f(x)} ${f(top)}L${f(x)} 0Q${f(cx)} ${f(r * 0.35)} ${f(x + 2 * r)} 0L${f(x + 2 * r)} ${f(top)}Q${f(cx)} ${f(top + r * 0.35)} ${f(x)} ${f(top)}Z`;
    let s = wash(body, o.color || G.color);
    s += `<path d="${rect(cx + r * 0.22, top, r * 0.78, h)}" fill="${G.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(x + r * 0.25, top, r * 0.35, h)}" fill="${G.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    // hiladas alternas grandes y pequeñas, curvadas con el cubo
    let hil = '';
    let yy = top + 3;
    for (let k = 0; yy < -1; k++) {
      hil += `M${f(x + 0.4)} ${f(yy)}Q${f(cx)} ${f(yy + r * 0.32)} ${f(x + 2 * r - 0.4)} ${f(yy)}`;
      yy += k % 2 ? 2.4 : 4;
    }
    s += ink(hil, 0.3, 0.2);
    // juntas verticales sueltas
    s += ink(Array.from({ length: Math.round(h / 3) }, () => {
      const vy = top + 2 + R() * (h - 4), vx = x + 1.5 + R() * (2 * r - 3);
      return `M${f(vx)} ${f(vy)}l0 ${f(1.6 + R())}`;
    }).join(''), 0.3, 0.3);
    s += ink(body, 0.9);
    s += merlones(x - 0.3, x + 2 * r + 0.3, top + r * 0.12);
    return s;
  };

  // lienzo de muralla
  const lienzo = (x1, x2, h) => {
    const b = rect(x1, -h, x2 - x1, h);
    let s = wash(b, G.color);
    s += `<path d="${rect(x1, -h * 0.3, x2 - x1, h * 0.3)}" fill="${G.dark}" fill-opacity=".22" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(x1, -h, x2 - x1, h * 0.25)}" fill="${G.grey}" fill-opacity=".25" filter="url(#acuarela)"/>`;
    s += courses(x1, -h, x2 - x1, h, 3.3, 0.24);
    s += ink(b, 0.9);
    s += merlones(x1, x2, -h);
    return s;
  };

  let s = ground(170, PAL.green);

  // ——— lienzos y cubos a ambos lados
  const H = 46; // ≈ 12 m
  s += lienzo(-84, -18, H) + lienzo(18, 84, H);
  for (const [cx, r, dh] of [[-70, 7, 5], [-44, 7.5, 7], [44, 7.5, 6], [70, 7, 4]]) s += cubo(cx, r, H + dh);

  // ——— Puerta del Alcázar: paso abovedado entre las torres
  const T = 78;            // ≈ 20 m
  const g = 7.5;           // medio ancho del paso
  const sp = -T + 17;      // arranque del arco del puente
  const ga = g - 2.8;      // el arco del puente apea en grandes ménsulas, algo más estrecho que el paso
  const fondo = rect(-g, -T + 6, 2 * g, T - 6);
  s += wash(fondo, G.dark, 0.75);
  s += courses(-g, -T + 6, 2 * g, T - 6, 3.4, 0.2);
  // puerta de medio punto al fondo del paso
  const pw = 5.2, ph = 26;
  s += inkFill(`M${-pw} 0L${-pw} ${-ph + pw}A${pw} ${pw} 0 0 1 ${pw} ${-ph + pw}L${pw} 0Z`);
  s += ink(`M${-pw - 1.6} 0L${-pw - 1.6} ${-ph + pw}A${pw + 1.6} ${pw + 1.6} 0 0 1 ${pw + 1.6} ${-ph + pw}L${pw + 1.6} 0`, 0.6, 0.8);
  s += ink(Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI * (i + 0.5) / 11;
    return `M${f(-Math.cos(a) * pw)} ${f(-ph + pw - Math.sin(a) * pw)}L${f(-Math.cos(a) * (pw + 1.6))} ${f(-ph + pw - Math.sin(a) * (pw + 1.6))}`;
  }).join(''), 0.35, 0.7); // dovelas
  // lápida sobre el arco: la inscripción que recuerda las obras de 1596 (Felipe II)
  {
    const lx = 4.4, ly0 = -ph - 3.6, ly1 = ly0 - 6;
    const lap = rect(-lx, ly1, 2 * lx, ly0 - ly1);
    s += wash(lap, G.light, 0.9) + ink(lap, 0.6, 0.85);
    s += ink(`M${f(-lx - 0.8)} ${f(ly1 - 0.7)}L${f(lx + 0.8)} ${f(ly1 - 0.7)}`, 0.5, 0.75); // moldura
    let t = '';
    for (let k = 0; k < 3; k++) {
      const yy = ly1 + 1.6 + k * 1.5;
      for (let x = -lx + 1; x < lx - 1.2;) { const w = 0.6 + R() * 1.3; t += `M${f(x)} ${f(yy)}l${f(Math.min(w, lx - 1 - x))} 0`; x += w + 0.45; }
    }
    s += ink(t, 0.28, 0.6); // renglones de letras, sin leer
  }
  // bóveda del paso, vista en sombra bajo el puente
  s += `<path d="M${-ga} ${sp}A${ga} ${ga} 0 0 1 ${ga} ${sp}L${g} ${f(sp + 7)}A${g} ${g * 0.6} 0 0 0 ${-g} ${f(sp + 7)}Z" fill="${PAL.door}" fill-opacity=".35" filter="url(#acuarela)"/>`;

  // ——— las dos torres-cubo
  s += cubo(-g - 10, 10.5, T, { color: '#cfba94' }) + cubo(g + 10, 10.5, T, { color: '#cfba94' });

  // ——— el puente volado que las une en lo alto, sobre arco de medio punto
  const pt = -T + 3.5; // a la altura del terrado de las torres
  const puente = `M${-g - 0.5} ${f(pt)}L${g + 0.5} ${f(pt)}L${g + 0.5} ${sp}L${ga} ${sp}A${ga} ${ga} 0 0 0 ${-ga} ${sp}L${-g - 0.5} ${sp}Z`;
  s += wash(puente, G.color);
  s += `<path d="${puente}" fill="${G.dark}" fill-opacity=".18" filter="url(#acuarela)"/>`;
  s += ink(`M${-ga} ${sp}A${ga} ${ga} 0 0 1 ${ga} ${sp}`, 0.9);
  s += ink(`M${-ga - 1.8} ${sp}A${ga + 1.8} ${ga + 1.8} 0 0 1 ${ga + 1.8} ${sp}`, 0.45, 0.65);
  s += ink(Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI * (i + 0.5) / 11;
    return `M${f(-Math.cos(a) * ga)} ${f(sp - Math.sin(a) * ga)}L${f(-Math.cos(a) * (ga + 1.8))} ${f(sp - Math.sin(a) * (ga + 1.8))}`;
  }).join(''), 0.35, 0.7);
  // grandes ménsulas de las que arranca el puente (sostuvieron la cimbra de madera al construirlo)
  for (const sg of [-1, 1]) {
    let m = '';
    for (let k = 0; k < 3; k++) {
      const y0 = sp + k * 2.1, xin = ga + k * 1.05;   // cada hilada vuela menos que la de encima
      m += `M${f(sg * (g + 0.5))} ${f(y0)}L${f(sg * xin)} ${f(y0)}L${f(sg * xin)} ${f(y0 + 2.1)}L${f(sg * (g + 0.5))} ${f(y0 + 2.1)}Z`;
    }
    s += wash(m, '#cfba94', 0.95);
    s += `<path d="M${f(sg * ga)} ${f(sp + 0.9)}L${f(sg * (ga + 2.1))} ${f(sp + 6.3)}L${f(sg * (g + 0.5))} ${f(sp + 6.3)}L${f(sg * (g + 0.5))} ${f(sp + 0.9)}Z" fill="${G.dark}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    s += ink(m, 0.6, 0.9);
  }
  s += ink(`M${-g - 0.5} ${f(pt)}L${g + 0.5} ${f(pt)}`, 0.9);
  // repisa del puente (vuela algo sobre el arco)
  s += ink(`M${-g - 0.5} ${f(pt + 3)}L${g + 0.5} ${f(pt + 3)}`, 0.45, 0.6);
  s += merlones(-g - 0.5, g + 0.5, pt, 2.4, 2.6, 1.2);

  return { body: s, w: 180, h: 90 };
}
