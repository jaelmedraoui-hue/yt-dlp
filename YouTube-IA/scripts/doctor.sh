#!/usr/bin/env bash
# M0 doctor for the /yt studio: checks every tool, then a 10 s voice test and a 2 s render test.
set -uo pipefail
ST="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ST"; mkdir -p output; fail=0
ok(){ printf "  ok   %s\n" "$*"; }; bad(){ printf "  FAIL %s\n" "$*"; fail=1; }; opt(){ printf "  --   %s\n" "$*"; }
command -v claude >/dev/null && ok "claude $(claude --version 2>/dev/null | head -1)" || opt "claude not on PATH"
node -v 2>/dev/null | grep -q '^v2[2-9]' && ok "node $(node -v)" || bad "node 22+ missing"
command -v ffmpeg >/dev/null && ok "$(ffmpeg -version | head -1 | cut -c1-40)" || bad "ffmpeg missing"
command -v uv >/dev/null && ok "$(uv --version)" || bad "uv missing"
[ -s models/kokoro-v1.0.onnx ] && [ -s models/voices-v1.0.bin ] && ok "Kokoro model" || bad "Kokoro model missing (run the installer)"
[ -x .venv-kokoro/bin/python ] && ok ".venv-kokoro" || bad ".venv-kokoro missing"
[ -d models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8 ] && [ -x .venv-asr/bin/python ] && ok "ASR (sherpa-onnx Parakeet)" || opt "ASR missing: captions fall back to estimated timings"
[ -x .venv-qwen/bin/python ] && ok ".venv-qwen (Qwen3-TTS)" || opt "Qwen3-TTS not installed (optional, INSTALL_QWEN=1)"
[ -d node_modules/hyperframes ] && [ -d node_modules/three ] && ok "hyperframes + three" || bad "npm install missing"
command -v rtk >/dev/null && ok "rtk $(rtk --version 2>/dev/null | awk '{print $2}')" || opt "rtk not installed"
command -v graphify >/dev/null && ok "graphify" || opt "graphify not installed"
npx --no-install hyperframes doctor 2>&1 | grep -q "Required checks passed" && ok "hyperframes doctor" || bad "hyperframes doctor (try: npx hyperframes browser ensure)"
echo "voice test (10 s)..."
.venv-kokoro/bin/python scripts/tts_kokoro.py "This is the studio voice test. If you can hear this clearly, the narrator is ready, and the next step is a short render test. Every episode starts with this quick check, so nothing long is rendered by mistake." output/doctor-voice.wav && ok "output/doctor-voice.wav" || bad "voice test"
echo "render test (2 s)..."
if [ -f output/work/timeline.json ] && [ -f episodes/water3d/shots.js ]; then
  python3 scripts/studio3d/build_episode.py episodes/water3d output/work/timeline.json --test 0 2 >/dev/null &&
  (cd episodes/water3d_test && npx --no-install hyperframes render -o ../../output/doctor-render.mp4 -q draft -w 2 >/dev/null 2>&1) &&
  ok "output/doctor-render.mp4" || bad "render test"
else opt "render test skipped (make the water episode audio first: MODE=audio python3 episodes/water.py)"; fi
[ $fail = 0 ] && touch output/doctor.ok && echo "M0 doctor: all required checks passed" || { echo "M0 doctor: fix the FAIL lines"; exit 1; }
