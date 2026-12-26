// The Doors Dozen by Adam Hyland. Source words in Protonk/doors,
// julia/dozen.jl. Doorbells computes the two histories from the walks.
'use strict';
const Dozen=(()=>{
  const paths={
    "Kite": "LRLRLRLLRLRLRLLRLRLRRLLRLLRLRLRLRLRRLLRLLRLRRLRLRLLRLLRLRLRLR",
    "Crescent": "RLRRLRLRLRLRRLRRLRLRLLRLRRLRLRLRLRLRRLLRRLRRLLRLRLRRLRLRRLRLR",
    "Manta": "RRLRLRLRLLRLRLLRLRLLRRLRLRLRRLLRLRLLRLRLRLRLRLLRLRLRLLRLRLRLL",
    "Anchor": "LLRLRLLRLRLRLRLLRLLRLRRLRRLRLLRLLRRLLRLRLRLRLRLRLRLLRLLRLRLRR",
    "Breaker": "RLRLRLRLRRLRLRRLRRLLRLRLRLRRLLRLRRLLRRLRLRRLRLRLRLRLRLRRLRRLR",
    "Gourd": "RLRRLRLRRLLRRLRLRLRRLLRRLRLRLRLRRLRLRLRLLRRLRLRLRLRRLRRLRLRLR",
    "Hook": "RRLRLRRLRLRLLRLLRLRLRLRLLRLRLRLRLRRLLRLRLRLLRLRLRLLRLRLRLLRLL",
    "Bow": "LRLRLRLRLLRLRLLRLRLRLRLRLLRLRLRRLRLRLLRLRLLRRLLRLRLLRRLRLLRLR",
    "Sail": "RLRRLRRLRLLRRLRLRLRRLRRLLRLRLLRRLRRLRLRLRLRLRLRLRLRRLRRLRLRLR",
    "Crown": "RLRRLRLRLRLRRLRRLRLRLLRLRLRRLRLRRLRLLRLRLRLRRLRRLRLLRLRRLRRLR",
    "Hourglass": "RRLRLRRLRLRLRLRRLRLRLRRLRLRLRLLRLRLRRLRRLLRLRLRRLRLRRLRLRLRRL",
    "Eclipse": "RLRRLRLRLRLRRLRLRRLRLRLLRLRRLRLRRLRLLRLRLRLRRLRLRRLLRRLRLRRLR"
};
  function read(rooms,gate) {
    const seen=new Set([gate]);
    const disks=Recovery.history(rooms);
    const changes=[],forced=[];
    for (const [i,{x,y}] of rooms.entries()) {
      const d=disks[i],p=disks[i-1];
      if (p && (d.x!==p.x || d.y!==p.y || d.r2!==p.r2)) changes.push(i);
      // The unused turn would have gone to the opposite neighbour.
      const next=rooms[i+1] || (gate==='0,-1'?{x:-1,y:2}:{x:0,y:-1});
      if (seen.has([2*x-next.x,2*y-next.y].join(','))) forced.push(i);
      seen.add(x+','+y);
    }
    return {rooms,disks,changes,forced};
  }
  const walks=Object.entries(paths).map(([name,word])=>{
    const rooms=Recovery.trace(word);
    return {name,word,out:read(rooms,'0,-1'),back:read(rooms.slice().reverse(),'-1,2')};
  });
  function score(walk,kind,side,pos,w) {
    const i=pos/2, events=[];
    if (!Number.isInteger(i) || i>=61) return events;
    if (i%8===0) events.push({voice:'heart',hz:i%16===0?74:93,rooms:5,pan:0,level:.073});
    for (const [id,pan] of [['out',-.84],['back',.84]]) {
      const track=walk[id];
      if ((side!=='both' && side!==id) || !track[kind].includes(i)) continue;
      const d=track.disks[i];
      const degree=kind==='changes'?Math.round(Math.sqrt(d.r2))-3:track.rooms[i].y+1;
      const last=i===track[kind].at(-1);
      events.push({voice:last?'bell':w.arp,hz:pitch(degree,w),rooms:last?18:4,
                   pan,level:last ? .196 : .154,options:{dry:!last}});
    }
    return events;
  }
  return {walks,score};
})();
