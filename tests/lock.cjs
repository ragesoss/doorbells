const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=['recovery','ear','contacts','lock'].map(name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8')).join('\n');
vm.runInNewContext(code+`
for(const p of Lock.puzzles){
  const {n,walks}=p;
  assert.equal(walks.reduce((sum,w)=>sum+w.links.length,0),n);
  const covers=[];
  for(let pattern=0;pattern<n**walks.length;pattern++){
    const shifts=walks.map((_,j)=>Math.floor(pattern/n**j)%n);
    const fills=Array(n).fill(0);
    walks.forEach((w,j)=>w.notes.forEach((bit,i)=>{if(bit)fills[(i+shifts[j])%n]++;}));
    if(fills.every(count=>count===1))covers.push(shifts);
  }
  assert.equal(covers.length,n);
  assert.deepEqual(Lock.covers(p),covers.filter(a=>a[0]===0));
  assert(covers.every(a=>Lock.seats(p,a).every(group=>group.length===1)));
  // Independent breadth-first search from all the solutions at once.
  const key=a=>a.reduce((v,x,j)=>v+x*n**j,0);
  const distance=new Int16Array(n**walks.length).fill(-1);
  const queue=covers.map(key);
  for(const i of queue)distance[i]=0;
  const shift=(i,j,d)=>{
    const weight=n**j,x=Math.floor(i/weight)%n;
    return i+(((x+d+n)%n)-x)*weight;
  };
  for(let k=0;k<queue.length;k++){
    const i=queue[k];
    for(let j=0;j<walks.length;j++)for(const d of [-1,1]){
      const next=shift(i,j,d);
      if(distance[next]!==-1)continue;
      distance[next]=distance[i]+1;
      queue.push(next);
    }
  }
  assert.equal(queue.length,distance.length);
  for(const i of queue){
    const steps=walks.map((_,j)=>Math.floor(i/n**j)%n);
    const {ring,cost,delta}=Lock.advice(p,steps);
    assert.equal(cost,distance[i]);
    if(cost)assert.equal(distance[shift(i,ring,delta)],cost-1);
    else assert.equal(ring,-1);
  }
  assert.equal(distance[key(p.start)],({8:3,12:6,16:11})[n]);
  assert(distance[key(Lock.scramble(p))]>=2);
  console.log(n+' beats, '+covers.length+' covers, shortest solutions verified');
}
`,{assert,console});
