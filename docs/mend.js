// Original puzzles with one nearest solution each. Coordinates give the
// exit, one step beyond the last turn. The reserved entrance is (0,-1).
'use strict';
const Mend=(()=>{
  const puzzles=[
    ["RRLLRLLL",4,2],
    ["LRLLLRLL",-4,0],
    ["LLRRLRLL",0,-2],
    ["LRRRLRLL",-2,2],
    ["RRLRLLLR",4,-4],
    ["RLLRLLRL",0,4],
    ["RLLLRLLR",2,4],
    ["RLLLRRLR",4,0],
    ["LRRLRLRR",-4,-2],
    ["RLLRRRLR",-2,4],
    ["RLLLRRLR",4,-2],
    ["LRRLLRLR",0,-4],
    ["LLRRLRRRLR",-1,1],
    ["LRLLLRRLLR",-1,3],
    ["RLLRRLRLRL",5,1],
    ["LRLLLRRRLL",-3,3],
    ["LLRLRRLRRR",1,-5],
    ["LRRLRLLRLL",-3,-5],
    ["LRRLRRRLRR",-1,5],
    ["LRLLRLRRRL",3,5],
    ["LLRLRRLLRL",-1,-5],
    ["LRRLRLLRRR",3,-1],
    ["RLRLRRRLRL",-5,-5],
    ["LRLRLLRLLR",1,1],
    ["LLRLRLLRRRLL",2,-4],
    ["LLRLRLRRLRRR",-2,4],
    ["LLRLLRLRRLRL",4,4],
    ["LRRLLRRRLLLR",4,2],
    ["LRRLRRRLRLRL",0,4],
    ["LRLRLLRLLRLL",0,-6],
    ["LRRLLLRLLRRL",-4,4],
    ["RLRLLLRRLRLL",-2,-4],
    ["LRLLRRLLRRLR",4,-2],
    ["RRLRRLLLRLLL",4,6],
    ["LRRLLRRRLRRR",2,2],
    ["RLRLRRLLRLRR",0,-2],
  ].map(([word,x,y])=>({word,x,y,par:(word.length-6)/2}));
  const distance=(a,b)=>[...a].filter((c,i)=>c!==b[i]).length;
  const flip=(word,i)=>word.slice(0,i)+(word[i]==='L'?'R':'L')+word.slice(i+1);

  function inspect(puzzle,word) {
    const path=Recovery.trace(word+'L');
    const seen=new Set(['0,-1']);
    const crash=path.findIndex(({x,y})=>{
      const key=x+','+y;
      if (seen.has(key)) return true;
      seen.add(key);
      return false;
    });
    if (crash!==-1) path.length=crash+1;
    const end=path.at(-1);
    const won=crash===-1 && end.x===puzzle.x && end.y===puzzle.y;
    return {path,crash,won,word,changes:distance(word,puzzle.word)};
  }

  function hint(puzzle,word) {
    const closest=Ear.words(word.length).find(w=>distance(w,puzzle.word)===puzzle.par && inspect(puzzle,w).won);
    // Undo an unnecessary change first.
    const wrong=[...word].map((c,i)=>c!==closest[i]?i:-1).filter(i=>i>=0);
    return wrong.find(i=>word[i]!==puzzle.word[i]) ?? wrong[0];
  }

  function score(state,pos,w) {
    const {word,path,crash,won}=state;
    const step=Math.floor(pos/4), room=path[step], beat=pos%4;
    if (step>=word.length && won) {
      const i=pos-word.length*4;
      if (![0,2,4].includes(i)) return [];
      return [{voice:'bell',hz:pitch([0,Math.round(.58*w.scale.length),w.scale.length][i/2],w),
               level:.18,rooms:12,pan:0}];
    }
    if (!room || beat!==0) return [];
    if (step===crash) return [{voice:'stick',hz:1,level:.27,rooms:3,pan:0,options:{dry:true}}];
    if (step===word.length) return [];
    const left=word[step]==='L';
    return [{voice:w.arp,hz:pitch(room.y+(left?-2:1),w),level:.2,
             rooms:4,pan:left?-.42:.42,options:{dry:true}}];
  }
  return {puzzles,flip,inspect,hint,score};
})();
