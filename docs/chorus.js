'use strict';
pieces.choir=(()=>{
  const board=element('chorus'),gates=element('exits'),row=element('prefix');
  const counts=element('walksLeft');
  let state,last=-1;
  const left=element('branchL'),right=element('branchR');
  const size=Choir.length;
  for(let i=0;i<size;i++){
    const b=document.createElement('button');
    b.onclick=()=>choose(state.prefix.slice(0,i),state.goal);
    row.append(b);
  }
  // Every other coordinate is a possible exit after six moves on each
  // axis. Keep the same buttons in place as the routes are filtered.
  for(let y=6;y>=-6;y-=2) for(let x=-6;x<=6;x+=2) {
    if(!x&&!y){gates.append(document.createElement('span'));continue;}
    const b=document.createElement('button');
    b.value=x+','+y;
    b.onclick=()=>choose(state.prefix,state.goal===b.value?'':b.value);
    gates.append(b);
  }

  function frame(pos,reduce=false) {
    const i=reduce||pos<0?-1:Math.floor(pos/4);
    if (i===last) return;
    last=i;
    const notes=element('singers');
    let dots='';
    for (const [j,b] of Array.from(row.children).entries()) b.classList.toggle('beat',j===i);
    if (i<0||i>size){notes.replaceChildren();return;}
    for (const {x,y,count} of state.steps[i].values()) {
      const r=.095+.38*Math.sqrt(count/state.active.length);
      const color=i===size?'#ffe193':x<0?'#78ffec':x>0?'#ffa6d9':'white';
      dots+='<circle cx="'+x+'" cy="'+y+'" r="'+(r+.17)+'" fill="'+color+'" opacity=".17"/>'+
        '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
    }
    notes.innerHTML=dots;
  }

  function draw(){
    const {prefix,exits,branches,goal,edges,active}=state;
    const n=active.length;
    const summary=n+(n===1?' walk':' walks');
    counts.textContent=summary;
    element('gateCount').textContent=goal?'to the chosen exit':exits.size===1?'to one exit':'to '+exits.size+' exits';
    element('unpin').disabled=!goal;
    element('solo').disabled=n===1;
    element('takeBack').disabled=!prefix.length;
    element('startPaths').disabled=!prefix.length && !goal;
    for (const [b,side] of [[left,'L'],[right,'R']]) {
      b.disabled=!branches[side];
      b.querySelector('span').textContent=branches[side];
    }
    for(const [j,b] of Array.from(row.children).entries()){
      b.textContent=prefix[j]||'·';
      b.disabled=j>=prefix.length;
      b.dataset.turn=prefix[j]||'';
      b.setAttribute('aria-label',prefix[j]?'Undo from turn '+(j+1)+', '+(prefix[j]==='L'?'left':'right'):'Undecided turn '+(j+1));
    }
    const largest=Math.max(...exits.values());
    for (const b of gates.querySelectorAll('button')) {
      const count=exits.get(b.value)||0;
      b.disabled=!count;
      b.setAttribute('aria-pressed',String(goal===b.value));
      b.setAttribute('aria-label','Exit at '+b.value+' · '+count+(count===1?' walk':' walks'));
      b.title=b.getAttribute('aria-label');
      b.style.setProperty('--diameter',(.23+.26*Math.sqrt(count/largest))*100+'%');
    }
    let lines='';
    for(const [points,count] of edges) {
      const weight=Math.sqrt(count/n);
      lines+='<polyline points="'+points+'" stroke-width="'+(.044+.23*weight)+'" stroke-opacity="'+(.21+.68*weight)+'"/>';
    }
    const fixed=active[0].path.slice(0,prefix.length+1).map(r=>r.x+','+r.y).join(' ');
    board.innerHTML='<g transform="scale(1,-1)" stroke-linecap="round" stroke-linejoin="round" fill="none">'+
      '<g stroke="url(#side)">'+lines+'</g>'+
      '<polyline points="0,-1 '+fixed+'" stroke="white" stroke-width=".096"/>'+
      '<path d="M-.19 -.72L0 -.48L.19 -.72" stroke="white" stroke-width=".085"/>'+
      '<circle r=".23" fill="white"/><g id="singers"></g></g>'+
      '<defs><linearGradient id="side" gradientUnits="userSpaceOnUse" x1="-6" x2="6"><stop stop-color="#55f9e4"/><stop offset=".5" stop-color="#abbcff"/><stop offset="1" stop-color="#ff8bc9"/></linearGradient></defs>';
    last=-1;
  }
  function choose(prefix,goal) {
    state=Choir.census(prefix,goal);
    draw();
  }
  left.onclick=()=>choose(state.prefix+'L',state.goal);
  right.onclick=()=>choose(state.prefix+'R',state.goal);
  element('takeBack').onclick=()=>choose(state.prefix.slice(0,-1),state.goal);
  element('unpin').onclick=()=>choose(state.prefix,'');
  element('solo').onclick=()=>choose(state.active[Math.floor(Math.random()*state.active.length)].word,state.goal);
  const reset=()=>choose('','');
  element('startPaths').onclick=reset;
  return {length:64,refresh:()=>state?draw():reset(),reset,frame,
    source:()=>state.prefix+'|'+state.goal,
    score:(pos,w)=>Choir.score(state,pos,w)};
})();
