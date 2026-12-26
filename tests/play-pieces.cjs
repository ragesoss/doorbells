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
    p.on('console',m=>{if (m.type()==='warning' || m.type()==='error') console.warn(m.text());});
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
    await p.click('#directions button[value=back]');
    assert.equal(await p.evaluate(()=>window.contexts||0),0);
    await p.click('#play');
    await p.waitForFunction(()=>session?.current?.pos>2);
    assert.equal(await p.evaluate(()=>!!session.band.synth),!url.startsWith('file:'));
    await p.click('#directions button[value=both]');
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
    await p.click('#shelf summary');
    await p.click('nav a[href="#ear"]');
    await p.waitForSelector('#ear:visible');
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await p.click('#leftTurn');
    await p.keyboard.press('l');
    await p.click('#leftTurn');
    assert.match(await p.textContent('#result'),/visited/);
    await p.click('#undo');
    await p.click('#clue');
    assert.match(await p.textContent('#result'),/Turn/);
    for(const n of [4,7,10]) {
      await p.selectOption('#steps',String(n));
      await p.click('#another');
      // Solve solely from the played pitches, then compare the two scores.
      const call=await p.evaluate(()=>Array.from({length:piece.length},(_,i)=>piece.score(i,worlds.home)));
      assert.equal(await p.locator('#guess button:disabled').count(),n);
      for (const [e] of call) if (e) await p.click(e.hz<400?'#leftTurn':'#rightTurn');
      assert.match(await p.textContent('#result'),/found the exit/);
      await p.click('#listenTo button[value=mine]');
      assert.deepEqual(await p.evaluate(()=>Array.from({length:piece.length},(_,i)=>piece.score(i,worlds.home))),call);
      await p.click('#guess button:first-child');
      assert.equal(await p.locator('#guess button:disabled').count(),n);
    }
    await p.click('#play');
    await p.waitForFunction(()=>session?.current?.pos>=1);
    await p.click('#another');
    await p.waitForFunction(()=>session?.current?.pos>=1);
    await p.click('#play');
    await render('ear');
    await p.click('#shelf summary');
    await p.click('nav a[href="#precision"]');
    await p.waitForSelector('#precision:visible');
    const count=()=>p.locator('#precisionLine .on').count();
    assert.equal(await count(),32);
    await p.click('#more');
    assert.equal(await count(),64);
    assert.match(await p.textContent('#roomCount'),/32 extra/);
    assert((await render('precision')).stereo);
    await p.click('#extras');
    assert.equal(await count(),32);
    await p.click('#more');
    assert.equal(await count(),0);
    assert(await p.evaluate(()=>Array.from({length:piece.length},(_,i)=>piece.score(i,worlds.home)).flat().length===0));
    await p.click('#fewer');
    await p.selectOption('#rule','down');
    assert.equal(await count(),0);
    await p.click('#shortcuts button[value="71"]');
    assert.equal(await count(),32);
    await p.selectOption('#rule','up');
    assert.equal(await count(),32);
    await p.selectOption('#rule','nearest');
    assert.equal(await count(),0);
    await p.click('#shortcuts button[value="53"]');
    await p.click('#play');
    await p.waitForFunction(()=>session?.source==='2024-true' && session.current?.pos>1);
    await p.click('#shortcuts button[value="73"]');
    await p.waitForFunction(()=>session?.source==='1992-true');
    await p.click('#reset');
    assert.equal(await p.inputValue('#digits'),'71');
    assert.equal(await count(),32);
    assert(await p.evaluate(()=>session===null && document.body.scrollWidth<=innerWidth));
    await p.click('#help');
    assert(await p.isVisible('#precisionHelp'));
    await p.keyboard.press('Escape');
    await p.click('#shelf summary');
    await p.click('nav a[href="#choir"]');
    await p.waitForSelector('#choir:visible');
    assert.equal(await p.textContent('#walksLeft'),'452 walks');
    assert.equal(await p.locator('#exits button:enabled').count(),48);
    assert((await render('choir')).stereo);
    await p.tap('#exits button[value="0,6"]');
    assert.equal(await p.textContent('#walksLeft'),'20 walks');
    await p.click('#branchL');
    assert.equal(await p.textContent('#walksLeft'),'10 walks');
    await p.click('#takeBack');
    await p.tap('#exits button[value="6,6"]');
    assert.equal(await p.textContent('#walksLeft'),'1 walk');
    assert(await p.isDisabled('#branchL'));
    await p.click('#unpin');
    await p.click('#solo');
    assert.equal(await p.locator('#prefix button:enabled').count(),12);
    await p.click('#prefix button:first-child');
    assert.equal(await p.textContent('#walksLeft'),'452 walks');
    await p.click('#play');
    await p.waitForSelector('#singers circle');
    await p.tap('#exits button[value="0,6"]');
    await p.waitForFunction(()=>session?.source==='|0,6');
    await p.click('#startPaths');
    await p.waitForFunction(()=>session?.source==='|');
    await p.click('#play');
    await p.click('#shelf summary');
    await p.click('nav a[href="#organ"]');
    await p.waitForSelector('#organ:visible');
    assert.equal(await p.locator('#outline option').count(),74);
    assert.equal(await p.textContent('#area'),'35.01% filled');
    assert((await render('organ')).stereo);
    await p.click('#layer [value=gaps]');
    await p.selectOption('#outline','1');
    assert.equal(await p.textContent('#emptyCount'),'0 gap samples');
    assert(await p.evaluate(()=>Array.from({length:piece.length},(_,i)=>piece.score(i,worlds.home)).flat().length===0));
    await p.selectOption('#outline','2');
    assert.equal(await p.textContent('#emptyCount'),'15 gap samples');
    await p.tap('#roll');
    assert.equal(await p.textContent('#holdRay'),'Resume sweep');
    await p.focus('#roll');
    await p.keyboard.press('End');
    assert.equal(await p.getAttribute('#roll','aria-valuenow'),'64');
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.getAttribute('#roll','aria-valuenow'),'1');
    await p.click('#play');
    await p.waitForFunction(()=>session?.source?.endsWith('held'));
    await p.click('#holdRay');
    await p.waitForFunction(()=>session?.source?.endsWith('moving'));
    await p.click('#reset');
    assert.equal(await p.inputValue('#outline'),'0');
    await p.click('#shelf summary');
    await p.click('nav a[href="#mend"]');
    await p.waitForSelector('#mend:visible');
    for (const [card,par] of [[0,1],[12,2],[35,3]]) {
      await p.selectOption('#card',String(card));
      await p.waitForFunction(n=>document.querySelectorAll('#flips button').length===n,6+2*par);
      for (let j=0;j<par;j++) {
        await p.click('#tip');
        await p.click('#flips .marked');
      }
      assert.match(await p.textContent('#verdict'),/Perfect/);
      assert.equal(await p.locator('#flips [aria-pressed=true]').count(),par);
      assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    }
    await render('mend');
    await p.click('#play');
    await p.waitForFunction(()=>session?.current?.pos>=1);
    await p.click('#restore');
    await p.click('#nextCard');
    await p.waitForFunction(()=>location.hash==='#mend/1' && session?.current?.pos>=1);
    await p.click('#nextCard');
    await p.waitForFunction(()=>location.hash==='#mend/2' && session?.current?.pos>=1);
    await p.click('#play');
    await p.reload();
    await p.waitForSelector('#mend:visible');
    assert.equal(await p.inputValue('#card'),'1');
    assert.equal(await p.evaluate(()=>window.contexts||0),0);
    await p.click('#shelf summary');
    await p.click('nav a[href="#melody"]');
    await p.waitForSelector('#melody:visible');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
(async()=>{await check(chromium,1100,740);await check(webkit,320,600);})().catch(e=>{console.error(e);process.exitCode=1;});
