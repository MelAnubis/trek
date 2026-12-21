// Virgen de las Vegas (Requijada) — dibujo propio de #ESTODOBAJADA · Arte
// Ermita románica de Nuestra Señora de las Vegas (ss. XI–XIII), vista desde el sur (cabecera a la
// derecha). Tres naves bajo un mismo tejado (aleros igualados) y cabecera de tres ábsides: solo el
// central, semicircular, liso y algo más alto, sobresale al exterior, con tres saeteras; los
// laterales tienen testero recto. Muros enfoscados de color blanquecino con sillares en esquinas,
// vanos y cornisa, y canecillos de caveto. Sobre el ábside norte (detrás, al fondo) se alza la torre
// campanario cuadrada y sencilla, de sillares, sillarejo y mampostería: cuerpo bajo con una saetera
// y último cuerpo reedificado en 1756-1758 con sus troneras de medio punto, dos en cada lado;
// tejado retejado (1991). Delante, el pórtico sur del s. XI, de sillería, adosado a la nave
// meridional en toda su longitud (nave y ábside): siete arcos de medio punto muy peraltados sobre
// columnas pareadas que apoyan en un banco corrido (tres a la izquierda de la puerta y cuatro a la
// derecha), tejado sobre canecillos figurados; al fondo de la entrada, la portada de la nave sur
// con sus cuatro arquivoltas.
// De composición (las fuentes no lo precisan): la anchura y altura de la entrada del pórtico,
// la forma del tejado de la torre, el número de cuerpos intermedios de la torre, las proporciones
// y el entorno (no se dibujan árboles).
// Fuentes: romanicodigital.com (Fundación Santa María la Real, ficha 40173), terranostrum.es
// (Ermita de la Virgen de las Vegas), turismocastillayleon.com.
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, courses, f, ground, ink, inkFill, j, rect, wash }) {
  const enf = '#ede4cf', enfD = '#b9a98a'; // enfoscado blanquecino y su sombra
  const sil = '#d8c299', silD = '#a3895f';  // sillería del pórtico
  const vano = '#4a3a2c';
  const shadeR = (x, y, w, h, op = 0.3, c = enfD) => `<path d="${rect(x, y, w, h)}" fill="${c}" fill-opacity="${op}" filter="url(#acuarela)"/>`;
  // sillares de esquina sobre el enfoscado
  const quoins = (x, top, bot, side = 1) => {
    let d = '';
    for (let y = bot, k = 0; y > top + 1; y -= 3.2, k++) {
      const w = k % 2 ? 2.4 : 3.6, x0 = side > 0 ? x : x - w, yy = Math.max(top, y - 3.2);
      d += `M${f(x0)} ${f(y)}L${f(x0)} ${f(yy)}L${f(x0 + w)} ${f(yy)}L${f(x0 + w)} ${f(y)}`;
    }
    return ink(d, 0.35, 0.55);
  };
  const saetera = (x, y, h = 5.5) => inkFill(`M${f(x - 0.7)} ${f(y)}l0 ${f(-h)}a0.7 0.7 0 0 1 1.4 0l0 ${f(h)}Z`, vano);

  let s = ground(150);

  // ——— torre campanario, sobre el ábside norte (al fondo, en la cabecera)
  const tx = 18, tw = 17, tTop = -80, tImp = -60;
  const tBot = -44; // el resto queda oculto tras el tejado de las naves
  s += wash(rect(tx, tTop, tw, tBot - tTop), enf) + shadeR(tx + tw * 0.62, tTop, tw * 0.38, tBot - tTop, 0.38);
  // cuerpo alto (1756-1758) de sillares, separado por una imposta
  s += courses(tx, tTop, tw, tImp - tTop, 3.4, 0.3);
  s += ink(`M${tx} ${tBot}L${tx} ${tTop}L${tx + tw} ${tTop}L${tx + tw} ${tBot}`) + ink(`M${tx - 0.8} ${tImp}l${tw + 1.6} 0M${tx - 0.8} ${tImp - 1.2}l${tw + 1.6} 0`, 0.6);
  s += quoins(tx, tImp, tBot, 1) + quoins(tx + tw, tImp, tBot, -1);
  // dos troneras de medio punto en el lado sur del cuerpo de campanas
  const tron = (cx) => inkFill(`M${f(cx - 2)} ${f(tTop + 15)}l0 -7a2 2 0 0 1 4 0l0 7Z`, vano);
  s += tron(tx + tw * 0.3) + tron(tx + tw * 0.7);
  s += ink(`M${tx + 1.5} ${tTop + 15.6}l${tw - 3} 0`, 0.5, 0.8);
  s += saetera(tx + tw / 2, -50, 5);
  // tejado bajo a cuatro aguas, de teja
  const tr = `M${tx - 1.6} ${tTop}L${tx + 3} ${tTop - 5}L${tx + tw - 3} ${tTop - 5}L${tx + tw + 1.6} ${tTop}Z`;
  s += wash(tr, PAL.roof) + ink(tr) + ink(`M${tx + 6} ${tTop - 4.6}l-0.6 4.2M${tx + 9.5} ${tTop - 4.8}l0 4.4M${tx + 13} ${tTop - 4.6}l0.6 4.2`, 0.4, 0.6);

  // ——— naves: un tejado común sobre los muros enfoscados
  const nx0 = -62, nx1 = 36, eave = -34, ridge = -46;
  const roofN = `M${nx0 - 2} ${eave}L${nx0 + 6} ${ridge}L${nx1 - 4} ${ridge}L${nx1 + 2} ${eave}Z`;
  s += wash(roofN, PAL.roof) + shadeR(nx0 - 2, ridge, nx1 - nx0 + 4, 4, 0.18, '#7a3a24');
  s += ink(roofN) + ink(Array.from({ length: 15 }, (_, i) => `M${f(nx0 + 4 + i * 6.3 + j(0.3))} ${ridge + 0.6}l-0.8 ${eave - ridge - 1.2}`).join(''), 0.4, 0.5);
  s += wash(rect(nx0, eave, nx1 - nx0, -eave), enf) + shadeR(nx0, eave, nx1 - nx0, 3, 0.35);
  s += ink(rect(nx0, eave, nx1 - nx0, -eave)) + quoins(nx0, eave, -26, 1);
  // cornisa biselada con canecillos de caveto
  s += ink(`M${nx0 - 1} ${eave}l${nx1 - nx0 + 2} 0`, 0.8);
  s += ink(Array.from({ length: 14 }, (_, i) => `M${f(nx0 + 3 + i * 7)} ${eave}l0 1.8q1.4 0 1.6 -1.8`).join(''), 0.45, 0.75);

  // ——— ábside central, semicircular y liso, algo más alto, con tres saeteras
  const ax = nx1, aw = 16, aTop = -31;
  s += wash(rect(ax, aTop, aw, -aTop), enf) + shadeR(ax + aw * 0.5, aTop, aw * 0.5, -aTop, 0.4) + shadeR(ax + aw * 0.82, aTop, aw * 0.18, -aTop, 0.3);
  s += ink(rect(ax, aTop, aw, -aTop));
  // tejado de media cono, de teja, apoyado en el testero de las naves
  const aRoof = `M${ax} ${aTop - 6}Q${f(ax + aw * 0.55)} ${aTop - 5} ${ax + aw + 1.5} ${aTop + 0.4}L${ax} ${aTop + 0.4}Z`;
  s += wash(aRoof, PAL.roof) + ink(`M${ax} ${aTop - 6}Q${f(ax + aw * 0.55)} ${aTop - 5} ${ax + aw + 1.5} ${aTop + 0.4}L${ax - 0.5} ${aTop + 0.4}`, 0.9);
  s += ink(Array.from({ length: 5 }, (_, i) => `M${f(ax + 1.5 + i * 3)} ${aTop + 0.4}l0 1.6q1 0 1.2 -1.6`).join(''), 0.4, 0.7);
  s += saetera(ax + 3.5, -14, 6) + saetera(ax + 10.5, -13, 5.5);

  // ——— pórtico sur, de sillería, a lo largo de la nave y del ábside sur
  const gx0 = -60, gx1 = nx1, gTop = -21, gRoof = -28;
  const roofG = `M${gx0 - 2} ${gTop}L${gx0 + 1} ${gRoof}L${gx1} ${gRoof}L${gx1 + 1.5} ${gTop}Z`;
  s += wash(roofG, PAL.roof) + ink(roofG) + ink(Array.from({ length: 16 }, (_, i) => `M${f(gx0 + 2 + i * 6)} ${gRoof + 0.5}l-0.6 6`).join(''), 0.4, 0.5);
  s += wash(rect(gx0, gTop, gx1 - gx0, -gTop), sil) + courses(gx0, gTop, gx1 - gx0, -gTop, 3.5, 0.24);
  s += ink(rect(gx0, gTop, gx1 - gx0, -gTop));
  // canecillos figurados bajo el alero (cabecitas apenas sugeridas)
  s += ink(Array.from({ length: 15 }, (_, i) => `M${f(gx0 + 2.5 + i * 6.4)} ${gTop}l0 2q0.8 0.9 1.6 0l0 -2`).join(''), 0.45, 0.75);
  // banco corrido con la arista matada
  const bench = -3.6;
  s += ink(`M${gx0} ${bench}l${gx1 - gx0} 0`, 0.6, 0.8) + ink(`M${gx0} ${bench + 0.7}l${gx1 - gx0} 0`, 0.35, 0.5);
  // siete arcos de medio punto muy peraltados sobre columnas pareadas
  const spring = -13.5;
  const arcade = (x0, x1, n) => {
    const step = (x1 - x0) / n;
    let t = '';
    for (let i = 0; i < n; i++) {
      const a = x0 + i * step + 1.6, w = step - 3.2, r = w / 2;
      t += inkFill(`M${f(a)} ${bench}L${f(a)} ${f(spring)}L${f(a)} ${f(spring - 1.6)}A${f(r)} ${f(r)} 0 0 1 ${f(a + w)} ${f(spring - 1.6)}L${f(a + w)} ${bench}Z`, '#5e4a3a');
      // dovelas del arco
      t += ink(`M${f(a - 0.9)} ${f(spring - 1.6)}A${f(r + 0.9)} ${f(r + 0.9)} 0 0 1 ${f(a + w + 0.9)} ${f(spring - 1.6)}`, 0.5, 0.8);
    }
    for (let i = 0; i <= n; i++) {
      const c = x0 + i * step;
      t += wash(rect(c - 1.6, spring - 1.6, 3.2, bench - spring + 1.6), sil, 0.95);
      t += ink(`M${f(c - 0.9)} ${bench}l0 ${f(spring - bench)}M${f(c + 0.9)} ${bench}l0 ${f(spring - bench)}`, 0.55, 0.95);
      t += ink(`M${f(c - 1.9)} ${f(spring)}l3.8 0l-0.4 -1.6l-3 0Z`, 0.5, 0.9); // capitel doble y cimacio
      t += ink(`M${f(c - 1.6)} ${bench}l3.2 0`, 0.5, 0.8);                  // basa
    }
    return t;
  };
  const dx0 = -26.5, dx1 = -15.5, dc = (dx0 + dx1) / 2;
  s += arcade(gx0 + 1.2, dx0, 3) + arcade(dx1, gx1 - 1.2, 4);
  // entrada del pórtico: arco hasta el suelo y, al fondo, la portada de la nave sur
  const dr = (dx1 - dx0) / 2;
  s += inkFill(`M${dx0} 0L${dx0} ${spring - 1}A${dr} ${dr} 0 0 1 ${dx1} ${spring - 1}L${dx1} 0Z`, '#6e5a46');
  s += ink(`M${dx0 - 1} 0L${dx0 - 1} ${spring - 1}A${dr + 1} ${dr + 1} 0 0 1 ${dx1 + 1} ${spring - 1}L${dx1 + 1} 0`, 0.5, 0.8);
  // portada en sombra: cuatro arquivoltas sobre la puerta
  for (let k = 0; k < 4; k++) {
    const rr = 2.2 + k * 0.85;
    s += ink(`M${f(dc - rr)} 0L${f(dc - rr)} -7A${f(rr)} ${f(rr)} 0 0 1 ${f(dc + rr)} -7L${f(dc + rr)} 0`, 0.4, 0.55 + k * 0.08);
  }
  s += inkFill(`M${dc - 2.2} 0L${dc - 2.2} -7A2.2 2.2 0 0 1 ${dc + 2.2} -7L${dc + 2.2} 0Z`, PAL.door);

  return { body: s, w: 150, h: 92 };
}
