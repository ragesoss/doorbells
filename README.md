# Doorbells

[**Play Doorbells**](https://ragesoss.github.io/doorbells/) · [Original Doors](https://protonk.github.io/doors/) · [Credits](CREDITS.md)

Draw a wave and hear it ring. Press **Play** to start the music. Tap the bands or draw a line across them to play a phrase. Flick along the strip to turn it. **Hold** keeps the current shape repeating while you draw. Switch between Bell, Kalimba and Vibes. Stop fades everything out. Leaving the tab stops the music too.

Gold is the curve you draw. Turquoise measures how much of the walk fills each slice. Try making a small change to the gold line. The pad brightens but the bell pattern can stay exactly the same. Push further until the rooms change and listen again.

A circuit takes eight bars at 80 beats a minute. The walk supplies 128 readings, one per sixteenth note. Turquoise chooses which notes ring and how high, over a D major pentatonic scale in just intonation. The sound follows the walk even when you spin the view. When you let go your stroke stays for a full circuit before it drifts back into the wave.

With the drawing focused, arrow keys along the strip turn it, the other two shape it, and Space toggles Hold. Reduced motion keeps the field still between gestures.

## Run locally

Open [docs/index.html](docs/index.html) in a browser with its neighbouring files. The page works offline. No account, server, microphone or audio device configuration is needed.

The browser schedules individual Csound samples with Web Audio. The five voices are in [tools/voices.orc](tools/voices.orc). To regenerate the included bank with Csound 6, Python 3, NumPy and SciPy, run `python3 tools/render.py`. The renderer writes files only.

Run `node tests/score.cjs` for the connection between geometry and sound. With Playwright, Chromium and WebKit installed, run `node tests/browser.cjs` for muted page checks and an offline render.
