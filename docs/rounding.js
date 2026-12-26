// The b=7 threshold example from Adam Hyland's Arithmetic Microscope.
// All comparisons are integer operations, even above 53 significant bits.
'use strict';
const Rounding=(()=>{
  const denominator=BigInt(data.r4);
  const nearest=Math.min(...keys.slice(1).map(k=>k.d));
  // The exact target is the nearest depth minus 2^-80.
  const top=(BigInt(nearest)<<80n)-denominator, bottom=denominator<<80n;

  // Round positive n/d to p significant bits. Return an integer count
  // of units of size 2^(-p-7), the spacing at this target (exponent -8).
  function units(n,d,p,mode) {
    let e=n.toString(2).length-d.toString(2).length;
    if ((n<<BigInt(-e))<d) e--;
    const scaled=n<<BigInt(p-1-e);
    let q=scaled/d;
    const rem=scaled%d;
    if (mode==='up' && rem!==0n) q++;
    if (mode==='nearest' && (rem*2n>d || (rem*2n===d && q%2n===1n))) q++;
    return q<<BigInt(e+8);
  }

  function walk(test) {
    const tall=new Set();
    for (let i=1;i<keys.length;i++) if (test(BigInt(keys[i].d))) tall.add(i);
    return construct(data,tall);
  }
  const exact=walk(n=>n*bottom<=top*denominator);
  const extended=walk(n=>n<=BigInt(nearest));
  // Align by room identity. Removing the two detours preserves visit order.
  const first=extended.route.findIndex(id=>!exact.grid[id])-12;
  const slots=Array.from(extended.route.slice(first,first+64),id=>({
    id,extra:!exact.grid[id],
    x:id%extended.S-extended.S/2+.5,y:Math.floor(id/extended.S)-extended.S/2
  }));
  function read(p,mode) {
    const target=units(top,bottom,p,mode);
    const depth=n=>units(n,denominator,p,mode);
    const rounded=walk(n=>depth(n)<=target);
    return {length:rounded.route.length,gap:depth(BigInt(nearest))-target,
      present:slots.map(s=>!!rounded.grid[s.id])};
  }

  function score(result,only,pos,w) {
    const {extra,x,y}=slots[pos];
    if (!result.present[pos] || (only && !extra)) return [];
    const degree=extra ? y+(Math.floor(x)&1) : y-4+Math.floor((x+8)/2)%3;
    const pan=extra ? Math.sign(x)*.68 : x/16;
    const level=(extra ? .19 : .135)*(pos%4===0 ? 1 : pos%2 ? .68 : .84);
    return [{voice:extra?'kalimba':w.arp,hz:pitch(degree,w),pan,level,
      rooms:extra?4:3,options:{dry:true}}];
  }
  return {units,read,slots,score};
})();
