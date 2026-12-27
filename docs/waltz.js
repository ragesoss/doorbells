'use strict';
pieces.waltz=(()=>{
  const picker=element('forkTake'),listen=element('forkListen'),chart=element('forkChart'),map=element('forkPath');
  const cache=new Map(),tiles=[];
  let score,mode='both',last=-1;
  const slugs=['','silent','reunion','apart'];
  const chosen=()=>Fork.takes[picker.selectedIndex];

  function drawMap(){
    const [a,b]=Fork.routes;
    const xy=p=>[p.x+4,4-p.y];
    const line=(path,stroke)=>'<polyline points="'+path.map(xy).join(' ')+'" fill="none" stroke="'+stroke+'" stroke-width=".09" stroke-linejoin="round"/>';
    map.innerHTML=line(a,'#9bb4db')+line(a.slice(2,6),'#ff9fd1')+line(b.slice(2,6),'#79ffeb')+
      Fork.routes.map((row,j)=>row.map((p,i)=>{
        if(j && !Fork.separate(i))return '';
        const cls=Fork.separate(i)?(j?'east':'west'):'common';
        return '<g transform="translate('+xy(p)+')" data-step="'+i+'" class="'+cls+'">'+
          '<circle r=".34"/><text y=".13" text-anchor="middle">'+(i+1)+'</text></g>';
      }).join('')).join('');
  }
  function frame(pos){
    const i=pos<0?scene.index:pos;
    if(i===last)return;
    last=i;
    tiles.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
    map.querySelectorAll('g').forEach(g=>g.classList.toggle('here',+g.dataset.step===i));
    const row=score?.frames[i];
    const field=element('forkReading'),tip=element('forkTip');
    if(!row){
      field.textContent='The paths meet again in room 6.';
      tip.textContent='Press Play to hear both bands. Tap a column to jump.';
      return;
    }
    const {gap,changes,different}=row;
    field.textContent='Phrase '+(i+1)+' · map gap '+gap.toFixed(3)+' · '+changes.length+' setting'+(changes.length===1?'':'s')+' · '+different+' unmatched notes';
    const result= !changes.length ? (i<3?'The bands start together.':'Both bands have exactly the same settings again.') :
      !different?'Different settings, identical notes.':!gap?'One map position, two performances.':
      Fork.separate(i)?'The bands take different doors.':'Same target, different bands.';
    tip.textContent=(mode==='delta'&&!different?'Silence. ':'')+result+
      (changes.length && changes.length<=3?' '+changes.join(' · ')+'.':'');
  }
  function refresh(){
    chooseButton(listen,mode);
    const issue=['Room','Map','Settings','Notes'];
    chart.replaceChildren();tiles.length=0;
    const labels=document.createElement('div');
    labels.innerHTML='<span>Phrase</span>'+issue.map(s=>'<span>'+s+'</span>').join('');
    chart.append(labels);
    for(let i=0;i<14;i++){
      const button=document.createElement('button'),r=score?.frames[i];
      const flags=[Fork.separate(i),r?.gap,r?.changes.length,r?.different];
      button.innerHTML='<b>'+(i+1)+'</b>'+flags.map(v=>'<i class="'+(v===undefined?'pending':v?'different':'same')+'"></i>').join('');
      const changed=issue.filter((_,k)=>flags[k]);
      button.setAttribute('aria-label','Phrase '+(i+1)+(r?', differences in '+(changed.join(', ')||'nothing'):''));
      button.onclick=()=>Concert.seek(scene,i);
      tiles.push(button);chart.append(button);
    }
    Concert.credit(element('forkCredit'),'Perplexity Waltz',score?.credit);
    last=-1;frame(-1);
  }
  function switchTake(){
    const {seed,cue}=chosen();
    score=cache.get(seed);scene.index=cue;refresh();restartPiece();
  }
  picker.onchange=()=>{
    const tag=slugs[picker.selectedIndex];
    history.replaceState(null,'','#waltz'+(tag?'/'+tag:''));
    switchTake();
  };
  for(const button of listen.children)button.onclick=()=>{
    mode=button.value;chooseButton(listen,mode);last=-1;Concert.seek(scene,scene.index);
  };
  drawMap();
  const scene={
    index:chosen().cue,frame,
    refresh(){
      const i=Math.max(0,slugs.indexOf(location.hash.split('/')[1]));
      if(picker.selectedIndex===i)refresh();
      else {picker.selectedIndex=i;switchTake();}
    },
    async prepare(api){
      const {seed}=chosen(),s=session;
      if(!cache.has(seed)){
        const concert=await Fork.perform(api,seed,()=>session===s);
        if(concert)cache.set(seed,concert);
      }
      return cache.get(seed);
    },
    accept(result){score=result;refresh();},
    list:()=>score.frames.map(row=>Fork.mix(row,mode)),
    reset(){picker.selectedIndex=0;mode='both';picker.onchange();}
  };
  return scene;
})();
