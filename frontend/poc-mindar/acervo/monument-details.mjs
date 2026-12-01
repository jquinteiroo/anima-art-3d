import * as THREE from './vendor/three.module.js';
import {babelPeopleLayout,monumentEnvelope,thinkerPose,thinkerPoint} from './monument-motion.mjs?v=20261201-monuments3';

export function animateThinker(source){
  source.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(source),size=box.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z),center=box.getCenter(new THREE.Vector3());
  const normalization=new THREE.Matrix4().makeScale(1/extent,1/extent,1/extent);normalization.setPosition(-center.x/extent,-box.min.y/extent,-center.z/extent);
  const group=new THREE.Group(),records=[],oldGeometry=new Set();
  source.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const geometry=mesh.geometry.clone();
    for(const name of ['position','normal']){
      const attribute=mesh.geometry.getAttribute(name);if(!attribute)continue;
      const values=new Float32Array(attribute.count*3);
      for(let i=0;i<attribute.count;i++){values[i*3]=attribute.getX(i);values[i*3+1]=attribute.getY(i);values[i*3+2]=attribute.getZ(i);}
      geometry.setAttribute(name,new THREE.BufferAttribute(values,3));
    }
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(normalization,mesh.matrixWorld));oldGeometry.add(mesh.geometry);
    const baked=new THREE.Mesh(geometry,mesh.material);baked.name=mesh.name;baked.frustumCulled=false;group.add(baked);
    const position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');position.setUsage(THREE.DynamicDrawUsage);normal?.setUsage(THREE.DynamicDrawUsage);
    records.push({position,normal,base:Float32Array.from(position.array),baseNormal:normal?Float32Array.from(normal.array):null});
  });
  oldGeometry.forEach(geometry=>geometry.dispose());
  const point=[0,0,0];let previousTime=-1;
  return {group,info:{animation:'Respirar e olhar ao redor',vertices:records.reduce((n,r)=>n+r.position.count,0)},update(time){
    if(time===previousTime)return;previousTime=time;
    const pose=thinkerPose(time),original=monumentEnvelope(time)===0;
    for(const record of records){
      const {position,normal,base,baseNormal}=record;
      if(original){position.array.set(base);if(normal)normal.array.set(baseNormal);}
      else for(let i=0;i<position.count;i++){
        const index=i*3;thinkerPoint(base[index],base[index+1],base[index+2],pose,point);position.setXYZ(i,...point);
        if(normal){
          // Rotate the normal by the local head rotation; breathing is very small.
          const y=base[index+1],h=Math.max(0,Math.min(1,(y-.70)/.18)),weight=h*h*(3-2*h),yaw=pose.yaw*weight,nod=pose.nod*weight;
          const x=baseNormal[index],ny=baseNormal[index+1],z=baseNormal[index+2],nx=x*Math.cos(yaw)+z*Math.sin(yaw),nz=z*Math.cos(yaw)-x*Math.sin(yaw);
          normal.setXYZ(i,nx,ny*Math.cos(nod)-nz*Math.sin(nod),ny*Math.sin(nod)+nz*Math.cos(nod));
        }
      }
      position.needsUpdate=true;if(normal)normal.needsUpdate=true;
    }
  }};
}

export function addBabelPeople(tower){
  tower.updateMatrixWorld(true);
  const group=new THREE.Group();group.name='Trabalhadores — escala ilustrativa';
  const people=babelPeopleLayout(),material=new THREE.MeshStandardMaterial({roughness:1,metalness:0,flatShading:true});
  const bodies=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,.85,1,6),material,people.length*5);
  const heads=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),material,people.length);
  bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);bodies.frustumCulled=heads.frustumCulled=false;
  bodies.castShadow=heads.castShadow=true;group.add(bodies,heads);
  const palette=['#b75b32','#e6cf9b','#526d68','#9c764e'],color=new THREE.Color(),skin=new THREE.Color('#b98559');
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  for(const person of people){
    ray.set(new THREE.Vector3(person.x,2,person.z),down);const hit=ray.intersectObject(tower,true)[0];person.y=hit?hit.point.y+.0003:0;
    color.set(palette[person.color]);const index=people.indexOf(person);for(let j=0;j<5;j++)bodies.setColorAt(index*5+j,color);heads.setColorAt(index,skin);
  }
  const part=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),local=new THREE.Vector3();let previousTime=-1;
  function cylinder(index,x,y,z,sx,sy,sz,angle,tilt){
    local.set(x,y,z).applyAxisAngle(up,angle);part.position.copy(local);part.scale.set(sx,sy,sz);part.rotation.set(tilt,angle,0);part.updateMatrix();bodies.setMatrixAt(index,part.matrix);
  }
  function update(time){
    if(time===previousTime)return;previousTime=time;
    const envelope=monumentEnvelope(time);
    for(const [index,person] of people.entries()){
      const h=person.height,walk=person.walking?Math.sin(time*Math.PI/3)*envelope:0,step=walk*.22;
      const x=person.x+Math.sin(person.angle)*walk*.006,z=person.z+Math.cos(person.angle)*walk*.006,y=person.y,a=person.angle;
      // Build parts around the origin, then translate to each worker's feet.
      const offset=new THREE.Matrix4().makeTranslation(x,y,z);
      cylinder(index*5,0,h*.56,0,h*.13,h*.37,h*.13,a,0);
      cylinder(index*5+1,-h*.07,h*.22,0,h*.045,h*.44,h*.045,a,step);
      cylinder(index*5+2,h*.07,h*.22,0,h*.045,h*.44,h*.045,a,-step);
      cylinder(index*5+3,-h*.19,h*.52,0,h*.04,h*.34,h*.04,a,-step*.6-.15);
      cylinder(index*5+4,h*.19,h*.52,0,h*.04,h*.34,h*.04,a,step*.6+.15);
      const matrix=new THREE.Matrix4();for(let partIndex=0;partIndex<5;partIndex++){bodies.getMatrixAt(index*5+partIndex,matrix);matrix.premultiply(offset);bodies.setMatrixAt(index*5+partIndex,matrix);}
      part.position.set(x,y+h*.87,z);part.scale.setScalar(h*.105);part.rotation.set(0,a,0);part.updateMatrix();heads.setMatrixAt(index,part.matrix);
    }
    bodies.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return {group,update,info:{people:people.length,height:.0175,scale:'Proporção ilustrativa, sem altura histórica atribuída à torre',drawCalls:2}};
}
