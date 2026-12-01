import test from 'node:test';
import assert from 'node:assert/strict';
import {ModelRequest} from '../frontend/poc-mindar/acervo/model-request.mjs';
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
test('repeated reacquisition shares the pending Liberty load and eventually displays it',async()=>{
  const request=new ModelRequest(),download=deferred();let loads=0,ready=0;
  const load=()=>{loads++;return download.promise;},onReady=()=>ready++;
  const first=request.request('liberdade',load,onReady);
  for(let i=0;i<50;i++)assert.equal(request.request('liberdade',load,onReady),first);
  await Promise.resolve();assert.equal(loads,1);download.resolve({dispose(){assert.fail('The current model must be displayed.');}});await first;assert.equal(ready,1);
});
test('switching markers discards an older download and allows returning to the first marker',async()=>{
  const request=new ModelRequest(),a=deferred(),b=deferred(),c=deferred();let discarded=0,ready=[];
  const first=request.request('a',()=>a.promise,()=>ready.push('old a'));
  const second=request.request('b',()=>b.promise,()=>ready.push('b'));
  const third=request.request('a',()=>c.promise,()=>ready.push('new a'));
  a.resolve({dispose(){discarded++;}});b.resolve({dispose(){discarded++;}});c.resolve({dispose(){assert.fail();}});
  await Promise.all([first,second,third]);assert.equal(discarded,2);assert.deepEqual(ready,['new a']);
});
test('stopping while downloading releases the result and errors permit a retry',async()=>{
  const request=new ModelRequest(),download=deferred();let disposed=0;
  const first=request.request('liberdade',()=>download.promise,()=>assert.fail());request.dispose();download.resolve({dispose(){disposed++;}});await first;assert.equal(disposed,1);
  const retry=new ModelRequest();let errors=0,ready=0;
  await retry.request('liberdade',()=>Promise.reject(new Error('network')),()=>assert.fail(),()=>errors++);
  await retry.request('liberdade',()=>({dispose(){}}),()=>ready++);assert.equal(errors,1);assert.equal(ready,1);
});
