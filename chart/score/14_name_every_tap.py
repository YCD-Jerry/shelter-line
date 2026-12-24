import json,numpy as np,librosa
NM=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];nm=lambda p:NM[int(p)%12]+str(int(p)//12-1)
F0=json.load(open('final.json'));N=json.load(open('score_notes.json'));no=json.load(open('n_other.json'))+json.load(open('n_bass.json'));D=json.load(open('drums.json'));I=json.load(open('inst.json'))
m=np.array(json.load(open('chart.json'))['audio']['map'],float);k=(m[-1,1]-m[-2,1])/(m[-1,0]-m[-2,0]);m=np.vstack([m,[m[-1,0]+16,m[-1,1]+16*k]])
T=lambda b:round(float(np.interp(b,m[:,0],m[:,1])),3)
W=F0['word_beats']
W=sorted([b for b in W if round(T(b),2) not in(37.64,40.43)]+[133.5])   # Jerry, 17:46: two out, one in
# --- taps
short=[37.5,38,39,53.5,54,135,146,151]+[156.25,156.75,157.25,157.75,158,158.25,158.5,159,159.25]   # between two sung lines: Jerry wants none there
gone={T(b) for b in short}
jerry=[.906,1.64,3.03,3.39,3.74,4.44,4.81,5.15,5.34,5.52,5.68,6.07,6.54,6.861,7.06,7.237]
rest=[7.75,8.60,9.73,10.07,10.80,10.98,11.15,11.41,11.80,12.38,12.93,13.58,13.72,14.30,14.65,14.78,15.02,15.38,15.57,15.90,16.08,16.47,16.60,16.81,17.59,17.88,18.27,18.47,19.66,20.18,20.34,20.51,20.68,20.86,21.03,21.18,21.36,21.48,22.09]
# opening: only what carries the tune. K = lead melody, C = chord change / strong beat; the rest (accompaniment, ornaments) is offered as a hollow mark
KEEP={.906:'C',1.64:'K',3.03:'K',3.74:'K',4.44:'K',4.81:'K',5.15:'K',5.52:'K',6.07:'J',6.54:'C',6.861:'J',7.06:'K',7.237:'J',7.75:'K',8.60:'C',9.73:'K',10.80:'K',11.52:'C',12.38:'K',13.58:'C',14.65:'K',15.02:'C',15.57:'K',15.90:'K',16.47:'C',16.81:'K',17.88:'C',18.27:'K',19.66:'K',20.18:'K',20.51:'K',20.86:'K',21.18:'K',21.48:'K',22.09:'K'}
rest=sorted(rest+[11.52])
taps=[(t,1) for t in jerry+rest]+[(92.895,0)]+[(t,s) for t,s in zip(F0['full'],F0['src']) if t>23.4 and round(t,2) not in(37.64,40.43) and t not in gone and not any(T(a)-.01<=t<=T(b)+.01 and s for a,b in((72,87.75),(164,180)) )]
# full-band interlude and the ending: one voice only, the snare that beats all through (every half beat)
taps+=[(T(b),2) for a,z in((72,88),(164,179.9)) for b in np.arange(a,z,.5)]
taps=sorted(t for t in taps if abs(t[0]-T(122))>.01)
# --- what is in the song: words
f0=np.load('f0.npz')['f0'];mid=69+12*np.log2(f0/440);fv=np.load('flux.npz')['v'];y,_=librosa.load('st/vocals.wav',sr=22050)
def vp(t):
    a=int((t+.03)*22050/256);w=mid[a:a+16];w=w[~np.isnan(w)];return nm(round(float(np.median(w)))) if len(w)>2 else ''
en=[float(np.sqrt((y[int((T(b))*22050):int((T(b)+.12)*22050)]**2).mean())) for b in W]
ph=[[0]]
for i in range(1,len(W)):
    if W[i]-W[i-1]>=.75: ph.append([])
    ph[-1].append(i)
ev=[]
for a,p in enumerate(ph):
    med=np.median([en[i] for i in p])
    for j,i in enumerate(p):
        L=en[i-1] if j else 0;R=en[i+1] if j+1<len(p) else 0
        st=len(p)>2 and en[i]>1.12*med and en[i]>=L and en[i]>=R
        v=vp(T(W[i]));ev.append([T(W[i]),'w',f'第 {a+1} 句第 {j+1} 个字'+(f'，唱 {v}' if v else '')+('，重音' if st else ''),v])
print('lines',len(ph),'lengths',[len(p) for p in ph],'accents',sum('重音' in e[2] for e in ev))
# notes: the score, and what is heard
lo=sorted((n[0],int(n[2]),n[3]) for n in no)
def heard(t,p=None,w=.06): return [n for n in lo if abs(n[0]-t)<w and (p is None or (n[1]-p)%12==0)]
sc={}
for a,p,b in N:
    q=(a-12)/2
    if q>=32: sc.setdefault(q,[]).append(int(p))
for q in list(sc):
    if 72<=q<88 : sc[q+92]=sc[q] if q+92>164 else sc.get(q+92,[])
sc[164]=[68,51]
for q,ps in sorted(sc.items()):
    if not ps: continue
    p=max(ps);both=bool(heard(T(q),p)) or any(abs(t-T(q))<.05 and s>=.45 for t,s in I)
    if both: ev.append([T(q),'m',('旋律 ' if p>=60 else '低音 ')+nm(p)+'（乐谱、录音都有）',nm(p)])
    else: ev.append([T(q),'s',('旋律 ' if p>=60 else '低音 ')+nm(p)+'（只在乐谱里，录音里没听出来）',nm(p)])
# opening: read note by note from the recording; ok = the score has it too
intro={11.52:('E♭5','和弦'),.906:('E♭4','和弦，乐谱也有'),1.64:('B♭4','乐谱也有'),3.03:('B♭3','乐谱也有'),3.39:('B♭3',''),3.74:('B♭3','乐谱也有'),4.44:('G5','乐谱也有'),4.81:('F5','乐谱也有'),5.15:('E♭5','乐谱也有'),5.34:('D5','乐谱也有'),5.52:('E♭5','乐谱也有'),5.68:('D5','乐谱也有'),6.54:('B♭4','和弦，乐谱也有'),6.861:('E♭4',''),7.06:('D4','乐谱也有'),7.237:('E♭4',''),7.75:('B♭4','乐谱也有'),8.60:('E♭5','和弦，乐谱也有'),9.73:('G5','乐谱也有'),10.07:('E♭4','乐谱也有'),10.80:('B♭4','乐谱也有'),10.98:('E♭4',''),11.15:('F4','乐谱也有'),11.41:('B♭4',''),11.80:('E♭4',''),12.38:('B♭4','乐谱也有'),12.93:('E♭4','乐谱也有'),13.58:('E♭5',''),13.72:('E♭5',''),14.30:('G4',''),14.65:('G5','乐谱也有'),14.78:('E♭5','乐谱也有'),15.02:('B♭4','乐谱也有'),15.38:('E♭4','乐谱也有'),15.57:('C5','乐谱也有'),15.90:('B♭4','乐谱也有'),16.08:('E♭4','乐谱也有'),16.47:('B♭3','乐谱也有'),16.60:('C4','乐谱也有'),16.81:('E♭4','乐谱也有'),17.59:('A♭3','乐谱也有'),17.88:('B♭4','和弦，乐谱也有'),18.27:('G5',''),18.47:('D4','乐谱也有'),19.66:('B♭4','乐谱也有'),20.18:('F4','乐谱也有'),20.34:('G4','乐谱也有'),20.51:('B♭4','乐谱也有'),20.68:('G4','乐谱也有'),20.86:('F4','乐谱也有'),21.03:('E♭4','乐谱也有'),21.18:('C4','乐谱也有'),21.36:('B♭3','乐谱也有'),21.48:('B♭4','乐谱也有'),22.09:('B♭4','乐谱也有')}
used=[]
for t,(p,w) in intro.items():
    pc=NM.index(p[:-1]);h=[n for n in lo if abs(n[0]-t)<.09 and n[1]%12==pc]
    if not h: print('NOT HEARD',t,p)
    ev.append([t,'m',{'K':'主旋律 ','C':'换和弦的重拍 ','J':'你放的 '}.get(KEEP.get(t),'伴奏或装饰音 ')+p+('（录音里有'+('，'+w if w else '')+'）'),p]);used.append(t)
for t,p,v in lo:   # everything else heard in the opening, so that added taps can name their note
    if t<23.4 and v>=.42 and p>=55 and min(abs(t-u) for u in used)>.05: ev.append([round(t,3),'h',f'{nm(p)}（只在录音里听到，较轻）',nm(p)])
for t,s in D['kick']:
    if s>.45: ev.append([t,'d','底鼓','底鼓'])
for t,s in D['snare']:
    if s>.4: ev.append([t,'d','军鼓','军鼓'])
ev.sort()
O='wmdhs'
def lab(t):
    c=[e for e in ev if abs(e[0]-t)<.05];c.sort(key=lambda e:(O.index(e[1]),abs(e[0]-t)));return c
none=[t for t,_ in taps if not lab(t)];from collections import Counter
kd=[t for t,k in taps if k==2];sn=[t for t in kd if any(e[1]=='d' and e[2]=='军鼓' for e in lab(t))];print('drum taps',len(kd),'snare',len(sn),'others',[(t,[e[2] for e in lab(t)]) for t in kd if t not in sn])
print('taps',len(taps),'main reason',Counter(lab(t)[0][1] for t,_ in taps if lab(t)),'no reason',none)
print('score only',[t for t,_ in taps if lab(t) and lab(t)[0][1]=='s'])
json.dump(dict(taps=taps,ev=ev),open('label.json','w'),ensure_ascii=False)

import re
snap=json.loads(open('../editor/drafts.js').read()[len('const CHART='):-2])['snap']
snap=sorted([x for x in snap if x[0]>=23.4]+[[round(t,3),0] for t,_ in taps if t<23.4]+[[e[0],0] for e in ev if e[0]<23.4 and e[1]=='h'])
open('../editor/drafts.js','w').write('const CHART='+json.dumps(dict(drop=[i for i,(t,_) in enumerate(taps) if t<23.4 and t not in KEEP],id='chart-c',t=[t for t,_ in taps],k=[k for _,k in taps],ev=ev,snap=snap),ensure_ascii=False,separators=(',',':'))+';\n')
tt=np.array([t for t,_ in taps]);print('gaps',np.diff(tt).min().round(3),[(round(float(a),1),round(float(b-a),1)) for a,b in zip(tt,tt[1:]) if b-a>1.2])

n=sorted(KEEP);print('opening',len(n),'of',sum(t<23.4 for t,_ in taps),'missing',[t for t in n if t not in [x for x,_ in taps]],'gaps',np.diff(n).min().round(2),np.diff(n).max().round(2),'total',len(taps)-sum(1 for t,_ in taps if t<23.4 and t not in KEEP))
print([e[2] for e in ev if abs(e[0]-6.07)<.05 or abs(e[0]-7.237)<.05])
