import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from '../frontend/poc-mindar/acervo/vendor/three.module.js';
import {createAnchoredPresentation} from '../frontend/poc-mindar/acervo/anchor-placement.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} differs from ${b}`);
function fixture(extra={}){
  const art={group:new Group(),height:1,depth:.4};
  const work={id:'eiffel',image:{aspect:.625},model:{renderer:'gltf',arScale:2.5,...extra}};
  const placement=createAnchoredPresentation(art,work),anchor=new Group();anchor.add(placement.group);
  return {art,work,placement,anchor};
}

test('the enlarged model stays inside the image anchor and animation does not alter tracking',()=>{
  const {art,placement,anchor}=fixture();anchor.position.set(2,1,-3);anchor.rotation.y=.4;anchor.updateMatrixWorld(true);
  const matrix=anchor.matrix.elements.slice();
  assert.equal(placement.group.parent,anchor);assert.equal(art.group.parent,placement.group);assert.equal(placement.scale,2.5);
  art.group.rotation.y=.7;anchor.updateMatrixWorld(true);
  assert.deepEqual(anchor.matrix.elements,matrix);close(placement.group.position.y,-.625/2);
});
test('changing size keeps the lower contact point on the image plane',()=>{
  const {placement,anchor}=fixture();
  for(const size of [.5,1,2.5,4]){
    placement.setScale(size);anchor.updateMatrixWorld(true);
    const contact=placement.group.localToWorld(new Vector3(0,0,-.2));
    close(contact.x,0);close(contact.y,-.625/2);close(contact.z,.025);
  }
});
test('a flat reference makes the model stand above the image instead of lying on it',()=>{
  const {placement,anchor}=fixture();placement.setScale(2);placement.setOrientation('flat');anchor.updateMatrixWorld(true);
  const base=placement.group.localToWorld(new Vector3(0,0,0)),top=placement.group.localToWorld(new Vector3(0,1,0));
  close(base.z,.025);close(top.z,2.025);close(top.y,0);
  placement.setOrientation('upright');assert.equal(placement.scale,2);close(placement.group.position.y,-.625/2);
});
test('size limits and original-pose resets preserve the anchored presentation settings',()=>{
  const {placement,art}=fixture();assert.equal(placement.setScale(99),4);assert.equal(placement.setScale(-2),.5);
  assert.equal(placement.setScale('invalid'),.5);placement.setScale(3);
  art.group.rotation.y=1;art.group.rotation.y=0;
  assert.equal(placement.scale,3);assert.equal(placement.orientation,'upright');
});
test('painting overlays keep their original registration and cannot be scaled as monuments',()=>{
  const {placement}=fixture({renderer:'painting'});const initial=placement.group.position.clone();
  assert.equal(placement.setScale(4),1);placement.setOrientation('flat');
  close(placement.group.scale.x,1);assert.deepEqual(placement.group.position,initial);assert.equal(placement.group.rotation.x,0);
});
