const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const url=process.argv[2]||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;
(async()=>{
  for (const engine of [chromium,webkit]) {
    const browser=await engine.launch({args:engine===chromium?['--mute-audio']:[]});
    try {
      const p=await browser.newPage({viewport:{width:320,height:580},hasTouch:true});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(url);
      await p.tap('.studies summary');
      const links=await p.locator('.studies a').evaluateAll(as=>as.map(a=>a.hash));
      await p.tap('.studies nav a:first-child');
      await p.waitForSelector(links[0]+':visible');
      const pages=await p.locator('main section').evaluateAll(list=>list.map(el=>'#'+el.id));
      assert.deepEqual([...links].sort(),[...pages].sort());
      for (const [width,height] of [[320,580],[390,844],[630,720],[1024,768]]) {
        await p.setViewportSize({width,height});
        for (const id of links) {
          await p.click('#shelf summary');
          await p.click('#shelf a[href="'+id+'"]');
          await p.waitForSelector(id+':visible');
          assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth && !session && !shelf.open),id+' '+width);
        }
        await p.click('#nextStudy');
        await p.waitForSelector(pages[(pages.indexOf(links.at(-1))+1)%pages.length]+':visible');
        await p.click('#prevStudy');
        await p.waitForSelector(links.at(-1)+':visible');
      }
      assert.deepEqual(errors,[]);
      console.log(engine.name(),'Explore and '+pages.length+' studies passed at four sizes');
    } finally { await browser.close(); }
  }
})().catch(e=>{console.error(e);process.exitCode=1});
