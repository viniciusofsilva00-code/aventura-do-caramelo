// Áudio de "Caramelo: Mundo Afora": Web Audio, chiptune gerado em tempo real. Músicas originais em partituras de texto.
// Passo = colcheia. "-" segura a nota, "." é pausa. Bateria: k bumbo, s caixa, h chimbal.
// O áudio só começa depois de uma interação (audioOn). tocaMusica antes disso guarda o pedido.
let AC = null, muted = false, musGain = null, noiseBuf = null, timer = null, pedido = null;
const CHAVE = 'caramelo-mundo-mudo';
try { if (typeof localStorage !== 'undefined') muted = localStorage.getItem(CHAVE) === '1'; } catch (e) {}

export const mudo = () => muted;
// Volumes (0..1) definidos pelas OPÇÕES do menu: música no ganho mestre da trilha, efeitos em cada som.
let volMus = 1, volSfx = 1;
export function defineVolumes(m, s) {
  volMus = Math.max(0, Math.min(1, +m || 0)); volSfx = Math.max(0, Math.min(1, +s || 0));
  if (musGain && AC) musGain.gain.setTargetAtTime(muted ? 0 : 0.9 * volMus, AC.currentTime, 0.03);
}
export function alternaMudo() {
  muted = !muted;
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(CHAVE, muted ? '1' : '0'); } catch (e) {}
  if (musGain && AC) musGain.gain.setTargetAtTime(muted ? 0 : 0.9 * volMus, AC.currentTime, 0.03);
  return muted;
}
export function audioOn() {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { AC = null; return false; }
  if (AC && pedido && !mus.name) iniciaMusica(pedido);
  return !!AC;
}

export function tone(f1, f2, dur, type = 'square', vol = 0.07, delay = 0) {
  if (!AC || muted || volSfx <= 0) return;
  vol *= volSfx;
  try {
    const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
  } catch (e) {}
}
export const seq = (notes, d = 0.08, type = 'square', vol = 0.06) => notes.forEach((f, i) => tone(f, f, d, type, vol, i * d));
function ruido(dur, freq, tipo, vol, delay = 0) {
  if (!AC || muted || volSfx <= 0) return;
  vol *= volSfx;
  try {
    if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = AC.currentTime + delay, n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    n.buffer = noiseBuf; f.type = tipo; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    n.connect(f).connect(g).connect(AC.destination); n.start(t); n.stop(t + dur + 0.01);
  } catch (e) {}
}

export const SFX = {
  jump: () => tone(280, 560, 0.12),
  bone: () => { tone(988, 988, 0.05, 'square', 0.05); tone(1319, 1319, 0.12, 'square', 0.05, 0.05); },
  stomp: () => { tone(520, 180, 0.08, 'square', 0.08); tone(220, 90, 0.1, 'triangle', 0.12, 0.04); },
  bump: () => tone(140, 80, 0.08, 'square', 0.08),
  sprout: () => seq([392, 523, 659], 0.06),
  power: () => seq([523, 659, 784, 1047, 1319], 0.06),
  hurt: () => tone(700, 180, 0.3, 'sawtooth', 0.05),
  die: () => seq([494, 440, 392, 330, 262, 196], 0.11, 'square', 0.06),
  clear: () => seq([523, 659, 784, 659, 784, 1047], 0.1),
  life: () => seq([659, 784, 1319, 1047, 1175, 1568], 0.07),
  bark: () => { tone(520, 300, 0.07, 'square', 0.07); tone(480, 260, 0.09, 'square', 0.07, 0.1); },
  pause: () => seq([660, 520], 0.06),
  spring: () => { tone(200, 900, 0.18, 'square', 0.07); tone(400, 1300, 0.14, 'triangle', 0.06, 0.08); },
  splash: () => { ruido(0.25, 900, 'bandpass', 0.09); tone(600, 250, 0.15, 'sine', 0.05, 0.03); },
  crumble: () => { ruido(0.3, 500, 'lowpass', 0.12); tone(110, 50, 0.25, 'sawtooth', 0.05); },
  checkpoint: () => seq([523, 784, 1047], 0.08, 'triangle', 0.08),
  golden: () => seq([784, 988, 1175, 1568, 1319, 1568, 2093], 0.07, 'square', 0.055),
  throw: () => { tone(400, 900, 0.1, 'square', 0.05); ruido(0.08, 3000, 'highpass', 0.03); },
  coin1up: () => seq([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.06, 'square', 0.06),
  bossHit: () => { tone(300, 80, 0.2, 'sawtooth', 0.09); ruido(0.12, 1500, 'bandpass', 0.08); },
  bossDie: () => { for (let i = 0; i < 6; i++) { tone(400 - i * 45, 60, 0.18, 'sawtooth', 0.07, i * 0.12); ruido(0.1, 800, 'lowpass', 0.07, i * 0.12); } seq([523, 659, 784, 1047, 1319, 1568], 0.09, 'square', 0.06); },
  mapMove: () => tone(440, 520, 0.05, 'triangle', 0.05),
  enter: () => seq([392, 523, 659, 784], 0.07, 'square', 0.06),
  select: () => { tone(660, 880, 0.06, 'square', 0.05); },
  // poderes dos cães (P4)
  cava: () => { ruido(0.14, 380, 'lowpass', 0.1); tone(160, 90, 0.08, 'triangle', 0.06); },
  pedra: () => { ruido(0.35, 700, 'lowpass', 0.14); tone(90, 40, 0.3, 'sawtooth', 0.06); tone(1400, 900, 0.05, 'square', 0.03, 0.05); },
  sino: () => { tone(1568, 1560, 0.9, 'sine', 0.09); tone(2350, 2340, 0.6, 'sine', 0.04); tone(784, 780, 1.1, 'triangle', 0.05, 0.02); },
  portao: () => { tone(220, 330, 0.12, 'square', 0.05); ruido(0.18, 2200, 'bandpass', 0.05); },
  tique: () => tone(1200, 1200, 0.03, 'square', 0.03),
  gelo: () => { tone(2200, 3100, 0.08, 'sine', 0.05); ruido(0.1, 5000, 'highpass', 0.04); },
  arranque: () => { ruido(0.2, 2600, 'bandpass', 0.08); tone(500, 1100, 0.12, 'triangle', 0.05); },
  nuvem: () => { tone(700, 1050, 0.1, 'sine', 0.06); ruido(0.12, 1800, 'bandpass', 0.04); },
  trovao: () => { ruido(0.5, 350, 'lowpass', 0.18); tone(140, 40, 0.45, 'sawtooth', 0.09); tone(1800, 300, 0.12, 'square', 0.04); },
  carga: () => seq([880, 1175, 1568], 0.05, 'square', 0.04),
  superPulo: () => { tone(150, 1400, 0.3, 'square', 0.07); tone(300, 2000, 0.25, 'triangle', 0.05, 0.05); },
};

// ================= MÚSICAS (originais) =================
const N = 'C C# Db D D# Eb E F F# Gb G G# Ab A A# Bb B'.split(' ');
const NOTE_I = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export const noteHz = n => { const m = /^([A-G][#b]?)(\d)$/.exec(n); return m && N.includes(m[1]) ? 440 * Math.pow(2, (NOTE_I[m[1]] + 12 * (+m[2] + 1) - 69) / 12) : 0; };
const J = (...f) => f.join(' ');
const song = (bpm, lead, bass, drum, o = {}) => ({ bpm, lead: J(...lead), bass: J(...bass), drum, ...o });

export const SONGS = {
  titulo: song(120,
    ['C5 - E5 G5 - E5 C5 - D5 - F5 A5 - G5 - .', 'E5 - G5 C6 - B5 G5 - A5 - F5 D5 - C5 - -'],
    ['C3 - G2 - C3 - G2 - F2 - C3 - F2 - G2 -', 'A2 - E3 - A2 - E3 - D3 - G2 - G2 - C3 -'],
    'k-h-s-h-k-h-s-hk'),
  mapa: song(100,
    ['A5 - C6 - A5 - F5 - G5 - A5 - C6 - - .', 'D6 - C6 - Bb5 - A5 - G5 - F5 - E5 - F5 -'],
    ['F2 - - C3 - - F2 - Bb2 - - F2 - - C3 -', 'D3 - - A2 - - D3 - C3 - - G2 - - C3 -'],
    'k---h---s---h-h-', { lead_t: 'triangle' }),
  quintal: song(120,
    ['D5 - F#5 A5 - G5 F#5 - E5 - G5 B5 - A5 - .', 'A5 - B5 A5 F#5 - D5 - E5 F#5 G5 - E5 - D5 -',
     'F#5 - A5 D6 - C6 A5 - B5 - G5 - A5 G5 F#5 E5', 'D6 - A5 F#5 D6 - A5 - G5 A5 B5 - A5 - D5 .'],
    ['D3 - A2 - D3 - A2 - G2 - D3 - G2 - D3 -', 'A2 - E3 - A2 - E3 - D3 - A3 - D3 - A2 -', 'D3 - A2 - D3 - A2 - G2 - D3 - G2 - D3 -', 'A2 - E3 - A2 - E3 - D3 - A3 - D3 - A2 -'],
    'k-h-s-hhk-hks-h-'),
  praia: song(104,
    ['E5 - - G5 - B5 - A5 - - G5 - E5 - D5 -', 'C5 - E5 - G5 - - F5 - A5 - - E5 - . .',
     'A5 - C6 - B5 - G5 - A5 - - F5 - D5 - .', 'D5 - F5 - A5 - G5 - E5 - - C5 - . . .'],
    ['C3 - - G2 - - C3 - F2 - - C3 - - F2 -', 'A2 - - E3 - - A2 - D3 - - A3 - - D3 -', 'D3 - - A2 - - D3 - G2 - - D3 - - G2 -', 'G2 - - D3 - - G2 - C3 - - G2 - - C3 -'],
    'k--hs-hk--h-s-h-', { lead_t: 'triangle' }),
  caverna: song(76,
    ['A4 - . . C5 - . E5 - - . . D5 - . .', 'Bb4 - . . E5 - . D5 - - C5 - A4 - - .'],
    ['A2 - - - - - - - E2 - - - - - - -', 'F2 - - - - - - - E2 - - - - - - -'],
    'k-------h---s-h-', { eco: true, lead_t: 'triangle' }),
  cidade: song(96,
    ['F5 - A5 - C6 - . A5 - G5 - B5 - D6 - .', 'E5 - G5 - B5 - . G5 - C#5 - E5 - A5 - -', 'D5 - F5 A5 - C6 - B5 - G5 - E5 - . . .'],
    ['D3 - F3 - A3 - C4 - G2 - B2 - D3 - F3 -', 'C3 - E3 - G3 - B3 - A2 - C#3 - E3 - G3 -', 'D3 - A2 - D3 - F3 - G2 - D3 - G2 - B2 -'],
    'k-hhs-h-k-hhs-h-', { lead_t: 'triangle' }),
  fabrica: song(140,
    ['E4 E4 . E4 G4 . E4 . F4 F4 . F4 Ab4 . F4 .', 'B4 . B4 . Bb4 . A4 . G4 . E4 . F4 E4 . .',
     'E4 E4 . E4 G4 . E4 . F4 F4 . F4 Ab4 . F4 .', 'B4 B4 . D5 . B4 . Bb4 A4 . G4 . F4 . E4 -'],
    ['E2 E2 E2 E2 E2 E2 E2 E2 F2 F2 F2 F2 F2 F2 E2 E2', 'E2 . E2 . E2 . E2 . F2 . F2 . G2 . F2 .', 'E2 E2 E2 E2 E2 E2 E2 E2 F2 F2 F2 F2 F2 F2 E2 E2', 'E2 . E2 . E2 . E2 . F2 . F2 . G2 . F2 .'],
    'k-khs-k-k-khs-sh', { lead_t: 'sawtooth' }),
  chefe: song(168,
    ['D5 D5 F5 A5 D6 - C6 A5 Bb5 - G5 - A5 - . .', 'G5 G5 Bb5 D6 G6 - F6 D6 E6 - C#6 - A5 - . .',
     'F6 - E6 D6 C6 - Bb5 A5 G5 A5 Bb5 C6 D6 - - .', 'A5 D6 A5 D6 F6 - D6 - E6 A5 C#6 E6 D6 - . .'],
    ['D3 D3 - D3 D3 - D3 D3 Bb2 Bb2 - Bb2 Bb2 - Bb2 Bb2', 'G2 G2 - G2 G2 - G2 G2 A2 A2 - A2 A2 - A2 A2', 'D3 D3 - D3 D3 - D3 D3 Bb2 Bb2 - Bb2 Bb2 - Bb2 Bb2', 'G2 G2 - G2 G2 - G2 G2 A2 A2 - A2 A2 - A2 A2'],
    'kkhsk-hskkhsk-ss'),
  vitoria: song(150,
    ['C5 E5 G5 C6 - - G5 - E5 G5 C6 E6 - - - .', 'F5 A5 C6 F6 - E6 D6 - C6 - G5 C6 - - - -'],
    ['C3 - - - G2 - - - C3 - E3 - G3 - - .', 'F2 - - - G2 - - - C3 - - - C3 - - -'],
    'k-hks-hk', { loop: false }),
  gameover: song(70,
    ['G4 - - E4 - - C4 - - - . . . . . .', 'A3 - . B3 - . C4 - - - - - - - - -'],
    ['C3 - - - - - - - G2 - - - - - - -', 'A2 - - - - - - - C3 - - - - - - -'],
    'k---------------', { loop: false, lead_t: 'triangle' }),
};
for (const k in SONGS) { const S = SONGS[k]; S.L = S.lead.split(' '); S.B = S.bass.split(' '); }

const mus = { name: null, step: 0, next: 0, fim: false };

function musVoice(type, hz, t, dur, vol) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(hz, t);
  g.gain.setValueAtTime(vol, t); g.gain.linearRampToValueAtTime(vol * 0.6, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
  o.connect(g).connect(musGain); o.start(t); o.stop(t + dur + 0.02);
}
function musDrum(ch, t) {
  if (ch === 'k') {
    const o = AC.createOscillator(), g = AC.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g).connect(musGain); o.start(t); o.stop(t + 0.16); return;
  }
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), len = ch === 's' ? 0.1 : 0.03;
  n.buffer = noiseBuf; f.type = ch === 's' ? 'bandpass' : 'highpass'; f.frequency.value = ch === 's' ? 1800 : 7000;
  g.gain.setValueAtTime(ch === 's' ? 0.1 : 0.04, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  n.connect(f).connect(g).connect(musGain); n.start(t); n.stop(t + len + 0.01);
}
function musStep(S, i, t, dt) {
  const defs = [[S.L, S.lead_t || 'square', 0.032, true], [S.B, 'triangle', 0.07, false]];
  for (const [arr, type, vol, lead] of defs) {
    const tok = arr[i % arr.length], hz = noteHz(tok);
    if (!hz) continue;
    let n = 1; while (arr[(i + n) % arr.length] === '-' && n < 8) n++;
    musVoice(type, hz, t, dt * n * 0.92, vol);
    if (lead && S.eco) { musVoice(type, hz, t + dt * 3, dt * n * 0.9, vol * 0.4); musVoice(type, hz, t + dt * 6, dt * n * 0.9, vol * 0.18); }
  }
  const d = S.drum[i % S.drum.length];
  if (d && d !== '-') musDrum(d, t);
}
function garanteGain() {
  if (!musGain) { musGain = AC.createGain(); musGain.gain.value = muted ? 0 : 0.9 * volMus; musGain.connect(AC.destination); }
}
function iniciaMusica(nome) {
  if (!AC || !SONGS[nome]) return;
  garanteGain();
  mus.name = nome; mus.step = 0; mus.fim = false; mus.next = AC.currentTime + 0.08;
  if (!timer && typeof setInterval !== 'undefined') timer = setInterval(atualizaMusica, 30);
}
export function tocaMusica(nome) {
  if (!SONGS[nome]) return;
  if (pedido === nome && (mus.name === nome || !AC)) return;
  pedido = nome;
  if (!AC) { mus.name = null; return; }
  iniciaMusica(nome);
}
export function paraMusica() {
  pedido = null; mus.name = null; mus.fim = false;
  if (timer) { clearInterval(timer); timer = null; }
}
// Agenda notas com lookahead de 0,18 s. O motor pode chamar a cada quadro; o setInterval interno também chama.
export function atualizaMusica() {
  if (!AC || !mus.name) return;
  garanteGain();
  musGain.gain.setTargetAtTime(muted ? 0 : 0.9 * volMus, AC.currentTime, 0.05);
  if (muted || mus.fim) return;
  const S = SONGS[mus.name], dt = 60 / S.bpm / 2, total = S.L.length;
  if (mus.next < AC.currentTime - 0.1) mus.next = AC.currentTime + 0.02;
  while (mus.next < AC.currentTime + 0.18) {
    if (S.loop === false && mus.step >= total) { mus.fim = true; return; }
    musStep(S, mus.step, mus.next, dt); mus.step++; mus.next += dt;
  }
}
