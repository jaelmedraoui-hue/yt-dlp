# Style guide - validated presets

Learned from analysing a reference Short (general techniques only; no characters, voice, script or assets copied) and from producing "What if water vanished for one day?".

## Format
- 1080x1920, 30 fps, H.264 + AAC 48 kHz, 45-60 s, mix about -14 LUFS with true peak under -1 dBTP.
- Keep the area between y≈200 and y≈1450 for important content. The bottom ~400 px and the right edge sit under the Shorts UI.

## Measured on the reference (Dissect, sherpa-onnx; general techniques only)
Measured: 59.5 s, 11 shots / 10 hard cuts, median shot 3.5 s (1.0-22.9 s), the first shot is a 22.9 s continuous take carried by camera moves;
narration on 99 % of the runtime, 217 words ≈ 220 wpm, only one pause ≥ 0.25 s; -14.0 LUFS, true peak -2.1 dBFS; very animated pitch (14.5 semitones range).
Estimated from the sheets (not measured): camera always moving (push-ins, pull-outs, tilts, rolls ±3-11°), muted natural palette darkening toward the end, no SFX on cuts.
Our pilot: 124 words, speech 35 s of 59 s (59 %). Next episodes: 135-145 words, shorter pauses.

## 3D look (HyperFrames + Three.js, studio3d.js)
- Hero drawn in Canvas2D on a camera-facing card in a 3D toon world; inverted-hull ink outlines (#0b0a0c, ~3 px); sky gradient shader + matching fog; contact shadow under every card.
- Light presets: day, harsh, dusk, night, gloom, indoor (+ custom e.g. space). The light tells the hour.
- Camera: smootherstep between two keys on every shot, roll ±1-4°, decaying shake on impacts. Never a static frame.
- Framing: the head sits between y≈350 and y≈1150 so the caption (y≈1270-1370) lands on the chest, never the eyes. Props held by the mouth or at the side, not over the eyes.

## Pacing and structure
- Hook within 0-3 s: open in the middle of the action (the glass empties as the video starts), not on a calm establishing shot.
- A new shot every 2-4 s. Hard cuts plus a soft whoosh. No white flashes.
- Narration at about 3.3-3.7 words/s. A suspense beat (0.5-0.8 s) before the punchline.
- The ending mirrors the opening shot so the Short loops.

## Camera (camk / shake)
- Every shot moves: a slow push-in (zoom ×1.1-1.3), a pull-back reveal, or tracking the walking hero.
- Close-ups (zoom 2.7-3.4 on the head) for emotion beats; wide shots (0.8-1.0) for scale.
- Shake on impacts (amplitude 25-45, decay 4-7) and small shakes for alarms and blackouts.

## Character (char)
- The hero is original: big round white head, blue beanie with a drop logo, orange hoodie, thin black stick limbs, round white hands.
- He acts on every line: a face that matches the beat, a clear pose, and continuous motion (breathing, blinking, walking, shivering, dizzy stars).
- Comedy comes from props (a tap coughing dust, milk pouring out as powder, a watering can puffing dust) and signs ("SWIM ZONE", "NEXT WATER ??? KM", "WATER $999").

## Colour and mood
- Flat shapes with dark outlines, a soft vignette, and the sky gradient carrying the mood: sunny → harsh yellow → dusk → night navy → gloomy grey → bright with a rainbow.

## Captions
- Word timings are measured from the voice (sherpa-onnx Parakeet), estimated only as a fallback.
- One word at a time at y=1330, Inter Black 104 px, white with an 11 px dark stroke, with a quick pop-in.
- Key words in yellow (numbers, "gone", "dust", punchlines). A small time chip at the top (SECOND 1, HOUR 3, DAY 2).

## Sound
- Voice: Kokoro am_michael, speed 1.2 (validated). Other candidates: am_puck (lively), am_fenrir (deep), bm_george (British), af_heart (female).
- Music: a quiet plucked arpeggio (I-vi-IV-V, 112 bpm) ducked about 55% under the voice.
- An SFX hit on every on-screen action. A bed (rain, wind, sizzle) for weather shots.

## Channel identity: Paperlight Tales
- Original, emotionally engaging one-minute animated stories; cinematic 3D look with expressive original characters.
- Narration: natural American English, one consistent narrator (Kokoro am_michael, 1.2×).
- Every episode ends with a human, warm or surprising turn (the phone placed face down, the money given away), then a loop back to the first shot.
- Recurring cast: the hero (blue beanie, orange hoodie) and the friend (yellow beanie, purple hoodie); coworkers and kids use the same drawing with other colours.

## Backgrounds (rich 3D sets)
Detailed, textured 3D sets behind flat 2D characters; light colour tells the setting and mood:
- Every surface textured (grass, planks, brick, tiles, asphalt, sand), never flat colour; the frame is full of clutter (tufts, flowers, pebbles, bushes, shelves, frames, lamps).
- Motivated light: ceiling tubes and lamps cast soft shafts (`beam`), street lamps at night, warm interiors, cool offices, gold dusk, deep-blue night.
- Depth: detailed foreground ground, mid props, hazy hills and clouds far back; a soft vignette on every frame.
- One `S.kit.*` call per set; keep clutter out of the action zone (`avoid`) so faces and hands stay clear.
