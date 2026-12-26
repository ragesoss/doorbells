// Scores for the same eight-bar drawing. The four voicings of each world
// are in scale degrees, low note first. Each one lasts two bars.
'use strict';
const tempered = (...steps) => steps.map(s=>2**(s/12));
const dorian = tempered(0,2,3,5,7,9,10);
const worlds = {
  home: {
    name:'Doorbells', bpm:80, key:'D · pure pentatonic', midi:62,
    scale:[1,9/8,5/4,3/2,5/3],
    chords:[[-10,-5,-3,-2],[-11,-5,-2,1],[-12,-6,-4,0],[-12,-5,-4,-2]],
    bass:'sub', pad:'warm', lead:'vibes', arp:'arp', drum:'heart', echo:.24
  },
  temple: {
    name:'Temple', bpm:54, key:'G · Hirajoshi', midi:67,
    scale:tempered(0,2,3,7,8),
    chords:[[-10,-5,-2,0],[-10,-6,-3,0],[-10,-7,-4,1],[-10,-5,-2,2]],
    bass:'fifths', pad:'air', lead:'bell', arp:'arp', drum:'heart', echo:.32
  },
  rain: {
    name:'Rain', bpm:72, key:'A · Dorian', midi:57, scale:dorian,
    chords:[[-7,-3,-1,2],[-11,-4,0,3],[-9,-5,-1,1],[-7,-3,-2,2]],
    bass:'soft', pad:'organ', lead:'felt', arp:'felt', drum:'stick', echo:.15
  },
  glass: {
    name:'Glass', bpm:84, key:'F♯ · whole tone', midi:66,
    scale:tempered(0,2,4,6,8,10),
    chords:[[-12,-6,-4,-2],[-13,-5,-3,-1],[-10,-4,-2,0],[-11,-5,-3,1]],
    bass:'sub', pad:'glass', lead:'kalimba', arp:'kalimba', drum:'glint', echo:.49
  },
  night: {
    name:'Night drive', bpm:96, key:'F · Phrygian', midi:65,
    scale:tempered(0,1,3,5,7,8,10),
    chords:[[-14,-7,-5,-3],[-13,-6,-4,-2],[-16,-7,-5,-2],[-14,-7,-3,-1]],
    bass:'soft', pad:'warm', lead:'pluck', arp:'arp', drum:'hat', echo:.41
  },
  dub: {
    name:'Dub', bpm:76, key:'A · Dorian', midi:57, scale:dorian,
    chords:[[-11,-4,-2,0],[-14,-3,-1,2],[-11,-4,0,2],[-14,-3,0,2]],
    bass:'sub', pad:'organ', lead:'reeds', arp:'arp', drum:'stick', echo:.53
  },
  house: {
    name:'Deep house', bpm:118, key:'F · Dorian', midi:65, scale:dorian,
    chords:[[-14,-5,-3,-1],[-11,-4,-2,0],[-14,-5,-1,1],[-11,-4,0,2]],
    bass:'moog', pad:'stab', lead:'lead', arp:'pluck', drum:'clap', echo:.16
  },
  strings: {
    name:'String band', bpm:108, key:'G · major', midi:67,
    scale:tempered(0,2,4,5,7,9,11),
    chords:[[-14,-7,-5,-3],[-11,-7,-4,-2],[-17,-8,-6,-3],[-14,-7,-5,-3]],
    bass:'upright', pad:'guitar', lead:'fiddle', arp:'banjo', drum:'stick', echo:.04
  }
};
const duration = world => 15/world.bpm; // one sixteenth note
function pitch(degree, world=worlds.home) {
  const octave = Math.floor(degree/world.scale.length);
  const tonic = 440 * 2**((world.midi-69)/12);
  return tonic * world.scale[degree-octave*world.scale.length] * 2**octave;
}
function chord(step, world=worlds.home) {
  const notes = world.chords[Math.floor(step/32)%world.chords.length];
  return notes.map(degree=>pitch(degree,world));
}
