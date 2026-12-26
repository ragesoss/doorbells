const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const root=path.resolve(__dirname,'../docs');
const R=vm.runInNewContext(fs.readFileSync(path.join(root,'recovery.js'),'utf8')+'\nRecovery;');
const reverse=R.history(R.routes[0].slice().reverse());
for (const [n,route] of R.routes.entries()) {
  assert.equal(route.length,294);
  const seen=new Set(['0,-1']);
  let dx=0,dy=1;
  for (const [i,{x,y,turn,disk,retry}] of route.entries()) {
    const key=x+','+y;
    assert(!seen.has(key));seen.add(key);
    [dx,dy]=turn==='L'?[-dy,dx]:[dy,-dx];
    if (i+1<route.length) {
      assert.equal(route[i+1].x,x+dx);assert.equal(route[i+1].y,y+dy);
    } else assert(!seen.has((x+dx)+','+(y+dy)));
    if (retry!==R.routes[0][i].retry) assert.equal((i+1-42)%28,0);
    if ((i+1-42)%28===0 && i+1>=42 && i+1<=182)
      assert.equal(Number(retry),Number(R.words[n][(i+1-42)/28]));
  }
  assert.deepEqual(R.history(route),R.disks);
  assert.deepEqual(R.history(route.slice().reverse()),reverse);
  for (let p=0;p<14;p++) {
    const read=R.phases[p][n];
    const visible=p===2||p===3;
    assert.equal(read.heard,visible?R.words[n]:p===4?'?????'+R.words[n][5]:'??????');
    assert.equal(read.count,visible?1:p===4?32:64);
    for (let j=0;j<6;j++) {
      // The displayed 14-room window must agree with the report.
      const end=42+j*28+p;
      const lit=route.slice(end-14,end).some(room=>room.retry);
      assert.equal(Number(read.report[Math.floor(end/14)-(p===0?1:0)]),Number(lit));
    }
  }
}
console.log('64 legal walks, both disk histories and 896 reports verified');
