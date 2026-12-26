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
    await p.goto(url+'#roundtrip');
    await p.addScriptTag({path:path.resolve(__dirname,'render.js')});
    await p.waitForFunction(()=>typeof Studies!=='undefined');
    assert(await p.isVisible('#roundtrip'));
    assert.equal(await p.textContent('#outEnd'),'Settles at 53');
    await p.selectOption('#shape','11');
    assert.equal(await p.textContent('#backEnd'),'Settles at 45');
    await p.click('#kind button[value=forced]');
    assert.equal(await p.locator('#outLine .on').count(),12);
    await p.click('#ear button[value=back]');
    assert.equal(await p.evaluate(()=>window.contexts||0),0);
    await p.click('#play');
    await p.waitForFunction(()=>session?.current?.pos>2);
    assert.equal(await p.evaluate(()=>!!session.band.synth),!url.startsWith('file:'));
    await p.click('#ear button[value=both]');
    await p.click('#kind button[value=changes]');
    await p.selectOption('#shape','0');
    await p.waitForFunction(()=>session?.source==='Kitechangesboth');
    await p.click('#help');
    assert(await p.isVisible('#roundtripHelp'));
    await p.keyboard.press('Escape');
    await p.click('#reset');
    assert(await p.evaluate(()=>session===null && document.body.scrollWidth<=innerWidth));
    async function render(name) {
      const result=await p.evaluate(async name=>{
        const scene=pieces[name],w=worlds.home,tick=Studies.tick(w);
        const ctx=new OfflineAudioContext(2,Math.ceil(24000*(tick*scene.length+1)),24000);
        const band=testBand(ctx,1);
        for(let i=0;i<scene.length;i++) Studies.play(band,w,tick*i,scene.score(i,w));
        const audio=await band.render();
        const l=audio.getChannelData(0), r=audio.getChannelData(1);
        const peak=arr=>arr.reduce((a,b)=>Math.max(a,Math.abs(b)),0);
        return {left:peak(l),right:peak(r),stereo:l.some((x,i)=>Math.abs(x-r[i])>.001)};
      },name);
      assert(result.left>.01 && result.right>.01 && result.left<.95 && result.right<.95,JSON.stringify(result));
      console.log(engine.name(),name,result);
      return result;
    }
    assert((await render('roundtrip')).stereo);
    await p.click('nav a[href="#melody"]');
    await p.waitForSelector('#melody:visible');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
(async()=>{await check(chromium,1100,740);await check(webkit,320,600);})().catch(e=>{console.error(e);process.exitCode=1;});
