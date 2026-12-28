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

## [The disappearing melody](https://ragesoss.github.io/doorbells/listen.html)

Press Play. Switch phase from 2 to 1. Change any of the six message bits and listen, then switch back to 2. In phase 4 only the last note can come through.

Each bit changes two rooms in a 294-room walk. After each visit a verifier checks the enclosing disk. A retry sets a flag. Every 14 visits the listener reads and clears it. Moving phase shifts the readings. A fixed retry in the same window masks a variable one. Doorbells computes which of all 64 walks would give exactly the same report, including the last reading. It plays a melody note only for a bit common to all those walks.

The loop uses visits 29–196, six phrases of two bars each. A room lasts one sixteenth at twice the world's tempo. The notes come from a fixed six-note contour in that world's scale, up an octave for a 1. The gold dots show the individual retries and the blue windows highlight the six readings that may distinguish the walks. The soft clicks report all twelve reads in the loop. Phase 2 and 3 identify the message, 4 leaves 32 possibilities and the other phases leave 64. The musical score receives only the report and what can be inferred from it.

Run `node tests/recovery.cjs` for every walk, both disk histories and all 896 observations. Run `node tests/studies.cjs` to check the score and `node tests/listen.cjs` for muted Chromium and WebKit controls and offline renders.

## [Indistinguishable duet](https://ragesoss.github.io/doorbells/listen.html#duet)

Start with headphones and the two opposite messages. Radius and Center give two voices in unison. Turn on **Difference** to hear silence, then try Turns, Rooms and Retries without stopping. Switch individual bits to bring the walks together. The same 168 visits contain every disagreement between the two walks.

| Observer | Pitch or event | Differences per changed bit |
| --- | --- | ---: |
| Radius | The growing radius moves both pitches up the scale | 0 |
| Center | The horizontal and vertical center coordinates move both voices | 0 |
| Turns | Left low, right high | 4 |
| Rooms | Height plus column modulo three | 2 |
| Retries | A bell on each side where the verifier tried again | 1 |

Difference compares each original measurement before mapping it to pitch. It also drops the common accompaniment. No subtraction of waveforms is involved. The two walks keep the same scale, clock and voice, panned left and right. Switching observers keeps the clock moving.

The score tests compare all 4,096 ordered pairs under all five observers. Browser tests also check the rendered channels for unison and the isolated differences for silence or stereo separation. The scores in [study-score.js](docs/study-score.js) send their notes through the same instrument as free play.

## [Out & back](https://ragesoss.github.io/doorbells/listen.html#roundtrip)

A pair of walkers follow the same 61 rooms in opposite directions. A pluck marks a change to the smallest circle enclosing the rooms visited so far. Its pitch rises with the radius. A bell marks the last change on each side. Kite gives you two bells 16 visits apart. In Eclipse both walkers ring at visit 45.

All twelve paths have 24 circle changes each way. Their 24 rhythms are all different. Try the other rule, which sounds only when taking the other turn would revisit a square. Each direction has 12 of these compulsory turns. The pitch then follows the room height. A quiet common pulse marks every eight visits, with three spaces at the end to make a 64-step loop.

Run `node tests/pieces.cjs` for the scores and `node tests/play-pieces.cjs` for muted browser and audio checks.

## [Find the exit by ear](https://ragesoss.github.io/doorbells/listen.html#ear)

Listen to the call. Low means turn left, high means turn right. Copy it at your own pace with the onscreen turns or the L and R keys. Replay your answer with **My walk**, undo with Backspace or tap a step to redo from there. Hint tells you the first turn you still need to solve.

The caller chooses among all legal words of 4, 7 or 10 turns (10, 42 and 178 possibilities respectively). It excludes any return to a visited square, including the entrance, and checks the final move to the exit. The pitch and stereo position of a turn depend only on left or right. The map shows your own walk. The beat markers give timing only.

## [The 72-bit encore](https://ragesoss.github.io/doorbells/listen.html#precision)

Play a loop at 71, 72 and 73 bits with **Nearest even**. Two runs of kalimba notes turn up at 72 and vanish again at 73. Try **Extras only** to isolate them. Change the rounding rule and see where they disappear for good.

The two nearest blocks in the seven-high construction have depth 52/11833. The exact target falls short by 2⁻⁸⁰. [The calculation](docs/rounding.js) uses integer fractions and rounds the target and each of the 230 depths separately to the selected number of significant binary digits. A rounded depth at or below the rounded target makes its block tall. The gap is shown in units of the spacing at the target.

Nearest-even rounding gives the exact 1,992-room walk at 71 bits. With 72 bits the rounded values coincide and both blocks grow, giving 2,024 rooms. From 73 on, the walk matches again. Rounding both operands down or both up gives a permanent match starting at 72.

The loop takes 64 consecutive visits from the longer walk. Their heights shape the notes. The shorter walk skips two stretches of 16 rooms. Leaving those slots empty keeps the other 32 notes aligned for comparison. The full room counts come from rebuilding the entire walk at each setting.

## [Mend the walk](https://ragesoss.github.io/doorbells/listen.html#mend)

Reach the bell on your last step. Tap a letter to flip one turn and redirect everything after it. The tune follows the height and turns of your path until it hits a visited square. A knock marks the collision. Reach the exit to hear three chimes.

Each of the 36 puzzles has one shortest repair. The first twelve take [one flip](https://ragesoss.github.io/doorbells/listen.html#mend/1), the next twelve take [two](https://ragesoss.github.io/doorbells/listen.html#mend/13), and the last twelve take [three](https://ragesoss.github.io/doorbells/listen.html#mend/25). Share a puzzle by copying the address. It opens with the original turns. Run `node tests/mend.cjs` to check the shortest solutions and hints against all legal walks.

## [The gap organ](https://ragesoss.github.io/doorbells/listen.html#organ)

Solo **Gaps** and compare Long gaps with No gaps. They occupy the same 35.01% of their disks. One needs three square units to fill all the space out to the last room on each ray. The other needs none. The selector includes all 72 legal eleven-room walks with squared diameter 40, counting different exits and reflections, plus two with squared diameter 41.

A rotating ray reads from the bottom to the top of the strip. It intersects each square before the browser samples 16 equally spaced values of squared radius. The 64 directions make a loop of rolled chords. Drag anywhere on the strip to sustain one direction. Room plucks rise in pitch with distance from the center. A gap before the first hit plays bells on the left. A gap between hits plays kalimba on the right.

The two examples with squared diameter 41 each need half a room of fill. One has only internal gaps. The other has only initial gaps. The displayed counts describe the sampled grid, so the two totals can differ. Run `node tests/strip.cjs` to check the rays, areas and musical parts.

## [A choir of paths](https://ragesoss.github.io/doorbells/listen.html#choir)

All 452 legal twelve-turn walks start in unison. Each beat projects the remaining walkers onto a scale by height. Each height has a voice on the left, in the center or on the right wherever walkers are present. The average horizontal coordinate of each group sets its pan. Note level scales with the square root of the group’s share of walkers. The final beat rings a bell for each occupied group.

Tap a gold ring to select one exit. Try the top middle exit, where twenty walks arrive in unison, then a corner, where only one arrives. Choose turns to make the choir share a longer opening. **One walk** samples a completion uniformly from the remaining words. **Start over** brings them all back. Run `node tests/choir.cjs` to check counts and scores.

## [Bells in orbit](https://ragesoss.github.io/doorbells/listen.html#orbit)

Choose two loop lengths. Each walk plays on the turns where the unused door would revisit a square. A shared forced beat adds a bell. Slide the pink loop forward to see if you can silence the bell. Try 10 × 15, then 7 × 11.

If the lengths have greatest common divisor g, the counts repeat every g shifts. Within one joint cycle, two forced turns meet once if their shifted positions agree modulo g and never otherwise. The display counts pairs this way. The score advances the two clocks separately. Run `node tests/orbit.cjs` to compare the two methods for every shift.

## [Folded echoes](https://ragesoss.github.io/doorbells/listen.html#fold)

Draw across the pitch columns. The walk plays one note at each gold bridge on its way out, then replies in reverse order. Edit a note after you hear it. The gold dot remembers the original scale degree until its second visit. Copy the page address to share your drawing and the backing switch.

Each bridge is a contact across the middle of the walk where the earlier room blocks the later room’s unused door. At eight notes there are 60 rooms. The bridge delays range from 59 down to 3 steps, decreasing by 8. Other forced turns supply percussion in the optional backing. Run `node tests/fold.cjs` to check the contacts and the response to edits at every length.

## [One more bell?](https://ragesoss.github.io/doorbells/listen.html#last)

A bell marks each increase of the smallest enclosing disk. The walk pauses with one, two or three rooms left. Decide whether none, some or all of the legal endings will ring another bell. After choosing, switch between endings to see and hear why.

These 18 puzzles are about what you can know before the last room. The dashed squares show every possible remaining room across legal completions. Each walk has to leave room 16 through a free door. The exit itself is excluded from the disk, so alternate exits from an identical path count once. The score hides the unfinished part until you answer. Run `node tests/last.cjs` to verify each puzzle against the full census.

## [The crooked clock](https://ragesoss.github.io/doorbells/listen.html#clock)

One tune bar advances one room of LLRLRRLL. Each phrase samples its starting room. An ordinary choice sets fidelity to 0.94 and density to 0.5. A forced turn sets them to 0.24 and 0.68. The player uses the actual phrase lengths, pass indices and durations returned by the Mode Collapse synth.

Solventless Hop runs 18 bars. Starting in room 1 gives a close pass and a loose one, alternating until the walker comes home in four passes. Compare Mode Collapse or restart the walk with each pass. Tap any tile to jump to its phrase.

## [The invisible fiddler](https://ragesoss.github.io/doorbells/listen.html#fiddler)

In *Mode Collapse*, two fiddlers share the same band and the same Evolve trajectory. A message from the six-bit recovery study selects closer or looser playing in each of the six middle phrases. The first and last phrases are fixed. Changing a bit jumps to its phrase.

Eight samples of the common enclosing radius set the targets for Evolve. The two settings outside its map are melody fidelity and density. At every step Doorbells checks that all other state agrees before reusing the two possible performances for all 64 messages. Difference removes the accompaniment and pairs matching melody events one for one, comparing sound parameters before panning. Try matching both messages, then changing just one bit.

## [The band that couldn’t go home](https://ragesoss.github.io/doorbells/listen.html#homeward)

Each of the Doors Dozen paths becomes a trail of 61 targets on the Mode Collapse synth’s energy and brightness map. The first target is the position of *Solventless Hop*. Each step moves the target 0.034 along one axis. Evolve changes up to two settings per step. The tune, key, tempo and lead instrument stay fixed. The band turns around and aims for the same targets in reverse order, using the same seed for each edge in both directions.

Slide to a room to hear the saved outward state (Undo) and the newly evolved return state (Retrace) alternate. Each plays the same four bars at full fidelity with the same phrase seed. The display compares Euclidean distance on the map and the number of changed settings among the 13 free to evolve. Tap the count to compare the settings. Try the turnaround, where the states coincide. With pull zero the target has no influence, so changing paths with the same dice gives the same performances. Changing the composer version may change the results.

## [The banjo alibi](https://ragesoss.github.io/doorbells/listen.html#alibi)

Which of two maps matches the break in *Cognitive Surrender*? The dobro plays to the left when the walker has a choice. The banjo takes the lead to the right when the opposite door leads to an earlier room or the entrance. Both players use the written line, with upright bass and guitar in the middle. The handoff depends on the bar in which a note begins. A string can still ring across the change.

Of 452 legal twelve-turn walks, 655 distinct unordered pairs share an exit and the same positive number of forced turns. In 31 pairs even the timing matches. All 655 cases have individual links. After a guess, Hear A and Hear B start at the first disagreement, or the beginning if there is none.

## [The waltz remembers](https://ragesoss.github.io/doorbells/listen.html#waltz)

*Perplexity Waltz* has fourteen four-bar phrases. The walks LRLRRLLRLLRLLR and LRRLLRLRLLRLLR differ only in rooms 4 and 5. Each room sets an Evolve target, with x controlling energy and y controlling brightness. The bands start at the same preset and use the same dice at every step. Only the two targets differ. The harmonica keeps the written line.

Each column compares rooms, reported map positions, eight adjustable settings and all note events paired by their sound parameters. Tap to jump to that phrase. Difference removes matched notes before panning. With the release build, seed 7 reaches a shared map position with audible differences, 21 gives different positions with identical notes, 193 converges to the same state and 1 finishes apart. The controls open each example at a revealing phrase. Try [Silent gap](https://ragesoss.github.io/doorbells/listen.html#waltz/silent), [Reunion](https://ragesoss.github.io/doorbells/listen.html#waltz/reunion) or [Still apart](https://ragesoss.github.io/doorbells/listen.html#waltz/apart). Later versions of the composer may give different outcomes.

## [The last door](https://ragesoss.github.io/doorbells/listen.html#lock)

Three mechanical puzzles pass a tune among a band of soloists. Each ring is a legal Doors walk. The forced turns put jewels on the ring, and a jewel gives that instrument the lead for a beat. In [Solventless Hop](https://ragesoss.github.io/doorbells/listen.html#lock/hop), [Mode Collapse](https://ragesoss.github.io/doorbells/listen.html#lock/mode) and [Cognitive Surrender](https://ragesoss.github.io/doorbells/listen.html#lock/surrender) the rings together carry 8, 12 and 16 jewels respectively. Each has to land on a separate beat.

The solver searches for exact covers by cyclic shifts. It fixes one ring and rejects any partial placement that puts two jewels together. Each puzzle has one cover up to common rotation. Nudge checks all equivalent orientations and minimizes the total number of single steps, in either direction. Wind up walks to the solution. Once the rings mesh, every common turn yields another complete arrangement. Hold fixes the current arrangement while the music continues.

The composer supplies each instrument’s version of the written melody at full fidelity, including its own choice of octave and technique. A note belongs to the beat where it starts. A soft click keeps time and kalimba marks claimed rests while the lock is closed. When it opens, bells play the current chord and the full backing comes in. Live changes take effect on the next beat that has not yet been scheduled.

## Sound

Press Play to load the [Mode Collapse synth](https://ragesoss.github.io/mode-collapse/) from its [single-note interface](https://github.com/ragesoss/mode-collapse#single-notes-from-your-own-page). The help panel shows which sound source is playing. Doorbells supplies the clock, frequency, duration, level and pan. The [voice map](docs/ambient.js) uses 29 synthesised voices, including model versions of the upright bass, fiddle, banjo and acoustic guitar. No recordings are downloaded. Stop cancels queued notes and suspends the synth for the next Play.

The synth supplies dry voices. Doorbells schedules quieter repeats on the parts that send to echo, adds room reflections and controls the mix. In free play the gold line shapes chord brightness and gently adjusts the high frequencies of the mix. The two sides of the duet use matching seeds and share the same room.

## Run locally

Open [docs/index.html](docs/index.html) in a browser with its neighbouring files. Free play and the first eleven studies work offline. The composer studies need the online site or a local server with internet access. No account, server, microphone or audio device configuration is needed.

When opened as local files, when the browser lacks AudioWorklet or if the synth fails to load, free play and the first eleven studies use the original Web Audio sample bank. Its notes have their own recorded tails, so the sound differs a little. The offline voices are in [tools/voices.orc](tools/voices.orc). To regenerate the included bank with Csound 6, Python 3, NumPy and SciPy, run `python3 tools/render.py`. The renderer writes files only.

Run `node tests/score.cjs` for the connection between geometry and sound. With Playwright, Chromium and WebKit installed, run `node tests/browser.cjs` for muted page checks and offline renders of all eight worlds.


For the live synth, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and open [the local site](http://127.0.0.1:8000/). The following checks need network access to the public note interface.

```sh
node tests/ambient.cjs http://127.0.0.1:8000/
node tests/browser.cjs http://127.0.0.1:8000/
node tests/listen.cjs http://127.0.0.1:8000/listen.html
node tests/play-pieces.cjs http://127.0.0.1:8000/listen.html
```

The first check exercises all 29 voices, cancellation, fallback and live output before a silent sink. The other checks send each complete score to the synth’s offline worker in one call, then mix the result through Doorbells’ effects. This includes the 855-note Dub and Travellers example. Live playback uses the synth’s `open()` and `note()` directly.

## Testing the composer studies

The composer studies import [compose-1.js](https://github.com/ragesoss/mode-collapse#composition-from-your-own-page) and notes-1.js on Play. They use synthesized instruments. The original studies keep their separate audio clock. Browser checks run with a silent output. To test against a local build of the synth, append its `_site` directory to each browser command.

```sh
node tests/composition.cjs
node tests/alibi.cjs
node tests/lock.cjs
node tests/trade.cjs http://127.0.0.1:8000/listen.html
node tests/compose.cjs http://127.0.0.1:8000/listen.html
```
