// Three players walk Protonk's actual room sequence. Their stride is in
// rooms per sixteenth. Bounce at either end, even after a missed deadline.
'use strict';
const players = [
  {role:'bass', slab:10, start:.15, stride:3},
  {role:'lead', slab:2, start:.91, stride:-8},
  {role:'drums',slab:4, start:.80, stride:13},
];
function arrivals(field) {
  return players.map(p=>({index:Math.floor(field.route.length*p.start),stride:p.stride}));
}
function advance(player,steps,length) {
  const last=length-1, period=2*last;
  const pos=player.index+steps*player.stride;
  const x=((pos%period)+period)%period;
  return x<last ? {index:x,stride:player.stride} :
                  {index:period-x,stride:-player.stride};
}

function movePlayers(group,from,to) {
  if (!group) return;
  for (const p of group) p.index=transport(p.index,from,to);
}
function changeRoute(s,from,to) {
  // The scheduler is slightly ahead of the picture. Carry both the future
  // musicians and the snapshots waiting for the speakers to the new walk.
  if (!s) return;
  movePlayers(s.trio,from,to);
  movePlayers(s.anchor?.snapshot,from,to);
  for (const cue of s.cues) movePlayers(cue.snapshot,from,to);
}

function visitPlayers(s,field,profile) {
  const {band,step,next:at}=s, world=band.world;
  const snapshot=s.trio || arrivals(field);
  const positions=snapshot.map(p=>{
    const [t,r]=project(field,field.route[p.index]);
    return {t,r,gold:targetAt(profile,t),sea:rayBands(field,t)};
  });
  const hits=[];
  for (const [i,p] of positions.entries()) {
    const {role,slab}=players[i];
    const pan=.62*Math.sin(tau*p.t);
    const strength=.105+.085*p.sea;
    let degree=Math.round(p.r*7+p.gold*2)-1;
    if (role==='bass') {
      if (step%16) continue;
      const root=world.chords[Math.floor(step/32)%4][0];
      degree=root+world.scale.length*(p.r>.6?3:2);
    } else if (role==='lead') {
      if (step%6 && !(step%3===0 && p.sea>.59)) continue;
    } else if (step%4 && !(step%4===2 && p.gold>.58)) continue;
    band.colour(slab,degree,at,strength,pan);
    hits.push({t:p.t,r:p.r,slab});
  }

  // An encounter is an entrance, not a new chime on every frame spent
  // together. Measure across the seam too. Leave space between answers.
  const lead=positions[1];
  const near=[positions[0],positions[2]].some(p=>
    Math.hypot(2*separation(lead.t,p.t),lead.r-p.r)<.105);
  if (near && !s.near && step>=(s.answerAfter || 0)) {
    const degree=Math.round(lead.r*5)+world.scale.length;
    band.note('bell',pitch(degree,world),at,.126,.55*Math.sin(tau*lead.t));
    hits.push({t:lead.t,r:lead.r,slab:5});
    s.answerAfter=step+8;
  }
  s.near=near;
  s.trio=snapshot.map(p=>advance(p,1,field.route.length));
  return {snapshot,hits};
}

// Follow the audio clock between two scheduled steps, including the
// fractional move between room centres. The strip wraps at the cut.
function drawPlayers(snapshot,fraction) {
  for (const [i,start] of snapshot.entries()) {
    const p=advance(start,fraction,walk.route.length);
    const n=Math.floor(p.index), f=p.index-n;
    const [a,d]=project(walk,walk.route[n]);
    const [b,e]=project(walk,walk.route[Math.min(n+1,walk.route.length-1)]);
    const x=wrap(a+separation(b,a)*f-phase)*width, y=(d+(e-d)*f)*height;
    const size=clamp(extent/520,1,3.2);
    pulse(p.index,Math.sign(p.stride),.65);
    ctx.save();
    ctx.globalCompositeOperation='source-over';
    for (const cx of [x,x-width,x+width]) {
      if (cx < -14*size || cx > width+14*size) continue;
      ctx.fillStyle='rgb('+colors[players[i].slab].join(',')+')';
      ctx.beginPath();ctx.arc(cx,y,6*size,0,tau);ctx.fill();
      ctx.lineWidth=4*size;ctx.strokeStyle='#070b23';ctx.stroke();
      ctx.lineWidth=1.8*size;ctx.strokeStyle='white';ctx.stroke();
      ctx.beginPath();ctx.arc(cx,y,1.4*size,0,tau);ctx.fillStyle='white';ctx.fill();
    }
    ctx.restore();
  }
}
