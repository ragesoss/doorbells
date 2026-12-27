// The final move leaves the last room and is excluded from the disk.
// Distinct exits after the same final room are a single musical ending.
'use strict';
const Last=(()=>{
  const puzzles=[
    'LLRLLRLLRLRLLR','LLRLRLLRLRLLRL','LLRLLRLRRLRRLR',
    'LRLRRLLRRLRRLR','LLRLLRLLRRLRLL','LLRLLRLRLRLRLR',
    'LLRLLRLLRLRRL','LRLRRLRLRRLRR','LLRLLRRLLRLLR',
    'LLRLLRLRRLRLR','LLRLRLRLRLRLR','LRRLLRLRLLRLL',
    'LLRLRLRLLRLL','LLRLRLRLRRLR','LLRLLRRLLRRL',
    'LLRLLRLRLRLR','LRLRLRLRRLRR','LLRLRRLLRLLR'
  ].map((s,i)=>i%3===1?s.replace(/[LR]/g,c=>c==='L'?'R':'L'):s);

  function analyze(prefix){
    const at=prefix.length+1,remaining=16-at;
    const endings=[];
    // Try both doors recursively. Discard an ending without a legal exit.
    function complete(word) {
      const path=Ear.path(word);
      if(!path)return;
      if(word.length<15){complete(word+'L');complete(word+'R');return;}
      const exits=['L','R'].filter(c=>Ear.path(word+c)).map(c=>Ear.path(word+c).at(-1));
      if (!exits.length) return;
      const disks=Recovery.history(path);
      const rings=disks.map((d,i)=>i>0 && d.r2>disks[i-1].r2);
      endings.push({path,disks,rings,exits,suffix:word.slice(at-1),grows:rings.slice(at).some(Boolean)});
    }
    complete(prefix);
    const count=endings.filter(e=>e.grows).length;
    const answer=count===0?'never':count===endings.length?'always':'some';
    return {prefix,at,remaining,endings,count,answer};
  }

  function score(card,selected,pos,w) {
    const i=pos/4;
    if(!Number.isInteger(i) || i>=16 || (selected===null && i>=card.at))return [];
    const {rings,path,disks}=card.endings[selected??0];
    const out=[{voice:w.arp,hz:pitch(path[i].y-2,w),pan:path[i].x/10,level:.125,rooms:4,options:{dry:true}}];
    if(rings[i])out.push({voice:'bell',hz:pitch(Math.round(2*Math.sqrt(disks[i].r2)),w),
      level:i>=card.at ? .21 : .14,pan:0,rooms:7,options:{dry:true}});
    return out;
  }
  return {puzzles,analyze,score};
})();
