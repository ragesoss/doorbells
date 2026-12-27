'use strict';
pieces.orbit=(()=>{
  const select=element('meters'),slider=element('offset'),solo=element('bellSolo');
  const timeline=element('joint');
  let pair,phase=0,only=false,last=-1,reveal=false;
  Orbit.pairs.forEach(({n,m},i)=>select.add(new Option(n+' × '+m,i)));
  const point=(i,n)=>[4.25*Math.sin(i*2*Math.PI/n),-4.25*Math.cos(i*2*Math.PI/n)];
  function ring(map,track,shift) {
    const {notes,path}=track,n=notes.length;
    const xx=path.map(r=>r.x),yy=path.map(r=>r.y);
    const cx=(Math.max(...xx)+Math.min(...xx))/2,cy=(Math.max(...yy)+Math.min(...yy))/2;
    const scale=2.88/Math.max(...path.map(r=>Math.hypot(r.x-cx,r.y-cy)));
    const points=path.map(({x,y})=>[(x-cx)*scale,(cy-y)*scale]);
    map.innerHTML='<circle r="4.25" class="rim"/>'+
      '<polyline points="'+points.join(' ')+'" stroke-linejoin="round"/>'+
      notes.map((on,i)=>{
        const [x,y]=point(i-shift,n),[u,v]=points[i];
        return '<circle cx="'+x+'" cy="'+y+'" r="'+(on ? .32 : .14)+'" class="'+(on?'lit':'dim')+'"/>'+
          '<circle cx="'+u+'" cy="'+v+'" r="'+(on ? .18 : .095)+'" class="'+(on?'lit':'dim')+'"/>';
      }).join('')+'<circle class="pointer" r=".48"/><circle class="foot" r=".235"/>';
    return {n,points,pointer:map.querySelector('.pointer'),foot:map.querySelector('.foot')};
  }
  let rings;
  function frame(pos,reduce=false){
    const step=pos<0||reduce?0:Math.floor(pos/2);
    if(last===step)return;
    last=step;
    timeline.querySelector('.now')?.classList.remove('now');
    timeline.children[step].classList.add('now');
    for(const [j,r] of rings.entries()){
      const [x,y]=point(step,r.n),[u,v]=r.points[(step+(j?phase:0))%r.n];
      r.pointer.setAttribute('cx',x);r.pointer.setAttribute('cy',y);
      r.foot.setAttribute('cx',u);r.foot.setAttribute('cy',v);
    }
  }

  function draw(){
    const {a,b,n,m,gcd,period,counts}=pair;
    const total=counts[phase%gcd];
    slider.max=m-1;slider.value=phase;
    element('phaseRead').textContent=phase;
    element('bellCount').textContent=total===0?'No bells!':total+(total===1?' bell':' bells');
    element('cycleLength').textContent='in '+period+' beats';
    rings=[ring(element('orbitA'),a,0),ring(element('orbitB'),b,phase)];
    element('orbitNameA').textContent=n+' beats · '+a.links.length+' forced';
    element('orbitNameB').textContent=m+' beats · '+b.links.length+' forced';
    timeline.innerHTML=Array.from({length:period},(_,i)=>{
      const {left,right}=Orbit.beat(pair,phase,i);
      return '<span class="'+(left&&right?'meeting':left?'one':right?'two':'')+'"><i></i><i></i></span>';
    }).join('');
    solo.setAttribute('aria-pressed',String(only));
    element('explain').setAttribute('aria-pressed',String(reveal));
    const verdict=gcd===1?'Every pair of forced turns meets once per cycle, at every shift.':
      'The bell counts repeat every '+gcd+' shifts. From shift 0 they go '+counts.join(', ')+'.';
    element('pattern').textContent=reveal?verdict:total?'Try to silence the bell. Is it always possible?':'The two walks take turns. Try 7 × 11 next.';
    last=-1;frame(-1);
  }
  function refresh(){pair=Orbit.pairs[+select.value];draw();}
  function shiftBy(delta){phase=(phase+pair.m+delta)%pair.m;draw();}
  element('earlier').onclick=()=>shiftBy(-1);
  element('later').onclick=()=>shiftBy(1);
  slider.oninput=()=>{phase=+slider.value;draw();};
  select.onchange=()=>{phase=0;reveal=false;refresh();};
  solo.onclick=()=>{only=!only;draw();};
  element('explain').onclick=()=>{reveal=!reveal;draw();};
  const reset=()=>{select.value=0;phase=0;only=false;reveal=false;refresh();};
  return {refresh,reset,frame,get length(){return pair.period*2;},
    source:()=>select.value+'-'+phase+'-'+only,
    score:(pos,w)=>Orbit.score(pair,phase,only,pos,w)};
})();
