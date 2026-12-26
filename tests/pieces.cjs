const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['walk','recovery','worlds','dozen','ear','rounding'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
assert.deepEqual([4,7,10].map(n=>Ear.words(n).length),[10,42,178]);
assert.equal(Ear.path('LLL'),null);
assert.equal(Ear.path('RRR'),null);
for(const n of [4,7,10]) for(const word of Ear.words(n)) {
  assert(Ear.path(word));
  for(const w of Object.values(worlds)) {
    let played='';
    for(let i=0;i<4*(n+2);i++) {
      const notes=Ear.score(word,i,w);
      assert.equal(notes.length,Number(i%4===0 && i<4*n));
      if (notes.length) played+=notes[0].hz===pitch(0,w)?'L':'R';
    }
    assert.equal(played,word);
  }
}
// Two halfway cases in the target binade, one with an odd quotient.
assert.equal(Rounding.units(65n,16384n,6,'nearest'),32n);
assert.equal(Rounding.units(67n,16384n,6,'nearest'),34n);
assert.equal(Rounding.units(64n,16384n,6,'up'),32n);
assert.equal(Rounding.slots.length,64);
assert.equal(new Set(Rounding.slots.map(s=>s.id)).size,64);
const base=construct(data,new Set());
const start=base.grid[Rounding.slots[0].id]-1;
assert.deepEqual(Rounding.slots.filter(s=>!s.extra).map(s=>s.id),Array.from(base.route.slice(start,start+32)));
const first=Rounding.read(71,'nearest');
for(const mode of ['nearest','down','up']) for(let p=6;p<=96;p++) {
  const match=mode==='nearest'?p===71||p>=73:p>=72;
  const result=Rounding.read(p,mode);
  assert.equal(result.length,match?1992:2024,mode+' at '+p);
  assert.equal(result.gap,p>=73?1n<<BigInt(p-73):BigInt(match));
  assert.deepEqual(result.present,Rounding.slots.map(s=>!match||!s.extra));
}
for(const w of Object.values(worlds)) {
  const longer=Rounding.read(72,'nearest');
  for(const [i,s] of Rounding.slots.entries()) {
    const full=Rounding.score(longer,false,i,w);
    assert.equal(full.length,1);
    assert(full[0].hz>60);
    const original=Rounding.score(first,false,i,w);
    assert.deepEqual(original,s.extra?[]:full);
    assert.deepEqual(Rounding.score(first,true,i,w),[]);
    assert.deepEqual(Rounding.score(longer,true,i,w),s.extra?full:[]);
    if(s.extra) assert.equal(Math.sign(full[0].pan),i<32?-1:1);
  }
}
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
console.log('Verified 24 revision rhythms, forced turns, 230 calls and 273 rounding settings');
