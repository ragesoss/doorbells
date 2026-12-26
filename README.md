# Doorbells

[**Play Doorbells**](https://ragesoss.github.io/doorbells/) · [Original Doors](https://protonk.github.io/doors/) · [Credits](CREDITS.md)

Draw a wave and hear it ring. Press **Play** to start the music. Tap the bands or draw a line across them to play a phrase. Flick along the strip to turn it. **Hold** keeps the current shape repeating while you draw. Choose **Colours** for the whole band, **Travellers** to follow three moving musicians, or Bell, Kalimba or Vibes for the original single melody voice. Stop fades everything out. Leaving the tab stops the music too.

In Colours, violet plays bass, blue sounds a chord, aqua picks an arpeggio, gold rings a bell, orange beats a drum and pink plays the lead. Tap a block to play its part. Tapping a gap finds the nearest block. The clock takes turns reading different depths of the coloured stack under the turquoise line. A white ring marks the block it found.

Gold is the curve you draw. Turquoise measures how much of the walk fills each slice. Try making a small change to the gold line. The pad brightens but the bell pattern can stay exactly the same. Push further until the rooms change and listen again.

## Follow the travellers

Switch Voice to **Travellers**. The violet bass takes three rooms at a time. The orange percussion takes thirteen. The pink lead goes the other way, eight rooms at a time. Their rhythm and notes respond to what they cross. When pink gets close to another player, listen for a high bell.

They turn around at the ends of the walk. Hold keeps the drawing still while the three keep travelling, so you can hear new phrases on each pass. A tap or stroke still plays the block colours. Reshape the walk while they play and they keep their place wherever their rooms survive.

## One drawing, eight worlds

Press **Hold** and switch **World** while the music plays. The clock keeps its place in the eight bars as the tempo changes. The walk supplies 128 readings, one per sixteenth note. Turquoise chooses which notes ring and how high. The world gives them a scale, their backing parts and their room sound.

| World | Tuning | BPM | Listen for |
| --- | --- | ---: | --- |
| Original | D major pentatonic, just intonation | 80 | Warm swells under the bells |
| Temple | G Hirajoshi | 54 | Breath, a drone in fifths and the little double heartbeat |
| Rain | A Dorian | 72 | Soft piano and drawbar organ in the rain |
| Glass | F♯ whole tone | 84 | FM chords, kalimba and little glints in a long echo |
| Night drive | F Phrygian | 96 | A climbing and falling arpeggio over vinyl crackle |
| Dub | A Dorian | 76 | Organ on the upbeats, deep sub and dark repeats |
| Deep house | F Dorian | 118 | Four kicks to the bar, clipped chords and Moog bass |
| String band | G major | 108 | Upright bass, guitar strums, banjo and fiddle |

To hear the first release, choose **Original** and **Bell**. The sound follows the walk even when you spin the view. When you let go your stroke stays for a full circuit before it drifts back into the wave.

With the drawing focused, arrow keys along the strip turn it, the other two shape it, and Space toggles Hold. Reduced motion keeps the field still between gestures.

## Run locally

Open [docs/index.html](docs/index.html) in a browser with its neighbouring files. The page works offline. No account, server, microphone or audio device configuration is needed.

The browser schedules individual Csound samples with Web Audio. The voices are in [tools/voices.orc](tools/voices.orc). To regenerate the included bank with Csound 6, Python 3, NumPy and SciPy, run `python3 tools/render.py`. The renderer writes files only.

Run `node tests/score.cjs` for the connection between geometry and sound. With Playwright, Chromium and WebKit installed, run `node tests/browser.cjs` for muted page checks and offline renders of all eight worlds.
