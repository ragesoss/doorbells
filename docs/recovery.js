// Adam Hyland's six-bit Doors construction (see CREDITS.md). All room
// numbers start at one. The entrance and final exit are outside the walk.
'use strict';
const Recovery = (()=>{
  const length=294, first=29, span=28, beats=6*span;
  const words=Array.from({length:64},(_,n)=>n.toString(2).padStart(6,'0'));

  function walk(bits) {
    const bends=[...bits].map(b=>'RRLRLRLLRL'+(b==='1'?'RLLR':'LRRL'));
    const doors='LRRLRLRLRLRLRRLLRRLLRRLLRLRRL'+bends.join('LRLRLRLRLRLRRL')
               +'RLRRL'+'RRLL'.repeat(26)+'RL';
    return trace(doors);
  }

  function trace(doors) {
    let x=0,y=0,dx=0,dy=1;
    return [...doors].map(turn=>{
      const room={x,y,turn};
      [dx,dy]=turn==='L'?[-dy,dx]:[dy,-dx];
      x+=dx;y+=dy;
      return room;
    });
  }

  // Corners in half-room units. Keep (cx*d, cy*d, d, radius²*d²)
  // integral, so a contact with the rim is an exact comparison.
  function corners({x,y}) {
    return [[2*x-1,2*y-1],[2*x-1,2*y+1],[2*x+1,2*y-1],[2*x+1,2*y+1]];
  }
  const dist=(p,x,y,d)=>(p[0]*d-x)**2+(p[1]*d-y)**2;
  const outside=(disk,p)=>dist(p,disk.x,disk.y,disk.d)>disk.r;
  function circle(a,b=a,c) {
    let x=a[0]+b[0],y=a[1]+b[1],d=2;
    if (c) {
      const u=b[0]-a[0],v=b[1]-a[1],s=c[0]-a[0],t=c[1]-a[1];
      const m=u*u+v*v,n=s*s+t*t;
      d=2*(u*t-v*s);
      if (!d) throw Error('Degenerate support');
      x=a[0]*d+m*t-n*v;
      y=a[1]*d+u*n-s*m;
    }
    if (d<0) {x=-x;y=-y;d=-d;}
    return {x,y,d,r:dist(a,x,y,d)};
  }

  // Incremental minimum disk. When a new corner falls outside the
  // current disk it must be on the new boundary. Refit with that constraint.
  function history(rooms) {
    let disk=null;
    const points=[];
    return rooms.map(room=>{
      for (const a of corners(room)) {
        if (!disk || outside(disk,a)) {
          disk=circle(a);
          for (let j=0;j<points.length;j++) if (outside(disk,points[j])) {
            disk=circle(a,points[j]);
            for (let k=0;k<j;k++) if (outside(disk,points[k])) {
              disk=circle(a,points[j],points[k]);
            }
          }
        }
        points.push(a);
      }
      const {x,y,r,d}=disk;
      return {x:x/(2*d),y:y/(2*d),r2:r/(4*d*d)};
    });
  }
  // The rim criterion from RECOVERY.md is equivalent to the specified
  // arithmetic retry flag. This implements the theorem, not a float simulation.
  function retry(room,disk,i) {
    const {x,y,r2}=disk;
    if (!i || !Number.isInteger(x) || !Number.isInteger(y) || r2%1!==.5) return false;
    return corners(room).some(([u,v])=>(u-2*x)**2+(v-2*y)**2===4*r2);
  }
  const disks=history(walk(words[0]));
  // All 64 walks share that history. Tests recompute both directions.
  const routes=words.map(word=>walk(word).map((room,i)=>({
    ...room,disk:disks[i],retry:retry(room,disks[i],i)
  })));

  function read(rooms,phase) {
    let lit=false;
    const results=[];
    for (let i=0;i<rooms.length;i++) {
      lit ||= rooms[i].retry;
      if ((i+1)%14===phase || i===rooms.length-1) {
        results.push(Number(lit));
        lit=false;
      }
    }
    return results;
  }

  // Give the listener the complete periodic report, including the final
  // reading. Infer only what all compatible walks agree on.
  function listen(phase) {
    const groups=new Map();
    const reports=routes.map((route,n)=>{
      const key=read(route,phase).join('');
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(words[n]);
      return key;
    });
    return reports.map(report=>{
      const possible=groups.get(report);
      const heard=[...possible[0]].map((b,i)=>possible.every(w=>w[i]===b)?b:'?').join('');
      return {report,heard,count:possible.length};
    });
  }
  const phases=Array.from({length:14},(_,p)=>listen(p));
  return {words,routes,disks,phases,length,first,span,beats,history,read,corners,trace};
})();
