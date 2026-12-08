"""Voice calibration (guide page 7): three ~10 s WAVs, same voice, moods made with speed + pauses; saves the preset."""
import json, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
H = os.path.dirname(os.path.abspath(__file__)); M = f"{H}/../models"
k = Kokoro(f"{M}/kokoro-v1.0.onnx", f"{M}/voices-v1.0.bin")
VOICE = os.environ.get("VOICE", "am_michael")
MOODS = {  # (speed, pause after each phrase in s, phrases)
    "sadness": (0.92, 0.75, ["The water was gone.", "The river he grew up beside... was only cracked mud.", "He sat down, and waited."]),
    "suspense": (1.05, 0.55, ["Hour twenty four.", "Nothing moves.", "Then... a sound.", "One single drop.", "It lands... right on his nose."]),
    "warmth": (1.12, 0.35, ["And then the rain came back.", "Rivers filled, fish jumped, and the whole town cheered.", "Never waste a glass again.", "Water. We only notice it when it is gone."]),
}
out = f"{H}/../output/calibration"; os.makedirs(out, exist_ok=True); preset = {"voice": VOICE, "engine": "kokoro-onnx v1.0", "moods": {}}
for mood, (speed, gap, phrases) in MOODS.items():
    parts = []
    for p in phrases:
        a, sr = k.create(p, voice=VOICE, speed=speed, lang="en-us"); parts += [a, np.zeros(int(sr * gap), np.float32)]
    a = np.concatenate(parts); sf.write(f"{out}/{mood}.wav", a, sr)
    preset["moods"][mood] = {"speed": speed, "pause_s": gap}; print(f"{mood}: {len(a) / sr:.1f}s")
preset["default"] = {"speed": 1.2, "pause_s": 0.22, "note": "validated narrator preset for /yt"}
json.dump(preset, open(f"{M}/voice_preset.json", "w"), indent=1)
