// The two bands in "Timing can still accumulate" from Doors.
'use strict';
const Fold=(()=>{
  const tune='02475314';
  function build(n) {
    const word='LLRR'.repeat(n-1)+'LRRL'+'RRLL'.repeat(n-1);
    const track=Contacts.read(word);
    const half=word.length/2;
    const pairs=track.links.filter(l=>l.from>=0 && l.from<half && l.to>=half)
      .sort((a,b)=>a.from-b.from);
    return {...track,pairs,half};
  }

  // Latch the scale degree on the scheduled outward attack. A stroke
  // after that instant edits the next pass through this column.
  function score(track,drawing,memory,backing,pos,w) {
    if (pos%2) return [];
    const i=pos/2,notes=[];
    if (i===0) memory.length=0;
    const push=(voice,hz,level,pan,rooms,options={})=>notes.push({voice,hz,level,pan,rooms,options});
    track.pairs.forEach(({from,to},j)=>{
      if(i===from){
        memory[j]=drawing[j];
        push(w.arp,pitch(memory[j]-2,w),.21,-.58,8,{dry:true});
      }
      if(i===to) {
        const degree=memory[j]??drawing[j];
        push(w.lead===w.arp?'vibes':w.lead,pitch(degree-2,w),.19,.58,10);
      }
    });
    if(backing && i<track.word.length) {
      if(i%8===0) push(w.bass,pitch(i%16?-2:0,w)/4,.127,0,14,{dry:true,skip:w!==worlds.strings && w!==worlds.house});
      if(track.notes[i] && !track.pairs.some(p=>p.to===i))
        push(i%4?'stick':'heart',i%4?1:76,.082,0,3,{dry:true});
    }
    return notes;
  }
  return {tune,build,score};
})();
