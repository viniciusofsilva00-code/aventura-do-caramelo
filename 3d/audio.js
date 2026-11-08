// Som e música do Caramelo 3D: Web Audio, chiptune gerado em tempo real.
// Código copiado do jogo 1 (index.html, seções SOM e MÚSICA); só mudou a escolha da música e o mudo, que agora vêm de fora.
// O áudio só começa depois de uma interação do usuário (audioOn é chamado nos toques e teclas).
let AC=null,muted=false;
export const mudo=()=>muted;
export const alternaMudo=()=>{muted=!muted;return muted;};
export function audioOn(){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();}catch(e){AC=null;}}
export function tone(f1,f2,dur,type="square",vol=.07,delay=0){if(!AC||muted)return;try{
  const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;
  o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur+.03);}catch(e){}}
export const seq=(notes,d=.08,type="square",vol=.06)=>notes.forEach((f,i)=>tone(f,f,d,type,vol,i*d));
export const SFX={
  jump:()=>tone(280,560,.12),
  bone:()=>{tone(988,988,.05,"square",.05);tone(1319,1319,.12,"square",.05,.05);},
  stomp:()=>{tone(520,180,.08,"square",.08);tone(220,90,.1,"triangle",.12,.04);},
  bump:()=>tone(140,80,.08,"square",.08),
  sprout:()=>seq([392,523,659],.06),
  power:()=>seq([523,659,784,1047,1319],.06),
  hurt:()=>tone(700,180,.3,"sawtooth",.05),
  die:()=>seq([494,440,392,330,262,196],.11,"square",.06),
  clear:()=>seq([523,659,784,659,784,1047],.1),
  life:()=>seq([659,784,1319,1047,1175,1568],.07),
  bark:()=>{tone(520,300,.07,"square",.07);tone(480,260,.09,"square",.07,.1);},
  pause:()=>seq([660,520],.06)};
// ================= MÚSICA (chiptune original, gerada em tempo real) =================
// Cada música tem 32 passos de colcheia por volta. "-" segura a nota anterior, "." é pausa.
// Bateria: k bumbo, s caixa, h chimbal.
export const SONGS={
 menu:{bpm:132,
  lead:"E5 G5 C6 G5 A5 G5 E5 - F5 A5 D6 A5 G5 - E5 - D5 E5 F5 G5 A5 G5 F5 E5 D5 - G4 - C5 - - .",
  bass:"C3 - G3 - C3 - G3 - F2 - C3 - F2 - C3 - D3 - A3 - D3 - G2 - G2 - B2 - C3 - G2 -",
  drum:"k-h-s-h-k-h-s-h-k-h-s-h-k-hks-hh"},
 quintal:{bpm:144,
  lead:"G5 - B5 D6 B5 - G5 - A5 - C6 E6 D6 - B5 - G5 A5 B5 C6 D6 - G5 - E5 F#5 G5 A5 G5 - - .",
  bass:"G2 - D3 - G2 - D3 - A2 - E3 - D3 - F#3 - G2 - B2 - C3 - E3 - D3 - A2 - G2 - D3 -",
  drum:"k-hhs-h-k-hhs-h-k-hhs-h-kkhhs-hh"},
 parque:{bpm:112,
  lead:"A4 - C5 - F5 - E5 D5 C5 - - . A4 C5 D5 - Bb4 - D5 - G5 - F5 E5 D5 - - . C5 - E5 -",
  bass:"F2 - - C3 F2 - - C3 D2 - - A2 D2 - - A2 Bb2 - - F3 Bb2 - - F3 C3 - - G3 C3 - E3 -",
  drum:"k---h---s---h---k---h---s---h-h-"},
 cidade:{bpm:126,
  lead:"A4 C5 E5 - D5 C5 B4 - C5 E5 A5 - G5 E5 - . F5 E5 D5 - E5 D5 C5 - B4 - G#4 - A4 - - .",
  bass:"A2 - A3 A2 - A2 A3 - F2 - F3 F2 - F2 F3 - D2 - D3 D2 - D2 D3 - E2 - E3 E2 - E2 G#2 -",
  drum:"k-h-s-hkk-h-s-h-k-h-s-hkk-h-s-hs"},
 boss:{bpm:164,
  lead:"E5 - E5 G5 F#5 - E5 - D5 - D5 F#5 E5 - B4 - C5 - C5 E5 D5 - B4 - A4 B4 C5 D5 D#5 - B4 -",
  bass:"E2 E3 E2 E3 E2 E3 E2 E3 D2 D3 D2 D3 D2 D3 D2 D3 C2 C3 C2 C3 C2 C3 C2 C3 B1 B2 B1 B2 B1 B2 D#2 B2",
  drum:"khshkhshkhshkhshkhshkhshkkshkkss"},
 vitoria:{bpm:120,
  lead:"C5 E5 G5 C6 - - G5 - A5 - F5 - C6 - - . D6 - B5 - G5 - E6 - D6 - C6 - - - - .",
  bass:"C3 - G3 - C3 - G3 - F2 - C3 - F2 - C3 - G2 - D3 - G2 - B2 - C3 - G2 - C3 - - -",
  drum:"k-h-s-h-k-h-s-h-k-h-s-h-k-k-s-s-"}};
const NOTE_I={C:0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,F:5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11};
export const noteHz=n=>{const m=/^([A-G][#b]?)(\d)$/.exec(n);return m?440*Math.pow(2,(NOTE_I[m[1]]+12*(+m[2]+1)-69)/12):0;};
for(const k in SONGS){const S=SONGS[k];S.L=S.lead.split(" ");S.B=S.bass.split(" ");}
const mus={name:null,rate:1,step:0,next:0};let musGain=null,noiseBuf=null;
function musVoice(type,hz,t,dur,vol){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);
  g.gain.setValueAtTime(vol,t);g.gain.linearRampToValueAtTime(vol*.6,t+dur*.4);g.gain.exponentialRampToValueAtTime(.0004,t+dur);o.connect(g).connect(musGain);o.start(t);o.stop(t+dur+.02);}
function musDrum(ch,t){
  if(ch==="k"){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);
    g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g).connect(musGain);o.start(t);o.stop(t+.16);return;}
  if(!noiseBuf){noiseBuf=AC.createBuffer(1,AC.sampleRate*.2,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const n=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),len=ch==="s"?.1:.03;n.buffer=noiseBuf;
  f.type=ch==="s"?"bandpass":"highpass";f.frequency.value=ch==="s"?1800:7000;g.gain.setValueAtTime(ch==="s"?.1:.04,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
  n.connect(f).connect(g).connect(musGain);n.start(t);n.stop(t+len+.01);}
function musStep(S,i,t,dt){
  for(const [arr,type,vol] of [[S.L,"square",.032],[S.B,"triangle",.07]]){const tok=arr[i%arr.length];const hz=noteHz(tok);if(!hz)continue;
    let n=1;while(arr[(i+n)%arr.length]==="-"&&n<8)n++;musVoice(type,hz,t,dt*n*.92,vol);}
  const d=S.drum[i%S.drum.length];if(d&&d!=="-")musDrum(d,t);}
// Chamada a cada 30 ms. `quer` = [nome da música ou null, velocidade] (com o Parafuso a música da fase acelera); `pausado` abaixa o volume.
export function musTick(quer,pausado){if(!AC)return;
  if(!musGain){musGain=AC.createGain();musGain.gain.value=.9;musGain.connect(AC.destination);}
  musGain.gain.setTargetAtTime(muted?0:(pausado?.25:.9),AC.currentTime,.05);
  const [name,rate]=quer;if(name!==mus.name||rate!==mus.rate){mus.name=name;mus.rate=rate;mus.step=0;mus.next=AC.currentTime+.08;}
  if(!name||muted)return;const S=SONGS[name],dt=60/(S.bpm*rate)/2;
  if(mus.next<AC.currentTime-.1)mus.next=AC.currentTime+.02;
  while(mus.next<AC.currentTime+.18){musStep(S,mus.step,mus.next,dt);mus.step++;mus.next+=dt;}}

// Qual música toca (wantMusic do jogo 1): menus, cada fase, o chefão e a vitória. Com o jogo parado (morte, fim da fase, fim de jogo) fica em silêncio.
// estado = G.estado do 3D; jEstado = J.estado das regras; nivelTema = tema do mapa (0 a 2); chefe = fase do chefão; acelera = Parafuso com o chão desmoronando.
export function musicaPara(estado,jEstado,nivelTema,chefe,acelera){
  if(estado==="win")return ["vitoria",1];
  if(["title","select","mode"].includes(estado))return ["menu",1];
  if(["card","play","pause"].includes(estado)){
    if(estado!=="card"&&jEstado!=="jogando")return [null,1];
    return [chefe?"boss":["quintal","parque","cidade"][nivelTema],acelera?1.15:1];}
  return [null,1];}

// Eventos das regras (J.ev) → mesmos efeitos do jogo 1 (SFX e tone dos pontos do jogo onde cada coisa acontece)
const RND=Math.random;
export const SOM_EVENTO={
  pulo:()=>SFX.jump(), osso:()=>SFX.bone(), pisao:()=>SFX.stomp(), bump:()=>SFX.bump(), brota:()=>SFX.sprout(),
  pernil:()=>SFX.power(), super:()=>SFX.power(),
  novoSuper:()=>{SFX.power();seq([523,659,784,1047,784,1047,1319,1568],.07);},
  dano:()=>SFX.hurt(), morte:()=>SFX.die(), vida:()=>SFX.life(), vitoria:()=>SFX.clear(),
  terremoto:()=>{tone(90,40,.35,"sawtooth",.12);tone(160,60,.2,"square",.08);},
  puloTriplo:()=>tone(500,1000,.1), latido:()=>SFX.bark(), fimSuper:()=>tone(660,220,.3,"square",.05),
  nhac:()=>{tone(300,90,.12,"square",.1);tone(120,60,.1,"triangle",.1,.08);},
  quebra:()=>tone(1400,700,.12,"triangle",.08),
  rachadura:()=>tone(110,50,.15,"sawtooth",.06), desmorona:()=>tone(70+RND()*30,40,.12,"sawtooth",.04),
  tique:()=>tone(880,880,.03,"square",.03), pedra:()=>tone(140,60,.08,"square",.05),
  chefePulo:()=>tone(300,600,.15), chefePouso:()=>tone(80,40,.25,"sawtooth",.1), chefeTiro:()=>tone(900,400,.08),
  chefeDano:()=>tone(600,150,.2,"square",.1), chefeFim:()=>seq([523,659,784,1047,1319,1568],.09),
  chefeBoom:()=>tone(200+RND()*300,60,.1,"square",.05)};
export const tocaEvento=ev=>{const f=SOM_EVENTO[ev];if(f)f();};
