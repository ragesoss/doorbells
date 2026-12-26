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

const kinds={radius:0,center:0,turns:4,rooms:2,retries:1};
for(let a=0;a<64;a++) for(let b=0;b<64;b++) {
  const flips=(a^b).toString(2).split('1').length-1;
  for(const [mode,factor] of Object.entries(kinds)) {
    const rows=S.compare(R.routes[a],R.routes[b],mode);
    assert.equal(rows.filter(r=>r.different).length,flips*factor);
    for(const [i,row] of rows.entries()) {
      const events=S.duet(i,worlds.home,mode,row,true);
      if (!row.different) assert.equal(events.length,0);
      else if (mode==='retries') {
        assert.equal(events.length,1);
        assert.equal(events[0].pan<0,Boolean(row.left[0]));
      } else {
        assert.equal(events.length,2);
        assert.notEqual(events[0].hz,events[1].hz);
      }
    }
  }
}
for (const w of Object.values(worlds)) {
  for (const mode of Object.keys(kinds)) {
    const rows=S.compare(R.routes[45],R.routes[18],mode);
    rows.forEach((row,i)=>{
      const notes=S.duet(i,w,mode,row,false).filter(e=>e.pan);
      if (!row.different && notes.length) {
        assert.equal(notes.length,2);
        assert.equal(notes[0].pan,-notes[1].pan);
        assert.equal(notes[0].hz,notes[1].hz);
        assert.equal(notes[0].level,notes[1].level);
      }
    });
  }
}
console.log('All 4,096 duet pairs checked across five observers');
