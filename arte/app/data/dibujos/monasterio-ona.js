// Monasterio de San Salvador de Oña (Oña, Burgos) — dibujo propio de #ESTODOBAJADA · Arte
// Fundado en 1011 por el conde Sancho García; panteón de condes de Castilla y reyes de Castilla y
// Pamplona. Se dibuja lo que se ve desde la villa: la gran fachada del monasterio. Lo que dicen las
// fuentes:
// · La fachada del antiguo monasterio benedictino es obra del s. XVII, renacentista-barroca, y en
//   sus hornacinas están las estatuas de los condes y reyes fundadores: don Sancho García, García
//   Sánchez, Sancho II el Fuerte y Sancho el Mayor de Pamplona (ayuntamientoona.com,
//   monumentalnet.org / castillosnet.org; es.wikipedia: «adornada con las estatuas de condes y
//   reyes fundadores, así como heráldica de los cuatro reinos»; inoutviajes.com: «imponente
//   fachada de estilo renacentista levantada en el siglo XVII»).
// · «La torre o cubo de la izquierda llamada de Adán, sirvió hasta el año 1610 de cárcel de los
//   monjes» (ayuntamientoona.com; monumentalnet.org).
// · A mediados del XVII se «monumentaliza el acceso principal con una gran fachada», aprovechando
//   un lienzo de la muralla (romanicodigital.com). Una gran escalinata sube a la iglesia abacial
//   (planetadunia.com, maravillasdeespana.blogspot.com, es.wikipedia).
// De composición (no lo precisan las fuentes): que la portada sea un arco de medio punto entre
// columnas, con dos cuerpos y frontón; el reparto de las cuatro estatuas (dos por cuerpo, a los
// lados del arco), cuál es cada una (se dibujan coronados los dos reyes y con bonete los dos
// condes, sin rasgos); la heráldica de los cuatro reinos como un solo escudo cuartelado y liso
// (no se inventan sus armas); la torre de Adán cuadrada, su altura y su tejado; los pisos, el
// número y la forma de las ventanas de la fachada; los peldaños de la escalinata delante de la
// portada. No se dibujan la espadaña de 1856 de la fachada de la iglesia, el pórtico románico
// (detrás de la fachada) ni el cubo del reloj, cuya forma y sitio no se han podido confirmar.
// Fuentes: ayuntamientoona.com (casco histórico), monumentalnet.org y castillosnet.org
// (Monasterio de San Salvador, BU-CAS-117), es.wikipedia.org (Monasterio de San Salvador (Oña)),
// romanicodigital.com (fachada occidental), inoutviajes.com, planetadunia.com.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, R, courses, f, ground, ink, inkFill, j, rect, roundTree, shade, wash }) {
  const S = { color: '#dccaa0', dark: '#a8946c', deep: '#7d6a48', light: '#f5e9cd' };   // sillería

  // ventana rectangular con recercado y, si se pide, frontoncillo
  const ventana = (cx, y, w, h, o = {}) => {
    const x = cx - w / 2;
    let s = wash(rect(x - 0.9, y - 0.9, w + 1.8, h + 1.8), S.light, 0.7);
    s += inkFill(rect(x, y, w, h));
    if (o.reja) s += ink(`M${f(x + w / 3)} ${f(y)}l0 ${f(h)}M${f(x + 2 * w / 3)} ${f(y)}l0 ${f(h)}M${f(x)} ${f(y + h / 2)}l${f(w)} 0`, 0.35, 0.8);
    s += ink(rect(x - 0.9, y - 0.9, w + 1.8, h + 1.8), 0.4, 0.7);
    if (o.fronton) {
      const p = `M${f(x - 1.6)} ${f(y - 1.4)}L${f(cx)} ${f(y - 1.4 - w * 0.32)}L${f(x + w + 1.6)} ${f(y - 1.4)}Z`;
      s += wash(p, S.color, 0.85) + ink(p, 0.5, 0.85);
    } else s += ink(`M${f(x - 1.6)} ${f(y - 1.5)}l${f(w + 3.2)} 0`, 0.55, 0.85);
    if (o.balcon) s += ink(`M${f(x - 1.6)} ${f(y + h + 0.6)}l${f(w + 3.2)} 0M${f(x - 1.6)} ${f(y + h - 2.6)}l${f(w + 3.2)} 0` + Array.from({ length: 6 }, (_, i) => `M${f(x - 1 + i * (w + 2) / 5)} ${f(y + h - 2.6)}l0 3.2`).join(''), 0.4, 0.85);
    return s;
  };
  // hornacina de medio punto con estatua de pie (rey coronado o conde con bonete)
  const hornacina = (cx, base, w, h, rey) => {
    const x = cx - w / 2, top = base - h;
    const nicho = `M${f(x)} ${f(base)}L${f(x)} ${f(top + w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(x + w)} ${f(top + w / 2)}L${f(x + w)} ${f(base)}Z`;
    let s = wash(nicho, S.deep, 0.55) + `<path d="${nicho}" fill="${S.dark}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    // venera en la cabeza del nicho
    s += ink(Array.from({ length: 5 }, (_, i) => {
      const a = Math.PI * (0.15 + i * 0.175);
      return `M${f(cx)} ${f(top + w / 2)}L${f(cx - Math.cos(a) * w * 0.42)} ${f(top + w / 2 - Math.sin(a) * w * 0.42)}`;
    }).join(''), 0.3, 0.6);
    // figura: peana, manto, cabeza y corona o bonete
    const fb = base - 1.2, fh = h - w / 2 - 1.2, hw = w * 0.3;
    s += wash(rect(cx - w * 0.36, fb, w * 0.72, 1.2), S.light, 0.9) + ink(rect(cx - w * 0.36, fb, w * 0.72, 1.2), 0.4, 0.8);
    const manto = `M${f(cx - hw * 1.15)} ${f(fb)}Q${f(cx - hw * 1.05)} ${f(fb - fh * 0.5)} ${f(cx - hw * 0.8)} ${f(fb - fh * 0.78)}L${f(cx + hw * 0.8)} ${f(fb - fh * 0.78)}Q${f(cx + hw * 1.05)} ${f(fb - fh * 0.5)} ${f(cx + hw * 1.15)} ${f(fb)}Z`;
    s += wash(manto, S.light, 0.95) + `<path d="${rect(cx + hw * 0.15, fb - fh * 0.78, hw * 0.95, fh * 0.78)}" fill="${S.dark}" fill-opacity=".35" filter="url(#acuarela)"/>`;
    s += ink(manto, 0.45, 0.9) + ink(`M${f(cx - hw * 0.2)} ${f(fb - fh * 0.7)}q${f(-hw * 0.2)} ${f(fh * 0.35)} 0 ${f(fh * 0.68)}M${f(cx + hw * 0.35)} ${f(fb - fh * 0.6)}l${f(hw * 0.1)} ${f(fh * 0.58)}`, 0.3, 0.6);
    const hr = w * 0.16, hy = fb - fh * 0.78 - hr * 0.9;
    s += wash(`M${f(cx - hr)} ${f(hy)}a${f(hr)} ${f(hr)} 0 1 1 ${f(2 * hr)} 0a${f(hr)} ${f(hr)} 0 1 1 ${f(-2 * hr)} 0`, S.light, 0.95);
    s += ink(`M${f(cx - hr)} ${f(hy)}a${f(hr)} ${f(hr)} 0 1 1 ${f(2 * hr)} 0a${f(hr)} ${f(hr)} 0 1 1 ${f(-2 * hr)} 0`, 0.4, 0.9);
    const cy = hy - hr * 0.8;
    s += rey
      ? ink(`M${f(cx - hr)} ${f(cy + 0.3)}l0 ${f(-hr * 0.8)}l${f(hr * 0.5)} ${f(hr * 0.45)}l${f(hr * 0.5)} ${f(-hr * 0.6)}l${f(hr * 0.5)} ${f(hr * 0.6)}l${f(hr * 0.5)} ${f(-hr * 0.45)}l0 ${f(hr * 0.8)}Z`, 0.4, 0.95)
      : ink(`M${f(cx - hr * 1.1)} ${f(cy + 0.4)}q${f(hr * 1.1)} ${f(-hr * 1.2)} ${f(hr * 2.2)} 0`, 0.45, 0.95);
    return s + ink(nicho, 0.5, 0.85);
  };
  // columna con basa y capitel
  const columna = (cx, y1, y2, r = 1.2) => {
    let s = wash(rect(cx - r, y1, 2 * r, y2 - y1), S.light, 0.85) + `<path d="${rect(cx + r * 0.2, y1, r * 0.8, y2 - y1)}" fill="${S.dark}" fill-opacity=".4" filter="url(#acuarela)"/>`;
    s += ink(`M${f(cx - r)} ${f(y1 + 1.4)}L${f(cx - r)} ${f(y2 - 1.2)}M${f(cx + r)} ${f(y1 + 1.4)}L${f(cx + r)} ${f(y2 - 1.2)}`, 0.5, 0.9);
    s += ink(`${rect(cx - r - 0.7, y1, 2 * r + 1.4, 1.4)}${rect(cx - r - 0.7, y2 - 1.2, 2 * r + 1.4, 1.2)}`, 0.45, 0.9);
    return s;
  };
  // entablamento corrido
  const cornisa = (x1, x2, y, vuelo = 1.6) => {
    const d = `M${f(x1 - vuelo)} ${f(y)}L${f(x2 + vuelo)} ${f(y)}L${f(x2 + vuelo)} ${f(y + 1.6)}L${f(x1 - vuelo)} ${f(y + 1.6)}Z`;
    return wash(d, S.light, 0.9) + ink(d, 0.55, 0.9) + ink(`M${f(x1)} ${f(y + 3.4)}l${f(x2 - x1)} 0`, 0.4, 0.6);
  };

  let s = ground(150, PAL.greenDark);
  s += roundTree(-72, 0, 1.1, 61) + roundTree(73, 0, 1.15, 62);

  // ——— cuerpo largo del monasterio (alas a ambos lados de la portada)
  const L = -50, Rr = 72, T = -56;
  const ala = rect(L, T, Rr - L, -T);
  s += wash(ala, S.color) + shade(L, T, Rr - L, -T, 0.22, S.dark, 0.3);
  s += `<path d="${rect(L, -10, Rr - L, 10)}" fill="${S.dark}" fill-opacity=".22" filter="url(#acuarela)"/>`;
  s += courses(L, T, Rr - L, -T, 3.6, 0.18);
  // zócalo y línea de impostas entre pisos
  s += ink(`M${L} -8.5L${Rr} -8.5M${L} -27L${Rr} -27`, 0.45, 0.6);
  s += ink(ala, 0.95);
  // tejado de teja, a tres aguas hacia la torre
  const tej = `M${L - 1} ${T}L${L + 4} ${T - 7}L${Rr - 5} ${T - 7}L${Rr + 2} ${T}Z`;
  s += wash(tej, PAL.roof, 0.85) + ink(tej, 0.85);
  s += ink(Array.from({ length: 20 }, (_, i) => `M${f(L + 6 + i * 5.8)} ${f(T - 6.6)}l${f(j(0.3))} 6.2`).join(''), 0.3, 0.45);
  s += cornisa(L, Rr, T, 1.2);
  // ventanas de las alas: piso noble con frontoncillos, piso alto y ventanas enrejadas abajo
  for (const cx of [-42, -32, 28, 38, 48, 58, 67]) {
    s += ventana(cx, -45, 4.2, 7.6, { fronton: cx === -32 || cx === 28 });
    s += ventana(cx, -23, 4.2, 8.4, { fronton: true });
    s += ventana(cx, -6.6, 3.4, 3.4, { reja: true });
  }
  // gárgolas/canalones a lo largo del alero no confirmados: no se dibujan

  // ——— torre de Adán, a la izquierda (antigua cárcel de los monjes)
  const tL = -74, tR = -50, tT = -90;
  const torre = rect(tL, tT, tR - tL, -tT);
  s += wash(torre, S.color) + `<path d="${rect(tL + (tR - tL) * 0.62, tT, (tR - tL) * 0.38, -tT)}" fill="${S.dark}" fill-opacity=".42" filter="url(#acuarela)"/>`;
  s += `<path d="${rect(tL + 1.5, tT, 4, -tT)}" fill="${S.light}" fill-opacity=".3" filter="url(#acuarela)"/>`;
  s += courses(tL, tT, tR - tL, -tT, 3.6, 0.22);
  // esquinas de sillería a soga y tizón
  s += ink(Array.from({ length: 21 }, (_, i) => `M${f(tL + 0.3)} ${f(-2 - i * 4.2)}l${i % 2 ? 3.2 : 1.8} 0M${f(tR - 0.3)} ${f(-2 - i * 4.2)}l${i % 2 ? -1.8 : -3.2} 0`).join(''), 0.4, 0.55);
  s += ink(torre, 1);
  s += cornisa(tL, tR, tT, 1.4);
  const tt = `M${tL - 2} ${tT}L${f((tL + tR) / 2)} ${tT - 9}L${tR + 2} ${tT}Z`;
  s += wash(tt, PAL.roof, 0.88) + `<path d="M${f((tL + tR) / 2)} ${tT - 9}L${tR + 2} ${tT}L${f((tL + tR) / 2)} ${tT}Z" fill="${PAL.brickDark}" fill-opacity=".35" filter="url(#acuarela)"/>` + ink(tt, 0.9);
  // vanos: ventanucos pequeños (fue cárcel) y dos ventanas altas de arco
  for (const vx of [-67.5, -58.5]) s += inkFill(`M${f(vx)} ${tT + 13}L${f(vx)} ${tT + 7.5}A2 2 0 0 1 ${f(vx + 4)} ${tT + 7.5}L${f(vx + 4)} ${tT + 13}Z`);
  s += ventana(-62, -66, 3.4, 5.6, { reja: true }) + ventana(-62, -44, 3.4, 5.6, { reja: true }) + ventana(-62, -23, 3.4, 5.6, { reja: true });
  s += inkFill(rect(-63.2, -8, 2.4, 3.4));

  // ——— escalinata delante de la portada
  const eL = -22, eR = 22;
  for (let k = 0; k < 4; k++) {
    const y = -k * 1.4, d = k * 1.6;
    const p = rect(eL + d, y - 1.4, eR - eL - 2 * d, 1.4);
    s += wash(p, k % 2 ? S.light : S.color, 0.95) + ink(`M${f(eL + d)} ${f(y - 1.4)}L${f(eR - d)} ${f(y - 1.4)}`, 0.5, 0.85);
  }
  s += ink(`M${eL} 0L${eL + 4.8} -5.6M${eR} 0L${eR - 4.8} -5.6`, 0.5, 0.8);
  const B = -5.6;   // rellano: arranque de la portada

  // ——— portada del s. XVII: dos cuerpos, arco de medio punto, cuatro hornacinas y frontón
  const pL = -19, pR = 19, p1 = -34, p2 = -66;
  const port = rect(pL, p2, pR - pL, B - p2);
  s += wash(port, S.light, 0.9) + `<path d="${port}" fill="${S.color}" fill-opacity=".55" filter="url(#acuarela)"/>`;
  s += `<path d="${rect(pR - 5, p2, 5, B - p2)}" fill="${S.dark}" fill-opacity=".35" filter="url(#acuarela)"/>`;
  s += courses(pL, p2, pR - pL, B - p2, 3.4, 0.16);
  s += ink(port, 1);
  // cuerpo bajo: arco de medio punto con dovelas, entre columnas pareadas y dos hornacinas
  const aw = 10, ah = 19;
  const arco = `M${-aw / 2} ${B}L${-aw / 2} ${f(B - ah + aw / 2)}A${aw / 2} ${aw / 2} 0 0 1 ${aw / 2} ${f(B - ah + aw / 2)}L${aw / 2} ${B}Z`;
  s += inkFill(arco);
  s += ink(`M${-aw / 2 - 1.6} ${f(B - ah + aw / 2)}A${aw / 2 + 1.6} ${aw / 2 + 1.6} 0 0 1 ${aw / 2 + 1.6} ${f(B - ah + aw / 2)}`, 0.5, 0.9);
  s += ink(Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (i + 0.5) / 9, r1 = aw / 2, r2 = aw / 2 + 1.6, cy = B - ah + aw / 2;
    return `M${f(-Math.cos(a) * r1)} ${f(cy - Math.sin(a) * r1)}L${f(-Math.cos(a) * r2)} ${f(cy - Math.sin(a) * r2)}`;
  }).join(''), 0.35, 0.7);
  // clave resaltada y puerta de madera
  s += wash(`M-1 ${f(B - ah - 1.8)}L1 ${f(B - ah - 1.8)}L0.7 ${f(B - ah + 0.4)}L-0.7 ${f(B - ah + 0.4)}Z`, S.light, 0.95) + ink(`M-1 ${f(B - ah - 1.8)}L1 ${f(B - ah - 1.8)}L0.7 ${f(B - ah + 0.4)}L-0.7 ${f(B - ah + 0.4)}Z`, 0.4, 0.9);
  s += ink(`M0 ${B}L0 ${f(B - ah + aw / 2 + 1)}M${-aw / 2 + 1} ${B - 7}l${aw / 2 - 1.4} 0M1.4 ${B - 7}l${aw / 2 - 2.4} 0`, 0.35, 0.55);
  for (const cx of [-15.8, -8.4, 8.4, 15.8]) s += columna(cx, p1 + 3.6, B);
  s += hornacina(-12.1, B - 4, 4.6, 16, false) + hornacina(12.1, B - 4, 4.6, 16, false);
  s += cornisa(pL, pR, p1, 2);
  // cuerpo alto: escudo cuartelado de los cuatro reinos y dos hornacinas entre pilastras
  for (const cx of [-15.8, -8.4, 8.4, 15.8]) s += columna(cx, p2 + 3, p1, 1);
  s += hornacina(-12.1, p1 - 3, 4.6, 15, true) + hornacina(12.1, p1 - 3, 4.6, 15, true);
  const ey = p1 - 27, ew = 11, eh = 14;
  const esc = `M${-ew / 2} ${ey}L${ew / 2} ${ey}L${ew / 2} ${f(ey + eh * 0.55)}Q${ew / 2} ${f(ey + eh)} 0 ${f(ey + eh)}Q${-ew / 2} ${f(ey + eh)} ${-ew / 2} ${f(ey + eh * 0.55)}Z`;
  s += wash(esc, S.light, 0.95) + `<path d="M0 ${ey}L${ew / 2} ${ey}L${ew / 2} ${f(ey + eh * 0.55)}Q${ew / 2} ${f(ey + eh)} 0 ${f(ey + eh)}Z" fill="${S.dark}" fill-opacity=".3" filter="url(#acuarela)"/>`;
  s += ink(esc, 0.6, 0.95) + ink(`M0 ${ey}L0 ${f(ey + eh)}M${-ew / 2} ${f(ey + eh * 0.45)}L${ew / 2} ${f(ey + eh * 0.45)}`, 0.4, 0.8);
  // corona y lambrequines del escudo (genéricos)
  s += ink(`M${-ew / 2 + 1} ${ey - 0.4}l0 -2.6l1.9 1.4l1.6 -2.2l1.5 2.2l1.5 -2.2l1.6 2.2l1.9 -1.4l0 2.6Z`, 0.45, 0.9);
  s += ink(`M${-ew / 2} ${ey + 2}q-3 3 -1.5 8M${ew / 2} ${ey + 2}q3 3 1.5 8`, 0.4, 0.7);
  s += cornisa(pL, pR, p2, 2.2);
  // frontón triangular con óculo
  const fr = `M${pL - 2} ${p2}L0 ${p2 - 13}L${pR + 2} ${p2}Z`;
  s += wash(fr, S.color, 0.9) + `<path d="M0 ${p2 - 13}L${pR + 2} ${p2}L0 ${p2}Z" fill="${S.dark}" fill-opacity=".3" filter="url(#acuarela)"/>` + ink(fr, 0.9);
  s += ink(`M${pL + 2.6} ${p2 - 1.4}L0 ${p2 - 10.8}L${pR - 2.6} ${p2 - 1.4}Z`, 0.35, 0.6);
  s += inkFill(`M-1.8 ${p2 - 5}a1.8 1.8 0 1 1 3.6 0a1.8 1.8 0 1 1 -3.6 0`);

  // matorral y hierba al pie
  s += wash('M-80 3Q-40 0 0 2Q40 0 80 3Q40 6 0 5.5Q-40 6 -80 3Z', PAL.green, 0.5);
  void R;
  return { body: s, w: 150, h: 102 };
}
