const {chromium, webkit} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const url = process.argv[2] || pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;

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
    await p.waitForFunction(()=>typeof walk !== 'undefined');
    await p.tap('#hold');
    await p.touchscreen.tap(180,180);
    assert.equal(await p.evaluate(()=>window.contexts||0),0);
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await p.click('#play');
    await p.waitForFunction(()=>session?.band && session.ctx.currentTime>.08,null,{timeout:8000});
    await p.waitForFunction(()=>session.head!=null);
    assert.equal(await p.inputValue('#voice'),'colours');
    await p.touchscreen.tap(140,160);
    assert(await p.evaluate(()=>session.band.lastSlab!=null));
    await p.waitForTimeout(90);
    await p.selectOption('#voice','kalimba');
    await p.touchscreen.tap(140,160);
    assert(await p.evaluate(()=>session.band.lastTouch>=0 && session.band.lastSlab===null));
    await p.click('#play');
    assert(await p.evaluate(()=>session===null));
    await p.click('#reset');
    await p.click('#info');
    assert(await p.isVisible('#about'));
    await p.keyboard.press('Escape');
    assert(!(await p.isVisible('#about')));
    await p.emulateMedia({reducedMotion:'reduce'});
    const motion=await p.evaluate(()=>phase);
    await p.waitForTimeout(120);
    assert.equal(await p.evaluate(()=>phase),motion);
    const levels=await p.evaluate(async()=>{
      const ctx=new OfflineAudioContext(2,24000*26,24000), band=new Ensemble(ctx,.62);
      const profile=quantized(knots), sounds=['bell','kalimba','vibes'];
      for(let i=0;i<circuit;i++)band.play(i,slice(i,profile,walk),i*sixteenth,i%16 ? 'colours' : sounds[(i/16)%3]);
      band.output.gain.setTargetAtTime(0,24,.03);
      const audio=await ctx.startRendering();
      const x=audio.getChannelData(0);
      let peak=0,sum=0,tail=0;
      for (let i=0;i<x.length;i++) {
        peak=Math.max(peak,Math.abs(x[i]));sum+=x[i]**2;
        if(i>24000*25)tail=Math.max(tail,Math.abs(x[i]));
      }
      return {peak,rms:Math.sqrt(sum/x.length),tail};
    });
    assert(levels.peak>.02 && levels.peak<.95 && levels.rms>.005 && levels.tail<.0001,JSON.stringify(levels));
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,height,levels);
  } finally { await browser.close(); }
}
(async()=>{
  await check(chromium,1060,640);
  await check(webkit,390,810);
})().catch(e=>{console.error(e);process.exitCode=1;});
