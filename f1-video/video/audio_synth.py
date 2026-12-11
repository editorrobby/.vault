"""Synthesizes the music stems and SFX for 'The F1 Boom'.
All files are full length (26.5 s, 48 kHz stereo) and start at 0, so in After Effects
every layer just sits at the start of the comp and lines up automatically.
"""
import numpy as np, os, sys
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000
DUR = 26.5
N = int(SR * DUR)
OUT = sys.argv[1] if len(sys.argv) > 1 else "audio"
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(11)

BEAT = 10.82 / 24          # 133.09 BPM: downbeats on 1.50 s (lights out) and 12.32 s (the drop)
BAR = BEAT * 4
G0 = 1.5 - 4 * BAR         # grid origin so 1.5 s is a bar line


def buf(): return np.zeros(N)
def tt(n): return np.arange(n) / SR
def sec(x): return int(round(x * SR))


def place(dst, sig, t0, gain=1.0):
    i = sec(t0)
    if i >= N: return
    j = min(N, i + len(sig))
    if i < 0:
        sig = sig[-i:]; i = 0; j = min(N, len(sig))
    dst[i:j] += sig[: j - i] * gain


def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)
def noise(n): return rng.standard_normal(n)
def env_exp(n, dec): return np.exp(-tt(n) / dec)


def adsr(n, a=0.005, r=0.05):
    e = np.ones(n); na = max(1, sec(a)); nr = max(1, sec(r))
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def saw_f(freqs):  # freqs: per-sample frequency array
    ph = np.cumsum(freqs) / SR
    return 2 * (ph - np.floor(ph + 0.5))


def saw(f, n, detune=0.0): return saw_f(np.full(n, f * (1 + detune)))


def svf_lp_sweep(x, cut, q=0.7):
    """time-varying lowpass (state variable filter); cut = per-sample cutoff array"""
    y = np.zeros_like(x); low = band = 0.0
    fc = 2 * np.sin(np.pi * np.clip(cut, 20, SR / 6) / SR); damp = 1 / q
    for i in range(len(x)):
        f = fc[i]
        low += f * band
        high = x[i] - low - damp * band
        band += f * high
        y[i] = low
    return y


def note(m): return 440 * 2 ** ((m - 69) / 12)


# ----------------------------------------------------------------- drum voices
def kick(dec=0.38, punch=1.0):
    n = sec(dec * 1.6); t = tt(n)
    f = 45 + 110 * np.exp(-t / 0.045)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, dec)
    click = hp(noise(sec(0.006)), 2000) * 0.35 * punch
    s[:len(click)] += click
    return np.tanh(s * 1.6)


def snare():
    n = sec(0.3)
    nz = bp(noise(n), 1200, 7000) * env_exp(n, 0.13)
    tone = np.sin(2 * np.pi * 190 * tt(n)) * env_exp(n, 0.06)
    return nz * 0.8 + tone * 0.6


def clap():
    n = sec(0.25); s = np.zeros(n)
    for d in (0, 0.011, 0.022):
        m = sec(0.2); e = bp(noise(m), 900, 4000) * env_exp(m, 0.05 if d < 0.02 else 0.12)
        s[sec(d):sec(d) + m] += e[: n - sec(d)]
    return s * 0.6


def hat(open_=False):
    n = sec(0.25 if open_ else 0.06)
    return hp(noise(n), 7000, 4) * env_exp(n, 0.09 if open_ else 0.018)


# ----------------------------------------------------------------- stems
drums, bass, synth = buf(), buf(), buf()

# --- intro drone 0-1.5 and M1 pad: D minor
def pad_chord(midis, t0, t1, cut=900, gain=0.12, att=0.4):
    n = sec(t1 - t0); s = np.zeros(n)
    for m in midis:
        for d in (-0.006, 0, 0.007):
            s += saw(note(m), n, d)
    s = lp(s, cut, 2) / (len(midis) * 3)
    e = np.minimum(1, tt(n) / att) * np.minimum(1, (t1 - t0 - tt(n)) / 0.25).clip(0, 1)
    place(synth, s * e * gain, t0)


pad_chord([38, 50, 57], 0.0, 1.5, cut=500, gain=0.5, att=1.2)          # drone swell under lights
place(bass, np.sin(2 * np.pi * note(26) * tt(sec(1.5))) * np.linspace(0, .35, sec(1.5)), 0)

# --- M1 (1.5 - 7.3): pulse kick quarters, 8th-note filtered bass on D, hats from bar 2, pad
for b in range(4):                    # bars starting 1.5, 3.30, 5.11, 6.91
    bt = 1.5 + b * BAR
    for q in range(4):
        t = bt + q * BEAT
        if t < 7.3:
            place(drums, kick(0.3, .6), t, 0.55)
            if b >= 1:
                place(drums, hat(), t + BEAT / 2, 0.22)
    for e8 in range(8):
        t = bt + e8 * BEAT / 2
        if t < 7.25:
            n = sec(BEAT / 2 * 0.9)
            s = lp(saw(note(38), n) + 0.5 * saw(note(26), n), 380) * adsr(n, 0.003, 0.03)
            place(bass, s, t, 0.35)
pad_chord([50, 53, 57], 1.5, 7.3, cut=700, gain=0.35, att=1.0)

# --- M2 (7.3 - 11.5): heartbeat kick (lub-dub), dark low pad, quiet clock ticks; near silence after "sport"
for b in range(4):
    bt = 6.91 + b * BAR
    for off, g in ((0, .7), (BEAT * 0.55, .45), (BEAT * 2, .7), (BEAT * 2.55, .45)):
        t = bt + off
        if 7.3 <= t < 10.9:
            place(drums, lp(kick(0.25, 0.2), 300), t, g)
for i in range(int((10.9 - 7.3) / (BEAT / 2))):
    t = 7.3 + i * BEAT / 2
    n = sec(0.02); place(drums, bp(noise(n), 3000, 6000) * env_exp(n, 0.004), t, 0.10)
pad_chord([38, 45, 50, 53], 7.3, 11.1, cut=350, gain=0.45, att=0.3)

# --- BUILD (11.5 - 12.32): tonal saw rise D3 -> D4 + accelerating snare roll (no noise whoosh)
n = sec(12.32 - 11.5); t = tt(n)
rise = saw_f(note(50) * 2 ** (t / (12.32 - 11.5))) + saw_f(note(57) * 2 ** (t / (12.32 - 11.5)))
rise = lp(rise, 2500) * (t / t[-1]) ** 1.5 * 0.18
place(synth, rise, 11.5)
tr = 11.5; step = BEAT / 2
while tr < 12.30:
    place(drums, snare(), tr, 0.15 + 0.35 * (tr - 11.5) / 0.82)
    tr += step; step = max(BEAT / 8, step * 0.78)

# --- M3 (12.32 - 23.14): the drop. Dm - Bb - F - C, kick 4/4, clap 2 & 4, 16th hats, driving bass, arp lead
CH = [(38, [62, 65, 69]), (34, [58, 62, 65]), (41, [60, 65, 69]), (36, [60, 64, 67])]
for b in range(6):
    bt = 12.32 + b * BAR
    root, tones = CH[b % 4]
    for q in range(4):
        place(drums, kick(0.36, 1.0), bt + q * BEAT, 0.9)
        if q in (1, 3):
            place(drums, clap(), bt + q * BEAT, 0.75); place(drums, snare(), bt + q * BEAT, 0.35)
    for s16 in range(16):
        t = bt + s16 * BEAT / 4
        place(drums, hat(open_=(s16 % 4 == 2)), t, 0.28 if s16 % 2 else 0.16)
        # bass: 16ths, octave jump on the 'e' of 2 and 4
        m = root + (12 if s16 in (6, 14) else 0)
        nn = sec(BEAT / 4 * 0.85)
        sb = saw(note(m), nn) + 0.6 * saw(note(m), nn, 0.004)
        sb = np.tanh(lp(sb, 700) * 2.0) * adsr(nn, 0.002, 0.02) * (1.0 if s16 % 4 == 0 else 0.75)
        place(bass, sb, t, 0.42)
        # arp lead (the "engine" voice): chord tones up an octave, gated 16ths
        m2 = tones[s16 % 3] + (12 if s16 >= 8 else 0)
        n2 = sec(BEAT / 4 * 0.6)
        fl = np.full(n2, note(m2)) * (1 + 0.03 * np.exp(-tt(n2) / 0.01))      # tiny pitch "bite"
        sl = lp(saw_f(fl) + 0.5 * saw_f(fl * 1.005), 3200) * adsr(n2, 0.002, 0.02)
        place(synth, sl, t, 0.10)
    pad_chord(tones, bt, bt + BAR, cut=1600, gain=0.22, att=0.05)
    # gear-shift motif every 2 bars: quick rising saw "rev" (tonal, not a whoosh)
    if b % 2 == 1:
        n3 = sec(BEAT * 1.0); t3 = tt(n3)
        g = saw_f(note(62) * (1 + 0.9 * t3 / t3[-1])) * np.linspace(0, 1, n3) ** 2
        place(synth, lp(g, 3000) * 0.12, bt + BAR - BEAT)

# --- M4 (23.14 - 26.5): breakdown, then final hit at lights out (26.0)
pad_chord([50, 53, 57, 62], 23.14, 26.0, cut=900, gain=0.4, att=0.1)
place(bass, np.sin(2 * np.pi * note(26) * tt(sec(2.86))) * np.linspace(.4, .2, sec(2.86)), 23.14)
for i in range(4):
    place(drums, hat(), 23.14 + i * BEAT, 0.12)
n = sec(0.5); place(synth, lp(sum(saw(note(m), n, d) for m in (38, 50, 57, 62) for d in (-.006, .006)), 2000) * env_exp(n, .35) * 0.12, 26.0)
place(drums, kick(0.9, 1.2), 26.0, 1.0)

# ----------------------------------------------------------------- SFX (each its own file)
SFX = {}
def sfx(name):
    SFX[name] = buf(); return SFX[name]

def beep(f=1000, d=0.12):
    n = sec(d); return np.sin(2 * np.pi * f * tt(n)) * adsr(n, .003, .02)

def thump(d=0.6, f0=90, f1=35):
    n = sec(d); t = tt(n)
    s = np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / .08)) / SR) * env_exp(n, d / 3)
    return np.tanh(s * 1.5)

def engine(rpm, gain=1.0):
    """V6 hybrid-style engine: firing freq = rpm/60*3, harmonics + rasp + burble"""
    f = rpm / 60 * 3
    ph = np.cumsum(f * (1 + 0.004 * rng.standard_normal(len(f)).cumsum() / 300)) / SR
    s = np.zeros(len(f))
    for h, a in ((1, 1), (2, .6), (3, .45), (4, .3), (6, .2), (8, .12)):
        s += a * np.sin(2 * np.pi * h * ph + h)
    s += 0.25 * (2 * (ph * 0.5 % 1) - 1)                                  # rasp
    s *= 1 + 0.25 * np.sin(2 * np.pi * ph * 0.5)                         # burble
    s = np.tanh(s * 1.4) + 0.08 * hp(noise(len(f)), 3000)
    return lp(s, 6000) * gain

def ramp(n, pts):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    return np.interp(tt(n), xs, ys)

# lights: one beep while lit, thump on lights out (1.35)
s = sfx("01_start_beeps");     place(s, beep(1000, .14), 0.2, .5)
for i in range(5): place(s, beep(1000, .1), 25.35 + i * .12, .45)
s = sfx("02_lights_out_thump"); place(s, thump(.7), 1.35, .9); place(s, thump(1.0, 70, 28), 26.0, 1.0)

# engine: idle -> rev on "limit" (SH02); launch + wheelspin on the drop (SH07)
s = sfx("03_engine")
n = sec(2.6); rpm = ramp(n, [(0, 9000), (.68, 12000), (.72, 10300), (1.48, 12000), (1.52, 10500), (2.1, 12000), (2.14, 10700), (2.6, 12200)])   # gear shifts at 2.2 / 3.0 / 3.62 s
e = engine(rpm) * ramp(n, [(0, 0), (.15, .45), (2.0, .5), (2.2, .75), (2.45, .55), (2.6, 0)])
place(s, e, 1.5, .3)
n = sec(1.4); rpm = ramp(n, [(0, 7000), (.12, 12500), (.5, 9500), (.6, 12000), (1.4, 12600)])
e = engine(rpm) * ramp(n, [(0, 0), (.03, 1), (1.0, .7), (1.4, 0)])
spin = bp(noise(n), 1800, 4200) * ramp(n, [(0, 0), (.05, .35), (.7, .2), (1.0, 0)])     # wheelspin squeal texture
place(s, e + spin, 12.32, .38)

# counter ticks (SH03)
s = sfx("04_counter_ticks")
for i in range(18):
    n = sec(.012); place(s, bp(noise(n), 2500, 8000) * env_exp(n, .003), 4.64 + i * (5.35 - 4.64) / 18, .5)

# water drips (SH03)
s = sfx("05_scan_blips")   # body scan: soft scanner tone during the sweep + a blip per callout / footage box
n = sec(1.2); t = tt(n)
place(s, (np.sin(2 * np.pi * 220 * t) + .3 * np.sin(2 * np.pi * 440 * t)) * (1 + .3 * np.sin(2 * np.pi * 12 * t)) * ramp(n, [(0, 0), (.1, 1), (1.05, 1), (1.2, 0)]) * .12, 4.2)
for b0, f in ((4.45, 1320), (4.7, 1480), (5.68, 1760), (6.1, 1180)):
    n = sec(.09); place(s, np.sin(2 * np.pi * f * tt(n)) * env_exp(n, .025), b0, .3)

# heartbeat (SH03 end)
s = sfx("06_heartbeat")
for hb in (5.9, 6.6):
    place(s, lp(kick(.2, 0), 180), hb, .7); place(s, lp(kick(.18, 0), 180), hb + .22, .45)

# typewriter + paper stamps (SH04), news print stamp (SH11)
s = sfx("07_typewriter")
for i in range(11):
    n = sec(.03); place(s, bp(noise(n), 1500, 6000) * env_exp(n, .006) + np.sin(2 * np.pi * 2200 * tt(n)) * env_exp(n, .004) * .3, 7.56 + i * .031 + rng.uniform(0, .008), .45)
s = sfx("08_paper_stamps")
for st in (7.94, 8.88, 20.6):
    n = sec(.35); place(s, thump(.35, 120, 50) * .8 + bp(noise(n), 400, 3000) * env_exp(n, .05) * .5, st, .7)

# ECG (SH05): two beeps, then flatline from ~10.15 s, fading by 11.45
s = sfx("09_ecg")
place(s, beep(1050, .12), 9.99, .35); place(s, beep(1050, .12), 10.12, .35)
n = sec(1.3); place(s, np.sin(2 * np.pi * 1050 * tt(n)) * ramp(n, [(0, 0), (.02, 1), (1.1, 1), (1.3, 0)]), 10.15, .3)

# timeline clock ticks accelerating (SH06)
s = sfx("10_clock_ticks")
tk, stp = 11.5, .16
while tk < 12.3:
    n = sec(.02); place(s, bp(noise(n), 3000, 9000) * env_exp(n, .004) + np.sin(2 * np.pi * 3500 * tt(n)) * env_exp(n, .003) * .4, tk, .4)
    tk += stp; stp = max(.035, stp * .8)

# drop impact (SH07)
s = sfx("11_impact")
n = sec(1.2); place(s, thump(1.2, 110, 32) + lp(noise(n), 1200) * env_exp(n, .06) * .4, 12.32, 1.0)

# map pings + camera shutters (SH08)
s = sfx("12_map_pings")
for i in range(9):
    n = sec(.18); f = note(81 + [0, 3, 5, 7, 10, 12, 15, 17, 19][i])
    place(s, np.sin(2 * np.pi * f * tt(n)) * env_exp(n, .05), 13.55 + i * .12, .18)
s = sfx("13_camera_shutter")
for sh in (14.33, 15.0):
    for d in (0, .045):
        n = sec(.03); place(s, bp(noise(n), 1500, 7000) * env_exp(n, .006), sh + d, .5)

# timing tower clicks (SH09), cash register (SH09)
s = sfx("14_tower_clicks")
for i in range(5):
    n = sec(.02); place(s, bp(noise(n), 2000, 6000) * env_exp(n, .004), 16.4 + i * .06, .4)
for sw in (17.52, 17.75):
    n = sec(.05); place(s, np.sin(2 * np.pi * 1600 * tt(n)) * env_exp(n, .012), sw, .3)
s = sfx("15_cash_ching")
n = sec(1.0); t = tt(n)
bell = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / dcy) for f, a, dcy in ((2093, 1, .5), (2637, .7, .35), (3520, .5, .25), (5274, .3, .15)))
drawer = thump(.25, 150, 60) * .5
place(s, bell * .25, 18.04 + .04); place(s, drawer, 18.04, .6)
for d in (0, .025):
    m = sec(.03); place(s, bp(noise(m), 2000, 6000) * env_exp(m, .005), 18.04 + d, .4)

# soft data thuds / logo slams (SH10-12)
s = sfx("16_soft_hits")
for h in (18.96, 21.96, 24.1, 24.3):
    place(s, thump(.3, 140, 60), h, .4)

# pen scratch: contract line (SH10) + strike-through (SH12)
s = sfx("17_pen_scratch")
for t0, d in ((19.4, .6), (23.9, .2)):
    n = sec(d); g = (np.abs(np.sin(2 * np.pi * 9 * tt(n))) ** .5)
    place(s, bp(noise(n), 2500, 7000) * g * ramp(n, [(0, 0), (.02, 1), (d - .03, 1), (d, 0)]), t0, .12)

# highlighter tick (SH11)
s = sfx("18_marker_tick")
n = sec(.05); place(s, bp(noise(n), 1500, 5000) * env_exp(n, .01), 20.62, .4)

# team radio beep (SH12)
s = sfx("19_radio_beep")
n = sec(.09); bb = np.concatenate([np.sin(2 * np.pi * 1400 * tt(n)), np.sin(2 * np.pi * 1000 * tt(n))]) * .5
place(s, bb, 23.45); m = sec(.4); place(s, bp(noise(m), 500, 3500) * env_exp(m, .12) * .15, 23.45 + .18)

# ----------------------------------------------------------------- write
def write(name, mono, gain, width=0.0):
    x = mono * gain
    L = x.copy(); R = x.copy()
    if width:
        d = sec(0.011); R = np.concatenate([np.zeros(d), x[:-d]]) * 1.0; L = x
        L, R = (L + R * width) / (1 + width), (R + L * width) / (1 + width)
    st = np.stack([L, R], 1)
    wavfile.write(os.path.join(OUT, name + ".wav"), SR, (np.clip(st, -1, 1) * 32767).astype(np.int16))
    return st

# music sits ~10-14 dB under the voiceover; +7 dB lift where there is no VO (cold open, update card)
lift = np.interp(tt(N), [0, 1.4, 1.75, 23.0, 23.4, DUR], [2.2, 2.2, 1, 1, 2.2, 2.2])
stems = {}
stems["MUSIC_drums"] = write("MUSIC_drums", drums * lift, 0.16 * 10 ** (-14.3 / 20))
stems["MUSIC_bass"] = write("MUSIC_bass", bass * lift, 0.22 * 10 ** (-12.5 / 20))
stems["MUSIC_synths"] = write("MUSIC_synths", synth * lift, 0.30 * 10 ** (-0.6 / 20), width=0.35)
LOUD = {"02_lights_out_thump", "11_impact", "03_engine"}
for k, v in SFX.items():
    stems["SFX_" + k] = write("SFX_" + k, v, 0.30 if k in LOUD else 0.20)
for k, v in stems.items():
    pk = np.abs(v).max()
    print(f"{k:28s} peak {20*np.log10(pk+1e-9):6.1f} dB")
