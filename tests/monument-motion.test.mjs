import test from 'node:test';
import assert from 'node:assert/strict';
import {thinkerPose,thinkerPoint,babelPeopleLayout,monumentEnvelope} from '../frontend/poc-mindar/acervo/monument-motion.mjs';
test('Thinker starts and ends in the original pose and moves its head during the cycle',()=>{
  for(const t of [0,1,11,12])assert.equal(monumentEnvelope(t),0);
  const point=[-.1,.94,.07];
  for(const t of [0,12]){const actual=thinkerPoint(...point,thinkerPose(t));actual.forEach((v,i)=>assert.ok(Math.abs(v-point[i])<1e-12));}
  assert.ok(Math.hypot(...thinkerPoint(...point,thinkerPose(4)).map((v,i)=>v-point[i]))>.015);
});
test('Thinker feet and support stay fixed and all deformations remain finite and bounded',()=>{
  for(let time=0;time<=12;time+=.25)for(const point of [[.2,.15,.1],[-.1,.3,-.2],[.2,.6,.1],[-.1,.96,.1]]){
    const animated=thinkerPoint(...point,thinkerPose(time));assert.ok(animated.every(Number.isFinite));
    const distance=Math.hypot(...animated.map((v,i)=>v-point[i]));assert.ok(distance<.12);
    if(point[1]<.39)assert.ok(distance<1e-12);
  }
});
test('Babel has 24 distinct small human figures in groups outside the tower footprint',()=>{
  const people=babelPeopleLayout();assert.equal(people.length,24);assert.equal(people.filter(p=>p.walking).length,8);
  assert.equal(new Set(people.map(p=>p.x+','+p.z)).size,24);
  for(const person of people){assert.ok(Math.hypot(person.x,person.z)>.23);assert.ok(Math.hypot(person.x,person.z)<.4);assert.ok(person.height>.015&&person.height<.02);}
});
