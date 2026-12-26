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
      const src=ctx.createBufferSource();
      src.buffer=await render(notes,{duration:ctx.length/ctx.sampleRate,sampleRate:ctx.sampleRate});
      src.connect(source.output);
      src.start(0);
    }
    return ctx.startRendering();
  };
  return band;
}
