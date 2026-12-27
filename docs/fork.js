// One difference in the input to Evolve: two of the fourteen targets.
// Follow both states independently, even after the walks meet again.
'use strict';
const Fork=(()=>{
  const routes=['LRLRRLLRLLRLLR','LRRLLRLRLLRLLR'].map(word=>Ear.path(word).slice(0,-1));
  const free=['shape.bright','shape.motion','shape.height','shape.swing','beat.chords','beat.bass','layers.pad','layers.bass'];
  const takes=[{seed:7,cue:11},{seed:21,cue:8},{seed:193,cue:10},{seed:1,cue:5}];
  const separate=i=>routes[0][i].x!==routes[1][i].x || routes[0][i].y!==routes[1][i].y;
  const target=({x,y})=>({energy:.45+.095*x,brightness:.42+.09*y});

  async function perform(api,seed,current){
    const start=await api.preset('Perplexity Waltz'),form=await api.tune(start);
    if(form.phrases.length!==routes[0].length)throw Error('Unexpected waltz form');
    const locks=[...new Set([...Concert.locks(start),...api.settings.filter(s=>!free.includes(s.path)).map(s=>s.path)])];
    const labels=new Map(api.settings.map(s=>[s.path,s.name]));
    let states=[start,start];
    const frames=[];
    for(const [i] of form.phrases.entries()){
      if(!current())return null;
      const steps=await Promise.all(states.map((state,j)=>api.evolve(state,{
        seed:'Waltz '+seed+' step '+i,target:target(routes[j][i]),pull:1,changes:2,locks,size:.65
      })));
      states=steps.map(step=>step.state);
      const [a,b]=steps.map(step=>step.position);
      const gap=Math.hypot(a.energy-b.energy,a.brightness-b.brightness);
      const changes=free.filter(k=>JSON.stringify(Retrace.get(states[0],k))!==JSON.stringify(Retrace.get(states[1],k)));
      const opts={index:i,seed:'Fork',recordings:false,fidelity:1,parts:['melody','bass','pad']};
      const [first,second]=await Promise.all(states.map(s=>api.phrase(s,opts)));
      if(first.duration!==second.duration)throw Error('Players disagree on tempo');
      const notes=Fiddlers.compare(first.events,second.events);
      const different=notes.unique.length+notes.other.length;
      frames.push({gap,changes:changes.map(k=>labels.get(k)),notes,different,duration:first.duration});
    }
    return {frames,credit:form.credit};
  }
  function mix({duration,notes},mode){
    const {left,right,unique,other}=notes;
    if(mode==='left'||mode==='right')return {duration,events:notes[mode]};
    const side=(events,pan)=>events.map(e=>({...e,pan,gain:e.gain*.70}));
    const solo=mode==='delta';
    const events=[...side(solo?unique:left,-1),...side(solo?other:right,1)].sort((a,b)=>a.start-b.start);
    return {duration,events};
  }
  return {routes,perform,mix,separate,takes,target};
})();
