const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','worlds','ear','strip'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
const choices=Strip.choices();
assert.equal(new Set(choices.map(c=>c.word)).size,74);
for (const [k,{word}] of choices.entries()) {
  const walk=Strip.survey(word), {grid,disk,rooms}=walk;
  assert.equal(disk.r2,k===2||k===3?10.25:10);
  if (k<4) assert.deepEqual([2,3].map(c=>grid.flat().filter(j=>j===c).length),[[103,0],[0,0],[0,15],[18,0]][k]);
  for(const [i,column] of grid.entries()) {
    // Independent point-in-square test for every sounding room.
    const a=Strip.angle(i);
    for (const [j,code] of column.entries()) {
      const r=Math.sqrt((j+.5)*disk.r2/Strip.rows);
      const x=disk.x+r*Math.cos(a),y=disk.y+r*Math.sin(a);
      assert.equal(code===1,rooms.some(s=>Math.abs(s.x-x)<.5 && Math.abs(s.y-y)<.5));
    }
    for (const mode of ['rooms','gaps','both']) {
      const all=Array.from({length:16},(_,pos)=>Strip.score(walk,mode,pos,worlds.home,i)).flat();
      assert.equal(all.length,column.filter(c=>c && (mode==='both'||(c===1)===(mode==='rooms'))).length);
      if (mode==='gaps') {
        assert(all.every(e=>e.voice==='bell' && e.pan<0 || e.voice==='kalimba' && e.pan>0));
        assert.equal(all.filter(e=>e.pan<0).length,column.filter(c=>c===2).length);
      }
    }
  }
  for(let pos=0;pos<128;pos++) {
    const score=mode=>Strip.score(walk,mode,pos,worlds.home);
    const both=score('both');
    assert.deepEqual(score('rooms'),both.filter(e=>e.voice==='arp'));
    assert.deepEqual(score('gaps'),both.filter(e=>e.voice!=='arp'));
    assert(both.every(e=>e.hz>0 && e.level>0 && e.rooms>=4));
  }
}
`,{assert});
console.log('74 walks, 75,776 sample points, solo parts and held chords verified');
