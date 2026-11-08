// Cenário em volta do corredor (estilo low-poly colorido) e o modelo do Caramelo em 3ª pessoa.
import * as THREE from "three";

// Ruído simples e determinístico (mesma fase = mesmo cenário)
function rng(seed){return()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};}
const ruido=(x,z)=>Math.sin(x*.11)*Math.cos(z*.13)*1.2+Math.sin(x*.037+z*.05)*2.2+Math.sin(z*.21+x*.07)*.5;

const TEMAS=[
  { // Quintal — dia
    ceu:"#6aaef4",horizonte:"#d4ecfc",grama:["#48a838","#5cbc48","#3c9030"],terra:"#a85820",
    copa:["#2e8b3a","#48a838","#6cc04a"],pinho:["#25783a","#2e8b3a"],tronco:"#7a4a22",cerca:"#e8b888",flores:["#f8f8f0","#f8d878","#d83838","#c86890","#9a78e0"],
    arbusto:["#3c9030","#2e8b3a","#58b044"],agua:"#4aa8e8",nevoa:[32,125],
    montanha:["#5a8fd0","#6aa0dc"],sol:"#fff3b0",nuvens:true,estrelas:false,predios:false},
  { // Parque — entardecer
    ceu:"#f09060",horizonte:"#ffd9a0",grama:["#3c9030","#4fa83a","#2f7a28"],terra:"#7a4a22",
    copa:["#d8782a","#c8582a","#e8a838","#3c9030"],pinho:["#2f6a28","#3c8030"],tronco:"#5a3418",cerca:"#a85820",flores:["#f8d878","#c86890","#f8f8f0","#f89838"],
    arbusto:["#3c8030","#b8602a","#d8902a"],agua:"#8aa4dc",nevoa:[30,120],
    montanha:["#a8587a","#c86890"],sol:"#ffb070",nuvens:true,estrelas:false,predios:false},
  { // Cidade — noite
    ceu:"#1a1c3a",horizonte:"#3a3f7a",grama:["#44465a","#3a3c50","#50526a"],terra:"#2a2c40",
    copa:["#1f5a30","#2a6a38"],pinho:["#1a4a2c","#1f5a30"],tronco:"#3a2a1a",cerca:"#8c8c9c",flores:[],
    arbusto:["#1f5a30","#2a6a38"],agua:"#2a3a8a",nevoa:[28,115],
    montanha:["#2a2c50","#33366a"],sol:"#f8f8f0",nuvens:false,estrelas:true,predios:true},
  { // Arena do MECA-BIGODE — fábrica sob céu vermelho
    ceu:"#6a2038",horizonte:"#d8605c",grama:["#5a4658","#665064","#4c3a4c"],terra:"#2a1a30",
    copa:["#5a4658","#70546a"],pinho:["#5a4658"],tronco:"#3a2a40",cerca:"#f04848",flores:[],
    arbusto:["#5a4658"],agua:null,nevoa:[45,150],
    montanha:["#7a2c48","#8a3454"],sol:"#f05050",nuvens:false,estrelas:true,predios:true,janelas:["#f04848","#f8a838"]},
];

// Altura do chão "padrão" da fase (topo do chão nas colunas sem buraco) em coordenadas de mundo
function alturaBase(F){
  let min=Infinity;
  for(let x=0;x<F.cols;x++){
    if(F.tile(x,F.rows-1)!=="#")continue;
    let y=F.rows-1;while(y>0&&F.tile(x,y-1)==="#")y--;
    min=Math.min(min,F.rows-y);
  }
  return isFinite(min)?min:1;
}
// topo do chão de uma coluna (null = buraco)
function topoColuna(F,x){
  if(F.tile(x,F.rows-1)!=="#")return null;
  let y=F.rows-1;while(y>0&&F.tile(x,y-1)==="#")y--;return F.rows-y;
}

const lambert=(cor,extra={})=>new THREE.MeshLambertMaterial({color:cor,flatShading:true,...extra});

function instancias(scene,geo,mat,lista,cores){
  if(!lista.length)return;
  const im=new THREE.InstancedMesh(geo,mat,lista.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();
  lista.forEach((it,i)=>{
    q.setFromEuler(new THREE.Euler(0,it.ry||0,it.rz||0));
    m.compose(new THREE.Vector3(it.x,it.y,it.z),q,new THREE.Vector3(it.sx??it.s,it.sy??it.s,it.sz??it.s));
    im.setMatrixAt(i,m);
    if(cores)im.setColorAt(i,c.set(it.cor));
  });
  scene.add(im);
}

export function montaCenario(scene,F){
  const T=TEMAS[F.theme]||TEMAS[0],r=rng(1234+F.cols*7+F.theme);
  const base=alturaBase(F),x0=-40,x1=F.cols+40,MEIO=1.6; // corredor ocupa z de -1.5 a 1.5
  const ESP=1.5,LARGT=70,NX=Math.round((x1-x0)/2),NZ=28,sx=(x1-x0)/NX,sz=LARGT/NZ; // terreno: começa na borda do corredor
  const sorteia=l=>l[Math.floor(r()*l.length)],mistura=(a,b,k)=>"#"+new THREE.Color(a).lerp(new THREE.Color(b),k).getHexString();

  // ---- céu em degradê (esfera invertida) ----
  const ceuGeo=new THREE.SphereGeometry(150,16,12),ceuCores=[],cTop=new THREE.Color(T.ceu),cHor=new THREE.Color(T.horizonte),tmp=new THREE.Color();
  const pos=ceuGeo.attributes.position;
  for(let i=0;i<pos.count;i++){const h=Math.max(0,pos.getY(i)/150);tmp.copy(cHor).lerp(cTop,Math.pow(h,.6));ceuCores.push(tmp.r,tmp.g,tmp.b);}
  ceuGeo.setAttribute("color",new THREE.Float32BufferAttribute(ceuCores,3));
  const ceu=new THREE.Mesh(ceuGeo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));
  ceu.renderOrder=-1;scene.add(ceu);
  scene.background=new THREE.Color(T.horizonte);
  scene.fog=new THREE.Fog(T.horizonte,T.nevoa[0],T.nevoa[1]); // névoa na cor do horizonte: dá profundidade às camadas

  // ---- rio (lado de lá do corredor, serpenteando): centro e largura em z ----
  const RIO_W=1.9,rioC=x=>7.5+2.2*Math.sin(x*.07)+1.2*Math.sin(x*.19),NIVEL=base-.45,FUNDO=base-1.2;
  const noRio=(x,z,m=.9)=>!!T.agua&&z<0&&Math.abs(-z-ESP-rioC(x))<RIO_W+m;
  const hTerr=(x,lado,dz)=>{
    const z=lado*(ESP+dz),sobe=Math.min(1,Math.max(0,dz-1)/12);
    let h=base-.02+Math.max(0,ruido(x,z)+1.5)*sobe*1.4+Math.pow(Math.max(0,dz-25)/45,2)*14;
    if(T.agua&&lado<0){const f=Math.max(0,Math.min(1,(RIO_W+2.2-Math.abs(dz-rioC(x)))/2.2)),k=f*f*(3-2*f);h+=(FUNDO-h)*k;}
    return h;
  };

  // ---- terreno ondulado dos dois lados (mais alto quanto mais longe do corredor); guarda as alturas para apoiar objetos ----
  const malha=[new Float32Array((NX+1)*(NZ+1)),new Float32Array((NX+1)*(NZ+1))];
  for(const lado of[-1,1]){
    const geo=new THREE.PlaneGeometry(x1-x0,LARGT,NX,NZ),H=malha[lado<0?0:1];
    geo.rotateX(-Math.PI/2);
    if(lado<0){const ix=geo.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+2];ix[i+2]=t;}} // espelhado em z: inverte a face
    const p=geo.attributes.position,cores=[];
    for(let i=0;i<p.count;i++){
      const lx=x0+(i%(NX+1))*sx,dz=Math.floor(i/(NX+1))*sz,h=hTerr(lx,lado,dz);
      H[i]=h;p.setXYZ(i,lx,h,lado*(ESP+dz));
      const rio=T.agua&&lado<0&&Math.abs(dz-rioC(lx))<RIO_W+.5;
      tmp.set(rio?T.terra:T.grama[Math.floor(Math.abs(ruido(lx*2.7,lado*dz*3.1))*7)%T.grama.length]);cores.push(tmp.r,tmp.g,tmp.b);
    }
    geo.setAttribute("color",new THREE.Float32BufferAttribute(cores,3));
    geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true})));
  }
  // altura do terreno em (x,z) por interpolação da própria malha (objetos ficam no chão, sem flutuar)
  const alturaEm=(x,z)=>{
    const H=malha[z<0?0:1],dz=Math.abs(z)-ESP;if(dz<=0)return base-.02;
    const fx=Math.max(0,Math.min(NX-.001,(x-x0)/sx)),fz=Math.max(0,Math.min(NZ-.001,dz/sz)),ix=Math.floor(fx),iz=Math.floor(fz),ax=fx-ix,az=fz-iz,w=NX+1;
    return (H[iz*w+ix]*(1-ax)+H[iz*w+ix+1]*ax)*(1-az)+(H[(iz+1)*w+ix]*(1-ax)+H[(iz+1)*w+ix+1]*ax)*az;
  };

  // ---- água do rio com brilho (faixa que acompanha a curva + reflexos que piscam) ----
  let brilhos=null;
  if(T.agua){
    const P=[],I=[];
    for(let i=0;i<=NX;i++){const x=x0+i*sx,c=rioC(x);P.push(x,NIVEL,-(ESP+c-RIO_W-.3),x,NIVEL,-(ESP+c+RIO_W+.3));if(i<NX){const k=i*2;I.push(k,k+2,k+1,k+1,k+2,k+3);}}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
    scene.add(new THREE.Mesh(g,new THREE.MeshPhongMaterial({color:T.agua,shininess:90,specular:0xffffff,flatShading:true,transparent:true,opacity:.93})));
    const bl=[];
    for(let i=0;i<Math.round((x1-x0)*.7);i++){const x=x0+r()*(x1-x0);bl.push({x,y:NIVEL+.03,z:-(ESP+rioC(x)+(r()-.5)*RIO_W*1.6),s:1,sx:.35+r()*.6,sy:.02,sz:.06,ry:(r()-.5)*.6});}
    brilhos=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6});
    instancias(scene,new THREE.BoxGeometry(1,1,1),brilhos,bl);
  }

  // ---- fundo dos buracos: terra escura lá embaixo ----
  const fundo=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,.5,40),lambert(T.terra));
  fundo.position.set((x0+x1)/2,base-6,0);scene.add(fundo);

  // ---- cerca/mureta nas bordas do corredor, só onde há chão: postes com tampa e duas travessas ----
  const postes=[],tampas=[],tabuas=[],claro=mistura(T.cerca,"#ffffff",.35),escuro=mistura(T.cerca,"#000000",.2);
  for(let x=0;x<F.cols;x++){
    const topo=topoColuna(F,x);if(topo===null)continue;
    for(const lado of[-1,1]){
      if(x%2===0){postes.push({x:x+.5,y:topo+.32,z:lado*MEIO,s:1,sx:.14,sy:.64,sz:.14,cor:T.cerca});tampas.push({x:x+.5,y:topo+.67,z:lado*MEIO,s:1,sx:.2,sy:.07,sz:.2,cor:claro});}
      tabuas.push({x:x+.5,y:topo+.5,z:lado*MEIO,s:1,sx:1.02,sy:.09,sz:.05,cor:claro},{x:x+.5,y:topo+.25,z:lado*MEIO,s:1,sx:1.02,sy:.09,sz:.05,cor:escuro});
    }
  }
  const box=new THREE.BoxGeometry(1,1,1),ico=new THREE.IcosahedronGeometry(1,0),corpoBranco=lambert(0xffffff);
  instancias(scene,box,corpoBranco,postes,true);instancias(scene,box,corpoBranco,tampas,true);instancias(scene,box,corpoBranco,tabuas,true);

  // ---- árvores de 3 tipos (redonda, pinheiro, alta), arbustos, pedras e flores; do lado da câmera (z>0) nada alto perto dela ----
  const troncos=[],copas=[],cones=[],altas=[],arbustos=[],pedras=[],hastes=[],petalas=[];
  for(let i=0;i<Math.round((x1-x0)*1.1);i++){
    const lado=r()<.5?-1:1,x=x0+r()*(x1-x0),za=(lado>0?9:3.4)+Math.pow(r(),1.4)*(lado>0?44:48),z=lado*za,s=.9+r()*1.4,tipo=r();
    if(T.predios&&r()<.6||noRio(x,z,1.2))continue;
    const y=alturaEm(x,z);
    if(tipo<.5){troncos.push({x,y:y+s*.7,z,s:1,sx:.35*s,sy:1.4*s,sz:.35*s});copas.push({x,y:y+s*1.9,z,s:s*1.15,sy:s*1.25,ry:r()*6,cor:sorteia(T.copa)});}
    else if(tipo<.8){const c=sorteia(T.pinho);troncos.push({x,y:y+s*.4,z,s:1,sx:.3*s,sy:.8*s,sz:.3*s});
      for(let k=0;k<3;k++)cones.push({x,y:y+s*(1.1+k*.75),z,s:s*(1.15-k*.3),sy:s*1.05,ry:r()*6,cor:c});}
    else{troncos.push({x,y:y+s*.8,z,s:1,sx:.3*s,sy:1.6*s,sz:.3*s});altas.push({x,y:y+s*2.6,z,sx:s*.75,sy:s*2,sz:s*.75,ry:r()*6,cor:sorteia(T.copa)});}
  }
  for(let i=0;i<Math.round((x1-x0)*.9);i++){
    const lado=r()<.5?-1:1,x=x0+r()*(x1-x0),z=lado*((lado>0?6:2.4)+Math.pow(r(),1.5)*18),s=.35+r()*.5;
    if(noRio(x,z,.5))continue;
    const cor=sorteia(T.arbusto),y=alturaEm(x,z);
    arbustos.push({x,y:y+s*.35,z,s,sy:s*.75,ry:r()*6,cor},{x:x+s*.7,y:y+s*.25,z:z+(r()-.5)*s,s:s*.65,sy:s*.5,ry:r()*6,cor});
  }
  for(let i=0;i<Math.round((x1-x0)*.3);i++){
    const lado=r()<.5?-1:1,x=x0+r()*(x1-x0),z=lado*((lado>0?6.5:2.4)+r()*28);
    if(noRio(x,z,.5))continue;
    for(let k=0,n=1+Math.floor(r()*3);k<n;k++){const px=x+(r()-.5)*1.4,pz=z+(r()-.5)*1.4,s=.2+r()*.5;
      pedras.push({x:px,y:alturaEm(px,pz)+s*.25,z:pz,s,sy:s*.6,ry:r()*6,cor:r()<.5?"#7c7c8c":"#9a9aa8"});}
  }
  if(T.flores.length)for(let i=0;i<Math.round((x1-x0)*.5);i++){ // buquês: caule fino no chão e miolo da flor em cima
    const lado=r()<.5?-1:1,cx=x0+r()*(x1-x0),cz=lado*(2.3+Math.pow(r(),1.6)*12),cor=sorteia(T.flores);
    for(let k=0,n=4+Math.floor(r()*5);k<n;k++){
      const x=cx+(r()-.5)*1.6,z=cz+(r()-.5)*1.6;if(noRio(x,z,.4))continue;
      const y=alturaEm(x,z),h=.2+r()*.16;
      hastes.push({x,y:y+h/2,z,s:1,sx:.035,sy:h,sz:.035,cor:"#3c8a30"});
      petalas.push({x,y:y+h+.02,z,s:1,sx:.15,sy:.09,sz:.15,ry:r()*6,cor:r()<.8?cor:"#f8d878"});
    }
  }
  instancias(scene,box,lambert(T.tronco),troncos);
  instancias(scene,ico,lambert(0xffffff),copas,true);
  instancias(scene,new THREE.ConeGeometry(1,1.6,7),lambert(0xffffff),cones,true);
  instancias(scene,ico,lambert(0xffffff),altas,true);
  instancias(scene,ico,lambert(0xffffff),arbustos,true);
  instancias(scene,new THREE.DodecahedronGeometry(1,0),lambert(0xffffff),pedras,true);
  instancias(scene,box,new THREE.MeshBasicMaterial({color:0xffffff}),hastes,true);
  instancias(scene,new THREE.OctahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:0xffffff}),petalas,true);

  // ---- prédios com janelas acesas (cidade/arena) e postes de luz ----
  if(T.predios){
    const predios=[],janelas=[],JAN=T.janelas||["#f8d878","#c4e4fc"];
    for(let i=0;i<Math.round((x1-x0)/2.2);i++){
      const x=x0+r()*(x1-x0),lado=r()<.5?-1:1,z=lado*(MEIO+(lado>0?11:5)+r()*35),w=2+r()*3,h=5+r()*14,y=alturaEm(x,z);
      if(noRio(x,z,w))continue;
      predios.push({x,y:y+h/2,z,s:1,sx:w,sy:h,sz:w,cor:["#2a2c50","#33366a","#3a3f7a","#44465a"][Math.floor(r()*4)]});
      for(let j=0;j<h*1.5;j++)if(r()<.45){
        const jy=y+1+r()*(h-2),jx=x+(r()-.5)*(w-.6);
        janelas.push({x:jx,y:jy,z:z-lado*(w/2+.02),s:1,sx:.35,sy:.45,sz:.04,cor:r()<.8?JAN[0]:JAN[1]});
      }
    }
    instancias(scene,box,lambert(0xffffff),predios,true);
    instancias(scene,box,new THREE.MeshBasicMaterial({color:0xffffff}),janelas,true);
    if(!T.janelas){const hastesL=[],lampadas=[];
      for(let x=3;x<F.cols;x+=9){const topo=topoColuna(F,x);if(topo===null)continue;
        hastesL.push({x:x+.5,y:topo+1.1,z:-(MEIO+.35),s:1,sx:.08,sy:2.2,sz:.08});lampadas.push({x:x+.5,y:topo+2.3,z:-(MEIO+.35),s:.2});}
      instancias(scene,box,lambert("#44465a"),hastesL);
      instancias(scene,ico,new THREE.MeshBasicMaterial({color:"#ffe8a0"}),lampadas);
    }
  }

  // ---- morros em duas camadas (mais longe = mais azulado pela névoa) e montanhas ao longe ----
  const morros=[];
  for(const [z0,dz,k,tam] of[[26,18,.12,9],[52,16,.35,14]])
    for(let x=x0;x<x1;x+=11+r()*8)for(const lado of[-1,1]){
      const s=tam*(.7+r()*.7),z=lado*(z0+r()*dz);
      morros.push({x,y:alturaEm(x,z)-s*.12,z,s,sy:s*(.35+r()*.2),ry:r()*6,cor:mistura(sorteia(T.grama),T.horizonte,k)});
    }
  instancias(scene,new THREE.IcosahedronGeometry(1,1),lambert(0xffffff),morros,true);
  const mont=[];
  for(let x=x0;x<x1;x+=14+r()*10)for(const lado of[-1,1]){
    const s=14+r()*16;mont.push({x,y:base+s*.35,z:lado*(85+r()*25),s,sy:s*(.7+r()*.5),ry:r()*6,cor:sorteia(T.montanha)});
  }
  instancias(scene,new THREE.ConeGeometry(1,1.6,5),new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true,fog:false}),mont,true);

  // ---- sol/lua ----
  const astro=new THREE.Mesh(new THREE.IcosahedronGeometry(7,1),new THREE.MeshBasicMaterial({color:T.sol,fog:false}));
  astro.position.set(F.cols*.5,base+55,-110);scene.add(astro);

  // ---- nuvens volumosas (6 bolhas de tamanhos diferentes, fundo achatado) ----
  const nuv=[];
  if(T.nuvens)for(let i=0;i<Math.round((x1-x0)/10);i++){
    const cx=x0+r()*(x1-x0),cy=base+15+r()*14,cz=(r()<.5?-1:1)*(12+r()*55),s0=2+r()*1.8;
    for(let k=0;k<6;k++){const s=s0*(.5+.5*Math.sin(Math.PI*(k+.5)/6));nuv.push({x:cx+(k-2.5)*s0*.8,y:cy+s*.25+(k%2)*.5,z:cz+(r()-.5)*2,s,sy:s*.62,ry:r()*6});}
  }
  instancias(scene,new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true,emissive:0x8899aa,fog:false}),nuv);

  // ---- estrelas (noite) ----
  let estrelas=null;
  if(T.estrelas){
    const n=400,pts=new Float32Array(n*3);
    for(let i=0;i<n;i++){const a=r()*Math.PI*2,b=.15+r()*1.3;pts.set([Math.cos(a)*Math.cos(b)*140+F.cols/2,Math.sin(b)*140,Math.sin(a)*Math.cos(b)*140],i*3);}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pts,3));
    estrelas=new THREE.Points(g,new THREE.PointsMaterial({color:0xf8f8f0,size:1.4,sizeAttenuation:false,fog:false}));scene.add(estrelas);
  }

  // céu, sol/lua e estrelas acompanham o jogador em x (senão saem do alcance da câmera em fases longas)
  const astroX0=astro.position.x,meio=F.cols/2;
  return {
    segue(x){ceu.position.x=x;astro.position.x=astroX0+x-meio;if(estrelas)estrelas.position.x=x-meio;},
    anima(t){if(brilhos)brilhos.opacity=.45+.3*Math.sin(t*3);} // reflexos da água piscando
  };
}

// ================= CARAMELO (modelo low-poly visível, 3ª pessoa) =================
// Olha para +x, pés em y=0; cabe na caixa de colisão do jogo 1 (12x14 px ≈ .75 x .875 tile).
export function montaCaramelo(scene,cores={pelo:"#f89838",escuro:"#a85820",claro:"#e8b888"}){
  const pelo=lambert(cores.pelo),escuro=lambert(cores.escuro),claro=lambert(cores.claro),preto=lambert("#0b0b1a");
  const caixa=(w,h,d,m,x=0,y=0,z=0,pai)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);pai.add(b);return b;};

  const raiz=new THREE.Group();scene.add(raiz);   // posição e rumo
  const elast=new THREE.Group();raiz.add(elast);   // squash/stretch do pulo e do pouso (pivô nos pés)
  const corpo=new THREE.Group();corpo.position.y=.42;elast.add(corpo); // inclina no pulo

  caixa(.62,.32,.34,pelo,0,0,0,corpo);
  caixa(.42,.06,.28,claro,.04,-.16,0,corpo);      // barriga
  caixa(.22,.04,.3,escuro,-.12,.17,0,corpo);      // mancha no lombo

  const cabeca=new THREE.Group();cabeca.position.set(.36,.24,0);corpo.add(cabeca);
  caixa(.3,.28,.3,pelo,0,0,0,cabeca);
  caixa(.16,.13,.18,claro,.2,-.06,0,cabeca);      // focinho
  caixa(.05,.05,.08,preto,.29,-.01,0,cabeca);     // nariz
  for(const z of[-.08,.08])caixa(.02,.05,.05,preto,.151,.05,z,cabeca); // olhos
  for(const s of[-1,1]){const o=caixa(.08,.17,.07,escuro,-.04,.06,s*.17,cabeca);o.rotation.x=s*.5;} // orelhas caídas

  // pernas: pivô no quadril; ordem [frente esq, frente dir, trás esq, trás dir] (a mesma de poseCao)
  const pernas=[[.2,-.1],[.2,.1],[-.2,-.1],[-.2,.1]].map(([x,z])=>{
    const piv=new THREE.Group();piv.position.set(x,-.12,z);corpo.add(piv);
    caixa(.1,.28,.1,pelo,0,-.14,0,piv);
    caixa(.12,.05,.13,claro,.02,-.28,0,piv);
    return piv;
  });

  const rabo=new THREE.Group();rabo.position.set(-.3,.1,0);corpo.add(rabo);
  const r=caixa(.07,.26,.07,pelo,0,.12,0,rabo);r.rotation.z=.5;
  caixa(.07,.07,.07,claro,-.06,.24,0,rabo);       // pontinha clara

  // sombra redonda no chão (ajuda a mirar o pisão)
  const sombra=new THREE.Mesh(new THREE.CircleGeometry(.4,16),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,depthWrite:false}));
  sombra.rotation.x=-Math.PI/2;scene.add(sombra);

  return {
    raiz,
    remove(){scene.remove(raiz);scene.remove(sombra);}, // troca de cão (escolha no menu)
    // p = posicao3D; pose = poseCao(...); rumo = rotação em y; chaoY = topo do chão abaixo (ou null)
    // esq = {sx, sy}: escala do squash/stretch (largura e altura)
    atualiza(p,pose,rumo,chaoY,esq){
      if(esq)elast.scale.set(esq.sx,esq.sy,esq.sx);
      raiz.position.set(p.x,p.y,0);raiz.rotation.y=rumo;
      corpo.rotation.z=pose.inclina;
      pernas.forEach((pv,i)=>{pv.rotation.z=pose.pernas[i];});
      rabo.rotation.x=pose.rabo;
      sombra.visible=chaoY!==null&&p.y>=chaoY-.05;
      if(sombra.visible){const h=p.y-chaoY,k=Math.max(.35,1-h*.15);
        sombra.position.set(p.x,chaoY+.01,0);sombra.scale.setScalar(k);sombra.material.opacity=.35*k;}
    }
  };
}
