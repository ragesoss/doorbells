// Touch, walk and projection from Protonk's Unrolled. See CREDITS.md.
'use strict';
const screenCanvas=document.querySelector('canvas'),ctx=screenCanvas.getContext('2d',{alpha:false});
const cloth=document.createElement('canvas'),ink=cloth.getContext('2d',{alpha:false});
const curves=document.createElement('canvas'),pen=curves.getContext('2d',{alpha:false});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const knots=turns.map(t=>wave(t,0));
let walk=walkAt(knots),width,height,portrait,map,light,dark,frame;
let extent,chart,pigment,measured,target;
let phase=.06,clock=0,last=0,buildTime=0,drift=.009,velocity=0;
let sincePaint=Infinity,sinceTouch=Infinity;
let request=0,held=false,dirty=true;
function openingLights(){
  return Array.from({length:5},(_,i)=>({
    index:(.078+i*.203)*walk.route.length,dir:1,speed:33+3*i,age:null
  }));
}
const active=new Map();
let lights=openingLights(),sparks=[],falling=[];
const colors=[
  [79,52,167],[135,68,192],[224,65,139],[252,86,92],[255,148,65],[255,213,104],
  [67,224,196],[19,193,201],[26,145,207],[69,98,214],[137,82,206],[235,82,152]
];
function pack(r,g,b){
  return (255<<24)|(clamp(b,0,255)<<16)|(clamp(g,0,255)<<8)|clamp(r,0,255);
}
// The chart never changes, only its cut and the set of occupied squares.
// Cache the inverse map once per viewport, including the pigment of each room.
function resize(){
  cancelTouches();
  const w=Math.max(1,screenCanvas.clientWidth),h=Math.max(1,screenCanvas.clientHeight);
  const d=Math.min(2,devicePixelRatio||1,Math.sqrt(2350000/(w*h)));
  portrait=h>w;
  screenCanvas.width=Math.round(w*d);screenCanvas.height=Math.round(h*d);
  width=cloth.width=portrait?screenCanvas.height:screenCanvas.width;
  extent=portrait?screenCanvas.width:screenCanvas.height;
  chart=layout(extent);
  height=cloth.height=chart.strip;
  curves.width=width;curves.height=extent-height;
  measured=new Float64Array(width);target=new Float64Array(width);
  pigment=pen.createImageData(width,curves.height);
  const size=width*height,S=walk.S,o=S/2*(S+1);
  frame=ink.createImageData(width,height);
  map=new Uint16Array(size);light=new Uint32Array(size);dark=new Uint32Array(size);
  const us=new Float32Array(width),vs=new Float32Array(width);
  for(let i=0;i<width;i++){
    const a=tau*(i+.5)/width;
    us[i]=Math.cos(a);vs[i]=Math.sin(a);
  }
  let seed=57;
  for(let j=0,n=0;j<height;j++){
    const h=(j+.5)/height,r=walk.R*Math.sqrt(h);
    for(let i=0;i<width;i++,n++){
      const u=us[i]*r,v=vs[i]*r,x=Math.floor(u),y=Math.floor(v+.5);
      map[n]=o+x+S*y;
      const fx=u-x,fy=v-y+.5;
      const edge=Math.min(fx,1-fx,fy,1-fy);
      const slab=(v+.5)/data.b,k=Math.floor(slab),f=slab-k;
      const color=slabColor(y);
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const grain=seed/4294967296-.5;
      const shine=clamp(1-f*4)**2;
      const room=.98+.06*Math.sin(47*x+163*y);
      const shade=(.70+.33*(1-f)+.085*us[i])*room*(.75+.25*clamp(edge*26));
      const l=shine*64+grain*8;
      light[n]=pack(color[0]*shade+l,color[1]*shade+l,color[2]*shade+l);
      const deep=grain*4+(1-h)*9;
      dark[n]=pack(5+deep*.5,9+deep,27+deep*1.6);
    }
  }
  weave(true);render();wake();
}
function weave(force=false){
  dirty=false;
  const next=walkAt(knots,walk);
  // A change in the target need not cross a single block threshold.
  drawCurves(next,force||next!==walk);
  if(next===walk&&!force)return;
  if(next!==walk){
    for(const p of lights)p.index=transport(p.index,walk,next);
    changeRoute(session,walk,next);
    walk=next;
  }
  const pixel=new Uint32Array(frame.data.buffer),cells=walk.grid;
  for(let i=0;i<map.length;i++)pixel[i]=cells[map[i]]?light[i]:dark[i];
  ink.putImageData(frame,0,0);
}
function curveY(v){return chart.base-v*chart.span}
function slabColor(y){return colors[slabIndex(y)]}
function drawCurves(next,changed){
  const profile=quantized(knots);
  const pixels=new Uint32Array(pigment.data.buffer),base=chart.base-height;
  if(changed)pixels.fill(pack(5,9,27));
  const pieces=[];
  for(let i=0;i<width;i++){
    const t=(i+.5)/width;
    target[i]=targetAt(profile,t);
    if(!changed)continue;
    // Lay the pieces end to end in the same measure as the strip. The
    // stroke uses the unrounded total, independent of these painted pixels.
    pieces.length=0;
    measured[i]=rayBands(next,t,(lo,hi,y)=>pieces.push(hi-lo,y));
    let remaining=measured[i];
    for(let k=0;k<pieces.length;k+=2){
      const color=slabColor(pieces[k+1]);
      const end=Math.round(remaining*chart.span);
      remaining-=pieces[k];
      const begin=Math.round(remaining*chart.span);
      for(let j=begin;j<end;j++){
        const a=.54*j/chart.span;
        pixels[(base-1-j)*width+i]=pack(5+color[0]*a,9+color[1]*a,27+color[2]*a);
      }
    }
  }
  pen.putImageData(pigment,0,0);
  pen.lineCap='round';pen.lineJoin='round';
  const size=clamp(extent/620,1,3.6);
  function trace(values,tone,halo,weight){
    pen.beginPath();
    pen.moveTo(-.5,curveY(values[width-1])-height);
    for(let i=0;i<width;i++)pen.lineTo(i+.5,curveY(values[i])-height);
    pen.lineTo(width+.5,curveY(values[0])-height);
    for(const [color,factor] of [[halo+'08',9],[halo+'0d',6],[halo+'14',4],[halo+'28',2],[tone,1]]){
      pen.strokeStyle=color;pen.lineWidth=weight*size*factor;pen.stroke();
    }
  }
  trace(measured,'#74fff0','#1ce4ee',1.65);
  trace(target,'#ffda83','#ff7951',2.25);
}
function glow(x,y,r,power){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba(255,241,176,'+power+')');
  g.addColorStop(.23,'rgba(255,174,101,'+power*.43+')');
  g.addColorStop(1,'rgba(255,101,68,0)');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function at(x,y,r,power){
  glow(x,y,r,power);
  if(x<r)glow(x+width,y,r,power);
  if(x>width-r)glow(x-width,y,r,power);
}
function pulse(i,step,fade){
  const n=walk.route.length;
  const size=clamp(height/480,1,4);
  let px,py;
  for(let j=0;j<38;j++){
    const index=Math.floor(i)-step*j;
    if(index<0||index>=n)break;
    const [t,d]=project(walk,walk.route[index]);
    const x=wrap(t-phase)*width,y=d*height;
    if(j===0){
      at(x,y,16*size,fade);
      const column=Math.floor(t*width);
      at(x,curveY(measured[column]),12*size,fade*.86);
    }
    if(j){
      const dx=separation(x/width,px/width)*width;
      ctx.beginPath();
      if(Math.abs(dx)<width*.12){
        ctx.moveTo(px,py);ctx.lineTo(px+dx,y);
        if(Math.abs(x-px)>width/2){ctx.moveTo(x-dx,py);ctx.lineTo(x,y)}
      }
      ctx.strokeStyle='rgba(255,246,182,'+(.78*fade*(1-j/38)**2)+')';
      ctx.lineWidth=size*(2-j/22);ctx.stroke();
    }
    px=x;py=y;
  }
}
function touchLight(p){
  const x=wrap(p.t-phase)*width,i=Math.floor(p.t*width);
  const top=height*(p.curve?target[i]:p.r),a=curveY(target[i]),b=curveY(measured[i]);
  const size=clamp(extent/620,1,3.6);
  // The same angular slice, before and after closing up the empty spaces.
  ctx.fillStyle='rgba(255,235,181,.16)';
  ctx.fillRect(x-size,0,2*size,chart.base);
  ctx.fillStyle='rgba(255,242,201,.8)';
  rayBands(walk,(i+.5)/width,(lo,hi)=>{
    ctx.fillRect(x-size*1.4,lo*height,size*2.8,(hi-lo)*height);
  });
  ctx.fillStyle='#ffce73';
  ctx.beginPath();ctx.arc(x,a,4*size,0,tau);ctx.fill();
  ctx.fillStyle='#62efec';
  ctx.beginPath();ctx.arc(x,b,3.3*size,0,tau);ctx.fill();
  at(x,a,26*size,.85);at(x,b,19*size,.6);at(x,top,height*.13,.85);
}
// On release carry one slice into the profile. Interpolating both ends
// closes the gaps while keeping the room order and the same angular cut.
function settle(p){
  const i=Math.floor(p.t*width),x=wrap(p.t-phase)*width;
  const u=clamp(p.age/.78),f=u*u*(3-2*u);
  const size=clamp(extent/620,1,3.6)*(2+Math.sin(f*Math.PI));
  let remaining=measured[i];
  ctx.save();ctx.globalAlpha=clamp((1.12-p.age)/.34);
  rayBands(walk,(i+.5)/width,(lo,hi,y)=>{
    const start=(1-f)*lo*height+f*curveY(remaining);
    remaining-=hi-lo;
    const stop=(1-f)*hi*height+f*curveY(remaining);
    ctx.fillStyle='rgb('+slabColor(y).join(',')+')';
    ctx.fillRect(x-size,start,size*2,stop-start);
  });
  at(x,(1-f)*height+f*curveY(measured[i]),12*size,.65);
  ctx.restore();
}
function render(){
  if(dirty)weave();
  ctx.save();
  if(portrait){ctx.translate(extent,0);ctx.rotate(Math.PI/2)}
  const x=Math.round(wrap(phase)*width);
  for(const offset of [-x,width-x]){
    ctx.drawImage(cloth,offset,0);ctx.drawImage(curves,offset,height);
  }
  ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  const trio=!reduced.matches && session?.anchor?.snapshot;
  for(const p of lights){
    if(trio && p.age===null)continue;
    const power=p.age===null ? .73 : (1-p.age/1.55)**2;
    pulse(p.index,p.dir,power);
  }
  for(const spark of sparks){
    const power=(1-spark.age/1.55)**2;
    const sx=wrap(spark.t-phase)*width,sy=spark.r*height;
    at(sx,sy,height*(.09+.12*spark.age),power);
    if(spark.slab!=null){
      const size=clamp(extent/620,1,3);
      ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=power;
      ctx.beginPath();ctx.arc(sx,sy,(5+12*spark.age)*size,0,tau);
      ctx.fillStyle='rgb('+colors[spark.slab].join(',')+')';ctx.fill();
      ctx.strokeStyle='white';ctx.lineWidth=2*size;ctx.stroke();ctx.restore();
    }
  }
  for(const p of falling)settle(p);
  if(trio)drawPlayers(trio,session.fraction);
  drawHead();
  for(const p of active.values())if(!p.dismiss)touchLight(p.point);
  ctx.restore();
}
function automatic(){return !reduced.matches&&!held}
function ease(t){t=clamp(t);return t*t*(3-2*t)}
function tick(now){
  request=0;
  const dt=last?clamp((now-last)*.001,0,.05):0;last=now;
  // Reduced motion leaves the whole field still. Only deliberate touches
  // send light along the walk, with no momentum after a drag.
  const idle=automatic();
  if(idle&&active.size)velocity*=Math.exp(-dt*1.15);
  if(idle&&!active.size){
    clock+=dt;sincePaint+=dt;sinceTouch+=dt;
    // Integrate the coast over time. A toss leaves the drift going its way.
    const nextSpeed=velocity*Math.exp(-dt*1.15);
    phase=wrap(phase+(velocity-nextSpeed)/1.15+drift*ease(sinceTouch/2)*dt);
    velocity=nextSpeed;
    // Ease the visitor's drawing back into the wave independently of spin.
    const rest=session ? circuit*duration(currentWorld()) + 1 : 4;
    if(sincePaint>rest&&clock-buildTime>=.05){
      const rate=2.6*ease((sincePaint-rest)/6);
      const step=1-Math.exp(-rate*Math.min(.1,clock-buildTime));
      for(let i=0;i<count;i++)knots[i]+=step*(wave(turns[i],clock)-knots[i]);
      dirty=true;
    }
  }
  if(dirty){buildTime=clock;weave()}
  soundLights();
  for(const p of sparks)if(p.fresh){
    const index=nearestVisit(walk,p.t,p.r);
    for(const dir of [-1,1])lights.push({index,dir,speed:84,age:0});
    p.fresh=false;
  }
  // Bound the transient trails even when several hands are drawing.
  if(lights.length>23)lights.splice(5,lights.length-23);
  for(let i=lights.length-1;i>=0;i--){
    const p=lights[i];
    if(!idle&&p.age===null)continue;
    p.index+=dt*p.speed*p.dir*(reduced.matches ? .32 : 1);
    const end=p.index<0||p.index>=walk.route.length;
    if(p.age===null){
      if(end)p.index=0;
    }else if(end||(p.age+=dt)>=1.55)lights.splice(i,1);
  }
  for(const p of sparks)p.age+=dt;
  sparks=sparks.filter(p=>p.age<1.55);
  falling=falling.filter(p=>(p.age+=dt)<1.12);
  render();
  if(idle||(session&&!reduced.matches)||sparks.length||active.size||lights.length>5||falling.length)wake();
}
function wake(){if(!request)request=requestAnimationFrame(tick)}
function position(e){
  const rect=screenCanvas.getBoundingClientRect();
  const x=clamp((e.clientX-rect.left)/rect.width),y=clamp((e.clientY-rect.top)/rect.height);
  const u=portrait?y:x,v=(portrait?1-x:y)*extent,curve=v>=height;
  return {u,v,t:wrap(phase+u),curve,r:depthAt(chart,v,curve),time:e.timeStamp,
          along:u*(portrait?rect.height:rect.width),across:v/extent*(portrait?rect.width:rect.height)};
}
function strike(p){
  sparks.push({t:p.t,r:p.r,slab:p.slab,age:0,fresh:true});
  if(sparks.length>14)sparks.shift();
}
function dab(p){
  paint(knots,p.t,p.r,.095);
  sincePaint=0;dirty=true;
}
// Both views reach depth one at their shared edge. Interpolate up to it
// and back down even when there are no pointer events near the crossing.
function stroke(a,b,turnsMoved){
  function segment(t,dx,r0,r1){
    const steps=Math.max(1,Math.ceil(Math.abs(dx)*count));
    for(let j=1;j<=steps;j++)paint(knots,t+dx*j/steps,r0+(r1-r0)*j/steps,.06);
  }
  if(a.curve===b.curve)segment(a.t,turnsMoved,a.r,b.r);
  else{
    const first=turnsMoved*(height-a.v)/(b.v-a.v);
    segment(a.t,first,a.r,1);
    segment(a.t+first,turnsMoved-first,1,b.r);
  }
  sincePaint=0;dirty=true;
}
function spin(owner,p,dx){
  phase=wrap(phase-dx);p.t=wrap(phase+p.u);
  // A second hand can keep drawing on the moving strip.
  for(const other of active.values()){
    if(other===owner)continue;
    const point=other.point;
    if(other.mode==='paint')stroke(point,point,-dx);
    if(!other.mode)other.tap=false;
    if(!other.mode&&other.origin!==point)other.origin.t=wrap(other.origin.t-dx);
    point.t=wrap(point.t-dx);
  }
}
function begin(e){
  if(e.button!==0)return;
  screenCanvas.setPointerCapture(e.pointerId);
  const point=position(e),dismiss=!about.hidden;
  const catching=!point.curve&&Math.abs(velocity)>.05;
  explain(false);velocity=0;
  const tap=!dismiss&&!catching;
  const mode=tap&&point.curve?'paint':null;
  const gesture={point,origin:point,mode,tap,dismiss,trail:[point],spark:point.time};
  active.set(e.pointerId,gesture);
  if(mode){dab(point);session?.band?.draw(point,voiceMenu.value,true,walk)}
  if(!dismiss)strike(point);
  wake();
}
function move(e){
  const g=active.get(e.pointerId);
  if(!g)return;
  const p=position(e),q=g.point;
  if(p.u===q.u&&p.v===q.v)return;
  const rotating=()=>[...active.values()].some(other=>other!==g&&other.mode==='spin');
  if(g.mode==='follow'&&!rotating()){
    // The leading hand lifted. Follow the remaining finger from here.
    g.mode='spin';g.trail=[q];velocity=0;
  }
  if(g.mode==='spin'&&p.time-q.time>200){
    // A deliberate pause lets a visitor pull across the strip without
    // lifting. Keep direction locked during the arc of an ordinary flick.
    g.mode=null;g.origin=q;g.tap=false;g.trail=[q];
  }
  g.trail.push(p);
  while(g.trail.length>2&&p.time-g.trail[0].time>90)g.trail.shift();
  // Decide in CSS pixels. A thumb wobble is a tap, and the first few
  // pixels of a toss must never leave a dent in the drawing.
  if(!g.mode){
    const a=Math.abs(p.along-g.origin.along),b=Math.abs(p.across-g.origin.across);
    const canSpin=!g.origin.curve;
    if(Math.hypot(a,b)<9||(canSpin&&a>b&&a<1.5*b&&a<16)){
      g.point=p;return;
    }
    g.mode=canSpin&&a>1.5*b?'spin':'paint';
    // Two fingers sliding together still move the strip only once.
    if(g.mode==='spin'&&rotating())g.mode='follow';
    g.dismiss=false;
    if(g.mode==='paint'){
      dab(g.origin);stroke(g.origin,p,p.u-g.origin.u);
    }else if(g.mode==='spin')spin(g,p,p.u-g.origin.u);
  }else if(g.mode==='spin'){
    spin(g,p,p.u-q.u);
  }else if(g.mode==='paint')stroke(q,p,p.u-q.u);
  if(g.mode==='paint')session?.band?.draw(p,voiceMenu.value,false,walk);
  if(p.time-g.spark>108){strike(p);g.spark=p.time}
  g.point=p;wake();
}
function release(e){
  const g=active.get(e.pointerId);
  if(!g)return;
  if(e.type==='pointerup'){
    move(e);
    const p=g.point;
    if(g.mode==='spin'&&automatic()&&![...active.values()].some(other=>other.mode==='paint')){
      const first=g.trail[0],dt=e.timeStamp-first.time;
      if(dt>0&&e.timeStamp-p.time<85){
        velocity=clamp((first.u-p.u)*1000/Math.max(16,dt),-1.65,1.65);
        if(Math.abs(velocity)>.05)drift=Math.sign(velocity)*.009;
      }
    }
    if(!g.mode&&g.tap){
      dab(g.origin);session?.band?.draw(g.origin,voiceMenu.value,true,walk);
    }
    if(g.mode==='paint'||(!g.mode&&g.tap)){
      falling.push({t:g.mode?p.t:g.origin.t,age:reduced.matches ? .78 : 0});
      if(falling.length>6)falling.shift();
    }
  }
  active.delete(e.pointerId);sinceTouch=0;wake();
}
screenCanvas.onpointerdown=begin;
screenCanvas.onpointermove=move;
screenCanvas.onpointerup=screenCanvas.onpointercancel=screenCanvas.onlostpointercapture=release;
screenCanvas.oncontextmenu=e=>e.preventDefault();
const info=document.getElementById('info'),about=document.getElementById('about');
function explain(open){
  about.hidden=!open;
  info.setAttribute('aria-expanded',String(open));
}
info.onclick=()=>explain(about.hidden);
function cancelTouches(){
  for(const id of active.keys())if(screenCanvas.hasPointerCapture(id))screenCanvas.releasePointerCapture(id);
  active.clear();velocity=0;wake();
}
const resetButton=document.getElementById('reset');
resetButton.onclick=()=>{
  cancelTouches();explain(false);
  phase=.06;clock=last=buildTime=0;drift=.009;holdDrawing(false);
  sincePaint=sinceTouch=Infinity;
  turns.forEach((t,i)=>knots[i]=wave(t,0));
  const initial=walkAt(knots);
  changeRoute(session,walk,initial);
  walk=initial;lights=openingLights();sparks=[];falling=[];
  weave(true);render();wake();
};
// A second touch need not generate a click while the first holds the strip.
resetButton.onpointerup=e=>{
  if(e.pointerType==='touch'&&!e.isPrimary&&resetButton.contains(document.elementFromPoint(e.clientX,e.clientY))){
    resetButton.click();
  }
};
window.addEventListener('blur',cancelTouches);
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!about.hidden){explain(false);info.focus();return}
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('button,a,input,select'))return;
  if(e.key===' '){
    if(!e.repeat)holdDrawing(!held);
    velocity=0;
  }
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
    velocity=0;sinceTouch=0;
    phase=wrap(phase+(portrait?dy:dx)/64);
    const delta=portrait?-dx:dy;
    if(delta){
      const t=wrap(phase+.5),i=Math.round(count*diamond(Math.cos(t*tau),Math.sin(t*tau)))%count;
      const point={t,r:clamp(knots[i]+delta*.1)};
      dab(point);strike(point);session?.band?.draw(point,voiceMenu.value,true,walk);
    }
  }else return;
  e.preventDefault();wake();
});
let resizeTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,90)});
reduced.addEventListener('change',()=>{velocity=0;wake()});
resize();

const studiesMenu=document.querySelector('.studies');
document.addEventListener('pointerdown',event=>{
  if(!studiesMenu.contains(event.target))studiesMenu.open=false;
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && studiesMenu.open){
    studiesMenu.open=false;studiesMenu.querySelector('summary').focus();
  }
});
