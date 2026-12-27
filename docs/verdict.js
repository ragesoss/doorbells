'use strict';
pieces.last=(()=>{
  const pick=element('problem'),map=element('forecast'),rail=element('ringtimes');
  const menu=element('ending'),status=element('answer'),choices=element('verdicts');
  let card,index,selected=null,last=-1;
  Last.puzzles.forEach((word,i)=>pick.add(new Option('No. '+(i+1)+' · '+(15-word.length)+(word.length===14?' room left':' rooms left'),i)));
  const position=r=>r.x+','+(-r.y);
  const square=(r,kind)=>'<rect class="'+kind+'" x="'+(r.x-.5)+'" y="'+(-r.y-.5)+'" width="1" height="1"/>';
  const circle=(d,kind)=>'<circle class="'+kind+'" cx="'+d.x+'" cy="'+(-d.y)+'" r="'+Math.sqrt(d.r2)+'"/>';

  function frame(pos,reduce=false){
    const i=reduce||pos<0?-1:Math.floor(pos/4);
    if(last===i)return;
    last=i;
    const part=card.endings[selected??0];
    const spot=element('foreRunner');
    rail.querySelector('.now')?.classList.remove('now');
    const visible=i>=0 && i<(selected===null?card.at:16);
    spot.setAttribute('visibility',visible?'visible':'hidden');
    if(i>=0 && i<16)rail.children[i].classList.add('now');
    if(visible){
      spot.setAttribute('cx',part.path[i].x);
      spot.setAttribute('cy',-part.path[i].y);
    }
  }

  function draw(){
    const {at,endings}=card,asked=selected===null;
    const {path,disks,rings,grows}=endings[selected??0],common=path.slice(0,at);
    const known=disks[at-1],r=Math.sqrt(known.r2);
    // Use identical framing for all legal endings, including their disks.
    const ends=endings.map(e=>e.disks.at(-1));
    const bound=Math.max(r+1.6,...ends.map(d=>Math.hypot(d.x-known.x,d.y-known.y)+Math.sqrt(d.r2)+.55));
    map.setAttribute('viewBox',[known.x-bound,-known.y-bound,2*bound,2*bound].join(' '));
    const possible=new Map();
    for(const e of endings) for(const room of e.path.slice(at)) possible.set(position(room),room);
    let svg=common.map(room=>square(room,'known')).join('');
    if(asked)svg+=Array.from(possible.values(),room=>square(room,'maybe')).join('');
    else {
      svg+=path.slice(at).map(room=>square(room,'futureRoom')).join('');
      svg+='<polyline class="answerLine" points="'+path.slice(at-1).map(position).join(' ')+'"/>';
      if(grows)svg+=circle(disks.at(-1),'after');
    }
    const tip=common.at(-1),prev=common.at(-2);
    const angle=Math.atan2(prev.y-tip.y,tip.x-prev.x)*180/Math.PI;
    svg+=circle(known,'before')+
      '<polyline class="trail" points="0,1 '+common.map(position).join(' ')+'"/>'+
      '<path d="M-.16 .84l.32 .32M-.16 1.16l.32 -.32" stroke="#ff91b1" stroke-width=".09"/>'+
      '<path d="M.4 0L-.22 -.25V.25Z" fill="white" transform="translate('+tip.x+' '+(-tip.y)+') rotate('+angle+')"/>'+
      '<circle r=".31" fill="white" stroke="#0b1634" stroke-width=".07" id="foreRunner" visibility="hidden"/>';
    map.innerHTML=svg;
    rail.innerHTML=rings.map((on,i)=>'<span class="'+(i<at?'seen':asked?'blank':'added')+(on && (!asked || i<at)?' ring':'')+'">'+
      (asked && i>=at?'?':on?'●':'·')+'</span>').join('');
    map.setAttribute('aria-label',asked?'Blue rooms inside their circle. The arrow shows the current heading. Dashed squares are possible future rooms.':
      'Gold continuation '+endings[selected].suffix+(grows?' enlarges the disk.':' stays in the circle.'));
    element('legend').textContent=asked?'Dashed squares show every room you could still visit.':
      grows?'The gold circle has grown beyond the blue one.':'Every gold room fits inside the blue circle.';
    last=-1;
  }

  function showEnding(i){
    selected=i;
    menu.value=i;
    draw();
    restartPiece();
  }
  function decide(guess){
    const {count,endings,answer}=card;
    choices.hidden=true;
    element('solution').hidden=false;
    status.textContent=(guess===answer?'Right! ':'')+({never:'Never',some:'Sometimes',always:'Always'})[answer]+
      ' · '+count+' of '+endings.length+' with another bell.';
    menu.replaceChildren();
    endings.forEach((e,i)=>menu.add(new Option(e.suffix+(e.grows?' · rings':' · quiet'),i)));
    showEnding(Math.max(0,endings.findIndex(e=>e.grows)));
  }

  function reset(){
    selected=null;choices.hidden=false;
    element('solution').hidden=true;
    status.textContent='Which endings ring again?';
    draw();
  }
  function refresh(){
    const n=Number(location.hash.split('/')[1]);
    index=Number.isInteger(n)&&n>=1&&n<=Last.puzzles.length?n-1:0;
    card=Last.analyze(Last.puzzles[index]);
    pick.value=index;
    reset();
    restartPiece();
  }
  for(const b of choices.children)b.onclick=()=>decide(b.value);
  menu.onchange=()=>showEnding(+menu.value);
  pick.onchange=()=>{location.hash='last/'+(+pick.value+1);};
  element('nextLast').onclick=()=>{location.hash='last/'+(1+(index+1)%Last.puzzles.length);};
  return {length:72,refresh,reset,frame,source:()=>index+'-'+selected,
    score:(pos,w)=>Last.score(card,selected,pos,w)};
})();
