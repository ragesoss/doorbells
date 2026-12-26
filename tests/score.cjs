const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const assert = require('node:assert/strict');
const scripts = ['walk.js','worlds.js','score.js','travellers.js'].map(f=>fs.readFileSync(path.join(__dirname,'../docs',f),'utf8'));
vm.runInNewContext([...scripts, `
const field = v => Array(count).fill(v);
const k = turns.map(t=>wave(t,0));
const a = walkAt(k), q = quantized(k);
function pattern(w, profile, offset=0) {
  return Array.from({length:circuit},(_,i)=>slice(i+offset,profile,w).hz);
}
assert.deepEqual(pattern(a,q),pattern(a,q,circuit));
assert.deepEqual(pattern(a,q),pattern(a,quantized(field(.95))));
assert.notDeepEqual(pattern(walkAt(field(0)),q),pattern(walkAt(field(1)),q));
assert.equal(circuit*sixteenth,24);
for (let i=0;i<circuit;i++) {
  const p = slice(i,q,a);
  assert(p.gold>=0 && p.gold<=1 && p.sea>=0 && p.sea<=1.000001);
  assert(p.hz===null || p.hz>100 && p.hz<1200);
  if (p.room) {
    assert(roomAt(a,p.angle,p.room.r)>0);
    assert.equal(touchSlab(a,{t:p.angle,r:p.room.r}),p.room.slab);
    assert.deepEqual(p.room,slice(i+circuit,q,a).room);
  }
  assert.equal(p.sea,rayBands(a,i/circuit));
}
const playing = Array.from({length:circuit},(_,i)=>slice(i,q,a)).filter(p=>p.hz);
assert.equal(new Set(playing.map(p=>roles[p.room.slab])).size,6);
for (const id of a.route) {
  const [t,r] = project(a,id);
  assert.equal(touchSlab(a,{t,r}),slabIndex(Math.floor(id/a.S)-a.S/2));
}
for (const w of Object.values(worlds)) {
  for (let i=0;i<circuit;i++) {
    const p=slice(i,q,a,w);
    assert.deepEqual(p,slice(i+circuit,q,a,w));
    assert.equal(p.sea,slice(i,q,a).sea);
    if (p.hz) assert(p.hz===pitch(p.degree,w));
    for (const hz of chord(i,w)) assert(hz>=40 && hz<1000);
  }
}
// Check both directions through multiple bounces. Skips must agree with
// counting individual steps and must stay on the path.
for (const p of arrivals(a)) {
  let current=p;
  for (let steps=1;steps<3500;steps++) {
    current=advance(current,1,a.route.length);
    const jump=advance(p,steps,a.route.length);
    assert.equal(current.index,jump.index);
    assert(current.index>=0 && current.index<a.route.length);
  }
}
const answers=[], voices=new Set();
const testSession={band:{world:worlds.home,
  note(voice){assert.equal(voice,'bell'); answers.push(testSession.step)},
  colour(slab){voices.add(roles[slab])}}, cues:[]};
for (let step=0;step<circuit;step++) {
  testSession.step=step;
  testSession.anchor=visitPlayers(testSession,a,q);
  for(const hit of testSession.anchor.hits) assert(roomAt(a,hit.t,hit.r));
}
assert.equal(voices.size,3);
assert(answers.length>0 && answers.every((v,i)=>!i || v-answers[i-1]>=8));
const shorter=walkAt(field(0));
const before=testSession.trio.map(p=>a.route[p.index]);
changeRoute(testSession,a,shorter);
for (const [i,p] of testSession.trio.entries()) {
  assert(shorter.route[p.index]);
  if (shorter.grid[before[i]]) assert.equal(shorter.route[p.index],before[i]);
}
`].join('\n'),{assert});
console.log('Score checks passed');
