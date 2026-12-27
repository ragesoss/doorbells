'use strict';
pieces.homeward=(()=>{
  const shape=element('homePath'),dice=element('homeDice'),pull=element('homePull');
  const slider=element('homeRange'),map=element('homeMap'),buttons=[element('homeUndo'),element('homeBack')];
  let room=0,trip,score,last=-1;
  for(const [i,w] of Dozen.walks.entries())shape.add(new Option(w.name,i));
  const walk=()=>Dozen.walks[+shape.value];
  function plot(selected){
    const path=trip?.path||Retrace.targets(walk(),{energy:.5,brightness:.5});
    const routes=trip?[trip.out,trip.back].map(row=>row.map(p=>p.position)):[];
    const all=[...path,...routes.flat()];
    const xs=all.map(p=>p.energy),ys=all.map(p=>p.brightness);
    const x=(Math.max(...xs)+Math.min(...xs))/2,y=(Math.max(...ys)+Math.min(...ys))/2;
    const scale=263/Math.max(.35,Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
    const xy=p=>[150+(p.energy-x)*scale,150-(p.brightness-y)*scale];
    const [tx,ty]=xy(path[selected]);
    map.innerHTML='<path d="M10 10V290H290M10 80H290M10 150H290M10 220H290M80 10V290M150 10V290M220 10V290" stroke="#273553" fill="none"/>'+
      '<polyline points="'+path.map(xy).join(' ')+'" stroke="#a6b8e1" stroke-width="2" stroke-dasharray="4 3" fill="none"/>'+
      routes.map((row,j)=>'<polyline class="return-path" points="'+row.map(xy).join(' ')+'" stroke="'+(j?'#ffda83':'#79ffeb')+'" stroke-width="2" stroke-linejoin="round" fill="none"/>').join('')+
      '<rect x="'+(tx-6)+'" y="'+(ty-6)+'" width="12" height="12" fill="none" stroke="white" stroke-width="2"/>'+
      routes.map((row,j)=>{
        const [cx,cy]=xy(row[selected]);
        return '<circle class="return-pin" data-take="'+j+'" cx="'+cx+'" cy="'+cy+'" r="5" fill="'+(j?'#ffda83':'#79ffeb')+'" stroke="#0c1433" stroke-width="2"/>';
      }).join('');
  }
  function frame(pos){
    const i=pos<0?scene.index:pos;
    if(i===last)return;
    last=i;
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    for(const group of ['.return-path','.return-pin'])Array.from(map.querySelectorAll(group)).forEach((el,j)=>{
      j=Number(el.dataset.take??j);
      el.classList.toggle('live',j===i);
      if(group==='.return-pin' && j===i)map.append(el);
    });
    const take=score?.takes[i];
    element('homeVoices').textContent=take?
      [...new Set(take.events.map(e=>e.why.part==='drums'?'Drums':e.voice.replace(' (model)','')))].join(' · '):
      'Press Play to alternate the two bands.';
  }
  function display(selected){
    const stats=trip?Retrace.difference(trip.out[selected],trip.back[selected]):null;
    element('homeRoom').textContent='Room '+(selected+1);
    element('homeInspect').disabled=!stats?.changed.length;
    element('homeGap').textContent=stats?stats.distance.toFixed(3):'—';
    element('homeCount').textContent=stats?stats.changed.length:'—';
    element('homeTarget').textContent=selected===+slider.max?'At the turn the bands are identical.':
      'Same room, same dice. Listen for what changed.';
    plot(selected);last=-1;frame(-1);
  }
  function refresh(){
    slider.value=room;display(room);
    Concert.credit(element('homeCredit'),'Solventless Hop',score?.takes[0].credit);
  }
  function change(i,rebuild){
    if(rebuild)trip=null;
    score=null;room=i;
    refresh();restartPiece();
  }
  element('homeInspect').onclick=()=>{
    const rows=element('homeDiff'),a=trip.out[room],b=trip.back[room];
    const label=value=>typeof value==='object'?value.voice+' · '+value.level:String(value);
    element('homeHeading').textContent='Changes in room '+(room+1);
    rows.replaceChildren();
    for(const path of Retrace.difference(a,b).changed){
      const tr=rows.insertRow();
      tr.insertCell().textContent=trip.names.get(path);
      for(const point of [a,b])tr.insertCell().textContent=label(Retrace.get(point.state,path));
    }
    element('homeDetails').showModal();
  };
  shape.onchange=dice.onchange=pull.onchange=()=>change(room,true);
  slider.oninput=()=>display(+slider.value);
  slider.onchange=()=>change(+slider.value,false);
  element('homeStart').onclick=()=>change(0,false);
  element('homeTurn').onclick=()=>change(+slider.max,false);
  buttons.forEach((b,i)=>b.onclick=()=>Concert.seek(scene,i));
  const scene={
    index:0,frame,refresh,list:()=>score.takes,
    async prepare(api){
      if(score)return score;
      const s=session,here=room;
      const route=trip||await Retrace.travel(api,walk(),dice.value,+pull.value,()=>s===session);
      if(s!==session)return;
      return Retrace.pair(api,route,here);
    },
    accept(result){score=result;trip=result.trip;refresh();},
    reset(){
      shape.selectedIndex=dice.selectedIndex=pull.selectedIndex=0;
      scene.index=0;room=0;trip=score=null;refresh();
    }
  };
  return scene;
})();
