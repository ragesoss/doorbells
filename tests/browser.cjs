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
    await p.addScriptTag({path:path.resolve(__dirname,'render.js')});
    await p.waitForFunction(()=>typeof walk !== 'undefined');
    await p.tap('#hold');
    await p.touchscreen.tap(180,180);
    assert.equal(await p.evaluate(()=>window.contexts||0),0);
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await p.click('#play');
    await p.waitForFunction(()=>session?.band && session.ctx.currentTime>.08,null,{timeout:15000});
    await p.waitForFunction(()=>session.head!=null);
    assert.equal(await p.evaluate(()=>!!session.band.synth),!url.startsWith('file:'),'wrong audio source');
    assert.equal(await p.inputValue('#voice'),'colours');
    await p.touchscreen.tap(140,160);
    assert(await p.evaluate(()=>session.band.lastSlab!=null));
    await p.waitForTimeout(90);
    await p.selectOption('#voice','kalimba');
    await p.touchscreen.tap(140,160);
    assert(await p.evaluate(()=>session.band.lastTouch>=0 && session.band.lastSlab===null));
    await p.selectOption('#voice','travellers');
    await p.waitForFunction(()=>session.anchor?.snapshot?.length===3);
    const positions=await p.evaluate(()=>session.anchor.snapshot.map(p=>p.index));
    await p.waitForFunction(old=>session.anchor.snapshot.every((p,i)=>p.index!==old[i]),positions);
    const heldShape=await p.evaluate(()=>[knots,phase]);
    const start=await p.evaluate(()=>session.step);
    for (const id of ['temple','rain','glass','night','dub','house','strings','home']) {
      await p.selectOption('#world',id);
      await p.waitForFunction(id=>session.band.world===worlds[id],id,{timeout:3000});
    }
    assert.deepEqual(await p.evaluate(()=>[knots,phase]),heldShape);
    assert(await p.evaluate(start=>session.step>start && window.contexts===1,start));
    await p.touchscreen.tap(110,215);
    await p.click('#reset');
    await p.waitForTimeout(220);
    assert(await p.evaluate(()=>session.anchor.snapshot.every(p=>walk.route[p.index])));
    await p.selectOption('#voice','colours');
    await p.waitForFunction(()=>session.anchor && !session.anchor.snapshot);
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
    await p.selectOption('#voice','travellers');
    await p.click('#play');
    await p.waitForFunction(()=>session?.trio && session.step>3);
    assert(await p.evaluate(()=>session.cues.length===0 && session.head==null));
    await p.click('#play');
    for (const id of await p.evaluate(()=>Object.keys(worlds))) {
      for (const travelling of [false,true]) {
        const levels=await p.evaluate(async ({id,travelling})=>{
          const w=worlds[id], unit=duration(w), seconds=circuit*unit, rate=24000;
          const ctx=new OfflineAudioContext(2,Math.ceil(rate*(seconds+2)),rate);
          const band=testBand(ctx,1), profile=quantized(knots);
          const sounds=['bell','kalimba','vibes'], s={band};
          for (let i=0;i<circuit;i++) {
            const voice=i%16 || id!=='home' ? 'colours' : sounds[(i/16)%3];
            band.play(i,slice(i,profile,walk,w),i*unit,travelling?'travellers':voice,w);
            if (travelling) {
              s.step=i;
              s.next=i*unit;
              visitPlayers(s,walk,profile);
            }
          }
          band.output.gain.setTargetAtTime(0,seconds,.03);
          const audio=await band.render();
          let peak=0,sum=0,tail=0;
          for (let c=0;c<2;c++){
            const x=audio.getChannelData(c);
            for (let i=0;i<x.length;i++) {
              peak=Math.max(peak,Math.abs(x[i]));sum+=x[i]**2;
              if(i>rate*(seconds+1))tail=Math.max(tail,Math.abs(x[i]));
            }
          }
          return {peak,rms:Math.sqrt(sum/(2*audio.length)),tail};
        },{id,travelling});
        assert(levels.peak>.02 && levels.peak<.95 && levels.rms>.005 && levels.tail<.0001,JSON.stringify({id,levels}));
        console.log(engine.name(),width,height,id,travelling?"trio":"colours",levels.peak.toFixed(3),levels.rms.toFixed(3));
      }
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
(async()=>{
  await check(chromium,1060,640);
  await check(webkit,390,810);
})().catch(e=>{console.error(e);process.exitCode=1;});
