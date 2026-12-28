# Credits

Doorbells is a reply to **[Doors](https://github.com/Protonk/doors)** by Adam Hyland (Protonk).

The walk construction, data, projection, colours, animation and gestures are adapted with permission from [Unrolled at 70992590f3](https://github.com/Protonk/doors/blob/70992590f30dfb5a2ee08f47997c1359ee1dc2cc/docs/index.html). See [how the instrument works](https://github.com/Protonk/doors/blob/70992590f30dfb5a2ee08f47997c1359ee1dc2cc/docs/INSTRUMENTS.md#unrolled). This version splits the original page into scripts and adds an audio clock, a longer memory for strokes, a playhead, light responses and musical controls.

Doorbells plays Sage Ross’s [Mode Collapse synth](https://ragesoss.github.io/mode-collapse/) through its public [notes-1.js](https://ragesoss.github.io/mode-collapse/notes-1.js) interface. See the [synth’s source, credits and licences](https://github.com/ragesoss/mode-collapse#licences). Doorbells uses the synth’s modeled instruments and makes its own scores.

For offline use, the [orchestra extracts](tools/voices.orc) come from revision 7ae76f6548, with the original signal path, a fixed seed and an offline channel setup. The [bank recipe](tools/render.py) lists each instrument by name and number. Doorbells uses individual synthesised notes, drum hits and short rain and vinyl textures. It chooses their timing, tuning, placement and dynamics in the browser.

Temple, Rain, Glass, Night drive, Dub, Deep house and String band draw on the synth’s presets and sound combinations. The eight-bar scores in [worlds.js](docs/worlds.js) and the [backing parts](docs/parts.js) were made for this walk.

The listening studies adapt Adam Hyland’s [six-bit walk](https://github.com/Protonk/doors/blob/55c9d4484391b9009ccfe6acc7c9654aa38300b4/julia/src/Recovery.jl), [rim criterion](https://github.com/Protonk/doors/blob/55c9d4484391b9009ccfe6acc7c9654aa38300b4/docs/RECOVERY.md) and [periodic observation experiment](https://github.com/Protonk/doors/blob/55c9d4484391b9009ccfe6acc7c9654aa38300b4/docs/INSTRUMENTS.md#the-persistence-of-memory). Doorbells constructs the paths, calculates the disks, applies the rim criterion and enumerates all 64 messages in JavaScript. The melody, arrangements and screen are interpretations of those measurements. Visit [The Persistence of Memory](https://protonk.github.io/doors/figures/memory.html) for the original experiment.

Out & back uses Adam Hyland’s twelve [Doors Dozen words](https://github.com/Protonk/doors/blob/adc45c72050b4d7c3489455b19764b9b4ac70f46/julia/dozen.jl) and [reversal experiment](https://github.com/Protonk/doors/blob/adc45c72050b4d7c3489455b19764b9b4ac70f46/docs/REVERSAL.md). Doorbells computes the disk changes and compulsory turns directly from the words, then scores both histories in stereo. See [the original player](https://protonk.github.io/doors/figures/dozen.html).

Find the exit by ear is an original listening puzzle using the [Doors movement rules](https://github.com/Protonk/doors#doors). It enumerates the short walks in the browser.

The 72-bit encore uses the threshold and precision experiment in Adam Hyland’s [Arithmetic Microscope](https://protonk.github.io/doors/figures/microscope.html#target=threshold&b=7&p=71&zoom=1&lock=height). See [A small theorem about more precision](https://github.com/Protonk/doors/blob/adc45c72050b4d7c3489455b19764b9b4ac70f46/docs/INSTRUMENTS.md#a-small-theorem-about-more-precision). Doorbells implements the rounding with JavaScript integers and aligns the two walks by room to make a stereo score.

Mend the walk uses the same [Doors rules](https://github.com/Protonk/doors#doors). The 36 puzzles, score and illustrations are original to Doorbells.

The gap organ draws on Adam Hyland’s [strip coordinates and four eleven-room examples](https://github.com/Protonk/doors/blob/adc45c72050b4d7c3489455b19764b9b4ac70f46/docs/STRIP.md). Doorbells enumerates the remaining walks and computes its own intersections, samples and music.

A choir of paths enumerates twelve-turn walks under Adam Hyland’s [Doors rules](https://github.com/Protonk/doors#doors). The conditional ensemble, projection onto pitches and interactive score are original to Doorbells.

Bells in orbit uses the definition of compulsory turns in Adam Hyland’s [reversal study](https://github.com/Protonk/doors/blob/adc45c72050b4d7c3489455b19764b9b4ac70f46/docs/REVERSAL.md#what-pays-for-a-compulsory-turn). Doorbells pairs short legal walks and plays their simultaneous forced beats.

Folded echoes adapts the two-band construction and contact pairing in Adam Hyland’s [Timing can still accumulate](https://github.com/Protonk/doors/blob/adc45c72050b4d7c3489455b19764b9b4ac70f46/docs/REVERSAL.md#timing-can-still-accumulate). The pitch editor, arrangement and delayed replies are by Doorbells.

One more bell? draws on Adam Hyland’s [Being right, staying right, knowing](https://github.com/Protonk/doors/blob/adc45c72050b4d7c3489455b19764b9b4ac70f46/docs/REVERSAL.md#being-right-staying-right-knowing). Doorbells selects partial walks, enumerates their legal endings and asks when the disk must, might or cannot grow again.

The crooked clock uses **Solventless Hop** and **Mode Collapse**, composed by Sage Ross and licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [Mode Collapse synth](https://github.com/ragesoss/mode-collapse#composition-from-your-own-page) varies the lead and supplies the band. Doorbells chooses the variation from the forced turns of an eight-room Doors walk.

The invisible fiddler adapts the six-bit Doors walk credited above and plays two variations of **Mode Collapse**, composed by Sage Ross and licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Both performances use the Mode Collapse synth’s Evolve and phrase functions.

The band that couldn’t go home uses Adam Hyland’s Doors Dozen walks and **Solventless Hop**, composed by Sage Ross and licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The arrangements follow the outward and return paths using the Mode Collapse synth’s Evolve.

The banjo alibi pairs walks under [Adam Hyland’s Doors rules](https://github.com/Protonk/doors) and trades the lead of **Cognitive Surrender** between modeled dobro and banjo. Composed by Sage Ross, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The instrument parts come from the [Mode Collapse synth](https://github.com/ragesoss/mode-collapse).

The waltz remembers uses two walks under [Adam Hyland’s Doors rules](https://github.com/Protonk/doors). The two evolving arrangements of **Perplexity Waltz**, composed by Sage Ross and licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), use the [Mode Collapse synth](https://github.com/ragesoss/mode-collapse#composition-from-your-own-page).

The last door uses the forced turns of legal walks under [Adam Hyland’s Doors rules](https://github.com/Protonk/doors). The locks, cyclic covers and rotating orchestration are by Doorbells. **Solventless Hop**, **Mode Collapse** and **Cognitive Surrender** were composed by Sage Ross, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each player’s part comes from the [Mode Collapse synth](https://github.com/ragesoss/mode-collapse#composition-from-your-own-page).
