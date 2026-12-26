// From Protonk's Doors, Unrolled, at 70992590f3. See CREDITS.md.
'use strict';
const data={"b":7,"rows":[[-6,-12,28],[-5,-28,36],[-4,-36,40],[-3,-40,44],[-2,-44,48],[-1,-48,52],[0,-52,52],[1,-52,44],[2,-44,40],[3,-40,36],[4,-36,28],[5,-28,12]],"r4":11833,"low":1992,"high":5672};
// Slab and block indices are one-based throughout the export. Walk x is
// stored half a room west of its physical coordinate relative to the disk.
function blocks(col){
  const a=[null],b=col.b;
  for(const [j,l,r] of col.rows)for(let x=l;x<r;x+=4){
    const u=j%2?-x-2:x+2,v=j*b+(b-1)/2;
    a.push({j,x,u,v,d:4*(u*u+v*v)});
  }
  return a;
}
function construct(col,tall){
  const b=col.b,R=Math.sqrt(col.r4)/2,S=2*(Math.ceil(R)+2),o=(S/2)*(S+1);
  const route=new Int32Array(col.low+4*(b-3)*tall.size),grid=new Int32Array(S*S);
  let k=0,index=0;
  for(const [j,l,r] of col.rows){
    const y=j*b+1;
    function room(x,v){
      const id=o+(j%2?-x-1:x)+S*v;
      if(grid[id])throw Error('room visited twice');
      route[k]=id;grid[id]=++k;
    }
    function up(x,h){
      for(let i=0;i<h;i++){room(x+i%2,y+i);room(x+1-i%2,y+i)}
    }
    for(let x=l;x<r;x+=4){
      if(x>l){room(x-1,y-1);room(x,y-1)}
      const h=tall.has(++index)?b-2:1;
      up(x,h);room(x+1,y+h);room(x+2,y+h);
      for(let i=h-1;i>=0;i--){room(x+2+i%2,y+i);room(x+3-i%2,y+i)}
    }
    if(j!==b-2){
      room(r-1,y-1);room(r,y-1);up(r,b-1);room(r,y+b-1);room(r-1,y+b-1);
    }
  }
  if(k!==route.length)throw Error('wrong length');
  const visit=(x,y)=>Math.abs(x)<S/2&&Math.abs(y)<S/2?grid[o+x+y*S]:0;
  return {route,grid,S,R,visit,col};
}
// A periodic linear spline on the rational diamond coordinate. At all
// sampled rays the cross products and scaled dividends are exact integers.
function diamond(x,y){return (y>=0?1-x/(Math.abs(x)+Math.abs(y)):3+x/(Math.abs(x)+Math.abs(y)))/4}
function spline(knots,u,v){
  const d=Math.abs(u)+Math.abs(v),p=(v>=0?d-u:3*d+u)*(knots.length/4);
  const i=Math.floor(p/d),r=p-i*d;
  return [(d-r)*knots[i%knots.length]+r*knots[(i+1)%knots.length],d*256];
}
// Display only. Intersect the ray with successive vertical and horizontal
// room boundaries, measuring occupied bands in squared-radius coordinates.
function rayBands(walk,t,fill){
  const {visit,R}=walk,angle=t*Math.PI*2,u=Math.cos(angle),v=Math.sin(angle);
  const dx=u>=0?1:-1,dy=v>=0?1:-1,hx=1/Math.abs(u),hy=1/Math.abs(v);
  let x=u>=0?0:-1,y=0,ex=hx,ey=hy/2,r=0,sum=0;
  while(r<R){
    const next=Math.min(ex,ey,R);
    if(visit(x,y)){
      const lo=(r/R)**2,hi=(next/R)**2;
      sum+=hi-lo;if(fill)fill(lo,hi,y);
    }
    if(next===ex){ex+=hx;x+=dx}
    if(next===ey){ey+=hy;y+=dy}
    r=next;
  }
  return sum;
}
const tau=2*Math.PI;
const wrap=x=>x-Math.floor(x);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
const separation=(x,y)=>wrap(x-y+.5)-.5;
const count=128;
// The same rational diamond spline as the microscope. Precompute the
// ordinary turn corresponding to each knot for painting at the fingertip.
const turns=Array.from({length:count},(_,i)=>{
  const q=i*4/count,m=Math.floor(q),r=q-m;
  return (m+Math.atan2(r,1-r)*4/tau)/4;
});
const keys=blocks(data);
function plan(knots){
  const tall=new Set();
  for(let i=1;i<keys.length;i++){
    const z=keys[i],[a,d]=spline(knots,z.u,z.v);
    if(a*data.r4>=z.d*d)tall.add(i);
  }
  return tall;
}
function wave(t,time){
  const a=t*tau;
  return clamp(.48+.25*Math.sin(2*a-.44*time-.9)+.19*Math.cos(3*a+.33*time+.64)
    +.13*Math.sin(5*a+.23*time-.5)+.07*Math.cos(7*a-.55*time),.045,.99);
}
function paint(knots,t,r,width){
  t=wrap(t);
  for(let i=0;i<count;i++){
    const d=Math.abs(separation(turns[i],t))/width;
    if(d<1){
      const mix=1-d*d*(3-2*d);
      knots[i]+=mix*(clamp(r)-knots[i]);
    }
  }
}
function quantized(knots){
  return knots.map(v=>Math.round(clamp(v)*256));
}
function targetAt(profile,t){
  const [a,d]=spline(profile,Math.cos(t*tau),Math.sin(t*tau));
  return a/d;
}
function walkAt(knots,previous){
  const tall=plan(quantized(knots));
  if(previous&&previous.tall.size===tall.size&&[...tall].every(k=>previous.tall.has(k)))return previous;
  return {...construct(data,tall),tall};
}
// Both views run along the long edge. Depth increases toward the curves,
// whose heights grow back toward the strip. Keep the starting side of a drag.
function layout(shortSide){
  const strip=Math.round(.625*shortSide);
  const pad=Math.round(.033*shortSide);
  return {strip,base:shortSide-pad,span:shortSide-strip-2*pad};
}
function depthAt(layout,y,curve){
  return clamp(curve?(layout.base-y)/layout.span:y/layout.strip);
}
// Center to rim is squared radius. Keep the periodic direction independent
// of screen orientation, so a portrait display can use its longer axis.
function project(walk,id){
  const x=id%walk.S-walk.S/2+.5,y=Math.floor(id/walk.S)-walk.S/2;
  return [wrap(Math.atan2(y,x)/tau),(x*x+y*y)/(walk.R*walk.R)];
}
function roomAt(walk,t,depth){
  const r=walk.R*Math.sqrt(depth);
  return walk.visit(Math.floor(r*Math.cos(t*tau)),Math.floor(r*Math.sin(t*tau)+.5));
}
function nearestVisit(walk,t,depth){
  // In a gap, spark the closest thread in the unrolled view.
  let best=Infinity,at=0;
  for(let i=0;i<walk.route.length;i++){
    const [a,d]=project(walk,walk.route[i]),dist=(2*separation(a,t))**2+(d-depth)**2;
    if(dist<best){best=dist;at=i}
  }
  return at;
}
// The same square can change its visit number when a distant block grows.
// Carry a light by its square, then resume along the new sequence.
function transport(p,old,next){
  const i=Math.floor(p),id=old.route[i];
  if(next.grid[id])return next.grid[id]-1+(p-i);
  return nearestVisit(next,...project(old,id));
}
