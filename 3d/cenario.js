// Cenário em volta do corredor (estilo low-poly colorido) e o focinho/patas do cão em 1ª pessoa.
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
    const predios=[],janelas=[];
    for(let i=0;i<Math.round((x1-x0)/2.2);i++){
      const x=x0+r()*(x1-x0),lado=r()<.5?-1:1,z=lado*(MEIO+6+r()*35),w=2+r()*3,h=5+r()*14,y=alturaEm(x,z);
      predios.push({x,y:y+h/2,z,s:1,sx:w,sy:h,sz:w,cor:["#2a2c50","#33366a","#3a3f7a","#44465a"][Math.floor(r()*4)]});
      for(let j=0;j<h*1.5;j++)if(r()<.45){
        const jy=y+1+r()*(h-2),jx=x+(r()-.5)*(w-.6);
        janelas.push({x:jx,y:jy,z:z-lado*(w/2+.02),s:1,sx:.35,sy:.45,sz:.04,cor:r()<.8?"#f8d878":"#c4e4fc"});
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

// ================= FOCINHO, ORELHAS E PATAS (presos à câmera) =================
export function montaCao(camera,cores={pelo:"#f89838",escuro:"#a85820",claro:"#e8b888"}){
  const pelo=lambert(cores.pelo),escuro=lambert(cores.escuro),claro=lambert(cores.claro);
  const g=new THREE.Group();camera.add(g);

  // focinho: "pão" arredondado saindo de baixo da tela, ponta mais clara e nariz preto brilhante
  const focinho=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),pelo);
  focinho.scale.set(.085,.06,.2);focinho.position.set(0,-.2,-.3);focinho.rotation.x=-.12;g.add(focinho);
  const ponta=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),claro);
  ponta.scale.set(.07,.045,.07);ponta.position.set(0,-.205,-.45);g.add(ponta);
  const nariz=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshPhongMaterial({color:0x111111,shininess:90,specular:0x666666,flatShading:true}));
  nariz.scale.set(.035,.022,.022);nariz.position.set(0,-.165,-.5);g.add(nariz);
  const brilho=new THREE.Mesh(new THREE.SphereGeometry(.006,6,4),new THREE.MeshBasicMaterial({color:0xffffff}));
  brilho.position.set(-.012,-.152,-.515);g.add(brilho);
  for(const s of[-1,1]){ // bochechas
    const b=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),pelo);b.scale.set(.07,.05,.12);b.position.set(s*.07,-.23,-.26);g.add(b);
  }

  // orelhas caídas nos cantos de cima
  const orelhas=[-1,1].map(s=>{
    const piv=new THREE.Group();piv.position.set(s*.34,.27,-.34);g.add(piv);
    const o=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),escuro);o.scale.set(.035,.08,.02);o.position.set(s*.01,-.05,0);o.rotation.z=s*.35;piv.add(o);
    return piv;
  });

  // patas com almofadinhas
  const patas=[-1,1].map(s=>{
    const p=new THREE.Group();
    const pe=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),pelo);pe.scale.set(.05,.035,.075);p.add(pe);
    for(const dx of[-.022,0,.022]){const d=new THREE.Mesh(new THREE.SphereGeometry(.012,6,4),claro);d.position.set(dx,-.012,-.06);p.add(d);}
    p.position.set(s*.17,-.3,-.38);g.add(p);return p;
  });

  let t=0;
  return {
    // andando: 0..1 (velocidade relativa); noAr: true durante o pulo
    anima(dt,andando,noAr){
      t+=dt*(6+andando*8);
      patas.forEach((p,i)=>{
        const fase=t+i*Math.PI;
        p.position.z=-.38+(noAr?-.04:Math.sin(fase)*.06*andando);
        p.position.y=-.3+(noAr?.03:Math.max(0,Math.cos(fase))*.03*andando);
      });
      orelhas.forEach((o,i)=>{o.rotation.z=(i?-1:1)*(noAr?-.35:Math.sin(t*.5+i)*.08*andando);});
      g.position.y=noAr?0:Math.sin(t*2)*.006*andando;
    }
  };
}
