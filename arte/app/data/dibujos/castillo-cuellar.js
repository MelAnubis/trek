// Castillo de Cuéllar (de los duques de Alburquerque) — dibujo propio de #ESTODOBAJADA · Arte
// En lo alto del cerro, sobre la villa. Visto desde el sur (Huerta del Duque): el oeste a la
// izquierda, el este a la derecha.
// Planta rectangular (trapezoidal) con torreones en las esquinas, tres cilíndricos y uno cuadrado.
// · Ángulo sureste (derecha): la torre-puerta, cuadrada, lo más mudéjar del castillo; en su parte
//   baja, el elevado arco de ladrillo con una balconada de madera encima; Álvaro de Luna completó
//   su cuerpo alto con un cubo esquinero de sillería.
// · Junto al camino de Santo Domingo (oeste, izquierda): el torreón de Santo Domingo, cubo artillero
//   de dos cuerpos, rematado en terrado sin almenas (hoy perdido).
// · Fachada sur, de mampostería, con esgrafiado de anillos en el segundo piso; arriba, la galería
//   renacentista (1552-1557) que sustituyó al adarve, «similar a la del último piso del patio» (vanos
//   adintelados a modo de friso), volada sobre grandes ménsulas; debajo, balcón y gran ventanal
//   (comedor y salón de recepciones).
// · Detrás, en el flanco norte, la torre del homenaje: cilíndrica, de sillería, la más alta
//   (≈ 20 m), con terrado sobre ménsulas de doble y triple bocel, almenas y matacanes.
// No confirmado y por eso simplificado: el número exacto de vanos de la galería exterior, la
// cubierta de la torre del homenaje (techada en el s. XVIII) y la posición de la torre del homenaje
// a lo largo del flanco norte. La falsabraga bordea las fachadas norte y este (no visibles).
// Fuentes: es.wikipedia.org (Castillo de Cuéllar, vía hispanopedia y kiddle), terranostrum.es,
// turismocastillayleon.com, ancient-history-sites.com.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, crenels, f, ground, ink, inkFill, rect, shade, wash, windowSlit }) {
  const C = { color: '#d8c49a', dark: '#9e8760', light: '#fff2d8', sillar: '#e3d4b0' };
  const B = -12; // cresta del cerro, pie del castillo

  // cuerpo cilíndrico: base y cabeza curvas, sombreado en bandas e hiladas curvas (para que se lea redondo)
  const cilindro = (cx, r, top, bot, o = {}) => {
    const x1 = cx - r, x2 = cx + r, k = r * 0.32;
    const body = `M${f(x1)} ${f(top)}L${f(x1)} ${f(bot)}Q${f(cx)} ${f(bot + k)} ${f(x2)} ${f(bot)}L${f(x2)} ${f(top)}Q${f(cx)} ${f(top + k)} ${f(x1)} ${f(top)}Z`;
    let s = wash(body, o.color || C.color);
    s += `<path d="${rect(cx + r * 0.15, top, r * 0.85, bot - top)}" fill="${C.dark}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(cx + r * 0.55, top, r * 0.45, bot - top)}" fill="${C.dark}" fill-opacity=".3" filter="url(#acuarela)"/>`;
    s += `<path d="${rect(x1 + r * 0.25, top, r * 0.4, bot - top)}" fill="${C.light}" fill-opacity=".4" filter="url(#acuarela)"/>`;
    const st = o.step || 3.6;
    let h = '';
    for (let y = top + st; y < bot - 1; y += st) {
      const a = x1 + 0.6 + R() * r * 0.5, b = x2 - 0.6 - R() * r * 0.5;
      h += `M${f(a)} ${f(y + k * (1 - ((a - cx) / r) ** 2))}Q${f(cx)} ${f(y + k * 1.05)} ${f(b)} ${f(y + k * (1 - ((b - cx) / r) ** 2))}`;
    }
    s += ink(h, 0.3, 0.42);
    s += ink(body, 0.9);
    return s;
  };
  // terrado sobre ménsulas de doble y triple bocel, con almenas
  const terrado = (cx, r, top, o = {}) => {
    const x1 = cx - r - 1.6, x2 = cx + r + 1.6, my = top - 4;
    const band = `M${f(x1)} ${f(my)}L${f(x1)} ${f(top)}Q${f(cx)} ${f(top + r * 0.3)} ${f(x2)} ${f(top)}L${f(x2)} ${f(my)}Z`;
    let s = wash(band, o.color || C.color) + `<path d="${band}" fill="${C.dark}" fill-opacity=".22" filter="url(#acuarela)"/>` + ink(band, 0.85);
    const n = o.mens || 11;
    let m = '';
    for (let i = 0; i < n; i++) {
      const t = -1 + 2 * (i + 0.5) / n, mx = cx + t * (r + 0.6), y0 = top + r * 0.3 * (1 - t * t) - 0.2;
      // tres boceles escalonados
      m += `M${f(mx - 0.8)} ${f(y0)}q0 1 .8 1q.8 0 .8 -1M${f(mx - 0.6)} ${f(y0 + 1)}q0 1 .6 1q.6 0 .6 -1M${f(mx - 0.35)} ${f(y0 + 2)}q0 .9 .35 .9q.35 0 .35 -.9`;
    }
    s += ink(m, 0.4, 0.8);
    const cr = crenels(x1, x2, my, 2.4, 2.8);
    s += wash(cr + 'Z', o.color || C.color, 0.85) + ink(cr, 0.7);
    return s;
  };
  // tronera de buzón para artillería
  const buzon = (cx, y) => inkFill(`M${f(cx - 1.6)} ${f(y)}L${f(cx + 1.6)} ${f(y)}L${f(cx + 1.6)} ${f(y + 0.9)}L${f(cx - 1.6)} ${f(y + 0.9)}Z`);

  let s = ground(150, PAL.greenDark);

  // ——— el cerro sobre la villa, con algún pino de la Tierra de Pinares al pie
  const cerro = `M-84 1Q-74 -2 -68 -6Q-62 -10 -54 ${B}L58 ${B}Q66 -10 72 -6Q78 -2 86 1Z`;
  s += wash(cerro, '#c9b88e') + wash(`M24 ${B}L58 ${B}Q66 -10 72 -6Q78 -2 86 1L28 1Z`, '#9c875c', 0.3);
  s += ink(`M-84 1Q-74 -2 -68 -6Q-62 -10 -54 ${B}M58 ${B}Q66 -10 72 -6Q78 -2 86 1`, 0.85);
  s += ink(Array.from({ length: 8 }, (_, i) => `M${f(-46 + i * 13 + R() * 3)} ${f(B + 3 + R() * 2)}q${f(-1 + R())} 3 ${f(-0.5 + R())} ${f(5 + R() * 3)}`).join(''), 0.4, 0.45);
  for (let i = 0; i < 16; i++) {
    const x = -82 + i * 10.8 + R() * 3;
    if (Math.abs(x) > 62) s += wash(`M${f(x)} -2q2 -4 4 0q-2 1.4 -4 0Z`, PAL.pine, 0.75);
  }

  // ——— torre del homenaje (detrás, flanco norte): cilíndrica, de sillería, la más alta
  const KX = -4, KR = 12, KT = -98;
  s += cilindro(KX, KR, KT, -60, { color: C.sillar, step: 3.2 });
  s += terrado(KX, KR, KT, { color: C.sillar, mens: 12 });
  s += windowSlit(KX - 4, -88, 1.4, 4.4) + windowSlit(KX + 3, -76, 1.2, 3.6);

  // ——— fachada sur: mampostería, esgrafiado de anillos y galería renacentista volada
  const L = -36, Rr = 32, FT = -63, GB = -51; // FT cornisa de la galería, GB suelo de la galería
  const muro = rect(L, GB, Rr - L, B - GB);
  s += wash(muro, C.color);
  s += `<path d="${rect(L, B - 12, Rr - L, 12)}" fill="${C.dark}" fill-opacity=".2" filter="url(#acuarela)"/>`;
  s += courses(L, GB + 16, Rr - L, B - GB - 16, 4.4, 0.12);
  // esgrafiado de anillos (segundo piso): paño enmarcado y anillos al tresbolillo
  const e1 = GB + 3, e2 = GB + 16;
  s += `<path d="${rect(L + 1, e1, Rr - L - 2, e2 - e1)}" fill="${C.light}" fill-opacity=".3" filter="url(#acuarela)"/>`;
  let anillos = '';
  for (let yy = e1 + 1.8, row = 0; yy < e2 - 1; yy += 2.6, row++)
    for (let xx = L + 2.6 + (row % 2) * 1.5; xx < Rr - 2; xx += 3)
      anillos += `M${f(xx - 0.95)} ${f(yy)}a.95 .95 0 1 0 1.9 0a.95 .95 0 1 0 -1.9 0`;
  s += ink(anillos, 0.28, 0.5);
  s += ink(`M${f(L)} ${f(e2)}L${f(Rr)} ${f(e2)}`, 0.4, 0.6);
  s += ink(muro, 0.9);
  // grandes ménsulas bajo la galería (perfil de cuarto de bocel)
  const nm = 10;
  s += ink(Array.from({ length: nm }, (_, i) => {
    const mx = L + 1.5 + i * (Rr - L - 3) / (nm - 1);
    return `M${f(mx - 1.1)} ${f(GB)}L${f(mx - 1.1)} ${f(GB + 1.2)}Q${f(mx - 1.1)} ${f(GB + 4.2)} ${f(mx)} ${f(GB + 4.6)}Q${f(mx + 1.1)} ${f(GB + 4.2)} ${f(mx + 1.1)} ${f(GB + 1.2)}L${f(mx + 1.1)} ${f(GB)}`;
  }).join(''), 0.55, 0.9);
  // galería: vanos adintelados entre pilastras, antepecho y cornisa (número de vanos no confirmado)
  const gl = L - 1.5, gr = Rr + 1.5;
  const gal = rect(gl, FT, gr - gl, GB - FT);
  s += wash(gal, '#e6d7b4');
  s += `<path d="${rect(gl, GB - 2.6, gr - gl, 2.6)}" fill="${C.dark}" fill-opacity=".22" filter="url(#acuarela)"/>`;
  const nv = 12, gw = (gr - gl) / nv;
  let pil = '';
  for (let i = 0; i < nv; i++) {
    const vx = gl + i * gw + 0.9, vw = gw - 1.8, vt = FT + 2.6, vb = GB - 2.6;
    s += `<path d="${rect(vx, vt, vw, vb - vt)}" fill="${PAL.door}" fill-opacity=".42" filter="url(#acuarela)"/>`;
    pil += `M${f(vx)} ${f(vb)}L${f(vx)} ${f(vt)}L${f(vx + vw)} ${f(vt)}L${f(vx + vw)} ${f(vb)}`;
    // zapatas bajo el dintel
    pil += `M${f(vx - 0.6)} ${f(vt + 0.8)}l1.2 0M${f(vx + vw - 0.6)} ${f(vt + 0.8)}l1.2 0`;
  }
  s += ink(pil, 0.45, 0.85);
  s += ink(`M${f(gl)} ${f(GB - 2.6)}L${f(gr)} ${f(GB - 2.6)}M${f(gl)} ${f(FT + 1.4)}L${f(gr)} ${f(FT + 1.4)}`, 0.45, 0.8); // antepecho y friso
  s += ink(gal, 0.9);
  s += ink(`M${f(gl - 1.2)} ${f(FT)}L${f(gr + 1.2)} ${f(FT)}M${f(gl - 0.6)} ${f(FT + 0.7)}L${f(gr + 0.6)} ${f(FT + 0.7)}`, 0.9); // cornisa
  // balcón y gran ventanal (comedor y salón de recepciones), en el primer piso
  s += inkFill(rect(-12, -46, 5.4, 8.6)) + ink(`M-14.2 -37.4l9.8 0M-14.2 -37.4l0 -2.4M-4.4 -37.4l0 -2.4M-14.2 -39.8l9.8 0`, 0.55, 0.85);
  s += ink(Array.from({ length: 4 }, (_, i) => `M${f(-12.4 + i * 2.3)} -39.8l0 2.4`).join(''), 0.35, 0.8);
  s += inkFill(rect(6, -47, 7.6, 10.4)) + ink(`M9.8 -47l0 10.4M6 -41.8l7.6 0`, 0.4, 0.7);
  s += ink(`M5 -47.8l9.6 0`, 0.6, 0.85);
  s += windowSlit(-26, -40, 1.3, 3.6) + windowSlit(22, -30, 1.3, 3.6) + windowSlit(-2, -26, 1.3, 3.6);

  // ——— torreón de Santo Domingo (oeste, izquierda): cubo artillero de dos cuerpos, terrado sin almenas
  const SX = -44;
  s += cilindro(SX, 10, -40, B, { step: 4 });
  s += ink(`M${f(SX - 10.4)} -40Q${f(SX)} ${f(-40 + 3.2)} ${f(SX + 10.4)} -40`, 0.8); // imposta entre cuerpos
  s += cilindro(SX + 0.6, 7.6, -56, -40.4, { step: 3.6 });
  // terrado abierto, sin almenas: se ve el borde superior como una elipse
  const tap = `M${f(SX - 7)} -56Q${f(SX + 0.6)} -60.6 ${f(SX + 8.2)} -56Q${f(SX + 0.6)} -53.6 ${f(SX - 7)} -56Z`;
  s += wash(tap, C.light, 0.7) + ink(tap, 0.7);
  s += buzon(SX - 3, -24) + buzon(SX + 4.5, -21) + buzon(SX - 1, -48);
  s += windowSlit(SX + 3, -50, 1.2, 3.2);

  // ——— torre-puerta (sureste, derecha): cuadrada, arco de ladrillo mudéjar y balconada de madera
  const tl = 30, tr = 52, tt = -74;
  const torre = rect(tl, tt, tr - tl, B - tt);
  s += wash(torre, C.color);
  s += `<path d="${rect(tl + 1.5, tt, 3, B - tt)}" fill="${C.light}" fill-opacity=".35" filter="url(#acuarela)"/>`;
  s += shade(tl, tt, tr - tl, B - tt, 0.32, C.dark, 0.42);
  s += courses(tl, tt, tr - tl, B - tt, 4, 0.18);
  s += ink(torre, 1);
  const tcr = crenels(tl - 0.4, tr - 4, tt, 2.6, 2.8);
  s += wash(tcr + 'Z', C.color, 0.85) + ink(tcr, 0.75);
  // el elevado arco de ladrillo (antigua puerta), en la parte baja, con su alfiz
  const ax = (tl + tr) / 2 - 1, aw = 6.2, ah = 22;
  const arcoExt = `M${f(ax - aw - 1.8)} ${B}L${f(ax - aw - 1.8)} ${f(B - ah)}A${f(aw + 1.8)} ${f(aw + 1.8)} 0 0 1 ${f(ax + aw + 1.8)} ${f(B - ah)}L${f(ax + aw + 1.8)} ${B}Z`;
  s += wash(arcoExt, PAL.brick, 0.8);
  s += inkFill(`M${f(ax - aw)} ${B}L${f(ax - aw)} ${f(B - ah)}A${f(aw)} ${f(aw)} 0 0 1 ${f(ax + aw)} ${f(B - ah)}L${f(ax + aw)} ${B}Z`);
  s += ink(`M${f(ax - aw - 1.8)} ${B}L${f(ax - aw - 1.8)} ${f(B - ah)}A${f(aw + 1.8)} ${f(aw + 1.8)} 0 0 1 ${f(ax + aw + 1.8)} ${f(B - ah)}L${f(ax + aw + 1.8)} ${B}`, 0.7);
  s += ink(Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI * (i + 0.5) / 11;
    return `M${f(ax - Math.cos(a) * aw)} ${f(B - ah - Math.sin(a) * aw)}L${f(ax - Math.cos(a) * (aw + 1.8))} ${f(B - ah - Math.sin(a) * (aw + 1.8))}`;
  }).join(''), 0.35, 0.7); // roscas de ladrillo
  // balconada de madera sobre el arco
  const by = B - ah - aw - 5.5;
  s += wash(rect(ax - 7, by - 3, 14, 3), PAL.trunk, 0.85);
  s += ink(rect(ax - 7, by - 3, 14, 3) + Array.from({ length: 7 }, (_, i) => `M${f(ax - 6 + i * 2)} ${f(by - 3)}l0 3`).join(''), 0.5, 0.85);
  s += ink(`M${f(ax - 6.4)} ${f(by)}l1 2.2M${f(ax + 6.4)} ${f(by)}l-1 2.2`, 0.5, 0.8); // tornapuntas
  s += inkFill(rect(ax - 2.2, by - 9, 4.4, 6));
  s += windowSlit(ax - 0.6, tt + 7, 1.3, 4);
  // cubo esquinero de sillería en el cuerpo alto (Álvaro de Luna), volado sobre ménsulas
  const cx = tr - 0.5, cr = 4.4, ct = tt - 8, cb = tt + 16;
  s += cilindro(cx, cr, ct, cb, { color: C.sillar, step: 3 });
  s += ink(`M${f(cx - cr)} ${f(cb)}Q${f(cx)} ${f(cb + 7)} ${f(cx + cr)} ${f(cb)}`, 0.7, 0.85); // repisa cónica
  s += ink(`M${f(cx - cr * 0.6)} ${f(cb + 1.6)}Q${f(cx)} ${f(cb + 5)} ${f(cx + cr * 0.6)} ${f(cb + 1.6)}`, 0.4, 0.6);
  const ccr = crenels(cx - cr - 0.3, cx + cr + 0.3, ct, 2, 2.4);
  s += wash(ccr + 'Z', C.sillar, 0.85) + ink(ccr, 0.65);
  s += windowSlit(cx - 0.6, ct + 6, 1.1, 3);
  return { body: `<g transform="scale(.95)">${s}</g>`, w: 150, h: 104 };
}
