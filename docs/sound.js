// Both the live note synth and the offline bank play the same score.
// Only an explicit Play creates an audio context.
'use strict';
function unpack(context) {
  const samples = {};
  for (const [name, voice] of Object.entries(bank.samples)) {
    const bytes = atob(voice.pcm);
    const buffer = context.createBuffer(1, bytes.length / 2, bank.rate);
    const wave = buffer.getChannelData(0);
    for (let i = 0; i < wave.length; i++) {
      const word = bytes.charCodeAt(2*i) | (bytes.charCodeAt(2*i+1) << 8);
      wave[i] = ((word << 16) >> 16) / 32768;
    }
    samples[name] = {buffer, hz:voice.hz};
  }
  return samples;
}

class Ensemble {
  constructor(context, level, synth=null) {
    this.ctx = context;
    this.synth = synth;
    if (synth) this.impulse=Ambient.room(context);
    else this.samples=unpack(context);
    this.gold=.52;
    const limit = context.createDynamicsCompressor();
    limit.threshold.value = -13;
    limit.knee.value = 8;
    limit.ratio.value = 8;
    limit.attack.value = .003;
    limit.release.value = .28;
    this.output = context.createGain();
    this.output.gain.value = 0;
    this.limit = limit;
    limit.connect(this.output).connect(context.destination);
    this.level(level);
    this.previewUntil = 0;
    this.lastTouch = -1;
    this.lastPitch = null;
  }

  level(value) {
    this.output.gain.setTargetAtTime(value, this.ctx.currentTime, .035);
  }

  change(world, at, replace=false) {
    if (!replace && world === this.world) return false;
    const ctx=this.ctx;
    if (this.world) {
      if (this.synth) {
        this.synth.stop();
        this.synth.output.disconnect();
      }
      // Keep the previous room's echoes on its side of the crossfade.
      this.mix.gain.setTargetAtTime(0,at,replace ? .012 : .095);
      const {mix,repeat}=this;
      setTimeout(()=>{mix.disconnect();repeat?.disconnect();},1100);
    }
    this.world=world;
    this.previewUntil=0;
    this.mix=ctx.createGain();
    this.mix.connect(this.limit);
    if (this.synth) {
      this.gold=.52;
      this.colourFilter=ctx.createBiquadFilter();
      this.colourFilter.type='highshelf';
      this.colourFilter.frequency.value=1200;
      this.synth.output.connect(this.colourFilter).connect(this.mix);
      const space=ctx.createConvolver(), wet=ctx.createGain();
      space.buffer=this.impulse;
      wet.gain.value=world===worlds.strings ? .15 : .26+world.echo*.34;
      this.colourFilter.connect(space).connect(wet).connect(this.mix);
      return true;
    }
    this.pad=ctx.createBiquadFilter();
    this.pad.frequency.value=850;
    this.pad.Q.value=-.8;
    this.pad.connect(this.mix);
    this.echo=ctx.createDelay(1);
    this.echo.delayTime.value=3*duration(world);
    const soften=ctx.createBiquadFilter();
    soften.frequency.value=world===worlds.dub ? 1800 : 2800;
    this.repeat=ctx.createGain();
    this.repeat.gain.value=world.echo;
    this.echo.connect(soften).connect(this.repeat);
    this.repeat.connect(this.echo);
    this.repeat.connect(this.mix);
    return true;
  }

  note(voice,hz,at,volume,pan,options={}) {
    if (this.synth) {
      this.synth.note(Ambient.notes(this.world,this.gold,voice,hz,at,volume,pan,options));
      return;
    }
    const {pad,skip,dry,echo,end,span,fade}=options;
    const ctx=this.ctx, base=this.samples[voice];
    const src=ctx.createBufferSource();
    src.buffer=base.buffer;
    src.playbackRate.value=hz/base.hz;
    const gain=ctx.createGain();
    const place=ctx.createStereoPanner();
    place.pan.value=clamp(pan,-1,1);
    gain.gain.value=volume;
    src.connect(gain).connect(place);
    place.connect(pad ? this.pad : this.mix);
    if (echo || (!pad && !dry && !end)) place.connect(this.echo);
    if (span) {
      // For short chords and bass taps, start just past the sample's swell.
      if (skip || fade) {
        gain.gain.setValueAtTime(0,at);
        gain.gain.linearRampToValueAtTime(volume,at+(fade || Math.min(span*.15,.035)));
      }
      gain.gain.setValueAtTime(volume,at+span-(fade || span*.54));
      gain.gain.linearRampToValueAtTime(0,at+span);
    } else if (end) {
      gain.gain.setValueAtTime(volume,Math.max(at,end-.2));
      gain.gain.linearRampToValueAtTime(0,end+1.35);
    }
    src.onended=()=>{src.disconnect();gain.disconnect();place.disconnect();};
    src.start(at,skip ? .5 : 0);
    if (span) src.stop(at+span+.01);
    if (end) src.stop(end+1.36);
  }

  tone(gold,at,glide) {
    if (this.synth) {
      this.gold=gold;
      this.colourFilter.gain.setTargetAtTime(-8+9*gold,at,glide);
      return;
    }
    this.pad.frequency.setTargetAtTime(310+3250*gold**2,at,glide);
  }

  colour(slab,degree,at,vol,pan,role=roles[slab]) {
    const w=this.world;
    const hz=pitch(degree,w);
    const upper=w===worlds.home ? hz*1.5 : pitch(degree+(w.scale.length===5 ? 3 : 4),w);
    const sustained=![worlds.strings,worlds.house].includes(w);
    switch (role) {
      case 'bass':
        this.note(w.bass,hz/4,at,vol*.88,pan*.3,{dry:true,skip:sustained,span:sustained ? 2.4 : .8});
        break;
      case 'chord': {
        const gate={span:sustained ? 2.6 : .65,skip:sustained,pad:true};
        this.note(w.pad,hz/2,at,vol*.76,pan-.12,gate);
        this.note(w.pad,upper/2,at,vol*.64,pan+.12,gate);
        break;
      }
      case 'arp':
        for (const [i,tone] of [hz/2,upper/2,hz].entries()) {
          this.note(w.arp,tone,at+i*duration(w),vol*(1-i*.19),pan);
        }
        break;
      case 'bell': this.note('bell',hz,at,vol,pan); break;
      case 'drums': {
        const beat=w.drum==='heart';
        const f=beat ? (slab===3 ? 82 : 122) : (w.drum==='glint' ? 880 : 1);
        this.note(w.drum,f,at,vol*(beat ? 1 : .67),pan,{dry:!beat});
        break;
      }
      case 'lead': this.note(w.lead,hz,at,vol,pan); break;
    }
  }

  play(step,point,at,voice,world=worlds.home) {
    const entering=this.change(world,at);
    if (at>this.previewUntil) this.tone(point.gold,at,.14);
    const travellers=voice==='travellers';
    accompany(this,step,point,at,!travellers && voice!=='colours',entering);
    if (travellers) return;
    if (point.hz) {
      const volume=.12+.08*point.sea, pan=.55*Math.sin(tau*point.angle);
      if (voice==='colours') {
        this.colour(point.room.slab,point.degree,at,volume,pan);
        return point.room;
      }
      this.note(voice,point.hz,at,volume,pan);
      return {r:point.sea};
    }
  }

  draw(point,voice,first,field) {
    const now=this.ctx.currentTime;
    if (!this.world) return;
    this.previewUntil=now+.55;
    (this.synth ? this.colourFilter.gain : this.pad.frequency).cancelScheduledValues(now);
    this.tone(point.r,now,.06);
    const degree=Math.round(point.r*9)-1, hz=pitch(degree,this.world);
    if (now-this.lastTouch < (first ? .045 : .13)) return;
    const slab=voice==='colours' || voice==='travellers' ? touchSlab(field,point) : null;
    if (!first && this.lastPitch===hz && this.lastSlab===slab) return;
    const vol=first ? .22 : .14, pan=((point.u ?? .5)-.5)*1.35;
    if (slab!=null) this.colour(slab,degree,now,vol,pan);
    else this.note(voice,hz,now,vol,pan);
    this.lastSlab=slab;
    this.lastTouch=now;
    this.lastPitch=hz;
  }

  fade() {
    this.synth?.stop();
    const t=this.ctx.currentTime;
    this.output.gain.cancelScheduledValues(t);
    this.output.gain.setTargetAtTime(0,t,.03);
  }
}
