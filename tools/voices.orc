; Doorbells | Voices from the Mode Collapse synth (its ambient.orc).
; Isolated note renderer. The score sets control channels before the note.
; See CREDITS.md for the source revision.
sr = 48000
ksmps = 128
nchnls = 2
0dbfs = 1

seed 4973

giSine ftgen 0, 0, 16384, 10, 1
giOrgSoft ftgen 0, 0, 16384, 10, 1, 0.35, 0.1, 0.05
giOrgBright ftgen 0, 0, 16384, 10, 1, 0.6, 0.45, 0.3, 0.2, 0.15, 0.1, 0.08

gaDryL init 0
gaDryR init 0
gaWetL init 0
gaWetR init 0
gaEchoL init 0
gaEchoR init 0
gaDrumL init 0
gaDrumR init 0

chn_k "volume", 1
chn_k "fade", 1
chn_k "fade_s", 1
chn_k "gain_db", 1
chn_k "bright", 1
chn_k "motion", 1
chn_k "space", 1
chn_k "echo", 1
chn_k "echo_s", 1
chn_k "pad", 1
chn_k "bass", 1
chn_k "melody", 1
chn_k "texture", 1
chn_k "pulse", 1
chn_k "gen", 1
chn_k "drums", 1
chn_k "pump", 1
chn_k "drive", 1
chn_k "beat", 1

gkVol init 0
gkFade init 0
gkGain init 1
gkBright init 0
gkMotion init 0
gkSpace init 0
gkEcho init 0
gkEchoS init 0.5
gkPad init 0
gkBass init 0
gkMel init 0
gkTex init 0
gkPulse init 0
gkDrums init 0
gkPump init 0
gkDrive init 0
gkBeat init 0.75
gkDuck init 1
gkKick init 0

alwayson 1
alwayson 2
alwayson 98
alwayson 99

instr 1 ; the controls, glided
  gkVol lineto chnget:k("volume"), 3
  gkFade lineto chnget:k("fade"), chnget:k("fade_s")
  gkGain = ampdb(chnget:k("gain_db"))
  gkBright lineto chnget:k("bright"), 4
  gkMotion lineto chnget:k("motion"), 4
  gkSpace lineto chnget:k("space"), 4
  gkEcho lineto chnget:k("echo"), 4
  gkEchoS lineto chnget:k("echo_s"), 6
  gkPad lineto chnget:k("pad"), 3
  gkBass lineto chnget:k("bass"), 3
  gkMel lineto chnget:k("melody"), 3
  gkTex lineto chnget:k("texture"), 3
  gkPulse lineto chnget:k("pulse"), 3
  gkDrums lineto chnget:k("drums"), 2
  gkPump lineto chnget:k("pump"), 1
  gkDrive lineto chnget:k("drive"), 1
  gkBeat = max(chnget:k("beat"), 0.2)
endin

instr 2 ; sidechain: each kick ducks the rest, which recovers over a third of a beat
  kLast init 0
  kD init 0
  if gkKick != kLast then
    kD = gkPump * 0.8
    kLast = gkKick
  endif
  kD = kD * exp(-ksmps / (sr * gkBeat * 0.3))
  gkDuck = 1 - kD
endin

; A smooth rise, hold and fall over the note.
opcode Env, k, iii
  iAtt, iSus, iRel xin
  kE linseg 0, iAtt, 1, iSus, 1, iRel, 0
  xout kE * kE * (3 - 2 * kE)
endop

; 1 until the note's chord is replaced, then down to 0 over 2 s.
opcode Cut, k, i
  iGen xin
  kK init 1
  if chnget:k("gen") > iGen then
    kK = max:k(kK - 1 / (kr * 2), 0)
  endif
  xout kK
endop

; Into the mix: dry, reverb send, echo send.
opcode Send, 0, aakkk
  aL, aR, kDry, kWet, kEcho xin
  gaDryL += aL * kDry
  gaDryR += aR * kDry
  gaWetL += aL * kWet
  gaWetR += aR * kWet
  gaEchoL += aL * kEcho
  gaEchoR += aR * kEcho
endop

; The level a struck instrument plays at: the melody's (p6 0), the rhythm
; part's (1) or the chords' (2), so one instrument can serve each part.
opcode Lvl, k, i
  iWho xin
  if iWho == 1 then
    kL = gkPulse
  elseif iWho == 2 then
    kL = gkPad
  else
    kL = gkMel
  endif
  xout kL
endop

; Mono to a fixed place in the stereo field.
opcode Place, aa, ai
  aS, iPan xin
  xout aS * sqrt(1 - iPan), aS * sqrt(iPan)
endop

; ---- pad ----

instr 11 ; Warm: detuned saws, filtered
  kE Env p6, max(p3 - p6 - p7, 0.01), p7
  kE = kE * Cut(p8)
  if kE == 0 && timeinsts() > 1 then
    turnoff
  endif
  kRate = 0.05 + gkMotion * 0.4
  kDet = 0.002 + gkMotion * 0.004
  a1 vco2 1, p4 * (1 + jspline:k(0.003, kRate, kRate * 2))
  a2 vco2 1, p4 * (1 + kDet + jspline:k(0.003, kRate, kRate * 2))
  a3 vco2 1, p4 * (1 - kDet + jspline:k(0.003, kRate, kRate * 2)), 12
  aM = (a1 + a2 + a3 * 0.6) / 2.6
  kCut = p4 * (1.2 + 9 * gkBright * gkBright) * (1 + jspline:k(0.3, kRate * 0.5, kRate) * gkMotion)
  aF butterlp aM, limit(kCut, 150, 9000)
  aL, aR Place aF * kE * p5 * gkPad, random:i(0.15, 0.85)
  Send aL, aR, 1, 1, 0.2
endin

instr 21 ; Sub: a sine and a little octave
  kE Env p6, max(p3 - p6 - p7, 0.01), p7
  kE = kE * Cut(p8)
  if kE == 0 && timeinsts() > 1 then
    turnoff
  endif
  a1 oscili 1, p4, giSine
  a2 oscili 0.2 + 0.2 * gkBright, p4 * 2, giSine
  aS = (a1 + a2) * kE * p5 * gkBass
  Send aS * 0.7, aS * 0.7, 1, 0.2, 0
endin

instr 31 ; Bell: FM, inharmonic
  aEnv expseg 0.001, 0.006, 1, p3 - 0.006, 0.0005
  kIdx expseg 0.5 + 3 * i(gkBright), p3, 0.02
  aB foscili aEnv, p4, 1, 3.5, kIdx, giSine
  aP oscili aEnv * aEnv * 0.3, p4 * 2.76, giSine
  aL, aR Place (aB + aP) * p5 * Lvl(p6), random:i(0.1, 0.9)
  Send aL, aR, 0.5, 1, 1
endin

instr 33 ; Kalimba: a tine with a bright click
  a1 oscili expseg:a(0.001, 0.003, 1, p3 - 0.003, 0.0005), p4, giSine
  a2 oscili expseg:a(0.001, 0.002, 0.4, 0.15, 0.0005, p3 - 0.152, 0.0005), p4 * 5.4, giSine
  aL, aR Place (a1 + a2 * (0.3 + i(gkBright))) * p5 * Lvl(p6), random:i(0.1, 0.9)
  Send aL, aR, 0.6, 0.8, 1
endin

instr 71 ; Vibes: a struck bar (1st and 4th partials) with the motor's tremolo
  aE1 expseg 0.001, 0.003, 1, max(p3 - 0.003, 0.01), 0.001
  aE2 expseg 0.001, 0.003, 0.35, p3 * 0.3, 0.001, max(p3 * 0.7 - 0.003, 0.01), 0.001
  a1 oscili aE1, p4, giSine
  a2 oscili aE2, p4 * 4, giSine
  kTrem = 1 - 0.35 * (0.3 + 0.7 * gkMotion) * (0.5 + 0.5 * oscili:k(1, 5.5, giSine))
  aL, aR Place (a1 + a2 * (0.4 + 0.6 * i(gkBright))) * kTrem * p5 * Lvl(p6), random:i(0.3, 0.7)
  Send aL, aR, 0.8, 0.7, 0.6
endin

instr 51 ; Heartbeat: a soft low thump
  kF expseg p4 * 2, 0.12, p4, p3 - 0.12, p4
  aEnv expseg 0.001, 0.005, 1, p3 - 0.005, 0.001
  a1 oscili aEnv, kF, giSine
  aS = a1 * p5 * gkPulse
  Send aS * 0.7, aS * 0.7, 1, 0.3, 0.2
endin

instr 52 ; Arp: short plucks
  aP pluck 1, p4, p4, 0, 1
  aP butterlp aP, p4 * (2 + 8 * i(gkBright))
  aEnv linseg 1, p3 - 0.05, 1, 0.05, 0
  aL, aR Place aP * aEnv * p5 * gkPulse, random:i(0.25, 0.75)
  Send aL, aR, 0.8, 0.5, 1
endin

instr 12 ; Glass: soft FM
  kE Env p6, max(p3 - p6 - p7, 0.01), p7
  kE = kE * Cut(p8)
  if kE == 0 && timeinsts() > 1 then
    turnoff
  endif
  kRate = 0.05 + gkMotion * 0.4
  kIdx = 0.2 + 1.8 * gkBright * gkBright + jspline:k(0.4, kRate, kRate * 2) * gkMotion
  kIdx limit kIdx, 0.05, 3
  a1 foscili 1, p4, 1, 2, kIdx, giSine
  a2 foscili 1, p4 * 1.003, 1, 3, kIdx * 0.5, giSine
  aS = (a1 * 0.6 + a2 * 0.4) * (1 + 0.2 * gkMotion * oscili:k(1, 0.2 + gkMotion, giSine))
  aL, aR Place aS * kE * p5 * gkPad, random:i(0.15, 0.85)
  Send aL, aR, 1, 1, 0.2
endin

instr 14 ; Organ: drawbar tones, soft to bright, with a slow tremolo
  kE Env p6, max(p3 - p6 - p7, 0.01), p7
  kE = kE * Cut(p8)
  if kE == 0 && timeinsts() > 1 then
    turnoff
  endif
  kTrem = 1 + 0.15 * gkMotion * oscili:k(1, 0.7 + gkMotion * 4, giSine)
  a1 oscili 1, p4, giOrgSoft
  a2 oscili 1, p4 * 1.002, giOrgBright
  aO = (a1 * (1 - gkBright) + a2 * gkBright) * kTrem
  aL, aR Place aO * kE * p5 * gkPad, random:i(0.15, 0.85)
  Send aL, aR, 1, 1, 0.2
endin

instr 15 ; Air: breath tuned to the note, over a soft triangle
  kE Env p6, max(p3 - p6 - p7, 0.01), p7
  kE = kE * Cut(p8)
  if kE == 0 && timeinsts() > 1 then
    turnoff
  endif
  aN rand 1, random:i(0, 1)
  aB1 butterbp aN, p4, p4 * 0.015
  aB2 butterbp aN, p4 * 2, p4 * 0.03
  aT vco2 1, p4, 12
  aT butterlp aT, p4 * 2
  aS = (aB1 * 6 + aB2 * 3) * (0.4 + gkBright) + aT * 0.3
  aL, aR Place aS * kE * p5 * gkPad, random:i(0.15, 0.85)
  Send aL, aR, 1, 1, 0.2
endin

instr 16 ; Synth stab: a short, bright chord hit. p4 Hz, p5 level, p6 (unused), p7 decay s
  aEnv expseg 0.001, 0.004, 1, p7, 0.06, max(p3 - p7 - 0.004, 0.01), 0.001
  a1 vco2 1, p4 * 1.004
  a2 vco2 1, p4 * 0.996
  a3 vco2 0.6, p4, 10
  kCut expseg p4 * (3 + 12 * i(gkBright)), p7, p4 * 1.5, max(p3 - p7, 0.01), p4 * 1.2
  aF butterlp (a1 + a2 + a3) / 2.6, limit(kCut, 150, 14000)
  aL, aR Place aF * aEnv * p5 * gkPad, random:i(0.25, 0.75)
  Send aL, aR, 0.9, 0.45, 0.4
endin

instr 22 ; Soft: a filtered saw
  kE Env p6, max(p3 - p6 - p7, 0.01), p7
  kE = kE * Cut(p8)
  if kE == 0 && timeinsts() > 1 then
    turnoff
  endif
  a1 vco2 1, p4
  a1 butterlp a1, p4 * (2 + 4 * gkBright)
  aS = a1 * kE * p5 * gkBass
  Send aS * 0.7, aS * 0.7, 1, 0.2, 0
endin

instr 23 ; Fifths: root and fifth, slowly beating
  kE Env p6, max(p3 - p6 - p7, 0.01), p7
  kE = kE * Cut(p8)
  if kE == 0 && timeinsts() > 1 then
    turnoff
  endif
  a1 oscili 1, p4, giSine
  a2 oscili 0.6, p4 * 1.5, giSine
  a3 oscili 0.5, p4 + 0.3 + 0.5 * gkMotion, giSine
  aS = (a1 + a2 + a3) / 2 * kE * p5 * gkBass
  Send aS * 0.7, aS * 0.7, 1, 0.3, 0
endin

instr 27 ; Upright: a plucked double bass: a woody thump, a round tone, a quick decay
  kE Env p6, max(p3 - p6 - p7, 0.01), p7
  kE = kE * Cut(p8)
  if kE == 0 && timeinsts() > 1 then
    turnoff
  endif
  kD expseg 1, 0.9, 0.15, max(p3 - 0.9, 0.01), 0.08
  a1 oscili 1, p4, giSine
  a2 oscili expseg:a(0.4, 0.2, 0.05, max(p3 - 0.2, 0.01), 0.02), p4 * 2, giSine
  a3 oscili expseg:a(0.25, 0.08, 0.01, max(p3 - 0.08, 0.01), 0.005), p4 * 3.01, giSine
  aN rand 1, random:i(0, 1)
  aN butterbp aN, 180, 140
  aT = aN * expseg:a(1, 0.04, 0.001, max(p3 - 0.04, 0.01), 0.0001) * 0.8
  aS = (a1 + a2 + a3 + aT) * kD * kE * p5 * gkBass
  Send aS * 0.7, aS * 0.7, 1, 0.25, 0
endin

instr 30 ; Moog: a saw and a square an octave down through a resonant ladder filter
  kE Env p6, max(p3 - p6 - p7, 0.01), p7
  kE = kE * Cut(p8)
  if kE == 0 && timeinsts() > 1 then
    turnoff
  endif
  kD expseg 1, 0.6, 0.6, max(p3 - 0.6, 0.01), 0.5
  kFE expseg 1, 0.15 + 0.25 * (1 - p9), 0.12, max(p3 - 0.4, 0.01), 0.1
  a1 vco2 1, p4
  a2 vco2 0.7, p4 * 0.5, 10
  aF moogvcf2 (a1 + a2) * 0.6, limit(p4 * (2 + 5 * gkBright + 12 * kFE * (0.4 + p9)), 60, 8000), 0.35
  aS = aF * kD * kE * p5 * gkBass
  Send aS * 0.7, aS * 0.7, 1, 0.1, 0.05
endin

instr 35 ; Felt: a soft, muted piano-like tone
  a1 oscili expseg:a(0.001, 0.004, 1, p3 - 0.004, 0.0005), p4, giSine
  a2 oscili expseg:a(0.001, 0.004, 0.4, p3 * 0.5, 0.0005, p3 * 0.5 - 0.004, 0.0005), p4 * 2, giSine
  a3 oscili expseg:a(0.001, 0.004, 0.2, p3 * 0.25, 0.0005, p3 * 0.75 - 0.004, 0.0005), p4 * 3.01, giSine
  aH rand expseg:a(0.3, 0.02, 0.0005, p3 - 0.02, 0.0005), random:i(0, 1)
  aH butterlp aH, 1500
  aS butterlp a1 + a2 + a3 + aH, p4 * (2 + 8 * i(gkBright))
  aL, aR Place aS * p5 * Lvl(p6), random:i(0.2, 0.8)
  Send aL, aR, 0.7, 0.8, 0.5
endin

instr 36 ; Lead: detuned saw and square, a delayed vibrato. p4 Hz, p5 level
  kE Env 0.02, max(p3 - 0.32, 0.01), 0.3
  kVib = oscili:k(0.005, 5.5, giSine) * linseg:k(0, 0.25, 0, 0.3, 1)
  a1 vco2 1, p4 * (1.003 + kVib)
  a2 vco2 0.7, p4 * (0.997 + kVib), 10
  aF butterlp (a1 + a2) / 1.7, limit(p4 * (2 + 10 * gkBright), 300, 12000)
  aL, aR Place aF * kE * p5 * Lvl(p6), random:i(0.35, 0.65)
  Send aL, aR, 0.8, 0.6, 0.7
endin

instr 37 ; Synth pluck: a saw with a fast filter envelope. p4 Hz, p5 level
  aEnv expseg 0.001, 0.003, 1, max(p3 - 0.003, 0.01), 0.001
  kCut expseg p4 * (4 + 16 * i(gkBright)), 0.18, p4 * 1.2, max(p3 - 0.18, 0.01), p4
  a1 vco2 1, p4
  aF butterlp a1, limit(kCut, 150, 14000)
  aL, aR Place aF * aEnv * p5 * Lvl(p6), random:i(0.2, 0.8)
  Send aL, aR, 0.7, 0.6, 0.8
endin

instr 42 ; Rain
  kE linsegr 0, 4, 1, 4, 0
  aDL dust2 1, 500 + 500 * gkMotion
  aDR dust2 1, 500 + 500 * gkMotion
  kC = 3000 + 3000 * gkBright
  aDL butterbp aDL, kC, kC * 0.8
  aDR butterbp aDR, kC * 1.1, kC * 0.8
  aNL rand 1, 0.13
  aNR rand 1, 0.57
  aNL butterlp aNL, 1200
  aNR butterlp aNR, 1200
  kG = kE * gkTex * (0.85 + jspline:k(0.15, 0.05, 0.2))
  Send (aDL * 0.5 + aNL * 0.12) * kG, (aDR * 0.5 + aNR * 0.12) * kG, 1, 0.5, 0
endin

instr 44 ; Vinyl: crackle and a little hiss
  kE linsegr 0, 4, 1, 4, 0
  aCL dust2 1, 6 + 10 * gkMotion
  aCR dust2 1, 6 + 10 * gkMotion
  aCL butterhp aCL, 1200
  aCR butterhp aCR, 1200
  aH rand 1, 0.44
  aH butterbp aH, 5000 + 3000 * gkBright, 4000
  kG = kE * gkTex
  Send (aCL * 1.2 + aH * 0.03) * kG, (aCR * 1.2 + aH * 0.03) * kG, 1, 0.2, 0
endin

instr 53 ; Glints: tiny high blips
  aEnv expseg 0.001, 0.002, 1, p3 - 0.002, 0.0005
  a1 oscili aEnv, p4, giSine
  aL, aR Place a1 * p5 * gkPulse, random:i(0.05, 0.95)
  Send aL, aR, 0.4, 1, 1
endin

instr 61 ; Kick: a sine falling to its pitch, and a click. p5 decay s, p6 pitch Hz
  kF expseg p6 * 3.2, 0.045, p6, max(p3 - 0.045, 0.01), p6 * 0.9
  aEnv expseg 1, p5, 0.001, max(p3 - p5, 0.01), 0.0001
  a1 oscili aEnv, kF, giSine
  aC rand 1, random:i(0, 1)
  aC butterhp aC, 2500
  aCE expseg 1, 0.004, 0.001, max(p3 - 0.004, 0.01), 0.0001
  aK = (a1 + aC * aCE * 0.12) * p4 * gkDrums
  gaDrumL += aK
  gaDrumR += aK
  gkKick init i(gkKick) + 1
endin

instr 63 ; Clap: three quick bursts of noise and a short tail
  aN rand 1, random:i(0, 1)
  aN butterbp aN, 1150, 900
  aE linseg 0, 0.001, 1, 0.008, 0.15, 0.001, 1, 0.008, 0.15, 0.001, 1, 0.012, 0.45, max(p3 - 0.032, 0.01), 0
  aE = aE * aE
  aS = aN * aE * p4 * gkDrums * 1.6
  aL, aR Place aS, 0.52
  gaDrumL += aL
  gaDrumR += aR
  gaWetL += aL * 0.25
  gaWetR += aR * 0.25
endin

instr 64 ; Hat: metallic noise, high. p5 decay s (short: closed; long: open)
  aN rand 1, random:i(0, 1)
  a1 vco2 1, 540, 10
  a2 vco2 1, 800, 10
  aM = aN * 0.7 + a1 * a2 * 0.5
  aM butterhp aM, 7000
  aE expseg 1, p5, 0.001, max(p3 - p5, 0.01), 0.0001
  aS = aM * aE * p4 * gkDrums * 0.7
  aL, aR Place aS, 0.62
  gaDrumL += aL
  gaDrumR += aR
endin

instr 81 ; Organ lead: drawbars, a percussive click on the 2nd harmonic, a fast tremolo
  kE linseg 0, 0.008, 1, max(p3 - 0.068, 0.01), 1, 0.06, 0
  a1 oscili 1, p4, giOrgBright
  aPerc oscili expseg:a(0.6, 0.15, 0.001, max(p3 - 0.15, 0.01), 0.001), p4 * 2, giSine
  kTrem = 1 + 0.18 * oscili:k(1, 6.5, giSine)
  aL, aR Place (a1 + aPerc) * kTrem * kE * p5 * Lvl(p6), random:i(0.35, 0.65)
  Send aL, aR, 0.85, 0.5, 0.5
endin

instr 83 ; Fiddle: a bowed string (waveguide), its body's resonances, vibrato that comes in late
  iRel = min(0.08, p3 * 0.3)
  kE linseg 0, 0.02, 1, max(p3 - 0.02 - iRel, 0.01), 0.92, iRel, 0
  kVibA = 0.005 * linseg:k(0, 0.2, 0, 0.3, 1)
  aB wgbow 1, p4, 3.2 + 0.8 * gkBright, 0.127, 5.6, kVibA, giSine, 60
  aN rand 0.02, random:i(0, 1)
  aN butterhp aN, 3000
  aB = aB + aN * kE
  aF1 butterbp aB, 280, 140
  aF2 butterbp aB, 470, 220
  aF3 butterbp aB, 2800, 1600
  aS butterlp aB * 0.5 + aF1 * 0.9 + aF2 * 0.7 + aF3 * 0.6, limit(p4 * (5 + 8 * gkBright), 1500, 12000)
  aL, aR Place aS * kE * p5 * Lvl(p6), random:i(0.35, 0.65)
  Send aL, aR, 0.85, 0.6, 0.3
endin

instr 85 ; Banjo: a bright pluck, quickly gone, with the drum head's twang
  aP pluck 1, p4, p4, 0, 1
  aD expseg 1, max(p3, 0.05), 0.03
  aH butterbp aP, 1300, 900
  aK butterhp aP, 2500
  aS = (aP * 0.5 + aH * 1.4 + aK * 0.5 * (0.5 + gkBright)) * aD
  aS butterhp aS, 140
  aEnv linseg 1, max(p3 - 0.04, 0.01), 1, 0.04, 0
  aL, aR Place aS * aEnv * p5 * Lvl(p6), random:i(0.25, 0.75)
  Send aL, aR, 0.85, 0.45, 0.3
endin

instr 86 ; Acoustic guitar: a clean plucked string through the body's air and top resonances
  aP pluck 1, p4, p4, 0, 1
  aP butterlp aP, limit(p4 * (4 + 8 * gkBright), 800, 9000)
  aB1 butterbp aP, 105, 45
  aB2 butterbp aP, 220, 100
  aB3 butterbp aP, 3000, 2000
  aS = aP * 0.8 + aB1 * 0.9 + aB2 * 0.6 + aB3 * 0.3
  aEnv linseg 1, max(p3 - 0.08, 0.01), 1, 0.08, 0
  aL, aR Place aS * aEnv * p5 * Lvl(p6), random:i(0.25, 0.75)
  Send aL, aR, 0.85, 0.6, 0.4
endin

instr 96 ; Cross-stick: a woody click on the rim
  a1 oscili expseg:a(1, 0.025, 0.001, max(p3 - 0.025, 0.01), 0.0001), 900, giSine
  a2 oscili expseg:a(0.5, 0.015, 0.001, max(p3 - 0.015, 0.01), 0.0001), 1900, giSine
  aC rand 1, random:i(0, 1)
  aC butterbp aC, 2200, 1200
  aCE expseg 1, 0.006, 0.001, max(p3 - 0.006, 0.01), 0.0001
  aS = (a1 * 0.6 + a2 * 0.3 + aC * aCE * 0.7) * p4 * gkDrums
  aL, aR Place aS, 0.4
  gaDrumL += aL
  gaDrumR += aR
  gaWetL += aL * 0.25
  gaWetR += aR * 0.25
endin

instr 98 ; echo: two darkening delays, the right one longer
  kT limit gkEchoS, 0.1, 1.3
  kFb = 0.2 + 0.5 * gkEcho
  aBufL delayr 2
  aTL deltap3 kT
  aTL butterlp aTL, 3500
  delayw gaEchoL + aTL * kFb
  aBufR delayr 2
  aTR deltap3 kT * 1.5
  aTR butterlp aTR, 3000
  delayw gaEchoR + aTR * kFb
  gaDryL += aTL * gkEcho
  gaDryR += aTR * gkEcho
  gaWetL += aTL * gkEcho * 0.5
  gaWetR += aTR * gkEcho * 0.5
  clear gaEchoL, gaEchoR
endin

instr 99 ; reverb, the pump, the drums, drive, volume, and a soft ceiling under -1 dBFS
  aWL, aWR reverbsc gaWetL, gaWetR, 0.80 + 0.17 * gkSpace, 5000 + 4000 * gkBright
  kWet = 0.2 + 0.6 * gkSpace
  kDry = 1 - 0.5 * gkSpace
  kDuck port gkDuck, 0.003
  aL = (gaDryL * kDry + aWL * kWet) * kDuck + gaDrumL
  aR = (gaDryR * kDry + aWR * kWet) * kDuck + gaDrumR
  ; drive: tanh saturation, scaled so a peak of 0.25 (-12 dBFS) keeps its level:
  ; quieter parts come up a little, louder ones are squashed
  kDrv = 1 + 5 * gkDrive
  kMake = 0.25 / tanh(0.25 * kDrv)
  aL = tanh(aL * kDrv) * kMake
  aR = tanh(aR * kDrv) * kMake
  kG = gkVol * gkFade * gkGain
  aL butterhp aL * kG, 30
  aR butterhp aR * kG, 30
  outs 0.89 * tanh(aL / 0.89), 0.89 * tanh(aR / 0.89)
  clear gaDryL, gaDryR, gaWetL, gaWetR, gaDrumL, gaDrumR
endin

instr 100
  chnset 0.9, "volume"
  chnset 1, "fade"
  chnset 0.05, "fade_s"
  chnset p4, "bright"
  chnset 0.32, "motion"
  chnset p5, "space"
  chnset 0.75, "beat"
  chnset 0.5625, "echo_s"
  chnset 1, "pad"
  chnset 1, "bass"
  chnset 1, "melody"
  chnset 1, "pulse"
  chnset 1, "texture"
  chnset 1, "drums"
endin
