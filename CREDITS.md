# Credits

Doorbells is a reply to **[Doors](https://github.com/Protonk/doors)** by Adam Hyland (Protonk).

The walk construction, data, projection, colours, animation and gestures are adapted with permission from [Unrolled at 70992590f3](https://github.com/Protonk/doors/blob/70992590f30dfb5a2ee08f47997c1359ee1dc2cc/docs/index.html). See [how the instrument works](https://github.com/Protonk/doors/blob/70992590f30dfb5a2ee08f47997c1359ee1dc2cc/docs/INSTRUMENTS.md#unrolled). This version splits the original page into scripts and adds an audio clock, a longer memory for strokes, a playhead, light responses and musical controls.

The Csound instruments come from Sage Ross’s ambient synth. The [orchestra extracts](tools/voices.orc) come from revision 7ae76f6548, with the original signal path, a fixed seed and an offline channel setup. The [bank recipe](tools/render.py) lists each instrument by name and number. Doorbells uses individual synthesised notes, drum hits and short rain and vinyl textures. It chooses their timing, tuning, placement and dynamics in the browser.

Temple, Rain, Glass, Night drive, Dub, Deep house and String band draw on the synth’s presets and sound combinations. The eight-bar scores in [worlds.js](docs/worlds.js) and the [backing parts](docs/parts.js) were made for this walk.
