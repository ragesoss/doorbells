// Replay the same generated events offline, including Doorbells' effects.
// Each offline pass uses one world. Online tests drive the synth's real
// render() worker. File tests exercise the local sample bank.
function testBand(ctx,level) {
  const local=location.protocol==='file:';
  const notes=[];
  const source=local ? null : {
    output:ctx.createGain(),
    note(batch){for(const n of batch) notes.push(n);},
    stop(){throw Error('Unexpected reset within a single offline pass');}
  };
  const band=new Ensemble(ctx,level,source);
  band.render=async()=>{
    if (!local && notes.length) {
      const {render}=await import(Ambient.url);
      // Render bounded groups of intact notes. Put each group back on
      // the same sample grid before the common filter, room and limiter.
      const rate=ctx.sampleRate;
      for (let i=0;i<notes.length;i+=128) {
        const group=notes.slice(i,i+128);
        const start=Math.min(...group.map(n=>Math.round(n.start*rate)))/rate;
        const end=Math.max(...group.map(n=>n.start+n.duration));
        const src=ctx.createBufferSource();
        const shifted=group.map(n=>({...n,start:Math.max(0,n.start-start)}));
        src.buffer=await render(shifted,{duration:end-start+.01,sampleRate:rate});
        src.connect(source.output);
        src.start(start);
      }
    }
    return ctx.startRendering();
  };
  return band;
}
