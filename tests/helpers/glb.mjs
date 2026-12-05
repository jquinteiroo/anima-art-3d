import {readFile} from 'node:fs/promises';
import {Matrix4,Vector3,Quaternion} from '../../frontend/poc-mindar/acervo/vendor/three.module.js';
export async function loadGLB(url){
  const bytes=await readFile(url),length=bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString('utf8',20,20+length)),offset=28+length,cache=new Map();
  const array=index=>{
    if(cache.has(index))return cache.get(index);
    const a=doc.accessors[index],v=doc.bufferViews[a.bufferView],Type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
    let values=new Type(bytes.buffer,bytes.byteOffset+offset+(v.byteOffset||0)+(a.byteOffset||0),a.count*width);
    if(a.normalized)values=Float32Array.from(values,value=>value/(a.componentType===5121?255:65535));
    cache.set(index,values);return values;
  };
  return {bytes,doc,array};
}
export function skinPose(asset,time){
  const {doc,array}=asset;
  const transforms=doc.nodes.map(node=>({p:new Vector3().fromArray(node.translation||[0,0,0]),q:new Quaternion().fromArray(node.rotation||[0,0,0,1]),s:new Vector3().fromArray(node.scale||[1,1,1])}));
  for(const channel of doc.animations[0].channels){
    const sampler=doc.animations[0].samplers[channel.sampler],input=array(sampler.input),output=array(sampler.output),target=transforms[channel.target.node];
    let i=0;while(i<input.length-2&&time>input[i+1])i++;
    const alpha=Math.max(0,Math.min(1,(time-input[i])/(input[i+1]-input[i])));
    if(channel.target.path==='rotation')target.q.fromArray(output,i*4).slerp(new Quaternion().fromArray(output,(i+1)*4),alpha);
    else{const key=channel.target.path==='scale'?'s':'p';target[key].fromArray(output,i*3).lerp(new Vector3().fromArray(output,(i+1)*3),alpha);}
  }
  const parents=new Map();doc.nodes.forEach((node,index)=>node.children?.forEach(child=>parents.set(child,index)));
  const world=[];
  function matrix(index){if(world[index])return world[index];const t=transforms[index],local=doc.nodes[index].matrix?new Matrix4().fromArray(doc.nodes[index].matrix):new Matrix4().compose(t.p,t.q,t.s);world[index]=parents.has(index)?matrix(parents.get(index)).clone().multiply(local):local;return world[index];}
  const skin=doc.skins[0],inverse=array(skin.inverseBindMatrices);
  const matrices=skin.joints.map((joint,index)=>matrix(joint).clone().multiply(new Matrix4().fromArray(inverse,index*16)));
  const mesh=doc.nodes.find(node=>node.skin===0),primitive=doc.meshes[mesh.mesh].primitives[0],p=array(primitive.attributes.POSITION),j=array(primitive.attributes.JOINTS_0),w=array(primitive.attributes.WEIGHTS_0);
  return {positions:p,joints:j,weights:w,vertex(index){const result=new Vector3(),point=new Vector3().fromArray(p,index*3);for(let k=0;k<4;k++)if(w[index*4+k])result.addScaledVector(point.clone().applyMatrix4(matrices[j[index*4+k]]),w[index*4+k]);return result;}};
}
