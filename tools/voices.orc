; Doorbells | Voices from the ambient synth (ambient.orc).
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
endin
