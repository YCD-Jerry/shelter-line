import json,re,torch,torchaudio,numpy as np,subprocess,sys
sys.path.insert(0,'../venv/lib/python3.12/site-packages')
import pykakasi
W=json.load(open('whisper_private.json'))
torch.set_num_threads(4)
from torchaudio.pipelines import MMS_FA as B
import os;os.makedirs('hub/hub/checkpoints',exist_ok=True)
sd='hub/hub/checkpoints/model.pt'
if not os.path.exists(sd):os.link('mms.pt',sd)
os.environ['TORCH_HOME']='hub'
M=B.get_model(with_star=False);D=B.get_dict(star=None)
raw=subprocess.check_output(['ffmpeg','-v','error','-i','st/vocals.wav','-ac','1','-ar','16000','-f','f32le','-']);Y=torch.tensor(np.frombuffer(raw,'<f4').copy())
K=pykakasi.kakasi()
R=dict(zip('アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポヴ',
 'a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa o n ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po vu'.split()))
def morae(t):
    k=''.join(x['kana'] for x in K.convert(t));o=[]
    for c in k:
        if c in 'ャュョァィゥェォ' and o:
            b=o[-1];v={'ャ':'a','ュ':'u','ョ':'o','ァ':'a','ィ':'i','ゥ':'u','ェ':'e','ォ':'o'}[c]
            o[-1]=(b[:-1] if b[:-1] else b)+('y' if c in 'ャュョ' and b[:-1] not in('sh','ch','j') else '')+v
        elif c in R:o.append(R[c])
        elif c=='ー' and o:o.append(o[-1][-1])
        # small tsu: a rest, no landing of its own
    return o
out={}
for key,segs in W.items():
    sp=[(s['a'],s['b']) for s in segs]
    if not segs: continue
    a={'A':21.5,'B':28.0,'C':55.5,'D':85.5}[key[0]];b={'A':28.7,'B':55.5,'C':86,'D':118}[key[0]]
    m=[x for s in segs for x in morae(s['t'])];tok=[[D[c] for c in x if c in D] for x in m]
    x=Y[int(a*16000):int(b*16000)][None]
    with torch.inference_mode(): e,_=M(x);e=torch.log_softmax(e,-1)
    fl=torch.tensor([[t for g in tok for t in g]],dtype=torch.int32)
    al,sc=torchaudio.functional.forced_align(e.float(),fl,blank=0);sp=torchaudio.functional.merge_tokens(al[0],sc[0].exp());f=x.shape[1]/e.shape[1]/16000
    i=0;r=[]
    for g,t in zip(m,tok):
        q=sp[i:i+len(t)];i+=len(t);r.append([round(a+q[0].start*f,3),round(a+q[-1].start*f,3),round(float(np.mean([z.score for z in q])),2),g[-1] if g!='n' else 'n'])
    out[key]=r;s=[z[2] for z in r];print(key,len(r),'mean',round(np.mean(s),2),'weak',sum(v<.2 for v in s),'first',r[0][1],'last',r[-1][1])
json.dump(out,open('morae.json','w'))
