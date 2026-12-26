// The page has no connection to the room. Each strike uses one isolated
// note from the Csound bank. Only an explicit Play creates an audio context.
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
  constructor(context, level) {
    this.ctx = context;
    this.samples = unpack(context);
    this.mix = context.createGain();
    this.pad = context.createBiquadFilter();
    this.pad.type = 'lowpass';
    this.pad.frequency.value = 850;
    this.pad.Q.value = -.8;
    this.pad.connect(this.mix);
    this.echo = context.createDelay(1);
    this.echo.delayTime.value = 3*sixteenth;
    const soften = context.createBiquadFilter();
    soften.frequency.value = 2800;
    const repeat = context.createGain();
    repeat.gain.value = .24;
    this.echo.connect(soften).connect(repeat);
    repeat.connect(this.echo);
    repeat.connect(this.mix);
    const limit = context.createDynamicsCompressor();
    limit.threshold.value = -13;
    limit.knee.value = 8;
    limit.ratio.value = 8;
    limit.attack.value = .003;
    limit.release.value = .28;
    this.output = context.createGain();
    this.output.gain.value = 0;
    this.mix.connect(limit).connect(this.output).connect(context.destination);
    this.level(level);
    this.previewUntil = 0;
    this.lastTouch = -1;
    this.lastPitch = null;
  }

  level(value) {
    this.output.gain.setTargetAtTime(value, this.ctx.currentTime, .035);
  }

  note(voice, hz, at, volume, pan, sustained=false, gate=0) {
    const ctx = this.ctx, base = this.samples[voice];
    const src = ctx.createBufferSource();
    src.buffer = base.buffer;
    src.playbackRate.value = hz / base.hz;
    const gain = ctx.createGain();
    const place = ctx.createStereoPanner();
    place.pan.value = pan;
    gain.gain.value = volume;
    src.connect(gain).connect(place);
    if (gate) {
      // Skip the slow swell on a hand-played drone or chord.
      gain.gain.setValueAtTime(0,at);
      gain.gain.linearRampToValueAtTime(volume,at+.035);
      gain.gain.setValueAtTime(volume,at+gate*.46);
      gain.gain.linearRampToValueAtTime(0,at+gate);
      place.connect(voice === 'warm' ? this.pad : this.mix);
    } else if (sustained) {
      // The next harmony swells under the end of this one.
      const end = at + 32*sixteenth;
      gain.gain.setValueAtTime(volume, end - .2);
      gain.gain.linearRampToValueAtTime(0, end + 1.35);

      place.connect(voice === 'warm' ? this.pad : this.mix);
    } else {
      place.connect(this.mix);
      place.connect(this.echo);
    }
    src.onended = () => { src.disconnect(); gain.disconnect(); place.disconnect(); };
    src.start(at, gate ? .5 : 0);
    if (gate) src.stop(at+gate+.01);
    if (sustained) src.stop(at + 32*sixteenth + 1.36);
  }

  tone(gold, at, glide) {
    this.pad.frequency.setTargetAtTime(310 + 3250 * gold**2, at, glide);
  }

  colour(slab, hz, at, vol, pan) {
    switch (roles[slab]) {
      case 'bass':
        this.note('sub',hz/4,at,vol*.88,pan*.3,false,2.4);
        break;
      case 'chord':
        this.note('warm',hz/2,at,vol*.76,pan-.12,false,2.6);
        this.note('warm',hz*.75,at,vol*.64,pan+.12,false,2.6);
        break;
      case 'arp':
        for (const [i,ratio] of [1,1.5,2].entries()) {
          this.note('arp',hz*ratio/2,at+i*sixteenth,vol*(1-i*.19),pan);
        }
        break;
      case 'bell': this.note('bell',hz,at,vol,pan); break;
      case 'drums': this.note('heart',slab===3 ? 82 : 122,at,vol,pan); break;
      case 'lead': this.note('vibes',hz,at,vol,pan); break;
    }
  }

  play(step, point, at, voice) {
    if (at > this.previewUntil) this.tone(point.gold, at, .14);
    if (step % 32 === 0) {
      const [root, ...bed] = chord(step);
      const level = voice === 'colours' ? .067 : .105;
      this.note('sub', root, at, level, 0, true);
      bed.forEach((hz, i) => this.note('warm', hz, at, level, (i-1)*.48, true));
    }
    if (point.hz) {
      const volume = .12 + .08*point.sea, pan = .55*Math.sin(tau*point.angle);
      if (voice === 'colours') {
        this.colour(point.room.slab,point.hz,at,volume,pan);
        return point.room;
      }
      this.note(voice, point.hz, at, volume, pan);
      return {r:point.sea};
    }
  }

  draw(point, voice, first, field) {
    const now = this.ctx.currentTime;
    this.previewUntil = now + .55;
    this.pad.frequency.cancelScheduledValues(now);
    this.tone(point.r, now, .06);
    const hz = pitch(Math.round(point.r*9)-1);
    if (now - this.lastTouch < (first ? .045 : .13)) return;
    const slab = voice === 'colours' ? touchSlab(field,point) : null;
    if (!first && this.lastPitch === hz && this.lastSlab === slab) return;
    const vol = first ? .22 : .14, pan = ((point.u ?? .5)-.5)*1.35;
    if (slab != null) this.colour(slab,hz,now,vol,pan);
    else this.note(voice,hz,now,vol,pan);
    this.lastSlab = slab;
    this.lastTouch = now;
    this.lastPitch = hz;
  }

  fade() {
    const t = this.ctx.currentTime;
    this.output.gain.cancelScheduledValues(t);
    this.output.gain.setTargetAtTime(0, t, .03);
  }
}
