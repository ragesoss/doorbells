const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','worlds','ear','choir'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
const full=Choir.census();
assert.equal(full.active.length,452);
assert.equal(full.exits.size,48);
assert.equal(full.exits.get('0,6'),20);
assert.deepEqual(full.branches,{L:226,R:226});
for(const x of [-6,6]) for(const y of [-6,6]) assert.equal(full.exits.get(x+','+y),1);
let total=0;
function check(prefix,exit,expected) {
  const state=Choir.census(prefix,exit);
  assert.equal(state.active.length,expected);
  total++;
  const {L,R}=state.branches;
  assert.equal(L+R,prefix.length<12?expected:0);
  if(prefix.length===12) assert.equal(expected,1);
  assert.equal(state.steps.length,13);
  if(exit) {
    assert.deepEqual([...state.steps.at(-1).keys()],[exit]);
    assert.equal(Choir.score(state,48,worlds.home).length,1);
  }
  for(const [i,map] of state.steps.entries()){
    const notes=Choir.score(state,i*4,worlds.home);
    assert.equal([...map.values()].reduce((s,r)=>s+r.count,0),expected);
    if(i<=prefix.length)assert.equal(notes.length,1);
    assert(Math.abs(notes.reduce((sum,e)=>sum+e.level**2,0)-(i===12 ? .19 : .177)**2)<1e-12);
    for(const {x,y} of map.values()) {
      assert(notes.some(e=>e.hz===pitch(y-1,worlds.home) && Math.sign(e.pan)===Math.sign(x)));
    }
  }
  if(L) check(prefix+'L',exit,L);
  if(R) check(prefix+'R',exit,R);
}
check('','',452);
for (const [goal,n] of full.exits) check('',goal,n);
console.log(total+' reachable combinations of exit and opening turns verified');
`,{assert,console});
