// Los Adioses (Somo) — dibujo propio de #ESTODOBAJADA · Arte
// «Los Adioses», bronce de Javier Soto inaugurado en 1994 en el muelle de Somo, junto al
// embarcadero de las lanchas que cruzan la bahía hasta Santander. Una joven mira hacia el mar,
// sonriente, y agita un pañuelo con la mano derecha, despidiendo a quien zarpa desde ese lugar.
// Se dibuja de tres cuartos por detrás, mirando a la bahía (a la derecha), con el brazo derecho
// en alto y el izquierdo caído; al fondo, una lancha de pasaje alejándose y la orilla opuesta.
// De composición (las fuentes no lo precisan): la ropa y el peinado (vestido sencillo y pelo
// recogido), la peana, que no se dibuja (la figura pisa el muelle), el despiece de la piedra
// del muelle, el noray, la forma de la lancha, la orilla del fondo (sin edificios) y las gaviotas.
// Fuentes: xurdemoran.blogspot.com («Los embarcaderos de Somo y Pedreña…», 2016) y
// piensaenunlugar.wordpress.com («Un paseo en barco hasta Santander», 2016).
// Suelo en y = 0, centrado en x = 0. Recibe los pinceles de app/js/illustrations.js.
export default function dibujo({ PAL, f, ink, inkFill, j, rect, wash }) {
  const br = '#7a5c3c', brL = '#b08c5e', brD = '#4a3624';  // bronce, brillo y sombra
  const pied = '#cfc6b2', piedD = '#a39a86';                // piedra del muelle
  let s = '';

  // ——— fondo: orilla opuesta de la bahía, baja y lejana
  const shore = 'M-74 -40Q-58 -44 -40 -42.4Q-22 -45 -4 -42.6Q14 -44.4 30 -42Q48 -43.6 74 -41L74 -38.6L-74 -38.6Z';
  s += wash(shore, PAL.mountain, 0.38) + ink('M-74 -40Q-58 -44 -40 -42.4Q-22 -45 -4 -42.6Q14 -44.4 30 -42Q48 -43.6 74 -41', 0.45, 0.45);

  // ——— la bahía, del horizonte al muelle
  const bay = 'M-75 -38.6L75 -38.6L75 4L32 4L32 -6.5L-75 -6.5Z';
  s += wash(bay, PAL.water, 0.5);
  s += wash('M-75 -38.6L75 -38.6L75 -33L-75 -33Z', PAL.waterDark, 0.22);
  s += ink('M-74 -38.6L74 -38.6', 0.5, 0.55);
  let waves = '';
  for (const [x, y, w] of [[-64, -33, 9], [-40, -29, 11], [-60, -20, 8], [-30, -14, 10], [8, -33, 8], [14, -24, 7], [44, -34, 8], [62, -27, 8], [48, -9, 10], [40, 0, 8], [60, -2, 9], [66, -16, 7]]) {
    waves += `M${f(x + j(1))} ${f(y)}q${f(w / 4)} -1.3 ${f(w / 2)} 0t${f(w / 2)} 0`;
  }
  s += ink(waves, 0.45, 0.5);

  // ——— lancha de pasaje alejándose hacia la otra orilla
  const bx = 42, by = -23;
  const hull = `M${bx - 9} ${by - 3}L${bx + 10} ${by - 3}L${bx + 7.6} ${by}L${bx - 7} ${by}Z`;
  const cabin = `M${bx - 5} ${by - 3}L${bx - 4.4} ${by - 7.4}L${bx + 4} ${by - 7.4}L${bx + 5} ${by - 3}Z`;
  s += wash(hull, PAL.wall, 0.95) + wash(`M${bx - 8.4} ${by - 1.2}L${bx + 9.2} ${by - 1.2}L${bx + 7.6} ${by}L${bx - 7} ${by}Z`, PAL.waterDark, 0.7);
  s += wash(cabin, PAL.wall, 0.95) + wash(`M${bx - 4.6} ${by - 7.4}L${bx + 4} ${by - 7.4}L${bx + 4.2} ${by - 6.6}L${bx - 4.7} ${by - 6.6}Z`, PAL.roof, 0.8);
  s += ink(hull, 0.6) + ink(cabin, 0.55);
  s += inkFill(`M${bx - 3.2} ${by - 5.8}h1.8v1.6h-1.8ZM${bx - 0.6} ${by - 5.8}h1.8v1.6h-1.8ZM${bx + 2} ${by - 5.8}h1.6v1.6h-1.6Z`, '#5b6f7c');
  s += ink(`M${bx + 0.4} ${by - 7.4}l0 -3.4`, 0.45, 0.8);
  // estela hacia el muelle
  s += ink(`M${bx - 9} ${by + 0.4}q-6 0.6 -13 2.4M${bx - 8} ${by + 1.2}q-4 1.4 -8 3.6`, 0.4, 0.45);

  // ——— muelle de piedra: plataforma vista en escorzo y frente de sillares
  const top = 'M-75 -6.5L32 -6.5L34 0L-75 0Z';
  s += wash(top, pied, 0.95) + wash('M-75 -6.5L32 -6.5L32.6 -4.6L-75 -4.6Z', piedD, 0.28);
  s += ink('M-75 -6.5L32 -6.5L34 0', 0.7, 0.85);
  let joints = '';
  for (let x = -66; x < 30; x += 12) joints += `M${f(x + j(0.6))} -6.5l${f(-1.4)} 6.5`;
  joints += 'M-75 -3.2L33 -3.2';
  s += ink(joints, 0.35, 0.45);
  const face = rect(-75, 0, 109, 5.5);
  s += wash(face, PAL.granite, 0.9) + wash(rect(-75, 3.6, 109, 1.9), piedD, 0.35) + ink(face, 0.85);
  let blocks = '';
  for (let x = -64, k = 0; x < 34; x += 11, k++) blocks += `M${f(x + (k % 2 ? 3 : 0))} 0l0 5.5`;
  s += ink(blocks, 0.45, 0.55);
  // agua al pie del muelle, delante a la derecha
  s += ink('M35 2.6q2 -1 4 0t4 0', 0.45, 0.5);

  // noray de hierro al borde del muelle
  const nor = 'M21.4 -2.4L21.8 -6.2Q20.8 -6.6 21 -7.6Q23.6 -8.6 26.2 -7.6Q26.4 -6.6 25.4 -6.2L25.8 -2.4Z';
  s += wash(nor, '#5a5048', 0.9) + ink(nor, 0.6);

  // ——— la joven en bronce, de tres cuartos por detrás, mirando a la bahía
  // Las aguadas de la figura van en un solo grupo con el filtro, para que las piezas pequeñas
  // (moño, pañuelo, sombras) no recorten su mancha; la tinta va encima.
  const X = -10; // eje de la figura
  const P = (d) => d.replace(/x([-\d.]+)/g, (_, v) => f(X + Number(v)));
  const fw = (d, c, op = 0.95) => `<path d="${d}" fill="${c}" fill-opacity="${op}"/>`;
  let W = '', K = '';
  // piernas (una adelantada hacia el mar) y zapatos
  const legs = P('Mx-3.4 -2.6Lx-3 -13Lx-0.2 -13Lx-1 -2.6ZMx1 -3.4Lx1.2 -13Lx4 -13Lx3.8 -3.4Z');
  W += fw(legs, br) + fw(P('Mx2.6 -3.4Lx2.8 -13Lx4 -13Lx3.8 -3.4Z'), brD, 0.6);
  K += ink(legs, 0.55);
  const shoes = P('Mx-3.8 -2.6Lx-0.8 -2.6Lx-0.6 -1.6Qx-2.4 -1.2 x-4 -1.6ZMx0.8 -3.4Lx3.8 -3.4Lx5.2 -2.6Qx3 -2 x0.8 -2.4Z');
  W += fw(shoes, brD); K += ink(shoes, 0.5);
  // vestido: cintura ceñida y falda que el viento del mar empuja hacia tierra (izquierda)
  const dress = P('Mx-4.2 -38.6Qx-6 -36 x-5 -30.4Lx-4.4 -27.6Qx-9.6 -20 x-13.2 -12.6Qx-8 -11 x-3.2 -11.8Qx1.8 -11 x6.6 -12.4Qx4.6 -20 x3.6 -27.6Lx4 -30.4Qx4.8 -36 x3.6 -38.8Qx-0.4 -40.4 x-4.2 -38.6Z');
  W += fw(dress, br);
  // luz desde la izquierda; sombra en el costado del mar
  W += fw(P('Mx1.2 -38.8Qx4.8 -36 x4 -30.4Lx3.6 -27.6Qx4.6 -20 x6.6 -12.4Qx3.8 -11.4 x1.6 -11.6Qx2.6 -20 x0.6 -28Z'), brD, 0.45);
  W += `<path d="${P('Mx-3.8 -37Qx-4.8 -33 x-4 -29Qx-8 -22 x-10.6 -14')}" fill="none" stroke="${brL}" stroke-width="1.3" stroke-opacity=".7"/>`;
  K += ink(dress, 0.85);
  // pliegues de la falda y cintura
  K += ink(P('Mx-4.6 -29.6Qx-0.4 -28.6 x3.8 -29.6Mx-2.4 -27Qx-4.4 -19 x-8.6 -12.6Mx0.4 -27Qx0 -19 x-2 -11.8Mx2.6 -27.4Qx3.6 -19 x3.2 -11.6'), 0.4, 0.6);
  // brazo izquierdo caído junto a la falda
  const armL = P('Mx-4.4 -38Qx-7.2 -34 x-7.4 -27.6Lx-7.6 -25.4Qx-6.4 -24.6 x-5.6 -25.6Lx-5.4 -28Qx-5 -33 x-3.4 -36.6Z');
  W += fw(armL, br); K += ink(armL, 0.6);
  // brazo derecho en alto, hacia el mar, y la mano
  const armR = P('Mx2.4 -38.4Qx5.4 -42 x6.6 -47.6Qx7.8 -53 x10.4 -58.6Lx12 -58Qx10 -52.6 x8.8 -47Qx7.6 -40.6 x4 -36.4Z');
  W += fw(armR, br) + fw(P('Mx8.8 -47Qx7.6 -40.6 x4 -36.4Lx3.4 -37.6Qx6.6 -41 x7.4 -47Z'), brD, 0.4);
  W += fw(P('Mx10 -58.4a1.4 1.6 0 1 1 2.6 0.6Z'), br);
  K += ink(armR, 0.6);
  // pañuelo al viento (hacia tierra)
  const kf = P('Mx10.6 -59.6Qx8 -64 x3.6 -64.6Qx1.4 -66.8 x-1.8 -66Qx1 -63.6 x0.2 -61.2Qx3.6 -61.8 x6 -60.2Qx8.4 -58.6 x10.8 -58.2Z');
  W += fw(kf, brL) + fw(P('Mx3.6 -64.6Qx1.4 -66.8 x-1.8 -66Qx1 -63.6 x0.2 -61.2Qx2 -62.2 x3.6 -64.6Z'), br, 0.4);
  K += ink(kf, 0.6) + ink(P('Mx8.6 -60.6Qx5.6 -62 x3.6 -62.6Mx6.4 -63.4Qx4.6 -63.8 x2.8 -63.6'), 0.35, 0.6);
  // cuello, cabeza girada hacia la bahía y pelo recogido en moño
  W += fw(P('Mx-1.4 -40Lx-1 -42.2Lx1.4 -42.2Lx1.6 -40Z'), br);
  const head = P('Mx-3.2 -45.6Qx-3.4 -49.8 x0.2 -50.4Qx3.8 -50.6 x4 -46.6Qx4.4 -44.8 x3.8 -44Qx3.4 -42 x0.6 -41.6Qx-2.6 -41.8 x-3.2 -45.6Z');
  const hair = P('Mx-3.2 -45.6Qx-3.4 -49.8 x0.2 -50.4Qx3.4 -50.6 x3.6 -47.6Qx1.6 -48.6 x1.2 -45.4Qx0.8 -42.8 x-1.4 -42.2Qx-2.8 -43 x-3.2 -45.6Z');
  const bun = P('Mx-4.6 -47.4a2 1.9 0 1 0 2.4 -2.4a2 1.9 0 1 0 -2.4 2.4Z');
  W += fw(head, br) + fw(hair, brD, 0.85) + fw(bun, brD, 0.9);
  K += ink(head, 0.75) + ink(bun, 0.5, 0.8) + ink(P('Mx3.6 -47.6Qx1.6 -48.6 x1.2 -45.4Qx0.8 -42.8 x-1.4 -42.2Mx-2 -48.6Qx0 -47.8 x1 -46'), 0.4, 0.65);
  // perfil del rostro asomando, con un esbozo de sonrisa
  K += ink(P('Mx3.2 -44.2q0.6 0.1 0.9 -0.3'), 0.4, 0.7);
  s += `<g filter="url(#acuarela)">${W}</g>` + K;

  // ——— gaviotas
  s += ink('M-50 -58q2 -2 4 0q2 -2 4 0M26 -52q1.6 -1.6 3.2 0q1.6 -1.6 3.2 0M58 -46q1.2 -1.2 2.4 0q1.2 -1.2 2.4 0', 0.6, 0.75);

  return { body: s, w: 150, h: 72 };
}
