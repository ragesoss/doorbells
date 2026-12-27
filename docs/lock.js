// A jewel on the dial is the unchosen door into an earlier room.
// Align all jewels to cover the beat circle exactly once.
'use strict';
const Lock=(()=>{
  const puzzles=[
    {name:'Solventless Hop',slug:'hop',start:[0,0,0],
      voices:['Fiddle','Banjo','Dobro'],
      words:['LLRLLRRL','LLRRLLRL','LLRRLRLL']},
    {name:'Mode Collapse',slug:'mode',start:[0,1,8],
      voices:['Banjo','Dobro','Fiddle'],
      words:['LLRLLRLLRLRL','LLRLLRLRRLLR','LLRLRRLLRRLL']},
    {name:'Cognitive Surrender',slug:'surrender',start:[0,5,15,7],
      voices:['Fiddle','Harmonica','Banjo','Dobro'],
      words:['LLRLLRLLRLRLRLRL','LLRLLRLRLLRLRLLR','LLRLLRRLRLLRLRLL','LLRLRLLRRLRRLRLL']}
  ].map(p=>({...p,n:p.words[0].length,walks:p.words.map(Contacts.read)}));

  const mod=(i,n)=>((i%n)+n)%n;
  function seats({n,walks},rotations){
    const slots=Array.from({length:n},()=>[]);
    walks.forEach((walk,j)=>{
      for(const link of walk.links)slots[mod(link.to+rotations[j],n)].push(j);
    });
    return slots;
  }
  // Fix the first ring to remove global rotation. Discard a branch
  // as soon as two jewels fall on the same beat.
  const solved=new WeakMap();
  function covers(p){
    if(solved.has(p))return solved.get(p);
    const {walks,n}=p;
    const masks=walks.map(w=>w.notes.map((_,p)=>
      w.links.reduce((mask,{to})=>mask|(1<<((to+p)%n)),0)));
    const answers=[];
    function visit(chosen,used){
      if(chosen.length===walks.length){
        if(used===(1<<n)-1)answers.push(chosen);
        return;
      }
      masks[chosen.length].forEach((mask,i)=>{
        if(!(used&mask))visit([...chosen,i],used|mask);
      });
    }
    visit([0],masks[0][0]);
    solved.set(p,answers);
    return answers;
  }
  // A turn moves one ring one place. Check every common offset to get
  // the shortest way home from wherever the player left the rings.
  function advice(p,rotations){
    let cost=Infinity,steps;
    for(const solution of covers(p))for(let offset=0;offset<p.n;offset++){
      const moves=solution.map((s,i)=>mod(s+offset-rotations[i]+p.n/2,p.n)-p.n/2);
      const distance=moves.reduce((sum,m)=>sum+Math.abs(m),0);
      if(distance<cost){cost=distance;steps=moves;}
    }
    const ring=steps.findIndex(s=>s!==0);
    return {ring,delta:ring<0?0:Math.sign(steps[ring]),cost};
  }
  function scramble(p){
    // A new scramble should leave at least one real move to make.
    for(let attempt=0;attempt<10;attempt++){
      const shifts=p.walks.map(()=>Math.floor(Math.random()*p.n));
      if(advice(p,shifts).cost>=2)return shifts;
    }
    return p.start.slice();
  }
  async function arrange(api,puzzle,current){
    const state=await api.preset(puzzle.name),tune=await api.tune(state);
    const {n,voices}=puzzle;
    if(tune.beats%n)throw Error('The tune no longer fits the dial');
    const beats=[];
    for(const [index,phrase] of tune.phrases.entries()){
      if(!current())return null;
      const lines=await Promise.all(voices.map((voice,k)=>{
        const lead={...state.layers.melody,voice};
        const band={...state,layers:{...state.layers,melody:lead}};
        return api.phrase(band,{index,seed:'The last door',fidelity:1,recordings:false,
          parts:k?['melody']:['melody','bass','pad','pulse']});
      }));
      const duration=lines[0].duration/phrase.beats;
      for(let i=0;i<phrase.beats;i++){
        const beat=phrase.beat+i;
        const parts=lines.map(t=>t.events.filter(e=>Math.floor(e.why.beat)===beat)
          .map(e=>({...e,start:Math.max(0,e.start-i*duration)})));
        const bed=parts[0].filter(e=>e.why.part!=='melody');
        const leads=parts.map(line=>line.filter(e=>e.why.part==='melody'));
        const chord=tune.chords.find(c=>c.beat<=beat&&beat<c.beat+c.beats);
        const pitches=chord.pitches.map(pc=>440*2**((pc+72-69)/12));
        beats.push({beat,duration,leads,bed,pitches});
      }
    }
    // A full tune can take a nonintegral number of full rotations of
    // the *linked* rings. Keep their phase continuous across the repeat.
    const timeline=beats.slice();
    while(timeline.length%(n*n))timeline.push(...beats);
    return {timeline,credit:tune.credit};
  }

  function sound(beat,players,open,chime=false){
    const {duration,leads,bed,pitches}=beat;
    const events=open?bed.slice():bed.filter(e=>e.why.part==='bass').map(e=>({...e,gain:e.gain*.55}));
    if(!open)events.push({voice:'Cross-stick',start:0,gain:.055,pan:0,duration:.12,seed:452});
    for(const i of players){
      const pan=[-.69,.61,-.2,.21][i];
      const gain=(open ? .89 : .8)/Math.sqrt(players.length);
      for(const e of leads[i])events.push({...e,pan,gain:e.gain*gain});
      // On a written rest a gate is still audible until the lock opens.
      if(!open&&!leads[i].length)events.push({voice:'Kalimba',frequency:pitches[i%pitches.length],
        start:0,duration:.36,gain:.13*gain,pan,seed:821+i});
    }
    if(chime)for(const [j,frequency] of pitches.slice(0,3).sort((a,b)=>a-b).entries()){
      events.push({voice:'Bell',frequency,start:j*duration/4,duration:1.12,gain:.098,pan:(j-1)*.45,seed:551+j});
    }
    events.sort((a,b)=>a.start-b.start);
    return {duration,events,players,open};
  }
  return {puzzles,mod,seats,covers,advice,scramble,arrange,sound};
})();
