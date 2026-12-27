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
    await p.click('#shelf summary');
    await p.click('nav a[href="#waltz"]');
    await p.waitForSelector('#waltz:visible');
    await p.click('#play');await ready();
    assert.equal(await p.locator('#forkChart button').count(),14);
    const tips=()=>p.textContent('#forkTip');
    const rows=()=>p.evaluate(()=>Array.from({length:4},(_,i)=>Array.from(document.querySelectorAll('#forkChart button'),
      b=>b.querySelectorAll('i')[i].classList.contains('different')?'1':'0').join('')));
    const initial=await rows();
    assert.equal(initial[0],'00011000000000');
    assert.equal(initial[1],'00011111111000');
    assert.equal(initial[2],'00011111111111');
    assert.equal(initial[3],'00011111111111');
    assert.match(await tips(),/One map position/);
    await verifyAudio();
    await p.click('#forkListen button[value=delta]');
    const checkDifference=async()=>{
      const flags=(await rows())[3];
      const audible=await p.evaluate(()=>piece.list().map(t=>t.events.length?'1':'0').join(''));
      assert.equal(flags,audible);
      assert(await p.evaluate(()=>piece.list().every(t=>t.duration===9.6 && t.events.every((e,k)=>
        e.start>=0 && e.start<t.duration && (!k||t.events[k-1].start<=e.start)))));
    };
    await checkDifference();
    await p.selectOption('#forkTake','Silent gap');await ready();
    assert.equal(new URL(p.url()).hash,'#waltz/silent');
    const silent=await rows();
    assert.equal(silent[1],'00011111111111');
    assert.equal(silent[3],'00011111000000');
    assert.match(await tips(),/Silence.*identical notes/);
    await checkDifference();
    // Render the isolated bands starting at the same silent-gap phrase.
    const channels=[];
    for(const channel of ['left','right']){
      await p.click('#forkListen button[value='+channel+']');
      channels.push(await p.evaluate(async()=>{
        const api=await import(Ambient.url),t=piece.list()[8];
        const audio=await api.render(t.events,{sampleRate:24000,duration:t.duration});
        const samples=audio.getChannelData(0);
        if(!samples.some(x=>Math.abs(x)>.001))throw Error('No lead');
        if(!window.previousSide){window.previousSide=samples;return true;}
        return samples.length===window.previousSide.length && samples.every((x,i)=>x===window.previousSide[i]);
      }));
    }
    assert.deepEqual(channels,[true,true]);
    await p.click('#forkListen button[value=delta]');
    await p.selectOption('#forkTake','Reunion');await ready();
    const reunion=await rows();
    assert.equal(reunion[2],'00011111110000');
    assert.match(await tips(),/exactly the same settings/);
    await checkDifference();
    await p.selectOption('#forkTake','Still apart');await ready();
    assert.equal((await rows())[3],'00011111111111');
    await checkDifference();
    await p.click('#forkChart button:last-of-type');
    await p.waitForFunction(()=>session.current===13);
    await p.click('#forkListen button[value=both]');
    await verifyAudio();
    await p.click('#reset');
    assert(await p.evaluate(()=>!session && piece.index===11));
    await p.click('#shelf summary');
    await p.click('nav a[href="#fiddler"]');
    await p.waitForSelector('#fiddler:visible');
    await p.click('#play');await ready();
    await p.click('#bowMatch');
    await p.click('#bowSolo');
    assert(await p.evaluate(()=>piece.list().every(t=>t.events.length===0)));
    await p.goto(url+'#waltz/silent');
    await p.waitForFunction(()=>piece===pieces.waltz && piece.index===8);
    assert(await p.evaluate(()=>!session));
    console.log(engine.name(),'Waltz and fiddler passed');
    await require('./music-box.cjs')(p,ready);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
(async()=>{await check(chromium,1100,740);await check(webkit,320,580);})().catch(e=>{console.error(e);process.exitCode=1;});
