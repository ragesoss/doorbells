'use strict';
const Fiddlers=(()=>{
  // Sample the common disk history just before each message block.
  const targets=[0,28,56,84,112,140,168,293].map(i=>{
    const progress=Math.sqrt(Recovery.disks[i].r2/Recovery.disks.at(-1).r2);
    return {energy:.29+.32*progress,brightness:.66-.42*progress};
  });
  const free=['shape.bright','shape.motion','shape.height','shape.swing','beat.chords',
    'beat.bass','beat.pulse','layers.pulse','layers.pad','layers.bass'];

  async function prepare(api){
    let state=await api.preset('Mode Collapse');
    const origin=await api.position(state),locks=api.settings.filter(s=>!free.includes(s.path)).map(s=>s.path);
    const steps=[];
    for(const [index,target] of targets.entries()){
      const options={seed:'Fiddler '+index,target,size:.55,changes:2,pull:.9,locks};
      const variants=[];
      for(const controls of [{pull:.91,density:.42},{pull:.58,density:.68}]){
        const input={...state,melody:{...state.melody,...controls}};
        const step=await api.evolve(input,options);
        const take=await api.phrase(step.state,{index,seed:'Paired bows',parts:Concert.parts,recordings:false});
        variants.push({...step,take});
      }
      // The next step overwrites both hidden settings. Check convergence
      // of every other field before sharing one base among all 64 paths.
      const base=({state:s})=>JSON.stringify({...s,melody:{...s.melody,pull:0,density:0}});
      if(base(variants[0])!==base(variants[1]) ||
          variants[0].take.duration!==variants[1].take.duration)
        throw Error('The composer no longer shares the same backing state');
      steps.push(variants);
      state=variants[0].state;
    }
    return {steps,origin,credit:steps[0][0].take.credit};
  }
  const route=word=>'0'+Recovery.phases[2][word].heard+'0';
  function fingerprint(e){
    return JSON.stringify(Object.keys(e).sort().filter(k=>k!=='why'&&k!=='pan').map(k=>[k,e[k]]));
  }
  function compare(a,b){
    const left=a.events.filter(e=>e.why.part==='melody');
    const right=b.events.filter(e=>e.why.part==='melody');
    // Match one for one, preserving repeated identical attacks.
    const other=right.slice(),unique=[];
    for(const e of left){
      const key=fingerprint(e),i=other.findIndex(n=>fingerprint(n)===key);
      if(i<0)unique.push(e);
      else other.splice(i,1);
    }
    return {left,right,unique,other,shared:left.length-unique.length};
  }
  function mix(a,b,only){
    const {left,right,unique,other,shared}=compare(a,b);
    const side=(part,pan)=>part.map(e=>({...e,pan,gain:e.gain*.72}));
    const bed=only?[]:a.events.filter(e=>e.why.part!=='melody');
    const events=[...bed,...side(only?unique:left,-1),...side(only?other:right,1)].sort((a,b)=>a.start-b.start);
    return {duration:a.duration,events,shared,different:unique.length+other.length};
  }
  return {targets,prepare,route,mix};
})();
