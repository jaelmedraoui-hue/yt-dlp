# Production plan

| Step | Deliverable | Done when |
|---|---|---|
| M0 Doctor | `scripts/doctor.sh` passes: claude, node 22, ffmpeg, uv, Kokoro, ASR, HyperFrames, browser | 10 s voice test and 2 s render test written to `output/` |
| M1 Library | `scripts/engine.py` (2D) and `scripts/studio3d/studio3d.js` (3D): hero, faces, gestures, hands, sets, lights, cameras | A new shot needs no new helper |
| M2 Test shot | One 5 s shot (snapshot or `--start/--end`) | Movement, expressions and 9:16 framing are right |
| 1 Script | 12-16 lines, 115-145 words (aim 135-145), hook in 0-3 s, 6-9 beats | Read aloud it fits 50-60 s at 1.2× |
| 2 Storyboard | One shot name per line (or two with shares), time chips | Every line has a visual action and an SFX |
| M3 Sound | Kokoro clips (cached), original music, SFX, ducking, two-pass loudnorm, measured word timings | -14 LUFS ±1, peak < -1 dBTP, `timeline.json` written |
| 3 Animation | 2D: `episodes/<slug>.py`. 3D: `episodes/<slug>3d/shots.js` + `build_episode.py` | Contact sheet: no overlaps or cut-offs |
| M4 Pilot + QA | 1080x1920, 30 fps, H.264 + AAC, ffprobe + ebur128 | Specs match; MP4 delivered, not published |

Measured vs estimated: loudness, duration, format, shot times and word timings are measured. Camera language and palette taken from the reference are estimates read from the Dissect sheets.

## Token economy
- No /advisor. One session per episode; `/compact` between big steps after saving decisions here.
- One contact sheet per draft; single frames only for re-checks. Grep engines for helpers instead of reading them whole.
- RTK (`rtk init -g`) compresses shell output; graphify (`graphify .`) gives a map of the project instead of reading files.
- Renders run in the background; don't poll them.

## Episodes
- `episodes/water.py` + `episodes/water3d/` - What if all the water on Earth vanished for one day? (pilot, 59 s, 2D and 3D, -14.9 LUFS)
- `episodes/dollar.py` + `episodes/dollar3d/` - What if you got one dollar every millisecond? (59 s, 3D, 141 words; new library pieces: flutter bills, money counter, cash pile)
- `episodes/phones.py` + `episodes/phones3d/` - What if every phone disappeared for one day? (59 s, 3D, 138 words; friend, coworkers, kids, office, park, door)
- `episodes/gravity.py` + `episodes/gravity3d/` - What if gravity disappeared for 5 seconds? (59 s, 3D, 129 words; slow-motion story-time counter, trampoline, dog, birds, spinning Earth)
