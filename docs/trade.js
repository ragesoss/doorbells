'use strict';
pieces.alibi=(()=>{
  const maps=[element('caseA'),element('caseB')],hint=element('caseHint');
  const answers=element('caseChoices'),listen=element('caseListen'),report=element('caseReport');
  const cursor=element('caseCursor'),pick=element('caseNumber');
  let cards,card,number=-1,score,show=false,solved=false,source,last;
  function chart(){
    const points=[{x:0,y:-1},...card.routes.flatMap(r=>r.path)];
    const bounds=key=>{
      const values=points.map(r=>r[key]);
      return [Math.min(...values),Math.max(...values)];
    };
    const [x,u]=bounds('x'),[y,v]=bounds('y'),size=Math.max(u-x,v-y)+1.25;
    for(const [k,r] of card.routes.entries()){
      const end=r.path.at(-1),svg=maps[k];
      svg.setAttribute('viewBox',[(u+x-size)/2,(-v-y-size)/2,size,size].join(' '));
      svg.setAttribute('aria-label','Map '+'AB'[k]+'. Banjo bars '+r.links.map(l=>l.to+1).join(', '));
      svg.innerHTML='<polyline points="0,1 '+r.path.map(p=>[p.x,-p.y]).join(' ')+'" stroke="#aabbe0" stroke-width=".1" fill="none"/>'+
        '<path d="M-.2 1.1L0 .9L.2 1.1" stroke="white" stroke-width=".09" fill="none"/>'+
        '<circle cx="'+end.x+'" cy="'+(-end.y)+'" r=".23" stroke="white" stroke-width=".09" fill="#111b38"/>'+
        r.notes.map((banjo,i)=>'<g transform="translate('+r.path[i].x+' '+(-r.path[i].y)+')" class="'+(banjo?'banjo':'dobro')+'">'+
          '<rect x="-.38" y="-.38" width=".76" height=".76" rx=".17"/><text y=".14" text-anchor="middle">'+(i+1)+'</text></g>').join('');
    }
  }
  function frame(pos){
    const b=pos<0?scene.index:pos;
    const key=[b,source,show,solved].join('/');
    if(key===last)return;
    last=key;
    for(const svg of maps){
      svg.querySelector('.here')?.classList.remove('here');
      svg.querySelectorAll('g')[b].classList.add('here');
    }
    const sound=card.routes[source].notes[b]?'Banjo':'Dobro';
    cursor.textContent='Bar '+(b+1)+(show||solved?' · '+sound:'');
    cursor.dataset.voice=show||solved?sound:'';
    Array.from(listen.children).forEach((button,k)=>button.setAttribute('aria-pressed',String(k===source)));
  }
  function setHint(value){
    show=value;hint.setAttribute('aria-pressed',String(show));frame(-1);
  }
  function deal(i){
    card=cards[i];number=i;source=card.target;
    pick.textContent='Case '+(i+1)+' / '+cards.length;
    answers.hidden=false;listen.hidden=true;hint.hidden=false;
    report.textContent='Which map fits the music?';
    solved=false;last='';scene.index=0;
    chart();setHint(show);
    Concert.seek(scene,0);
  }
  function refresh(){
    cards=Alibi.cases();
    const id=Number(location.hash.split('/')[1]);
    const i=Number.isInteger(id)&&id>=1&&id<=cards.length?id-1:0;
    if(number!==i)deal(i);
    Concert.credit(element('caseCredit'),'Cognitive Surrender',score?.credit);
  }
  function guess(answer){
    const {first,routes}=card;
    solved=true;
    const lead=answer===card.answer?'Right! ':'';
    report.textContent=lead+(first<0?'Both fit. The banjo plays in bars '+routes[0].links.map(l=>l.to+1).join(', ')+'.':
      'Map '+card.answer+' fits. Bar '+(first+1)+' is the first difference.');
    answers.hidden=true;listen.hidden=false;hint.hidden=true;frame(-1);
  }
  for(const b of answers.children)b.onclick=()=>guess(b.value);
  Array.from(listen.children).forEach((b,i)=>b.onclick=()=>{
    source=i;Concert.seek(scene,Math.max(0,card.first));
  });
  hint.onclick=()=>setHint(!show);
  const turn=step=>{location.hash='alibi/'+(1+(number+step+cards.length)%cards.length);};
  element('casePrev').onclick=()=>turn(-1);
  element('caseNext').onclick=()=>turn(1);
  const scene={
    index:0,frame,refresh,list:()=>Alibi.play(score,number,card.routes[source]),
    prepare:api=>score||Alibi.prepare(api),
    accept(result){score=result;refresh();},
    reset(){show=false;deal(number);}
  };
  return scene;
})();
