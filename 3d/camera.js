// Câmera em 3ª pessoa e pose do cão: só contas, sem Three.js (testado em camera.test.js).
// Unidades 3D: 1 tile = 1 unidade, y para cima, o corredor anda em +x.

// atras/alto: posição da câmera em relação aos pés do cão; frente/mira: para onde ela olha
export const CAM = { atras: 4, alto: 2.2, frente: 3, mira: .6 };

// Alvo da câmera para o cão em p = {x, y}. Ela sempre olha +x (andar para trás não vira a câmera)
// e não desce abaixo do y = 0, para o cão sumir no buraco em vez de a câmera ir junto.
export function alvoCamera(p, c = CAM) {
  const y = Math.max(p.y, 0);
  return { pos: { x: p.x - c.atras, y: y + c.alto, z: 0 }, olhar: { x: p.x + c.frente, y: y + c.mira, z: 0 } };
}

// Aproximação exponencial: a mesma curva com qualquer fps
export const suaviza = (a, b, dt, taxa) => a + (b - a) * (1 - Math.exp(-taxa * dt));

export function suavizaAngulo(a, b, dt, taxa) {
  let d = (b - a) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
  return a + d * (1 - Math.exp(-taxa * dt));
}

// Rotação em y do modelo: dir 1 = olhando +x (0), dir -1 = meia volta
export const rumoCao = dir => (dir < 0 ? Math.PI : 0);

// Topo do chão mais alto abaixo dos pés (x, y em unidades 3D), ou null (buraco). Olha as colunas
// das duas bordas do cão (meia largura .375), para a sombra não sumir com a pata ainda apoiada.
export function chaoAbaixo(F, x, y, meia = .375) {
  let topo = null;
  for (const c of new Set([Math.floor(x - meia + 1e-6), Math.floor(x + meia - 1e-6)]))
    for (let r = Math.max(0, Math.ceil(F.rows - y - 1e-6)); r < F.rows; r++)
      if (F.solid(c, r)) { if (topo === null || F.rows - r > topo) topo = F.rows - r; break; }
  return topo;
}

// Pose do cão. t = fase da passada, andar = 0..1, vy = velocidade vertical (tiles/s), noChao.
// pernas: ângulo de cada perna em volta do quadril [frente esq, frente dir, trás esq, trás dir];
// inclina: rotação do corpo (positivo = focinho para cima); rabo: abano.
export function poseCao(t, andar, vy, noChao) {
  if (!noChao) {
    const inclina = Math.max(-.45, Math.min(.45, vy * .03));
    const abre = vy > 0 ? .7 : .35; // subindo: patas esticadas; caindo: se preparando para pousar
    return { pernas: [abre, abre, -abre, -abre], inclina, rabo: .6 };
  }
  const s = Math.sin(t) * .7 * andar;
  return { pernas: [s, -s, -s, s], inclina: 0, rabo: Math.sin(t * 1.5) * (.3 + .3 * andar) };
}
