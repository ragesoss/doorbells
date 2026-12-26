'use strict';
pieces.precision=(()=>{
  const digits=element('digits'),rule=element('rule'),extras=element('extras');
  const map=element('detours'),line=element('precisionLine');
  const slots=Rounding.slots;
  let result,only=false,last=-1;

  function frame(pos,reduce=false) {
    const i=reduce?-1:pos;
    if (last===i) return;
    last=i;
    line.querySelector('.now')?.classList.remove('now');
    const spot=map.querySelector('.marker');
    spot.setAttribute('visibility',i<0?'hidden':'visible');
    if (i<0) return;
    line.children[i].classList.add('now');
    spot.setAttribute('cx',slots[i].x);
    spot.setAttribute('cy',-slots[i].y);
    spot.classList.toggle('rest',!result.present[i] || (only && !slots[i].extra));
  }

  function refresh() {
    result=Rounding.read(+digits.value,rule.value);
    const {length,gap,present}=result;
    element('fewer').disabled=digits.value===digits.min;
    element('more').disabled=digits.value===digits.max;
    element('bitCount').textContent=digits.value;
    chooseButton(element('shortcuts'),digits.value);
    extras.setAttribute('aria-pressed',String(only));
    element('precision').classList.toggle('extended',gap===0n);
    element('roomCount').textContent=length.toLocaleString('en-US')+' rooms · '+(gap?'exact match':'32 extra');
    element('gap').textContent=gap?'Gap of '+gap.toLocaleString('en-US')+(gap===1n?' step':' steps'):'Rounded values tie';
    element('roundHint').textContent=gap
      ? (only?'Silence. There are no extra rooms.':'The rounded target stays below the nearest blocks. Both stay short.')
      : 'The target rounds to the same depth as two blocks. Each grows by 16 rooms.';

    const active=i=>present[i] && (!only || slots[i].extra);
    const points=slots.filter((_,i)=>present[i]).map(s=>s.x+','+(-s.y)).join(' ');
    const className=i=>(slots[i].extra?'gold':'blue')+(active(i)?' on':'');
    const cells=slots.map(({x,y},i)=>'<rect x="'+(x-.45)+'" y="'+(-y-.45)+'" width=".9" height=".9" rx=".16" class="'+className(i)+'"/>').join('');
    map.innerHTML=cells+'<polyline points="'+points+'"/><circle r=".29" class="marker" visibility="hidden"/>';
    line.innerHTML=slots.map((_,i)=>'<i class="'+className(i)+'"></i>').join('');
    last=-1;
  }

  digits.oninput=rule.onchange=refresh;
  element('fewer').onclick=()=>{digits.stepDown();refresh();};
  element('more').onclick=()=>{digits.stepUp();refresh();};
  for (const b of element('shortcuts').children) b.onclick=()=>{digits.value=b.value;refresh();};
  extras.onclick=()=>{only=!only;refresh();};
  function reset(){digits.value=71;rule.value='nearest';only=false;refresh();}
  return {length:slots.length,refresh,frame,reset,
    source:()=>result.length+'-'+only,
    score:(pos,w)=>Rounding.score(result,only,pos,w)};
})();
