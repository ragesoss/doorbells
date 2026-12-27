// Pass a Doorbells listen.html URL and optionally the local ambient-synth
// _site directory. The latter exercises both public modules from that build.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const [url,build]=process.argv.slice(2);
const origin='https://ragesoss.github.io/ambient-synth/';
async function check(engine,width,height){
  const browser=await engine.launch({args:engine===chromium?['--mute-audio']:[]});
  try{
    const p=await browser.newPage({viewport:{width,height},hasTouch:true});
    const errors=[],requested=[];
    console.log(engine.name(),'starting');
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>console.log('failed',r.url().slice(0,120),r.failure()?.errorText));
    p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,220));});
    p.on('request',r=>requested.push(r.url()));
    if(build)await p.context().route(origin+'**',route=>{
      const file=route.request().url().slice(origin.length).split('?')[0];
      if(!/^[a-zA-Z0-9/._-]+$/.test(file)||file.includes('..'))return route.abort();
      return route.fulfill({path:path.join(build,file),headers:{'Access-Control-Allow-Origin':'*'}});
    });
    await p.addInitScript(()=>{
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(to,...args){
        if(to===this.context.destination && this.context instanceof AudioContext){
          const mute=this.context.createGain();
          mute.gain.value=0;
          connect.call(mute,to);
          return connect.call(this,mute,...args);
        }
        return connect.call(this,to,...args);
      };
    });
    const ready=async()=>p.waitForFunction(()=>session?.go!==undefined && session.current!==undefined,null,{timeout:50000});
    async function verifyAudio(){
      const result=await p.evaluate(async()=>{
        const events=piece.list()[piece.index].events;
        const api=await import(Ambient.url);
        const audio=await api.render(events,{sampleRate:24000,duration:3});
        const peak=c=>audio.getChannelData(c).reduce((a,x)=>Math.max(a,Math.abs(x)),0);
        return [peak(0),peak(1)];
      });
      assert(result.every(x=>Number.isFinite(x) && x>.001),JSON.stringify(result));
      console.log(engine.name(),await p.evaluate(()=>location.hash),result);
    }
    await p.goto(url+'#alibi');
    await p.waitForSelector('#alibi:visible');
    assert(!requested.some(a=>a.startsWith(origin)));
    await p.click('#play');await ready();
    assert(await p.evaluate(()=>piece.list().length===12 && piece.list().every((t,i)=>{
      const lead=t.events.filter(e=>e.why.part==='melody');
      const name=[4,7,11].includes(i)?'Banjo':'Dobro';
      return lead.length && lead.every(e=>e.voice===name+' (model)') &&
        t.events.every((e,k)=>e.start>=0 && e.start<t.duration && (!k||t.events[k-1].start<=e.start));
    })));
    await verifyAudio();
    await p.click('#caseHint');
    await p.waitForFunction(()=>session.current===1);
    assert.match(await p.textContent('#caseCursor'),/Dobro/);
    await p.click('#caseChoices button[value=B]');
    assert.match(await p.textContent('#caseReport'),/Right!.*Bar 3/);
    await p.click('#caseListen button:first-child');
    await p.waitForFunction(()=>session.current===2);
    assert.match(await p.textContent('#caseCursor'),/Banjo/);
    await verifyAudio();
    await p.click('#caseNext');
    await p.waitForFunction(()=>location.hash==='#alibi/2');
    await p.click('#caseNext');
    await p.waitForFunction(()=>location.hash==='#alibi/3');
    await p.click('#caseChoices button[value=Both]');
    assert.match(await p.textContent('#caseReport'),/Right! Both/);
    await p.click('#caseListen button:first-child');
    const notes=await p.evaluate(()=>JSON.stringify(piece.list()));
    await p.click('#caseListen button:last-child');
    assert(await p.evaluate(notes=>JSON.stringify(piece.list())===notes,notes));
    await p.click('#reset');
    assert(await p.isVisible('#caseChoices'));
    assert(await p.evaluate(()=>!session));
    await p.goto(url+'#alibi/655');
    await p.waitForFunction(()=>document.getElementById('caseNumber').textContent==='Case 655 / 655');
    await p.click('#caseNext');
    await p.waitForFunction(()=>location.hash==='#alibi/1');
    console.log(engine.name(),'Alibi passed');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
(async()=>{await check(chromium,1100,740);await check(webkit,320,580);})().catch(e=>{console.error(e);process.exitCode=1;});
