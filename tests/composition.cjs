const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','ear','contacts','crooked','fiddlers'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
for(const [name,bars] of Object.entries(Crooked.fallback)){
  for (let shift=0;shift<8;shift++) for(const restart of [false,true]){
    const rows=Crooked.pattern(bars,shift,restart);
    let room=shift;
    for(const row of rows){
      if(restart) room=shift;
      assert.deepEqual(row.map(p=>p.length),bars);
      for (const part of row){
        assert.equal(part.room,room%8);
        assert.equal(part.loose,room%4===2);
        room+=part.length;
      }
    }
    assert(rows.length===(name==='Solventless Hop'?4:2));
  }
}
const messages=Recovery.words.map((bits,i)=>{
  const route=Fiddlers.route(i);
  assert.equal(route,'0'+bits+'0');
  return route;
});
assert.equal(new Set(messages).size,64);
const note={start:1,gain:.5,voice:'Test',frequency:300,duration:.5,pan:0,why:{part:'melody'}};
const bass={...note,why:{part:'bass'}};
const left={duration:2,events:[bass,note,note]},right={duration:2,events:[bass,{...note,why:{part:'melody',source:'free'}}]};
const delta=Fiddlers.mix(left,right,true);
assert.equal(delta.shared,1);
assert.equal(delta.different,1);
assert.equal(delta.events[0].pan,-1);
assert.equal(Fiddlers.mix(left,left,true).events.length,0);
assert.equal(Fiddlers.mix(left,right,false).events.length,4);
`,{assert});
console.log('Both clocks, continuous and restarting, verified at all eight offsets');
console.log('64 messages and one-for-one difference verified');
