// Uniform counting over legal words, including the last move to the exit.
'use strict';
const Choir=(()=>{
  const length=12;
  const key=r=>r.x+','+r.y;
  let library;
  function paths() {
    if(!library) library=Ear.words(length).map(word=>{
      const path=Ear.path(word);
      return {word,path,exit:key(path.at(-1))};
    });
    return library;
  }
  function census(prefix='',goal='') {
    const candidates=paths().filter(p=>p.word.startsWith(prefix));
    const exits=new Map();
    for (const {exit} of candidates) exits.set(exit,(exits.get(exit)||0)+1);
    const active=goal?candidates.filter(p=>p.exit===goal):candidates;
    const branches={L:0,R:0},edges=new Map();
    const steps=Array.from({length:length+1},()=>new Map());
    for (const {word,path} of active) {
      if(prefix.length<length) branches[word[prefix.length]]++;
      for (const [i,r] of path.entries()) {
        const here=key(r);
        if(!steps[i].has(here)) steps[i].set(here,{x:r.x,y:r.y,count:0});
        steps[i].get(here).count++;
        if (i>0) {
          const edge=[here,key(path[i-1])].sort().join(' ');
          edges.set(edge,(edges.get(edge)||0)+1);
        }
      }
    }
    return {prefix,goal,exits,active,branches,edges,steps};
  }

  function score(state,pos,w) {
    const step=pos/4;
    if (!Number.isInteger(step) || step>length) return [];
    // Pool the unisons in each half of the field. Keep the mean horizontal
    // position of each group. Squared note levels sum to one common budget.
    const groups=new Map();
    for (const {x,y,count} of state.steps[step].values()) {
      const id=y+','+Math.sign(x);
      if (!groups.has(id)) groups.set(id,{x:0,y,count:0});
      const g=groups.get(id);
      g.x+=x*count;
      g.count+=count;
    }
    return Array.from(groups.values(),g=>{
      const x=g.x/g.count,final=step===length;
      const voice=final?'bell':x>0?w.lead:w.arp;
      return {voice,hz:pitch(g.y-1,w),pan:x/7,
        level:(final ? .19 : .177)*Math.sqrt(g.count/state.active.length),
        rooms:final?15:5,options:{dry:!final}};
    });
  }
  return {length,census,score};
})();
