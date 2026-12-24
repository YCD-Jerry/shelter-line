# When each syllable lands: forced alignment of the words of step 2. Its output has times only, no words.
import json,re,torch,torchaudio,numpy as np,os,pykakasi
from torchaudio.pipelines import MMS_FA as MB
os.makedirs('hub/hub/checkpoints',exist_ok=True)
if not os.path.exists('hub/hub/checkpoints/model.pt'):os.link('mms.pt','hub/hub/checkpoints/model.pt')
os.environ['TORCH_HOME']='hub';torch.set_num_threads(4)
b=np.load('g2.npz')['beats'];T=lambda q:float(np.interp(q,np.arange(len(b)),b));B=lambda t:float(np.interp(t,b,np.arange(len(b))))
M=MB.get_model(with_star=False);D=MB.get_dict(star=None);Y=torch.tensor(np.load('v16.npy'));K=pykakasi.kakasi()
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
def eng(t):  # latin letters: one landing for each vowel group
    return [x.lower() for x in re.findall(r'[^aeiouAEIOU\W\d]*[aeiouyAEIOUY]+(?:[^aeiouAEIOU\W\d]+(?![aeiouyAEIOUY]))?',t)]
def allm(t):
    o=[]
    for p in re.findall(r"[A-Za-z']+|[^A-Za-z']+",t):o+=eng(p) if re.match(r"[A-Za-z']",p) else morae(p)
    return o
def run(t,a,z):
    m=[x for x in allm(t) if any(c in D for c in x)];tok=[[D[c] for c in x if c in D] for x in m]
    x=Y[int(a*16000):int(z*16000)][None]
    with torch.inference_mode():e,_=M(x);e=torch.log_softmax(e,-1)
    al,sc=torchaudio.functional.forced_align(e.float(),torch.tensor([[c for g in tok for c in g]],dtype=torch.int32),blank=0)
    sp=torchaudio.functional.merge_tokens(al[0],sc[0].exp());f=x.shape[1]/e.shape[1]/16000;i=0;r=[]
    for g,k in zip(m,tok):
        q=sp[i:i+len(k)];i+=len(k);r.append([round(a+q[0].start*f,3),round(float(np.mean([z.score for z in q])),2),len(g)>1 and g!='n',g[-1]])
    return r
J=[]
for k,v in json.load(open('words_private.json')).items():
    a,z,c=k.split('|');J.append((k,int(a),int(z),v))
O=[]
for k,a,z,g in J:
    # one window per sentence group, with a margin
    if len(''.join(x['t'] for x in g))<3: continue
    r=run(''.join(x['t'] for x in g),T(a),T(z));c=[x[1] for x in r]
    print(k,'n',len(r),'conf',round(np.mean(c),2),'beats',round(B(r[0][0]),1),round(B(r[-1][0]),1),flush=True)
    O.append(dict(win=[a,z],r=r))
json.dump(O,open('syl.json','w'))
# model's own delay: distance to the nearest half beat
d=[(B(x[0]-s)*2-np.round(B(x[0]-s)*2)) for s in[0] for o in O for x in o['r'] if x[1]>.5]
ph=np.angle(np.mean(np.exp(2j*np.pi*np.array(d))))/2/np.pi/2*.3135;print('late by (mod .157 s)',round(ph,3),'strength',round(abs(np.mean(np.exp(2j*np.pi*np.array(d)))),2))
