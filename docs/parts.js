// Rhythm and backing parts. A change of world can land in the middle
// of a bar. Bring its current chord in for the time left on the clock.
'use strict';
function accompany(band, step, point, at, solo, entering) {
  const w=band.world, beat=duration(w)*4, k=step%16;
  const [root,...bed]=chord(step,w);
  const force=.68+.48*point.sea;
  const hit=(v,hz,gain,pan=0,opts={})=>band.note(v,hz,at,gain*force,pan,opts);
  const drum=(v,gain,pan=0)=>hit(v,band.samples[v].hz,gain,pan,{dry:true});
  const strum=(gain,span,delay=0)=>{
    bed.forEach((hz,i)=>band.note(w.pad,hz,at+i*delay,gain*force,(i-1)*.23,
      {span,skip:w.pad==='organ',pad:true,echo:w===worlds.dub}));
  };

  if (w === worlds.house) {
    if (k%4===0) drum('kick',.27);
    if (k%8===4) drum('clap',.135,.09);
    if (k%4===2) drum('hat',.083,-.24);
    if ([2,6,9,14].includes(k)) hit(w.bass,root*(k===9?2:1),.21,0,{span:beat*.82,dry:true});
    if (k===2 || k===10 || (k===13 && point.sea>.42)) strum(.114,beat);
    return;
  }
  if (w === worlds.dub) {
    if (k===8) { drum('kick',.23); drum('stick',.21,.12); }
    if (k%4===2) {
      drum('hat',.064,-.26);
      strum(.084,.18);
    }
    if ([0,5,10,14].includes(k)) {
      hit(w.bass,k===5 ? root*2 : root,.19,0,{span:beat*(k===14 ? .48 : 1.1),skip:true,dry:true});
    }
    return;
  }
  if (w === worlds.strings) {
    if (k%8===0) hit(w.bass,root*(k===8 ? 1.5 : 1),.22,0,{dry:true,span:beat*1.7});
    if (k%8===4) { strum(.111,beat*.78,.014); drum('stick',.086,.15); }
    if (k%4===2 && point.sea>.24) hit('banjo',bed[(k>>2)%3]*2,.129,.41);
    if (k%8===0 && point.sea>.3) hit('fiddle',bed[(step>>3)%3]*2,.101,-.32);
    return;
  }

  if (step%32===0 || entering) {
    const end=at+(32-step%32)*beat/4;
    const level=w===worlds.home ? (solo ? .105 : .067) : w===worlds.temple ? .108 : .074;
    band.note(w.bass,root,at,level,0,{end});
    bed.forEach((hz,i)=>band.note(w.pad,hz,at,level,(i-1)*.48,{end,pad:true}));
  }
  // Overlap short excerpts of steady Csound noise. Vary their width
  // and level with the drawing. No texture runs beyond its own mix.
  if ((w===worlds.rain || w===worlds.night) && (k===0 || entering)) {
    const rain=w===worlds.rain;
    const span=beat*(16-k)/4+.48;
    hit(rain?'rain':'vinyl',1,rain ? .105 : .059,(step%32<16?-.38 : .38),
      {span,fade:Math.min(.48,span/2),dry:true});
  }
  if (w===worlds.temple) {
    if (k===0 || k===3 || k===8) hit('heart',k===3?94:68,k===3 ? .083 : .151,0,{dry:true});
    if (k===12 && point.gold>.4) hit('bell',bed[(step>>4)%3]*2,.105,.35);
  } else if (w===worlds.rain && k%8===6) {
    hit('felt',bed[(step>>3)%3]*2,.121,-.25);
  } else if (w===worlds.night && k%2===0) {
    const i=[0,1,2,1,0,2,1,2][k>>1];
    hit('arp',bed[i]*(point.gold>.62 ? 2 : 1),.12,(i-1)*.36);
  } else if (w===worlds.glass && k%4===2 && point.gold>.29) {
    hit('glint',bed[(k>>2)%3]*4,.07,Math.sin(step)*.65);
  }
}
