const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','ear','worlds','contacts','orbit'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
for(const pair of Orbit.pairs) {
  const {n,m,period,counts,gcd}=pair;
  assert.equal(period%n+period%m,0);
  for(let j=1;j<period;j++)assert(j%n||j%m);
  for(const a of [pair.a,pair.b]) {
    for(let i=0;i<a.word.length;i++) {
      const other=a.word.slice(0,i)+(a.word[i]==='L'?'R':'L');
      assert.equal(a.notes[i],!Ear.path(other));
    }
  }
  for(let shift=0;shift<m;shift++) {
    let bells=0;
    for(let p=0;p<2*period;p++) {
      const full=Orbit.score(pair,shift,false,p,worlds.home);
      const solo=Orbit.score(pair,shift,true,p,worlds.home);
      assert.deepEqual(solo,full.filter(e=>e.voice==='bell'));
      assert.equal(solo.length,Number(full.some(e=>e.voice==='arp')&&full.some(e=>e.voice==='kalimba')));
      bells+=solo.length;
    }
    assert.equal(bells,counts[shift%gcd]);
  }
}
assert.deepEqual(Orbit.pairs[0].counts,[7,0,5,2,1]);
assert.deepEqual(Orbit.pairs.at(-1).counts,[8]);
`,{assert});
console.log('All loop lengths, shifts and joint cycles passed');
