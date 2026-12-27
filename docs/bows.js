'use strict';
pieces.fiddler=(()=>{
  const letters=['bowL','bowR'],solo=element('bowSolo'),map=element('bowMap'),line=element('bowLine');
  let words=[45,18],only=false,score,tracks=[],last=-1;

  function plot(){
    const trail=score?[score.origin,...score.steps.map(s=>s[0].position)]:Fiddlers.targets;
    const xs=trail.map(p=>p.energy),ys=trail.map(p=>p.brightness);
    const left=Math.min(...xs),bottom=Math.min(...ys);
    const xy=p=>[26+260*(p.energy-left)/Math.max(.05,Math.max(...xs)-left),
      163-129*(p.brightness-bottom)/Math.max(.05,Math.max(...ys)-bottom)];
    const points=trail.map(xy);
    const path=points.join(' ');
    map.innerHTML='<path d="M16 12V176H306M16 56H306M16 116H306M110 12V176M210 12V176" stroke="#324062" fill="none"/>'+
      '<text x="24" y="17">Brightness ↑</text><text x="228" y="196">Energy →</text>'+
      '<polyline points="'+path+'" stroke="'+(score?'#7ff4de':'#93afd9')+'" fill="none" stroke-width="'+(score?6:2)+'"/>'+
      (score?'<polyline points="'+path+'" stroke="#ff9fd1" fill="none" stroke-width="2"/>':'')+
      points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="4.6" stroke="'+(score?'#ff9fd1':'#9eb0d9')+'" fill="#0c1633" stroke-width="2.5"/>').join('')+
      '<circle id="bowDot" r="10" visibility="hidden" stroke="white" stroke-width="2" fill="none"/>';
    element('bowCaption').textContent=score?'Two players · one Evolve trail':'Shared targets · press Play to evolve';
  }
  function frame(pos){
    const i=pos<0?scene.index:pos;
    if(i===last)return;
    last=i;
    Array.from(line.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    const point=map.querySelectorAll('circle')[i+(score?1:0)];
    const dot=element('bowDot');
    for(const key of ['cx','cy'])dot.setAttribute(key,point.getAttribute(key));
    dot.setAttribute('visibility','visible');
    const same=words[0]===words[1],t=tracks[i];
    element('bowReport').textContent=same && only?'Silence · both parts match':
      t?'Phrase '+(i+1)+' · '+t.shared+' shared notes · '+t.different+' unmatched':
      'Tap a bit to change a phrase. The opening and closing phrases stay together.';
    const posn=score?.steps[i][0].position;
    element('bowPoint').textContent=posn?'Both at '+posn.energy.toFixed(3)+' energy · '+posn.brightness.toFixed(3)+' brightness':'';
  }
  function draw(){
    const routes=words.map(Fiddlers.route);
    tracks=score?score.steps.map((steps,i)=>Fiddlers.mix(steps[routes[0][i]].take,steps[routes[1][i]].take,only)):[];
    letters.forEach((id,k)=>Array.from(element(id).children).forEach((b,j)=>{
      const v=routes[k][j+1];
      b.textContent=v;b.setAttribute('aria-pressed',String(v==='1'));
    }));
    Array.from(line.children).forEach((b,i)=>b.classList.toggle('changed',routes[0][i]!==routes[1][i]));
    solo.setAttribute('aria-pressed',String(only));
    last=-1;frame(-1);
  }
  function update(index){
    draw();
    Concert.seek(scene,index);
  }
  function refresh(){
    Concert.credit(element('bowCredit'),'Mode Collapse',score?.credit);
    plot();draw();
  }
  for(let i=0;i<8;i++){
    const button=document.createElement('button');
    button.textContent=i+1;button.setAttribute('aria-label','Jump to phrase '+(i+1));
    button.onclick=()=>Concert.seek(scene,i);
    line.append(button);
    if(i>0 && i<7)letters.forEach((id,j)=>{
      const b=document.createElement('button');
      b.setAttribute('aria-label',(j?'Right':'Left')+' player, vary phrase '+(i+1));
      b.onclick=()=>{words[j]^=1<<(6-i);update(i);};
      element(id).append(b);
    });
  }
  solo.onclick=()=>{
    only=!only;
    const j=Fiddlers.route(words[0]).split('').findIndex((v,i)=>v!==Fiddlers.route(words[1])[i]);
    update(only && j>=0?j:scene.index);
  };
  element('bowMatch').onclick=()=>{words[1]=words[0];update(scene.index);};
  const scene={
    index:1,frame,refresh,list:()=>tracks,
    prepare:api=>score||Fiddlers.prepare(api),
    accept(result){score=result;refresh();},
    reset(){words=[45,18];only=false;scene.index=1;refresh();}
  };
  return scene;
})();
