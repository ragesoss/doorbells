const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','ear','worlds','contacts','fold'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
for(let n=4;n<=10;n++){
  const t=Fold.build(n);
  assert.equal(t.word.length,8*n-4);
  assert.equal(t.pairs.length,n);
  t.pairs.forEach(({from,to},j)=>{
    assert.equal(from,4*j);
    assert.equal(to,t.word.length-1-4*j);
    assert.equal(t.path[from].x,t.path[to].x);
    assert.equal(t.path[from].y+1,t.path[to].y);
    assert(t.notes[to]);
  });
  for(const w of Object.values(worlds)){
    const drawing=Array.from({length:n},(_,i)=>i%8),memory=[];
    let old=[...drawing];
    for(let pass=0;pass<2;pass++) {
      const calls=[],answers=[];
      for(let i=0;i<16*n;i++) {
        for (const event of Fold.score(t,drawing,memory,false,i,w))
          (event.pan<0?calls:answers).push(event.hz);
        if(i===2*t.half && !pass) drawing.reverse();
      }
      assert.deepEqual(calls,old.map(d=>pitch(d-2,w)));
      assert.deepEqual(answers,calls.slice().reverse());
      old=[...drawing];
    }
  }
}
`,{assert});
console.log('All 7 folds, delays, replies after edits and next passes across 8 worlds verified');
