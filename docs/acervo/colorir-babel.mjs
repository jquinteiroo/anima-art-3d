import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dequantize,meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(process.argv[2]);await doc.transform(dequantize());
const point=[0,0,0],world=[0,0,0];
const transform=(p,m)=>{for(let k=0;k<3;k++)world[k]=p[0]*m[k]+p[1]*m[4+k]+p[2]*m[8+k]+m[12+k];return world;};
const records=[];let minY=Infinity,maxY=-Infinity,minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
for(const node of doc.getRoot().listNodes())if(node.getMesh())for(const primitive of node.getMesh().listPrimitives()){
 const position=primitive.getAttribute('POSITION'),matrix=node.getWorldMatrix();records.push({primitive,position,matrix});
 for(let i=0;i<position.getCount();i++){position.getElement(i,point);const [x,y,z]=transform(point,matrix);minY=Math.min(minY,y);maxY=Math.max(maxY,y);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
}
const rgb=hex=>hex.match(/../g).map(c=>{const v=parseInt(c,16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
const lower=rgb('a87546'),middle=rgb('c58b52'),upper=rgb('ac6542'),earth=rgb('77794d');
const blend=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
const height=maxY-minY,cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
for(const {primitive,position,matrix} of records){
 const values=new Uint8Array(position.getCount()*3);
 for(let i=0;i<position.getCount();i++){
  position.getElement(i,point);const [x,y,z]=transform(point,matrix);const h=(y-minY)/height;
  const ring=Math.floor(h*65),sector=Math.floor(Math.atan2(z-cz,x-cx)*45);
  const noise=Math.sin(ring*127.1+sector*311.7)*43758.5453;const variation=.85+(noise-Math.floor(noise))*.24;
  const color=h<.012?earth:h<.55?blend(lower,middle,h/.55):blend(middle,upper,(h-.55)/.45);
  for(let k=0;k<3;k++)values[i*3+k]=Math.round(Math.min(1,color[k]*variation)*255);
 }
 primitive.setAttribute('COLOR_0',doc.createAccessor('Babel: pedra, ocre e terracota').setType('VEC3').setArray(values).setNormalized(true));
}
for(const material of doc.getRoot().listMaterials())material.setBaseColorFactor([1,1,1,1]).setRoughnessFactor(.92);
doc.getRoot().setExtras({...doc.getRoot().getExtras(),presentationColors:'Original warm stone, ochre and terracotta palette added for Anima Art 3D; source geometry by AlvaroL, CC BY 4.0.'});
await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high'}));await io.write(process.argv[3],doc);
console.log('Baked warm stone palette and olive ground; original pose and geometry retained.');
