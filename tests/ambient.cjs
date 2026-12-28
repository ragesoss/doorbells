// This test deliberately uses the public single-note API from a served page.
// Run with a loopback or Pages root URL as the first argument.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const root=process.argv[2];
if (!root) throw Error('Supply the URL of a served Doorbells directory');
const endpoint='https://ragesoss.github.io/mode-collapse/notes-1.js';

async function check(engine) {
  const browser=await engine.launch({args:engine===chromium?['--mute-audio']:[]});
  try {
    const errors=[];
    async function page() {
      const p=await browser.newPage({viewport:{width:880,height:680}});
      p.on('pageerror',error=>errors.push(String(error)));
      await p.addInitScript(()=>{
        const connect=AudioNode.prototype.connect;
        AudioNode.prototype.connect=function(dest,...args) {
          if (dest===this.context.destination && this.context instanceof AudioContext) {
            const mute=new GainNode(this.context,{gain:0});
            connect.call(mute,dest);
            return connect.call(this,mute,...args);
          }
          return connect.call(this,dest,...args);
        };
      });
      return p;
    }
    // Force a module failure, and separately cancel a start in flight.
    for (const cancel of [false,true]) {
      const test=await page();
      let release;
      const pending=new Promise(r=>{release=r;});
      await test.route(endpoint,async route=>{
        if (cancel) await pending;
        await route.abort();
      });
      await test.goto(new URL('listen.html',root).href);
      const request=test.waitForRequest(endpoint,{timeout:8000});
      await test.click('#play');
      await request;
      if (cancel) {
        await test.click('#play');
        release();
        await test.waitForTimeout(350);
        assert(await test.evaluate(()=>session===null && typeof bank==='undefined'));
        assert.equal(await test.getAttribute('#play','aria-busy'),null);
      } else {
        await test.waitForFunction(()=>session?.current?.pos>0);
        assert(await test.evaluate(()=>!session.band.synth && Object.keys(session.band.samples).length===29));
        assert.match(await test.textContent('#engine'),/Local/);
        await test.click('#play');
      }
      await test.close();
    }
    const p=await page(), requests=[];
    p.on('request',req=>requests.push(req.url()));
    await p.goto(root);
    assert(!requests.includes(endpoint));
    await p.click('#play');
    await p.waitForFunction(()=>session?.band?.world,null,{timeout:18000});
    assert.equal(await p.textContent('#engine'),'Live · Mode Collapse synth');
    assert(requests.includes(endpoint));
    const measured=await p.evaluate(async()=>{
      const api=await import(Ambient.url);
      const ids=Object.keys(Ambient.patches);
      const notes=ids.map((id,i)=>{
        const hz=['sub','soft','fifths','upright','moog'].includes(id)?98:id==='kick'?54:330;
        return Ambient.notes(worlds.home,.52,id,hz,i,.25,0,{dry:true,span:.7})[0];
      });
      if (!notes.every(n=>api.voices.some(v=>v.name===n.voice&&!v.recorded)))
        throw Error('Missing synth patch');
      const a=await api.render(notes), b=await api.render(notes);
      const x=a.getChannelData(0), y=b.getChannelData(0);
      if (!x.every((v,i)=>v===y[i] && Number.isFinite(v))) throw Error('Nondeterministic notes');
      return notes.filter((n,i)=>x.subarray(i*a.sampleRate,(i+1)*a.sampleRate)
        .some(v=>Math.abs(v)>.0001)).map(n=>n.voice);
    });
    assert.equal(new Set(measured).size,29);
    // Observe the real worklet before the muted sink. The same context
    // and synth must also sound after suspend/resume.
    await p.evaluate(()=>{window.initialSynth=session.band.synth;});
    for (let i=0;i<2;i++) {
      if (i) {
        await p.click('#play');
        await p.waitForFunction(()=>session?.band?.world);
      }
      assert(await p.evaluate(()=>session.band.synth===window.initialSynth));
      await p.evaluate(()=>{
        const meter=session.ctx.createAnalyser();
        session.band.output.connect(meter);
        window.signal=()=>{
          const x=new Float32Array(meter.fftSize);
          meter.getFloatTimeDomainData(x);
          return x.some(v=>Math.abs(v)>.001);
        };
      });
      await p.waitForFunction(()=>window.signal(),null,{timeout:5000});
      await p.click('#play');
      await p.waitForFunction(()=>window.initialSynth.output.context.state==='suspended');
    }
    assert(!requests.some(url=>url.includes('/doorbells/voices.js')||url.includes('/recordings/')||
      url.startsWith(new URL('voices.js',root).href)));
    await p.close();

    assert.deepEqual(errors,[]);
    console.log(engine.name(),'29 deterministic voices, live output, resume, fallback and cancellation passed');
  } finally {await browser.close();}
}
(async()=>{await check(chromium);await check(webkit);})().catch(e=>{console.error(e);process.exitCode=1;});
