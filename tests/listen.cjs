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
    assert(!(await p.isVisible('.needle')));
    await p.click('#reset');
    const levels=await p.evaluate(async()=>{
      const tests=[];
      for (const world of Object.values(worlds)) {
        const tick=Studies.tick(world), end=Recovery.beats*tick;
        const rate=24000,ctx=new OfflineAudioContext(2,Math.ceil(rate*(end+1)),rate);
        const band=new Ensemble(ctx,1);
        for (let step=0;step<Recovery.beats;step++)
          Studies.play(band,world,step*tick,Studies.melody(step,world,2,Recovery.phases[2][45]));
        band.output.gain.setTargetAtTime(0,end,.03);
        const audio=await ctx.startRendering();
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
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,'melody passed',levels.map(l=>l.peak.toFixed(3)));
  } finally {await browser.close();}
}
(async()=>{
  await check(chromium,1060,700);
  await check(webkit,320,580);
})().catch(e=>{console.error(e);process.exitCode=1;});
