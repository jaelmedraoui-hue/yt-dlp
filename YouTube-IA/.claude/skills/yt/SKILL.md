---
name: yt
description: Make a complete animated YouTube Short (1080x1920, about 60 s) from a one-line story or "what if" idea - script, original cartoon character, 2D or 3D (HyperFrames + Three.js) animation with a moving camera, free local Kokoro voice, music, sound effects, captions synced to the audio, -14 LUFS mix, MP4 export.
disable-model-invocation: true
---

# /yt - Short studio

Brief: $ARGUMENTS

Produce the finished MP4 without repetitive questions. Ask only for a real blocker or anything that costs money.
Free local tools only (no paid API). Never upload or publish anything automatically.
Original characters only: never copy another creator's characters, voice, script or assets, and never imitate a real person's voice.
Always make a short test before a long render.

`ST` below means the studio root: the folder that holds `.claude/skills/yt/` (the `YouTube-IA` project).
Read STYLE_GUIDE.md and PRODUCTION_PLAN.md once per session. Don't re-read engine files whole: grep for `def ` / `export`.

## Milestones
- **M0 doctor**: `bash "$ST/scripts/doctor.sh"` checks claude, node, ffmpeg, uv, Kokoro, ASR model, HyperFrames, the browser, then makes a 10 s voice test and a 2 s render test. Run it once per machine; skip it when `output/doctor.ok` is newer than the scripts.
- **M1 library**: 2D engine `scripts/engine.py` (character `char`, 12 faces, poses, walk, props, sets, `Cam`/`camk`/`shake`), 3D library `scripts/studio3d/studio3d.js` (`drawHero` card, `Card`, toon materials + ink outlines, `LIGHTS` presets, `camKeys` smootherstep, `sign`, `crackTexture`, captions/chip/button overlays). Improve these, never paste story text into them.
- **M2 5-second shot**: before a full episode, snapshot or render one shot (`build_episode.py ... --test START 5` then render that `_test` folder, or `npx hyperframes snapshot --at ...`) and check movement, expressions and 9:16 framing.
- **M3 sound**: Kokoro voice (preset `models/voice_preset.json`), original procedural music, SFX, mix, two-pass loudnorm, word timings measured by sherpa-onnx (`scripts/align_words.py`).
- **M4 pilot**: the 60 s episode, then the final check below.

Workflow (Paperlight Tales guide): story → storyboard → narration → animation → sound and captions → quality control → final MP4 + publishing package.

## 1. Story and script (STYLE_GUIDE.md)
- Channel: **Paperlight Tales**: original, emotionally engaging one-minute stories (family, school, everyday moments, "what if" ideas). Hook → emotional build-up → turn → memorable ending.
- 115-145 words in English, hook in 0-3 s, 6-9 beats, 12-16 lines. Aim for 135-145 words: the reference keeps narration on 96-99 % of the runtime.
- Each line = one or two shots of 2-5 s. Time chip (SECOND 1, HOUR 3...) where time moves. End with payoff + call to action; the last shot mirrors the first so it loops.
- Storyboard before code: write `output/<slug>/storyboard.md`, one row per shot: line, shot name, location (set), characters + emotion, camera move, light, SFX. Reuse existing sets, characters and lights first.
- Voice direction (never monotone): give every line a mood with `mood={line: "..."}` in `render()`: low, suspense, sad, whisper are slower and softer; rise, joy, excited, big are quicker or louder (Kokoro reads each line at its own pace; no pitch processing, so the voice stays natural). Shape an arc: rising hook, low build-up, whisper before the turn, big on the payoff, rise on the call to action. Add natural pauses with `pause={line: seconds}`.

## 2. Episode file (audio, timeline and the 2D version)
Copy `episodes/water.py` to `episodes/<slug>.py` and replace `LINES` `(text, [(shot, share)], chip)`, `HILITE` (yellow words, with punctuation), the `sc_*` 2D scene functions and `SCENES = {shot: (fn, [(sfx, fraction)], bed)}`.
SFX: pop, drain, fall, crash, squeak, puff, pour, pound, alarm, powerdown, chatter, drip, splash, ding, whoosh. Beds: rain, wind, sizzle.
- 2D render: `cd "$ST" && OUT=output/<slug>/<slug>_2d.mp4 python3 episodes/<slug>.py`
- Audio + timeline only (for 3D): `MODE=audio OUT=output/<slug>/x.mp4 python3 episodes/<slug>.py` writes `output/<slug>/work/timeline.json` and the -14 LUFS mix.
The console must say `captions: measured word timings (sherpa-onnx)`; if it says estimated, run doctor.

## 3. 3D version (HyperFrames + Three.js, preferred look)
1. Copy `episodes/water3d/shots.js` to `episodes/<slug>3d/shots.js`. It exports `build(studio, TL)` returning `{SHOTS, sets}`;
   each shot `{set, light, cam(p,t), act(p,t,ctx), shake:[[at, amp, decay]], button(p)}`. Every frame must be a pure function of time (seeded `rng`, no `Math.random`, no timers).
   Backgrounds (STYLE_GUIDE "Backgrounds"): every set gets textured, cluttered, mood-lit dressing. One line per set:
   `S.kit.park(G, {avoid})`, `S.kit.room(G, {floor, wall, wallZ})`, `S.kit.street(G)` (returns lamp posts; `l.userData.set(true)` at night), `S.kit.indoor(G, {floor, wallZ})`;
   or pieces: `skin(kind, color, w, d)` (grass, planks, brick, tiles, asphalt, sand, rock, wallpaper, carpet, plaster), `beam`, `tube`, `lampPost`, `stringLights`, `tufts`, `flowers`, `pebbles`, `bush`, `cloud`, `frame`, `shelf`.
   Hero: `H(x, z, {face, pose, walk, look, sweat, shiver, cold, ...}, drawExtraFn)`. Camera: every shot moves (push, pull, tilt, roll ±1-4°), smootherstep, shake on impacts.
2. `python3 scripts/studio3d/build_episode.py episodes/<slug>3d output/<slug>/work/timeline.json`
3. M2 check: `cd episodes/<slug>3d && npx hyperframes snapshot --at <mid of each shot> --no-end -o <scratch>/snap` and read the contact sheets once.
   Check: captions (y≈1270-1370) never cover the eyes, the chip (y≈222) and the button (y≈488) clear the head, props don't hide the face, nothing important outside y 200-1450.
4. `npx hyperframes render -o ../../output/<slug>/<slug>_3d.mp4 -q delivery -w 4` (run it in the background; about 10-25 min for 60 s on 4 cores).
5. HyperFrames re-levels the audio (measured -12.1 LUFS on the pilot): put the master mix back:
   `ffmpeg -y -i <slug>_3d.mp4 -i work/mix_norm.wav -map 0:v -map 1:a -c:v copy -af "alimiter=limit=0.7:level=disabled:attack=1" -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart <slug>_3d_final.mp4`

## 4. Final check (both versions)
- `ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate -show_entries format=duration -of compact OUT`
- `ffmpeg -nostats -i OUT -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):"`
- Target: 1080x1920, 30 fps, h264 + aac, ≤ 60 s, -14 LUFS ±1, true peak under -1 dBTP.
- One contact sheet: `ffmpeg -y -loglevel error -i OUT -vf "fps=0.5,scale=200:-1,tile=10x3" -frames:v 1 sheet.png`
- Review on the sheet: hands (attached, holding the prop), facial expressions match the line, motion and continuity across cuts (same clothes, props, time of day), sound levels, caption placement. Fix only the affected shots; re-render a short `--test` segment and splice it (`overlay=enable='between(t,A,B)'`) rather than the whole film.
- Draft first: snapshots or a `-q draft` segment for checks, `-q delivery` only for the final render.

## 5. Deliver and publishing package
Make the upload version: `bash scripts/shorts_export.sh OUT.mp4` (1440x2560 9:16, high bitrate; YouTube gives 1440p+ uploads better processing, so Shorts stay sharp). Send that MP4. Say which voice/speed was used and list anything estimated rather than measured. Do not publish.
Write `output/<slug>/publish.md` (English, no false claims, nothing copied):
- Title (≤ 60 characters, curiosity hook, no clickbait lie) and 2 alternates
- Description (2-3 sentences + 3-5 hashtags, ends with #Shorts)
- Thumbnail text (2-4 words) on a clean still (no captions/chip/button), eyes open, strong emotion:
  `python3 scripts/studio3d/build_episode.py episodes/<slug>3d output/<slug>/work/timeline.json --test T 1 --still`,
  `cd episodes/<slug>3d_test && npx hyperframes snapshot --at 0.85 --no-end -o <scratch>/still`, then
  `python3 scripts/thumbnail.py <scratch>/still/frame-00-at-0.85s.png 0 "TEXT" output/<slug>/thumbnail.jpg`
- Tags (10-15, comma separated) and a pinned comment that asks one question to the viewer

## Reference analysis
`uv run -q scripts/dissect/dissect_sherpa.py <video> --depth quick --out dissections --threads 4` (Dissect with local sherpa-onnx instead of Whisper). Use only general techniques from it (pacing, camera, palette), never the content.

## Voice
Default: Kokoro `am_michael`, speed 1.2 (validated). Calibration: `.venv-kokoro/bin/python scripts/calibrate_voice.py` (sadness / suspense / warmth, 10 s each). Keep the same narrator across episodes.
User recording: `VOICE_FILE=voice.mp3` (lines in order, ~0.5 s pause between them).
Qwen3-TTS is optional (`INSTALL_QWEN=1` in the installer, needs Hugging Face access).
