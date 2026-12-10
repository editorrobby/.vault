import json, subprocess
E=json.load(open("edl.json")); U="/root/.claude/uploads/5bca4338-66b2-5c8b-8f27-0af0914e56c6/"
src={"audio/60e2a278-part_1.wav":0,"audio/51e504aa-part_2.wav":1}
fl=[];cv=[];ca=[];tl=[];t=0
for i,(f,s,e) in enumerate(E["segs"]):
    fs,fe=round(s*30),round(e*30); s2,e2=fs/30,fe/30; d=e2-s2
    k=src[f]
    fl.append(f"[{k}:v]trim=start_frame={fs}:end_frame={fe},setpts=PTS-STARTPTS[v{i}]")
    fl.append(f"[{k}:a]atrim={s2}:{e2},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={d-0.015}:d=0.015[a{i}]")
    cv.append(f"[v{i}][a{i}]"); tl.append((f,s2,e2,t)); t+=d
n=len(E["segs"])
fl.append("".join(cv)+f"concat=n={n}:v=1:a=1[v][a]")
open("fc.txt","w").write(";\n".join(fl))
subprocess.run(["ffmpeg","-v","error","-y","-i",U+"60e2a278-part_1.mp4","-i",U+"51e504aa-part_2.mp4","-filter_complex_script","fc.txt","-map","[v]","-map","[a]","-r","30","-c:v","libx264","-crf","14","-preset","fast","-c:a","pcm_s16le","cut.mov"],check=True)
# remap words
words=[]
for f,w,ws,we in E["words"]:
    for (sf,s2,e2,t0) in tl:
        if sf==f and ws>=s2-0.08 and ws<e2:
            words.append((w,round(t0+max(ws,s2)-s2,3),round(t0+min(we,e2)-s2,3))); break
json.dump({"cuts":[x[3] for x in tl],"dur":t,"words":words},open("timeline.json","w"),indent=0)
print(t,len(words)); print(" ".join(f"{w}@{a:.2f}" for w,a,b in words))
