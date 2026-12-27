const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','ear','contacts','crooked','fiddlers','dozen','concert','retrace','fork'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
for(const [name,bars] of Object.entries(Crooked.fallback)){
  for (let shift=0;shift<8;shift++) for(const restart of [false,true]){
    const rows=Crooked.pattern(bars,shift,restart);
    let room=shift;
    for(const row of rows){
      if(restart) room=shift;
      assert.deepEqual(row.map(p=>p.length),bars);
      for (const part of row){
        assert.equal(part.room,room%8);
        assert.equal(part.loose,room%4===2);
        room+=part.length;
      }
    }
    assert(rows.length===(name==='Solventless Hop'?4:2));
  }
}
assert.deepEqual(Fork.routes[0].map((p,i)=>Fork.separate(i)?i+1:null).filter(Boolean),[4,5]);
for(const path of Fork.routes){
  assert.equal(path.length,14);
  for(const p of path)assert(Object.values(Fork.target(p)).every(v=>v>=0&&v<=1));
}
const messages=Recovery.words.map((bits,i)=>{
  const route=Fiddlers.route(i);
  assert.equal(route,'0'+bits+'0');
  return route;
});
assert.equal(new Set(messages).size,64);
const note={start:1,gain:.5,voice:'Test',frequency:300,duration:.5,pan:0,why:{part:'melody'}};
const bass={...note,why:{part:'bass'}};
const left={duration:2,events:[bass,note,note]},right={duration:2,events:[bass,{...note,why:{part:'melody',source:'free'}}]};
const section={duration:2,notes:Fiddlers.compare(left.events,right.events)};
assert.equal(Fork.mix(section,'both').events.length,5);
assert.equal(Fork.mix(section,'delta').events.length,1);
assert.equal(Fork.mix(section,'delta').events[0].pan,-1);
assert.deepEqual(Fork.mix(section,'left').events,left.events);
assert.deepEqual(Fork.mix(section,'right').events,right.events);
const delta=Fiddlers.mix(left,right,true);
assert.equal(delta.shared,1);
assert.equal(delta.different,1);
assert.equal(delta.events[0].pan,-1);
assert.equal(Fiddlers.mix(left,left,true).events.length,0);
assert.equal(Fiddlers.mix(left,right,false).events.length,4);

// The live synth gets one chance to set a note's length. The clock still
// advances by the clip's duration, even when a string might ring for longer.
const sent=[];
const synth={output:{connect(){}},note:batch=>sent.push(...batch)};
const session={ctx:{currentTime:0},band:{synth}};
const motion={matches:true},element=()=>({}),setInterval=()=>{},requestAnimationFrame=()=>{};
const string=Object.freeze({...note,start:0,duration:4,meant:.09});
const ordinary=Object.freeze({...note,start:0});
Concert.run(session,{index:0,frame(){},list:()=>[
  {duration:.125,events:[string]},
  {duration:2,events:[ordinary]}
]});
assert.deepEqual(sent,[{...string,start:.08,duration:.09},{...ordinary,start:.08+.125}]);

(async()=>{
  const origin={energy:.306,brightness:.634};
  for(const walk of Dozen.walks){
    const log=[];
    const api={
      settings:[],preset:async()=>({locks:['volume'],n:0}),position:async()=>origin,
      async evolve(state,options){
        log.push(options);
        assert(options.locks.includes('harmony.loop') && options.locks.includes('melody.style'));
        return {state:{...state,n:state.n+1},position:options.target};
      }
    };
    const journey=await Retrace.travel(api,walk,1,.5,()=>true);
    assert.equal(log.length,120);
    assert.equal(journey.back[60],journey.out[60]);
    assert.deepEqual(journey.path[0],origin);
    for(let i=0;i<=60;i++){
      const point=journey.path[i];
      assert(Object.values(point).every(v=>v>=0 && v<=1));
      assert.equal(journey.out[i].state.n,i);
      assert.equal(journey.back[i].state.n,120-i);
      if(!i)continue;
      const from=journey.path[i-1];
      assert(Math.abs(Math.hypot(point.energy-from.energy,point.brightness-from.brightness)-.034)<1e-12);
      assert.equal(log[i-1].target,point);
      assert.equal(log[120-i].target,from);
      assert.equal(log[i-1].seed,log[120-i].seed);
    }
    assert.equal(await Retrace.travel(api,walk,2,0,()=>false),null);
    assert.equal(log.length,120);
  }
})()
`,{assert}).then(()=>console.log('Targets, seeds and stored states verified for all twelve walks'));
console.log('Both clocks, continuous and restarting, verified at all eight offsets');
console.log('64 messages and one-for-one difference verified');
