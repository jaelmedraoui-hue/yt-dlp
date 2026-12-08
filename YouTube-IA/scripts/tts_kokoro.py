"""Kokoro voice test (guide page 7): tts_kokoro.py "text" out.wav [--voice am_michael] [--speed 1.2]"""
import argparse, os, soundfile as sf
from kokoro_onnx import Kokoro
ap = argparse.ArgumentParser(); ap.add_argument("text"); ap.add_argument("out")
ap.add_argument("--voice", default="am_michael"); ap.add_argument("--speed", type=float, default=1.2)
a = ap.parse_args()
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models")
k = Kokoro(f"{M}/kokoro-v1.0.onnx", f"{M}/voices-v1.0.bin")
audio, sr = k.create(a.text, voice=a.voice, speed=a.speed, lang="en-gb" if a.voice.startswith("b") else "en-us")
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True); sf.write(a.out, audio, sr)
print(f"{a.out}: {len(audio) / sr:.1f}s, voice {a.voice}, speed {a.speed}")
