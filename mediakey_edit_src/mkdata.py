import json,re
W=json.load(open("words_cut.json"))
# merge split tokens
ws=[]
for w,a,b in W:
    if ws and (w.startswith("-") or w.startswith(",")): ws[-1]=[ws[-1][0]+w,ws[-1][1],b]; continue
    ws.append([w,a,b])
EM={"mediakey":"em","best":"em","scale":"em","premium":"em","full-time":"em","editors":"em","pay?":"em","depends":"it",
"$500":"em","$2,000":"em","task":"em","experience":"em","skills":"em","key":"em","team":"em","reels":"em","deadlines":"em",
"styles":"em","projects":"em","after":"em","effects":"em","adobe":"em","storytelling":"it","understand":"em","edits":"em","amazing":"it","you":None,"importantly":"it"}
out=[]
for w,a,b in ws:
    clean=w.strip(".,").replace("…","")
    if clean.lower()=="mediakey": clean="MediaKey"
    if clean.lower()=="2" : clean="2"
    cls=EM.get(clean.lower(),None)
    out.append({"w":clean,"s":a,"e":b,"c":cls,"p":w[-1] in ".,?" })
# fix final "you" emphasis
out[-1]["c"]="em"
chunks=[];cur=[]
for i,x in enumerate(out):
    cur.append(x)
    nxt=out[i+1] if i+1<len(out) else None
    gap=(nxt["s"]-x["e"]) if nxt else 9
    L=sum(len(y["w"]) for y in cur)
    if x["p"] or gap>0.3 or len(cur)>=3 or L>13 or (nxt and L+len(nxt["w"])>16):
        chunks.append(cur);cur=[]
if cur: chunks.append(cur)
res=[]
for i,c in enumerate(chunks):
    end=chunks[i+1][0]["s"] if i+1<len(chunks) else c[-1]["e"]+0.3
    end=min(end,c[-1]["e"]+0.6)
    res.append({"s":c[0]["s"],"e":end,"w":[[y["w"],y["s"],y["c"]] for y in c]})
open("gfx/data.js","w").write("const CAPS="+json.dumps(res)+";")
for r in res: print(round(r["s"],2),round(r["e"],2)," ".join(x[0]+("*" if x[2] else "") for x in r["w"]))
