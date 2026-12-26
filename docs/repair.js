'use strict';
pieces.mend=(()=>{
  const cards=Mend.puzzles,map=element('brokenPath'),tiles=element('flips');
  const title=element('card'),message=element('verdict'),tip=element('tip');
  let index,puzzle,walk,last=-1;
  cards.forEach((p,i)=>title.add(new Option('No. '+(i+1)+'  ·  '+p.par+(p.par===1?' flip':' flips'),i)));

  function draw() {
    const {path,crash,won}=walk;
    const grid=[...path,puzzle,{x:0,y:-1}];
    const xs=grid.map(r=>r.x),ys=grid.map(r=>-r.y);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const width=Math.max(10,x1-x0+2.4),height=Math.max(6,y1-y0+2.4);
    map.setAttribute('viewBox',[(x1+x0-width)/2,(y1+y0-height)/2,width,height].join(' '));
    const points=path.map(r=>r.x+','+(-r.y)).join(' ');
    let svg='<defs><pattern id="lattice" width="1" height="1" patternUnits="userSpaceOnUse" x="-.5" y="-.5">'+
      '<circle cx=".5" cy=".5" r=".04" fill="#48557c"/></pattern></defs>'+
      '<rect x="-12" y="-12" width="24" height="24" fill="url(#lattice)"/>'+
      '<path d="M0 1V.5m-.16 .18L0 .5l.16 .18" stroke="#fff" fill="none" stroke-width=".07"/>';
    path.slice(0,-1).forEach((r,i)=>{
      const color=r.turn==='L'?'#78f3de':'#ffa2d0';
      svg+='<rect x="'+(r.x-.44)+'" y="'+(-r.y-.44)+'" rx=".16" width=".88" height=".88" fill="'+color+'" fill-opacity=".18" stroke="'+color+'" stroke-width=".025"/>';
    });
    svg+='<polyline points="'+points+'" fill="none" stroke="'+(won?'#ffda83':'#dfeaff')+'" stroke-width=".065" stroke-linejoin="round"/>';
    path.forEach((r,i)=>{
      if(i===crash) return;
      svg+='<circle cx="'+r.x+'" cy="'+(-r.y)+'" r=".27" fill="#101933"/>';
      if(i<path.length-1)svg+='<text x="'+r.x+'" y="'+(-r.y+.125)+'" text-anchor="middle" fill="white" font-size=".35" font-weight="600">'+(i+1)+'</text>';
      else svg+='<circle cx="'+r.x+'" cy="'+(-r.y)+'" r=".14" fill="white"/>';
    });
    if (crash>=0) {
      const r=path.at(-1);
      svg+='<path d="M-.32 -.32L.32 .32M-.32 .32L.32 -.32" stroke="#ff687d" stroke-width=".14" stroke-linecap="round" transform="translate('+(r.x+.35)+' '+(-r.y-.34)+') scale(.7)"/>';
    }
    // Keep an earlier visit to the goal legible even when it isn't the exit.
    const early=path.slice(0,-1).some(r=>r.x===puzzle.x&&r.y===puzzle.y);
    svg+='<g transform="translate('+puzzle.x+' '+(-puzzle.y)+')">'+
      '<circle r=".52" fill="none" stroke="#ffda83" stroke-width=".06" stroke-dasharray="'+(won?'none':'.12 .085')+'"/>'+
      '<g class="chime" transform="'+(early?'translate(.48 -.45) scale(.66)':'')+'">'+
      '<path d="M-.34 .18Q-.23 .09 -.23 -.06A.23 .23 0 0 1 .23 -.06Q.23 .09 .34 .18Z" fill="#ffda83"/>'+
      '<circle cy=".25" r=".08" fill="#ffda83"/></g></g><circle id="runner" r=".4" visibility="hidden" stroke="white" stroke-width=".09" fill="none"/>';
    map.innerHTML=svg;
    last=-1;
  }

  function frame(pos,reduce=false) {
    const i=reduce||pos<0?-1:Math.floor(pos/4);
    if(i===last)return;
    last=i;
    const r=walk.path[i],spot=element('runner');
    spot.setAttribute('visibility',r?'visible':'hidden');
    if (r) {spot.setAttribute('cx',r.x);spot.setAttribute('cy',-r.y);}
    for (const [j,b] of Array.from(tiles.children).entries()) b.classList.toggle('beat',!!r && j===i && j!==walk.crash);
  }

  function update(word) {
    walk=Mend.inspect(puzzle,word);
    const {won,crash,changes}=walk;
    draw();
    for (const [i,b] of Array.from(tiles.children).entries()) {
      b.dataset.turn=word[i];
      b.classList.toggle('late',crash!==-1 && i>=crash);
      b.classList.remove('marked');
      b.setAttribute('aria-pressed',String(word[i]!==puzzle.word[i]));
      b.setAttribute('aria-label','Turn '+(i+1)+', '+(word[i]==='L'?'left':'right')+'. Flip direction');
      b.innerHTML='<small>'+(i+1)+'</small>'+word[i];
    }
    tip.disabled=won;
    element('restore').disabled=!changes;
    message.textContent=won?(changes===puzzle.par?'Perfect! You reached the bell in the fewest flips.':'Bell reached! Can you do it in '+puzzle.par+'?')
      : (crash===-1?'Missed the bell.':'Turn '+crash+' goes back to a visited square.')+'  ·  '+changes+' flipped';
    element('nextCard').classList.toggle('solved',won);
  }

  function load(i) {
    index=i;
    title.value=i;
    puzzle=cards[i];
    tiles.replaceChildren();
    tiles.style.setProperty('--turns',puzzle.word.length);
    for (let j=0;j<puzzle.word.length;j++) {
      const b=document.createElement('button');
      b.onclick=()=>update(Mend.flip(walk.word,j));
      tiles.append(b);
    }
    update(puzzle.word);
  }
  title.onchange=()=>{location.hash='mend/'+(+title.value+1);};
  element('nextCard').onclick=()=>{location.hash='mend/'+(1+(index+1)%cards.length);};
  element('restore').onclick=()=>update(puzzle.word);
  tip.onclick=()=>{
    const marked=Mend.hint(puzzle,walk.word);
    tiles.children[marked].classList.add('marked');
    message.textContent='Try flipping turn '+(marked+1)+'.';
  };
  return {
    get length(){return 4*(walk.word.length+2);},
    source:()=>walk.word,
    score:(pos,w)=>Mend.score(walk,pos,w),
    refresh:()=>{
      const number=Number(location.hash.split('/')[1]);
      const i=Number.isInteger(number) && number>=1 && number<=cards.length ? number-1 : 0;
      if(i!==index){load(i);restartPiece();}
    },
    frame,reset:()=>update(puzzle.word)
  };
})();
