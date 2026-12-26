const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','worlds','ear','mend'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
assert.equal(Mend.puzzles.length,36);
for (const p of Mend.puzzles) {
  const toExit=Ear.words(p.word.length).filter(w=>{
    const last=Ear.path(w).at(-1);
    return last.x===p.x && last.y===p.y;
  });
  const optimal=toExit.filter(w=>[...w].filter((c,i)=>c!==p.word[i]).length<=p.par);
  assert.equal(optimal.length,1);
  let word=p.word;
  const events=s=>Array.from({length:(word.length+2)*4},(_,i)=>Mend.score(s,i,worlds.home)).flat();
  for(let j=0;j<p.par;j++) {
    const s=Mend.inspect(p,word);
    assert(!s.won);
    const notes=events(s);
    assert.equal(notes.length,s.crash<0?word.length:s.crash+1);
    if(s.crash>=0)assert.equal(notes.at(-1).voice,'stick');
    word=Mend.flip(word,Mend.hint(p,word));
  }
  assert.equal(word,optimal[0]);
  const s=Mend.inspect(p,word);
  assert(s.won);
  assert.equal(events(s).filter(e=>e.voice==='bell').length,3);
  for(let i=0;i<word.length;i++)assert.equal(Mend.hint(p,Mend.flip(word,i)),i);
}
`,{assert});
console.log('36 unique shortest repairs, all hints, interruptions and cadences passed');
