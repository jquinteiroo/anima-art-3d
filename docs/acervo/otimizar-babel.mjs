import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,flatten,join,weld,simplify,normals,prune,meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(process.argv[2]);
// The source uses one untextured material. Discard normal/UV seams before
// simplification, then rebuild flat normals to keep architectural faces crisp.
for(const mesh of doc.getRoot().listMeshes())for(const p of mesh.listPrimitives())for(const semantic of p.listSemantics())if(semantic!=='POSITION')p.setAttribute(semantic,null);
await doc.transform(dedup(),flatten(),join(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.08,error:.001}));
const lines=[];
for(const mesh of doc.getRoot().listMeshes())for(const p of mesh.listPrimitives())if(p.getMode()!==4){lines.push([mesh,p]);mesh.removePrimitive(p);}
await doc.transform(normals({overwrite:true}));
for(const [mesh,p] of lines)mesh.addPrimitive(p);
await doc.transform(weld(),prune(),meshopt({encoder:MeshoptEncoder,level:'high'}));
await io.write(process.argv[3],doc);
const triangles=doc.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).filter(p=>p.getMode()===4).reduce((n,p)=>n+p.getIndices().getCount()/3,0);
console.log(JSON.stringify({triangles,meshes:doc.getRoot().listMeshes().length,nodes:doc.getRoot().listNodes().length}));
