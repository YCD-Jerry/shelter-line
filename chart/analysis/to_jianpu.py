import json, numpy as np
d=np.load("semi4_other.npz"); L=d["L"]; t0=float(d["t0"]); dt=float(d["dt"]); midi=d["midi"]
sc=json.load(open("scored.json")); ev=json.load(open("ev.json"))
JP={0:"1",2:"2",4:"3",5:"4",7:"5",9:"6",11:"7",1:"#1",3:"#2",6:"#4",8:"#5",10:"b7"}
idx=lambda t:int(round((t-t0)/dt))
# 候选：短窗音头（inc>=0.4）+ 缓起持续的音（小提琴）
C=[(r["t"],"P") for r in sc if r["inc"]>=0.4]
for e in ev:
    if e["rise"]>0.6 and e["rt"]>=0.12 and e["sus"]>0.3 and e["m"]>=60:
        C.append((e["t"],"V"))
C.sort(); M=[]
for t,k in C:
    if M and t-M[-1][0]<0.08:
        if k=="P": M[-1]=(t,k)
        continue
    M.append((t,k))
sel=(midi>=60)&(midi<=96)
out=[]
for t,k in M:
    if not 277.5<t<330: continue
    i=idx(t)
    a=L[i+8:i+50][:,sel].mean(0); b=L[i-50:i-8][:,sel].mean(0); inc=a-b
    # 取新出现的音里最强的（只看 C4 以上）
    j=int(np.argmax(inc)); m=int(midi[sel][j])
    # 第二强（不同音名）
    order=np.argsort(inc)[::-1]; m2=None
    for o in order[1:]:
        mm=int(midi[sel][o])
        if mm%12!=m%12 and inc[o]>0.5*inc[j]: m2=mm; break
    out.append(dict(t=round(t,3),k=k,m=m,jp=JP[m%12],oct=m//12-1,s=round(float(inc[j]),2),m2=m2))
json.dump(out,open("jp.json","w"))
for o in out:
    if o["s"]>=0.5:
        print(f'{o["t"]:8.3f} {o["k"]} {o["jp"]:>3}{o["oct"]} s{o["s"]:4.2f}' + (f'  (+{JP[o["m2"]%12]}{o["m2"]//12-1})' if o["m2"] else ""))
