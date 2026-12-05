import {Matrix4,Vector3,Quaternion} from './vendor/three.module.js';

// Filter only the image anchor, never the model's animation. Translation is
// measured in marker widths so paintings and differently sized targets agree.
export class AnchorPoseSmoother{
  constructor(){
    this.position=new Vector3();this.rotation=new Quaternion();this.scale=new Vector3();
    this.rawPosition=new Vector3();this.rawRotation=new Quaternion();this.rawScale=new Vector3();
    this.previousPosition=new Vector3();this.previousRotation=new Quaternion();this.output=new Matrix4();this.reset();
  }
  reset(){this.lastTime=null;}
  update(matrix,now){
    if(!matrix?.elements.every(Number.isFinite)||!Number.isFinite(now))return this.output;
    matrix.decompose(this.rawPosition,this.rawRotation,this.rawScale);this.rawRotation.normalize();
    if(Math.min(Math.abs(this.rawScale.x),Math.abs(this.rawScale.y),Math.abs(this.rawScale.z))<1e-6||!this.rawRotation.toArray().every(Number.isFinite))return this.output;
    const width=Math.max(1e-6,Math.abs(this.rawScale.x));
    const dt=this.lastTime===null?0:(now-this.lastTime)/1000;
    const distance=this.rawPosition.distanceTo(this.previousPosition)/width;
    const angle=this.rawRotation.angleTo(this.previousRotation);
    if(this.lastTime===null||dt<=0||dt>.25||distance>.6||angle>Math.PI/3){
      this.position.copy(this.rawPosition);this.rotation.copy(this.rawRotation);this.scale.copy(this.rawScale);
    }else{
      // Low cutoff for hand tremor; respond faster to deliberate camera motion.
      const alpha=speed=>1-Math.exp(-2*Math.PI*Math.min(12,1.4+8*speed)*dt);
      this.position.lerp(this.rawPosition,alpha(distance/dt));
      this.rotation.slerp(this.rawRotation,alpha(angle/dt*.35));
      const scaleSpeed=this.rawScale.distanceTo(this.scale)/width/dt;
      this.scale.lerp(this.rawScale,alpha(scaleSpeed));
    }
    this.lastTime=now;this.previousPosition.copy(this.rawPosition);this.previousRotation.copy(this.rawRotation);
    return this.output.compose(this.position,this.rotation,this.scale);
  }
}
