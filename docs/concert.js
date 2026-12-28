// compose-1 returns phrases in seconds. Preserve those times all the way
// to notes-1, including pickups, swing and notes that cross a bar line.
'use strict';
const Concert=(()=>{
  const url='https://ragesoss.github.io/mode-collapse/compose-1.js';
  const parts=['melody','bass','pad','pulse','drums','texture'];
  const locks=state=>[...state.locks,'harmony.style','harmony.loop','melody.style','harmony.metre','shape.tempo'];
  const status=message=>{element('concertState').textContent=message;};
  function credit(el,name,credit) {
    const title=document.createElement('a'),license=document.createElement('a');
    title.href='https://ragesoss.github.io/mode-collapse/#'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
    title.textContent=name;
    license.href=credit?.url||'https://creativecommons.org/licenses/by/4.0/';
    license.textContent=credit?.terms||'CC BY 4.0';
    for(const a of [title,license]){a.target='_blank';a.rel='noopener';}
    el.replaceChildren(title,' · '+(credit?.text||'Composed by Sage Ross')+' · ',license);
  }
  function seek(scene,i) {
    scene.index=i;
    if (piece!==scene) return;
    if(session?.go)session.go(i);
    else scene.frame(-1,0,true);
  }
  // A seek replaces queued notes. At ordinary phrase boundaries the old
  // notes are allowed to ring, and the next starts at exactly duration.
  function run(s,scene) {
    const ctx=s.ctx,synth=s.band.synth;
    synth.output.connect(s.band.limit);
    let list,index,k,at,queue;
    // A live instrument chooses the next beat once, as it enters the
    // scheduling window. Never replace a partially scheduled beat.
    function enqueue(){
      const clip=scene.playBeat?scene.playBeat(list[index],index):list[index];
      queue.push({index,at,clip});
    }
    function fill() {
      const now=ctx.currentTime;
      while(at<now+.24) {
        const {duration,events}=queue.at(-1).clip;
        const batch=[];
        while(k<events.length && at+events[k].start<now+.24){
          const e=events[k++],start=at+e.start;
          // A string's possible ring can outlast the note intended for live playback.
          if(start>=now)batch.push({...e,start,duration:e.meant??e.duration});
        }
        if(batch.length)synth.note(batch);
        if(at+duration>=now+.24)break;
        at+=duration;k=0;
        index=(index+1)%list.length;
        enqueue();
      }
    }
    function tick(){
      if(session!==s)return;
      try { fill(); } catch(error) { playbackError(s,error); }
    }
    function frame(){
      if(session!==s)return;
      const now=ctx.getOutputTimestamp?.().contextTime||ctx.currentTime-(ctx.outputLatency||0);
      while(queue.length>1 && queue[1].at<=now)queue.shift();
      scene.index=queue[0].index;
      const elapsed=Math.max(0,now-queue[0].at);
      const second=Math.floor(elapsed);
      if(second!==s.second || scene.index!==s.current){
        s.current=scene.index;s.second=second;
        status(queue[0].clip.caption||'0:'+String(second).padStart(2,'0')+' / '+Number(list[scene.index].duration.toFixed(1))+' s');
      }
      scene.frame(scene.index,elapsed,motion.matches,queue[0].clip);
      s.frame=requestAnimationFrame(frame);
    }
    s.go=i=>{
      if(list)synth.stop();
      list=scene.list(); index=i; k=0;
      at=ctx.currentTime+Math.max(.08,(ctx.baseLatency||0)+.04);
      queue=[];enqueue();
      fill();
    };
    s.go(scene.index);
    s.timer=setInterval(tick,45);
    frame();
  }

  async function load(scene) {
    if(location.protocol==='file:' || navigator.onLine===false)throw Error('The composer needs a connection');
    let timer;
    try {
      return await Promise.race([
        import(url).then(api=>scene.prepare(api)),
        new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('The composer timed out')),45000);})
      ]);
    } finally {clearTimeout(timer);}
  }
  return {load,run,parts,locks,seek,credit,status};
})();
