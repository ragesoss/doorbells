// Schedule a short way ahead on the audio clock. The canvas consumes the
// corresponding lights when the notes reach the output, never at scheduling time.
'use strict';
const playButton = document.getElementById('play');
const voiceMenu = document.getElementById('voice');
const volumeControl = document.getElementById('volume');
const holdButton = document.getElementById('hold');
const soundError = document.getElementById('error');
const level = () => Number(volumeControl.value)/100;
const worldMenu = document.getElementById('world');
const currentWorld = () => worlds[worldMenu.value];
for (const [id,w] of Object.entries(worlds)) {
  worldMenu.add(new Option(id==='home' ? 'Original' : w.name,id));
}
worldMenu.onchange = () => {
  const w=currentWorld();
  const text=w.name+' · '+w.key+' · '+w.bpm+' bpm';
  worldMenu.title=text;
  document.getElementById('tuning').textContent=text;
};
worldMenu.onchange();
let session = null;

function schedule(s) {
  const now = s.ctx.currentTime;
  if (s.ctx.state !== 'running') return;
  const world = currentWorld(), unit = duration(world);
  // Missed deadlines become rests, never a burst of late notes.
  if (s.next < now) {
    const skipped = Math.ceil((now-s.next)/unit);
    s.next += skipped*unit;
    s.step += skipped;
    if (s.trio) s.trio=s.trio.map(p=>advance(p,skipped,walk.route.length));
  }
  const profile = quantized(knots);
  while (s.next < now + .21) {
    const point = slice(s.step, profile, walk, world);
    const hit = s.band.play(s.step, point, s.next, voiceMenu.value, world);
    const cue={at:s.next, t:point.angle, unit, hits:[]};
    if (voiceMenu.value==='travellers') {
      Object.assign(cue,visitPlayers(s,walk,profile));
    } else {
      s.trio=null;
      s.near=false;
      s.answerAfter=0;
      if (hit) cue.hits.push({t:point.angle,...hit});
    }
    if (!reduced.matches) s.cues.push(cue);
    s.next += unit;
    s.step++;
  }
}

function stop() {
  const s = session;
  session=null;
  playButton.removeAttribute('aria-busy');
  if (s && !s.band) Ambient.status('Sound loads on Play');
  playButton.setAttribute('aria-pressed','false');
  playButton.setAttribute('aria-label','Play');
  playButton.querySelector('span').textContent = 'Play';
  document.getElementById('symbol').setAttribute('d','M6 4L20 12 6 20Z');
  if (!s) return;
  clearInterval(s.timer);
  Ambient.release(s);
  wake();
}

async function start() {
  soundError.hidden = true;
  let s;
  try {
    const ctx = Ambient.context();
    session = s = {ctx, step:0, cues:[]};
    playButton.setAttribute('aria-pressed','true');
    playButton.setAttribute('aria-label','Stop');
    playButton.querySelector('span').textContent = 'Stop';
    document.getElementById('symbol').setAttribute('d','M5 5H19V19H5Z');
    playButton.setAttribute('aria-busy','true');
    await ctx.resume();
    if (s !== session) return;
    const synth=await Ambient.prepare(ctx,()=>session===s);
    if (session!==s) return;
    s.band=new Ensemble(ctx,level(),synth);
    playButton.removeAttribute('aria-busy');
    s.next=ctx.currentTime+Math.max(.065,(ctx.baseLatency||0)+.04);
    schedule(s);
    s.timer = setInterval(() => schedule(s), 45);
    wake();
  } catch (err) {
    if (!s || s === session) {
      stop();
      soundError.hidden = false;
      console.error(err);
    }
  }
}

function soundLights() {
  const s = session;
  if (!s?.band || reduced.matches) return;
  const heard = s.ctx.getOutputTimestamp?.().contextTime;
  const now = heard > 0 ? heard : s.ctx.currentTime - (s.ctx.outputLatency || 0);
  while (s.cues.length && s.cues[0].at <= now) {
    s.anchor = s.cues.shift();
    const {at,hits} = s.anchor;
    if (now-at < .25) for (const hit of hits) strike(hit);
  }
  if (s.anchor) {
    const {at,t,unit}=s.anchor;
    s.fraction=clamp((now-at)/unit);
    s.head=wrap(t+s.fraction/circuit);
  }
}

function drawHead() {
  if (!session || session.head == null || reduced.matches) return;
  const t = session.head, x = wrap(t-phase)*width, i = Math.floor(t*width);
  const size = clamp(extent/620,1,3);
  const a = curveY(target[i]), b = curveY(measured[i]);
  ctx.fillStyle='rgba(255,245,205,.32)';
  ctx.fillRect(x-size/2, height, size, chart.base-height);
  for (const [y, color] of [[a,'#ffe597'],[b,'#81fff1']]) {
    ctx.fillStyle = color;
    ctx.beginPath();ctx.arc(x,y,4*size,0,tau);ctx.fill();
    at(x,y,21*size,.7);
  }
}

function holdDrawing(value) {
  held = value;
  velocity = 0;
  holdButton.setAttribute('aria-pressed',String(held));
  holdButton.title = held ? 'Release drawing' : 'Hold drawing';
  holdButton.setAttribute('aria-label',holdButton.title);
  wake();
}

playButton.onclick = () => session ? stop() : start();
holdButton.onclick = () => holdDrawing(!held);
volumeControl.oninput = () => session?.band?.level(level());
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('pagehide',stop);
