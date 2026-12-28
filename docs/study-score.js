// One event is a single note in a voice of the Mode Collapse synth. Time is in rooms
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

  // Each observer gets only its own measurement. Keep the original
  // values for equality, before any scale degrees or octaves are chosen.
  const observers={
    radius:r=>[r.disk.r2],
    center:r=>[r.disk.x,r.disk.y],
    turns:r=>[r.turn==='R'?1:0],
    rooms:r=>[r.x,r.y],
    retries:r=>[Number(r.retry)]
  };
  function compare(a,b,mode) {
    const project=observers[mode];
    return Array.from({length:Recovery.beats},(_,i)=>{
      const k=Recovery.first-1+i;
      const left=project(a[k]),right=project(b[k]);
      return {left,right,different:left.some((v,j)=>v!==right[j])};
    });
  }
  // A shared six-phrase movement under both soloists. Integer height
  // differences survive in the room voice. Silence is a valid observation.
  function degree(mode,[a,b],step) {
    const phrase=[0,-1,-2,0,1,0][Math.floor(step/28)];
    switch (mode) {
      case 'radius': return Math.round((Math.sqrt(a)-8)*.4)-2;
      case 'center': return Math.round((a-6)*.33 + b)-4;
      case 'turns': return phrase+(a?4:0);
      case 'rooms': return a%3+b-2;
      case 'retries': return a?phrase+5:null;
    }
  }
  function duet(step,world,mode,row,only) {
    if (only && !row.different) return [];
    const events=[];
    const k=step%14;
    if (!only && k===0) {
      const base=[0,-1,-2,0,1,0][Math.floor(step/28)];
      const slow=world!==worlds.strings && world!==worlds.house;
      events.push(note(world.bass,pitch(base,world)/4,.106,13,0,{skip:slow,dry:true}));
    }
    if (!only && (k===0 || k===6 || k===10))
      events.push(note('heart',k===0?74:104,k===0 ? .107 : .062,5,0,{dry:true}));
    for (const [values,pan] of [[row.left,-.86],[row.right,.86]]) {
      const d=degree(mode,values,step);
      if (d==null) continue;
      const bell=mode==='retries';
      const accent=k===0 || k===6 || k===10;
      const voice=bell?'bell':world.arp;
      const gain=bell ? .196 : accent ? .158 : step%2 ? .082 : .119;
      events.push(note(voice,pitch(d,world),gain,bell?10:2.6,pan,{dry:!bell}));
    }
    return events;
  }

  function play(band,world,at,events,replace=false) {
    band.change(world,at,replace);
    for (const e of events) {
      band.note(e.voice,e.hz,at,e.level,e.pan,{span:e.rooms*tick(world),...e.options});
    }
  }
  return {tick,melody,compare,degree,duet,play};
})();
