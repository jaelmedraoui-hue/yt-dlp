#!/usr/bin/env bash
# /yt studio installer for Windows 11 + WSL2 (Ubuntu). Run inside Ubuntu:
#   bash installer-yt-windows-wsl.sh              # standard install (free, local tools)
#   INSTALL_QWEN=1 bash installer-yt-windows-wsl.sh   # + Qwen3-TTS in .venv-qwen (large PyTorch download)
# Before: in PowerShell (admin) run `wsl --install -d Ubuntu`, reboot, open Ubuntu, create your user.
# Safe to re-run. Installs nothing paid and publishes nothing. Studio folder: ~/YouTube-IA (or STUDIO=/path).
set -euo pipefail
STUDIO="${STUDIO:-$HOME/YouTube-IA}"; HERE="$(cd "$(dirname "$0")" && pwd)"
say(){ printf "\n== %s\n" "$*"; }

say "System packages"
sudo apt-get update -y
sudo apt-get install -y git curl wget ca-certificates build-essential pkg-config libssl-dev unzip bzip2 \
  ffmpeg fonts-inter tesseract-ocr espeak-ng python3 python3-pip python3-venv \
  libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxrandr2 libgbm1 libasound2t64 2>/dev/null \
  || sudo apt-get install -y libasound2

say "Node 22 (nvm), uv, Rust"
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] || curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
. "$NVM_DIR/nvm.sh"; nvm install 22 >/dev/null; nvm alias default 22 >/dev/null
command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | sh
command -v cargo >/dev/null || curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"

say "Claude Code"
command -v claude >/dev/null || curl -fsSL https://claude.ai/install.sh | bash
export PATH="$HOME/.local/bin:$PATH"

say "Studio folder: $STUDIO"
mkdir -p "$STUDIO"
if [ -d "$HERE/.claude/skills/yt" ] && [ "$HERE" != "$STUDIO" ]; then
  rsync -a --exclude node_modules --exclude 'models/*' --exclude '.venv-*' --exclude output "$HERE/" "$STUDIO/" 2>/dev/null || cp -r "$HERE/." "$STUDIO/"
fi
cd "$STUDIO"; mkdir -p .claude/skills/yt references dissections assets models scripts episodes output
[ -d references/claude-animated-shorts ] || { git clone -q --depth 1 https://github.com/mromidev/claude-animated-shorts references/claude-animated-shorts && rm -rf references/claude-animated-shorts/.git; }

say "HyperFrames + Three.js"
[ -f package.json ] || npm init -y >/dev/null
npm install --silent hyperframes three
npx --yes hyperframes browser ensure

say "Kokoro (voice) + sherpa-onnx (word timings, replaces Whisper offline)"
[ -x .venv-kokoro/bin/python ] || uv venv -q .venv-kokoro; uv pip install -q -p .venv-kokoro kokoro-onnx soundfile numpy
[ -x .venv-asr/bin/python ] || uv venv -q .venv-asr; uv pip install -q -p .venv-asr sherpa-onnx soundfile numpy
python3 -m pip install -q --user --break-system-packages numpy pillow kokoro-onnx soundfile 2>/dev/null || python3 -m pip install -q --user numpy pillow kokoro-onnx soundfile
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -s "models/$f" ] || curl -fL --retry 3 -o "models/$f" "$base/$f"; done
asr=sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8
[ -d "models/$asr" ] || curl -fsSL --retry 3 "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$asr.tar.bz2" | tar xj -C models

if [ "${INSTALL_QWEN:-0}" = 1 ]; then
  say "Qwen3-TTS (optional, several GB)"
  [ -x .venv-qwen/bin/python ] || uv venv -q -p 3.12 .venv-qwen
  uv pip install -q -p .venv-qwen torch torchaudio --index-url https://download.pytorch.org/whl/cu124 || uv pip install -q -p .venv-qwen torch torchaudio
  uv pip install -q -p .venv-qwen qwen-tts soundfile
  echo "Qwen3-TTS installed: the model downloads from Hugging Face on first use."
fi

say "Token savers and code tools: RTK, Graphify, Pyright"
command -v rtk >/dev/null || cargo install --locked --git https://github.com/rtk-ai/rtk
uv tool install -q graphifyy || true
uv tool install -q pyright || true
rtk init -g --auto-patch 2>/dev/null || rtk init -g || true

say "Claude Code plugins"
add(){ claude plugin marketplace add "$1" >/dev/null 2>&1 || true; claude plugin install "$2" >/dev/null 2>&1 && echo "  $2" || echo "  could not install $2 (install it later from /plugin)"; }
add heygen-com/hyperframes hyperframes@hyperframes
add 0xpratzyy/dissect dissect@dissect
add DietrichGebert/ponytail ponytail@ponytail
add anthropics/claude-plugins-official pyright-lsp@claude-plugins-official

say "Checks"
claude --version || true; node -v; ffmpeg -version | head -1; uv --version
claude plugin list || true; rtk init --show || true; npx hyperframes doctor || true
[ -x scripts/doctor.sh ] && bash scripts/doctor.sh || true
echo; echo "Done. Open the studio:  cd $STUDIO && claude   then type:  /yt What if ... (one-line idea)"
