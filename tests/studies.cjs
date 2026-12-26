const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const code=['worlds','recovery','study-score'].map(name=>fs.readFileSync(path.resolve(__dirname,'../docs/'+name+'.js'),'utf8')).join('\n');
const {Recovery:R,Studies:S,worlds}=vm.runInNewContext(code+'\n({Recovery,Studies,worlds})');
for (const w of Object.values(worlds)) {
  for (let p=0;p<14;p++) {
    const distinct=new Map();
    for (const rec of R.phases[p]) {
      if (distinct.has(rec.report)) {
        assert.equal(distinct.get(rec.report),rec.heard);
        continue;
      }
      distinct.set(rec.report,rec.heard);
      const bells=[];
      let clicks=0;
      for (let i=0;i<R.beats;i++) {
        for (const e of S.melody(i,w,p,rec)) {
          assert(e.hz>0 && e.rooms>0 && e.level>0);
          if (e.voice==='stick') clicks++;
          if (e.voice==='bell') bells.push(i);
        }
      }
      assert.equal(clicks,12);
      assert.deepEqual(bells,[...rec.heard].flatMap((b,j)=>b==='?'?[]:[28*j+13+p]));
    }
    assert.equal(distinct.size,p===2||p===3?64:p===4?2:1);
  }
}
console.log('All worlds follow the observable readings');
