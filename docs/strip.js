// An equal-area sampler for the strip coordinates in Adam Hyland's Doors.
// Intersect a ray with every room before sampling, so even a very thin
// last hit can cast a shadow over earlier gaps.
'use strict';
const Strip=(()=>{
  const columns=64,rows=16;
  const opening=['RRLRLRRLRLR','LLRRLLRRLLR','LLRLLRRLRRL','LRRLLRLRLLR'];
  const names=['Long gaps','No gaps','Between rooms','Before the first room'];
  function shape(word) {
    const rooms=Ear.path(word).slice(0,-1);
    const disk=Recovery.history(rooms).at(-1);
    return {word,rooms,disk,radius:Math.sqrt(disk.r2)};
  }
  let library;
  function choices() {
    if (!library) {
      const others=Ear.words(11).filter(word=>!opening.includes(word) && shape(word).disk.r2===10);
      library=opening.concat(others).map((word,i)=>({word,name:names[i]||'Walk '+(i-1)}));
    }
    return library;
  }
  const angle=i=>(i+.5)*2*Math.PI/columns;
  function column({rooms,disk,radius},i) {
    const a=angle(i),dx=Math.cos(a),dy=Math.sin(a);
    const hits=[];
    for (const room of rooms) {
      const x=room.x-disk.x,y=room.y-disk.y;
      const x0=(x-.5)/dx,x1=(x+.5)/dx,y0=(y-.5)/dy,y1=(y+.5)/dy;
      const lo=Math.max(0,Math.min(x0,x1),Math.min(y0,y1));
      const hi=Math.min(Math.max(x0,x1),Math.max(y0,y1));
      if (hi>lo) hits.push([lo,hi]);
    }
    const first=Math.min(...hits.map(h=>h[0])),last=Math.max(...hits.map(h=>h[1]));
    return Array.from({length:rows},(_,j)=>{
      const r=radius*Math.sqrt((j+.5)/rows);
      if (r>last) return 0;
      if (r<first) return 2;
      return hits.some(([lo,hi])=>lo<=r && r<=hi)?1:3;
    });
  }
  function survey(word) {
    const walk=shape(word);
    const grid=Array.from({length:columns},(_,i)=>column(walk,i));
    return {...walk,grid};
  }
  const audible=(code,mode)=>!!code && (mode==='both' || (code===1)===(mode==='rooms'));
  function score(walk,mode,pos,w,hold=null) {
    if (pos%2) return [];
    const i=hold??(pos/2), events=[];
    const cells=walk.grid[i];
    for (const [j,code] of cells.entries()) {
      if (!audible(code,mode)) continue;
      const room=code===1;
      // Stagger the recurring plucks across eight columns. Sound a new
      // interval immediately, even between plucks. A held chord rolls.
      const offset=(pos/2+j*3)%8;
      if (offset && (hold!==null || (i>0 && walk.grid[i-1][j]===code))) continue;
      let duration=1;
      while (duration<8-offset && (hold!==null || walk.grid[i+duration]?.[j]===code)) duration++;
      const pan=room?(j-7.5)/14:code===2?-.72:.72;
      const voice=room?w.arp:code===2?'bell':'kalimba';
      const degree=room?j-7:j-1;
      events.push({voice,hz:pitch(degree,w),level:room ? .079 : .135,
        rooms:2*duration+2,pan,options:{dry:room}});
    }
    return events;
  }
  return {columns,rows,choices,survey,angle,audible,score};
})();
