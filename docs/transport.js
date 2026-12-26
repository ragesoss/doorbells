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
  }
  const profile = quantized(knots);
  while (s.next < now + .21) {
    const point = slice(s.step, profile, walk, world);
    const hit = s.band.play(s.step, point, s.next, voiceMenu.value, world);
    if (!reduced.matches) {
      s.cues.push({at:s.next, t:point.angle, unit, hit});
    }
    s.next += unit;
    s.step++;
  }
}

function stop() {
  const s = session;
  session = null;
  playButton.setAttribute('aria-pressed','false');
  playButton.setAttribute('aria-label','Play');
  playButton.querySelector('span').textContent = 'Play';
  document.getElementById('symbol').setAttribute('d','M6 4L20 12 6 20Z');
  if (!s) return;
  clearInterval(s.timer);
  s.band?.fade();
  setTimeout(() => s.ctx.close().catch(()=>{}), 180);
  wake();
}

async function start() {
  soundError.hidden = true;
  let s;
  try {
    const ctx = new AudioContext({latencyHint:'interactive'});
    session = s = {ctx, step:0, cues:[]};
    playButton.setAttribute('aria-pressed','true');
    playButton.setAttribute('aria-label','Stop');
    playButton.querySelector('span').textContent = 'Stop';
    document.getElementById('symbol').setAttribute('d','M5 5H19V19H5Z');
    await ctx.resume();
    if (s !== session) return;
    s.band = new Ensemble(ctx, level());
    s.next = ctx.currentTime + .045;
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
    const {at,t,hit} = s.anchor;
    if (hit && now-at < .25) strike({t,...hit});
  }
  if (s.anchor) {
    const {at,t,unit}=s.anchor;
    s.head=wrap(t+(now-at)/(circuit*unit));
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
