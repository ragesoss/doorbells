const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['walk','recovery','worlds','dozen'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
const rhythms=new Set();
for(const walk of Dozen.walks) {
  assert.equal(walk.word.length,61);
  assert.equal(new Set(walk.out.rooms.map(r=>[r.x,r.y].join(','))).size,61);
  assert.deepEqual(walk.back.rooms,walk.out.rooms.slice().reverse());
  for(const id of ['out','back']) {
    const track=walk[id];
    assert.equal(track.changes.length,24);
    assert.equal(track.forced.length,12);
    assert.deepEqual(track.disks.at(-1),{x:0,y:0,r2:62.5});
    rhythms.add(track.changes.join(','));
    for(const kind of ['changes','forced']) {
      const solo=Array.from({length:128},(_,i)=>Dozen.score(walk,kind,id,i,worlds.home));
      const notes=solo.flatMap((events,i)=>events.filter(e=>e.pan!==0).map(e=>[i/2,e]));
      assert.deepEqual(notes.map(([i])=>i),track[kind]);
      assert(notes.every(([,e])=>e.hz>50 && (e.pan<0)===(id==='out')));
      assert.equal(notes.at(-1)[1].voice,'bell');
    }
  }
}
assert.equal(rhythms.size,24);
assert.deepEqual(Dozen.walks.filter(w=>['Kite','Eclipse'].includes(w.name)).map(w=>[w.out.changes.at(-1)+1,w.back.changes.at(-1)+1]),[[53,37],[45,45]]);
`,{assert});
console.log('All 24 revision rhythms and forced-turn scores verified');
