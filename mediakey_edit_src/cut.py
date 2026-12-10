import json, numpy as np, wave
W=json.load(open("words.json"))
def load(f):
    w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
spans={"audio/60e2a278-part_1.wav":(0.0,31.70),"audio/51e504aa-part_2.wav":(1.98,32.45)}
segs=[]; words=[]
for f,(t0,t1) in spans.items():
    a=load(f); hop=160; n=len(a)//hop
    db=20*np.log10(np.array([np.sqrt(np.mean(a[i*hop:(i+1)*hop]**2)) for i in range(n)])+1e-6)
    floor=np.percentile(db,10); q=db<floor+9
    ws=[w for w in W[f] if w[1]>=t0-0.05 and w[2]<=t1+0.3]
    cur=max(t0,ws[0][1]-0.08)
    for i in range(len(ws)-1):
        e,s=ws[i][2],ws[i+1][1]
        if s-e<0.22: continue
        lo,hi=int((e-0.06)*100),int((s+0.06)*100)
        best=(0,0,0)
        j=lo
        while j<hi:
            if q[j]:
                k=j
                while k<hi and q[k]: k+=1
                if k-j>best[0]: best=(k-j,j,k)
                j=k
            else: j+=1
        if best[0]*0.01>0.16:
            ce=best[1]*0.01+0.06; cs=best[2]*0.01-0.05
            segs.append((f,round(cur,3),round(ce,3))); cur=cs
    segs.append((f,round(cur,3),round(min(t1,ws[-1][2]+0.12),3)))
    words+= [(f,)+tuple(w) for w in ws]
tot=0
for s in segs: print(s, round(s[2]-s[1],2)); tot+=s[2]-s[1]
print("total",tot)
json.dump({"segs":segs,"words":words},open("edl.json","w"))
