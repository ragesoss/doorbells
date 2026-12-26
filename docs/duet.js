// Two simultaneous observations at each visit in the same reference frame.
'use strict';
const pair={left:45,right:18,mode:'radius',only:false,rows:[]};
const observers=Array.from(document.querySelectorAll('[data-mode]'));
const registers={};
const hints={
  radius:'The enclosing circle grows at exactly the same rate for both walks.',
  center:'Both circles have the same center after every visit.',
  turns:'Listen for a low left turn and a high right turn.',
  rooms:'The pitch traces each room’s height, with a small shift for its column.',
  retries:'A bell marks each corner check that needed another try.'
};

for (const side of ['left','right']) {
  registers[side]=Array.from({length:6},(_,i)=>{
    const b=document.createElement('button');
    b.setAttribute('aria-label',side+' bit '+(i+1));
    b.onclick=()=>{pair[side]^=32>>i;updatePair();};
    document.getElementById(side).append(b);
    return b;
  });
}
for (const b of observers) b.onclick=()=>{
  pair.mode=b.dataset.mode;
  updatePair();
};
document.getElementById('only').onclick=()=>{
  pair.only=!pair.only;
  updatePair();
};

function updatePair() {
  for (const side of ['left','right']) {
    registers[side].forEach((b,i)=>{
      b.textContent=Recovery.words[pair[side]][i];
      b.setAttribute('aria-pressed',String(b.textContent==='1'));
    });
  }
  for (const b of observers) b.setAttribute('aria-pressed',String(b.dataset.mode===pair.mode));
  document.getElementById('only').setAttribute('aria-pressed',String(pair.only));
  pair.rows=Studies.compare(Recovery.routes[pair.left],Recovery.routes[pair.right],pair.mode);
  const n=pair.rows.filter(r=>r.different).length;
  document.getElementById('differences').textContent=n+' of 168 visits differ';
  document.getElementById('meaning').textContent=pair.only && n===0
    ? 'Silence. Both walks give the same reading at every visit.'
    : hints[pair.mode];
  drawPair();
}
function drawPair() {
  const plot=document.getElementById('duo');
  const w=plot.clientWidth,h=plot.clientHeight;
  if (!w || !h) return;
  const dx=w/Recovery.beats, mid=h/2;
  let svg='<path d="M0 '+mid+'H'+w+'" stroke="#bdd7ff38"/>';
  for (let j=1;j<6;j++) {
    svg+='<path d="M'+(j*w/6)+' 0V'+h+'" stroke="#adceff26" stroke-dasharray="3 5"/>';
  }
  for (const [i,row] of pair.rows.entries()) {
    const x=(i+.5)*dx;
    if (row.different) svg+='<rect x="'+(x-dx/2)+'" width="'+dx+'" height="'+h+'" fill="#ffce6e29"/>';
    const fade=pair.only&&!row.different ? .105 : 1;
    for (const [side,sign,color] of [['left',-1,'#ff87c0'],['right',1,'#66efdf']]) {
      const degree=Studies.degree(pair.mode,row[side],i);
      if (degree==null) continue;
      const y=mid+sign*h*(.095+.024*(degree+4));
      const a=clamp(dx*.64,1,5);
      const ink=row.different?'#ffdf92':color;
      svg+='<g opacity="'+fade+'"><path d="M'+x+' '+(mid+sign*4)+'V'+y+'" stroke="'+color+'" opacity=".39" stroke-width="'+a+'" stroke-linecap="round"/>';
      svg+='<circle cx="'+x+'" cy="'+y+'" r="'+(a*.64)+'" fill="'+ink+'"/></g>';
    }
  }
  plot.setAttribute('viewBox','0 0 '+w+' '+h);
  plot.innerHTML=svg;
}
new ResizeObserver(drawPair).observe(document.getElementById('duo'));
