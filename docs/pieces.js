// Additional listening pieces use the same Play button, worlds and audio clock.
'use strict';
const pieces={};
const element=id=>document.getElementById(id);
function chooseButton(group,value) {
  for (const button of group.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.value===value));
}

pieces.roundtrip=(()=>{
  const picker=element('shape');
  Dozen.walks.forEach((w,i)=>picker.add(new Option(w.name,i)));
  const tracks=['out','back'];
  let walk=Dozen.walks[0],kind='changes',side='both',last=-1;
  function draw(id) {
    const {rooms}=walk[id], event=walk[id][kind];
    const cells=rooms.map((r,i)=>'<rect x="'+(r.x-.47)+'" y="'+(-r.y-.47)+'" width=".94" height=".94" rx=".15" class="tile'+(event.includes(i)?' mark':'')+'"/>').join('');
    const path=rooms.map(r=>r.x+','+(-r.y)).join(' ');
    element(id+'Map').innerHTML='<circle r="7.906" class="rim"/>'+cells+
      '<polyline points="'+path+'" class="thread"/><circle class="disk"/><circle r=".31" class="walker"/>';
    element(id+'Line').innerHTML=rooms.map((_,i)=>'<i class="'+(event.includes(i)?'on':'')+'"></i>').join('');
    element(id+'End').textContent=(kind==='changes'?'Settles at ':'Last forced turn at ')+(event.at(-1)+1);
    element(id+'Track').classList.toggle('quiet',side!=='both' && side!==id);
  }
  function frame(pos,reduce=false) {
    const i=pos<0 || reduce?60:Math.min(60,Math.floor(pos/2));
    if (last===i) return;
    last=i;
    for (const id of tracks) {
      const {disks,rooms}=walk[id],room=rooms[i],d=disks[i];
      const map=element(id+'Map'),disk=map.querySelector('.disk'),spot=map.querySelector('.walker');
      disk.setAttribute('cx',d.x);disk.setAttribute('cy',-d.y);disk.setAttribute('r',Math.sqrt(d.r2));
      spot.setAttribute('cx',room.x);spot.setAttribute('cy',-room.y);
      element(id+'Line').querySelector('.now')?.classList.remove('now');
      if (pos>=0 && !reduce) element(id+'Line').children[i].classList.add('now');
      const cells=map.querySelectorAll('.tile');
      for(let k=0;k<cells.length;k++) cells[k].classList.toggle('future',k>i);
    }
  }
  function drawAll() {
    walk=Dozen.walks[+picker.value];
    chooseButton(element('kind'),kind);
    chooseButton(element('directions'),side);
    tracks.forEach(draw);
    element('tripCount').textContent=kind==='changes'?'24 changes each way':'12 forced turns each way';
    element('tripCue').textContent=kind==='changes'
      ? 'Two walkers start at opposite doors. Each time their circle changes, they play a note.'
      : 'Each walker plays when the other door leads to a square they have already visited.';
    last=-1;frame(-1);
  }
  picker.onchange=drawAll;
  for(const b of element('kind').children) b.onclick=()=>{kind=b.value;drawAll();};
  for(const b of element('directions').children) b.onclick=()=>{side=b.value;drawAll();};
  const reset=()=>{picker.value=0;kind='changes';side='both';drawAll();};
  return {length:128,frame,reset,refresh:drawAll,
    source:()=>walk.name+kind+side,
    score:(pos,w)=>Dozen.score(walk,kind,side,pos,w)};
})();
