'use strict';
pieces.ear=(()=>{
  const size=element('steps'),board=element('maze'),progress=element('guess');
  const status=element('result'), hear=element('listenTo');
  let target='',answer='',mode='call',last=-1,round=0;
  const solved=()=>answer===target;

  function drawPath() {
    const rooms=Ear.path(answer),tip=rooms.at(-1);
    const x=pos=>pos.x*32,y=pos=>-pos.y*32;
    const grid=[{x:0,y:-1},...rooms];
    const xs=grid.map(x),ys=grid.map(y);
    const cx=(Math.max(...xs)+Math.min(...xs))/2, cy=(Math.max(...ys)+Math.min(...ys))/2;
    const width=Math.max(288,Math.max(...xs)-Math.min(...xs)+120);
    const height=Math.max(170,Math.max(...ys)-Math.min(...ys)+100);
    board.setAttribute('viewBox',[cx-width/2,cy-height/2,width,height].join(' '));
    const path=grid.map(r=>[x(r),y(r)].join(',')).join(' ');
    let svg='<defs><pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">'+
      '<circle r="1.35" fill="#506484" cx="16" cy="16"/></pattern></defs>'+
      '<rect x="-700" y="-320" width="1400" height="640" fill="url(#grid)"/>';
    for(const [i,r] of rooms.entries()) {
      const c=i===0?'#fff1c0':answer[i-1]==='L'?'#78f3de':'#ffa2d0';
      svg+='<rect x="'+(x(r)-14)+'" y="'+(y(r)-14)+'" width="28" height="28" rx="5" fill="'+c+'" opacity=".22"/>';
    }
    svg+='<polyline points="'+path+'" stroke="#fff3c5" stroke-width="2" opacity=".72" fill="none" stroke-linejoin="round"/>'+
      '<path d="M-5 36L0 28L5 36Z" fill="#fce8b4"/>';
    for(const [i,r] of rooms.entries()) {
      const c=i===0?'#ffda83':answer[i-1]==='L'?'#78f3de':'#ffa2d0';
      svg+='<circle cx="'+x(r)+'" cy="'+y(r)+'" r="4" fill="'+c+'"/>';
    }
    svg+='<circle cx="'+x(tip)+'" cy="'+y(tip)+'" r="9" fill="none" stroke="'+(solved()?'#ffda83':'white')+'" stroke-width="2"/>';
    if(answer.length<target.length) for (const turn of ['L','R']) {
      const next=Ear.path(answer+turn);
      if (!next) continue;
      const r=next.at(-1),c=turn==='L'?'#78f3de':'#ffa2d0';
      svg+='<text x="'+x(r)+'" y="'+(y(r)+5)+'" fill="'+c+'" text-anchor="middle" font-size="14" font-weight="650">'+turn+'</text>';
    }
    board.innerHTML=svg;
  }
  function refresh() {
    drawPath();
    last=-1;
    progress.replaceChildren();
    for(let i=0;i<target.length;i++) {
      const btn=document.createElement('button');
      btn.textContent=answer[i]||'·';
      btn.dataset.side=answer[i]||'';
      btn.disabled=i>=answer.length;
      btn.setAttribute('aria-label',answer[i]?'Redo from turn '+(i+1):'Turn '+(i+1));
      btn.onclick=()=>edit(answer.slice(0,i));
      progress.append(btn);
    }
    element('undo').disabled=!answer;
    element('clue').disabled=solved();
    for (const b of element('turns').children) b.disabled=answer.length===target.length;
    hear.lastElementChild.disabled=!answer;
    if (!answer) mode='call';
    chooseButton(hear,mode);
    progress.classList.toggle('won',solved());
    if (!answer) status.textContent='Trace the call with the two turn buttons.';
    else if (solved()) status.textContent='You found the exit! Every turn matches.';
    else if (answer.length===target.length) {
      const mistakes=[...answer].filter((v,i)=>v!==target[i]).length;
      status.textContent=mistakes+(mistakes===1?' turn differs.':' turns differ.')+' Tap a step to retry from there.';
    } else if (!Ear.path(answer+'L') && !Ear.path(answer+'R')) {
      status.textContent='Both doors lead back. Undo a turn.';
    } else status.textContent=answer.length+' of '+target.length+' turns · tap a step to redo it';
  }
  function edit(next) {
    if (next.length>target.length) return;
    if (!Ear.path(next)) {
      status.textContent='That door leads back to a visited square. Try the other turn or undo.';
      return;
    }
    answer=next;
    refresh();
  }
  function next() {
    target=Ear.pick(+size.value,target);
    answer='';mode='call';round++;
    refresh();restartPiece();
  }
  function frame(pos,reduce=false) {
    const index=reduce||pos<0?-1:Math.floor(pos/4);
    if (index===last) return;
    last=index;
    Array.from(progress.children).forEach((b,i)=>b.classList.toggle('beat',i===index));
  }
  for (const b of element('turns').children) b.onclick=()=>edit(answer+b.value);
  for (const b of hear.children) b.onclick=()=>{
    mode=b.value;chooseButton(hear,mode);restartPiece();
  };
  element('undo').onclick=()=>edit(answer.slice(0,-1));
  element('clue').onclick=()=>{
    const i=[...target].findIndex((turn,j)=>answer[j]!==turn);
    if (i>=0) status.textContent='Turn '+(i+1)+(target[i]==='L'?' is low. Go left.':' is high. Go right.');
  };
  size.onchange=element('another').onclick=next;
  return {
    get length(){return 4*(target.length+2);},
    source:()=>mode+round,
    score:(pos,w)=>Ear.score(mode==='call'?target:answer,pos,w),
    frame,refresh:()=>target?refresh():next(),reset:()=>{size.value=4;next();},
    key(key) {
      const button={l:'leftTurn',r:'rightTurn',Backspace:'undo'}[key.length===1?key.toLowerCase():key];
      if (!button) return false;
      element(button).click();return true;
    }
  };
})();
