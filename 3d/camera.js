// Câmera em 3ª pessoa e pose do cão: só contas, sem Three.js (testado em camera.test.js).
// Unidades 3D: 1 tile = 1 unidade, y para cima, o corredor anda em +x.

// Vista 3/4 (estilo Crash / Mario 3D Land). Parâmetros da câmera, em tiles, em relação aos pés do cão:
// atras/alto/lado: posição (lado = deslocamento em z, para fora do corredor); frente/mira: ponto olhado;
// antec: segundos de antecipação (vx em tiles/s) limitados a antecMax; antecY/antecVy: olhar vertical pelo vy;
// fovExtra: FOV a mais na velocidade máxima (vMax tiles/s); pouso*: queda mínima/máxima (tiles/s) do tremor
export const CAM = { atras: 4.5, alto: 3.2, lado: 5, frente: 3, mira: .6,
  antec: .28, antecMax: 2.4, antecY: .8, antecVy: .1, fovExtra: 8, vMax: 9, pousoMin: 14, pousoMax: 22 };

const trava = (v, m) => Math.max(-m, Math.min(m, v));

// Alvo da câmera para o cão em p = {x, y, vx?, vy?}. Ela sempre olha +x (andar para trás não vira a câmera),
// antecipa o movimento e não desce abaixo do y = 0, para o cão sumir no buraco em vez de a câmera ir junto.
export function alvoCamera(p, c = CAM) {
  const y = Math.max(p.y, 0), ax = trava((p.vx || 0) * c.antec, c.antecMax), ay = trava((p.vy || 0) * c.antecVy, c.antecY);
  return { pos: { x: p.x - c.atras + ax, y: y + c.alto, z: c.lado }, olhar: { x: p.x + c.frente + ax, y: y + c.mira + ay, z: 0 } };
}

// FOV com a velocidade horizontal (tiles/s): abre um pouco ao correr
export const fovCamera = (base, vx, c = CAM) => base + c.fovExtra * Math.min(1, Math.abs(vx) / c.vMax);

// Força do tremor (0..1) ao pousar com velocidade vertical vy (negativo = caindo, tiles/s)
export const impactoPouso = (vy, c = CAM) => vy >= 0 ? 0 : Math.max(0, Math.min(1, (-vy - c.pousoMin) / (c.pousoMax - c.pousoMin)));

// O segmento câmera → alvo cruza a caixa {x,y,z,w,h,d} (canto mínimo + tamanho)? Teste de "slabs".
export function bloqueiaVista(a, b, k) {
  let t0 = 0, t1 = 1;
  for (const [o, d, m, t] of [[a.x, b.x - a.x, k.x, k.w], [a.y, b.y - a.y, k.y, k.h], [a.z, b.z - a.z, k.z, k.d]]) {
    if (Math.abs(d) < 1e-9) { if (o < m || o > m + t) return false; continue; }
    let u = (m - o) / d, v = (m + t - o) / d;
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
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
