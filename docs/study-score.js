// One event is a single note in an ambient-synth voice. Time is in rooms
// from the current tick so the exact same score can use any world tempo.
'use strict';
const Studies=(()=>{
  const tick=world=>duration(world)/2;
  const note=(voice,hz,level,rooms,pan=0,options={})=>
    ({voice,hz,level,rooms,pan,options});

  // The only walk-dependent input here is the observer's public result.
  // In particular no part, even accompaniment or panning, sees a hidden bit.
  function melody(step,world,phase,observation) {
    const j=Math.floor(step/28), pos=step%28, k=step%14;
    const octave=world.scale.length;
    const events=[];
    // Three plus two plus two eighths. One slow chord per message position.
    const ch=[0,1,2,3,1,0][j];
    const [root,...bed]=chord(ch*32,world);
    const slow=world!==worlds.house && world!==worlds.strings;
    if (pos===0) {
      events.push(note(world.bass,root,.114,25,0,{dry:true,skip:slow}));
      bed.forEach((hz,i)=>events.push(note(world.pad,hz,.069,29,(i-1)*.36,{pad:true,skip:slow})));
    }
    if (k===0 || k===6 || k===10) {
      const i=k===0?0:k===6?1:2;
      events.push(note(world.arp,bed[i],k===0 ? .116 : .084,5,(i-1)*.36,{dry:true}));
      if (i===0) events.push(note('heart',82,.092,5,0,{dry:true}));
    }
    // One read every 14 visits, including the intervening fixed windows.
    const visit=Recovery.first+step;
    if (visit%14===phase) {
      const readIndex=Math.floor(visit/14)-(phase===0?1:0);
      const on=observation.report[readIndex]==='1';
      events.push(note('stick',on?1:.78,on ? .088 : .047,2,0,{dry:true}));
    }
    if (pos===13+phase && observation.heard[j]!=='?') {
      const bit=Number(observation.heard[j]);
      const base=[0,2,1,3,2,0][j];
      const degree=base+(bit?octave:0);
      const hz=pitch(degree,world);
      events.push(note(world.lead,hz,.22,15));
      if (world.lead!=='bell') events.push(note('bell',hz,.133,20));
    }
    return events;
  }

  function play(band,world,at,events) {
    band.change(world,at);
    for (const e of events) {
      band.note(e.voice,e.hz,at,e.level,e.pan,{span:e.rooms*tick(world),...e.options});
    }
  }
  return {tick,melody,play};
})();
