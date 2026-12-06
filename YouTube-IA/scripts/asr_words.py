"""Free local transcript with word times (sherpa-onnx + Parakeet TDT, from GitHub). Usage: asr_words.py audio.wav -> JSON [[start, end, word], ...]"""
import json, os, sys
import soundfile as sf, sherpa_onnx
M = os.environ.get("YT_ASR_MODEL", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models", "sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"))
rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{M}/encoder.int8.onnx", decoder=f"{M}/decoder.int8.onnx",
      joiner=f"{M}/joiner.int8.onnx", tokens=f"{M}/tokens.txt", model_type="nemo_transducer", num_threads=4)
a, sr = sf.read(sys.argv[1], dtype="float32")
if a.ndim > 1: a = a.mean(1)
out, CH = [], 30 * sr                     # 30 s chunks keep memory low
for off in range(0, len(a), CH):
    s = rec.create_stream(); s.accept_waveform(sr, a[off:off + CH]); rec.decode_stream(s)
    t0 = off / sr
    for tok, ts in zip(s.result.tokens, s.result.timestamps):
        if tok.startswith(("▁", " ")) or not out: out.append([t0 + ts, t0 + ts + .3, tok.lstrip("▁ ")])
        else: out[-1][2] += tok
for i in range(len(out) - 1): out[i][1] = min(out[i][1] + .2, out[i + 1][0])
print(json.dumps([[round(s, 3), round(e, 3), w] for s, e, w in out if w]))
