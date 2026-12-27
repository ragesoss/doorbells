'use strict';
pieces.clock=(()=>{
  const pick=element('clockTune'),rewind=element('restartClock'),path=element('clockPath');
  const chart=element('passes'),source=element('clockCredit');
  const cache=new Map();
  let score,plan,shift=0,restart=false,last='',buttons=[];
  function frame(i,time=0,reduce=false){
    const index=i<0?scene.index:i;
    const p=plan[index],take=score?.takes[index][p.loose?'loose':'close'];
    const bar=take && i>=0 && !reduce?Math.min(p.length-1,Math.floor(time*p.length/take.duration)):0;
    const stamp=index+'/'+bar;
    if(stamp===last)return;
    last=stamp;
    for (const [k,b] of buttons.entries()){
      b.setAttribute('aria-pressed',String(k===index));
      b.style.setProperty('--through',k===index?100*bar/p.length+'%':'0%');
    }
    const room=(p.room+bar)%8;
    for(const [j,b] of Array.from(path.children).entries())b.classList.toggle('cursor',j===room);
    const count=take?.events.filter(e=>e.why.part==='melody').length;
    element('clockRead').textContent='Room '+(p.room+1)+' · '+(p.loose?'loose':'close')+(count?' · '+count+' lead notes':'');
  }
  function draw(){
    const bars=score?.bars||Crooked.fallback[pick.value];
    const rows=Crooked.pattern(bars,shift,restart);
    plan=rows.flat();
    buttons=[];chart.replaceChildren();
    rows.forEach((row,j)=>{
      const line=document.createElement('div'),label=document.createElement('span');
      label.textContent='Pass '+(j+1);line.append(label);
      for(const p of row) {
        const i=buttons.length,b=document.createElement('button');
        b.className=p.loose?'loose':'close';
        b.textContent=p.room+1;
        b.style.flex=p.length;
        b.style.setProperty('--cell',100/p.length+'%');
        b.setAttribute('aria-label','Pass '+(j+1)+', phrase '+(i%bars.length+1)+', room '+(p.room+1)+(p.loose?', loose':', close'));
        b.onclick=()=>Concert.seek(scene,i);
        buttons.push(b);line.append(b);
      }
      chart.append(line);
    });
    element('clockShift').textContent=shift+1;
    rewind.setAttribute('aria-pressed',String(restart));
    element('clockRule').textContent=(restart?'The walker restarts in room '+(shift+1)+' each pass.':
      pick.value==='Solventless Hop'?'18 bars move the start ahead two rooms each pass.':'32 bars bring the walker back to the same room.');
    Concert.credit(source,pick.value,score?.credit);
    last='';frame(-1);
  }
  function edit(delta){
    shift=(shift+delta+8)%8;
    draw();Concert.seek(scene,scene.index);
  }
  for(const [i,on] of Crooked.track.notes.entries()){
    const b=document.createElement('button');
    b.textContent=i+1;b.className=on?'loose':'close';
    b.setAttribute('aria-label','Start in room '+(i+1)+(on?', forced':', choice'));
    b.onclick=()=>edit(i-shift);
    path.append(b);
  }
  element('clockMinus').onclick=()=>edit(-1);
  element('clockPlus').onclick=()=>edit(1);
  rewind.onclick=()=>{restart=!restart;edit(0);};
  pick.onchange=()=>{scene.index=0;score=cache.get(pick.value);draw();restartPiece();};
  const scene={
    index:0,frame,refresh:draw,
    async prepare(api){
      const name=pick.value;
      if(!cache.has(name))cache.set(name,await Crooked.arrange(api,name));
      return cache.get(name);
    },
    accept(result){score=result;draw();},
    list:()=>plan.map((p,i)=>score.takes[i][p.loose?'loose':'close']),
    reset(){pick.selectedIndex=0;shift=0;scene.index=0;restart=false;score=cache.get(pick.value);draw();}
  };
  return scene;
})();
