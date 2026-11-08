// Cenário em volta do corredor (estilo low-poly colorido) e o modelo do Caramelo em 3ª pessoa.
import * as THREE from "three";

// Ruído simples e determinístico (mesma fase = mesmo cenário)
function rng(seed){return()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};}
const ruido=(x,z)=>Math.sin(x*.11)*Math.cos(z*.13)*1.2+Math.sin(x*.037+z*.05)*2.2+Math.sin(z*.21+x*.07)*.5;

const TEMAS=[
  { // Quintal — dia
    ceu:"#78b8f8",horizonte:"#c4e4fc",grama:["#48a838","#5cbc48","#3c9030"],terra:"#a85820",
    copa:["#2e8b3a","#48a838","#6cc04a"],tronco:"#7a4a22",cerca:"#e8b888",flores:["#f8f8f0","#f8d878","#d83838","#c86890"],
    montanha:["#5a8fd0","#6aa0dc"],sol:"#fff3b0",nuvens:true,estrelas:false,predios:false},
  { // Parque — entardecer
    ceu:"#f8a868",horizonte:"#ffd9a0",grama:["#3c9030","#4fa83a","#2f7a28"],terra:"#7a4a22",
    copa:["#d8782a","#c8582a","#e8a838","#3c9030"],tronco:"#5a3418",cerca:"#a85820",flores:["#f8d878","#c86890","#f8f8f0"],
    montanha:["#a8587a","#c86890"],sol:"#ffb070",nuvens:true,estrelas:false,predios:false},
  { // Cidade — noite
    ceu:"#1a1c3a",horizonte:"#3a3f7a",grama:["#44465a","#3a3c50","#50526a"],terra:"#2a2c40",
    copa:["#1f5a30","#2a6a38"],tronco:"#3a2a1a",cerca:"#7c7c8c",flores:[],
    montanha:["#2a2c50","#33366a"],sol:"#f8f8f0",nuvens:false,estrelas:true,predios:true},
  { // Arena do MECA-BIGODE — fábrica sob céu vermelho
    ceu:"#2a0a18",horizonte:"#7a1c2c",grama:["#3a2c3a","#44343f","#2e222e"],terra:"#1a1020",
    copa:["#3a2c3a","#50384a"],tronco:"#2a2030",cerca:"#d83838",flores:[],
    montanha:["#4a1428","#5a1c34"],sol:"#d83838",nuvens:false,estrelas:true,predios:true,janelas:["#d83838","#f89838"]},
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

  // ---- céu em degradê (esfera invertida) ----
  const ceuGeo=new THREE.SphereGeometry(150,16,12),ceuCores=[],cTop=new THREE.Color(T.ceu),cHor=new THREE.Color(T.horizonte),tmp=new THREE.Color();
  const pos=ceuGeo.attributes.position;
  for(let i=0;i<pos.count;i++){const h=Math.max(0,pos.getY(i)/150);tmp.copy(cHor).lerp(cTop,Math.pow(h,.6));ceuCores.push(tmp.r,tmp.g,tmp.b);}
  ceuGeo.setAttribute("color",new THREE.Float32BufferAttribute(ceuCores,3));
  const ceu=new THREE.Mesh(ceuGeo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));
  ceu.renderOrder=-1;scene.add(ceu);
  scene.background=new THREE.Color(T.horizonte);
  scene.fog=new THREE.Fog(T.horizonte,25,110);

  // ---- terreno ondulado dos dois lados (mais alto quanto mais longe do corredor) ----
  for(const lado of[-1,1]){
    const larg=70,geo=new THREE.PlaneGeometry(x1-x0,larg,Math.round((x1-x0)/2),28);
    geo.rotateX(-Math.PI/2);
    const p=geo.attributes.position,cores=[];
    for(let i=0;i<p.count;i++){
      const lx=p.getX(i)+(x0+x1)/2,dz=p.getZ(i)+larg/2; // 0 = beira do corredor
      const z=lado*(MEIO+.9+dz);
      const sobe=Math.min(1,dz/12);
      const h=base-.02+(ruido(lx,z)+1.5)*sobe*1.4+Math.pow(Math.max(0,dz-25)/45,2)*14;
      p.setXYZ(i,lx,h,z);
      tmp.set(T.grama[Math.floor(Math.abs(ruido(lx*2.7,z*3.1))*7)%T.grama.length]);cores.push(tmp.r,tmp.g,tmp.b);
    }
    geo.setAttribute("color",new THREE.Float32BufferAttribute(cores,3));
    geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true})));
  }
  const alturaEm=(x,z)=>{const dz=Math.abs(z)-MEIO-.9;const sobe=Math.min(1,Math.max(0,dz)/12);return base+(ruido(x,z)+1.5)*sobe*1.4+Math.pow(Math.max(0,dz-25)/45,2)*14;};

  // ---- fundo dos buracos: terra escura lá embaixo ----
  const fundo=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,.5,MEIO*2+2),lambert(T.terra));
  fundo.position.set((x0+x1)/2,base-6,0);scene.add(fundo);

  // ---- cerca/mureta nas bordas do corredor, só onde há chão ----
  const postes=[],tabuas=[];
  for(let x=0;x<F.cols;x++){
    const topo=topoColuna(F,x);if(topo===null)continue;
    for(const lado of[-1,1]){
      if(x%2===0)postes.push({x:x+.5,y:topo+.3,z:lado*MEIO,s:1,sx:.14,sy:.6,sz:.14});
      tabuas.push({x:x+.5,y:topo+.42,z:lado*MEIO,s:1,sx:1.02,sy:.1,sz:.06});
    }
  }
  const box=new THREE.BoxGeometry(1,1,1);
  instancias(scene,box,lambert(T.cerca),postes);
  instancias(scene,box,lambert(T.cerca),tabuas);

  // ---- árvores low-poly (tronco + copa em icosaedro), pedras e flores ----
  const troncos=[],copas=[],pedras=[],flores=[];
  for(let i=0;i<Math.round((x1-x0)*1.1);i++){
    const x=x0+r()*(x1-x0),lado=r()<.5?-1:1,z=lado*(MEIO+3+Math.pow(r(),1.6)*45),y=alturaEm(x,z),s=.9+r()*1.4;
    if(T.predios&&r()<.6)continue;
    troncos.push({x,y:y+s*.7,z,s:1,sx:.35*s,sy:1.4*s,sz:.35*s});
    copas.push({x,y:y+s*1.9,z,s:s*1.15,sy:s*1.25,ry:r()*6,cor:T.copa[Math.floor(r()*T.copa.length)]});
  }
  for(let i=0;i<Math.round((x1-x0)*.6);i++){
    const x=x0+r()*(x1-x0),lado=r()<.5?-1:1,z=lado*(MEIO+1.5+r()*30),s=.3+r()*.8;
    pedras.push({x,y:alturaEm(x,z)+s*.2,z,s,sy:s*.6,ry:r()*6,cor:r()<.5?"#7c7c8c":"#9a9aa8"});
  }
  if(T.flores.length)for(let i=0;i<Math.round((x1-x0)*3);i++){
    const x=x0+r()*(x1-x0),lado=r()<.5?-1:1,z=lado*(MEIO+1.1+Math.pow(r(),2)*14);
    flores.push({x,y:alturaEm(x,z)+.12,z,s:.14+r()*.08,ry:r()*6,cor:T.flores[Math.floor(r()*T.flores.length)]});
  }
  instancias(scene,box,lambert(T.tronco),troncos);
  instancias(scene,new THREE.IcosahedronGeometry(1,0),lambert(0xffffff),copas,true);
  instancias(scene,new THREE.DodecahedronGeometry(1,0),lambert(0xffffff),pedras,true);
  instancias(scene,new THREE.OctahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:0xffffff}),flores,true);

  // ---- prédios com janelas acesas (cidade) ----
  if(T.predios){
    const predios=[],janelas=[],JAN=T.janelas||["#f8d878","#c4e4fc"];
    for(let i=0;i<Math.round((x1-x0)/2.2);i++){
      const x=x0+r()*(x1-x0),lado=r()<.5?-1:1,z=lado*(MEIO+6+r()*35),w=2+r()*3,h=5+r()*14,y=alturaEm(x,z);
      predios.push({x,y:y+h/2,z,s:1,sx:w,sy:h,sz:w,cor:["#2a2c50","#33366a","#3a3f7a","#44465a"][Math.floor(r()*4)]});
      for(let j=0;j<h*1.5;j++)if(r()<.45){
        const jy=y+1+r()*(h-2),jx=x+(r()-.5)*(w-.6);
        janelas.push({x:jx,y:jy,z:z-lado*(w/2+.02),s:1,sx:.35,sy:.45,sz:.04,cor:r()<.8?JAN[0]:JAN[1]});
      }
    }
    instancias(scene,box,lambert(0xffffff),predios,true);
    instancias(scene,box,new THREE.MeshBasicMaterial({color:0xffffff}),janelas,true);
  }

  // ---- montanhas ao longe ----
  const mont=[];
  for(let x=x0;x<x1;x+=14+r()*10)for(const lado of[-1,1]){
    const s=14+r()*16;mont.push({x,y:base+s*.35,z:lado*(85+r()*25),s,sy:s*(.7+r()*.5),ry:r()*6,cor:T.montanha[Math.floor(r()*T.montanha.length)]});
  }
  instancias(scene,new THREE.ConeGeometry(1,1.6,5),new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true,fog:false}),mont,true);

  // ---- sol/lua ----
  const astro=new THREE.Mesh(new THREE.IcosahedronGeometry(7,1),new THREE.MeshBasicMaterial({color:T.sol,fog:false}));
  astro.position.set(F.cols*.5,base+55,-110);scene.add(astro);

  // ---- nuvens fofas (grupos de icosaedros) ----
  const nuv=[];
  if(T.nuvens)for(let i=0;i<Math.round((x1-x0)/9);i++){
    const cx=x0+r()*(x1-x0),cy=base+14+r()*14,cz=(r()<.5?-1:1)*(10+r()*50);
    for(let k=0;k<4;k++){const s=1.5+r()*2;nuv.push({x:cx+(k-1.5)*s*.9,y:cy+r()*.8,z:cz+(r()-.5)*2,s,sy:s*.7,ry:r()*6});}
  }
  instancias(scene,new THREE.IcosahedronGeometry(1,0),new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true,emissive:0x8899aa,fog:false}),nuv);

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
  return {segue(x){ceu.position.x=x;astro.position.x=astroX0+x-meio;if(estrelas)estrelas.position.x=x-meio;}};
}

// ================= CARAMELO (modelo low-poly visível, 3ª pessoa) =================
// Olha para +x, pés em y=0; cabe na caixa de colisão do jogo 1 (12x14 px ≈ .75 x .875 tile).
export function montaCaramelo(scene,cores={pelo:"#f89838",escuro:"#a85820",claro:"#e8b888"}){
  const pelo=lambert(cores.pelo),escuro=lambert(cores.escuro),claro=lambert(cores.claro),preto=lambert("#0b0b1a");
  const caixa=(w,h,d,m,x=0,y=0,z=0,pai)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);pai.add(b);return b;};

  const raiz=new THREE.Group();scene.add(raiz);   // posição e rumo
  const corpo=new THREE.Group();corpo.position.y=.42;raiz.add(corpo); // inclina no pulo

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
    atualiza(p,pose,rumo,chaoY){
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
