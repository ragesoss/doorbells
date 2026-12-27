'use strict';
pieces.lock=(()=>{
  const panel=element('lock'),dial=element('lockDial'),rack=element('lockRack');
  const tabs=element('lockTabs'),wind=element('lockWind'),hint=element('lockHint');
  const colors=['#57f5dc','#ffa1ba','#ffcd62','#baa2ff'];
  const cache=new Map(),boxes=Lock.puzzles.map(p=>({turns:p.start.slice(),linked:false,auto:false,origin:0,index:0}));
  let p,box,score,drag,timer,arm,last=-1,oldLap=-1,chime=false;
  let rotors=[],rows=[],labels=[],angles=[];
  const lap=index=>Math.floor(index/p.n);
  const poses=index=>box.turns.map(r=>r+(box.auto?lap(index)-box.origin:0));
  const xy=(r,a)=>[r*Math.sin(a*Math.PI/180),-r*Math.cos(a*Math.PI/180)];
  const radius=j=>194-(j+.5)*130/p.voices.length;
  const ringWidth=()=>130/p.voices.length;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const spoke=(i,n,html)=>'<g transform="rotate('+i*360/n+')">'+html+'</g>';

  function jewel(r,color){
    const h=Math.min(15,ringWidth()*.38);
    return '<g transform="translate(0 '+(-r)+') scale('+h/15+')" class="lock-stone" style="color:'+color+'">'+
      '<path d="M-18 0L0 -17L18 0L0 17Z" stroke="url(#brass)" stroke-width="1.4" fill="#050b20"/>'+
      '<path d="M-15 0L0 -14L15 0L0 14Z" fill="currentColor"/>'+
      '<path d="M-15 0L0 14L15 0L0 5Z M0 -14L15 0L5 0Z" fill="#050a26" opacity=".38"/>'+
      '<path d="M-15 0L0 -14L0 -5Z M-6 0L0 -6L6 0L0 6Z" fill="white" opacity=".68"/></g>';
  }
  function buildDial(){
    // The fixed outer scale is the clock. The stones belong to the rotating rings.
    dial.innerHTML='<defs>'+
      '<linearGradient id="brass" x1=".12" y1="0" x2=".81" y2="1"><stop stop-color="#91643f"/><stop offset=".26" stop-color="#fff0b9"/><stop offset=".55" stop-color="#a57744"/><stop offset=".8" stop-color="#e8c282"/><stop offset="1" stop-color="#835834"/></linearGradient>'+
      '<radialGradient id="enamel"><stop stop-color="#263959"/><stop offset=".82" stop-color="#101b34"/><stop offset=".98" stop-color="#080f22"/><stop offset="1" stop-color="#2c3446"/></radialGradient>'+
      '<radialGradient id="iris"><stop stop-color="#394366"/><stop offset="1" stop-color="#101831"/></radialGradient>'+
      '<path id="glint" d="M0 -6Q1 -1 5 0Q1 1 0 6Q-1 1 -5 0Q-1 -1 0 -6Z"/>'+
      '</defs><circle r="240" fill="url(#enamel)" stroke="url(#brass)" stroke-width="2"/>'+
      '<circle r="235" fill="none" stroke="#ba965c" stroke-width="1"/>'+
      repeat(p.n*8,i=>spoke(i,p.n*8,'<path d="M0 -234v'+(i%4?4:8)+'" stroke="#ddbf86" opacity="'+(i%4 ? .48 : .92)+'" stroke-width="'+(i%4?1:2)+'"/>'))+
      '<circle r="196" stroke="url(#brass)" stroke-width="1.7" fill="#10182f"/>'+
      repeat(p.n,i=>spoke(i+.5,p.n,'<use href="#glint" y="-213" fill="#b48d57"/><path d="M0 -195V-63" stroke="#7984a2" stroke-width="1" stroke-opacity=".27"/>'))+
      repeat(p.n,i=>spoke(i,p.n,'<g class="lock-label"><path class="shaft" d="M0 -194V-63"/>'+
        '<g transform="translate(0 -213) rotate('+(-i*360/p.n)+')"><circle r="14.5"/><text y="6.5" text-anchor="middle">'+(i+1)+'</text></g></g>'))+
      p.walks.map((walk,j)=>{
        const r=radius(j),color=colors[j],w=ringWidth();
        return '<g class="lock-track" style="color:'+color+'">'+
          '<circle r="'+r+'" stroke="currentColor" stroke-width="'+(w-5)+'" opacity=".065" fill="none"/>'+
          '<circle r="'+r+'" stroke="currentColor" stroke-opacity=".57" stroke-width="1.5" fill="none"/>'+
          '<circle r="'+(r-w/2)+'" stroke="#c2b393" stroke-opacity=".28" stroke-width=".9" fill="none"/>'+
          '<g class="lock-rotor">'+walk.notes.map((hit,i)=>spoke(i,p.n,hit?jewel(r,color):
            '<circle cy="'+(-r)+'" r="4.4" fill="#070e1e" stroke="currentColor" stroke-opacity=".6" stroke-width="1.3"/>')).join('')+
          '</g></g>';
      }).join('')+
      '<g id="lockArm" visibility="hidden"><path d="M-2 -54L0 -211L2 -54Z" fill="#fff6d4"/>'+
      '<path d="M-8 -199H8L0 -189Z" fill="#fff6d4"/></g>'+
      '<circle r="62" fill="url(#iris)" stroke="url(#brass)" stroke-width="3"/>'+
      '<g id="lockHalo">'+repeat(24,i=>spoke(i,24,'<path d="M0 -57v'+(i%3?3:6)+'" stroke="#d7bd89" stroke-width="1.3"/>'))+'</g>'+
      '<g id="lockKey"><path d="M-5 -11A11 11 0 1 1 5 -11L9 5H-9Z" fill="url(#brass)"/></g>'+
      '<g id="lockSun" fill="#ffdd85">'+repeat(8,i=>spoke(i,8,'<path d="M0 -44L4 -24L0 -17L-4 -24Z"/>'))+
      '<circle r="13" fill="#ffedaf"/></g><text id="lockMeter" y="32" text-anchor="middle"></text>';
    rotors=Array.from(dial.querySelectorAll('.lock-rotor'));
    labels=Array.from(dial.querySelectorAll('.lock-label'));
    arm=element('lockArm');angles=[];
  }

  function miniature(walk){
    const pts=walk.path,xx=pts.map(r=>r.x),yy=pts.map(r=>r.y);
    const x=Math.min(...xx),y=Math.max(...yy);
    return '<svg viewBox="'+[x-.45,-y-.45,Math.max(...xx)-x+.9,y-Math.min(...yy)+.9].join(' ')+'" aria-hidden="true">'+
      '<polyline points="'+pts.map(r=>[r.x,-r.y]).join(' ')+'" stroke="currentColor" stroke-width=".14" fill="none" opacity=".66"/>'+
      walk.links.map(({to})=>'<circle r=".35" cx="'+pts[to].x+'" cy="'+(-pts[to].y)+'" fill="currentColor"/>').join('')+'</svg>';
  }
  function buildRack(){
    rack.replaceChildren();
    rows=p.voices.map((voice,j)=>{
      const row=document.createElement('div');
      const arrow=(d,title)=>'<button aria-label="Turn '+voice+' '+title+'" title="'+title+'">'+
        '<svg viewBox="0 0 24 24" aria-hidden="true" transform="scale('+d+' 1)"><path d="M19.8 10A8 8 0 1 0 19 16M20 4v6h-6"/></svg></button>';
      row.style.setProperty('--stone',colors[j]);
      row.innerHTML=arrow(-1,'counterclockwise')+miniature(p.walks[j])+'<span>'+voice+'</span>'+
        '<div class="lock-strip">'+repeat(p.n,()=>'<i></i>')+'</div>'+arrow(1,'clockwise');
      row.firstChild.onclick=()=>turn(j,-1);
      row.lastChild.onclick=()=>turn(j,1);
      rack.append(row);
      return row;
    });
  }
  function paint(){
    const shifts=poses(scene.index),slots=Lock.seats(p,shifts);
    const holes=slots.filter(s=>!s.length).length,clashes=slots.filter(s=>s.length>1).length;
    const linked=box.linked;
    panel.classList.toggle('unlatched',linked);
    dial.setAttribute('aria-label',linked?'The lock is open. All rings move together.':
      'Music box dial. Empty beats '+slots.flatMap((s,i)=>s.length?[]:[i+1]).join(', ')+
      '. Crowded beats '+slots.flatMap((s,i)=>s.length>1?[i+1]:[]).join(', ')+'. Use the instrument buttons to turn the rings.');
    element('lockMeter').textContent=(p.n-holes)+' / '+p.n;
    element('lockStatus').textContent=linked?(box.auto?'Linked · passing the tune':'Linked · turn the whole band'):
      holes+' empty · '+clashes+' crowded';
    element('lockCue').textContent=linked?'Open! Turn any ring to pass the tune.':
      'Drag the rings. Give each beat one jewel.';
    wind.textContent=linked?(box.auto?'Hold':'Auto-turn'):timer?'Pause':'Wind up';
    hint.textContent=linked?'Scramble':'Nudge';
    hint.title=linked?'Separate the rings again':'Move one step toward the closest solution';
    wind.title=linked?'Turn the linked rings one step each lap':'Let the music box solve the lock';
    for(const [i,label] of labels.entries()){
      const active=slots[i];
      label.classList.toggle('empty',!active.length);
      label.classList.toggle('crowded',active.length>1);
      label.style.setProperty('--lamp',active.length===1?colors[active[0]]:active.length?'#ff887b':'#8996ae');
    }
    for(const [j,row] of rows.entries()){
      const angle=shifts[j]*360/p.n;
      // Wrap through north by the short arc.
      const previous=angles[j]??angle;
      angles[j]=previous+Lock.mod(angle-previous+180,360)-180;
      rotors[j].style.transform='rotate('+angles[j]+'deg)';
      const cells=row.querySelectorAll('i');
      const beats=[];
      cells.forEach((cell,i)=>{
        const hit=slots[i].includes(j);
        cell.classList.toggle('lit',hit);
        if(hit)beats.push(i+1);
      });
      row.querySelector('.lock-strip').setAttribute('aria-label','Beats '+beats.join(', '));
    }
    Array.from(tabs.children).forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(boxes[i]===box));
      b.classList.toggle('complete',boxes[i].linked);
    });
    oldLap=lap(scene.index);
  }
  function cancelWind(){
    if(timer){clearInterval(timer);timer=null;}
  }
  function turn(j,step,automatic=false){
    if(!automatic)cancelWind();
    if(box.linked)box.turns=box.turns.map(r=>r+step);
    else {
      box.turns[j]+=step;
      if(Lock.seats(p,box.turns).every(s=>s.length===1)){
        cancelWind();box.linked=box.auto=true;box.origin=lap(scene.index);
        chime=true;drag=null;
      }
    }
    paint();
  }
  function nudge(){
    const move=Lock.advice(p,box.turns);
    if(move.ring>=0)turn(move.ring,move.delta,true);
  }
  hint.onclick=()=>{
    cancelWind();
    if(!box.linked){nudge();return;}
    Object.assign(box,{turns:Lock.scramble(p),linked:false,auto:false});
    chime=false;paint();
  };
  wind.onclick=()=>{
    if(box.linked){
      box.turns=poses(scene.index);box.origin=lap(scene.index);box.auto=!box.auto;
    }else if(timer)cancelWind();
    else{
      timer=setInterval(()=>{
        if(piece!==scene || document.hidden){cancelWind();return;}
        nudge();
      },550);
      nudge();
    }
    paint();
  };

  function polar(event){
    const rect=dial.getBoundingClientRect();
    const x=event.clientX-rect.x-rect.width/2,y=event.clientY-rect.y-rect.height/2;
    return {r:500*Math.hypot(x,y)/rect.width,angle:Math.atan2(y,x)};
  }
  dial.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    const {r,angle}=polar(e);
    if(r<61||r>202)return;
    const j=Math.max(0,Math.min(rows.length-1,Math.floor((194-r)/ringWidth())));
    cancelWind();paint();
    drag={j,angle,id:e.pointerId,travel:0,steps:0};
    dial.setPointerCapture(e.pointerId);
    dial.classList.add('turning');
  };
  dial.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {angle,r}=polar(e);
    if(r<35)return;
    const d=angle-drag.angle;
    drag.travel+=Math.atan2(Math.sin(d),Math.cos(d))*p.n/(2*Math.PI);
    drag.angle=angle;
    const difference=Math.round(drag.travel)-drag.steps;
    if(difference){drag.steps+=difference;turn(drag.j,difference);}
  };
  dial.onlostpointercapture=dial.onpointercancel=()=>{drag=null;dial.classList.remove('turning');};
  dial.onpointerup=e=>{
    if(drag && e.pointerId===drag.id && !drag.steps && Math.abs(drag.travel)<.15)turn(drag.j,1);
    drag=null;dial.classList.remove('turning');
  };
  function frame(pos,time=0,reduce=false,clip){
    const i=pos<0?scene.index:pos,slot=i%p.n,here=pos<0?-1:slot;
    if(oldLap!==lap(i)&&box.auto)paint();
    if(last!==here){
      last=here;
      labels.forEach((el,j)=>el.classList.toggle('now',j===here));
      dial.querySelectorAll('.lock-stone.chiming').forEach(node=>node.classList.remove('chiming'));
      if(clip)for(const j of clip.players){
        const step=Lock.mod(slot-clip.shifts[j],p.n);
        rotors[j].children[step].firstElementChild.classList.add('chiming');
      }
      rows.forEach((row,j)=>{
        row.classList.toggle('sings',!!clip?.players.includes(j));
        row.querySelectorAll('i').forEach((cell,b)=>cell.classList.toggle('now',here===b));
      });
      arm.setAttribute('visibility',pos<0||reduce?'hidden':'visible');
    }
    if(pos>=0&&!reduce)arm.setAttribute('transform','rotate('+360*(slot+Math.min(1,time/clip.duration))/p.n+')');
  }
  function refresh(){
    const slug=location.hash.split('/')[1];
    const i=Math.max(0,Lock.puzzles.findIndex(q=>q.slug===slug));
    const reload=p && p!==Lock.puzzles[i] && session;
    if(reload)stop();
    cancelWind();drag=null;
    if(box)box.index=scene.index;
    box=boxes[i];p=Lock.puzzles[i];score=cache.get(p);
    scene.index=box.index;chime=box.linked;
    buildDial();buildRack();paint();last=-2;frame(-1);
    Concert.credit(element('lockCredit'),p.name,score?.credit);
    if(reload)start();
  }
  Array.from(tabs.children).forEach((b,i)=>b.onclick=()=>{
    if(p!==Lock.puzzles[i])location.hash='lock/'+Lock.puzzles[i].slug;
  });
  const scene={
    index:0,frame,refresh,
    async prepare(api){
      const current=p,s=session;
      if(!cache.has(current)){
        const result=await Lock.arrange(api,current,()=>session===s);
        if(result)cache.set(current,result);
      }
      return cache.get(current);
    },
    accept(value){score=value;Concert.credit(element('lockCredit'),p.name,score.credit);},
    list:()=>score.timeline,
    playBeat(beat,index){
      const shifts=poses(index),slots=Lock.seats(p,shifts);
      const clip=Lock.sound(beat,slots[index%p.n],box.linked,chime);
      chime=false;
      clip.shifts=shifts;
      clip.caption='Beat '+(index%p.n+1)+' / '+p.n;
      return clip;
    },
    reset(){
      cancelWind();chime=false;scene.index=0;
      Object.assign(box,{turns:p.start.slice(),linked:false,auto:false,origin:0,index:0});
      paint();frame(-1);
    }
  };
  return scene;
})();
