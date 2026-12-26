'use strict';
pieces.organ=(()=>{
  const dial=element('dial'),roll=element('roll'),pick=element('outline'),hold=element('holdRay');
  const {columns,rows}=Strip;
  const colors=['#151f3b','#70d6ff','#ffda83','#ff8fab'];
  let walk,mode='both',fixed=null,column=0,last=-1;

  function frame(pos,reduce=false) {
    column=fixed??(pos<0||reduce?0:Math.floor(pos/2));
    if (column===last) return;
    last=column;
    const a=Strip.angle(column);
    const dx=Math.cos(a)*walk.radius,dy=-Math.sin(a)*walk.radius;
    let svg='<path d="M0 0L'+dx+' '+dy+'" stroke="white" stroke-width=".035"/>';
    walk.grid[column].forEach((code,j)=>{
      if (!Strip.audible(code,mode)) return;
      const r=Math.sqrt((j+.5)/rows);
      svg+='<circle cx="'+(dx*r)+'" cy="'+(dy*r)+'" r=".078" fill="'+colors[code]+'" stroke="#13182b" stroke-width=".023"/>';
    });
    element('ray').innerHTML=svg;
    element('cursor').setAttribute('x',column);
    roll.setAttribute('aria-valuenow',column+1);
  }

  function draw() {
    const {disk,rooms,radius,grid}=walk;
    const squares=rooms.map(r=>'<rect x="'+(r.x-disk.x-.48)+'" y="'+(disk.y-r.y-.48)+'" width=".96" height=".96" rx=".08" fill="#235981"/>');
    const points=rooms.map(r=>[r.x-disk.x,disk.y-r.y].join(',')).join(' ');
    dial.innerHTML='<circle r="'+radius+'" stroke="#8cace5" stroke-width=".04" fill="#0c142d"/>'+squares.join('')+
      '<polyline points="'+points+'" stroke="#93cef5" stroke-width=".045" fill="none"/><g id="ray"></g>';
    const dots=grid.map((cell,i)=>cell.map((code,j)=>{
      const opacity=code && !Strip.audible(code,mode) ? .12 : 1;
      return '<rect x="'+i+'" y="'+(rows-1-j)+'" fill="'+colors[code]+'" opacity="'+opacity+'" width=".91" height=".91" rx=".14"/>';
    }).join('')).join('');
    roll.innerHTML=dots+'<rect id="cursor" width="1" height="'+rows+'" fill="#ffffff28" stroke="white" stroke-width=".14"/>';
    const gaps=grid.flat().filter(c=>c>1).length;
    element('area').textContent=(100*rooms.length/(Math.PI*disk.r2)).toFixed(2)+'% filled';
    element('emptyCount').textContent=gaps+' gap samples';
    element('organHint').textContent=!gaps && mode==='gaps'?'Silence. No gaps in this walk.':
      'Blue plays rooms. Gold plays space before the first room. Pink plays space between rooms.';
    chooseButton(element('layer'),mode);
    last=-1;
    frame(column*2);
  }

  function pin(i) {
    fixed=i;
    hold.setAttribute('aria-pressed',String(i!==null));
    hold.textContent=i===null?'Hold ray':'Resume sweep';
    frame(column*2);
  }
  function refresh(){
    if(!pick.length) Strip.choices().forEach(({name,word},i)=>pick.add(new Option(i<4?name:name+' · '+word,i)));
    walk=Strip.survey(Strip.choices()[+pick.value].word);
    draw();
  }
  pick.onchange=refresh;
  for (const b of element('layer').children) b.onclick=()=>{mode=b.value;draw();};
  hold.onclick=()=>pin(fixed===null?column:null);
  function seek(e){
    const box=roll.getBoundingClientRect();
    pin(Math.min(columns-1,Math.max(0,Math.floor(columns*(e.clientX-box.left)/box.width))));
  }
  roll.onpointerdown=e=>{roll.setPointerCapture(e.pointerId);seek(e);};
  roll.onpointermove=e=>{if(roll.hasPointerCapture(e.pointerId)) seek(e);};
  roll.onkeydown=e=>{
    const target={ArrowLeft:column-1,ArrowRight:column+1,ArrowDown:column-1,ArrowUp:column+1,Home:0,End:columns-1}[e.key];
    if(typeof target==='number'){e.preventDefault();pin((target+columns)%columns);}
  };
  const reset=()=>{mode='both';pick.value=0;column=0;pin(null);refresh();};
  return {length:2*columns,frame,refresh,reset,
    source:()=>walk.word+mode+(fixed===null?'moving':'held'),
    score:(pos,w)=>Strip.score(walk,mode,pos,w,fixed)};
})();
