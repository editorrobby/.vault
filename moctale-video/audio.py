# Synthesises the music bed + sound design for the Moctale intro (48 kHz stereo WAV).
import numpy as np, wave, sys
from scipy import signal
SR=48000; DUR=17.5; N=int(SR*DUR)
rng=np.random.default_rng(3)
L=np.zeros(N); Rr=np.zeros(N)
def add(x,t0,gain=1.0,pan=0.0):
    i=int(t0*SR); x=x[:max(0,N-i)]
    l=np.cos((pan+1)*np.pi/4); r=np.sin((pan+1)*np.pi/4)
    L[i:i+len(x)]+=x*gain*l*1.414; Rr[i:i+len(x)]+=x*gain*r*1.414
def tt(d): return np.arange(int(d*SR))/SR
def env(d,a=0.01,r=0.2,curve=1):
    t=tt(d); e=np.minimum(1,t/max(a,1e-4))*np.clip((d-t)/max(r,1e-4),0,1)**curve; return e
def lp(x,fc,order=2): b,a=signal.butter(order,fc/(SR/2),'low'); return signal.lfilter(b,a,x)
def hp(x,fc,order=2): b,a=signal.butter(order,fc/(SR/2),'high'); return signal.lfilter(b,a,x)
def bp(x,f1,f2): b,a=signal.butter(2,[f1/(SR/2),f2/(SR/2)],'band'); return signal.lfilter(b,a,x)
def mtof(m): return 440*2**((m-69)/12)

# ---------------- music ----------------
BPM=100; beat=60/BPM; bar=4*beat
chords=[[53,57,60,64],[52,55,59,62],[50,53,57,60,64],[48,52,55,59]]  # Fmaj7 Em7 Dm9 Cmaj7
def pad_note(f,d):
    t=tt(d); x=np.zeros_like(t)
    for det in (-0.12,0,0.11):
        ff=f*2**(det/12)
        for h in range(1,9): x+=np.sin(2*np.pi*ff*h*t+rng.random()*6.28)/h**1.3
    x=lp(x,1800)
    return x*env(d,a=0.6,r=0.9)
pad=np.zeros(N)
t=0.0;k=0
while t<DUR:
    d=min(bar+0.6,DUR-t)
    for m in chords[k%4]: 
        x=pad_note(mtof(m),d); i=int(t*SR); pad[i:i+len(x)]+=x[:N-i]*0.045
    bass=pad_note(mtof(chords[k%4][0]-12),d); i=int(t*SR); pad[i:i+len(bass)]+=lp(bass,300)[:N-i]*0.06
    t+=bar;k+=1
# pad swell automation: quieter in scene 1, opens up in cosmos
tv=np.arange(N)/SR
auto=np.interp(tv,[0,0.5,4.6,5.4,10.4,10.9,15.9,16.2,17.5],[0,.55,.65,1,1,.8,.9,1.15,1.0])
pad*=auto
add(pad,0,1.0,-0.15); add(pad,0.012,1.0,0.15)  # tiny haas widening

# arpeggio pluck (from cosmos onwards)
def pluck(f,d=0.5):
    t=tt(d); x=(np.sin(2*np.pi*f*t)+0.35*np.sin(2*np.pi*2*f*t)+0.15*np.sin(2*np.pi*3*f*t))*np.exp(-t*7)
    return x*env(d,a=0.003,r=0.1)
arp_t=5.4; step=beat/2; idx=0
while arp_t<DUR-0.4:
    k=int(arp_t//bar)%4; ch=chords[k]; m=ch[[0,2,1,3,2,1,3,2][idx%8]%len(ch)]+12
    g=0.05 if arp_t<10.6 else 0.06
    add(pluck(mtof(m)),arp_t,g,0.35*np.sin(idx*1.3)); arp_t+=step; idx+=1
# simple pluck motif in scene 1 (sparse)
for i,tm in enumerate([1.0,1.6,2.2,2.95,3.55,4.15]):
    add(pluck(mtof([72,76,74,71,72,67][i]),0.7),tm,0.05,0.0)

# drums from the warp onwards
def kick():
    t=tt(0.45); f=50+120*np.exp(-t*30); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-t*7)*env(0.45,a=0.002,r=0.05)
def hat(d=0.07):
    x=hp(rng.standard_normal(int(d*SR)),7000); return x*np.exp(-tt(d)*55)
def snap():
    d=0.25; x=bp(rng.standard_normal(int(d*SR)),1200,5000)*np.exp(-tt(d)*22)
    return x+0.4*np.sin(2*np.pi*190*tt(d))*np.exp(-tt(d)*30)
bt=5.4; n=0
while bt<15.3:
    if n%4 in (0,) or (n%8==6): add(kick(),bt,0.5)
    if n%4==2: add(snap(),bt,0.16,0.05)
    add(hat(),bt+beat/2,0.05,0.3); add(hat(0.04),bt,0.025,-0.3)
    bt+=beat; n+=1

# ---------------- sound design ----------------
def whoosh(d=0.8,f0=300,f1=3000,peak=0.6):
    n=int(d*SR); x=rng.standard_normal(n); t=tt(d)
    fc=f0*(f1/f0)**(t/d)
    y=np.zeros(n); blk=480
    for s in range(0,n,blk):
        c=fc[s]; lo=max(60,c*0.5); hi=min(20000,c*1.6)
        b,a=signal.butter(2,[lo/(SR/2),hi/(SR/2)],'band'); y[s:s+blk]=signal.lfilter(b,a,x[s:s+blk])
    e=np.where(t<d*peak,(t/(d*peak))**2,((d-t)/(d*(1-peak)))**1.5)
    return lp(y,8000)*e
def pop(f=600,d=0.18):
    t=tt(d); fr=f*(1+1.2*np.exp(-t*40)); return np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*22)
def blip(f=1200,d=0.12):
    t=tt(d); return (np.sin(2*np.pi*f*t)+0.3*np.sin(2*np.pi*f*1.5*t))*np.exp(-t*30)
def boom(d=1.6):
    t=tt(d); f=38+70*np.exp(-t*9); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.8)
    nz=lp(rng.standard_normal(len(t)),900)*np.exp(-t*6)*0.5
    return (x+nz)*env(d,a=0.004,r=0.4)
def riser(d=1.2):
    t=tt(d); x=whoosh(d,200,9000,peak=0.97)
    tone=np.sin(2*np.pi*np.cumsum(200+900*(t/d)**2)/SR)*(t/d)**2*0.25
    return x+tone
def shimmer(d=2.2):
    t=tt(d); x=np.zeros_like(t)
    for m in (84,88,91,95,96,100):
        x+=np.sin(2*np.pi*mtof(m)*t+rng.random()*6)*np.exp(-t*(1.5+rng.random()))
    return x*env(d,a=0.01,r=0.6)/6
def boing(d=0.35):
    t=tt(d); f=300+250*np.sin(t*40)*np.exp(-t*8)+200*t; return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*9)

add(pop(520),0.36,0.35)                       # mascot appears
add(blip(1500),2.45,0.12,0.4); add(blip(1300),2.70,0.10,-0.4)   # emoji pops
add(blip(1700),3.95,0.12,0.4); add(blip(900),4.10,0.10,-0.4)
add(boing(),3.82,0.12)                         # "date?" bump
add(riser(1.15),4.25,0.33)                     # into the warp
add(boom(),5.32,0.55)                          # warp impact
add(whoosh(0.9,250,4000),4.95,0.25,-0.6)        # netflix dash
add(whoosh(0.9,250,4000),6.45,0.25,0.6)         # prime dash
add(whoosh(0.9,200,3500),7.9,0.25,0.0)          # anime dash
add(riser(0.9)[::-1]*0.8,10.2,0.25)             # reverse swell into zoom-out
add(whoosh(1.1,3000,200,peak=0.3),10.55,0.22)   # pull back
add(blip(1600),11.05,0.12)                      # lightbulb
add(whoosh(0.7,300,2500),11.45,0.22,0.0)        # phone rises
add(boing(),11.75,0.1,-0.5)                     # mascot hop
for i in range(6): add(whoosh(0.45,500,5000,peak=0.75),11.75+i*0.11,0.12,np.sin(i*2.1)*0.7)
for i in range(6): add(blip(900+i*90,0.06),12.95+i*0.11,0.05,np.sin(i*2.1)*0.5)   # tiles snap in
add(whoosh(0.8,4000,300,peak=0.4),15.2,0.2)     # collapse into card
add(boing(),15.45,0.1)
add(riser(0.6),15.45,0.18)
add(boom(1.3),16.05,0.4)
add(shimmer(),16.08,0.45)
add(pop(800),16.15,0.15,0.3); add(pop(950),16.25,0.12,-0.3)

# ---------------- master ----------------
st=np.stack([L,Rr],1)
st=np.tanh(st*1.15)/np.tanh(1.15)
fade=np.ones(N); fi=int(0.3*SR); fade[:fi]=np.linspace(0,1,fi)
st*=fade[:,None]
st=st/np.max(np.abs(st))*0.89
out=sys.argv[1] if len(sys.argv)>1 else 'audio.wav'
with wave.open(out,'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype(np.int16).tobytes())
print('wrote',out)
