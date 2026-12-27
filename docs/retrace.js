// The same edge rolls the same dice on the way back. Each roll acts on
// the current state. An undo simply reads the state saved at that room.
'use strict';
const Retrace=(()=>{
  const free=['shape.bright','shape.motion','shape.height','shape.swing','shape.notes',
    'beat.chords','beat.bass','beat.pulse','beat.drums','layers.drums','layers.pulse',
    'layers.pad','layers.bass'];
  function targets(walk,home){
    const scale=Math.min(.034,home.energy/7,home.brightness/7,(1-home.energy)/7,(1-home.brightness)/7);
    return walk.out.rooms.map(({x,y})=>({energy:home.energy+scale*x,brightness:home.brightness+scale*y}));
  }
  const get=(s,path)=>path.split('.').reduce((o,k)=>o[k],s);
  function difference(a,b){
    const changed=free.filter(k=>JSON.stringify(get(a.state,k))!==JSON.stringify(get(b.state,k)));
    const distance=Math.hypot(a.position.energy-b.position.energy,a.position.brightness-b.position.brightness);
    return {distance,changed};
  }
  async function travel(api,walk,dice,pull,current){
    const state=await api.preset('Solventless Hop'),home=await api.position(state);
    const locks=[...new Set([...Concert.locks(state),...api.settings.filter(s=>!free.includes(s.path)).map(s=>s.path)])];
    const path=targets(walk,home),out=[{state,position:home}],back=[];
    const step=(from,edge,to)=>api.evolve(from.state,{
      seed:'Doors '+dice+' edge '+edge,target:path[to],pull,changes:2,size:.55,locks
    });
    const last=path.length-1;
    for(let i=1;i<=last;i++){
      if(!current())return null;
      out[i]=await step(out[i-1],i,i);
    }
    back[last]=out[last];
    for(let i=last-1;i>=0;i--){
      if(!current())return null;
      back[i]=await step(back[i+1],i+1,i);
    }
    return {out,back,path,names:new Map(api.settings.map(s=>[s.path,s.name]))};
  }
  async function pair(api,trip,room){
    const a=trip.out[room],b=trip.back[room];
    const take=s=>api.phrase(s.state,{seed:'At the door',index:0,parts:Concert.parts,fidelity:1,recordings:false});
    const undo=await take(a),retrace=a===b?undo:await take(b);
    return {trip,takes:[undo,retrace]};
  }
  return {targets,travel,pair,difference,get};
})();
