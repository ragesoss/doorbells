const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','ear','contacts','alibi'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
const deck=Alibi.cases();
assert.equal(deck.length,655);
assert.equal(new Set(deck.map(c=>c.routes.map(r=>r.word).sort().join(' '))).size,655);
const bars=Array.from({length:32},(_,i)=>[i,i+32]);
const flags=r=>r.path.slice(0,-1).map(({x,y},i)=>{
  const other={x:2*x-r.path[i+1].x,y:2*y-r.path[i+1].y};
  return [{x:0,y:-1},...r.path.slice(0,i)].some(p=>p.x===other.x&&p.y===other.y);
});
for(const [i,c] of deck.entries()){
  const [a,b]=c.routes;
  for(const dir of ['x','y'])assert.equal(a.path.at(-1)[dir],b.path.at(-1)[dir]);
  assert(a.links.length>0 && a.links.length===b.links.length);
  const parts=c.routes.map(route=>Alibi.play({bars},i,route));
  for(const [j,r] of c.routes.entries()){
    assert.deepEqual(parts[j].map(n=>n>=32),flags(r));
    assert.deepEqual(parts[j].map(n=>n%32),Array.from({length:12},(_,k)=>(i*4+k)%32));
  }
  const different=parts[0].findIndex((v,i)=>v!==parts[1][i]);
  assert.equal(different,c.first);
  assert.equal(c.answer,different<0?'Both':'AB'[c.target]);
}
assert.equal(deck.filter(c=>c.answer==='Both').length,31);
`,{assert});
console.log('655 distinct pairs, shared exits, forced bars, lead assignments and 31 ties verified');
