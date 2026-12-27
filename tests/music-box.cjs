const assert=require('node:assert/strict');
module.exports=async function checkBox(p,ready){
  await p.evaluate(()=>{location.hash='lock';});
  await p.waitForSelector('#lock:visible');
  assert(await p.evaluate(()=>session===null));
  const label=()=>p.textContent('#lockStatus');
  const rotate=()=>p.locator('#lockRack>div:first-child .lock-strip').getAttribute('aria-label');
  const first=await rotate();
  const box=await p.locator('#lockDial').boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2,r=box.width*.34;
  await p.mouse.move(x,y-r);await p.mouse.down();
  for(let j=1;j<=8;j++)await p.mouse.move(x+r*Math.sin(j*Math.PI/32),y-r*Math.cos(j*Math.PI/32));
  await p.mouse.up();
  assert.equal(await rotate(),'Beats 1, 4, 7');
  await p.tap('#lockRack>div:first-child button:first-child');
  assert.equal(await rotate(),first);
  const opening=[3,6,11];
  for(const [j,n] of [8,12,16].entries()){
    if(j)await p.click('#lockTabs button:nth-child('+(j+1)+')');
    else await p.click('#play');
    await p.waitForFunction(n=>document.querySelectorAll('.lock-label').length===n,n);
    await ready();
    assert.equal(await p.locator('.lock-stone').count(),n);
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    assert.match(await p.textContent('#lockCredit'),/Sage Ross/);
    const render=async linked=>p.evaluate(async n=>{
      const api=await import(Ambient.url),beats=piece.list();
      const events=[],owners=[];
      let time=0;
      for(let i=0;i<n;i++){
        const segment=piece.playBeat(beats[i],i);
        owners.push(segment.players.length);
        for(const e of segment.events){
          if(!Number.isFinite(e.gain)||e.start<0||e.start>=segment.duration)throw Error('Beat timing or gain');
          events.push({...e,start:time+e.start});
        }
        time+=segment.duration;
      }
      const audio=await api.render(events,{sampleRate:24000,duration:time});
      const peak=c=>audio.getChannelData(c).reduce((a,x)=>Math.max(a,Math.abs(x)),0);
      return {owners,peaks:[peak(0),peak(1)],pad:events.some(e=>e.why?.part==='pad')};
    },n).then(result=>{
      assert.equal(result.owners.every(v=>v===1),linked);
      assert.equal(result.pad,linked);
      assert(result.peaks.every(x=>x>.01&&x<.99),JSON.stringify(result));
      console.log(n,linked?'open':'closed',result.peaks);
    });
    await render(false);
    await p.evaluate(()=>{window.lockSession=session;});
    if(j===0){
      await p.tap('#lockWind');
      await p.waitForSelector('#lock.unlatched');
    }else{
      for(let i=0;i<opening[j];i++)await p.tap('#lockHint');
    }
    assert.match(await label(),/Linked/);
    assert(await p.evaluate(()=>session===window.lockSession));
    assert.equal(await p.locator('.lock-label.empty,.lock-label.crowded').count(),0);
    await render(true);
    if(j===0){
      const prev=await rotate();
      await p.waitForFunction(prev=>document.querySelector('.lock-strip').getAttribute('aria-label')!==prev,prev,{timeout:7000});
    }
    await p.click('#lockWind');
    assert.match(await p.textContent('#lockWind'),/Auto-turn/);
    const prev=await rotate();
    await p.tap('#lockRack>div:nth-child(2) button:last-child');
    assert.notEqual(await rotate(),prev);
    assert.equal(await p.locator('.lock-label.empty,.lock-label.crowded').count(),0);
    await p.click('#rewind');
    await p.waitForFunction(()=>session.current===0);
    await p.evaluate(()=>{delete window.lockSession;});
  }
  assert.equal(await p.locator('#lockTabs button.complete').count(),3);
  await p.click('#lockHint');
  assert.doesNotMatch(await label(),/Linked/);
  await p.click('#reset');
  assert(await p.evaluate(()=>!session));
};
