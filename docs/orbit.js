'use strict';
const Orbit=(()=>{
  const pairs=[
    ['LLRLLRRLRL','LLRLLRRLLRLLRLL'],
    ['LLRRLLRL','LLRLRRLLRRLL'],
    ['LLRLLRLLR','LLRLLRLLRLRL'],
    ['LLRLLRLLRLRL','LLRLLRLLRLRL'],
    ['LLRLLRL','LLRLLRLLRLR']
  ].map(([left,right])=>{
    const a=Contacts.read(left),b=Contacts.read(right),n=left.length,m=right.length;
    let gcd=n;
    while(n%gcd||m%gcd)gcd--;
    const period=n*m/gcd;
    const counts=Array.from({length:gcd},(_,phase)=>
      a.links.reduce((sum,x)=>sum+b.links.filter(y=>(y.to-x.to-phase)%gcd===0).length,0));
    return {a,b,n,m,gcd,period,counts};
  });

  function beat(pair,phase,i) {
    const x=i%pair.n,y=(i+phase)%pair.m;
    return {x,y,left:pair.a.notes[x],right:pair.b.notes[y]};
  }
  function score(pair,phase,only,pos,w) {
    if (pos%2) return [];
    const {x,y,left,right}=beat(pair,phase,pos/2);
    const events=[];
    const note=(voice,degree,level,rooms,pan,dry=true)=>
      events.push({voice,hz:pitch(degree,w),level,rooms,pan,options:{dry}});
    if (!only) {
      if(x===0) events.push({voice:'heart',hz:72,level:.117,rooms:4,pan:-.3,options:{dry:true}});
      if(y===0) events.push({voice:'stick',hz:1,level:.07,rooms:2,pan:.3,options:{dry:true}});
      if(left) note(w.arp,pair.a.path[x].y-3,.2,5,-.73);
      if(right) note('kalimba',pair.b.path[y].y+2,.151,5,.73);
    }
    if(left && right) note('bell',w.scale.length,.19,11,0,false);
    return events;
  }
  return {pairs,beat,score};
})();
