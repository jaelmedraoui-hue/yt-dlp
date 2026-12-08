"""Word timings for captions: free local ASR (sherpa-onnx + NeMo Parakeet TDT, from GitHub), no API.

stdin: JSON [{"wav": path, "text": script line}, ...]   (any sample rate, mono)
stdout: JSON [[start_seconds for each word of text], ...]
Script words are matched to recognised words in order; unmatched words are interpolated.
"""
import difflib, json, os, re, sys
import numpy as np, soundfile as sf, sherpa_onnx

MODEL = os.environ.get("YT_ASR_MODEL", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models",
                                                    "sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"))
rec = sherpa_onnx.OfflineRecognizer.from_transducer(
    encoder=f"{MODEL}/encoder.int8.onnx", decoder=f"{MODEL}/decoder.int8.onnx", joiner=f"{MODEL}/joiner.int8.onnx",
    tokens=f"{MODEL}/tokens.txt", model_type="nemo_transducer", num_threads=4)
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())

def words_with_times(path):
    a, sr = sf.read(path, dtype="float32")
    if a.ndim > 1: a = a.mean(1)
    s = rec.create_stream(); s.accept_waveform(sr, a); rec.decode_stream(s)
    out, cur, t0 = [], "", None
    for tok, ts in zip(s.result.tokens, s.result.timestamps):
        if tok.startswith("▁") or tok.startswith(" "):
            if cur: out.append((cur, t0))
            cur, t0 = tok.lstrip("▁ "), ts
        else:
            cur += tok
            if t0 is None: t0 = ts
    if cur: out.append((cur, t0))
    return out, len(a) / sr

res = []
for item in json.load(sys.stdin):
    script = item["text"].split()
    asr, dur = words_with_times(item["wav"])
    sm = difflib.SequenceMatcher(a=[norm(w) for w in script], b=[norm(w) for w, _ in asr], autojunk=False)
    times = [None] * len(script)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size): times[blk.a + k] = float(asr[blk.b + k][1])
    known = [(i, t) for i, t in enumerate(times) if t is not None] or [(0, 0.0)]
    xs, ys = zip(*known)
    est = np.interp(range(len(script)), xs, ys, left=ys[0], right=ys[-1])
    for i in range(len(script)):
        if times[i] is None:
            nxt = next((t for j, t in known if j > i), dur)
            times[i] = float(est[i]) if i > xs[0] else 0.0
            if i > xs[-1]: times[i] = known[-1][1] + (nxt - known[-1][1]) * (i - xs[-1]) / (len(script) - xs[-1])
    times = list(np.maximum.accumulate(times))
    res.append([round(t, 3) for t in times])
print(json.dumps(res))
