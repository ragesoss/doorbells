'use strict';
const byId=id=>document.getElementById(id);
const phase=byId('phase'),world=byId('world'),play=byId('play');
const volume=byId('volume'),about=byId('about');
const level=()=>Number(volume.value)/100;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const state={word:45,shift:2};
let session=null,duet=false,piece=null;
for (const [id,w] of Object.entries(worlds)) world.add(new Option(id==='home'?'Original':w.name,id));

const bits=Array.from({length:6},(_,i)=>{
  const b=document.createElement('button');
  b.setAttribute('aria-label','Bit '+(i+1));
  b.onclick=()=>{state.word^=32>>i;update();};
  byId('bits').append(b);
  return b;
});
const ticks=Array.from({length:14},(_,i)=>{
  const b=document.createElement('b');
  b.textContent=i;
  b.style.left=i*100/13+'%';
  byId('ticks').append(b);
  return b;
});
const observation=()=>Recovery.phases[state.shift][state.word];
const trace=byId('trace');
function drawMelody() {
  const width=trace.clientWidth,height=trace.clientHeight;
  if (!width || !height) return;
  const dx=width/168, base=height*.68, track=height*.84;
  const x=i=>(i+.5)*dx;
  const y=v=>base-(v+1)*height*.063;
  const rooms=Recovery.routes[state.word].slice(28,196);
  const line=rooms.map((r,i)=>(i?'H'+x(i)+'V':'M'+x(i)+' ')+y(r.y)).join(' ');
  const result=observation();
  let svg='<defs>'+
    '<linearGradient id="tint"><stop stop-color="#9283ff"/><stop offset=".32" stop-color="#77caff"/><stop offset=".62" stop-color="#64f1e7"/><stop offset="1" stop-color="#ffad79"/></linearGradient>'+
    '<linearGradient id="veil" x1="0" x2="0" y2="1"><stop stop-color="#706dff" stop-opacity=".3"/><stop offset="1" stop-color="#4cd9ef" stop-opacity=".025"/></linearGradient></defs>';
  for (let j=0;j<6;j++) {
    const left=j*28*dx, windowX=left+state.shift*dx;
    const color=result.heard[j]==='?'?'#7c9be0':'#79ffeb';
    if (j) svg+='<path d="M'+left+' 0V'+height+'" stroke="#adceff26" stroke-dasharray="3 5"/>';
    svg+='<rect x="'+windowX+'" y="'+(track-height*.103)+'" width="'+(14*dx)+'" height="'+(height*.206)+'" rx="5" fill="#518eff27" stroke="'+color+'" stroke-opacity=".75"/>';
    svg+='<path d="M'+(windowX+14*dx)+' '+(track-height*.104)+'v'+(height*.208)+'" stroke="'+color+'" stroke-width="2"/>';
  }
  svg+='<path d="'+line+'V'+base+'H0Z" fill="url(#veil)"/>';
  for(const [size,alpha] of [[11,.055],[5,.14],[2,1]]) {
    svg+='<path d="'+line+'" fill="none" stroke="url(#tint)" stroke-width="'+size+'" stroke-opacity="'+alpha+'" stroke-linejoin="round"/>';
  }
  for (const [i,r] of rooms.entries()) {
    if (r.retry) {
      const pos=x(i), top=y(r.y), dot=clamp(dx*.42,1.4,4.5);
      svg+='<path d="M'+pos+' '+top+'V'+track+'" stroke="#ffcd714c" stroke-dasharray="2 3"/>';
      svg+='<circle cx="'+pos+'" cy="'+track+'" r="'+dot*2.6+'" fill="#ffc67522"/>';
      svg+='<circle cx="'+pos+'" cy="'+track+'" r="'+dot+'" fill="#ffda83"/>';
    } else if (dx>3) {
      svg+='<circle cx="'+x(i)+'" cy="'+track+'" r=".9" fill="#a8c7ff55"/>';
    }
  }
  trace.setAttribute('viewBox','0 0 '+width+' '+height);
  trace.innerHTML=svg;
}

function update() {
  const p=state.shift;
  phase.value=p;
  ticks.forEach((b,i)=>b.classList.toggle('picked',i===p));
  byId('minus').disabled=p===0;
  byId('plus').disabled=p===13;
  byId('value').textContent=p;
  const result=observation();
  bits.forEach((b,i)=>{
    b.textContent=Recovery.words[state.word][i];
    b.setAttribute('aria-pressed',String(b.textContent==='1'));
  });
  byId('heard').innerHTML=[...result.heard].map(v=>'<i class="'+(v==='?'?'hidden':'')+'">'+v+'</i>').join('');
  byId('count').textContent=result.count+(result.count===1?' possible message':' possible messages');
  drawMelody();
}
phase.oninput=()=>{state.shift=+phase.value;update();};
byId('minus').onclick=()=>{state.shift=Math.max(0,state.shift-1);update();};
byId('plus').onclick=()=>{state.shift=Math.min(13,state.shift+1);update();};
new ResizeObserver(drawMelody).observe(trace);

const shelf=byId('shelf');
const links=Array.from(shelf.querySelectorAll('nav a')).filter(a=>a.hash);
shelf.querySelector('nav').onclick=()=>{shelf.open=false;};
document.addEventListener('pointerdown',e=>{if(!shelf.contains(e.target))shelf.open=false;});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && shelf.open){shelf.open=false;shelf.querySelector('summary').focus();}
});
function selectPage() {
  const id=location.hash.slice(1).split('/')[0];
  const name=(id==='duet'||Object.hasOwn(pieces,id))?id:'melody';
  const next=pieces[name]||null;
  if (session && next!==piece) stop();
  piece=next;
  byId('error').hidden=true;
  document.querySelector('.world').hidden=!!piece?.prepare;
  byId('concertState').hidden=!piece?.prepare;
  if(piece?.prepare) Concert.status('Composer');
  duet=name==='duet';
  for(const section of document.querySelectorAll('main section')) {
    section.hidden=byId(section.id+'Help').hidden=section.id!==name;
  }
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash==='#'+name) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  const index=links.findIndex(a=>a.hash==='#'+name);
  byId('position').textContent=(index+1)+' / '+links.length;
  for (const [id,delta] of [['prevStudy',-1],['nextStudy',1]]) {
    const a=links[(index+delta+links.length)%links.length];
    byId(id).href=a.hash;
    byId(id).title=a.textContent;
  }
  document.title=byId(name).querySelector('h1').textContent+' · Doorbells';
  if (piece) piece.refresh();
  else if (duet) updatePair();
  else update();
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',selectPage);

function eventsAt(step,w) {
  if (piece) return piece.score(step,w);
  if (duet) return Studies.duet(step,w,pair.mode,pair.rows[step],pair.only);
  return Studies.melody(step,w,state.shift,observation());
}

function schedule(s) {
  if (s.ctx.state!=='running') return;
  const now=s.ctx.currentTime,w=worlds[world.value],unit=Studies.tick(w);
  if (s.next<now) {
    const skipped=Math.ceil((now-s.next)/unit);
    s.step+=skipped;
    s.next+=skipped*unit;
  }
  while (s.next<now+.105) {
    const pos=s.step%(piece?.length || Recovery.beats);
    // Editing an inaudible bit must not reset a sounding chord or echo.
    const source=piece ? piece.source() : duet ? pair.mode+pair.only : 'phase'+state.shift;
    Studies.play(s.band,w,s.next,eventsAt(pos,w),source!==s.source);
    s.source=source;
    s.cues.push({at:s.next,pos,unit,shift:state.shift});
    s.next+=unit;
    s.step++;
  }
}

function show(s) {
  if (s!==session) return;
  const now=s.ctx.getOutputTimestamp?.().contextTime || s.ctx.currentTime-(s.ctx.outputLatency||0);
  while (s.cues.length && s.cues[0].at<=now) s.current=s.cues.shift();
  if (s.current) {
    const {pos,at,unit,shift}=s.current;
    if (piece) piece.frame(pos,motion.matches);
    else if (!motion.matches) {
      const progress=(pos+clamp((now-at)/unit))/Recovery.beats;
      document.querySelector(duet?'#duet .needle':'#melody .needle').style.left=100*progress+'%';
    }
    if (!piece && !duet) for (const [i,cell] of [...byId('heard').children].entries()) {
      const age=pos-i*28-13-shift;
      cell.classList.toggle('sounding',age>=0 && age<5 && shift===state.shift && cell.textContent!=='?');
    }
  }
  s.frame=requestAnimationFrame(()=>show(s));
}

function button(playing) {
  document.body.classList.toggle('playing',playing);
  play.setAttribute('aria-pressed',String(playing));
  play.setAttribute('aria-label',playing?'Stop':'Play');
  play.querySelector('span').textContent=playing?'Stop':'Play';
  play.querySelector('path').setAttribute('d',playing?'M5 5H19V19H5Z':'M6 4L20 12 6 20Z');
}
function stop() {
  const s=session;
  if (!s) return;
  session=null;
  play.removeAttribute('aria-busy');
  if (s && !s.band) Ambient.status('Sound loads on Play');
  button(false);
  clearInterval(s.timer);
  cancelAnimationFrame(s.frame);
  Ambient.release(s);
  piece?.frame(-1);
  if(piece?.prepare) Concert.status('Composer');
  for (const el of document.querySelectorAll('.sounding')) el.classList.remove('sounding');
}
function playbackError(s,error) {
  if(s && s!==session)return;
  stop();
  byId('error').textContent=piece?.prepare
    ? 'Composer unavailable. Check your connection and press Play to retry.'
    : 'Sound couldn’t start. Press Play to retry.';
  byId('error').hidden=false;
  console.error(error);
}
async function start() {
  let s;
  byId('error').hidden=true;
  try {
    const ctx=Ambient.context();
    session=s={ctx,step:0,cues:[]};
    button(true);
    play.setAttribute('aria-busy','true');
    await ctx.resume();
    if (s!==session) return;
    const scene=piece;
    if(scene?.prepare)Concert.status('Loading…');
    const [synth,score]=await Promise.all([
      Ambient.prepare(ctx,()=>session===s,!!scene?.prepare),
      scene?.prepare?Concert.load(scene):null
    ]);
    if (session!==s) return;
    s.band=new Ensemble(ctx,level(),synth);
    play.removeAttribute('aria-busy');
    if(scene?.prepare){
      scene.accept(score);
      Ambient.status('Live · ambient-synth composer');
      Concert.run(s,scene);
      return;
    }
    s.next=ctx.currentTime+Math.max(.065,(ctx.baseLatency||0)+.04);
    schedule(s);
    s.timer=setInterval(()=>schedule(s),28);
    show(s);
  } catch (error) {
    playbackError(s,error);
  }
}

play.onclick=()=>session?stop():start();
volume.oninput=()=>session?.band?.level(level());
function restartPiece() {
  if (session) {stop();start();}
}
byId('rewind').onclick=()=>{
  if(piece?.prepare)Concert.seek(piece,0);
  else restartPiece();
};
byId('reset').onclick=()=>{
  stop();world.value='home';
  if (piece) piece.reset();
  else if (duet) {
    Object.assign(pair,{left:45,right:18,mode:'radius',only:false});
    updatePair();
  } else {
    state.word=45;state.shift=2;update();
  }
};
byId('help').onclick=()=>about.showModal();
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if (document.hidden) stop();});
document.addEventListener('keydown',e=>{
  if (e.metaKey||e.ctrlKey||e.altKey||about.open) return;
  if (!e.repeat && !e.target.closest('select,input') && piece?.key?.(e.key)) {
    e.preventDefault();return;
  }
  if (e.key===' ' && !e.repeat && !about.open && !e.target.closest('button,select,a,input,summary')) {
    e.preventDefault();play.click();
  }
});
button(false);
selectPage();
