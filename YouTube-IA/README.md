# YouTube-IA - the /yt Shorts studio

Original cartoon Shorts (1080x1920, ~60 s) made with free local tools: Claude Code + the `/yt` skill,
HyperFrames + Three.js (3D) or a Python/PIL engine (2D), Kokoro voice, sherpa-onnx word timings, FFmpeg.
Nothing is published automatically.

## Folders
```
YouTube-IA/
  .claude/skills/yt/SKILL.md      the /yt skill (milestones M0-M4)
  STYLE_GUIDE.md  PRODUCTION_PLAN.md
  references/claude-animated-shorts/   reference project (look and camera ideas only)
  dissections/                    Dissect reports of reference videos (measured vs estimated)
  assets/  models/  scripts/  episodes/  output/
  scripts/engine.py               2D engine + audio (voice, music, SFX, mix, loudnorm, timeline.json)
  scripts/studio3d/               3D library (studio3d.js) and build_episode.py
  scripts/doctor.sh               M0 checks + voice and render tests
  package.json  package-lock.json .venv-kokoro/ .venv-asr/ (.venv-qwen/ optional)
```

## Install on Windows (WSL2)
1. PowerShell as administrator: `wsl --install -d Ubuntu`, reboot, open **Ubuntu** and create your user.
2. Copy this folder into Ubuntu (e.g. `cp -r /mnt/c/Users/<you>/Downloads/YouTube-IA ~/`) or clone the repo.
3. `cd ~/YouTube-IA && bash installer-yt-windows-wsl.sh` (add `INSTALL_QWEN=1` before `bash` for Qwen3-TTS).
4. Checks: `claude --version`, `node -v`, `ffmpeg -version`, `uv --version`, `claude plugin list`, `rtk init --show`,
   `npx hyperframes doctor`, `npx hyperframes browser ensure`, then `bash scripts/doctor.sh`.
Keep the studio inside the Linux filesystem (`~/`), not under `/mnt/c`: renders are much faster.
Videos end up in `output/`; open them from Windows at `\\wsl$\Ubuntu\home\<you>\YouTube-IA\output`.

## Make an episode
```
cd ~/YouTube-IA && claude
/yt What if the Moon disappeared for one day?
```
One session per episode; `/compact` between big steps. Don't use /advisor (costly).

## Analyse a reference video (yours, or one you have the rights to study)
`uv run -q scripts/dissect/dissect_sherpa.py references/videos/<file>.mp4 --depth quick --out dissections --threads 4`
then ask Claude: "Read the dissection and update STYLE_GUIDE.md and PRODUCTION_PLAN.md: original characters,
copy nothing protected, mark what is measured vs estimated."

## Control it from a tablet
On the PC (Ubuntu): `cd ~/YouTube-IA && claude remote-control` (or `/remote-control` inside a running session).
Open the link or scan the QR code with the Claude app on the tablet (same account). The PC must stay on, awake and
online; the renders run on the PC, the tablet only drives the session. Stop with Ctrl+C on the PC.

## Back up the studio
Keep: `.claude/skills/`, the `.md` guides, `scripts/`, `episodes/`, `models/voice_preset.json`, `package.json`, `package-lock.json`.
Don't back up credentials (`~/.claude/.credentials.json`, API keys), caches, `node_modules/`, `.venv-*`, `models/*.onnx` (re-downloaded by the installer) or renders you don't need.
This repo's `.gitignore` already follows that rule: `git add -A && git commit -m "Save studio" && git push`.

## Licences and limits
Kokoro (Apache-2.0), sherpa-onnx + Parakeet (Apache-2.0 / CC-BY-4.0), three.js (MIT), HyperFrames (see its licence).
Qwen3-TTS and Whisper models come from Hugging Face; the installer gets Qwen only with `INSTALL_QWEN=1`.
