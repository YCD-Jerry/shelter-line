import json,re,torch,torchaudio,numpy as np,subprocess,os,pykakasi
torch.set_num_threads(4)
from torchaudio.pipelines import MMS_FA as B
os.makedirs('hub/hub/checkpoints',exist_ok=True)
if not os.path.exists('hub/hub/checkpoints/model.pt'):os.link('mms.pt','hub/hub/checkpoints/model.pt')
os.environ['TORCH_HOME']='hub/hub'; torch.hub.set_dir('hub/hub')
M=B.get_model(with_star=False);D=B.get_dict(star=None);K=pykakasi.kakasi()
R=dict(zip('アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポヴ','a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa o n ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po vu'.split()))
def morae(t):
    o=[]
    for x in K.convert(t):
        k=x['kana']
        if x['orig']=='は':k='ワ'
        if x['orig']=='へ':k='エ'
        for c in k:
            if c in 'ャュョァィゥェォ' and o:
                b=o[-1][0];v={'ャ':'a','ュ':'u','ョ':'o','ァ':'a','ィ':'i','ゥ':'u','ェ':'e','ォ':'o'}[c];o[-1]=((b[:-1] if b[:-1] else b)+('y' if c in 'ャュョ' and b[:-1] not in('sh','ch','j') else '')+v,o[-1][1]+c)
            elif c in R:o.append((R[c],c))
            elif c=='ー' and o:o.append((o[-1][0][-1],'ー'))
    return o
# phrases_private.json: [stem, its start in the song, window start, window end, [[second, second, line], ...]] per window.
# The words come from a listening pass (faster-whisper), checked by hand. They stay out of the repo.
seg=json.load(open('phrases_private.json'))
out=[];li=0
for k,off,a,b,L in seg:
    y=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',f'st/{k}_vocals.wav','-ss',str(a-off),'-t',str(b-a),'-ac','1','-ar','16000','-f','f32le','-']),'<f4').copy();x=torch.tensor(y)[None]
    m=[(q,li+i) for i,l in enumerate(L) for q in morae(l[2])];li+=len(L);tok=[[D[c] for c in q[0] if c in D] for q,_ in m]
    with torch.inference_mode(): e,_=M(x);e=torch.log_softmax(e,-1)
    al,sc=torchaudio.functional.forced_align(e.float(),torch.tensor([[t for g in tok for t in g]],dtype=torch.int32),blank=0);sp=torchaudio.functional.merge_tokens(al[0],sc[0].exp());f=x.shape[1]/e.shape[1]/16000;i=0
    for (q,l),t in zip(m,tok):
        z=sp[i:i+len(t)];i+=len(t);out.append([round(a+z[0].start*f,3),round(a+z[-1].start*f,3),round(float(np.mean([s.score for s in z])),2),q[0],q[1],l])
    print(k,a,len(m),'weak',sum(o[2]<.2 for o in out[-len(m):]),flush=True)
json.dump(out,open('syl_private.json','w'),ensure_ascii=False)
