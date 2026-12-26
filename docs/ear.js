// A word of n turns visits n rooms and then exits. Neither gate may
// coincide with a visited square. The entry point is one step south.
'use strict';
const Ear=(()=>{
  function path(word) {
    const rooms=Recovery.trace(word+'L');
    const seen=new Set(['0,-1']);
    for (const r of rooms) {
      const key=r.x+','+r.y;
      if (seen.has(key)) return null;
      seen.add(key);
    }
    return rooms;
  }
  const choices=new Map();
  function words(n) {
    if (!choices.has(n)) {
      const result=[];
      for (let i=0;i<2**n;i++) {
        const word=i.toString(2).padStart(n,'0').replaceAll('0','L').replaceAll('1','R');
        if (path(word)) result.push(word);
      }
      choices.set(n,result);
    }
    return choices.get(n);
  }
  function pick(n,previous) {
    const candidates=words(n).filter(w=>w!==previous);
    return candidates[Math.floor(Math.random()*candidates.length)];
  }
  function tone(turn,w) {
    const left=turn==='L';
    return {voice:w.arp,hz:pitch(left?0:w.scale.length-1,w),rooms:4,
            level:.22,pan:left?-.32:.32,options:{dry:true}};
  }
  function score(word,pos,w) {
    const i=pos/4;
    if (!Number.isInteger(i) || i>=word.length) return [];
    return [tone(word[i],w)];
  }
  return {path,words,pick,tone,score};
})();
