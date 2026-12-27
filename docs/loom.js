'use strict';
pieces.fold=(()=>{
  const keys=element('keysong'),field=element('ribbon'),size=element('strings');
  const backing=element('rhythm'),memory=[];
  let drawing,track,last=-1,band=true;

  function frame(pos,reduce=false) {
    const i=pos<0||reduce?-1:Math.floor(pos/2);
    if(last===i)return;
    last=i;
    const r=track.path[i],spot=element('shuttle');
    spot.setAttribute('visibility',r && i<track.word.length?'visible':'hidden');
    if(r){spot.setAttribute('cx',-r.x);spot.setAttribute('cy',-r.y);}
    track.pairs.forEach(({from,to},j)=>{
      const b=keys.children[j];
      b.classList.toggle('call',i===from||i===from+1);
      b.classList.toggle('reply',i===to||i===to+1);
      b.classList.toggle('saved',i>=from && i<=to+1 && memory[j]!==undefined);
      b.style.setProperty('--saved',memory[j]??drawing[j]);
    });
  }

  function setNote(j,d){
    drawing[j]=d;
    const b=keys.children[j];
    b.style.setProperty('--note',d);
    b.setAttribute('aria-valuenow',d+1);
  }
  function draw(){
    const n=drawing.length;
    size.value=n;
    field.parentElement.style.setProperty('--width',(n*9.4)+'vh');
    track=Fold.build(n);
    memory.length=0;
    backing.setAttribute('aria-pressed',String(band));
    const rooms=track.path.slice(0,-1);
    const points=rows=>rows.map(r=>[-r.x,-r.y].join(',')).join(' ');
    field.setAttribute('viewBox','-1 -2.55 '+(n*2)+' 4.1');
    field.innerHTML=rooms.map(({x,y})=>'<rect x="'+(-x-.45)+'" y="'+(-y-.45)+'" rx=".14" width=".9" height=".9" fill="'+(y<=0?'#17505e':'#52284e')+'"/>').join('')+
      '<polyline points="'+points(rooms.slice(0,track.half))+'" stroke="#77f5e8"/>'+
      '<polyline points="'+points(rooms.slice(track.half))+'" stroke="#ffa2d0"/>'+
      '<path d="M'+(2*n-1)+' 0v-1" stroke="white" stroke-width=".07"/>'+
      track.pairs.map(({from})=>'<path d="M'+(-rooms[from].x)+' 0v-1" stroke="#ffda83" stroke-width=".16" stroke-linecap="round"/>').join('')+
      '<circle r=".32" fill="white" id="shuttle" visibility="hidden"/>';
    keys.replaceChildren();
    drawing.forEach((d,j)=>{
      const b=document.createElement('div');
      b.tabIndex=0;b.setAttribute('role','slider');
      b.setAttribute('aria-label','Note '+(j+1));
      b.setAttribute('aria-valuemin',1);b.setAttribute('aria-valuemax',8);
      b.setAttribute('aria-orientation','vertical');
      b.onkeydown=e=>{
        const k=drawing[j];
        const next={ArrowDown:k-1,ArrowUp:k+1,Home:0,End:7}[e.key];
        if(typeof next==='number'){e.preventDefault();setNote(j,Math.min(7,Math.max(0,next)));share();}
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault();keys.children[(j+(e.key==='ArrowLeft'?-1:1)+n)%n].focus();
        }
      };
      keys.append(b);setNote(j,d);
    });
    last=-1;
  }
  // The address carries only the editable notes and rhythm switch.
  function share(){
    history.replaceState(null,'','#fold/'+drawing.join('')+(band?'':'-'));
  }
  function refresh(){
    const match=/^#fold\/([0-7]{4,10})(-?)$/.exec(location.hash);
    drawing=Array.from(match?.[1]||Fold.tune,Number);
    band=!match?.[2];
    draw();
  }
  let stroke=null;
  function input(e){
    const box=keys.getBoundingClientRect(),n=drawing.length;
    const j=Math.min(n-1,Math.max(0,Math.floor((e.clientX-box.left)*n/box.width)));
    const d=Math.min(7,Math.max(0,Math.floor((box.bottom-e.clientY)*8/box.height)));
    if (stroke && stroke.j!==j) {
      const {j:start,d:old}=stroke;
      for(let k=start;k!==j;k+=Math.sign(j-start)) setNote(k,Math.round(old+(d-old)*(k-start)/(j-start)));
    }
    setNote(j,d);stroke={j,d};
  }
  keys.onpointerdown=e=>{
    if(!e.isPrimary)return;
    keys.setPointerCapture(e.pointerId);stroke=null;input(e);
  };
  keys.onpointermove=e=>{if(keys.hasPointerCapture(e.pointerId))input(e);};
  keys.onlostpointercapture=()=>{stroke=null;share();};
  size.onchange=()=>{
    drawing=Array.from({length:+size.value},(_,j)=>drawing[j]??Number(Fold.tune[j%8]));
    draw();share();restartPiece();
  };
  backing.onclick=()=>{band=!band;backing.setAttribute('aria-pressed',String(band));share();};
  element('newTune').onclick=()=>{drawing.forEach((_,j)=>setNote(j,Math.floor(Math.random()*8)));share();};
  const reset=()=>{band=true;drawing=Array.from(Fold.tune,Number);draw();share();};
  return {frame,refresh,reset,get length(){return 2*(track.word.length+4);},
    source:()=>drawing.length+'-'+band,
    score:(pos,w)=>Fold.score(track,drawing,memory,band,pos,w)};
})();
