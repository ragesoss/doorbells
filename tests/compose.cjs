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
    await p.goto(url+'#clock');
    await p.waitForSelector('#clock:visible');
    assert(!requested.some(a=>a.startsWith(origin)));
    assert.equal(await p.locator('#passes .loose').count(),8);
    await p.click('#play');
    await p.click('#play');
    assert(await p.evaluate(()=>!session));
    await p.click('#play');await ready();console.log('Ready');
    assert(await p.evaluate(()=>piece.list().every((t,i)=>t.index===i && t.credit.text.includes('Sage Ross') && !t.voices.length && t.fidelity===(Math.floor(i/4)%2 ? .24 : .94))));
    assert.deepEqual(await p.evaluate(()=>piece.list().slice(0,4).map(t=>t.duration)),[6,6,6,9]);
    await verifyAudio();
    await p.click('#passes>div:nth-child(2) button:first-of-type');
    await p.waitForFunction(()=>session.current===4);
    await p.click('#restartClock');
    assert.equal(await p.locator('#passes .loose').count(),0);
    await p.click('#clockPath button:nth-child(3)');
    assert.equal(await p.locator('#passes .loose').count(),16);
    console.log('Switching tune'); await p.selectOption('#clockTune','Mode Collapse');
    await ready();
    assert(await p.evaluate(()=>piece.list().every(p=>p.tune==='Mode Collapse')));
    await p.click('#reset');
    assert.equal(await p.locator('#passes .loose').count(),8);
    await p.click('#shelf summary');
    await p.click('nav a[href="#fiddler"]');
    await p.waitForSelector('#fiddler:visible');
    await p.click('#play');await ready();
    assert(await p.evaluate(()=>piece.list()[1].different>0 && piece.list().length===8));
    await verifyAudio();
    await p.click('#bowSolo');
    assert(await p.evaluate(()=>piece.list().every(t=>t.events.length===t.different)));
    await p.click('#bowMatch');
    assert(await p.evaluate(()=>piece.list().every(t=>!t.events.length)));
    await p.click('#bowR button:first-child');
    assert.deepEqual(await p.evaluate(()=>piece.list().map(t=>!!t.events.length)),[false,true,false,false,false,false,false,false]);
    await p.click('#bowSolo');
    await p.click('#bowLine button:last-child');
    await p.waitForFunction(()=>session.current===7);
    await p.click('#reset');
    await p.click('#shelf summary');
    await p.click('nav a[href="#homeward"]');
    await p.waitForSelector('#homeward:visible');
    await p.click('#play');await ready();
    const song=()=>p.evaluate(()=>JSON.stringify(piece.list().map(t=>t.events)));
    const first=await song();
    assert(await p.evaluate(()=>piece.list().every(t=>t.duration===6 && t.fidelity===1 && t.voices.length===0)));
    console.log('Home',await p.textContent('#homeGap'),await p.textContent('#homeCount'));
    assert(+await p.textContent('#homeCount')>0);
    await verifyAudio();
    await p.click('#homeInspect');
    assert.equal(await p.locator('#homeDiff tr').count(),+await p.textContent('#homeCount'));
    await p.click('#homeDetails button');
    await p.click('#homeBack');await p.waitForFunction(()=>session.current===1);
    await verifyAudio();
    await p.click('#homeTurn');await ready();
    assert.equal(await p.textContent('#homeGap'),'0.000');
    assert(await p.isDisabled('#homeInspect'));
    assert.equal(await p.textContent('#homeCount'),'0');
    assert(await p.evaluate(()=>piece.list()[0]===piece.list()[1]));
    await p.press('#homeRange','ArrowLeft');await ready();
    assert.equal(await p.textContent('#homeRoom'),'Room 60');
    await p.click('#homeStart');await ready();
    assert.equal(await song()===first,true);
    await p.selectOption('#homeDice','2');await ready();
    assert.equal(await song()===first,false);
    await p.selectOption('#homeDice','1');await ready();
    assert.equal(await song()===first,true);
    await p.selectOption('#homePull','0');await ready();
    const blind=await song();
    await p.selectOption('#homePath','11');await ready();
    assert.equal(await song()===blind,true);
    await p.selectOption('#homePull','1');await ready();
    assert.equal(await song()===blind,false);
    await p.click('#reset');
    await p.click('#shelf summary');
    await p.click('nav a[href="#melody"]');
    await p.waitForSelector('#melody:visible');
    assert(await p.isVisible('#world'));
    assert(await p.evaluate(()=>!session));
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
(async()=>{await check(chromium,1100,740);await check(webkit,320,580);})().catch(e=>{console.error(e);process.exitCode=1;});
