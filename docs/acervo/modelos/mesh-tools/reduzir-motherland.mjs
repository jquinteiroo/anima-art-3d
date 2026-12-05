// Keep the original UV charts and normals during simplification. Output is an
// intermediate geometry GLB; the Python builder restores the photograph/rig.
import {readFile,writeFile} from 'node:fs/promises';
import {MeshoptSimplifier} from 'meshoptimizer';
const [sourcePath,outputPath]=process.argv.slice(2);
if(!sourcePath||!outputPath)throw Error('Usage: node reduzir-motherland.mjs source.glb geometry.glb');
const bytes=await readFile(sourcePath),jsonLength=bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString('utf8',20,20+jsonLength)),binaryOffset=28+jsonLength;
function array(index){
  const a=doc.accessors[index],v=doc.bufferViews[a.bufferView],Type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType],width={SCALAR:1,VEC2:2,VEC3:3}[a.type];
  if(v.byteStride&&v.byteStride!==width*Type.BYTES_PER_ELEMENT)throw Error('This source must use separate attribute buffers.');
  return new Type(bytes.buffer,bytes.byteOffset+binaryOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*width);
}
const primitives=doc.meshes.flatMap(mesh=>mesh.primitives);
const count=primitives.reduce((n,p)=>n+doc.accessors[p.attributes.POSITION].count,0),indexCount=primitives.reduce((n,p)=>n+doc.accessors[p.indices].count,0);
const p=new Float32Array(count*3),n=new Float32Array(count*3),uv=new Float32Array(count*2),indices=new Uint32Array(indexCount);
let vertexOffset=0,indexOffset=0;
for(const primitive of primitives){
  const pos=array(primitive.attributes.POSITION),normal=array(primitive.attributes.NORMAL),tex=array(primitive.attributes.TEXCOORD_0),index=array(primitive.indices);
  p.set(pos,vertexOffset*3);n.set(normal,vertexOffset*3);uv.set(tex,vertexOffset*2);
  for(let i=0;i<index.length;i++)indices[indexOffset+i]=index[i]+vertexOffset;
  vertexOffset+=pos.length/3;indexOffset+=index.length;
}
// Exact attribute-aware welding removes artificial 16-bit export splits while
// retaining duplicate positions on genuine UV and shading discontinuities.
console.log(`Welding ${count} vertices with UVs and normals intact...`);
const table=new Uint32Array(2**Math.ceil(Math.log2(count*2))),mask=table.length-1,remap=new Uint32Array(count),first=new Uint32Array(count);
const pb=new Uint32Array(p.buffer),nb=new Uint32Array(n.buffer),ub=new Uint32Array(uv.buffer);
function hash(i){let h=2166136261;for(let k=0;k<3;k++)h=Math.imul(h^pb[i*3+k],16777619);for(let k=0;k<3;k++)h=Math.imul(h^nb[i*3+k],16777619);for(let k=0;k<2;k++)h=Math.imul(h^ub[i*2+k],16777619);return h>>>0;}
function same(a,b){for(let k=0;k<3;k++)if(pb[a*3+k]!==pb[b*3+k]||nb[a*3+k]!==nb[b*3+k])return false;for(let k=0;k<2;k++)if(ub[a*2+k]!==ub[b*2+k])return false;return true;}
let unique=0;
for(let i=0;i<count;i++){
  let slot=hash(i)&mask;while(table[slot]&&!same(i,table[slot]-1))slot=(slot+1)&mask;
  if(!table[slot]){table[slot]=i+1;first[unique]=i;remap[i]=unique++;}else remap[i]=remap[table[slot]-1];
}
for(let i=0;i<indices.length;i++)indices[i]=remap[indices[i]];
const positions=new Float32Array(unique*3),attributes=new Float32Array(unique*5);
for(let i=0;i<unique;i++){const old=first[i];positions.set(p.subarray(old*3,old*3+3),i*3);attributes.set(n.subarray(old*3,old*3+3),i*5);attributes.set(uv.subarray(old*2,old*2+2),i*5+3);}
await MeshoptSimplifier.ready;
console.log(`Reducing ${indices.length/3} triangles while preserving UV charts...`);
const [reduced,error]=MeshoptSimplifier.simplifyWithAttributes(indices,positions,3,attributes,5,[.15,.15,.15,1.5,1.5],null,180000*3,.002,['RegularizeLight']);
const [compact,newCount]=MeshoptSimplifier.compactMesh(reduced);
const outP=new Float32Array(newCount*3),outN=new Float32Array(newCount*3),outUV=new Float32Array(newCount*2);
for(let i=0;i<unique;i++)if(compact[i]!==0xffffffff){const j=compact[i];outP.set(positions.subarray(i*3,i*3+3),j*3);outN.set(attributes.subarray(i*5,i*5+3),j*3);outUV.set(attributes.subarray(i*5+3,i*5+5),j*2);}
const buffers=[],views=[],accessors=[];let length=0;
function accessor(values,type,component,target){
  const raw=Buffer.from(values.buffer,values.byteOffset,values.byteLength);while(length%4){buffers.push(Buffer.alloc(1));length++;}
  const width={SCALAR:1,VEC2:2,VEC3:3}[type],a={bufferView:views.length,componentType:component,type,count:values.length/width};
  views.push({buffer:0,byteOffset:length,byteLength:raw.length,target});buffers.push(raw);length+=raw.length;accessors.push(a);return accessors.length-1;
}
const attrs={POSITION:accessor(outP,'VEC3',5126,34962),NORMAL:accessor(outN,'VEC3',5126,34962),TEXCOORD_0:accessor(outUV,'VEC2',5126,34962)},index=accessor(reduced,'SCALAR',5125,34963);
const metadata={asset:{version:'2.0',generator:'meshoptimizer 1.3.0 - UV-aware geometry intermediate',extras:{inputTriangles:indexCount/3,outputTriangles:reduced.length/3,outputVertices:newCount,relativeError:error,uvMapping:'original vertices and charts preserved'}},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:attrs,indices:index}]}],buffers:[{byteLength:length}],bufferViews:views,accessors};
let json=Buffer.from(JSON.stringify(metadata));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);let bin=Buffer.concat(buffers);bin=Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4)]);
const header=Buffer.alloc(12);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);
const jc=Buffer.alloc(8);jc.writeUInt32LE(json.length);jc.writeUInt32LE(0x4e4f534a,4);const bc=Buffer.alloc(8);bc.writeUInt32LE(bin.length);bc.writeUInt32LE(0x004e4942,4);
await writeFile(outputPath,Buffer.concat([header,jc,json,bc,bin]));console.log(JSON.stringify(metadata.asset.extras));
