const {chromium, webkit} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const url = process.argv[2] || pathToFileURL(path.resolve(__dirname,'../docs/listen.html')).href;

async function check(engine, width, height) {
  const browser = await engine.launch({args:engine===chromium?['--mute-audio']:[]});
  try {
    const p = await browser.newPage({viewport:{width,height},hasTouch:true});
    const errors=[];
    p.on('pageerror', e=>errors.push(String(e)));
    await p.addInitScript(()=>{
      const original=window.AudioContext;
      window.AudioContext=class extends original {
        constructor(...args) {
          super(...args);
          window.contexts=(window.contexts||0)+1;
        }
      };
      // Keep real audio processing, but replace the final speakers with a silent sink.
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(to,...args){
        if(to===this.context.destination && this.context instanceof window.AudioContext){
          const mute=this.context.createGain();
          mute.gain.value=0;
          connect.call(mute,to);
          return connect.call(this,mute,...args);
        }
        return connect.call(this,to,...args);
      };
    });
    await p.goto(url);
    await p.addScriptTag({path:path.resolve(__dirname,'render.js')});
    await p.waitForFunction(()=>typeof Studies!=='undefined');
    const client='#bits button:first-child';
    await p.click(client);
    await p.click('#minus');
    assert.equal(await p.textContent('#heard'),'??????');
    assert.equal(await p.textContent('#count'),'64 possible messages');
    await p.click('#plus');
    assert.equal(await p.textContent('#heard'),'001101');
    await p.click('#reset');
    assert.equal(await p.textContent('#heard'),'101101');
    await p.click('#help');
    assert(await p.isVisible('dialog'));
    await p.keyboard.press('Escape');
    assert.equal(await p.evaluate(()=>window.contexts||0),0);
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await p.click('#play');
    await p.waitForFunction(()=>session?.current?.pos>1);
    assert.equal(await p.evaluate(()=>!!session.band.synth),!url.startsWith('file:'),'wrong audio source');
    await p.click('#plus');await p.click('#plus');
    assert.equal(await p.textContent('#heard'),'?????1');
    await p.selectOption('#world','dub');
    await p.waitForFunction(()=>session?.band?.world===worlds.dub);
    await p.click('#rewind');
    await p.waitForFunction(()=>session?.current?.pos>=0);
    await p.click('#play');
    assert(await p.evaluate(()=>session===null));
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.click('#play');
    assert(!(await p.isVisible('#melody .needle')));
    await p.click('#reset');
    await p.click('#shelf summary');
    await p.click('nav a[href="#duet"]');
    await p.waitForSelector('#duet:visible');
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    assert.equal(await p.textContent('#differences'),'0 of 168 visits differ');
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.click('#play');
    await p.waitForFunction(()=>session?.current?.pos>1);
    await p.click('#only');
    assert.match(await p.textContent('#meaning'),/Silence/);
    for (const [mode,count] of Object.entries({center:0,turns:24,rooms:12,retries:6})) {
      await p.click('[data-mode="'+mode+'"]');
      assert.equal(await p.textContent('#differences'),count+' of 168 visits differ');
      await p.waitForFunction(mode=>session?.source===mode+'true',mode);
    }
    await p.click('#left button:first-child');
    assert.equal(await p.textContent('#differences'),'5 of 168 visits differ');
    await p.click('#right button:first-child');
    assert.equal(await p.textContent('#differences'),'6 of 168 visits differ');
    await p.click('#help');
    assert(await p.isVisible('#duetHelp'));
    await p.keyboard.press('Escape');
    await p.click('#shelf summary');
    await p.click('nav a[href="#melody"]');
    await p.waitForFunction(()=>session?.source==='phase2');
    await p.click('#play');
    const levels=await p.evaluate(async()=>{
      const tests=[];
      for (const world of Object.values(worlds)) {
        const tick=Studies.tick(world), end=Recovery.beats*tick;
        const rate=24000,ctx=new OfflineAudioContext(2,Math.ceil(rate*(end+1)),rate);
        const band=testBand(ctx,1);
        for (let step=0;step<Recovery.beats;step++)
          Studies.play(band,world,step*tick,Studies.melody(step,world,2,Recovery.phases[2][45]));
        band.output.gain.setTargetAtTime(0,end,.03);
        const audio=await band.render();
        let peak=0,sum=0,tail=0;
        for (let c=0;c<2;c++) {
          const x=audio.getChannelData(c);
          for (let i=0;i<x.length;i++) {
            peak=Math.max(peak,Math.abs(x[i]));sum+=x[i]**2;
            if(i>rate*(end+.8))tail=Math.max(tail,Math.abs(x[i]));
          }
        }
        tests.push({world:world.name,peak,rms:Math.sqrt(sum/(audio.length*2)),tail});
      }
      return tests;
    });
    for(const l of levels) assert(l.peak>.03 && l.peak<.95 && l.rms>.005 && l.tail<.0001,JSON.stringify(l));
    const checks=await p.evaluate(async()=>{
      const R=Recovery, w=worlds.home, unit=Studies.tick(w);
      async function render(score) {
        const ctx=new OfflineAudioContext(2,Math.ceil(24000*unit*R.beats),24000);
        const band=testBand(ctx,.8);
        for (let i=0;i<R.beats;i++) Studies.play(band,w,i*unit,score(i));
        const out=await band.render();
        return [out.getChannelData(0),out.getChannelData(1)];
      }
      const equal=(x,y)=>x.every((v,i)=>v===y[i]);
      const tests={};
      const a=await render(i=>Studies.melody(i,w,1,R.phases[1][45]));
      const b=await render(i=>Studies.melody(i,w,1,R.phases[1][18]));
      // Summation order may vary even for a rerender of the same input.
      // Test the events exactly, and the samples to -120 dBFS.
      tests.hiddenEvents=Array.from({length:R.beats},(_,i)=>
        JSON.stringify(Studies.melody(i,w,1,R.phases[1][45]))===
        JSON.stringify(Studies.melody(i,w,1,R.phases[1][18]))).every(Boolean);
      tests.hidden=a.every((v,c)=>v.every((x,i)=>Math.abs(x-b[c][i])<1e-6));
      for (const mode of ['radius','center','turns','rooms','retries']) {
        const rows=Studies.compare(R.routes[45],R.routes[18],mode);
        const [left,right]=await render(i=>Studies.duet(i,w,mode,rows[i],true));
        const silent=mode==='radius'||mode==='center';
        const peak=left.reduce((a,x,i)=>Math.max(a,Math.abs(x),Math.abs(right[i])),0);
        tests[mode]=silent ? peak===0 : peak>.01 && peak<.95 && !equal(left,right);
        if (silent) {
          const [l,r]=await render(i=>Studies.duet(i,w,mode,rows[i],false));
          tests[mode+'Unison']=l.some(v=>Math.abs(v)>.01) && l.every((v,i)=>Math.abs(v-r[i])<.000001);
        }
      }
      return tests;
    });
    assert(Object.values(checks).every(Boolean),JSON.stringify(checks));
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'hidden audio, unison and all five difference mixes verified');
    console.log(engine.name(),width,'melody passed',levels.map(l=>l.peak.toFixed(3)));
  } finally {await browser.close();}
}
(async()=>{
  await check(chromium,1060,700);
  await check(webkit,320,580);
})().catch(e=>{console.error(e);process.exitCode=1;});
