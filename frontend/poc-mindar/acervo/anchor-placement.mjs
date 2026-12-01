import {Group} from './vendor/three.module.js';

export const MIN_AR_SCALE=.5, MAX_AR_SCALE=4;
export function clampARScale(value,fallback=1){
  const number=Number(value);
  return Math.max(MIN_AR_SCALE,Math.min(MAX_AR_SCALE,Number.isFinite(number)?number:fallback));
}

// The image anchor owns this wrapper. Animation transforms only its child.
// Scale/orientation changes never overwrite MindAR's tracking matrix.
export function createAnchoredPresentation(art,work){
  const group=new Group();group.name='Image placement: '+work.id;group.add(art.group);
  const painting=work.model.renderer==='painting';
  let scale=painting?1:clampARScale(work.model.arScale??1);
  let orientation=!painting&&work.model.arOrientation==='flat'?'flat':'upright';
  const aspect=Number.isFinite(work.image.aspect)&&work.image.aspect>0?work.image.aspect:1;
  const gap=.025;
  function apply(){
    if(painting){group.scale.setScalar(1);group.rotation.x=0;group.position.set(0,-art.height/2,art.depth*.5+gap);return;}
    group.scale.setScalar(scale);
    if(orientation==='flat'){
      // Model +Y becomes image +Z: the tower stands above a flat printed image.
      group.rotation.x=Math.PI/2;group.position.set(0,0,gap);
    }else{
      group.rotation.x=0;group.position.set(0,-aspect/2,art.depth*scale*.5+gap);
    }
  }
  apply();
  return {group,get scale(){return scale;},get orientation(){return orientation;},
    setScale(value){if(!painting){scale=clampARScale(value,scale);apply();}return scale;},
    setOrientation(value){if(!painting){orientation=value==='flat'?'flat':'upright';apply();}return orientation;},
    dispose(){group.removeFromParent();}
  };
}
