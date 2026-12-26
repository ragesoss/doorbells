const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const assert = require('node:assert/strict');
const scripts = ['walk.js','worlds.js','score.js'].map(f=>fs.readFileSync(path.join(__dirname,'../docs',f),'utf8'));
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
`].join('\n'),{assert});
console.log('Score checks passed');
