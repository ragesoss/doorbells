// A circuit of the disk lasts eight bars. Its zero is fixed in the walk,
// independent of where the strip was cut and how fast the canvas draws.
'use strict';
const circuit = 128, sixteenth = 60 / 80 / 4;
const tonic = 440 * 2 ** (-7 / 12);  // D4, then the synth's pure pentatonic ratios
const scale = [1, 9/8, 5/4, 3/2, 5/3];
function pitch(degree) {
  const oct = Math.floor(degree / 5);
  return tonic * scale[degree - oct*5] * 2**oct;
}

// Sustain four open voicings under the drawing. Degrees count from D4.
const harmony = [
  [-10, -5, -3, -2],
  [-11, -5, -2,  1],
  [-12, -6, -4,  0],
  [-12, -5, -4, -2],
];
function chord(step) {
  return harmony[Math.floor(step / 32) % harmony.length].map(pitch);
}

// One assignment per painted slab, shared by touches and the clock.
const roles = ['bass','bass','lead','drums','drums','bell',
               'arp','arp','chord','chord','bass','lead'];
function slabIndex(y) {
  return clamp(Math.floor(y/data.b)+6,0,roles.length-1);
}
function touchSlab(field, point) {
  const visit = roomAt(field,point.t,point.r);
  const id = field.route[visit ? visit-1 : nearestVisit(field,point.t,point.r)];
  return slabIndex(Math.floor(id/field.S)-field.S/2);
}

// Read different depths of the coloured stack below the turquoise line.
// Unpack that depth back into the walk, skipping all the empty intervals.
function pickRoom(pieces, depth) {
  for (const [lo,hi,y] of pieces) {
    if (depth < hi-lo) return {r:lo+depth, slab:slabIndex(y)};
    depth -= hi-lo;
  }
  return null;
}
function slice(step, profile, field) {
  const angle = (step % circuit) / circuit;
  const gold = targetAt(profile, angle);
  // Sample the geometry itself. Pixel columns, spin and zoom never enter.
  const pieces = [];
  const sea = rayBands(field, angle, (lo,hi,y)=>pieces.push([lo,hi,y]));
  const depth = step%32===24 ? .018 : [.86,.35,.62,.94,.48,.16,.78,.54][Math.floor(step/2)%8];
  const room = pickRoom(pieces,sea*depth);
  const k = step % 16;
  const threshold = [.09,1,.83,1,.49,1,.67,1,.26,1,.78,1,.57,1,.72,1][k];
  const degree = Math.min(8, Math.floor(sea * 8)) + (step % 32 === 0 ? -2 : 0);
  return {angle, gold, sea, room, hz: sea > threshold ? pitch(degree) : null};
}
