const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','ear','worlds','last'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
const words=Ear.words(16),kinds={always:0,some:0,never:0};
assert.equal(words.length,2936);
for (const prefix of Last.puzzles) {
  const c=Last.analyze(prefix);
  const options=words.filter(w=>w.startsWith(prefix));
  const walks=[...new Set(options.map(s=>s.slice(0,-1)))];
  assert.deepEqual(c.endings.map(e=>prefix+e.suffix),walks);
  const d=Recovery.history(Ear.path(prefix)).at(-1);
  // Test every remaining corner against the original circle directly,
  // independent of how the incremental disk moves on the ending.
  const count=walks.filter(w=>Ear.path(w).slice(c.at).some(r=>
    Recovery.corners(r).some(([x,y])=>(x/2-d.x)**2+(y/2-d.y)**2>d.r2+1e-9))).length;
  assert.equal(count,c.count);
  assert.equal(c.answer,!count?'never':count===walks.length?'always':'some');
  kinds[c.answer]++;
  for (let pos=0;pos<72;pos++) {
    const preview=Last.score(c,null,pos,worlds.home);
    if(pos>=4*c.at)assert.equal(preview.length,0);
    for(const [j,e] of c.endings.entries()) {
      const out=Last.score(c,j,pos,worlds.home);
      if(pos<4*c.at) assert.deepEqual(out,preview);
      if(pos%4 ||pos>=64)assert(!out.length);
      else assert.equal(out.some(n=>n.voice==='bell'),e.rings[pos/4]);
    }
  }
  for(const e of c.endings)assert.equal(e.exits.length,options.filter(w=>w.startsWith(prefix+e.suffix)).length);
}
assert.deepEqual(kinds,{always:6,some:6,never:6});
`,{assert});
console.log('All 18 puzzles, legal exits, geometric answers and audible endings verified');
