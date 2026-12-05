import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Vector3,Quaternion,Euler} from '../frontend/poc-mindar/acervo/vendor/three.module.js';
import {AnchorPoseSmoother} from '../frontend/poc-mindar/acervo/pose-smoother.mjs';
const pose=(x=0,yaw=0)=>new Matrix4().compose(new Vector3(x,0,-1000),new Quaternion().setFromEuler(new Euler(0,yaw,0)),new Vector3(500,500,500));
test('stationary anchor jitter is attenuated without changing its model scale',()=>{
  const smoother=new AnchorPoseSmoother();let raw=0,filtered=0;
  smoother.update(pose(),0);
  for(let frame=1;frame<=180;frame++){
    const jitter=frame%2?2:-2,matrix=pose(jitter,jitter*.001),result=smoother.update(matrix,frame*1000/30);
    if(frame>30){raw+=jitter*jitter;filtered+=result.elements[12]**2;}
    assert.ok(result.elements.every(Number.isFinite));
    assert.ok(Math.abs(new Vector3().setFromMatrixScale(result).x-500)<1e-8);
  }
  assert.ok(Math.sqrt(filtered/raw)<.4,`remaining noise: ${Math.sqrt(filtered/raw)}`);
});
test('deliberate motion catches up promptly and rotation remains normalized',()=>{
  const smoother=new AnchorPoseSmoother();smoother.update(pose(),0);let result;
  for(let frame=1;frame<=30;frame++)result=smoother.update(pose(frame*5,frame*.01),frame*1000/30);
  assert.ok(Math.abs(result.elements[12]-150)<15);
  const q=new Quaternion(),p=new Vector3(),s=new Vector3();result.decompose(p,q,s);assert.ok(Math.abs(q.length()-1)<1e-8);
});
test('tracking loss, a long frame gap and switching targets never interpolate from an old anchor',()=>{
  const smoother=new AnchorPoseSmoother();smoother.update(pose(20),0);smoother.reset();
  assert.equal(smoother.update(pose(300),33).elements[12],300);
  assert.equal(smoother.update(pose(50),1000).elements[12],50);
  assert.equal(smoother.update(pose(1000),1033).elements[12],1000);
});
test('invalid and degenerate tracking matrices preserve the last finite pose',()=>{
  const smoother=new AnchorPoseSmoother();smoother.update(pose(20),0);
  const bad=pose();bad.elements[0]=NaN;assert.equal(smoother.update(bad,33).elements[12],20);
  const zero=new Matrix4().makeScale(0,0,0);assert.ok(smoother.update(zero,66).elements.every(Number.isFinite));
});
