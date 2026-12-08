#!/usr/bin/env python3
"""Narration timeline (section pauses), semantic captions, story.json and the final mix.

Inputs: audio/lines/lNN.wav (Kokoro am_michael, native speed), audio/words.json (word
starts per line, local sherpa-onnx ASR), script.md (section of each line), sfx.json.
"""
import json, re, sys, hashlib
from pathlib import Path
import numpy as np, soundfile as sf
sys.path.insert(0, '/home/user/yt-dlp/YouTube-IA/scripts')
from engine import sfx as synth

B = Path(__file__).resolve().parent
LIB = Path('/root/.claude/skills/directing-stickman-videos/assets/b-audio-library')
SR = 48000; LEAD, TAIL = 0.4, 1.6

def load(p, sr=SR):
    a, r = sf.read(str(p), always_2d=True); a = a.mean(1).astype(np.float32)
    if r != sr: a = np.interp(np.arange(int(len(a) * sr / r)) * r / sr, np.arange(len(a)), a).astype(np.float32)
    return a

GAPS = [.4, .25, .8, .3, 1.0, .9, .25, 1.0, 1.6, 3.0]

def main():
    L = [{'text': t} for t in open(B / 'audio/lines.txt').read().strip().split('\n')]; W = json.load(open(B / 'audio/words.json')); secs = list(range(len(L)))
    assert len(L) == len(W)
    t, starts, clips = LEAD, [], []
    for i, l in enumerate(L):
        a = load(B / f'audio/lines/l{i:02d}.wav'); starts.append(t); clips.append(a); t += len(a) / SR + (GAPS[i] if i < len(GAPS) else 0)
    dur = round(t + TAIL, 3)
    voice = np.zeros(int(dur * SR) + 1, np.float32)
    for s, a in zip(starts, clips): voice[int(s * SR):int(s * SR) + len(a)] += a
    # semantic phrases: break at punctuation, else at most 6 words
    cues = []
    for i, (l, ws) in enumerate(zip(L, W)):
        words = l['text'].split(); assert len(words) == len(ws), (i, len(words), len(ws))
        end_line = starts[i] + len(clips[i]) / SR
        cur = []
        for j, w in enumerate(words):
            cur.append(j)
            last = j == len(words) - 1
            if last or re.search(r'[.,?!…:;]$', w) or len(cur) >= 4 or len(' '.join(words[k] for k in cur + [j + 1] if k < len(words))) > 19:
                st = starts[i] + ws[cur[0]]; en = starts[i] + ws[j + 1] if not last else end_line + .15
                cues.append({'start': round(st, 3), 'end': round(en, 3), 'text': ' '.join(words[k] for k in cur)}); cur = []
    for a, b in zip(cues, cues[1:]):  # hold through short pauses, never overlap
        a['end'] = round(min(b['start'], a['end'] + .25) if b['start'] - a['end'] < .6 else a['end'], 3)
    json.dump(cues, open(B / 'captions.json', 'w'), indent=1)
    json.dump({'narration': ' '.join(c['text'] for c in cues), 'status': 'authored',
               'lines': [{'i': i, 'section': secs[i], 'start': round(s, 3), 'end': round(s + len(c) / SR, 3), 'text': L[i]['text'],
                          'words': [round(s + w, 3) for w in W[i]]} for i, (s, c) in enumerate(zip(starts, clips))],
               'beats': []}, open(B / 'story.json', 'w'), indent=1)
    # music bed (CC-BY Kevin MacLeod via the bundled library), ducked under speech, with authored cuts
    n = len(voice); M = json.load(open(B / 'sfx.json'))['music']  # [file, start, end, gain]: mood follows the story
    env = np.convolve((np.abs(voice) > .02).astype(np.float32), np.ones(int(.25 * SR)) / int(.25 * SR), 'same')
    duck = 1 - .55 * np.clip(env * 3, 0, 1); mus = np.zeros(n, np.float32); f = int(.4 * SR)
    for fn, t0, t1, g in M:
        k0, k1 = int(t0 * SR), min(n, int(t1 * SR)); m = load(LIB / f'audio/music/{fn}')[:k1 - k0]
        e = np.ones(len(m), np.float32); e[:f] = np.linspace(0, 1, f)[:len(e[:f])]; e[-f:] = np.linspace(1, 0, f)[-len(e[-f:]):]
        mus[k0:k0 + len(m)] += m * e * g
    gain = duck
    S = json.load(open(B / 'sfx.json'))
    for c0, c1 in S.get('music_cuts', []):
        k0, k1 = int(c0 * SR), int(c1 * SR); f = int(.08 * SR)
        gain[k0:k1] = 0; gain[k0 - f:k0] *= np.linspace(1, 0, f); gain[k1:k1 + f] *= np.linspace(0, 1, f)
    fade = int(2 * SR); gain[:int(.3 * SR)] *= np.linspace(0, 1, int(.3 * SR)); gain[-fade:] *= np.linspace(1, 0, fade)
    mix = voice + mus * gain
    for e in S['sfx']:
        a = load(LIB / e['file']) if 'file' in e else synth(e['kind']).astype(np.float32)
        if 'seconds' in e: a = a[:int(e['seconds'] * SR)]
        if 'synth_sr' not in e and 'file' not in e: a = np.interp(np.arange(int(len(a) * SR / 44100)) * 44100 / SR, np.arange(len(a)), a).astype(np.float32)
        k = int(e['time'] * SR); a = a[:n - k] * e['gain']; mix[k:k + len(a)] += a
    peak = np.abs(mix).max(); mix = mix / max(peak / .89, 1)
    sf.write(B / 'audio/mix.wav', mix, SR, subtype='PCM_16')
    # loudness to about -14 LUFS (YouTube), true peak under -1 dB, via ffmpeg two-pass loudnorm + limiter
    import subprocess, tempfile
    tmp = str(B / 'audio/mix_pre.wav'); (B / 'audio/mix.wav').replace(tmp)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-af', 'loudnorm=I=-12:TP=-1.5:LRA=11,alimiter=limit=0.85:level=disabled', '-ar', str(SR), '-ac', '1', str(B / 'audio/mix.wav')], check=True)
    mix = sf.read(str(B / 'audio/mix.wav'))[0]
    p = json.load(open(B / 'project.json'))
    p.update(duration=round(len(mix) / SR, 3), voice={'name': 'Kokoro am_michael (local, native 1x)', 'path': 'audio/mix.wav',
             'sha256': hashlib.sha256((B / 'audio/mix.wav').read_bytes()).hexdigest(), 'speed': 1,
             'source': 'Local Kokoro-82M ONNX narration + bundled CC0/CC-BY library SFX/music + procedural SFX; mixed master'})
    json.dump(p, open(B / 'project.json', 'w'), indent=2)
    print('duration', p['duration'], 'cues', len(cues), 'peak', round(float(peak), 3))

if __name__ == '__main__':
    main()
