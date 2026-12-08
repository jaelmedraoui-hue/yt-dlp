# B6 vertical template: "What if all water disappeared for 24 hours?" (Episode 1, approved version)

The user's preferred version: Episode 1 **with background music** and the original effect levels (`sfx.json` here).
Code and settings only. The painted images and rendered videos are not in this public repo: keep your own copy of
the 18 source images (B1-B9 plates, C1-C6 Max pieces, P1-P3 props) and upload them again for a new video.

## Recipe
- Style B6 meme story, native 9:16 (renders 720x1280, upscaled to 1080x1920 with ffmpeg lanczos), at most 60 s.
- Character: Max (actor id `milo`), red top (`recolor.py`), puppet fitted by `build_milo.py`
  (arms [54, 50], left rest [97, 6], right rest [78, 22]).
- Voices (local Kokoro): narrator `am_michael` speed 1.05; Max `am_puck` pitched up
  (`asetrate=24000*1.26,aresample=24000,atempo=0.87`). Lines in `audio/lines.tsv` (N = narrator, M = Max).
- Captions: Archivo Black, one line, at most 4 words / 19 characters per cue (portrait safe zone).
- Music follows the mood (Kevin MacLeod, CC BY 4.0, credit needed): Fluffing a Duck -> Investigations -> Carefree,
  silence before the payoff. Sound effects and gains in `sfx.json`.
- Portrait camera rule: keep Max's whole arm span in frame (or fully out); a half-cut arm fails the limb check.
  Legs must stay straight (the gait is a scissor step).
- Countdown pill at the top, hologram, droplet, rain, comment bubbles and end title are drawn in `scene.py`.

## Steps
1. New project: `node <skill>/scripts/autopilot.mjs init DIR --style B6 --ratio 9:16`, copy these files in, put the
   images in `src/`, then `python3 key.py && python3 recolor.py` and resize plates to 1672x941 in `art/plates/`.
2. `python3 build_milo.py`, then preflight.
3. Voices -> `audio/lines/lNN.wav`, word timings with `scripts/align_words.py`, then `python3 build_audio.py`.
4. Edit `SHOTS` in `scene.py` to the new line timings; `python3 build_plan.py`.
5. Check frames: `python3 tools/check_frames.py PROJECT 0 60 .5 3`; draft; render with
   `B6_PYTHON=tools/py3B ... preview PROJECT --ratio 9:16 --trusted-code --start 0 --seconds DUR --output outputs/final-01`.
6. Upscale to 1080x1920; `python3 thumbnail.py`.
