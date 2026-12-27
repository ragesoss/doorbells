// An observation is one bit per bar, the compulsory-turn flag.
// The destination and number of handoffs to banjo cannot distinguish a pair.
'use strict';
const Alibi=(()=>{
  let deck;
  function cases(){
    if(deck)return deck;
    const groups=new Map(),pairs=[];
    for(const word of Ear.words(12)){
      const route=Contacts.read(word),end=route.path.at(-1);
      if(!route.links.length)continue;
      const key=[end.x,end.y,route.links.length].join(',');
      if(!groups.has(key))groups.set(key,[]);
      const previous=groups.get(key);
      for(const a of previous)pairs.push([a,route]);
      previous.push(route);
    }
    // Stable dealing order for links. Start with two very different
    // rhythms, then two different endings that sound exactly alike.
    let seed=619;
    const draw=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296);};
    for(let i=pairs.length-1;i>0;i--){
      const j=draw(i+1);
      [pairs[i],pairs[j]]=[pairs[j],pairs[i]];
    }
    const opening=['LLRLLRLRLLRR RLRRLRRLRLLR','LRLRRLRRLLRL RLLRLRRLRRLL',
      'LLRLLRLLRLRR LLRLLRLLRRLL','LLRLLRLRLLRR RRLRRLRLLRLL'];
    opening.forEach((words,i)=>{
      const j=pairs.findIndex(pair=>pair.map(r=>r.word).join(' ')===words);
      [pairs[i],pairs[j]]=[pairs[j],pairs[i]];
    });
    deck=pairs.map((routes,i)=>{
      const first=routes[0].notes.findIndex((v,j)=>v!==routes[1].notes[j]);
      const target=i<2?1-i:draw(2);
      return {routes,target,first,answer:first<0?'Both':'AB'[target]};
    });
    return deck;
  }

  async function prepare(api){
    const dobro=await api.preset('Cognitive Surrender'),tune=await api.tune(dobro);
    const banjo={...dobro,layers:{...dobro.layers,melody:{...dobro.layers.melody,voice:'Banjo'}}};
    const bars=[];
    for(const [index,p] of tune.phrases.entries()){
      const opts={index,seed:'Trade',fidelity:1,recordings:false};
      const a=await api.phrase(dobro,{...opts,parts:['melody','bass','pad']});
      const b=await api.phrase(banjo,{...opts,parts:['melody']});
      const duration=a.duration/p.bars;
      for(let i=0;i<p.bars;i++){
        const bar=events=>events.filter(e=>Math.floor((e.why.beat-p.beat)/tune.metre)===i)
          .map(e=>({...e,start:Math.max(0,e.start-duration*i)}));
        const all=bar(a.events),bed=all.filter(e=>e.why.part!=='melody');
        const leads=[all.filter(e=>e.why.part==='melody'),bar(b.events)];
        if(leads.some(line=>!line.length))throw Error('Missing player in bar '+(p.bar+i+1));
        bars.push(leads.map((line,k)=>({
          duration,events:[...bed,...line.map(e=>({...e,pan:k ? .64 : -.64}))].sort((a,b)=>a.start-b.start)
        })));
      }
    }
    return {bars,credit:tune.credit};
  }
  function play(score,number,route){
    const offset=number*4%score.bars.length;
    return route.notes.map((forced,i)=>score.bars[(offset+i)%score.bars.length][Number(forced)]);
  }
  return {cases,prepare,play};
})();
