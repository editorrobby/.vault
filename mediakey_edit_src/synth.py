import numpy as np, wave
SR=48000; DUR=60.5; N=int(SR*DUR)
L=np.zeros(N); R=np.zeros(N)
BPM=120; B=60/BPM; OFF=1.0  # beat grid: t = OFF + k*B
rng=np.random.default_rng(7)
def add(sig,t,gain=1.0,pan=0.0):
    i=int(t*SR); 
    if i>=N: return
    s=sig[:N-i]*gain
    L[i:i+len(s)]+=s*np.sqrt(0.5*(1-pan)); R[i:i+len(s)]+=s*np.sqrt(0.5*(1+pan))
def env(n,a,d):  # attack, exp decay
    t=np.arange(n)/SR; e=np.exp(-t/d); na=int(a*SR)
    if na>0: e[:na]*=np.linspace(0,1,na)
    return e
def kick():
    n=int(0.45*SR); t=np.arange(n)/SR
    f=48+140*np.exp(-t/0.035); ph=2*np.pi*np.cumsum(f)/SR
    s=np.sin(ph)*env(n,0.001,0.16); s+=0.25*np.sin(ph*2)*env(n,0,0.02)
    return np.tanh(2.2*s)*0.9
def clap():
    n=int(0.3*SR); nz=rng.standard_normal(n)
    from_ = np.convolve(nz,np.ones(6)/6,'same')- np.convolve(nz,np.ones(40)/40,'same')
    e=env(n,0.001,0.09); 
    for d in (0.012,0.024): k=int(d*SR); e[k:]+=0.6*env(n-k,0,0.015)
    t=np.arange(n)/SR
    return (from_*e*1.6 + 0.3*np.sin(2*np.pi*190*t)*env(n,0,0.04))
def hat(open_=False):
    n=int((0.22 if open_ else 0.06)*SR); nz=rng.standard_normal(n)
    hp=nz-np.convolve(nz,np.ones(4)/4,'same')
    return hp*env(n,0.0005,0.07 if open_ else 0.014)*0.5
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/SR); y=np.zeros_like(x); p=0.0
    for i in range(len(x)): p=(1-a)*x[i]+a*p; y[i]=p
    return y
def saw(f,n,det=0.0):
    t=np.arange(n)/SR; out=0
    for d in (-det,0,det): out=out+(2*((t*f*(1+d))%1)-1)
    return out/3
def note(m): return 440*2**((m-69)/12)
# progression A minor: Am F Dm Em (1 bar each = 4 beats = 2s)
prog=[(57,[57,60,64,69]),(53,[53,57,60,65]),(50,[50,53,57,62]),(52,[52,55,59,64])]
K=kick(); C=clap(); H=hat(); HO=hat(True)
def sec(t):
    if t<1.0: return "intro"
    if t<11: return "A"
    if t<15: return "break"
    if t<17: return "build"
    if t<23: return "B"
    if t<25: return "build2"
    if t<46.5: return "C"
    if t<47: return "stop"
    if t<53: return "B"
    if t<55: return "break"
    return "outro"
# pads (one per bar), using block lowpass via cheap one-pole on numpy (vectorized w/ lfilter-like)
from numpy.lib.stride_tricks import sliding_window_view
def lp_fast(x,fc):
    # 2x one-pole via recursive formula using scipy-free loop in chunks
    a=np.exp(-2*np.pi*fc/SR); y=np.empty_like(x); p=0.0
    import itertools
    for i,v in enumerate(x): p+= (1-a)*(v-p); y[i]=p
    return y
bars=[OFF-2+2*k for k in range(32)]
padbuf=np.zeros(N)
for bi,bt in enumerate(bars):
    if bt>=DUR: break
    root,ch=prog[bi%4]
    s=sec(max(bt,0)); n=int(2.0*SR)
    sig=sum(saw(note(m),n,0.004) for m in ch)/len(ch)
    e=np.minimum(1,np.arange(n)/(0.08*SR))*np.minimum(1,(n-np.arange(n))/(0.15*SR))
    g={"intro":0.5,"A":0.32,"break":0.45,"build":0.35,"B":0.3,"build2":0.3,"C":0.3,"stop":0.0,"outro":0.45}[s]
    i=int(max(bt,0)*SR); seg=(sig*e*g)[: N-i] if bt>=0 else (sig*e*g)[int(-bt*SR):]
    padbuf[i:i+len(seg)]+=seg
# filter pad: cutoff automation
cut=np.full(N,1400.0); t=np.arange(N)/SR
cut[(t>=11)&(t<15)]=700; m=(t>=15)&(t<17); cut[m]=700+ (t[m]-15)/2*2600
m=(t>=23)&(t<25); cut[m]=900+(t[m]-23)/2*2500
cut[t>=55]=np.maximum(400,1400-(t[t>=55]-55)*200)
# time-varying one-pole in chunks
y=np.empty(N); p=0.0
step=256
for i in range(0,N,step):
    a=np.exp(-2*np.pi*cut[i]/SR); blk=padbuf[i:i+step]
    # closed form recursion approx per block
    out=np.empty_like(blk)
    for j,v in enumerate(blk): p+=(1-a)*(v-p); out[j]=p
    y[i:i+step]=out
pad=y
L+=pad*0.9; R+=pad*0.9
# delayed copy for width
d=int(0.013*SR); R[d:]+=pad[:-d]*0.25; L[:]+=0
# drums, bass, arp per beat/16th
sixteenth=B/4
for k in range(int((DUR-OFF)/sixteenth)+8):
    tt=OFF-2+k*sixteenth
    if tt<0 or tt>=DUR-0.3: continue
    s=sec(tt); pos=k%16; bi=int((tt-(OFF-2))//2); root,ch=prog[bi%4]
    full = s in ("A","B","C")
    if s=="intro" and abs(tt)<1e-6:
        add(K,tt,1.0)
    if full:
        if pos in (0,6,10) or (s in("B","C") and pos==14 and bi%2): add(K,tt,1.0)
        if pos in (4,12): add(C,tt,0.55, 0.0)
        if pos%2==0: add(H,tt,0.5 if pos%4 else 0.3, 0.3)
        elif s in ("B","C") and pos in (3,7,11,15): add(H,tt,0.25,-0.3)
        if pos==14 and s!="A": add(HO,tt,0.3,0.2)
        # sub bass on kicks
        if pos in (0,6,10):
            n=int(sixteenth*(4 if pos==0 else 3)*SR); tb=np.arange(n)/SR
            b=np.tanh(1.8*np.sin(2*np.pi*note(root-12)*tb))*np.minimum(1,(n-np.arange(n))/(0.02*SR))*np.minimum(1,np.arange(n)/(0.004*SR))
            add(b,tt,0.38)
    if s=="break":
        if pos in (0,): add(K,tt,0.6)
        if pos%4==2: add(H,tt,0.25,0.4)
    if s in ("build","build2"):
        rel=(tt- (15 if s=="build" else 23))/2
        dens = 4 if rel<0.5 else (2 if rel<0.75 else 1)
        if pos%dens==0: add(C,tt,0.15+0.45*rel, 0)
        if pos%4==0: add(K,tt,0.7)
    if s=="outro":
        if pos==0 and tt<58.9: add(K,tt,0.7)
        if pos in(4,12) and tt<58.9: add(C,tt,0.3)
        if pos%4==2 and tt<59: add(H,tt,0.25,0.3)
    # arp pluck
    if s in ("A","B","C","break","outro") :
        if (s=="A" and pos%2==0) or (s in("B","C") and True) or (s in ("break","outro") and pos%4==0):
            seq=[ch[0]+12,ch[2]+12,ch[1]+12,ch[3]+12,ch[2]+24,ch[1]+12,ch[3]+12,ch[2]+12]
            m=seq[pos%8]; n=int(0.25*SR); tb=np.arange(n)/SR
            pl=(saw(note(m),n,0.002)*0.6+0.4*np.sin(2*np.pi*note(m)*tb))*env(n,0.002,0.07)
            g=0.13 if s in("B","C") else 0.11
            add(pl,tt,g, 0.35 if pos%2 else -0.35)
            add(pl,tt+B*0.75,g*0.35, -0.5 if pos%2 else 0.5)  # echo
# fade out end
fo=(t>=58.8); fade=np.ones(N); fade[fo]=np.clip(1-(t[fo]-58.8)/1.5,0,1)
L*=fade; R*=fade
mx=max(np.abs(L).max(),np.abs(R).max())
L=np.tanh(1.3*L/mx)/np.tanh(1.3); R=np.tanh(1.3*R/mx)/np.tanh(1.3)
st=(np.stack([L,R],1)*0.89*32767).astype(np.int16)
w=wave.open("music.wav","wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes()); w.close()
print("ok")
