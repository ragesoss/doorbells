// The public single-note instrument. The score owns the clock, pitches,
// pans and echo sends. These patches set the untimed strikes' lengths,
// colour and relative gain. No recorded instruments are needed.
'use strict';
const Ambient=(()=>{
  const url='https://ragesoss.github.io/mode-collapse/notes-1.js';
  // Doorbells name -> [notes-1 voice, nominal seconds, brightness, gain trim]
  const patches={
    warm:['Warm',9,.87,1.36], sub:['Sub',9,.4,1.5],
    bell:['Bell',4.6,.16,1.32], kalimba:['Kalimba',2.5,.34,1.35], vibes:['Vibes',5,.5,1.35],
    heart:['Thump',.52,.2,1.1], arp:['Short pluck',.4,.6,1.08],
    glass:['Glass',7,.52,1.03], organ:['Organ',7,.42,1.12], air:['Air',7.6,.42,0.9],
    stab:['Synth stab',.44,.63,1], soft:['Soft',7,.34,1.38], fifths:['Fifths',8,.4,1.32],
    upright:['Upright (model)',1.5,.45,1.16], moog:['Moog',.9,.4,0.84],
    felt:['Felt',3.2,.33,1.42], lead:['Lead',.76,.5,1.7], pluck:['Synth pluck',.71,.44,1.14],
    rain:['Rain',4,.26,6.5], vinyl:['Vinyl',4,.42,2.5], glint:['Glint',.24,.6,1.74],
    kick:['Kick',.52,.45,1], clap:['Clap',.21,.45,1], hat:['Hat',.13,.4,1],
    stick:['Cross-stick',.14,.45,1.1], reeds:['Organ lead',1,.55,1.38],
    fiddle:['Fiddle (model)',.84,.55,1.62], banjo:['Banjo (model)',.51,.58,0.88],
    guitar:['Acoustic guitar (model)',.74,.5,1]
  };
  const unpitched=new Set(['clap','stick','hat','rain','vinyl']);
  function notes(world,gold,id,hz,start,volume,pan,options={}) {
    const {pad,skip,dry,echo,end,span,fade}=options;
    const [voice,seconds,bright,trim]=patches[id];
    const durationSec=end ? end-start+1.35 : span || seconds;
    const note={voice,start,duration:durationSec,gain:volume*trim,pan:clamp(pan,-1,1),
      brightness:pad ? clamp(bright*(.48+gold)) : bright,motion:.32,seed:4973};
    if (!unpitched.has(id)) note.frequency=hz;
    if (id==='stick' && hz<1) {
      // The two lamp readings have different accents. Cross-stick is unpitched.
      note.duration*=.65;
      note.brightness=.15;
    }
    if (end || pad || skip || fade) {
      note.attack=fade || Math.min(skip ? .025 : .36,durationSec*.24);
      note.release=fade || Math.min(end ? 1.35 : .65,durationSec*.45);
    }
    const result=[note];
    // The synth has one stereo output. Score the repeats individually
    // to keep the original dry bass and drum parts out of the delay.
    if (echo || (!pad && !dry && !end)) {
      const delay=3*duration(world);
      for (let i=1;i<=5 && world.echo**i>=.035;i++) {
        result.push({...note,start:start+i*delay,gain:note.gain*world.echo**i,
          brightness:note.brightness*.68**i});
      }
    }
    return result;
  }

  let bankReady;
  function loadBank() {
    if (!bankReady) bankReady=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='voices.js?v=3';
      script.onload=resolve;
      script.onerror=()=>{bankReady=null;reject(Error('Could not load the Doorbells sample bank'));};
      document.head.append(script);
    });
    return bankReady;
  }

  async function open(ctx) {
    const api=await import(url);
    for (const [id,[voice]] of Object.entries(patches)) {
      const item=api.voices.find(v=>v.name===voice);
      if (!item || item.recorded || item.pitched===unpitched.has(id))
        throw Error('Incompatible Mode Collapse synth voice '+voice);
    }
    if (ctx.state==='closed') return null;
    return api.open(ctx);
  }

  function status(text) {
    document.getElementById('engine').textContent=text;
  }
  // Reuse the worklet after Stop, including quick restarts. Rebuilding
  // Csound costs a cold start and a new WebAssembly heap on every tap.
  let parked=null;
  const ready=new WeakMap();
  function context() {
    if (parked) {
      const {ctx,band,timer}=parked;
      parked=null;
      clearTimeout(timer);
      band.synth.output.disconnect();
      band.output.disconnect();
      if (ctx.state!=='closed') return ctx;
    }
    return new AudioContext({latencyHint:'interactive'});
  }
  function release({ctx,band}) {
    band?.fade();
    if (!band?.synth) {
      setTimeout(()=>ctx.close().catch(()=>{}),180);
      return;
    }
    const timer=setTimeout(()=>{
      band.output.disconnect();
      ctx.suspend().catch(()=>{});
    },180);
    parked={ctx,band,timer};
  }

  async function prepare(ctx,active,required=false) {
    if (ready.has(ctx)) return ready.get(ctx);
    const online=location.protocol!=='file:' && ctx.audioWorklet && navigator.onLine!==false;
    if (online) {
      let timer;
      status('Loading the Mode Collapse synth…');
      try {
        const timeout=new Promise((_,reject)=>{
          timer=setTimeout(()=>reject(Error('The Mode Collapse synth timed out')),10000);
        });
        const synth=await Promise.race([open(ctx),timeout]);
        if (active() && synth) {
          ready.set(ctx,synth);
          status('Live · Mode Collapse synth');
        }
        return synth;
      } catch (error) {
        if (!active()) return null;
        if(required)throw error;
        console.warn('Using the local Doorbells samples.',error);
      } finally {clearTimeout(timer);}
    }
    if(required)throw Error('Live sound unavailable');
    if (active()) {
      status('Loading local sounds…');
      await loadBank();
      if (active()) status('Local · Csound sample bank');
    }
    return null;
  }

  // A deterministic mono impulse preserves the symmetry of mirrored
  // notes. Every world uses the same reflections at a different level.
  function room(ctx) {
    const impulse=ctx.createBuffer(1,Math.round(ctx.sampleRate*1.35),ctx.sampleRate);
    const data=impulse.getChannelData(0);
    let random=4973;
    for (let i=Math.round(ctx.sampleRate*.018);i<data.length;i++) {
      random=(Math.imul(1664525,random)+1013904223)>>>0;
      data[i]=(random/2147483648-1)*Math.exp(-5.8*i/data.length);
    }
    return impulse;
  }
  return {url,patches,notes,prepare,room,status,context,release};
})();
