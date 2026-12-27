'use strict';
const Crooked=(()=>{
  const track=Contacts.read('LLRLRRLL');
  const fallback={
    'Solventless Hop':[4,4,4,6],
    'Mode Collapse':[4,4,4,4,4,4,4,4]
  };
  function pattern(bars,shift,restart){
    const n=track.word.length,total=bars.reduce((a,b)=>a+b,0);
    const rows=[];
    // Include every distinct start, and at least two passes to compare.
    let start=0;
    do {
      let pos=0;
      const row=bars.map(length=>{
        const room=(shift+pos+(restart?0:start))%n;
        pos+=length;
        return {length,room,loose:track.notes[room]};
      });
      rows.push(row);start+=total;
    } while(start%n || rows.length<2);
    return rows;
  }

  async function arrange(api,name){
    const state=await api.preset(name),tune=await api.tune(state);
    const bars=tune.phrases.map(p=>p.bars);
    const count=pattern(bars,0,false).flat().length;
    const takes=[];
    for(let index=0;index<count;index++) {
      const options={index,seed:'Doorbells clock',recordings:false,parts:Concert.parts};
      const close=await api.phrase(state,{...options,fidelity:.94,density:.5});
      const loose=await api.phrase(state,{...options,fidelity:.24,density:.68});
      takes.push({close,loose});
    }
    return {takes,bars,credit:takes[0].close.credit};
  }
  return {track,fallback,pattern,arrange};
})();
