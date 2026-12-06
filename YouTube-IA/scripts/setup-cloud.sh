#!/usr/bin/env bash
# Studio setup inside a Linux/cloud container (no sudo prompts). Models go to <studio>/models. Safe to re-run.
set -euo pipefail
ST="$(cd "$(dirname "$0")/.." && pwd)"; M="$ST/models"; mkdir -p "$M"; cd "$ST"
command -v ffmpeg >/dev/null || { echo "ffmpeg missing: apt-get install -y ffmpeg"; exit 1; }
command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | sh
export PATH="$HOME/.local/bin:$PATH"
[ -x .venv-kokoro/bin/python ] || { uv venv -q .venv-kokoro && uv pip install -q -p .venv-kokoro kokoro-onnx soundfile numpy; }
[ -x .venv-asr/bin/python ] || { uv venv -q .venv-asr && uv pip install -q -p .venv-asr sherpa-onnx soundfile numpy; }
python3 -c "import numpy, PIL, kokoro_onnx, soundfile" 2>/dev/null || python3 -m pip install -q numpy pillow kokoro-onnx soundfile
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -s "$M/$f" ] || curl -fsSL --retry 3 -o "$M/$f" "$base/$f"; done
asr=sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8
[ -d "$M/$asr" ] || curl -fsSL --retry 3 "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$asr.tar.bz2" | tar xj -C "$M"
[ -d node_modules/hyperframes ] || npm ci --silent
npx --no-install hyperframes browser ensure >/dev/null 2>&1 || true
echo "setup done: run scripts/doctor.sh"
