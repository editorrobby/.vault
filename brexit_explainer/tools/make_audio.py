"""Synthesises original SFX + a cool-toned ambient music bed, then builds:
   audio/sfx/*.wav        individual sound effects
   audio/sfx_track.wav    all SFX placed on the timeline (one layer)
   audio/music_bed.wav    music (one layer)
   audio/voiceover.mp3    untouched original voiceover (one layer)
Usage: python3 tools/make_audio.py <voiceover.mp3>
"""
import json, sys, os, subprocess, shutil
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'audio'); os.makedirs(os.path.join(OUT, 'sfx'), exist_ok=True)
rng = np.random.default_rng(11)
P = json.load(open(os.path.join(ROOT, 'build', 'project.json')))
DUR = P['duration']

def t_(d): return np.arange(int(d * SR)) / SR
def bp(x, lo, hi, order=2): return signal.sosfilt(signal.butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'high', fs=SR, output='sos'), x)
def norm(x, peak=0.9): m = np.max(np.abs(x)) or 1; return x / m * peak
def stereo(x, pan=0.0):
    if x.ndim == 2: return x
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4); return np.stack([x * l, x * r], 1)
def sweep_bp(noise, f0, f1, f2, q=1.6, n=64):
    out = np.zeros_like(noise); L = len(noise); seg = L // n
    zi = None; win = np.hanning(seg * 2)
    res = np.zeros(L + seg * 2)
    for i in range(n):
        p = i / (n - 1); f = f0 + (f1 - f0) * (p * 2) if p < 0.5 else f1 + (f2 - f1) * ((p - 0.5) * 2)
        a = max(i * seg - seg // 2, 0); chunk = noise[a:a + seg * 2]
        y = bp(chunk, f / q, min(f * q, SR / 2 - 100))
        res[a:a + len(y)] += y * win[:len(y)]
    return res[:L]

def env_ad(n, a, d, curve=3.0):
    t = np.linspace(0, 1, n); A = int(n * a / (a + d)); e = np.zeros(n)
    e[:A] = np.linspace(0, 1, A) ** 2; e[A:] = (1 - np.linspace(0, 1, n - A)) ** curve; return e

S = {}
# whoosh: band-passed noise sweep with L->R pan
n = int(0.9 * SR); x = sweep_bp(rng.normal(0, 1, n), 250, 2600, 500) * env_ad(n, 0.55, 0.45, 2)
pan = np.linspace(-0.8, 0.8, n); S['whoosh'] = norm(np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1), 0.7)
n = int(0.45 * SR); S['swoosh'] = stereo(norm(sweep_bp(rng.normal(0, 1, n), 800, 4200, 1500) * env_ad(n, 0.4, 0.6, 2), 0.45))
t = t_(0.14); f = 950 * np.exp(-t * 18) + 260; S['pop'] = stereo(norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30), 0.5))
t = t_(0.05); S['click'] = stereo(norm(hp(rng.normal(0, 1, len(t)), 2500) * np.exp(-t * 120) + 0.4 * np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 90), 0.35))
tick = np.zeros(int(0.9 * SR))
for i in range(10):
    a = int(i * 0.085 * SR); c = S['click'][:, 0] * (0.6 + 0.4 * (i % 2)); tick[a:a + len(c)] += c[:len(tick) - a]
S['tick'] = stereo(norm(tick, 0.35))
t = t_(1.8); f = 75 * np.exp(-t * 1.5) + 38
boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) + 0.25 * lp(rng.normal(0, 1, len(t)), 180) * np.exp(-t * 6)
S['boom'] = stereo(norm(boom, 0.75))
n = int(0.55 * SR); cr = np.zeros(n); idx = np.sort(rng.integers(0, int(n * 0.7), 46))
for i in idx: L = rng.integers(40, 300); cr[i:i + L] += rng.normal(0, 1, min(L, n - i)) * np.exp(-np.arange(min(L, n - i)) / 60)
cr = hp(cr, 900) * env_ad(n, 0.02, 0.98, 1.5) + 0.3 * lp(rng.normal(0, 1, n), 300) * np.exp(-t_(0.55) * 12)
S['crack'] = stereo(norm(cr, 0.55))
n = int(0.55 * SR); mod = np.abs(lp(rng.normal(0, 1, n), 30)); S['paper'] = stereo(norm(bp(rng.normal(0, 1, n), 1500, 7000) * mod * env_ad(n, 0.3, 0.7, 1.5), 0.35))
ty = np.zeros(int(1.3 * SR)); tt = 0.0
while tt < 1.15:
    a = int(tt * SR); c = S['click'][:, 0] * rng.uniform(0.4, 1.0); ty[a:a + len(c)] += c[:len(ty) - a]; tt += rng.uniform(0.05, 0.12)
S['type'] = stereo(norm(ty, 0.3))
n = int(0.42 * SR); lfo = 0.5 + 0.5 * np.sin(2 * np.pi * 14 * t_(0.42)); S['scribble'] = stereo(norm(bp(rng.normal(0, 1, n), 2000, 6000) * lfo * env_ad(n, 0.1, 0.9, 1), 0.3))
t = t_(0.45); st = np.sin(2 * np.pi * (110 * np.exp(-t * 8) + 60) * t) * np.exp(-t * 14) + 0.5 * hp(rng.normal(0, 1, len(t)), 1200) * np.exp(-t * 60)
S['stamp'] = stereo(norm(st, 0.8))
n = int(1.8 * SR); cw = np.zeros(n)
for k in range(14):
    f0 = rng.uniform(250, 900); am = np.abs(lp(rng.normal(0, 1, n), 4)); cw += bp(rng.normal(0, 1, n), f0, f0 * 1.6) * am
S['crowd'] = stereo(norm(cw * env_ad(n, 0.35, 0.65, 1.2), 0.3))

# --- v2 additions ---
st = np.zeros(int(1.6 * SR))  # footsteps (soft heel taps)
for i in range(6):
    a = int(i * 0.27 * SR); tt_ = t_(0.07); c = lp(rng.normal(0, 1, len(tt_)), 900) * np.exp(-tt_ * 70) + 0.5 * np.sin(2 * np.pi * 140 * tt_) * np.exp(-tt_ * 60)
    st[a:a + len(c)] += c * (0.7 + 0.3 * (i % 2))
S['steps'] = stereo(norm(st, 0.35))
n = int(3.0 * SR); rn = hp(rng.normal(0, 1, n), 1800) * 0.5 + bp(rng.normal(0, 1, n), 300, 1200) * 0.5
for i in rng.integers(0, n - 2000, 90): rn[i:i + 300] += hp(rng.normal(0, 1, 300), 3000) * np.exp(-np.arange(300) / 50) * 3
S['rain'] = stereo(norm(rn * env_ad(n, 0.25, 0.75, 1.0), 0.35))
t = t_(2.6); th = lp(rng.normal(0, 1, len(t)), 220) * np.exp(-t * 1.4) * (1 + 0.6 * np.sin(2 * np.pi * 3 * t)) + 0.6 * hp(rng.normal(0, 1, len(t)), 2000) * np.exp(-t * 18)
S['thunder'] = stereo(norm(th, 0.85))
def tone(f, d):
    tt_ = t_(d); y = np.sign(np.sin(2 * np.pi * f * tt_)) * 0.5 + np.sin(2 * np.pi * f * 1.5 * tt_) * 0.3
    e = np.ones(len(tt_)); r = int(0.015 * SR); e[:r] = np.linspace(0, 1, r); e[-r:] = np.linspace(1, 0, r); return lp(y * e, 2500)
hn = np.concatenate([tone(392, 0.13), np.zeros(int(0.07 * SR)), tone(392, 0.22)]) + np.concatenate([tone(494, 0.13), np.zeros(int(0.07 * SR)), tone(494, 0.22)])
S['horn'] = stereo(norm(hn, 0.4))
t = t_(1.3); f = 45 + 25 * t; bs = lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.6 + rng.normal(0, 0.3, len(t)), 400) * env_ad(len(t), 0.3, 0.7, 1.2)
bs += sweep_bp(rng.normal(0, 1, len(t)), 300, 1800, 500) * env_ad(len(t), 0.5, 0.5, 2) * 0.6
S['bus'] = stereo(norm(bs, 0.6))
n = int(1.6 * SR); ch_ = np.zeros(n)
for k in range(18):
    f0 = rng.uniform(400, 1400); am = np.abs(lp(rng.normal(0, 1, n), 7)); ch_ += bp(rng.normal(0, 1, n), f0, f0 * 1.5) * am
S['cheer'] = stereo(norm(ch_ * env_ad(n, 0.2, 0.8, 1.4), 0.35))
n = int(2.2 * SR); mu = np.zeros(n)
for k in range(16):
    f0 = rng.uniform(180, 700); am = np.abs(lp(rng.normal(0, 1, n), 3)); mu += bp(rng.normal(0, 1, n), f0, f0 * 1.4) * am
S['murmur'] = stereo(norm(mu * env_ad(n, 0.3, 0.7, 1.0), 0.32))
t = t_(1.2); sr_ = bp(rng.normal(0, 1, len(t)), 120, 600) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * t)) * env_ad(len(t), 0.3, 0.7, 1)
S['strain'] = stereo(norm(sr_, 0.3))
ck = np.zeros(int(2.8 * SR))
for i in range(22):
    a = int(i * 0.125 * SR); tt_ = t_(0.03); c = np.sin(2 * np.pi * (3200 if i % 2 else 2400) * tt_) * np.exp(-tt_ * 160); ck[a:a + len(c)] += c
S['clock'] = stereo(norm(ck, 0.3))

for k, v in S.items(): wavfile.write(os.path.join(OUT, 'sfx', f'sfx_{k}.wav'), SR, (v * 32767).astype(np.int16))

# ---- SFX track (single layer) ----
N = int(DUR * SR) + SR
sfx = np.zeros((N, 2))
for c in P['sfx']:
    s = S[c['name']] * c['gain']; a = int(c['t'] * SR); e = min(N, a + len(s)); sfx[a:e] += s[:e - a]
sfx *= 0.55 * 0.25  # ~ -12 dB: sits under the voice
# ---- music bed: cool minor ambient (D minor colour), 84 bpm ----
bpm = 84; beat = 60 / bpm; bar = 4 * beat
def midi(m): return 440 * 2 ** ((m - 69) / 12)
chords = [[50, 57, 60, 64, 65], [46, 53, 57, 62, 65], [43, 50, 53, 58, 62], [45, 52, 55, 59, 64]]  # Dm9, Bbmaj7(9), Gm9, Asus-ish
tt = t_(DUR + 1)
music = np.zeros((len(tt), 2))
def pad_voice(freq, n):
    t = np.arange(n) / SR; y = np.zeros(n)
    for det in (-0.12, 0.0, 0.11):
        for h, amp in ((1, 1), (2, 0.35), (3, 0.15), (4, 0.06)):
            y += amp * np.sin(2 * np.pi * freq * h * (1 + det / 100) * t + rng.uniform(0, 6.28))
    return y
seg = 2 * bar; nseg = int(np.ceil((DUR + 1) / seg))
for i in range(nseg):
    ch = chords[i % 4]; a = int(i * seg * SR); n = int((seg + 1.5) * SR)
    e = np.ones(n); A = int(1.2 * SR); R = int(1.5 * SR); e[:A] = np.linspace(0, 1, A) ** 1.5; e[-R:] = np.linspace(1, 0, R) ** 1.5
    v = sum(pad_voice(midi(m), n) for m in ch) * e * 0.05
    v = lp(v, 1400)
    e2 = min(len(tt), a + n); music[a:e2, 0] += v[:e2 - a]; music[a:e2, 1] += v[:e2 - a] * 0.96
    # soft plucked arpeggio, 8th notes
    arp = [ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[4] + 12, ch[3] + 12, ch[2] + 12, ch[4], ch[3] + 12]
    for j in range(int(seg / (beat / 2))):
        m = arp[j % len(arp)]; s0 = a + int(j * beat / 2 * SR); nn = int(0.9 * SR); tp = np.arange(nn) / SR
        pl = (np.sin(2 * np.pi * midi(m) * tp) + 0.3 * np.sin(4 * np.pi * midi(m) * tp)) * np.exp(-tp * 5) * 0.035 * (1 if j % 2 == 0 else 0.7)
        pan = 0.35 if j % 2 else -0.35; e3 = min(len(tt), s0 + nn)
        if e3 <= s0: continue
        music[s0:e3, 0] += pl[:e3 - s0] * np.cos((pan + 1) * np.pi / 4); music[s0:e3, 1] += pl[:e3 - s0] * np.sin((pan + 1) * np.pi / 4)
# low drone
dr = np.sin(2 * np.pi * midi(38) * tt) * 0.04 + np.sin(2 * np.pi * midi(26) * tt) * 0.03
music += np.stack([dr, dr], 1)
# reverb (FFT convolution with decaying noise IR)
irn = int(2.6 * SR); ir = rng.normal(0, 1, (irn, 2)) * np.exp(-np.arange(irn) / SR * 2.4)[:, None]; ir = lp(ir.T, 5000).T
wet = np.stack([signal.fftconvolve(music[:, c], ir[:, c])[:len(tt)] for c in range(2)], 1)
music = music * 0.6 + norm(wet, np.max(np.abs(music))) * 0.55
fi = int(2.0 * SR); fo = int(2.5 * SR); music[:fi] *= np.linspace(0, 1, fi)[:, None]
endN = int(DUR * SR); music[endN - fo:endN] *= np.linspace(1, 0, fo)[:, None]; music[endN:] = 0
music = norm(music, 0.5)[:N] if len(music) >= N else np.pad(norm(music, 0.5), ((0, N - len(music)), (0, 0)))

# ---- voiceover (decode only for ducking + preview mix; original file copied untouched) ----
vo_src = sys.argv[1]
shutil.copyfile(vo_src, os.path.join(OUT, 'voiceover.mp3'))
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', vo_src, '-f', 's16le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
vo = np.frombuffer(raw, np.int16).reshape(-1, 2).astype(np.float64) / 32768
vo = np.pad(vo, ((0, max(0, N - len(vo))), (0, 0)))[:N]
# music level under voice: gentle duck (-5 dB while speaking)
envv = lp(np.abs(vo[:, 0]), 6); envv = envv / (np.max(envv) or 1)
duck = 1 - 0.44 * np.clip(envv * 6, 0, 1); duck = lp(duck, 3)
music_d = music * 0.42 * 0.32 * duck[:, None]  # ~ -14 dB under voice
L = int(DUR * SR)
wavfile.write(os.path.join(OUT, 'music_bed.wav'), SR, (np.clip(music_d[:L], -1, 1) * 32767).astype(np.int16))
wavfile.write(os.path.join(OUT, 'sfx_track.wav'), SR, (np.clip(sfx[:L], -1, 1) * 32767).astype(np.int16))
mix = vo[:L] + music_d[:L] + sfx[:L]
pk = np.max(np.abs(mix)); mix = mix / pk * 0.95 if pk > 0.95 else mix
wavfile.write(os.path.join(ROOT, 'build', 'preview_mix.wav'), SR, (mix * 32767).astype(np.int16))
print('audio done; vo peak', np.max(np.abs(vo)), 'mix peak', pk)
