const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','ear','contacts','crooked'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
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
`,{assert});
console.log('Both clocks, continuous and restarting, verified at all eight offsets');
