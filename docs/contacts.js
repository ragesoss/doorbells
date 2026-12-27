// The unused exit is the neighbor opposite the chosen one.
// Links point back to an earlier room, or to the entrance at index -1.
'use strict';
const Contacts=(()=>{
  function read(word) {
    const path=Ear.path(word);
    if (!path) throw Error('Walk crosses itself');
    const seen=new Map([['0,-1',-1]]);
    const links=[],notes=[];
    for (let i=0;i<word.length;i++){
      const {x,y}=path[i],next=path[i+1];
      const from=seen.get([2*x-next.x,2*y-next.y].join(','));
      notes.push(from!==undefined);
      if (from!==undefined) links.push({from,to:i});
      seen.set(x+','+y,i);
    }
    return {word,path,notes,links};
  }
  return {read};
})();
